import { zipSync } from "fflate";
import { fitCrc, type Run } from "../../src/fit.ts";

// Synthetic wire fixture. Keep coordinates and serial sentinels in the input only.
export function encodeRun(run: Run, sport = 1) {
  const bytes: number[] = [];
  const u16 = (v: number) => bytes.push(v & 255, (v >>> 8) & 255);
  const u32 = (v: number) => {
    u16(v);
    u16(v >>> 16);
  };
  const epoch = 1100000000;
  function define(local: number, global: number, fields: number[]) {
    bytes.push(64 + local, 0, 0, global, 0, fields.length / 3, ...fields);
  }
  define(0, 0, [0, 1, 0, 3, 4, 140]);
  bytes.push(0, 4);
  u32(987654321);
  const mechanics = run.points.some((p) => p.mechanics);
  define(1, 20, [
    253,
    4,
    134,
    5,
    4,
    134,
    3,
    1,
    2,
    4,
    1,
    2,
    2,
    2,
    132,
    0,
    4,
    133,
    53,
    1,
    2,
    ...(mechanics ? [7, 2, 132, 39, 2, 132, 41, 2, 132, 83, 2, 132, 84, 2, 132, 85, 2, 132] : []),
  ]);
  define(2, 21, [253, 4, 134, 0, 1, 0, 1, 1, 0]);
  define(3, 19, [9, 4, 134]);
  let lap = 0;
  for (const p of run.points) {
    bytes.push(1);
    u32(epoch + p.t);
    u32(p.distance === null ? 0xffffffff : Math.round(p.distance * 100));
    bytes.push(p.hr ?? 255, p.cadence === null ? 255 : Math.floor(p.cadence / 2));
    u16(p.altitude === null ? 65535 : Math.round((p.altitude + 500) * 5));
    u32(123456789);
    bytes.push(p.cadence === null ? 255 : Math.round((p.cadence % 2) * 64));
    if (mechanics) {
      const m = p.mechanics;
      for (const [value, scale] of [
        [m?.power_w, 1],
        [m?.vertical_oscillation_mm, 10],
        [m?.ground_contact_ms, 10],
        [m?.vertical_ratio_pct, 100],
        [m?.ground_contact_balance_pct, 100],
        [m?.step_length_mm, 10],
      ] as const)
        u16(value === undefined ? 65535 : Math.round(value * scale));
    }
    if (
      !run.labeledLaps &&
      p.distance !== null &&
      p.distance >= (lap === 0 ? 500 : 2109.34) &&
      lap < 2
    ) {
      bytes.push(3);
      u32(lap++ === 0 ? 50000 : 160934);
    }
  }
  if (run.labeledLaps) {
    const elevation = run.labeledLaps.some(
      (l) => l.ascent_m !== undefined || l.descent_m !== undefined,
    );
    const extended = run.labeledLaps.some(
      (l) =>
        l.trigger != null ||
        l.workout_step_index != null ||
        l.elapsed_s != null ||
        l.start_s != null ||
        l.end_s != null,
    );
    define(3, 19, [
      8,
      4,
      134,
      9,
      4,
      134,
      15,
      1,
      2,
      23,
      1,
      0,
      ...(extended ? [24, 1, 0, 71, 2, 132, 7, 4, 134, 2, 4, 134, 253, 4, 134] : []),
      ...(elevation ? [21, 2, 132, 22, 2, 132] : []),
    ]);
    for (const l of run.labeledLaps) {
      bytes.push(3);
      u32(l.timer_s === null ? 0xffffffff : l.timer_s * 1000);
      u32(l.distance_m === null ? 0xffffffff : l.distance_m * 100);
      bytes.push(
        l.avg_hr_bpm ?? 255,
        l.label === null
          ? 255
          : ["active", "rest", "warmup", "cooldown", "recovery", "interval", "other"].indexOf(
              l.label,
            ),
      );
      if (extended) {
        bytes.push(
          l.trigger === "distance"
            ? 2
            : l.trigger === "time"
              ? 1
              : l.trigger === "session_end"
                ? 7
                : l.trigger === "manual"
                  ? 0
                  : 255,
        );
        u16(l.workout_step_index ?? 65535);
        u32(l.elapsed_s == null ? 0xffffffff : Math.round(l.elapsed_s * 1000));
        u32(l.start_s == null ? 0xffffffff : epoch + l.start_s);
        u32(l.end_s == null ? 0xffffffff : epoch + l.end_s);
      }
      if (elevation) {
        u16(l.ascent_m ?? 65535);
        u16(l.descent_m ?? 65535);
      }
    }
  }
  for (const e of run.timers) {
    bytes.push(2);
    u32(epoch + e.t);
    bytes.push(0, e.running ? 0 : 4);
  }
  define(4, 18, [
    2,
    4,
    134,
    5,
    1,
    0,
    ...(run.sessionElapsed === undefined ? [] : [7, 4, 134]),
    ...(run.sessionAscent === undefined ? [] : [22, 2, 132, 23, 2, 132]),
  ]);
  bytes.push(4);
  u32(epoch);
  bytes.push(sport);
  if (run.sessionElapsed !== undefined) u32(Math.round(run.sessionElapsed * 1000));
  if (run.sessionAscent !== undefined) {
    u16(run.sessionAscent);
    u16(run.sessionDescent ?? 65535);
  }
  const file = new Uint8Array(bytes.length + 16);
  file.set([14, 32, 0, 0, 0, 0, 0, 0, 46, 70, 73, 84]);
  const view = new DataView(file.buffer);
  view.setUint32(4, bytes.length, true);
  view.setUint16(12, fitCrc(file.subarray(0, 12)), true);
  file.set(bytes, 14);
  view.setUint16(file.length - 2, fitCrc(file.subarray(14, -2)), true);
  return file;
}

export function demoArchive(duration: number, distance: number, hr: number, gain: number) {
  const points = Array.from({ length: duration + 1 }, (_, t) => ({
    t,
    distance: (distance * t) / duration,
    hr,
    cadence: 170,
    altitude: 30 + (gain * t) / duration,
  }));
  const file = encodeRun({
    points,
    timers: [
      { t: 0, running: true },
      { t: duration, running: false },
    ],
  });
  return zipSync({ "fictional.fit": file }).slice();
}
