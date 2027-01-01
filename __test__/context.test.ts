import assert from "node:assert/strict";
import { test } from "node:test";
import {
  dailyRecovery,
  latestThreshold,
  listThreshold,
  recoveryCoverageSchema,
  recoveryQuery,
  threshold,
  thresholdSchema,
} from "../src/context.ts";
import { GarminPersonalProvider } from "../src/garmin-provider.ts";
import { UserError, type Activity, type Warn } from "../src/provider.ts";

const range = { start: "2026-08-01", end: "2026-08-02" };
const run: Activity = {
  id: "1",
  start_local: `${range.start} 09:00:00`,
  sport: "running",
  distance_m: null,
  duration_s: null,
  pace_s_per_km: null,
  avg_hr_bpm: 146,
  max_hr_bpm: 180,
  ascent_m: null,
};

test("only documented summary list keys and units supply positive thresholds", () => {
  assert.deepEqual(listThreshold({ lactateThresholdBpm: 172, getlactateThresholdSpeed: 0.4 }), {
    threshold_hr_bpm: 172,
    threshold_pace_s_per_km: 250,
  });
  for (const row of [
    { lactateThresholdSpeed: 4, lactateThresholdHeartRate: 172 },
    { lactateThresholdBpm: 0, getlactateThresholdSpeed: 0 },
    { lactateThresholdBpm: "172", getlactateThresholdSpeed: Infinity },
  ])
    assert.deepEqual(listThreshold(row), { threshold_hr_bpm: null, threshold_pace_s_per_km: null });
});

test("threshold uses bounded running pages and dates each latest observation independently", async () => {
  const offsets: number[] = [];
  const provider = {
    source: "synthetic",
    getActivity: () => assert.fail(),
    getRecovery: () => assert.fail(),
    async listActivities({
      offset,
      sport,
      limit,
    }: {
      offset: number;
      sport?: string;
      limit: number;
    }) {
      offsets.push(offset);
      assert.equal(sport, "running");
      assert.equal(limit, 40);
      return offset === 0
        ? {
            items: [
              { ...run, threshold_hr_bpm: 168, threshold_pace_s_per_km: 250 },
              {
                ...run,
                id: "2",
                sport: "cycling",
                start_local: `${range.end} 12:00:00`,
                threshold_hr_bpm: 190,
              },
            ],
            next_offset: 2,
          }
        : {
            items: [
              {
                ...run,
                id: "3",
                sport: "trail_running",
                start_local: `${range.end} 08:30:00`,
                threshold_hr_bpm: 171,
              },
              { ...run, id: "4", start_local: `${range.end} 07:30:00`, threshold_hr_bpm: 169 },
            ],
            next_offset: null,
          };
    },
  };
  const result = await threshold(provider, range, () => assert.fail());
  assert.deepEqual(thresholdSchema.parse(result), {
    source: "running_summaries",
    measured_status: "available",
    runs_checked: 3,
    threshold_hr_bpm: { date: range.end, activity_id: "3", value: 171 },
    threshold_pace_s_per_km: { date: range.start, activity_id: "1", value: 250 },
  });
  await assert.rejects(
    threshold(provider, { ...range, end: "2026-12-01" }, () => assert.fail()),
    UserError,
  );
  assert.deepEqual(offsets, [0, 2]);
});

test("undated observations are rejected and ordinary run metrics cannot fill missing thresholds", async () => {
  const runs = Array.from({ length: 34 }, (_, i) => ({ ...run, id: String(i + 1) }));
  assert.equal(latestThreshold([range.start], runs).measured_status, "unavailable");
  assert.equal(
    latestThreshold([range.start], [{ ...run, threshold_hr_bpm: 165 }]).measured_status,
    "partial",
  );
  assert.throws(() => latestThreshold([range.start], [{ ...run, start_local: null }]), UserError);
  assert.equal(latestThreshold([range.start], [run]).threshold_hr_bpm, null);
  const warnings: Parameters<Warn>[0][] = [];
  const empty = await threshold(new GarminPersonalProvider(async () => []), range, (w) =>
    warnings.push(w),
  );
  assert.deepEqual(empty, {
    source: "running_summaries",
    measured_status: "no_runs",
    runs_checked: 0,
    threshold_hr_bpm: null,
    threshold_pace_s_per_km: null,
  });
  assert.equal(warnings[0]?.code, "missing_reading");
});

test("daily coverage separates missing readings, partial days, measured zeroes and component failures", async () => {
  const provider = new GarminPersonalProvider(async (path) => {
    if (path.includes("hrv-service")) throw new UserError("Unavailable", "timeout");
    if (path.includes("sleep-service"))
      return [{ calendarDate: range.start, sleepTimeSeconds: 0, overallSleepScore: 0 }];
    return [{ calendarDate: range.start, totalSteps: 0 }];
  });
  const warnings: Parameters<Warn>[0][] = [];
  const days = recoveryCoverageSchema.parse(
    await dailyRecovery(provider, { ...range, today_local: range.end }, (w) => warnings.push(w)),
  );
  assert.deepEqual(
    days.map((day) => day.coverage),
    [
      { daily: "partial", sleep: "available", hrv: "failed", possibly_ongoing: false },
      { daily: "missing", sleep: "missing", hrv: "failed", possibly_ongoing: true },
    ],
  );
  assert.equal(days[0]?.steps, 0);
  assert.equal(days[1]?.steps, null);
  assert.equal(days[1]?.hrv_ms, null);
  assert.deepEqual(
    warnings.map((w) => w.code),
    ["timeout", "missing_reading"],
  );
});

test("no local date is inferred and sleep fallback survives a failed daily source", async () => {
  const provider = new GarminPersonalProvider(async (path) => {
    if (path.includes("usersummary-service")) throw new UserError("Unavailable", "unavailable");
    if (path.includes("sleep-service"))
      return [{ calendarDate: range.start, restingHeartRate: 52 }];
    return [];
  });
  assert.equal(recoveryQuery.safeParse({ ...range, today_local: "2026-02-30" }).success, false);
  const [day] = await dailyRecovery(provider, range, () => {});
  assert.equal(day?.resting_hr_bpm, 52);
  assert.deepEqual(day?.coverage, {
    daily: "failed",
    sleep: "missing",
    hrv: "missing",
    possibly_ongoing: null,
  });
});
