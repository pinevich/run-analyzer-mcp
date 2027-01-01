import { z } from "zod";
import {
  UserError,
  activityId,
  warningSchema,
  type Warn,
  type TrainingDataProvider,
  pageSchema,
  detailSchema,
  zonesSchema,
  vo2Schema,
  workoutSchema,
} from "./provider.ts";
import { dates, trends, round } from "./metrics.ts";
import { inputError, toolInput } from "./validation.ts";
import { activityDetails } from "./zones.ts";
import {
  dailyRecovery,
  recoveryQuery,
  recoveryCoverageSchema,
  threshold,
  thresholdSchema,
} from "./context.ts";
import {
  running,
  profile,
  profileSchema,
  performance,
  performanceSchema,
  load,
  loadSchema,
} from "./planning.ts";
import { recovery, training, warnMissing } from "./analytics.ts";
import {
  splits,
  splitsSchema,
  timeline,
  timelineField,
  timelineSchema,
  dynamics,
  dynamicsSchema,
  pauses,
  pausesSchema,
} from "./dynamics.ts";

const date = z.iso.date().describe("Garmin local calendar date, YYYY-MM-DD.");
const range = z.strictObject({ start: date, end: date });
const weekly = range.extend({
  alignment: z
    .enum(["start", "monday"])
    .default("start")
    .describe(
      "Start-based blocks or Monday–Sunday weeks clipped to the requested range. Compare seven-day blocks only; end on a completed day.",
    ),
});
const sport = z
  .string()
  .regex(/^[a-z][a-z0-9_]{0,63}$/)
  .describe("Garmin parent activity type, such as running or cycling, or strength_training.");
const listQuery = z.strictObject({
  start: date.optional(),
  end: date.optional(),
  sport: sport.optional(),
  offset: z
    .int()
    .min(0)
    .max(100000)
    .default(0)
    .describe("Zero-based offset; reuse next_offset with identical filters."),
  limit: z.int().min(1).max(40).default(10).describe("Activities per page (1–40, default 10)."),
});
const output = <T extends z.ZodType>(data: T) =>
  z.strictObject({
    source: z.string(),
    data,
    partial: z
      .boolean()
      .describe(
        "Requested data is incomplete. Adjustments alone and absent optional thresholds on activities do not set partial.",
      ),
    warnings: z.array(warningSchema),
  });
const period = range.extend({
  calendar_days: z
    .int()
    .min(1)
    .max(7)
    .describe("Requested days in this block; device coverage is unknown."),
});
const reading = z.number().nonnegative().nullable();
const mean = z.strictObject({ mean: reading, days: z.int().min(0).max(7) });
const outputs = {
  list: output(pageSchema),
  detail: output(detailSchema),
  training: output(
    z.strictObject({
      sport: z.string(),
      periods: z.array(
        period.extend({
          sessions: z.int(),
          distance_km: reading,
          duration_s: reading,
          pace_s_per_km: reading,
          days_with_sessions: z.int(),
        }),
      ),
    }),
  ),
  recovery: output(recoveryCoverageSchema),
  trends: output(
    z.strictObject({
      periods: z.array(
        period.extend({
          hrv_ms: mean,
          sleep_minutes: mean,
          resting_hr_bpm: mean.describe(
            "Garmin may substitute the daily minimum when resting heart rate is unavailable.",
          ),
          stress_avg: mean,
          sleep_score: mean,
          hrv_7d_ms: mean.describe(
            "Mean of Garmin rolling seven-day HRV readings, not independent nights.",
          ),
          steps: mean,
          battery_low: mean,
          battery_high: mean,
        }),
      ),
    }),
  ),
};
const detailQuery = z.strictObject({
  id: activityId.describe("Exact string ID from get_activities."),
});
const trainingQuery = weekly.extend({ sport: sport.default("running") });

function operation<I extends z.ZodType, O extends z.ZodType>(
  inputSchema: I,
  outputSchema: O,
  read: (args: z.output<I>) => Promise<unknown>,
) {
  return {
    inputSchema: toolInput(inputSchema),
    outputSchema,
    async execute(input: z.input<I>): Promise<z.output<O>> {
      const parsed = inputSchema.safeParse(input);
      if (!parsed.success) throw inputError(parsed.error);
      try {
        return outputSchema.parse(await read(parsed.data));
      } catch (error) {
        if (error instanceof UserError) throw error;
        throw new UserError("Unexpected response. Check the integration.", "unexpected");
      }
    },
  };
}
// Round only the public result. Never mutate provider records used by calculations.
function displayValues(value: unknown): unknown {
  if (typeof value === "number" && !Number.isInteger(value)) return round(value);
  if (Array.isArray(value)) return value.map(displayValues);
  if (value && typeof value === "object")
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, displayValues(v)]));
  return value;
}
export function operations(createProvider: () => TrainingDataProvider, enableFit: boolean) {
  async function result<T>(read: (provider: TrainingDataProvider, warn: Warn) => Promise<T>) {
    const provider = createProvider();
    const warnings: z.infer<typeof warningSchema>[] = [];
    const data = await read(provider, (w) => warnings.push(w));
    const output = {
      source: provider.source,
      data: displayValues(data),
      partial: warnings.some((w) => w.code !== "adjustment"),
      warnings,
    };
    return output;
  }
  async function run(provider: TrainingDataProvider, id: string) {
    if (!enableFit || !provider.getRun)
      throw new UserError("Activity files are unavailable.", "disabled");
    return provider.getRun(id);
  }
  return {
    list: operation(listQuery, outputs.list, (args) =>
      result(async (provider, warn) => {
        if (args.start && args.end) dates({ start: args.start, end: args.end }, 366);
        const page = await provider.listActivities(args);
        if (page.next_offset !== null && page.next_offset > 100000)
          throw new UserError("Pagination limit reached. Narrow the date range.");
        warnMissing(page.items, "activity", warn);
        return page;
      }),
    ),
    details: operation(
      detailQuery.extend({
        include_hr_zones: z
          .boolean()
          .default(false)
          .describe(
            "Also look up recorded HR zone seconds by matching this run on its local date. Up to three extra activity list reads.",
          ),
      }),
      outputs.detail,
      ({ id, include_hr_zones }) =>
        result(async (provider, warn) => {
          const activity = await activityDetails(provider, id, include_hr_zones, warn);
          const { avg_running_cadence_spm, ...common } = activity;
          warnMissing(
            [activity.sport?.includes("running") ? { ...common, avg_running_cadence_spm } : common],
            "activity",
            warn,
          );
          return activity;
        }),
    ),
    training: operation(trainingQuery, outputs.training, (args) =>
      result((provider, warn) => training(provider, args, warn)),
    ),
    recovery: operation(recoveryQuery, outputs.recovery, (args) =>
      result((provider, warn) => dailyRecovery(provider, args, warn)),
    ),
    trends: operation(weekly, outputs.trends, ({ alignment, ...args }) =>
      result(async (provider, warn) => trends(await recovery(provider, args, warn), alignment)),
    ),
    profile: operation(range, output(profileSchema), (args) =>
      result(async (p, warn) => profile(await running(p, args, warn))),
    ),
    performance: operation(range, output(performanceSchema), (args) =>
      result(async (p, warn) => performance(await running(p, args, warn), warn)),
    ),
    load: operation(
      range.extend({
        include_recovery: z
          .boolean()
          .default(false)
          .describe("Also read daily health data. Requires 14+ days."),
      }),
      output(loadSchema),
      (args) => result((p, warn) => load(p, args, warn)),
    ),
    threshold: operation(range, output(thresholdSchema), (args) =>
      result((p, warn) => threshold(p, args, warn)),
    ),
    zones: operation(z.strictObject({}), output(z.array(zonesSchema)), () =>
      result(async (p, warn) => {
        if (!p.getZones) throw new UserError("Zone settings unavailable.", "disabled");
        const settings = await p.getZones();
        warnMissing(
          settings.map(({ floors_bpm, method }) => ({ floors_bpm, method })),
          "daily",
          warn,
        );
        return settings;
      }),
    ),
    vo2Max: operation(range, output(z.array(vo2Schema)), (args) =>
      result(async (p, warn) => {
        if (!p.getVO2) throw new UserError("VO2 max unavailable.", "disabled");
        const values = await p.getVO2(args);
        warnMissing(values, "daily", warn);
        return values;
      }),
    ),
    workout: operation(detailQuery, output(z.array(workoutSchema)), ({ id }) =>
      result(async (p, warn) => {
        if (!p.getWorkout) throw new UserError("Workout structure unavailable.", "disabled");
        const entries = await p.getWorkout(id);
        entries.forEach(({ step_roles }, index) => {
          const missing = step_roles?.flatMap((role, i) => (role === null ? [i + 1] : []));
          if (!missing || missing.length)
            warn({
              component: "activity",
              code: "missing_reading",
              message: `Workout ${index + 1}: ${missing ? `unknown roles at step positions ${missing.join(", ")}` : "step list unavailable"}.`,
              retry_after_seconds: null,
            });
        });
        return entries;
      }),
    ),
    pauses: operation(detailQuery, output(pausesSchema), ({ id }) =>
      result(async (p, warn) => pauses(await run(p, id), warn)),
    ),
    dynamics: operation(detailQuery, output(dynamicsSchema), ({ id }) =>
      result(async (p, warn) => dynamics(await run(p, id), warn)),
    ),
    splits: operation(detailQuery, output(splitsSchema), ({ id }) =>
      result(async (p, warn) => splits(await run(p, id), warn)),
    ),
    timeline: operation(
      detailQuery.extend({
        interval_seconds: z.int().min(10).max(60).default(60),
        fields: z
          .array(timelineField)
          .min(1)
          .max(timelineField.options.length)
          .refine((fields) => new Set(fields).size === fields.length)
          .optional()
          .describe(
            "Select metrics. Omit for all. Timing and relevant coverage are always included.",
          ),
        start_s: z.int().min(0).max(86399).optional(),
        end_s: z.int().min(1).max(86400).optional(),
      }),
      output(timelineSchema),
      ({ id, ...query }) =>
        result(async (p, warn) => {
          const start = query.start_s ?? 0;
          if (
            query.end_s !== undefined &&
            (query.end_s <= start || query.end_s - start > 360 * query.interval_seconds)
          )
            throw new UserError(
              "end_s: Must exceed start_s by at most 360 × interval_seconds.",
              "invalid_argument",
            );
          const recording = await run(p, id);
          const maxEnd = start + 360 * query.interval_seconds;
          if (query.end_s === undefined && recording.points.at(-1)!.t > maxEnd) {
            warn({
              component: "activity",
              code: "page_limit",
              message: `First 360 windows returned. Continue with start_s=${maxEnd} and the same interval_seconds.`,
              retry_after_seconds: null,
            });
            return {
              ...timeline(recording, { ...query, end_s: maxEnd }, warn),
              next_start_s: maxEnd,
            };
          }
          return timeline(recording, query, warn);
        }),
    ),
  };
}
