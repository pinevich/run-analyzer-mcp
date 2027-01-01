import assert from "node:assert/strict";
import { test } from "node:test";
import { zipSync } from "fflate";
import { decodeRun, fitCrc, type Run } from "../src/fit.ts";
import { activityFile } from "../src/fit-archive.ts";
import { encodeRun } from "./fixtures/demo-fit.ts";
import {
  splits,
  timeline,
  dynamics,
  dynamicsSchema,
  pauses,
  pausesSchema,
} from "../src/dynamics.ts";
import { garmin } from "../src/garmin.ts";
import { GarminPersonalProvider } from "../src/garmin-provider.ts";

const point = (t: number, distance: number, hr = 140, altitude = -10, cadence = 171) => ({
  t,
  distance,
  hr,
  altitude,
  cadence,
});
const run: Run = {
  points: [point(0, 0), point(5, 20, 130, -5), point(20, 40, 160, 0, 180), point(25, 60, 150, -5)],
  timers: [
    { t: 0, running: true },
    { t: 5, running: false },
    { t: 15, running: true },
    { t: 25, running: false },
  ],
};
const none = () => assert.fail("Unexpected coverage warning");
test("efficiency change uses unrounded halves regardless of intensity or terrain", () => {
  const mechanics = {
    power_w: 240,
    vertical_oscillation_mm: 81.2,
    vertical_ratio_pct: 8.21,
    ground_contact_ms: 227.3,
    ground_contact_balance_pct: 50.12,
    step_length_mm: 990.1,
  };
  const steady: Run = {
    points: Array.from({ length: 181 }, (_, i) => ({
      ...point(i * 10, i * 30, i <= 90 ? 135 : 150, 10, i <= 90 ? 170 : 168),
      mechanics,
    })),
    timers: [{ t: 0, running: true }],
  };
  const analyze = (r: Run) => dynamics(decodeRun(encodeRun(r)), () => {});
  const result = analyze(steady);
  assert.equal(result.efficiency_change_pct, -10);
  assert.equal(result.first_half.efficiency_m_per_beat, 1.33);
  assert.equal(result.second_half.efficiency_m_per_beat, 1.2);
  assert.equal(result.cadence_change_spm, -2);
  for (const [key, mean] of Object.entries(mechanics))
    assert.deepEqual(result.first_half.mechanics[key], { mean, covered_s: 900 });
  const labeledLaps = [
    { lap: 1, label: "interval" as const, distance_m: 5400, timer_s: 1800, avg_hr_bpm: 143 },
  ];
  const labeled = analyze({ ...steady, labeledLaps });
  assert.deepEqual(labeled.labeled_laps, [
    {
      ...labeledLaps[0],
      ascent_m: null,
      descent_m: null,
      timing_source: null,
      label: "unclassified",
      device_intensity: "interval",
      pace_s_per_km: 333,
      max_hr_bpm: null,
      avg_power_w: null,
      start_s: null,
      end_s: null,
    },
  ]);
  assert.equal(labeled.labeled_laps_complete, true);
  dynamicsSchema.parse(labeled);
  assert.equal(labeled.efficiency_change_pct, -10);
  const workout = analyze({
    ...steady,
    labeledLaps: [{ ...labeledLaps[0]!, trigger: "distance", workout_step_index: 0 }],
  });
  assert.equal(workout.labeled_laps[0]?.label, "interval");
  assert.equal(workout.labeled_laps[0]?.workout_step_index, 0);
  assert.equal(workout.labeled_laps[0]?.device_intensity, undefined);
  assert.equal(workout.efficiency_change_pct, -10);
  const manual = analyze({ ...steady, labeledLaps: [{ ...labeledLaps[0]!, trigger: "manual" }] });
  assert.equal(manual.labeled_laps[0]?.label, "manual");
  assert.equal(manual.efficiency_change_pct, -10);
  const auto = analyze({
    ...steady,
    labeledLaps: Array.from({ length: 6 }, (_, i) => ({
      ...labeledLaps[0]!,
      lap: i + 1,
      distance_m: i === 5 ? 400 : 1000,
      trigger: i === 5 ? "session_end" : "distance",
      timer_s: i === 5 ? 135 : 333,
      start_s: i * 333,
      elapsed_s: i === 5 ? 135 : 333,
    })),
  });
  assert.equal(auto.efficiency_change_pct, -10);
  assert.deepEqual(
    auto.labeled_laps.map((l) => l.label),
    [...Array(5).fill("auto_lap"), "session_end"],
  );
  assert.equal(auto.labeled_laps.at(-1)?.end_s, 1800);
  assert.equal(analyze({ ...steady, timers: run.timers }).efficiency_change_pct, null);
  assert.equal(analyze({ ...steady, timers: [] }).first_half.efficiency_m_per_beat, null);
  assert.equal(
    analyze({ ...steady, points: steady.points.map((p) => ({ ...p, altitude: p.t })) })
      .efficiency_change_pct,
    -10,
  );
  steady.points[2]!.hr = null;
  assert.equal(analyze(steady).efficiency_change_pct, null);
  assert.equal(analyze(steady).first_half.efficiency_m_per_beat, null);
});
const archive = (file: Uint8Array) => new Response(zipSync({ "private.fit": file }).slice());

test("recorded timer pauses, weighted sensor means, fractional cadence and negative altitude", () => {
  const decoded = decodeRun(encodeRun(run));
  assert.deepEqual(decoded, run);
  assert.deepEqual(splits(decoded, none).splits, [
    {
      km: 1,
      partial: true,
      distance_m: 60,
      timer_s: 15,
      covered_s: 15,
      hr_covered_s: 15,
      cadence_covered_s: 15,
      pace_s_per_km: 250,
      avg_hr_bpm: 146.67,
      avg_power_w: null,
      power_covered_s: 0,
      max_hr_bpm: 160,
      avg_cadence_spm: 174,
    },
  ]);
  const { windows } = timeline(decoded, { interval_seconds: 10 }, none);
  assert.deepEqual(
    windows.map((w) => [
      w.start_s,
      w.end_s,
      w.timer_s,
      w.paused_s,
      w.distance_m,
      w.avg_hr_bpm,
      w.avg_elevation_m,
    ]),
    [
      [0, 10, 5, 5, 20, 130, -7.5],
      [10, 20, 5, 5, 20, 160, -2.5],
      [20, 25, 5, 0, 20, 150, -2.5],
    ],
  );
  const pause = timeline(decoded, { interval_seconds: 10, start_s: 5, end_s: 15 }, none).windows[0];
  assert.partialDeepStrictEqual(pause, {
    paused_s: 10,
    timer_s: 0,
    pace_s_per_km: null,
    avg_hr_bpm: null,
  });
});

test("weighted power crosses kilometre and elapsed boundaries, excluding pauses, missing values and gaps", () => {
  const decoded = decodeRun(
    encodeRun({
      points: [
        point(0, 0),
        { ...point(5, 990), mechanics: { power_w: 0 } },
        { ...point(20, 1010), mechanics: { power_w: 300 } },
        point(25, 1030),
        { ...point(60, 1100), mechanics: { power_w: 500 } },
      ],
      timers: run.timers.slice(0, 3),
    }),
  );
  assert.deepEqual(
    splits(decoded, () => {}).splits.map((s) => [s.avg_power_w, s.power_covered_s]),
    [
      [100, 7.5],
      [300, 2.5],
    ],
  );
  assert.deepEqual(
    timeline(decoded, { interval_seconds: 18 }, () => {}).windows.map((w) => [
      w.avg_power_w,
      w.power_covered_s,
    ]),
    [
      [112.5, 8],
      [300, 2],
      [null, 0],
      [null, 0],
    ],
  );
});

test("timer transitions give exact elapsed offsets and never infer stops from stationary records", () => {
  assert.deepEqual(pausesSchema.parse(pauses(decodeRun(encodeRun(run)), none)), {
    elapsed_s: 25,
    timer_s: 15,
    paused_s: 10,
    pauses: [{ start_s: 5, end_s: 15, duration_s: 10 }],
  });
  assert.deepEqual(
    pauses({ points: [point(0, 0), point(25, 0)], timers: [run.timers[0]!, run.timers[3]!] }, none),
    {
      elapsed_s: 25,
      timer_s: 25,
      paused_s: 0,
      pauses: [],
    },
  );
  const open = { ...run, timers: [...run.timers.slice(0, 3), { t: 23, running: false }] };
  const warnings: string[] = [];
  assert.deepEqual(
    pauses(open, (w) => warnings.push(w.message)),
    {
      elapsed_s: 25,
      timer_s: null,
      paused_s: null,
      pauses: [
        { start_s: 5, end_s: 15, duration_s: 10 },
        { start_s: 23, end_s: null, duration_s: null },
      ],
    },
  );
  assert.equal(warnings.length, 1);
  assert.equal(timeline(open, { interval_seconds: 10 }, () => {}).windows.at(-1)?.paused_s, null);
});

test("missing, repeated, unordered or out-of-range timer events cannot establish pause totals", () => {
  for (const timers of [
    [],
    run.timers.slice(1),
    [run.timers[0]!, run.timers[2]!],
    ...[5, 3, 26].map((t) => [...run.timers.slice(0, 2), { t, running: true }]),
  ]) {
    const decoded = decodeRun(encodeRun({ ...run, timers }));
    const warnings: string[] = [];
    assert.deepEqual(
      pauses(decoded, (w) => warnings.push(w.message)),
      { elapsed_s: 25, timer_s: null, paused_s: null, pauses: null },
    );
    assert.equal(warnings.length, 1);
    assert.equal(timeline(decoded, { interval_seconds: 10 }, () => {}).windows[0]?.paused_s, null);
  }
  const many = {
    points: [point(0, 0), point(725, 1000)],
    timers: Array.from({ length: 723 }, (_, t) => ({ t, running: t % 2 === 0 })),
  };
  assert.throws(() => pauses(decodeRun(encodeRun(many)), none), /360/);
});

test("labeled laps retain device bounds and sensor data; incomplete lists are flagged", () => {
  const lap = { lap: 1, label: "interval" as const, timer_s: 15, distance_m: 60, avg_hr_bpm: 140 };
  const file = encodeRun({ ...run, labeledLaps: [lap] });
  // Extend the synthetic lap definition and payload with start, timestamp, peak HR and power.
  const offset = file.length - 2 - 18 - 7 * run.timers.length - 11;
  const extended = new Uint8Array(file.length + 23);
  extended.set(file.subarray(0, offset));
  extended[offset - 13] = 8;
  extended.set([2, 4, 134, 253, 4, 134, 16, 1, 2, 19, 2, 132], offset);
  extended.set(file.subarray(offset, offset + 11), offset + 12);
  const view = new DataView(extended.buffer);
  view.setUint32(offset + 23, 1100000000, true);
  view.setUint32(offset + 27, 1100000025, true);
  extended.set([165, 0, 0], offset + 31);
  extended.set(file.subarray(offset + 11), offset + 34);
  view.setUint32(4, extended.length - 16, true);
  view.setUint16(12, fitCrc(extended.subarray(0, 12)), true);
  view.setUint16(extended.length - 2, fitCrc(extended.subarray(0, -2)), true);
  const result = dynamics(decodeRun(extended), none);
  assert.deepEqual(result.labeled_laps, [
    {
      ...lap,
      label: "unclassified",
      timing_source: "recorded",
      ascent_m: null,
      descent_m: null,
      device_intensity: "interval",
      start_s: 0,
      end_s: 25,
      pace_s_per_km: 250,
      max_hr_bpm: 165,
      avg_power_w: 0,
    },
  ]);
  const missing = { ...lap, timer_s: null, avg_hr_bpm: null };
  const truncated = dynamics(
    decodeRun(encodeRun({ ...run, labeledLaps: Array(361).fill(missing) })),
    () => {},
  );
  assert.equal(truncated.labeled_laps.length, 360);
  assert.equal(truncated.labeled_laps_complete, false);
  assert.equal(truncated.labeled_laps[0]?.pace_s_per_km, null);
  assert.equal(truncated.labeled_laps[0]?.avg_hr_bpm, null);
});

test("lap offsets use elapsed time across pauses and retain single recorded bounds", () => {
  const lap = { lap: 1, label: "interval" as const, timer_s: 15, distance_m: 60, avg_hr_bpm: 140 };
  const read = (extra: Partial<NonNullable<Run["labeledLaps"]>[number]>) => {
    const r = dynamics(decodeRun(encodeRun({ ...run, labeledLaps: [{ ...lap, ...extra }] })), none)
      .labeled_laps[0]!;
    return [r.start_s, r.end_s];
  };
  assert.deepEqual(read({ end_s: 25, elapsed_s: 25 }), [0, 25]);
  assert.deepEqual(read({ start_s: 0, elapsed_s: 24.875 }), [0, 24.875]);
  assert.deepEqual(read({ start_s: 0 }), [0, null]);
  assert.deepEqual(read({ end_s: 25 }), [null, 25]);
  assert.deepEqual(read({ end_s: 25, start_s: 25 }), [null, null]);
});

test("complete elapsed durations recover shifted lap clocks, but inconsistent or truncated sets do not", () => {
  const laps = [10.25, 14.75].map((elapsed_s, i) => ({
    lap: i + 1,
    label: "interval" as const,
    trigger: "distance" as const,
    start_s: 500 + i * 10,
    end_s: 510 + i * 10,
    elapsed_s,
    timer_s: 7.5,
    distance_m: 30,
    avg_hr_bpm: 140,
  }));
  const decoded = decodeRun(encodeRun({ ...run, labeledLaps: laps }));
  const result = dynamics(decoded, none);
  assert.deepEqual(
    result.labeled_laps.map((l) => [l.start_s, l.end_s, l.timing_source]),
    [
      [0, 10.25, "elapsed_sequence"],
      [10.25, 25, "elapsed_sequence"],
    ],
  );
  assert.equal(dynamics({ ...decoded, lapCount: 3 }, () => {}).labeled_laps[0]?.start_s, null);
  decoded.labeledLaps![1]!.elapsed_s = 10;
  assert.equal(dynamics(decoded, none).labeled_laps[0]?.start_s, null);
});

test("nonpositive lap pairs do not veto verified elapsed durations", () => {
  const laps = Array.from({ length: 4 }, (_, i) => ({
    lap: i + 1,
    label: "interval" as const,
    trigger: i === 3 ? ("session_end" as const) : ("distance" as const),
    start_s: i * 6,
    end_s: i * 5,
    elapsed_s: 6.05,
    timer_s: 3.75,
    distance_m: 15,
    avg_hr_bpm: 145,
  }));
  const decoded = decodeRun(encodeRun({ ...run, labeledLaps: laps }));
  const result = dynamicsSchema.parse(dynamics(decoded, none));
  assert.deepEqual(
    result.labeled_laps.map((l) => [l.start_s, l.end_s]),
    [
      [0, 6.05],
      [6.05, 12.1],
      [12.1, 18.15],
      [18.15, 25],
    ],
  );
  assert.ok(result.labeled_laps.every((l) => l.timing_source === "elapsed_sequence"));
  decoded.labeledLaps![1]!.timer_s = 7;
  assert.equal(dynamics(decoded, none).labeled_laps[0]?.start_s, null);
  decoded.labeledLaps![1]!.timer_s = 3;
  decoded.labeledLaps![1]!.end_s = 16;
  assert.equal(dynamics(decoded, none).labeled_laps[0]?.start_s, null);
});

test("session elapsed time can verify lap offsets after the last sensor record", () => {
  const laps = Array.from({ length: 3 }, (_, i) => ({
    lap: i + 1,
    label: "interval" as const,
    trigger: "distance" as const,
    start_s: i * 9,
    end_s: i * 9,
    elapsed_s: 9.125,
    timer_s: 5,
    distance_m: 20,
    avg_hr_bpm: 145,
  }));
  const read = (sessionElapsed?: number) =>
    dynamics(decodeRun(encodeRun({ ...run, labeledLaps: laps, sessionElapsed })), none);
  const result = read(27.375);
  assert.equal(result.lap_clock_s, 27.375);
  assert.equal(result.midpoint_s, 12.5);
  assert.equal(result.paused_s, 10);
  assert.deepEqual(
    result.labeled_laps.map((l) => [l.start_s, l.end_s]),
    [
      [0, 9.125],
      [9.125, 18.25],
      [18.25, 27.375],
    ],
  );
  for (const clock of [undefined, 29, 20])
    assert.ok(read(clock).labeled_laps.every((l) => l.timing_source === null));
});

test("native lap and session totals remain independent of reconstructed kilometres", () => {
  const data = decodeRun(
    encodeRun({
      points: [0, 1, 2, 1, 3, 4, 5, 4, 5, 3, 2].map((h, i) => point(i * 10, i * 30, 140, h)),
      timers: [{ t: 0, running: true }],
      sessionAscent: 6,
      sessionDescent: 0,
      labeledLaps: [
        {
          lap: 1,
          label: "active",
          ascent_m: 0,
          descent_m: 3,
          distance_m: 120,
          timer_s: 40,
          avg_hr_bpm: 140,
        },
        {
          lap: 2,
          label: null,
          ascent_m: 4,
          descent_m: null,
          distance_m: 180,
          timer_s: 60,
          avg_hr_bpm: 140,
        },
      ],
    }),
  );
  const before = structuredClone(data);
  const result = splits(data, none);
  assert.equal(result.session_ascent_m, 6);
  assert.equal(result.session_descent_m, 0);
  assert.equal(result.splits.length, 1);
  assert.equal("ascent_m" in result.splits[0]!, false);
  assert.equal("descent_m" in result.splits[0]!, false);
  const analysis = dynamicsSchema.parse(dynamics(data, none));
  assert.equal(analysis.session_ascent_m, 6);
  assert.equal(analysis.session_descent_m, 0);
  assert.deepEqual(
    analysis.labeled_laps.map((l) => [l.ascent_m, l.descent_m]),
    [
      [0, 3],
      [4, null],
    ],
  );
  assert.deepEqual(data, before);
  assert.equal(timeline(data, { interval_seconds: 10 }, none).windows[2]?.avg_elevation_m, 1.5);
  assert.equal(splits(run, none).session_ascent_m, null);
});

test("23 watch laps stay separate from 12 full kilometres and a partial split", () => {
  const recording = decodeRun(
    encodeRun({
      timers: [{ t: 0, running: true }],
      points: Array.from({ length: 231 }, (_, i) => point(i * 20, i * 55)),
      labeledLaps: Array.from({ length: 23 }, (_, i) => ({
        lap: i + 1,
        label: "active" as const,
        distance_m: 550,
        timer_s: 200,
        avg_hr_bpm: 140,
        ascent_m: i,
        descent_m: 0,
      })),
    }),
  );
  const laps = dynamics(recording, none).labeled_laps;
  const km = splits(recording, none).splits;
  assert.equal(laps.length, 23);
  assert.equal(laps.at(-1)?.ascent_m, 22);
  assert.equal(km.length, 13);
  assert.ok(km.slice(0, -1).every((s) => s.distance_m === 1000 && !s.partial));
  assert.partialDeepStrictEqual(km.at(-1), { distance_m: 650, partial: true });
});

test("short paused sessions report a comparison without interpreting it", () => {
  const result = dynamics(run, none);
  assert.equal(result.paused_s, 10);
  assert.equal(result.speed_cv_pct, null);
  assert.equal(result.efficiency_change_pct, -16.13);
  assert.equal("withheld_reasons" in result, false);
});

test("altitude and speed variation do not gate a measured efficiency change", () => {
  const points = Array.from({ length: 181 }, (_, i) => point(i * 10, i * 30, 140, 10));
  const read = (data: Run["points"]) =>
    dynamics({ points: data, timers: [{ t: 0, running: true }] }, () => {});
  const steady = read(points);
  assert.equal(steady.complete_speed_windows, 30);
  assert.equal(steady.efficiency_change_pct, 0);
  const gap = read(points.map((p, i) => (i === 120 ? { ...p, altitude: null } : p)));
  assert.equal(gap.efficiency_change_pct, 0);
  assert.equal(gap.session_ascent_m, null);
  const changing = read(
    points.map((p, i) => ({ ...p, distance: 27 * Math.min(i, 90) + 33 * Math.max(i - 90, 0) })),
  );
  assert.equal(changing.speed_cv_pct, 10);
  assert.equal(changing.efficiency_change_pct, 22.22);
});

test("timeline retains measured near-stationary pace alongside distance and HR", () => {
  const data = {
    points: [point(0, 0), point(10, 0.21), point(20, 5.21), point(30, 5.21)],
    timers: [{ t: 0, running: true }],
  };
  const { windows } = timeline(data, { interval_seconds: 10 }, none);
  assert.partialDeepStrictEqual(windows[0], {
    distance_m: 0.21,
    pace_s_per_km: 47619,
    low_movement: true,
    hr_covered_s: 10,
  });
  assert.equal(windows[1]?.pace_s_per_km, 2000);
  assert.equal(windows[1]?.low_movement, undefined);
  assert.equal(windows[2]?.pace_s_per_km, null);
  assert.equal(windows[2]?.low_movement, undefined);
});

test("kilometres interpolate across smart recording intervals independently of manual and mile laps", () => {
  const points = Array.from({ length: 24 }, (_, i) => point(i * 23, i * 103, 130 + i, i * 2));
  const decoded = decodeRun(encodeRun({ points, timers: [{ t: 0, running: true }] }));
  const rows = splits(decoded, none).splits;
  assert.deepEqual(
    rows.map((s) => [s.distance_m, s.timer_s, s.pace_s_per_km, s.max_hr_bpm, s.partial]),
    [
      [1000, 223.3, 223, 140, false],
      [1000, 223.3, 223, 150, false],
      [369, 82.4, 223, 153, true],
    ],
  );
});

test("a missing session start uses the earlier timer start", () => {
  const file = encodeRun({
    points: [point(5, 10), point(15, 30)],
    timers: [{ t: 0, running: true }],
  });
  // The final session message ends with start_time and sport, then the file CRC.
  file.fill(255, -7, -3);
  new DataView(file.buffer).setUint16(file.length - 2, fitCrc(file.subarray(0, -2)), true);
  const decoded = decodeRun(file);
  assert.equal(decoded.points[0]?.t, 0);
  assert.partialDeepStrictEqual(splits(decoded, () => {}).splits[0], {
    timer_s: 15,
    distance_m: 30,
    pace_s_per_km: 500,
  });
});

test("split peaks use the same active intervals as weighted HR across boundaries", () => {
  const points = Array.from({ length: 35 }, (_, i) => point(i * 10, i * 30, i === 34 ? 190 : 120));
  points.push(point(350, 1020, 200));
  const timers = [
    { t: 0, running: true },
    { t: 340, running: false },
  ];
  const rows = splits({ points, timers }, none).splits;
  assert.deepEqual(
    rows.map((s) => [s.avg_hr_bpm, s.max_hr_bpm]),
    [
      [120.7, 190],
      [190, 190],
    ],
  );
});

test("pause distance is excluded before kilometre boundaries, preserving active time and power", async () => {
  const points = Array.from({ length: 34 }, (_, i) => point(i * 10, i * 30));
  points.push(point(335, 1002.25, 210), point(340, 1003.5, 210), point(350, 1033.5, 150));
  const data = decodeRun(
    encodeRun({
      points: points.map((p) => ({ ...p, mechanics: { power_w: p.hr === 210 ? 500 : 200 } })),
      timers: [
        { t: 0, running: true },
        { t: 330, running: false },
        { t: 340, running: true },
        { t: 350, running: false },
      ],
    }),
  );
  const warnings: string[] = [];
  const result = splits(data, (w) => warnings.push(w.message));
  assert.equal(result.excluded_paused_distance_m, 13.5);
  const hrOnly = timeline(data, { interval_seconds: 60, fields: ["hr"] }, none);
  assert.equal(hrOnly.windows[5]?.paused_s, 10);
  assert.equal(hrOnly.windows[5]?.distance_m, undefined);
  const adjustments: string[] = [];
  timeline(data, { interval_seconds: 60, fields: ["pace"] }, (w) => adjustments.push(w.code));
  assert.deepEqual(adjustments, ["adjustment"]);
  const { operations } = await import("../src/operations.ts");
  const { GarminPersonalProvider } = await import("../src/garmin-provider.ts");
  const api = operations(
    () => new GarminPersonalProvider(async () => encodeRun(data), "synthetic demo"),
    true,
  );
  const adjusted = await api.splits.execute({ id: "103" });
  assert.equal(adjusted.partial, false);
  assert.equal(adjusted.warnings[0]?.code, "adjustment");
  data.points[1]!.hr = null;
  assert.equal((await api.splits.execute({ id: "103" })).partial, true);
  data.points[1]!.hr = points[1]!.hr;
  assert.equal(warnings.length, 1);
  assert.match(warnings[0]!, /pause/);
  assert.deepEqual(
    result.splits.map((s) => [s.distance_m, s.timer_s, s.avg_power_w, s.max_hr_bpm]),
    [
      [1000, 333.33, 200, 150],
      [20, 6.67, 200, 150],
    ],
  );
  assert.equal(data.points.at(-1)?.distance, 1033.5);
  assert.equal(
    timeline(data, { interval_seconds: 10 }, () => {}).windows.reduce(
      (n, w) => n + w.distance_m!,
      0,
    ),
    1020,
  );
});

test("multiple pauses leave no phantom split; unresolved stops and fully paused distance fail closed", () => {
  const timers = [
    { t: 0, running: true },
    { t: 10, running: false },
    { t: 20, running: true },
    { t: 30, running: false },
    { t: 40, running: true },
  ];
  const points = [0, 500, 500.13, 1000.13, 1000.33].map((m, i) => point(i * 10, m));
  const result = splits({ points, timers }, () => {});
  assert.equal(result.excluded_paused_distance_m, 0.33);
  assert.equal(result.splits.length, 1);
  assert.equal(result.splits[0]?.distance_m, 1000);
  assert.throws(
    () => splits({ points, timers: timers.slice(0, -1) }, none),
    /without a recorded restart/,
  );
  assert.throws(
    () =>
      splits(
        { points: [point(0, 0), point(10, 0), point(20, 2)], timers: timers.slice(0, 3) },
        none,
      ),
    /No active distance/,
  );
});

test("gaps and missing sensors stay unavailable; missing distance or resets prevent splits", () => {
  const warnings: string[] = [];
  const gap: Run = {
    points: [
      point(0, 0),
      { ...point(10, 20), hr: null, altitude: null, cadence: null },
      point(60, 120),
    ],
    timers: [],
  };
  const { windows } = timeline(decodeRun(encodeRun(gap)), { interval_seconds: 10 }, (w) =>
    warnings.push(w.message),
  );
  assert.partialDeepStrictEqual(windows[0], {
    covered_s: 10,
    hr_covered_s: 0,
    cadence_covered_s: 0,
    elevation_covered_s: 0,
    avg_hr_bpm: null,
    avg_cadence_spm: null,
    avg_elevation_m: null,
  });
  assert.partialDeepStrictEqual(windows[1], {
    covered_s: 0,
    pace_s_per_km: null,
    distance_m: null,
  });
  assert.equal(warnings.length, 6);
  assert.match(warnings.join(" "), /No timer events/);
  for (const distance of [null, 5]) {
    const bad = { ...gap, points: [point(0, 0), point(5, 10), { ...point(10, 20), distance }] };
    assert.throws(() => splits(bad, none), /distance/i);
    assert.equal(timeline(bad, { interval_seconds: 10 }, () => {}).windows[0]?.pace_s_per_km, null);
  }
});

test("FIT rejects corrupt, truncated, non-running, oversized and unordered data", () => {
  const file = encodeRun(run);
  assert.equal(fitCrc(new TextEncoder().encode("123456789")), 0xbb3d);
  assert.throws(() => decodeRun(file.slice(0, -1)), /Invalid/);
  file[30] = file[30]! ^ 1;
  assert.throws(() => decodeRun(file), /Invalid/);
  assert.throws(() => decodeRun(encodeRun(run, 2)), /running/);
  assert.throws(
    () => decodeRun(encodeRun({ ...run, points: [point(10, 0), point(5, 10)] })),
    /Invalid/,
  );
  assert.throws(
    () =>
      decodeRun(
        encodeRun({ timers: [], points: Array.from({ length: 30001 }, (_, i) => point(i, i)) }),
      ),
    /Invalid/,
  );
});

test("bounded ZIP handling rejects ambiguous, corrupt and oversized archives without disclosing file names", async () => {
  const bytes = encodeRun(run);
  assert.deepEqual(await activityFile(archive(bytes)), bytes);
  const fixtures: Record<string, Uint8Array>[] = [
    { "secret.fit": bytes, "other.fit": bytes },
    { "secret.txt": bytes },
    { "../secret.fit": bytes },
    { "secret.fit": new Uint8Array(8388609) },
  ];
  for (const files of fixtures) {
    await assert.rejects(activityFile(new Response(zipSync(files).slice())), /valid ZIP/);
  }
  const corrupt = zipSync({ "secret.fit": bytes }, { level: 0 }).slice();
  corrupt[45] = corrupt[45]! ^ 1;
  await assert.rejects(activityFile(new Response(corrupt)), /valid ZIP/);
  await assert.rejects(activityFile(new Response(new Uint8Array(4194305))), /size/);
  const forged = zipSync({ "private.fit": bytes }).slice();
  const v = new DataView(forged.buffer);
  v.setUint32(22, 10, true);
  v.setUint32(v.getUint32(forged.length - 6, true) + 24, 10, true);
  await assert.rejects(activityFile(new Response(forged)), /size/);
});

test("ZIP rejects inconsistent local headers, descriptors and hidden extra data", async () => {
  const bytes = encodeRun(run);
  const zip = zipSync({ "run.fit": bytes }, { level: 0 }).slice();
  assert.deepEqual(await activityFile(new Response(zip)), bytes);
  for (const i of [6, 8, 14, 18, 22, 30]) {
    const altered = zip.slice();
    altered[i] = altered[i]! ^ 1;
    await assert.rejects(activityFile(new Response(altered)), /valid ZIP/);
  }
  const trailing = new Uint8Array(zip.length + 1);
  trailing.set(zip);
  await assert.rejects(activityFile(new Response(trailing)), /valid ZIP/);
  const view = new DataView(zip.buffer);
  const dir = view.getUint32(zip.length - 6, true);
  // A single-member archive must account for every byte before the directory.
  const gap = new Uint8Array(zip.length + 8);
  gap.set(zip.subarray(0, dir));
  gap.set(zip.subarray(dir), dir + 8);
  new DataView(gap.buffer).setUint32(gap.length - 6, dir + 8, true);
  await assert.rejects(activityFile(new Response(gap)), /valid ZIP/);
  // Streaming ZIP writers put the CRC and sizes in a descriptor after the file.
  const descriptor = new Uint8Array(zip.length + 16);
  descriptor.set(zip.subarray(0, dir));
  descriptor.set([80, 75, 7, 8], dir);
  descriptor.set(zip.subarray(14, 26), dir + 4);
  descriptor.set(zip.subarray(dir), dir + 16);
  descriptor.fill(0, 14, 26);
  descriptor[6] = 8;
  descriptor[dir + 16 + 8] = 8;
  new DataView(descriptor.buffer).setUint32(descriptor.length - 6, dir + 16, true);
  assert.deepEqual(await activityFile(new Response(descriptor)), bytes);
  descriptor[dir + 4] = descriptor[dir + 4]! ^ 1;
  await assert.rejects(activityFile(new Response(descriptor)), /valid ZIP/);
});

test("FIT reads big-endian records and compressed timestamps across a 32-second rollover", () => {
  // Separate wire fixture: 12-byte header, local record 1, developer field, enhanced altitude.
  const body = [
    64, 0, 0, 0, 0, 1, 0, 1, 0, 0, 4, 97, 0, 1, 0, 20, 3, 253, 4, 134, 5, 4, 134, 78, 4, 134, 1, 0,
    2, 0, 1, 0, 0, 0, 31, 0, 0, 0, 0, 0, 0, 9, 196, 11, 12, 0xa2, 0, 0, 3, 232, 0, 0, 9, 206, 13,
    14, 66, 0, 0, 18, 0, 1, 5, 1, 0, 2, 1,
  ];
  const file = Uint8Array.from([12, 32, 0, 0, body.length, 0, 0, 0, 46, 70, 73, 84, ...body, 0, 0]);
  new DataView(file.buffer).setUint16(file.length - 2, fitCrc(file.subarray(0, -2)), true);
  assert.deepEqual(
    decodeRun(file).points.map((p) => [p.t, p.distance, p.altitude]),
    [
      [0, 0, 0],
      [3, 10, 2],
    ],
  );
});

test("download uses the exact id, one warm GET, and no raw device or location data", async () => {
  let requests = 0;
  const provider = new GarminPersonalProvider(
    garmin(
      "synthetic",
      async (url, init) => {
        requests++;
        assert.equal(
          url,
          "https://personal.connectapi.garmin.com/download-service/files/activity/123",
        );
        assert.equal(init.method, "GET");
        assert.match(new Headers(init.headers).get("Accept") ?? "", /application\/zip/);
        return archive(encodeRun(run));
      },
      { value: "demo", renewAt: Date.now() + 30000 },
    ),
  );
  await assert.rejects(provider.getRun("../123"), /ID/);
  const data = await provider.getRun("123");
  assert.equal(requests, 1);
  assert.doesNotMatch(JSON.stringify(data), /123456789|987654321|1100000000|private/);
  assert.throws(() => timeline(data, { interval_seconds: 10, start_s: 30 }, none), /inside/);
  assert.throws(
    () =>
      timeline(
        { points: [point(0, 0), point(3601, 100)], timers: [] },
        { interval_seconds: 10 },
        none,
      ),
    /360|coarser/,
  );
});
