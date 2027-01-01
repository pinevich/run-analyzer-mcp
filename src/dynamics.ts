import { z } from "zod";
import { pace, round } from "./metrics.ts";
import { lapLabels, type Mechanics, type Run } from "./fit.ts";
import { UserError, type Warn } from "./provider.ts";

const measurement = z.number().nullable();
const metrics = z.strictObject({
  distance_m: measurement,
  timer_s: z.number(),
  pace_s_per_km: measurement,
  avg_hr_bpm: measurement,
  avg_cadence_spm: measurement,
  covered_s: z
    .number()
    .describe(
      "Active seconds excluding recording gaps. Check coverage for each sensor separately.",
    ),
  hr_covered_s: z.number(),
  cadence_covered_s: z.number(),
  elevation_covered_s: z.number(),
});
export const splitsSchema = z.strictObject({
  splits: z.array(
    metrics.extend({
      km: z.int(),
      partial: z.boolean(),
      max_hr_bpm: measurement,
      ascent_m: measurement,
      descent_m: measurement,
    }),
  ),
});
export const timelineSchema = z.strictObject({
  interval_seconds: z.int(),
  windows: z.array(
    metrics.extend({
      start_s: z.number(),
      end_s: z.number(),
      paused_s: z.number(),
      avg_elevation_m: measurement,
    }),
  ),
});
export type WindowQuery = { interval_seconds: number; start_s?: number; end_s?: number };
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
    up: 0,
    down: 0,
  };
}
type Bucket = ReturnType<typeof bucket>;
function stats(b: Bucket) {
  return {
    timer_s: round(b.timer),
    covered_s: round(b.covered),
    hr_covered_s: round(b.hrTime),
    cadence_covered_s: round(b.cadenceTime),
    elevation_covered_s: round(b.altTime),
    distance_m: b.unknown ? null : round(b.distance),
    pace_s_per_km: b.unknown ? null : pace(b.distance, b.timer),
    avg_hr_bpm: b.hrTime ? round(b.hr / b.hrTime) : null,
    avg_cadence_spm: b.cadenceTime ? round(b.cadence / b.cadenceTime) : null,
  };
}

// Walk adjacent records once. Divide movement among running seconds only, then
// clip at either elapsed-time or kilometre boundaries. Timer stops can span windows.
function aggregate({ points, timers }: Run, warn: Warn, query?: WindowQuery) {
  const last = points.at(-1)!;
  const start = query?.start_s ?? 0,
    end = Math.min(query?.end_s ?? last.t, last.t);
  if (start >= end) throw new UserError("Choose a time range inside the run.");
  const width = query?.interval_seconds ?? 1000;
  if (!query && (points[0]!.distance === null || points[0]!.distance! > 10 || !last.distance))
    throw new UserError("Splits require cumulative distance from the start of the run.");
  const count = Math.ceil((query ? end - start : last.distance!) / width);
  if (count > 360)
    throw new UserError("Too many rows. Use a shorter timeline range or coarser interval.");
  const buckets = Array.from({ length: count }, bucket);
  const issues = new Set<string>();
  if (query?.end_s !== undefined && query.end_s > last.t)
    issues.add("The requested range extends beyond the final recorded sample.");
  if (!timers.length) issues.add("No timer events. Elapsed time is used as timer time.");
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
    const d0 = i === 1 && a.t === 0 && (a.distance ?? Infinity) <= 10 ? 0 : a.distance;
    const reset = a.distance !== null && b.distance !== null && b.distance < a.distance;
    const delta = d0 === null || b.distance === null || reset ? null : b.distance - d0;
    if (!query && (delta === null || (!active && delta > 0)))
      throw new UserError("Missing, reset or paused distance prevents reliable splits.");
    if (!active) {
      if (query && delta && a.t < end && b.t > start)
        issues.add("Distance recorded during a pause was excluded.");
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
          issues.add("Some windows lack reliable distance or pace.");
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
          if (a.altitude !== null && b.altitude !== null) {
            const slope = (b.altitude - a.altitude) / active;
            out.altitude += seconds * (a.altitude + slope * (elapsed + (lo + hi) / 2 - from));
            out.altTime += seconds;
            out.up += Math.max(0, slope * seconds);
            out.down += Math.max(0, -slope * seconds);
          }
        }
        if (hi >= to - 1e-8 || (query && hi >= end)) break;
      }
      elapsed += to - from;
    }
  }
  for (const b of buckets) {
    if (b.hrTime < b.covered - 1e-6) issues.add("Heart rate is missing for some active time.");
    if (b.cadenceTime < b.covered - 1e-6) issues.add("Cadence is missing for some active time.");
    if (b.altTime < b.covered - 1e-6) issues.add("Elevation is missing for some active time.");
  }
  for (const message of issues)
    warn({ component: "activity", ...new UserError(message).details() });
  return { buckets, start, end };
}

export function splits(run: Run, warn: Warn) {
  const { buckets } = aggregate(run, warn);
  return {
    splits: buckets.map((b, i) => {
      const elevation = b.altTime > 0 && Math.abs(b.altTime - b.timer) < 1e-6;
      return {
        ...stats(b),
        km: i + 1,
        partial: round(b.distance) < 1000,
        max_hr_bpm: b.max || null,
        ascent_m: elevation ? round(b.up) : null,
        descent_m: elevation ? round(b.down) : null,
      };
    }),
  };
}

export function timeline(run: Run, query: WindowQuery, warn: Warn) {
  const { buckets, start, end } = aggregate(run, warn, query);
  const width = query.interval_seconds;
  return {
    interval_seconds: width,
    windows: buckets.map((b, i) => {
      const from = start + i * width,
        to = Math.min(end, from + width);
      return {
        ...stats(b),
        start_s: from,
        end_s: to,
        paused_s: round(to - from - b.timer),
        avg_elevation_m: b.altTime ? round(b.altitude / b.altTime) : null,
      };
    }),
  };
}

const sensor = z.strictObject({ mean: z.number(), covered_s: z.number() }).optional();
const halfSchema = metrics.extend({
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
  midpoint_s: z.number(),
  first_half: halfSchema,
  second_half: halfSchema,
  pace_change_s_per_km: measurement,
  cadence_change_spm: measurement,
  window_seconds: z.number(),
  speed_cv_pct: measurement,
  efficiency_loss_pct: measurement,
  withheld_reasons: z.array(z.string()),
  labeled_laps: z.array(
    z.strictObject({
      lap: z.int(),
      label: z.enum(lapLabels),
      timer_s: measurement,
      distance_m: measurement,
      avg_hr_bpm: measurement,
    }),
  ),
});
function half(b: Bucket) {
  return {
    ...stats(b),
    mechanics: Object.fromEntries(
      Object.entries(b.mechanics).map(([key, s]) => [
        key,
        { mean: round(s.total / s.seconds), covered_s: round(s.seconds) },
      ]),
    ),
  };
}
export function dynamics(run: Run, warn: Warn) {
  const elapsed = run.points.at(-1)!.t,
    midpoint_s = elapsed / 2;
  const { buckets } = aggregate(run, warn, { interval_seconds: midpoint_s });
  const a = buckets[0]!,
    b = buckets[1]!;
  const first_half = half(a),
    second_half = half(b);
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
  const reasons: string[] = [];
  if (elapsed < 1800) reasons.push("Under 30 minutes.");
  if (!run.timers.length || a.timer + b.timer !== elapsed) reasons.push("Paused or unknown timer.");
  if (buckets.some((h) => h.unknown || !h.distance || !h.hr || h.hrTime < h.timer))
    reasons.push("Incomplete distance or HR.");
  if (buckets.some((h) => h.altTime < h.timer || h.up + h.down > h.distance * 0.02))
    reasons.push("Missing elevation or over 20 m total vertical change per km in a half.");
  if (cv === null || cv > 5) reasons.push("Insufficient steady speed windows.");
  const laps = run.labeledLaps ?? [];
  if (laps.some((l) => ["interval", "rest", "recovery"].includes(l.label)))
    reasons.push("Device reports intervals or recovery.");
  if (laps.length && laps.length !== run.lapCount)
    warn({
      component: "activity",
      ...new UserError("Only labeled laps are shown, up to 360.").details(),
    });
  const change = (x: number | null, y: number | null) =>
    x === null || y === null ? null : round(y - x);
  return {
    midpoint_s,
    first_half,
    second_half,
    window_seconds,
    pace_change_s_per_km: change(first_half.pace_s_per_km, second_half.pace_s_per_km),
    cadence_change_spm: change(first_half.avg_cadence_spm, second_half.avg_cadence_spm),
    speed_cv_pct: cv === null ? null : round(cv),
    // With complete active coverage, distance / integrated HR is proportional to metres per beat.
    efficiency_loss_pct: reasons.length
      ? null
      : round(100 * (1 - b.distance / b.hr / (a.distance / a.hr))),
    withheld_reasons: reasons,
    labeled_laps: laps,
  };
}
