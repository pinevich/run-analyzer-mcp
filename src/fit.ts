import { UserError } from "./provider.ts";

export const mechanicsFields = {
  power_w: [7, 1],
  vertical_oscillation_mm: [39, 10],
  ground_contact_ms: [41, 10],
  vertical_ratio_pct: [83, 100],
  ground_contact_balance_pct: [84, 100],
  step_length_mm: [85, 10],
} as const;
export type Mechanics = Partial<Record<keyof typeof mechanicsFields, number>>;
export const lapLabels = [
  "active",
  "rest",
  "warmup",
  "cooldown",
  "recovery",
  "interval",
  "other",
] as const;
export const lapTriggers = [
  "manual",
  "time",
  "distance",
  "position_start",
  "position_lap",
  "position_waypoint",
  "position_marked",
  "session_end",
  "fitness_equipment",
] as const;
type Lap = {
  lap: number;
  label: (typeof lapLabels)[number] | null;
  ascent_m?: number | null;
  descent_m?: number | null;
  timer_s: number | null;
  distance_m: number | null;
  avg_hr_bpm: number | null;
  max_hr_bpm?: number | null;
  avg_power_w?: number | null;
  start_s?: number | null;
  end_s?: number | null;
  trigger?: (typeof lapTriggers)[number] | null;
  workout_step_index?: number | null;
  elapsed_s?: number | null;
};
export type Point = {
  mechanics?: Mechanics;
  t: number;
  distance: number | null;
  hr: number | null;
  cadence: number | null;
  altitude: number | null;
};
export type Run = {
  sessionElapsed?: number;
  sessionAscent?: number;
  sessionDescent?: number;
  points: Point[];
  timers: { t: number; running: boolean }[];
  labeledLaps?: Lap[];
  lapCount?: number;
};

const crcTable = Uint16Array.from({ length: 256 }, (_, i) => {
  for (let bit = 0; bit < 8; bit++) i = (i >>> 1) ^ (i & 1 ? 0xa001 : 0);
  return i;
});
export function fitCrc(bytes: Uint8Array) {
  let crc = 0;
  for (const b of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ b) & 255]!;
  return crc;
}
function valid(ok: unknown): asserts ok {
  if (!ok) throw new UserError("Invalid or unsupported running FIT file.");
}

type Definition = { global: number; little: boolean; size: number; offsets: Map<number, number> };
// Global message -> field number -> FIT base type. Never decode GPS, text or device IDs.
const fields: Record<number, Record<number, number>> = {
  0: { 0: 0 }, // file_id: type
  18: { 5: 0, 2: 134, 7: 134, 22: 132, 23: 132 }, // session: sport, start, elapsed milliseconds and vertical totals
  19: {
    2: 134,
    7: 134,
    8: 134,
    9: 134,
    15: 2,
    16: 2,
    19: 132,
    21: 132,
    22: 132,
    23: 0,
    24: 0,
    71: 132,
  },
  20: {
    2: 132,
    3: 2,
    4: 2,
    5: 134,
    53: 2,
    78: 134,
    ...Object.fromEntries(Object.values(mechanicsFields).map(([id]) => [id, 132])),
  }, // record
  21: { 0: 0, 1: 0 }, // event
};

export function decodeRun(bytes: Uint8Array): Run {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  const header = bytes[0];
  valid(
    (header === 12 || header === 14) &&
      bytes.length >= header + 2 &&
      view.getUint32(8) === 0x2e464954,
  );
  const end = header + view.getUint32(4, true);
  valid(end + 2 === bytes.length && fitCrc(bytes) === 0);
  if (header === 14 && view.getUint16(12, true) !== 0) valid(fitCrc(bytes.subarray(0, 14)) === 0);
  let pos: number = header;
  const definitions = new Map<number, Definition>();
  const labeledLaps: Lap[] = [];
  let lapCount = 0;
  const keys = Object.keys(mechanicsFields) as (keyof Mechanics)[];
  let lastTime: number | undefined, start: number | undefined;
  let sessions = 0,
    files = 0,
    messages = 0;
  let sessionElapsed: number | undefined;
  let sessionAscent: number | undefined, sessionDescent: number | undefined;
  const points: Point[] = [],
    timers: Run["timers"] = [];
  while (pos < end) {
    valid(++messages <= 60000);
    const tag = bytes[pos++]!;
    const compressed = Boolean(tag & 128);
    const local = compressed ? (tag >> 5) & 3 : tag & 15;
    if (!compressed && tag & 64) {
      valid(pos + 5 <= end && bytes[pos + 1]! <= 1);
      const little = bytes[pos + 1] === 0;
      const global = view.getUint16(pos + 2, little);
      const count = bytes[pos + 4]!;
      pos += 5;
      const offsets = new Map<number, number>();
      let size = 0;
      valid(pos + 3 * count <= end);
      for (let i = 0; i < count; i++, pos += 3) {
        const id = bytes[pos]!,
          width = bytes[pos + 1]!,
          type = bytes[pos + 2]!;
        const expected = id === 253 ? 134 : fields[global]?.[id];
        if (expected !== undefined) {
          valid(
            type === expected &&
              width === (type === 134 ? 4 : type === 132 ? 2 : 1) &&
              !offsets.has(id),
          );
          offsets.set(id, size);
        }
        size += width;
      }
      if (tag & 32) {
        const extra = bytes[pos++]!;
        valid(pos + 3 * extra <= end);
        for (let i = 0; i < extra; i++, pos += 3) size += bytes[pos + 1]!;
      }
      valid(size > 0);
      definitions.set(local, { global, little, size, offsets });
      continue;
    }
    const def = definitions.get(local);
    valid(def);
    const { global, little, size, offsets } = def;
    const skip = compressed && offsets.has(253) ? 4 : 0;
    valid(!skip || offsets.get(253) === 0);
    const base = pos - skip;
    pos += size - skip;
    valid(pos <= end);
    function read(id: number) {
      const offset = offsets.get(id);
      if (offset === undefined) return null;
      const type = id === 253 ? 134 : fields[global]?.[id];
      const value =
        type === 134
          ? view.getUint32(base + offset, little)
          : type === 132
            ? view.getUint16(base + offset, little)
            : view.getUint8(base + offset);
      return value === (type === 134 ? 0xffffffff : type === 132 ? 65535 : 255) ? null : value;
    }
    let t = compressed ? null : read(253);
    if (compressed) {
      valid(lastTime !== undefined);
      t = lastTime + (((tag & 31) - (lastTime & 31) + 32) % 32);
    }
    if (t !== null) lastTime = t;
    if (global === 0) valid(++files === 1 && read(0) === 4);
    if (global === 18) {
      if (++sessions !== 1 || read(5) !== 1)
        throw new UserError("Only a single running session is supported.");
      start = read(2) ?? undefined;
      const duration = read(7);
      if (duration && duration <= 86400000) sessionElapsed = duration / 1000;
      sessionAscent = read(22) ?? undefined;
      sessionDescent = read(23) ?? undefined;
    }
    if (global === 21 && read(0) === 0) {
      const type = read(1);
      valid(t !== null && type !== null && [0, 1, 4, 8, 9].includes(type) && timers.length < 4096);
      timers.push({ t, running: type === 0 });
    }
    if (global === 19) {
      lapCount++;
      const label = lapLabels[read(23) ?? -1];
      if (labeledLaps.length < 360) {
        const timer = read(8),
          elapsed = read(7),
          distance = read(9);
        labeledLaps.push({
          lap: lapCount,
          label: label ?? null,
          ascent_m: read(21),
          descent_m: read(22),
          trigger: lapTriggers[read(24) ?? -1] ?? null,
          workout_step_index: read(71),
          elapsed_s: elapsed === null ? null : elapsed / 1000,
          timer_s: timer === null ? null : timer / 1000,
          distance_m: distance === null ? null : distance / 100,
          avg_hr_bpm: read(15) || null,
          max_hr_bpm: read(16) || null,
          avg_power_w: read(19),
          start_s: read(2),
          end_s: t,
        });
      }
    }
    if (global !== 20) continue;
    valid(t !== null && points.length < 30000 && (!points.length || points.at(-1)!.t < t));
    const distance = read(5),
      altitude = read(78) ?? read(2),
      cadence = read(4);
    let mechanics: Mechanics | undefined;
    for (const key of keys) {
      const [id, scale] = mechanicsFields[key],
        value = read(id);
      if (value !== null) (mechanics ??= {})[key] = value / scale;
    }
    points.push({
      ...(mechanics && { mechanics }),
      t,
      distance: distance === null ? null : distance / 100,
      hr: read(3) || null,
      cadence: cadence === null ? null : 2 * (cadence + (read(53) ?? 0) / 128),
      altitude: altitude === null ? null : altitude / 5 - 500,
    });
  }
  valid(files === 1 && sessions === 1 && points.length >= 2);
  const first = points[0]!;
  const firstStart = timers.find((timer) => timer.running && timer.t <= first.t);
  const origin = start ?? firstStart?.t ?? first.t;
  valid(origin <= first.t && points.at(-1)!.t - origin <= 86400);
  for (const point of points) point.t -= origin;
  for (const timer of timers) timer.t -= origin;
  for (const lap of labeledLaps) {
    if (lap.start_s != null) lap.start_s -= origin;
    if (lap.end_s != null) lap.end_s -= origin;
  }
  if (first.t > 0) points.unshift({ t: 0, distance: 0, hr: null, cadence: null, altitude: null });
  return {
    points,
    timers,
    ...(sessionElapsed && { sessionElapsed }),
    ...(sessionAscent !== undefined && { sessionAscent }),
    ...(sessionDescent !== undefined && { sessionDescent }),
    ...(labeledLaps.length && { labeledLaps, lapCount }),
  };
}
