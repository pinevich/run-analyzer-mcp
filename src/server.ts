import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import {
  UserError,
  activityId,
  warningSchema,
  type Warn,
  type TrainingDataProvider,
  pageSchema,
  detailSchema,
  recoverySchema,
  zonesSchema,
  vo2Schema,
  workoutSchema,
} from "./provider.ts";
import { dates, trends } from "./metrics.ts";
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
  timelineSchema,
  dynamics,
  dynamicsSchema,
} from "./dynamics.ts";

const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};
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
        "Some readings or sources were unavailable. Check warnings before interpreting results.",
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
  recovery: output(z.array(recoverySchema)),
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

export function makeServer(createProvider: () => TrainingDataProvider, enableFit = false) {
  const server = new McpServer(
    { name: "pace-mcp", version: "0.1.0" },
    {
      instructions:
        "Use get_activities to resolve a date or latest session to an ID before calling an ID-based tool. Report unavailable sources and partial results. Never infer missing readings or totals from incomplete pages. GPS tracks and coordinates are private and unavailable. On errors, explain the limitation and wait for the user before retrying or consulting another service.",
    },
  );
  async function result<T>(read: (provider: TrainingDataProvider, warn: Warn) => Promise<T>) {
    try {
      const provider = createProvider();
      const warnings: z.infer<typeof warningSchema>[] = [];
      const data = await read(provider, (w) => warnings.push(w));
      const output = { source: provider.source, data, partial: warnings.length > 0, warnings };
      return {
        content: [{ type: "text" as const, text: JSON.stringify(output) }],
        structuredContent: output,
      };
    } catch (e) {
      const error =
        e instanceof UserError
          ? e
          : new UserError("Unexpected response. Check the integration.", "unexpected");
      const text = JSON.stringify({
        error: error.details(),
        guidance: "Report this limitation. Do not automatically retry or switch sources.",
      });
      return { isError: true, content: [{ type: "text" as const, text }] };
    }
  }
  server.registerTool(
    "get_activities",
    {
      title: "List activities",
      description:
        "List sessions newest first, IDs, race tags, pace, HR, running cadence and recorded seconds in zones 1–5 when available. For all records, set limit=40 and follow next_offset with unchanged filters until null. For counts and totals use get_training_summary. Local dates are inclusive (up to 366 days).",
      outputSchema: outputs.list,
      inputSchema: listQuery,
      annotations,
    },
    (args) =>
      result(async (provider, warn) => {
        if (args.start && args.end) dates({ start: args.start, end: args.end }, 366);
        const page = await provider.listActivities(args);
        if (page.next_offset !== null && page.next_offset > 100000)
          throw new UserError("Pagination limit reached. Narrow the date range.");
        warnMissing(page.items, "activity", warn);
        return page;
      }),
  );
  server.registerTool(
    "get_activity_details",
    {
      title: "Read activity details",
      description:
        "One overall summary by ID: cadence, ascent, moving time, calories, peak HR, training effect, threshold HR and pace, contact time, stride length, power and vertical oscillation where available. No time series or splits. For recorded zone seconds or unknown IDs use get_activities.",
      inputSchema: detailQuery,
      outputSchema: outputs.detail,
      annotations,
    },
    ({ id }) =>
      result(async (provider, warn) => {
        const activity = await provider.getActivity(id);
        const { avg_running_cadence_spm, ...common } = activity;
        warnMissing(
          [activity.sport?.includes("running") ? { ...common, avg_running_cadence_spm } : common],
          "activity",
          warn,
        );
        return activity;
      }),
  );
  server.registerTool(
    "get_training_summary",
    {
      title: "Total distance, time, session count and running pace",
      description:
        "Recorded sessions, distance and duration per block for one sport (default running). Aggregate seconds/km mixes efforts; never use as prescribed pace. Up to 84 inclusive days, 7-day blocks from start or Monday alignment with clipped edges. Clarify unspecified periods. Zero sessions means no records.",
      inputSchema: trainingQuery,
      outputSchema: outputs.training,
      annotations,
    },
    (args) => result((provider, warn) => training(provider, args, warn)),
  );
  server.registerTool(
    "get_recovery",
    {
      title: "Read daily recovery",
      description:
        "Daily values for sleep, HRV, resting HR, stress, Body Battery and steps over up to 28 inclusive days. Garmin may substitute daily minimum HR for missing resting HR. Missing readings are null. For means, averages and measured day counts use get_trends.",
      outputSchema: outputs.recovery,
      inputSchema: range,
      annotations,
    },
    (args) => result((provider, warn) => recovery(provider, args, warn)),
  );
  server.registerTool(
    "get_trends",
    {
      title: "Recovery averages and sample counts",
      description:
        "Recovery only: weekly means and measured days for HRV, sleep duration and score, resting HR, stress, Body Battery high/low and steps. Garmin may substitute daily minimum HR for missing resting HR. Up to 28 inclusive days, start or Monday alignment. Compare measured days with calendar_days; missing readings are excluded.",
      outputSchema: outputs.trends,
      inputSchema: weekly,
      annotations,
    },
    ({ alignment, ...args }) =>
      result(async (provider, warn) => trends(await recovery(provider, args, warn), alignment)),
  );
  server.registerTool(
    "get_running_profile",
    {
      title: "Running history for training plans",
      description:
        "Start here for a half marathon, 10K, maintenance or return plan. Use up to 84 inclusive local days ending on a completed day. Weekly volume, frequency (full 7-day blocks from start), longest runs, gaps and benchmark candidates. Confirm race effort, goal, date, availability and constraints with the runner. No inferred training paces.",
      inputSchema: range,
      outputSchema: output(profileSchema),
      annotations,
    },
    (args) => result(async (p, warn) => profile(await running(p, args, warn))),
  );
  server.registerTool(
    "get_performance_trends",
    {
      title: "Compare running pace, heart rate and cadence",
      description:
        "Compare equal halves of 2–84 days (skip odd middle day). Recent minus earlier mean paired changes; negative pace means faster. Match within 20% distance and 5 m/km ascent rate, then 3 bpm or 10 s/km. Require two pairs. Metres per heartbeat is a proxy; weather and workout intent unknown.",
      inputSchema: range,
      outputSchema: output(performanceSchema),
      annotations,
    },
    (args) => result(async (p, warn) => performance(await running(p, args, warn), warn)),
  );
  server.registerTool(
    "get_training_load",
    {
      title: "Running volume changes and optional recovery baseline",
      description:
        "Up to 84 inclusive days: distance and duration changes for full weeks from start, longest run share, streaks, recorded HR zone seconds where complete. No proprietary load or inferred hard sessions. Optional recovery compares last 7 days to preceding 7–21 days; delta requires half of each measured. Garmin may substitute daily minimum HR for resting HR.",
      inputSchema: range.extend({
        include_recovery: z
          .boolean()
          .default(false)
          .describe("Also read daily health data. Requires 14+ days."),
      }),
      outputSchema: output(loadSchema),
      annotations,
    },
    (args) => result((p, warn) => load(p, args, warn)),
  );
  server.registerTool(
    "get_running_zones",
    {
      title: "Configured heart rate zones",
      description:
        "Current running and default HR zone floors 1–5 in bpm and settings used, without generating defaults. Threshold used for configuration may differ from measured threshold. For historical time in zones use get_training_load.",
      inputSchema: z.strictObject({}),
      outputSchema: output(z.array(zonesSchema)),
      annotations,
    },
    () =>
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
  );
  server.registerTool(
    "get_vo2_max",
    {
      title: "Garmin running VO₂ max estimates",
      description:
        "Daily generic VO₂ max estimates returned by Garmin with the RUNNING filter, up to 84 inclusive days. Missing dates are null. Do not infer race times or threshold pace.",
      inputSchema: range,
      outputSchema: output(z.array(vo2Schema)),
      annotations,
    },
    (args) =>
      result(async (p, warn) => {
        if (!p.getVO2) throw new UserError("VO2 max unavailable.", "disabled");
        const values = await p.getVO2(args);
        warnMissing(values, "daily", warn);
        return values;
      }),
  );
  server.registerTool(
    "get_activity_workout",
    {
      title: "Running workout step roles",
      description:
        "Running workouts linked to an activity ID. Step roles in returned order, without names or notes. Roles describe structure; use FIT laps for measured execution. Empty means no linked running workout returned.",
      inputSchema: detailQuery,
      outputSchema: output(z.array(workoutSchema)),
      annotations,
    },
    ({ id }) =>
      result(async (p, warn) => {
        if (!p.getWorkout) throw new UserError("Workout structure unavailable.", "disabled");
        const entries = await p.getWorkout(id);
        warnMissing(entries, "activity", warn);
        return entries;
      }),
  );
  if (enableFit) {
    async function run(provider: TrainingDataProvider, id: string) {
      if (!provider.getRun) throw new UserError("Activity files are unavailable.", "disabled");
      return provider.getRun(id);
    }
    server.registerTool(
      "get_running_dynamics",
      {
        title: "Run halves, mechanics, labeled laps and drift",
        description:
          "Download one running FIT by ID. Compare elapsed halves, cadence, available mechanics and speed variability. Positive efficiency loss means fewer metres per heartbeat in the second half; only estimated for steady runs. Missing mechanics are unavailable. Up to 360 device-labeled laps, never inferred intervals.",
        inputSchema: detailQuery,
        outputSchema: output(dynamicsSchema),
        annotations,
      },
      ({ id }) => result(async (p, warn) => dynamics(await run(p, id), warn)),
    );
    server.registerTool(
      "get_activity_splits",
      {
        title: "Running splits by kilometre",
        description:
          "For one running ID, download its FIT file and calculate consecutive kilometre splits, final partial distance, timer pace, average/peak HR, ascent, descent and cadence. Not device laps. Find unknown IDs with get_activities first.",
        inputSchema: detailQuery,
        outputSchema: output(splitsSchema),
        annotations,
      },
      ({ id }) => result(async (p, warn) => splits(await run(p, id), warn)),
    );
    server.registerTool(
      "get_activity_timeline",
      {
        title: "Running metrics over elapsed time",
        description:
          "Time series within one run: changes in pace, HR, elevation, cadence and pauses every 10–60 seconds. Requires a running activity ID. For latest or dated runs, first call get_activities to find the ID. Downloads one FIT file. Up to 360 windows; optional elapsed seconds [start_s,end_s). No GPS.",
        inputSchema: detailQuery.extend({
          interval_seconds: z.int().min(10).max(60).default(30),
          start_s: z.int().min(0).max(86399).optional(),
          end_s: z.int().min(1).max(86400).optional(),
        }),
        outputSchema: output(timelineSchema),
        annotations,
      },
      ({ id, ...query }) =>
        result(async (p, warn) => {
          const start = query.start_s ?? 0;
          if (
            query.end_s !== undefined &&
            (query.end_s <= start || query.end_s - start > 360 * query.interval_seconds)
          )
            throw new UserError("Use a positive time range of up to 360 windows.");
          return timeline(await run(p, id), query, warn);
        }),
    );
  }
  return server;
}
