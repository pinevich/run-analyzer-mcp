import { z } from "zod";
import type { Run } from "./fit.ts";

export const failureCode = z.enum([
  "missing_reading",
  "invalid_data",
  "access_denied",
  "not_found",
  "rate_limited",
  "unavailable",
  "timeout",
  "disabled",
  "unexpected",
]);
export class UserError extends Error {
  readonly code: z.infer<typeof failureCode>;
  readonly retryAfter?: number;
  constructor(
    message: string,
    code: z.infer<typeof failureCode> = "invalid_data",
    retryAfter?: number,
  ) {
    super(message);
    this.code = code;
    this.retryAfter = retryAfter;
  }
  details() {
    return { code: this.code, message: this.message, retry_after_seconds: this.retryAfter ?? null };
  }
}
export function checkTimeout(error: unknown) {
  if (error instanceof Error && error.name === "TimeoutError")
    throw new UserError("Garmin timed out. Try again later.", "timeout");
}
export const warningSchema = z.strictObject({
  component: z.enum(["daily", "sleep", "hrv", "activity"]),
  code: failureCode,
  message: z.string(),
  retry_after_seconds: z.int().nonnegative().nullable(),
});
export type Warn = (warning: z.infer<typeof warningSchema>) => void;
export type DateRange = { start: string; end: string };
export type ActivityQuery = Partial<DateRange> & { sport?: string; offset: number; limit: number };

// These allowlists also define the public result schemas.
const measurement = z.number().nonnegative().nullable();
export const activityId = z.string().regex(/^[1-9]\d{0,18}$/);
export const activitySchema = z.strictObject({
  id: z.string(),
  sport: z.string().min(1).nullable(),
  start_local: z.string().min(1).nullable(),
  distance_m: measurement,
  duration_s: measurement,
  pace_s_per_km: measurement,
  avg_hr_bpm: measurement,
  max_hr_bpm: measurement,
  ascent_m: measurement,
  avg_running_cadence_spm: measurement.optional(),
});
export const detailSchema = activitySchema.extend({
  moving_s: measurement,
  elapsed_s: measurement,
  descent_m: measurement,
  avg_running_cadence_spm: measurement,
  aerobic_training_effect: measurement,
  anaerobic_training_effect: measurement,
  calories_kcal: measurement,
});
export const pageSchema = z.strictObject({
  items: z.array(activitySchema),
  next_offset: z.int().nonnegative().nullable(),
});
export const recoverySchema = z.strictObject({
  date: z.iso.date(),
  sleep_minutes: measurement,
  sleep_score: measurement,
  hrv_ms: measurement,
  hrv_7d_ms: measurement,
  resting_hr_bpm: measurement.describe(
    "Garmin may substitute the daily minimum when resting heart rate is unavailable.",
  ),
  stress_avg: measurement,
  battery_high: measurement,
  battery_low: measurement,
  steps: measurement,
});
export type Activity = z.infer<typeof activitySchema>;
export type ActivityPage = z.infer<typeof pageSchema>;
export type ActivityDetail = z.infer<typeof detailSchema>;
export type RecoveryDay = z.infer<typeof recoverySchema>;

export interface TrainingDataProvider {
  readonly source: string;
  listActivities(query: ActivityQuery): Promise<ActivityPage>;
  getActivity(id: string): Promise<ActivityDetail>;
  getRun?(id: string): Promise<Run>;
  /** One row per requested calendar day in ascending order. Missing readings are null. */
  getRecovery(range: DateRange, warn?: Warn): Promise<RecoveryDay[]>;
}
