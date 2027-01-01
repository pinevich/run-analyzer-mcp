import { McpServer } from "@modelcontextprotocol/server";
import { UserError, type TrainingDataProvider } from "./provider.ts";
import { operations } from "./operations.ts";
const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};
export function makeServer(
  createProvider: () => TrainingDataProvider,
  enableFit = false,
  onToolComplete?: () => void,
) {
  const server = new McpServer(
    { name: "run-analyzer-mcp", version: "0.1.1" },
    {
      instructions:
        "Use get_activities to resolve dates to IDs. Report partial results. Never infer missing readings or totals from incomplete pages. GPS tracks and coordinates are private and unavailable. Use structuredContent.error.code for tool errors. Garmin HTTP 504 means unavailable; keep the same arguments. Respect retry_after_seconds and wait for user confirmation before retrying or switching services.",
    },
  );
  const api = operations(createProvider, enableFit);
  async function result<T extends Record<string, unknown>>(pending: Promise<T>) {
    try {
      const output = await pending;
      return {
        content: [{ type: "text" as const, text: JSON.stringify(output) }],
        structuredContent: output,
      };
    } catch (e) {
      const error =
        e instanceof UserError
          ? e
          : new UserError("Unexpected response. Check the integration.", "unexpected");
      const structuredContent = {
        error: error.details(),
        guidance:
          error.retryAfter !== undefined
            ? `Wait at least ${error.retryAfter} seconds before another request. Report this limitation and wait for user confirmation.`
            : "Report this limitation. Do not automatically retry or switch sources.",
      };
      return {
        isError: true,
        structuredContent,
        content: [{ type: "text" as const, text: JSON.stringify(structuredContent) }],
      };
    } finally {
      // A streamed response can start before the tool has finished.
      onToolComplete?.();
    }
  }
  server.registerTool(
    "get_activities",
    {
      title: "List activities",
      description:
        "List sessions newest first, IDs, race tags, pace, HR, running cadence and recorded zone seconds when available. Use start and end as YYYY-MM-DD local dates (up to 366 inclusive days). Page size limit is 1–40 regardless of date span. For all records set limit=40 and follow next_offset with unchanged filters until null. For counts and totals use get_training_summary.",
      inputSchema: api.list.inputSchema,
      outputSchema: api.list.outputSchema,
      annotations,
    },
    (args) => result(api.list.execute(args)),
  );
  server.registerTool(
    "get_activity_details",
    {
      title: "Read activity details",
      description:
        "Use get_activities alone for basic stats and recorded HR zones. For moving time, calories, training effect, thresholds, power or mechanics, supply an activity ID. Set include_hr_zones=true only if zone times are needed and not already retrieved (extra list reads). Never infer the cause of a zone gap.",
      inputSchema: api.details.inputSchema,
      outputSchema: api.details.outputSchema,
      annotations,
    },
    (args) => result(api.details.execute(args)),
  );
  server.registerTool(
    "get_training_summary",
    {
      title: "Total distance, time, session count and running pace",
      description:
        "Recorded sessions, distance and duration per block for one sport (default running). Aggregate seconds/km mixes efforts; never use as prescribed pace. Up to 84 inclusive days, 7-day blocks from start or Monday alignment with clipped edges. Clarify unspecified periods. Zero sessions means no records.",
      inputSchema: api.training.inputSchema,
      outputSchema: api.training.outputSchema,
      annotations,
    },
    (args) => result(api.training.execute(args)),
  );
  server.registerTool(
    "get_recovery",
    {
      title: "Read daily recovery",
      description:
        "Daily sleep, HRV, resting HR, stress, Body Battery and steps for up to 28 days. Provide today_local when known to flag an ongoing date. Check coverage for failed requests vs missing readings. Garmin may substitute daily minimum HR for missing resting HR. Use get_trends for means and sample counts.",
      inputSchema: api.recovery.inputSchema,
      outputSchema: api.recovery.outputSchema,
      annotations,
    },
    (args) => result(api.recovery.execute(args)),
  );
  server.registerTool(
    "get_trends",
    {
      title: "Recovery averages and sample counts",
      description:
        "Recovery only: weekly means and measured days for HRV, sleep duration and score, resting HR, stress, Body Battery high/low and steps. Garmin may substitute daily minimum HR for missing resting HR. Up to 28 inclusive days, start or Monday alignment. Compare measured days with calendar_days; missing readings are excluded.",
      inputSchema: api.trends.inputSchema,
      outputSchema: api.trends.outputSchema,
      annotations,
    },
    (args) => result(api.trends.execute(args)),
  );
  server.registerTool(
    "get_running_profile",
    {
      title: "Running history for training plans",
      description:
        "Start here for a half marathon, 10K, maintenance or return plan. Use up to 84 inclusive local days ending on a completed day. Weekly volume, frequency (full 7-day blocks from start), longest runs, gaps and benchmark candidates. Confirm race effort, goal, date, availability and constraints with the runner. No inferred training paces.",
      inputSchema: api.profile.inputSchema,
      outputSchema: api.profile.outputSchema,
      annotations,
    },
    (args) => result(api.profile.execute(args)),
  );
  server.registerTool(
    "get_performance_trends",
    {
      title: "Compare running pace, heart rate and cadence",
      description:
        "Compare equal halves of 2–84 days (skip odd middle day). Recent minus earlier mean paired changes; negative pace means faster. Match within 20% distance and 5 m/km ascent rate, then 3 bpm or 10 s/km. Require two pairs. Metres per heartbeat is a proxy; weather and workout intent unknown.",
      inputSchema: api.performance.inputSchema,
      outputSchema: api.performance.outputSchema,
      annotations,
    },
    (args) => result(api.performance.execute(args)),
  );
  server.registerTool(
    "get_training_load",
    {
      title: "Running volume changes and optional recovery baseline",
      description:
        "Up to 84 inclusive days: distance and duration changes for full weeks from start, longest run share, streaks, recorded HR zone seconds where complete. No proprietary load or inferred hard sessions. Optional recovery compares last 7 days to preceding 7–21 days; delta requires half of each measured. Garmin may substitute daily minimum HR for resting HR.",
      inputSchema: api.load.inputSchema,
      outputSchema: api.load.outputSchema,
      annotations,
    },
    (args) => result(api.load.execute(args)),
  );
  server.registerTool(
    "get_running_threshold",
    {
      title: "Latest recorded running lactate thresholds",
      description:
        "Measured threshold HR and pace reported in running summaries over up to 84 local days. Null means unavailable in those summaries. For zone settings use get_running_zones; never report configured HR as measured. For one run use get_activity_details.",
      inputSchema: api.threshold.inputSchema,
      outputSchema: api.threshold.outputSchema,
      annotations,
    },
    (args) => result(api.threshold.execute(args)),
  );
  server.registerTool(
    "get_running_zones",
    {
      title: "Configured heart rate zones",
      description:
        "Current running and default HR zone floors 1–5 in bpm and settings used, without generating defaults. Threshold used for configuration may differ from measured threshold. For historical time in zones use get_training_load.",
      inputSchema: api.zones.inputSchema,
      outputSchema: api.zones.outputSchema,
      annotations,
    },
    (args) => result(api.zones.execute(args)),
  );
  server.registerTool(
    "get_vo2_max",
    {
      title: "Garmin running VO₂ max estimates",
      description:
        "Daily generic VO₂ max estimates returned by Garmin with the RUNNING filter, up to 84 inclusive days. Missing dates are null. Do not infer race times or threshold pace.",
      inputSchema: api.vo2Max.inputSchema,
      outputSchema: api.vo2Max.outputSchema,
      annotations,
    },
    (args) => result(api.vo2Max.execute(args)),
  );
  server.registerTool(
    "get_activity_workout",
    {
      title: "Running workout step roles",
      description:
        "Running workouts linked to an activity ID. Step roles in returned order, without names or notes. Roles describe structure; use FIT laps for measured execution. Empty means no linked running workout returned.",
      inputSchema: api.workout.inputSchema,
      outputSchema: api.workout.outputSchema,
      annotations,
    },
    (args) => result(api.workout.execute(args)),
  );
  if (enableFit) {
    server.registerTool(
      "get_activity_pauses",
      {
        title: "Run timer pauses and restarts",
        description:
          "Download one running FIT by ID for exact timer stop and restart offsets in elapsed seconds and pause durations. Up to 360 pauses. Missing or ambiguous events cannot establish pause time. No GPS or inferred stops.",
        inputSchema: api.pauses.inputSchema,
        outputSchema: api.pauses.outputSchema,
        annotations,
      },
      (args) => result(api.pauses.execute(args)),
    );
    server.registerTool(
      "get_running_dynamics",
      {
        title: "Run halves, efficiency, mechanics and Garmin laps",
        description:
          "Compare elapsed halves in metres per heartbeat. Positive efficiency_change_pct means more metres per beat. Compare each half's active timer_s, pauses, speed variation, terrain and effort before interpreting cardiac drift. Includes recorded session and lap elevation, mechanics and up to 360 Garmin laps from one running FIT.",
        inputSchema: api.dynamics.inputSchema,
        outputSchema: api.dynamics.outputSchema,
        annotations,
      },
      (args) => result(api.dynamics.execute(args)),
    );
    server.registerTool(
      "get_activity_splits",
      {
        title: "Running splits by kilometre",
        description:
          "Download one running FIT by ID for kilometre splits including the final partial kilometre, timer seconds, pace, HR, power and cadence. Report excluded_paused_distance_m if positive. Elevation totals cover the session. Use get_running_dynamics for Garmin laps and lap elevation.",
        inputSchema: api.splits.inputSchema,
        outputSchema: api.splits.outputSchema,
        annotations,
      },
      (args) => result(api.splits.execute(args)),
    );
    server.registerTool(
      "get_activity_timeline",
      {
        title: "Running metrics over elapsed time",
        description:
          "For time series only. Prefer splits for kilometres or dynamics for halves and laps. Select fields and elapsed range [start_s,end_s) to limit output. Default 60 seconds, range 10–60. Up to 360 windows. Continue with start_s=next_start_s and unchanged fields and interval. For exact timer events use get_activity_pauses. No GPS.",
        inputSchema: api.timeline.inputSchema,
        outputSchema: api.timeline.outputSchema,
        annotations,
      },
      (args) => result(api.timeline.execute(args)),
    );
  }
  return server;
}
