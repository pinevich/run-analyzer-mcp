import { z } from "zod";
import { history, recovery } from "./analytics.ts";
import {
  recoverySchema,
  UserError,
  type Activity,
  type DateRange,
  type RecoveryDay,
  type TrainingDataProvider,
  type Warn,
} from "./provider.ts";

function positive(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}

// SummarizedActivityDTO uses cm/ms (10 m/s per unit). SummaryDTO uses m/s.
export function listThreshold(row: Record<string, unknown>) {
  const speed = positive(row.getlactateThresholdSpeed);
  return {
    threshold_hr_bpm: positive(row.lactateThresholdBpm),
    threshold_pace_s_per_km: speed ? positive(Math.round(100 / speed)) : null,
  };
}

const observation = z.strictObject({
  date: z.iso.date(),
  activity_id: z.string(),
  value: z.number().positive(),
});
export const thresholdSchema = z
  .strictObject({
    runs_checked: z.int().nonnegative(),
    measured_status: z.enum(["available", "partial", "unavailable", "no_runs"]),
    source: z.literal("running_summaries"),
    threshold_hr_bpm: observation.nullable(),
    threshold_pace_s_per_km: observation.nullable(),
  })
  .describe(
    "Latest observed running thresholds in the requested history. Each metric has its own activity date; current settings are unknown.",
  );

export function latestThreshold(calendar: readonly string[], items: readonly Activity[]) {
  const runs = items
    .filter((item) => item.sport?.includes("running"))
    .map((item) => {
      const start = item.start_local;
      if (!start || !calendar.includes(start.slice(0, 10)))
        throw new UserError("Missing or out-of-range local run date.");
      return { item, start };
    });
  runs.sort((a, b) => b.start.localeCompare(a.start) || b.item.id.localeCompare(a.item.id));
  function latest(key: "threshold_hr_bpm" | "threshold_pace_s_per_km") {
    for (const { item, start } of runs) {
      const value = positive(item[key]);
      if (value !== null) return { date: start.slice(0, 10), activity_id: item.id, value };
    }
    return null;
  }
  const hr = latest("threshold_hr_bpm"),
    pace = latest("threshold_pace_s_per_km");
  return {
    runs_checked: runs.length,
    source: "running_summaries" as const,
    measured_status: !runs.length
      ? "no_runs"
      : hr && pace
        ? "available"
        : hr || pace
          ? "partial"
          : "unavailable",
    threshold_hr_bpm: hr,
    threshold_pace_s_per_km: pace,
  };
}

export async function threshold(provider: TrainingDataProvider, range: DateRange, warn: Warn) {
  const { calendar, items } = await history(provider, { ...range, sport: "running" });
  const result = latestThreshold(calendar, items);
  if (result.measured_status !== "available")
    warn({
      component: "activity",
      code: "missing_reading",
      retry_after_seconds: null,
      message: !result.runs_checked
        ? "No runs found in this date range."
        : `No measured ${[!result.threshold_hr_bpm && "threshold HR", !result.threshold_pace_s_per_km && "threshold pace"].filter(Boolean).join(" or ")} in ${result.runs_checked} running summaries. get_running_zones reports configured HR separately.`,
    });
  return result;
}

const status = z
  .enum(["available", "partial", "missing", "failed"])
  .describe("All, some or no readings available, or the component request failed.");
export const recoveryQuery = z.strictObject({
  start: z.iso.date(),
  end: z.iso.date(),
  today_local: z.iso
    .date()
    .optional()
    .describe("Current Garmin local date, only if known. Used to flag a potentially ongoing day."),
});
export const recoveryCoverageSchema = z.array(
  recoverySchema.extend({
    coverage: z.strictObject({
      daily: status,
      sleep: status,
      hrv: status,
      possibly_ongoing: z.boolean().nullable().describe("Null when today_local was omitted."),
    }),
  }),
);

type Component = "daily" | "sleep" | "hrv";
export function recoveryCoverage(
  days: readonly RecoveryDay[],
  failed: ReadonlySet<Component>,
  todayLocal?: string,
) {
  function coverage(component: Component, values: (number | null)[]): z.infer<typeof status> {
    if (failed.has(component)) return "failed";
    if (values.every((value) => value === null)) return "missing";
    return values.includes(null) ? "partial" : "available";
  }
  return days.map((day) => ({
    ...day,
    coverage: {
      daily: coverage("daily", [
        day.steps,
        day.stress_avg,
        day.battery_low,
        day.battery_high,
        day.resting_hr_bpm,
      ]),
      sleep: coverage("sleep", [day.sleep_minutes, day.sleep_score]),
      hrv: coverage("hrv", [day.hrv_ms, day.hrv_7d_ms]),
      possibly_ongoing: todayLocal === undefined ? null : day.date === todayLocal,
    },
  }));
}

export async function dailyRecovery(
  provider: TrainingDataProvider,
  { today_local, ...range }: z.infer<typeof recoveryQuery>,
  warn: Warn,
) {
  const failed = new Set<Component>();
  const days = await recovery(provider, range, (warning) => {
    if (
      warning.component !== "activity" &&
      warning.component !== "recovery" &&
      warning.code !== "missing_reading"
    )
      failed.add(warning.component);
    warn(warning);
  });
  return recoveryCoverage(days, failed, today_local);
}
