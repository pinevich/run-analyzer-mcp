import { z } from "zod";
import type { Run } from "./fit.ts";

export const failureCode = z.enum([
  "invalid_argument",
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
  component: z.enum(["daily", "sleep", "hrv", "activity", "recovery"]),
  code: failureCode.or(z.enum(["page_limit", "adjustment"])),
  message: z.string(),
  retry_after_seconds: z.int().nonnegative().nullable(),
});
export type Warn = (warning: z.infer<typeof warningSchema>) => void;
export type DateRange = { start: string; end: string };
export type ActivityQuery = Partial<DateRange> & { sport?: string; offset: number; limit: number };

// These allowlists also define the public result schemas.
const measurement = z.number().nonnegative().nullable();
export const zonesSchema = z.strictObject({
  sport: z.enum(["RUNNING", "DEFAULT"]),
  method: z.enum(["HR_MAX", "LACTATE_THRESHOLD", "HR_RESERVE", "CUSTOM"]).nullable(),
  floors_bpm: z.array(measurement).length(5),
  threshold_hr_used_bpm: measurement,
  max_hr_used_bpm: measurement,
});
export const vo2Schema = z.strictObject({ date: z.iso.date(), vo2_max: measurement });
export const intensity = z.enum([
  "ACTIVE",
  "WARMUP",
  "COOLDOWN",
  "REST",
  "RECOVERY",
  "INTERVAL",
  "OTHER",
]);
export const workoutSchema = z.strictObject({
  step_roles: z.array(intensity.nullable()).nullable(),
});
export const activityId = z.string().regex(/^[1-9]\d{0,18}$/);
export const activitySchema = z.strictObject({
  id: z.string(),
  sport: z.string().min(1).nullable(),
  start_local: z
    .string()
    .min(1)
    .nullable()
    .describe("Garmin local date and time as YYYY-MM-DDTHH:mm:ss, without a time zone."),
  distance_m: measurement,
  duration_s: measurement,
  pace_s_per_km: measurement,
  avg_hr_bpm: measurement,
  max_hr_bpm: measurement,
  ascent_m: measurement,
  avg_running_cadence_spm: measurement.optional(),
  race_tag: z.boolean().optional(),
  threshold_hr_bpm: measurement.optional(),
  threshold_pace_s_per_km: measurement.optional(),
  hr_zone_seconds: z
    .array(measurement)
    .length(5)
    .optional()
    .describe("Recorded seconds in Garmin zones 1 through 5. Missing entries are unknown."),
  hr_zone_total_s: measurement
    .optional()
    .describe("Sum of all five zones when complete and consistent with duration."),
  hr_zone_unaccounted_s: measurement
    .optional()
    .describe("Duration minus recorded zone seconds. The reason for a gap is unknown."),
  hr_zone_coverage_pct: z
    .number()
    .min(0)
    .max(100)
    .nullable()
    .optional()
    .describe("Recorded zone seconds as a percentage of positive duration, not sensor coverage."),
});
export const detailSchema = activitySchema.extend({
  ground_contact_ms: measurement.optional(),
  stride_length_cm: measurement.optional(),
  vertical_oscillation_cm: measurement.optional(),
  avg_power_w: measurement.optional(),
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
  getZones?(): Promise<z.infer<typeof zonesSchema>[]>;
  getVO2?(range: DateRange): Promise<z.infer<typeof vo2Schema>[]>;
  getWorkout?(id: string): Promise<z.infer<typeof workoutSchema>[]>;
  /** One row per requested calendar day in ascending order. Missing readings are null. */
  getRecovery(range: DateRange, warn?: Warn): Promise<RecoveryDay[]>;
}
