import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import {
  UserError,
  warningSchema,
  type Warn,
  type TrainingDataProvider,
  pageSchema,
  detailSchema,
  recoverySchema,
} from "./provider.ts";
import { dates, trends } from "./metrics.ts";
import { recovery, training } from "./analytics.ts";

const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};
const date = z.iso.date().describe("Garmin local calendar date, YYYY-MM-DD.");
const range = z.strictObject({ start: date, end: date });
const sport = z
  .string()
  .regex(/^[a-z][a-z0-9_]{0,63}$/)
  .describe("Garmin parent activity type, such as running or cycling.");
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
        "One or more recovery sources failed. Check warnings before interpreting readings.",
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
          resting_hr_bpm: mean,
          stress_avg: mean,
        }),
      ),
    }),
  ),
};
const detailQuery = z.strictObject({
  id: z
    .string()
    .regex(/^[1-9]\d{0,18}$/)
    .describe("Exact string ID from get_activities."),
});
const trainingQuery = range.extend({ sport: sport.default("running") });

export function makeServer(createProvider: () => TrainingDataProvider) {
  const server = new McpServer(
    { name: "pace-mcp", version: "0.1.0" },
    {
      instructions:
        "Report unavailable sources and partial results. Never infer missing readings or totals from incomplete pages. On errors, explain the limitation and wait for the user before retrying or consulting another service.",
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
        "List individual sessions, newest first, with IDs, pace and heart rate. For all records, set limit=40 and follow next_offset with unchanged filters until null. For a session's cadence, pass its ID to get_activity_details. For totals use get_training_summary. Local dates are inclusive (up to 366 days).",
      outputSchema: outputs.list,
      inputSchema: listQuery,
      annotations,
    },
    (args) =>
      result(async (provider) => {
        if (args.start && args.end) dates({ start: args.start, end: args.end }, 366);
        const page = await provider.listActivities(args);
        if (page.next_offset !== null && page.next_offset > 100000)
          throw new UserError("Pagination limit reached. Narrow the date range.");
        return page;
      }),
  );
  server.registerTool(
    "get_activity_details",
    {
      title: "Read activity details",
      description:
        "Read cadence, elevation, moving time, peak HR and training effect for one known ID. If the ID is unknown, find it with get_activities first. GPS tracks, splits and time in HR zones are unsupported even with an ID; average HR cannot establish zone time.",
      inputSchema: detailQuery,
      outputSchema: outputs.detail,
      annotations,
    },
    ({ id }) => result((provider) => provider.getActivity(id)),
  );
  server.registerTool(
    "get_training_summary",
    {
      title: "Total distance, time, session count and running pace",
      description:
        "Total recorded sessions, distance and duration for one sport (running by default, cycling or strength_training); call once per sport. Running pace uses total seconds per total km. Returns 7-day blocks from start with a possible shorter final block, up to 84 inclusive days. Clarify unspecified periods. Zero sessions means no records.",
      inputSchema: trainingQuery,
      outputSchema: outputs.training,
      annotations,
    },
    (args) => result((provider) => training(provider, args)),
  );
  server.registerTool(
    "get_recovery",
    {
      title: "Read daily recovery",
      description:
        "Read individual days of sleep, HRV, resting HR, stress, Body Battery and steps over up to 28 inclusive days. Missing readings are null. For averages and measured day counts use get_trends.",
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
        "Calculate mean HRV, sleep, resting HR and stress and sample counts, even for a single week. Returns 7-day blocks from start, up to 28 inclusive days. Compare measured days with calendar_days; missing readings are excluded.",
      outputSchema: outputs.trends,
      inputSchema: range,
      annotations,
    },
    (args) => result(async (provider, warn) => trends(await recovery(provider, args, warn))),
  );
  return server;
}
