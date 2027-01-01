import { z } from "zod";
import { pace, round } from "./metrics.ts";
import { lapLabels, lapTriggers, type Mechanics, type Run } from "./fit.ts";
import { UserError, type Warn } from "./provider.ts";

const measurement = z.number().nullable();
const metrics = z.strictObject({
  distance_m: measurement,
  timer_s: z.number(),
  pace_s_per_km: measurement,
  avg_hr_bpm: measurement,
  avg_power_w: measurement,
  power_covered_s: z.number(),
  avg_cadence_spm: measurement,
  covered_s: z
    .number()
    .describe(
      "Active seconds excluding recording gaps. Check coverage for each sensor separately.",
    ),
  hr_covered_s: z.number(),
  cadence_covered_s: z.number(),
});
const sessionElevation = {
  session_ascent_m: measurement.describe("Whole-session ascent recorded in FIT."),
  session_descent_m: measurement.describe("Whole-session descent recorded in FIT."),
};
export const splitsSchema = z.strictObject({
  ...sessionElevation,
  excluded_paused_distance_m: z
    .number()
    .nonnegative()
    .describe(
      "Distance increases wholly inside recorded timer pauses, excluded before placing kilometre boundaries.",
    ),
  splits: z.array(
    metrics.extend({
      km: z.int(),
      partial: z.boolean(),
      max_hr_bpm: measurement,
    }),
  ),
});
export const timelineField = z.enum(["distance", "pace", "hr", "power", "cadence", "elevation"]);
export const timelineSchema = z.strictObject({
  interval_seconds: z.int(),
  next_start_s: z
    .int()
    .optional()
    .describe(
      "First elapsed second not returned because of the row limit. Continue with start_s and the same interval.",
    ),
  windows: z.array(
    metrics
      .partial()
      .required({ timer_s: true, covered_s: true })
      .extend({
        start_s: z.number(),
        end_s: z.number(),
        paused_s: measurement,
        low_movement: z
          .literal(true)
          .optional()
          .describe(
            "Pace is based on movement below 0.5 m/s. Consider skipping this point in pace charts.",
          ),
        avg_elevation_m: measurement.optional(),
        elevation_covered_s: z.number().optional(),
      }),
  ),
});
export const pausesSchema = z.strictObject({
  elapsed_s: z.number(),
  timer_s: measurement,
  paused_s: measurement,
  pauses: z
    .array(
      z.strictObject({
        start_s: z.number(),
        end_s: measurement,
        duration_s: measurement,
      }),
    )
    .max(360)
    .nullable(),
});

// Require an unambiguous initial state and alternating transitions in file order.
function timerIssue({ timers, points }: Run) {
  if (!timers.length) return "No timer events.";
  const end = points.at(-1)!.t;
  if (
    timers[0]!.t !== 0 ||
    timers.some(
      ({ t, running }, i) =>
        running !== (i % 2 === 0) || t > end || (i > 0 && t <= timers[i - 1]!.t),
    )
  )
    return "Incomplete or ambiguous timer events.";
  return null;
}

export function pauses(run: Run, warn: Warn): z.infer<typeof pausesSchema> {
  const elapsed_s = run.points.at(-1)!.t;
  const issue = timerIssue(run);
  if (issue) {
    warn({ component: "activity", ...new UserError(issue).details() });
    return { elapsed_s, timer_s: null, paused_s: null, pauses: null };
  }
  const rows = [];
  let paused_s = 0;
  for (let i = 1; i < run.timers.length; i += 2) {
    const start_s = run.timers[i]!.t;
    if (start_s === elapsed_s) break; // Final timer stop finishes the recording.
    if (rows.length === 360) throw new UserError("More than 360 pauses. No partial list returned.");
    const end_s = run.timers[i + 1]?.t;
    if (end_s === undefined) {
      warn({
        component: "activity",
        ...new UserError("Timer stop without a recorded restart.").details(),
      });
      rows.push({ start_s, end_s: null, duration_s: null });
      return { elapsed_s, timer_s: null, paused_s: null, pauses: rows };
    }
    const duration_s = end_s - start_s;
    rows.push({ start_s, end_s, duration_s });
    paused_s += duration_s;
  }
  return { elapsed_s, timer_s: elapsed_s - paused_s, paused_s, pauses: rows };
}
export type WindowQuery = {
  interval_seconds: number;
  start_s?: number;
  end_s?: number;
  fields?: z.infer<typeof timelineField>[];
};
function requested(query: WindowQuery | undefined, field: z.infer<typeof timelineField>) {
  return !query?.fields || query.fields.includes(field);
}
function bucket() {
  return {
    mechanics: {} as Partial<Record<keyof Mechanics, { total: number; seconds: number }>>,
    timer: 0,
    covered: 0,
    distance: 0,
    unknown: false,
    hr: 0,
    hrTime: 0,
    max: 0,
    cadence: 0,
    cadenceTime: 0,
    altitude: 0,
    altTime: 0,
  };
}
type Bucket = ReturnType<typeof bucket>;
function stats(b: Bucket) {
  const power = b.mechanics.power_w;
  return {
    avg_power_w: power ? round(power.total / power.seconds) : null,
    power_covered_s: round(power?.seconds ?? 0),
    timer_s: round(b.timer),
    covered_s: round(b.covered),
    hr_covered_s: round(b.hrTime),
    cadence_covered_s: round(b.cadenceTime),
    distance_m: b.unknown ? null : round(b.distance),
    pace_s_per_km: b.unknown ? null : pace(b.distance, b.timer),
    avg_hr_bpm: b.hrTime ? round(b.hr / b.hrTime) : null,
    avg_cadence_spm: b.cadenceTime ? round(b.cadence / b.cadenceTime) : null,
  };
}

// Establish the active distance axis before allocating kilometre buckets.
// FIT distances use centimetres; subtract in those units to avoid a phantom
// final split when several fractional adjustments add up to a whole kilometre.
function splitDistances(points: Run["points"], timers: Run["timers"]) {
  const distances = new Float64Array(points.length);
  let stop = 1,
    excludedCm = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!,
      b = points[i]!;
    if (a.distance === null || b.distance === null)
      throw new UserError("Missing cumulative distance prevents reliable splits.");
    if (b.distance < a.distance)
      throw new UserError("A cumulative distance reset prevents reliable splits.");
    while (stop + 1 < timers.length && timers[stop + 1]!.t <= a.t) stop += 2;
    const paused = timers[stop],
      restart = timers[stop + 1];
    if (paused && paused.t <= a.t && b.distance > a.distance) {
      if (!restart)
        throw new UserError("Distance increased after a timer stop without a recorded restart.");
      if (b.t <= restart.t) excludedCm += Math.round((b.distance - a.distance) * 100);
    }
    distances[i] = (Math.round(b.distance * 100) - excludedCm) / 100;
  }
  const total = distances.at(-1)!;
  if (total <= 0) throw new UserError("No active distance for kilometre splits.");
  return { distances, total, excluded: excludedCm / 100 };
}

// Divide movement among running seconds only, then
// clip at either elapsed-time or kilometre boundaries. Timer stops can span windows.
function aggregate(run: Run, warn: Warn, query?: WindowQuery, includeAltitude = false) {
  const { points } = run;
  const issue = timerIssue(run);
  const timers = issue ? [] : run.timers;
  const last = points.at(-1)!;
  const start = query?.start_s ?? 0,
    end = Math.min(query?.end_s ?? last.t, last.t);
  if (start >= end) throw new UserError("Choose a time range inside the run.");
  const width = query?.interval_seconds ?? 1000;
  if (!query && (points[0]!.distance === null || points[0]!.distance! > 10 || !last.distance))
    throw new UserError("Splits require cumulative distance from the start of the run.");
  const axis = query ? null : splitDistances(points, timers);
  const count = Math.ceil((axis ? axis.total : end - start) / width);
  if (count > 360)
    throw new UserError("Too many rows. Use a shorter timeline range or coarser interval.");
  const buckets = Array.from({ length: count }, bucket);
  const issues = new Set<string>();
  let adjusted = !!axis?.excluded;
  const usesDistance = requested(query, "distance") || requested(query, "pace");
  if (query?.end_s !== undefined && query.end_s > last.t)
    issues.add("The requested range extends beyond the final recorded sample.");
  if (issue) issues.add(`${issue} Elapsed time is used as timer time.`);
  let event = 0,
    running = true;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!,
      b = points[i]!;
    const spans: { from: number; to: number }[] = [];
    let active = 0;
    for (let from = a.t; from < b.t;) {
      while (event < timers.length && timers[event]!.t <= from) running = timers[event++]!.running;
      const to = Math.min(b.t, timers[event]?.t ?? b.t);
      if (running) {
        spans.push({ from, to });
        active += to - from;
      }
      from = to;
    }
    const d0 = axis
      ? axis.distances[i - 1]!
      : i === 1 && a.t === 0 && (a.distance ?? Infinity) <= 10
        ? 0
        : a.distance;
    const d1 = axis ? axis.distances[i]! : b.distance;
    const reset = a.distance !== null && b.distance !== null && b.distance < a.distance;
    const delta = d0 === null || d1 === null || reset ? null : d1 - d0;
    if (!active) {
      if (query && usesDistance && delta && a.t < end && b.t > start) adjusted = true;
      continue;
    }
    const gap = active > 30;
    const speed = delta === null ? 0 : delta / active;
    let elapsed = 0;
    for (const { from, to } of spans) {
      const initial = (d0 ?? 0) + speed * elapsed;
      const first = query
        ? Math.max(0, Math.floor((from - start) / width))
        : Math.min(count - 1, Math.floor((initial + 1e-7) / width));
      for (let k = first; k < count; k++) {
        const left = query ? start + k * width : k * width;
        const lo = query
          ? Math.max(from, left)
          : speed
            ? Math.max(from, from + (left - initial) / speed)
            : from;
        const hi = query
          ? Math.min(to, left + width, end)
          : speed
            ? Math.min(to, from + (left + width - initial) / speed)
            : to;
        if (hi <= lo + 1e-8) break;
        const out = buckets[k]!,
          seconds = hi - lo;
        out.timer += seconds;
        if (delta === null || (gap && query)) {
          out.unknown = true;
          if (usesDistance) issues.add("Some windows lack reliable distance or pace.");
        } else out.distance += speed * seconds;
        if (gap) {
          issues.add("Recording gap over 30 active seconds. Sensor averages exclude gaps.");
          if (!query && hi < to - 1e-8)
            throw new UserError("Recording gap crosses a kilometre boundary.");
        } else {
          out.covered += seconds;
          if (b.mechanics)
            for (const key of Object.keys(b.mechanics) as (keyof Mechanics)[]) {
              const sensor = (out.mechanics[key] ??= { total: 0, seconds: 0 });
              sensor.total += b.mechanics[key]! * seconds;
              sensor.seconds += seconds;
            }
          if (b.hr !== null) {
            out.hr += seconds * b.hr;
            out.hrTime += seconds;
            out.max = Math.max(out.max, b.hr);
          }
          if (b.cadence !== null) {
            out.cadence += seconds * b.cadence;
            out.cadenceTime += seconds;
          }
          if (includeAltitude && a.altitude !== null && b.altitude !== null) {
            const slope = (b.altitude - a.altitude) / active;
            out.altitude += seconds * (a.altitude + slope * (elapsed + (lo + hi) / 2 - from));
            out.altTime += seconds;
          }
        }
        if (hi >= to - 1e-8 || (query && hi >= end)) break;
      }
      elapsed += to - from;
    }
  }
  for (const b of buckets) {
    if (requested(query, "hr") && b.hrTime < b.covered - 1e-6)
      issues.add("Heart rate is missing for some active time.");
    if (requested(query, "cadence") && b.cadenceTime < b.covered - 1e-6)
      issues.add("Cadence is missing for some active time.");
    if (query?.fields?.includes("power") && (b.mechanics.power_w?.seconds ?? 0) < b.covered - 1e-6)
      issues.add("Power is missing for some active time.");
    if (includeAltitude && b.altTime < b.covered - 1e-6)
      issues.add("Elevation is missing for some active time.");
  }
  if (adjusted)
    warn({
      component: "activity",
      code: "adjustment",
      message: "Distance recorded during a pause was excluded.",
      retry_after_seconds: null,
    });
  for (const message of issues)
    warn({ component: "activity", ...new UserError(message).details() });
  return { buckets, start, end, issue, excluded: axis?.excluded ?? 0 };
}

export function splits(run: Run, warn: Warn) {
  const { buckets, excluded } = aggregate(run, warn);
  return {
    session_ascent_m: run.sessionAscent ?? null,
    session_descent_m: run.sessionDescent ?? null,
    excluded_paused_distance_m: excluded,
    splits: buckets.map((b, i) => {
      return {
        ...stats(b),
        km: i + 1,
        partial: round(b.distance) < 1000,
        max_hr_bpm: b.max || null,
      };
    }),
  };
}

export function timeline(run: Run, query: WindowQuery, warn: Warn) {
  const { buckets, start, end, issue } = aggregate(run, warn, query, requested(query, "elevation"));
  const last = run.timers.at(-1);
  const open = !issue && last && !last.running && last.t < end ? last.t : null;
  if (open !== null)
    warn({
      component: "activity",
      ...new UserError("Timer stop without a recorded restart.").details(),
    });
  const width = query.interval_seconds;
  return {
    interval_seconds: width,
    windows: buckets.map((b, i) => {
      const from = start + i * width,
        to = Math.min(end, from + width);
      const s = stats(b);
      return {
        timer_s: s.timer_s,
        covered_s: s.covered_s,
        ...(requested(query, "distance") && { distance_m: s.distance_m }),
        ...(requested(query, "pace") && { pace_s_per_km: s.pace_s_per_km }),
        ...(requested(query, "hr") && { avg_hr_bpm: s.avg_hr_bpm, hr_covered_s: s.hr_covered_s }),
        ...(requested(query, "power") && {
          avg_power_w: s.avg_power_w,
          power_covered_s: s.power_covered_s,
        }),
        ...(requested(query, "cadence") && {
          avg_cadence_spm: s.avg_cadence_spm,
          cadence_covered_s: s.cadence_covered_s,
        }),
        ...(requested(query, "pace") &&
          !b.unknown &&
          b.distance > 0 &&
          b.distance < 0.5 * b.timer && { low_movement: true as const }),
        start_s: from,
        end_s: to,
        paused_s: issue || (open !== null && to > open) ? null : round(to - from - b.timer),
        ...(requested(query, "elevation") && {
          avg_elevation_m: b.altTime ? round(b.altitude / b.altTime) : null,
          elevation_covered_s: round(b.altTime),
        }),
      };
    }),
  };
}

const sensor = z.strictObject({ mean: z.number(), covered_s: z.number() }).optional();
const halfSchema = metrics.extend({
  efficiency_m_per_beat: measurement,
  mechanics: z.strictObject({
    power_w: sensor,
    vertical_oscillation_mm: sensor,
    ground_contact_ms: sensor,
    vertical_ratio_pct: sensor,
    ground_contact_balance_pct: sensor,
    step_length_mm: sensor,
  }),
});
export const dynamicsSchema = z.strictObject({
  ...sessionElevation,
  midpoint_s: z.number(),
  first_half: halfSchema,
  second_half: halfSchema,
  pace_change_s_per_km: measurement,
  cadence_change_spm: measurement,
  window_seconds: z.number(),
  complete_speed_windows: z.int().nonnegative(),
  paused_s: measurement,
  lap_clock_s: z
    .number()
    .describe(
      "Elapsed limit for lap offsets. The FIT session can end after the final sensor sample.",
    ),
  speed_cv_pct: measurement,
  efficiency_change_pct: measurement.describe(
    "Second half versus first in metres per heartbeat. Positive means more metres per beat. No adjustment for terrain, pauses or effort.",
  ),
  labeled_laps_complete: z.boolean(),
  labeled_laps: z.array(
    z.strictObject({
      lap: z.int(),
      label: z.enum([...lapLabels, "auto_lap", "session_end", "manual", "unclassified"]),
      timing_source: z.enum(["recorded", "elapsed", "elapsed_sequence", "partial"]).nullable(),
      device_intensity: z
        .enum(lapLabels)
        .nullable()
        .optional()
        .describe("Omitted when identical to label."),
      ascent_m: measurement,
      descent_m: measurement,
      trigger: z.enum(lapTriggers).optional(),
      workout_step_index: z.int().optional(),
      timer_s: measurement,
      distance_m: measurement,
      avg_hr_bpm: measurement,
      max_hr_bpm: measurement,
      avg_power_w: measurement,
      pace_s_per_km: measurement,
      start_s: measurement,
      end_s: measurement,
    }),
  ),
});
function efficiency(b: Bucket, knownTimer: boolean) {
  return knownTimer && !b.unknown && b.distance > 0 && b.hr > 0 && b.hrTime === b.timer
    ? (60 * b.distance) / b.hr
    : null;
}
function half(b: Bucket, efficiencyPerBeat: number | null) {
  return {
    ...stats(b),
    efficiency_m_per_beat: efficiencyPerBeat === null ? null : round(efficiencyPerBeat),
    mechanics: Object.fromEntries(
      Object.entries(b.mechanics).map(([key, s]) => [
        key,
        { mean: round(s.total / s.seconds), covered_s: round(s.seconds) },
      ]),
    ),
  };
}
// A complete sequence of FIT elapsed durations includes stops. Only use
// it when it agrees with the recording and all usable timestamp anchors.
function lapTiming(laps: NonNullable<Run["labeledLaps"]>, complete: boolean, elapsed: number) {
  const bound = (v: number | null | undefined) => (v != null && v >= 0 && v <= elapsed ? v : null);
  const anchors = laps.map(({ start_s, end_s }) => {
    // A reversed or zero-length pair cannot anchor either boundary.
    if (start_s != null && end_s != null && start_s >= end_s) return { start_s: null, end_s: null };
    return { start_s: bound(start_s), end_s: bound(end_s) };
  });
  let totalMs = 0,
    consistent = complete;
  const sequence = laps.map((lap, i) => {
    const start_s = totalMs / 1000;
    if (!lap.elapsed_s || lap.elapsed_s <= 0 || (lap.timer_s ?? 0) > lap.elapsed_s)
      consistent = false;
    totalMs += Math.round((lap.elapsed_s ?? 0) * 1000);
    const end_s = totalMs / 1000;
    const { start_s: start, end_s: end } = anchors[i]!;
    if (
      (start !== null && Math.abs(start - start_s) > 1) ||
      (end !== null && Math.abs(end - end_s) > 1)
    )
      consistent = false;
    return { start_s, end_s };
  });
  consistent =
    consistent && Math.abs(totalMs / 1000 - elapsed) <= 1 && sequence.at(-1)!.start_s < elapsed;
  return laps.map((lap, i) => {
    let { start_s, end_s } = anchors[i]!;
    if (start_s !== null && end_s !== null) {
      return { start_s, end_s, timing_source: "recorded" };
    }
    if (consistent && start_s === null && end_s === null) {
      const span = sequence[i]!;
      const end = i === laps.length - 1 ? elapsed : span.end_s;
      if (span.start_s < end && end <= elapsed)
        return { start_s: span.start_s, end_s: end, timing_source: "elapsed_sequence" };
    }
    const duration = lap.elapsed_s;
    if (duration != null && duration > 0) {
      if (start_s !== null) end_s = bound(Math.round((start_s + duration) * 1000) / 1000);
      else if (end_s !== null) start_s = bound(Math.round((end_s - duration) * 1000) / 1000);
    }
    return {
      start_s,
      end_s,
      timing_source:
        start_s !== null && end_s !== null
          ? "elapsed"
          : start_s !== null || end_s !== null
            ? "partial"
            : null,
    };
  });
}

export function dynamics(run: Run, warn: Warn) {
  const elapsed = run.points.at(-1)!.t,
    midpoint_s = elapsed / 2;
  const { buckets, issue } = aggregate(run, warn, { interval_seconds: midpoint_s });
  const a = buckets[0]!,
    b = buckets[1]!;
  const last = run.timers.at(-1);
  const knownUntil = issue || !last ? 0 : last.running ? elapsed : last.t;
  const first = efficiency(a, knownUntil >= midpoint_s),
    second = efficiency(b, knownUntil >= elapsed);
  const first_half = half(a, first),
    second_half = half(b, second);
  const window_seconds = Math.max(60, Math.ceil(elapsed / 360));
  const windows = aggregate(run, () => {}, { interval_seconds: window_seconds }).buckets;
  const speeds = windows
    .filter((w) => w.timer === window_seconds && !w.unknown)
    .map((w) => w.distance / w.timer);
  const avg = speeds.reduce((sum, s) => sum + s, 0) / speeds.length;
  const cv =
    speeds.length >= 2 && avg
      ? (100 * Math.sqrt(speeds.reduce((sum, s) => sum + (s - avg) ** 2, 0) / speeds.length)) / avg
      : null;
  const paused_s = knownUntil < elapsed ? null : elapsed - a.timer - b.timer;
  const laps = run.labeledLaps ?? [];
  // Watches can mark every ordinary split as "interval". Require separate
  // evidence of a workout step or a recorded rest/recovery phase.
  const recovery = laps.some((l) => l.label === "rest" || l.label === "recovery");
  const classified = laps.map((l) => {
    if (l.label === null) return "unclassified";
    if (l.label !== "interval" || l.workout_step_index != null) return l.label;
    if (l.trigger === "distance" || l.trigger === "time") return "auto_lap";
    if (l.trigger === "session_end") return "session_end";
    if (l.trigger === "manual") return "manual";
    if (recovery) return "interval";
    return "unclassified";
  });
  const complete = laps.length > 0 && laps.length === run.lapCount;
  // Sensor samples can end before the session does. Do not extend the
  // sampled halves or invent sensor readings to cover the remaining time.
  const lap_clock_s = run.sessionElapsed ?? elapsed;
  const timing = lapTiming(laps, complete && lap_clock_s >= elapsed - 1, lap_clock_s);
  if (laps.length && !complete) {
    warn({
      component: "activity",
      ...new UserError("Incomplete device lap list. Up to 360 laps are shown.").details(),
    });
  }
  const change = (x: number | null, y: number | null) =>
    x === null || y === null ? null : round(y - x);
  return {
    midpoint_s,
    first_half,
    second_half,
    window_seconds,
    complete_speed_windows: speeds.length,
    paused_s,
    lap_clock_s,
    pace_change_s_per_km: change(first_half.pace_s_per_km, second_half.pace_s_per_km),
    cadence_change_spm: change(first_half.avg_cadence_spm, second_half.avg_cadence_spm),
    speed_cv_pct: cv === null ? null : round(cv),
    session_ascent_m: run.sessionAscent ?? null,
    session_descent_m: run.sessionDescent ?? null,
    efficiency_change_pct:
      first === null || second === null ? null : round(100 * (second / first - 1)),
    labeled_laps_complete: complete,
    labeled_laps: laps.map((lap, i) => {
      return {
        lap: lap.lap,
        ascent_m: lap.ascent_m ?? null,
        descent_m: lap.descent_m ?? null,
        timer_s: lap.timer_s,
        distance_m: lap.distance_m,
        avg_hr_bpm: lap.avg_hr_bpm,
        label: classified[i]!,
        ...(lap.label !== classified[i] && { device_intensity: lap.label }),
        ...(lap.trigger != null && { trigger: lap.trigger }),
        ...(lap.workout_step_index != null && { workout_step_index: lap.workout_step_index }),
        ...timing[i]!,
        pace_s_per_km: pace(lap.distance_m, lap.timer_s),
        max_hr_bpm: lap.max_hr_bpm ?? null,
        avg_power_w: lap.avg_power_w ?? null,
      };
    }),
  };
}
