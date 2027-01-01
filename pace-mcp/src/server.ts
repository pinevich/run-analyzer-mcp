import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import {
  UserError,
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
const output = <T extends z.ZodType>(data: T) => z.strictObject({ source: z.string(), data });
const period = range.extend({
  calendar_days: z
    .int()
    .min(1)
    .max(7)
    .describe("Requested days in this block; device coverage is unknown."),
});
const reading = z.number().nullable();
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

export function makeServer(provider: TrainingDataProvider) {
  const server = new McpServer({ name: "pace-mcp", version: "0.1.0" });
  async function result<T>(read: () => Promise<T>) {
    try {
      const output = { source: provider.source, data: await read() };
      return {
        content: [{ type: "text" as const, text: JSON.stringify(output) }],
        structuredContent: output,
      };
    } catch (e) {
      const text =
        e instanceof UserError
          ? e.message
          : "Unexpected response. Check the integration and retry.";
      return { isError: true, content: [{ type: "text" as const, text }] };
    }
  }
  server.registerTool(
    "get_activities",
    {
      title: "List activities",
      description:
        "Use this to find individual sessions, IDs, pace and heart rate. Dates are local and inclusive (up to 366 days when both supplied); a full page may have an empty next page.",
      outputSchema: outputs.list,
      inputSchema: listQuery,
      annotations,
    },
    (args) =>
      result(async () => {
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
        "Use this for one session's cadence, elevation, moving time and training effect. Average HR cannot establish time in heart-rate zones; splits and tracks are unavailable.",
      inputSchema: detailQuery,
      outputSchema: outputs.detail,
      annotations,
    },
    ({ id }) => result(() => provider.getActivity(id)),
  );
  server.registerTool(
    "get_training_summary",
    {
      title: "Compare training volume and pace",
      description:
        "Use this for recorded volume and running pace (total seconds per total km) in 7-day blocks from start, up to 84 inclusive days; defaults to running. Zero sessions means no records; the last block may be shorter.",
      inputSchema: trainingQuery,
      outputSchema: outputs.training,
      annotations,
    },
    (args) => result(() => training(provider, args)),
  );
  server.registerTool(
    "get_recovery",
    {
      title: "Read daily recovery",
      description:
        "Use this for daily sleep, HRV, resting HR, stress, Body Battery range and steps over up to 28 inclusive days. Missing readings are null.",
      outputSchema: outputs.recovery,
      inputSchema: range,
      annotations,
    },
    (args) => result(() => recovery(provider, args)),
  );
  server.registerTool(
    "get_trends",
    {
      title: "Compare recovery trends",
      description:
        "Use this for mean HRV, sleep, resting HR and stress per 7-day block from start, up to 28 inclusive days. Compare each metric's measured days with calendar_days; missing readings are excluded.",
      outputSchema: outputs.trends,
      inputSchema: range,
      annotations,
    },
    (args) => result(async () => trends(await recovery(provider, args))),
  );
  return server;
}
