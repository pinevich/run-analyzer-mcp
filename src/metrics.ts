import { UserError, type Activity, type DateRange, type RecoveryDay } from "./provider.ts";

const day = 86400000;
// ISO date-only strings are UTC for arithmetic. Never parse a runner's local timestamp as an instant.
export function dates({ start, end }: DateRange, limit: number) {
  const from = Date.parse(start);
  const n = (Date.parse(end) - from) / day + 1;
  if (!Number.isInteger(n) || n < 1 || n > limit)
    throw new UserError(
      `end: Must be on or after start. Request 1 to ${limit} days including both dates.`,
      "invalid_argument",
    );
  const days = Array.from({ length: n }, (_, i) =>
    new Date(from + i * day).toISOString().slice(0, 10),
  );
  if (days[0] !== start || days.at(-1) !== end)
    throw new UserError(
      "start/end: Use valid calendar dates in YYYY-MM-DD format.",
      "invalid_argument",
    );
  return days;
}
export function round(n: number) {
  return Math.round(n * 100) / 100;
}
function avg(ns: (number | null)[]) {
  const valid = ns.filter((v) => v !== null);
  return {
    mean: valid.length ? round(valid.reduce((a, b) => a + b, 0) / valid.length) : null,
    days: valid.length,
  };
}
export function sum(ns: (number | null)[]) {
  return ns.includes(null) ? null : ns.reduce<number>((a, b) => a + (b ?? 0), 0);
}
export function pace(meters: number | null, seconds: number | null) {
  return meters && seconds ? Math.round((1000 * seconds) / meters) : null;
}
function period(days: string[]) {
  return { start: days[0]!, end: days.at(-1)!, calendar_days: days.length };
}
export type Alignment = "start" | "monday";
export function blocks(calendar: string[], alignment: Alignment = "start") {
  const weeks = [];
  for (let i = 0; i < calendar.length;) {
    const size = alignment === "monday" ? 7 - ((new Date(calendar[i]!).getUTCDay() + 6) % 7) : 7;
    weeks.push(calendar.slice(i, i + size));
    i += size;
  }
  return weeks;
}
export function summarize(
  calendar: string[],
  sport: string,
  items: Activity[],
  alignment?: Alignment,
) {
  if (items.some((a) => !a.start_local))
    throw new UserError("Cannot group an activity without a local date.");
  const periods = [];
  for (const days of blocks(calendar, alignment)) {
    const group = items.filter((a) => days.includes(a.start_local!.slice(0, 10)));
    const distance = sum(group.map((a) => a.distance_m));
    const duration = sum(group.map((a) => a.duration_s));
    periods.push({
      ...period(days),
      sessions: group.length,
      distance_km: distance === null ? null : round(distance / 1000),
      duration_s: duration === null ? null : round(duration),
      pace_s_per_km: sport === "running" ? pace(distance, duration) : null,
      days_with_sessions: new Set(group.map((a) => a.start_local!.slice(0, 10))).size,
    });
  }
  return { sport, periods };
}
export function trends(days: RecoveryDay[], alignment?: Alignment) {
  const periods = [];
  let offset = 0;
  for (const block of blocks(
    days.map((d) => d.date),
    alignment,
  )) {
    const week = days.slice(offset, offset + block.length);
    offset += block.length;
    periods.push({
      ...period(week.map((d) => d.date)),
      hrv_ms: avg(week.map((d) => d.hrv_ms)),
      sleep_minutes: avg(week.map((d) => d.sleep_minutes)),
      resting_hr_bpm: avg(week.map((d) => d.resting_hr_bpm)),
      stress_avg: avg(week.map((d) => d.stress_avg)),
      sleep_score: avg(week.map((d) => d.sleep_score)),
      hrv_7d_ms: avg(week.map((d) => d.hrv_7d_ms)),
      steps: avg(week.map((d) => d.steps)),
      battery_low: avg(week.map((d) => d.battery_low)),
      battery_high: avg(week.map((d) => d.battery_high)),
    });
  }
  return { periods };
}
