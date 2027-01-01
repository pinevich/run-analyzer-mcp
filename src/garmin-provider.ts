import type { Get } from "./garmin.ts";
import { listThreshold } from "./context.ts";
import {
  UserError,
  activityId,
  zonesSchema,
  intensity,
  type ActivityQuery,
  type DateRange,
  type TrainingDataProvider,
  type Warn,
} from "./provider.ts";
import { dates, pace } from "./metrics.ts";
import { z } from "zod";
import { decodeRun, type Run } from "./fit.ts";
import { zoneTimes } from "./zones.ts";

type Row = Record<string, unknown>;
const localTimestamp = z.iso.datetime({ local: true, offset: true });
function localStart(value: unknown) {
  if (typeof value !== "string" || value[16] !== ":") return null;
  const local = value.replace(" ", "T");
  return localTimestamp.safeParse(local).success ? local.slice(0, 19) : null;
}

function isRow(value: unknown): value is Row {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function row(value: unknown): Row {
  return isRow(value) ? value : {};
}

// Check the container without cloning unrelated private fields from each row.
const list = z.array(z.custom<Row>(isRow));
function rows(value: unknown) {
  if (value === null) return []; // HTTP 204 only; the transport rejects JSON null.
  const result = list.safeParse(value);
  if (!result.success) throw new UserError("Unexpected Garmin list format.");
  return result.data;
}

function num(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
}
function identifier(id: unknown) {
  const value = typeof id === "string" || Number.isSafeInteger(id) ? String(id) : "";
  if (!activityId.safeParse(value).success)
    throw new UserError("Missing or unsupported activity ID.");
  return value;
}
function activity(r: Row) {
  const s = r.summaryDTO ? row(r.summaryDTO) : r;
  const type = row(r.activityTypeDTO ?? r.activityType).typeKey;
  const start = s.startTimeLocal ?? r.startTimeLocal;
  const meters = num(s.distance);
  const seconds = num(s.duration);
  const sport = typeof type === "string" && /^[a-z0-9_]{1,64}$/.test(type) ? type : null;
  const event = row(r.eventTypeDTO ?? r.eventType).typeKey;
  // A positive allowlist keeps descriptions, coordinates and profile data out of tool results.
  return {
    id: identifier(r.activityId),
    sport,
    ...(typeof event === "string" && { race_tag: event === "race" }),
    start_local: localStart(start),
    distance_m: meters,
    duration_s: seconds,
    pace_s_per_km: sport && /running|walking|hiking/.test(sport) ? pace(meters, seconds) : null,
    avg_hr_bpm: num(s.averageHR ?? s.averageHeartRate),
    max_hr_bpm: num(s.maxHR ?? s.maxHeartRate),
    ascent_m: num(s.elevationGain),
    ...(sport?.includes("running") && {
      avg_running_cadence_spm: num(s.averageRunCadence ?? s.averageRunningCadenceInStepsPerMinute),
    }),
  };
}

// Owned by a single authenticated Worker installation. Never share an in-flight
// request between isolates or retain the original archive.
export type RunCache = { entry?: { id: string; run: Run; expires: number } };
export class GarminPersonalProvider implements TrainingDataProvider {
  readonly source: string;
  private readonly get: Get;
  private readonly runs: RunCache | undefined;
  private readonly onLookup: ((hit: boolean) => void) | undefined;
  constructor(
    get: Get,
    source: "Garmin Connect" | "synthetic demo" = "Garmin Connect",
    runs?: RunCache,
    onLookup?: (hit: boolean) => void,
  ) {
    this.get = get;
    this.source = source;
    this.runs = runs;
    this.onLookup = onLookup;
  }
  async listActivities(filter: ActivityQuery) {
    const result = await this.get("/activitylist-service/activities/search/activities", {
      start: filter.offset,
      limit: filter.limit,
      ...(filter.start && { startDate: filter.start }),
      ...(filter.end && { endDate: filter.end }),
      ...(filter.sport === "strength_training"
        ? { activityType: "fitness_equipment", activitySubType: filter.sport }
        : filter.sport && { activityType: filter.sport }),
    });
    const items = rows(result).map((r) => {
      const base = activity(r);
      return {
        ...base,
        ...(base.sport?.includes("running") && {
          ...listThreshold(r),
          ...zoneTimes(
            Array.from({ length: 5 }, (_, i) => num(r[`hrTimeInZone_${i + 1}`])),
            base.duration_s,
          ),
        }),
      };
    });
    if (items.length > filter.limit)
      throw new UserError("Unexpected Garmin page size. Narrow the date range.");
    return {
      items,
      next_offset: items.length === filter.limit ? filter.offset + items.length : null,
    };
  }

  async getRun(id: string) {
    const key = identifier(id);
    const cached = this.runs?.entry;
    if (cached?.id === key && Date.now() < cached.expires) {
      this.onLookup?.(true);
      return cached.run;
    }
    if (this.runs) this.onLookup?.(false);
    if (this.runs) delete this.runs.entry;
    const bytes = await this.get("/download-service/files/activity/" + key);
    if (!(bytes instanceof Uint8Array))
      throw new UserError("No supported activity file available.", "not_found");
    const run = decodeRun(bytes);
    if (this.runs) this.runs.entry = { id: key, run, expires: Date.now() + 60_000 };
    return run;
  }

  async getActivity(id: string) {
    const r = row(await this.get("/activity-service/activity/" + identifier(id)));
    if (!r.activityId || identifier(r.activityId) !== id)
      throw new UserError("Activity not found.");
    const s = row(r.summaryDTO);
    const speed = num(s.lactateThresholdSpeed);
    const base = activity(r);
    return {
      ...base,
      ...(base.sport?.includes("running") && {
        threshold_hr_bpm: num(s.lactateThresholdHeartRate) || null,
        threshold_pace_s_per_km: speed ? Math.round(1000 / speed) : null,
        ground_contact_ms: num(s.groundContactTime),
        stride_length_cm: num(s.strideLength),
        vertical_oscillation_cm: num(s.verticalOscillation),
        avg_power_w: num(s.averagePower),
      }),
      moving_s: num(s.movingDuration),
      elapsed_s: num(s.elapsedDuration),
      descent_m: num(s.elevationLoss),
      avg_running_cadence_spm: num(s.averageRunCadence ?? s.averageRunningCadenceInStepsPerMinute),
      aerobic_training_effect: num(s.trainingEffect ?? s.aerobicTrainingEffect),
      anaerobic_training_effect: num(s.anaerobicTrainingEffect),
      calories_kcal: num(s.calories),
    };
  }

  async getZones() {
    const result = rows(
      await this.get("/biometric-service/heartRateZones/v2", { generateDefaults: "false" }),
    );
    return result.flatMap((r) => {
      if (r.sport !== "RUNNING" && r.sport !== "DEFAULT") return [];
      const floors = Array.from({ length: 5 }, (_, i) => num(r[`zone${i + 1}Floor`]));
      const present = floors.filter((x) => x !== null);
      if (present.some((x, i) => i > 0 && x <= present[i - 1]!))
        throw new UserError("Invalid zone order.");
      const parsed = zonesSchema.safeParse({
        sport: r.sport,
        method: r.trainingMethod ?? null,
        floors_bpm: floors,
        threshold_hr_used_bpm: num(r.lactateThresholdHeartRateUsed) || null,
        max_hr_used_bpm: num(r.maxHeartRateUsed) || null,
      });
      if (!parsed.success) throw new UserError("Unsupported zone configuration.");
      return [parsed.data];
    });
  }

  async getVO2(range: DateRange) {
    const calendar = dates(range, 84);
    const readings = new Map<string, number | null>();
    for (const entry of rows(
      await this.get(`/metrics-service/metrics/maxmet/daily/${range.start}/${range.end}`, {
        sport: "RUNNING",
      }),
    )) {
      if (entry.generic == null && (entry.cycling || entry.rowing)) continue;
      const r = row(entry.generic),
        date = r.calendarDate;
      if (typeof date !== "string" || !calendar.includes(date) || readings.has(date))
        throw new UserError("Missing, duplicate or unexpected VO2 date.");
      readings.set(date, num(r.vo2MaxPreciseValue) || num(r.vo2MaxValue) || null);
    }
    return calendar.map((date) => ({ date, vo2_max: readings.get(date) ?? null }));
  }

  async getWorkout(id: string) {
    const workouts = rows(await this.get(`/activity-service/activity/${identifier(id)}/workouts`));
    let count = 0;
    if (workouts.length > 40) throw new UserError("Too many workouts.");
    return workouts
      .filter((r) => r.sport === "RUNNING")
      .map((r) => {
        if (r.steps == null) return { step_roles: null };
        if (!Array.isArray(r.steps)) throw new UserError("Unexpected Garmin workout step list.");
        const steps: unknown[] = r.steps;
        count += steps.length;
        if (count > 360) throw new UserError("Too many workout steps.");
        return {
          step_roles: steps.map((step) => intensity.safeParse(row(step).intensity).data ?? null),
        };
      });
  }

  async getRecovery(range: DateRange, warn?: Warn) {
    const calendar = dates(range, 28);
    const params = { startDate: range.start, endDate: range.end };
    const components = ["daily", "sleep", "hrv"] as const;
    const results = await Promise.allSettled([
      this.get("/usersummary-service/v2/dailysummaries", params).then((v) =>
        byDate(v, calendar, "data"),
      ),
      this.get("/sleep-service/sleep/dailySleepSummariesByDate", params).then((v) =>
        byDate(v, calendar),
      ),
      this.get("/hrv-service/hrv/daily/" + range.start + "/" + range.end).then((v) =>
        byDate(v, calendar, "hrvSummaries"),
      ),
    ]);
    const failures = results.filter((r) => r.status === "rejected");
    for (const { reason } of failures) {
      if (
        !(reason instanceof UserError) ||
        reason.code === "access_denied" ||
        reason.code === "disabled"
      )
        throw reason;
    }
    if (failures.length && (!warn || failures.length === results.length)) {
      const limited = failures.find((r) => r.reason.code === "rate_limited");
      throw (limited ?? failures[0]!).reason;
    }
    const maps = results.map((r, i) => {
      if (r.status === "fulfilled") {
        if (r.value.skipped)
          warn?.({
            component: components[i]!,
            code: "missing_reading",
            message: `Skipped ${r.value.skipped} records with missing, invalid, duplicate or out-of-range dates.`,
            retry_after_seconds: null,
          });
        return r.value.records;
      }
      warn!({ component: components[i]!, ...r.reason.details() });
      return new Map<string, Row>();
    });
    return joinDays(calendar, maps[0]!, maps[1]!, maps[2]!);
  }
}

function byDate(value: unknown, calendar: string[], envelope?: "data" | "hrvSummaries") {
  const input: unknown =
    value === null ? [] : envelope && !Array.isArray(value) ? row(value)[envelope] : value;
  if (!Array.isArray(input)) throw new UserError("Unexpected Garmin list format.");
  const records = new Map<string, Row>();
  const ambiguous = new Set<string>();
  for (const entry of input) {
    const r = row(entry);
    const record = !envelope && "dailySleepDTO" in r ? row(r.dailySleepDTO) : r;
    const date = record.calendarDate;
    // Only the requested, validated calendar can supply join keys. Never
    // infer a date by position or let a duplicate overwrite another night.
    if (typeof date !== "string" || !calendar.includes(date) || ambiguous.has(date)) continue;
    if (records.delete(date)) ambiguous.add(date);
    else records.set(date, record);
  }
  return { records, skipped: input.length - records.size };
}

function joinDays(
  calendar: string[],
  summaries: Map<string, Row>,
  nights: Map<string, Row>,
  variability: Map<string, Row>,
) {
  return calendar.map((date) => {
    const d = summaries.get(date) ?? {};
    const s = nights.get(date) ?? {};
    const h = variability.get(date) ?? {};
    const sleepTime = num(s.sleepTimeSeconds);
    const battery = row(d.bodyBattery);
    return {
      date,
      sleep_minutes: sleepTime === null ? null : Math.round(sleepTime / 60),
      sleep_score: num(row(row(s.sleepScores).overall).value ?? s.overallSleepScore),
      hrv_ms: num(h.lastNightAvg),
      hrv_7d_ms: num(h.weeklyAvg),
      resting_hr_bpm: num(
        row(d.heartRate).restingValue ?? d.restingHeartRate ?? s.restingHeartRate,
      ),
      stress_avg: num(row(d.stress).avgLevel ?? d.averageStressLevel),
      battery_high: num(battery.maxValue ?? d.bodyBatteryHighestValue),
      battery_low: num(battery.minValue ?? d.bodyBatteryLowestValue),
      steps: num(row(row(d.movement).steps).value ?? d.totalSteps),
    };
  });
}
