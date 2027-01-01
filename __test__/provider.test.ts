import { test } from "node:test";
import assert from "node:assert/strict";
import { training, recovery } from "../src/analytics.ts";
import { dates, trends } from "../src/metrics.ts";
import { type Activity, type RecoveryDay, type TrainingDataProvider } from "../src/provider.ts";
import { GarminPersonalProvider } from "../src/garmin-provider.ts";
import { garmin } from "../src/garmin.ts";
import { demoFetch } from "./fixtures/demo.ts";
import { load } from "../src/planning.ts";

const range = { start: "2026-11-02", end: "2026-11-08", sport: "running" };
test("Garmin local times reject invalid clocks and preserve the local date and seconds", async () => {
  const times = [
    "2026-11-02 29:99:99",
    "2026-02-29 09:10:00",
    "2026-11-02T23:59:59.123",
    "2026-11-02 00:00:00",
  ];
  const provider = new GarminPersonalProvider(async () =>
    times.map((startTimeLocal, i) => ({ activityId: i + 1, startTimeLocal })),
  );
  const { items } = await provider.listActivities({ limit: 10, offset: 0 });
  assert.deepEqual(
    items.map((item) => item.start_local),
    [null, null, "2026-11-02T23:59:59", "2026-11-02T00:00:00"],
  );
});
const demo = new GarminPersonalProvider(garmin("synthetic", demoFetch), "synthetic demo");
test("list and detail use the same local ISO time without UTC conversion", async () => {
  const p = new GarminPersonalProvider(async (path) =>
    path.includes("activitylist-service")
      ? [{ activityId: 1, startTimeLocal: "2026-11-02 00:05:30" }]
      : { activityId: 1, summaryDTO: { startTimeLocal: "2026-11-02T00:05:30.125+03:00" } },
  );
  const list = await p.listActivities({ limit: 1, offset: 0 });
  const details = await p.getActivity("1");
  assert.equal(details.start_local, "2026-11-02T00:05:30");
  assert.equal(list.items[0]?.start_local, details.start_local);
});
test("training evidence uses documented units and keeps gaps explicit", async () => {
  const summaries = [1, 2].map((activityId) => ({
    activityId,
    activityType: { typeKey: "running" },
    startTimeLocal: "2026-11-04 09:00:00",
    distance: 5000,
    duration: 1500,
    eventType: { typeKey: "race" },
    hrTimeInZone_1: 0,
    hrTimeInZone_2: 301.5,
    hrTimeInZone_3: activityId === 1 ? 100 : undefined,
  }));
  const p = new GarminPersonalProvider(async () => summaries);
  const list = await p.listActivities({ offset: 0, limit: 10 });
  assert.equal(list.items[0]?.race_tag, true);
  const data = await load(p, { ...range, include_recovery: false }, () => {});
  assert.deepEqual(data.hr_zone_seconds, [0, 603, null, null, null]);
  assert.equal(data.sessions_with_all_zones, 0);
  const detail = await new GarminPersonalProvider(async () => ({
    activityId: 1,
    activityTypeDTO: { typeKey: "running" },
    summaryDTO: { lactateThresholdSpeed: 4, lactateThresholdHeartRate: 168, strideLength: 110 },
  })).getActivity("1");
  assert.equal(detail.threshold_pace_s_per_km, 250);
  assert.equal(detail.stride_length_cm, 110);
  assert.deepEqual((await demo.getZones())[0]?.floors_bpm, [95, 114, 133, 152, 171]);
  assert.deepEqual(
    (await demo.getVO2(range)).map((r) => r.vo2_max),
    [null, null, null, null, null, null, 48.6],
  );
  assert.deepEqual(await demo.getWorkout("103"), [{ step_roles: ["WARMUP", "ACTIVE"] }]);
  await assert.rejects(p.getWorkout("../secret"), /ID/);
  await assert.rejects(p.getVO2(range), /date/);
  await assert.rejects(
    new GarminPersonalProvider(async () => [
      { sport: "RUNNING", zone1Floor: 150, zone2Floor: 140 },
    ]).getZones(),
    /zone order/,
  );
});
const run: Activity = {
  id: "run:A",
  sport: "running",
  start_local: "2026-11-08 23:59:59",
  distance_m: 10000,
  duration_s: 3420,
  pace_s_per_km: 342,
  avg_hr_bpm: null,
  max_hr_bpm: null,
  ascent_m: null,
};
const other = {
  ...run,
  id: "run:B",
  start_local: "2026-11-03 00:00:00",
  distance_m: 5000,
  duration_s: 1800,
  pace_s_per_km: 360,
};
const missing: RecoveryDay = {
  date: "2026-11-02",
  sleep_minutes: null,
  sleep_score: null,
  hrv_ms: null,
  hrv_7d_ms: null,
  resting_hr_bpm: null,
  stress_avg: null,
  battery_high: null,
  battery_low: null,
  steps: null,
};
const memory: TrainingDataProvider = {
  source: "fixture",
  async listActivities({ offset, limit, start, end, sport }) {
    const items = [run, other]
      .filter((a) => {
        const day = a.start_local!.slice(0, 10);
        return (!start || day >= start) && (!end || day <= end) && (!sport || a.sport === sport);
      })
      .slice(offset, offset + limit);
    return { items, next_offset: items.length === limit ? offset + limit : null };
  },
  async getActivity(id) {
    const item = [run, other].find((a) => a.id === id);
    if (!item) throw Error("Unknown ID");
    return {
      ...item,
      moving_s: null,
      elapsed_s: null,
      descent_m: null,
      avg_running_cadence_spm: null,
      aerobic_training_effect: null,
      anaerobic_training_effect: null,
      calories_kcal: null,
    };
  },
  async getRecovery(query) {
    return dates(query, 28).map((date) => ({
      ...missing,
      date,
      hrv_ms: date === "2026-11-07" ? 65 : date === "2026-11-08" ? 67 : null,
    }));
  },
};
test("weekly percentages use unrounded metres and seconds", async () => {
  const provider = {
    ...memory,
    async listActivities() {
      return {
        items: [
          { ...run, distance_m: 10004, duration_s: 1000.004 },
          {
            ...run,
            id: "2",
            start_local: "2026-11-10T12:00:00",
            distance_m: 11005,
            duration_s: 1100.054,
          },
        ],
        next_offset: null,
      };
    },
  };
  const result = await load(
    provider,
    { start: "2026-11-02", end: "2026-11-15", include_recovery: false },
    () => {},
  );
  assert.equal(result.weeks[1]?.distance_change_pct, 10.01);
  assert.equal(result.weeks[1]?.duration_change_pct, 10);
});
for (const provider of [memory, demo]) {
  test(`${provider.source}: filters, continuation, IDs and weighted running pace`, async () => {
    const first = await provider.listActivities({ ...range, offset: 0, limit: 1 });
    assert.equal(first.next_offset, 1);
    const id = first.items[0]!.id;
    assert.equal(typeof id, "string");
    assert.equal((await provider.getActivity(id)).id, id);
    await assert.rejects(provider.getActivity("999999"));
    const second = await provider.listActivities({ ...range, offset: 1, limit: 2 });
    assert.equal(second.items.length, 1);
    assert.notEqual(second.items[0]?.id, id);
    assert.equal(second.next_offset, null);
    const filtered = await provider.listActivities({
      ...range,
      start: range.end,
      offset: 0,
      limit: 10,
    });
    assert.deepEqual(
      filtered.items.map((a) => a.id),
      [id],
    );
    const result = await training(provider, range);
    assert.deepEqual(result.periods, [
      {
        start: range.start,
        end: range.end,
        calendar_days: 7,
        sessions: 2,
        distance_km: 15,
        duration_s: 5220,
        pace_s_per_km: 348,
        days_with_sessions: 2,
      },
    ]);
  });
  test(`${provider.source}: daily coverage and weekly counts`, async () => {
    const days = await recovery(provider, { start: range.start, end: "2026-11-09" });
    assert.equal(days[0]?.hrv_ms, null);
    assert.deepEqual(
      trends(days).periods.map((p) => [p.calendar_days, p.hrv_ms]),
      [
        [7, { mean: 66, days: 2 }],
        [1, { mean: null, days: 0 }],
      ],
    );
  });
}
test("opaque IDs across pages, local midnight, empty and incomplete blocks", async () => {
  const result = await training(
    {
      ...memory,
      async listActivities({ offset }) {
        return offset === 0
          ? { items: [run], next_offset: 1 }
          : {
              items: [
                run,
                other,
                { ...run, id: "C", start_local: "2026-11-16 00:00:00", duration_s: null },
              ],
              next_offset: null,
            };
      },
    },
    { ...range, end: "2026-11-16" },
  );
  assert.deepEqual(
    result.periods.map((p) => [p.calendar_days, p.sessions, p.duration_s, p.pace_s_per_km]),
    [
      [7, 2, 5220, 348],
      [7, 0, 0, null],
      [1, 1, null, null],
    ],
  );
  assert.deepEqual(
    trends([
      { ...missing, stress_avg: 0 },
      { ...missing, date: "2026-11-03" },
    ]).periods[0]?.stress_avg,
    { mean: 0, days: 1 },
  );
});
test("fail closed on truncated calendars, ungroupable sessions and endless pages", async () => {
  await assert.rejects(
    recovery(
      {
        ...memory,
        async getRecovery() {
          return [];
        },
      },
      range,
    ),
    /Incomplete/,
  );
  await assert.rejects(
    training(
      {
        ...memory,
        async listActivities() {
          return { items: [{ ...run, start_local: null }], next_offset: null };
        },
      },
      range,
    ),
    /local date/,
  );
  let pages = 0;
  await assert.rejects(
    training(
      {
        ...memory,
        async listActivities({ offset }) {
          pages++;
          return { items: Array(40).fill(run), next_offset: offset + 40 };
        },
      },
      range,
    ),
    /stalled/,
  );
  assert.equal(pages, 2);
  pages = 0;
  await assert.rejects(
    training(
      {
        ...memory,
        async listActivities({ offset }) {
          pages++;
          return { items: [{ ...run, id: String(offset) }], next_offset: offset + 1 };
        },
      },
      range,
    ),
    /Too many results/,
  );
  assert.equal(pages, 10);
  await assert.rejects(
    training(
      {
        ...memory,
        async listActivities() {
          return { items: [], next_offset: 0 };
        },
      },
      range,
    ),
    /stalled/,
  );
});
test("inclusive maxima and daylight saving date arithmetic", async () => {
  const span = { start: "2026-01-01", sport: "running" };
  assert.equal((await training(memory, { ...span, end: "2026-03-25" })).periods.length, 12);
  await assert.rejects(training(memory, { ...span, end: "2026-03-26" }), /84/);
  assert.equal((await recovery(memory, { ...span, end: "2026-01-28" })).length, 28);
  await assert.rejects(recovery(memory, { ...span, end: "2026-01-29" }), /28/);
  assert.deepEqual(dates({ start: "2026-03-07", end: "2026-03-09" }, 3), [
    "2026-03-07",
    "2026-03-08",
    "2026-03-09",
  ]);
});
