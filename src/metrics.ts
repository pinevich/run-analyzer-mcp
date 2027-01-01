import { UserError, type Activity, type DateRange, type RecoveryDay } from "./provider.ts";

const day = 86400000;
// ISO date-only strings are UTC for arithmetic. Never parse a runner's local timestamp as an instant.
export function dates({ start, end }: DateRange, limit: number) {
  const from = Date.parse(start);
  const n = (Date.parse(end) - from) / day + 1;
  if (!Number.isInteger(n) || n < 1 || n > limit)
    throw new UserError("Use an inclusive date range of 1 to " + limit + " days.");
  const days = Array.from({ length: n }, (_, i) =>
    new Date(from + i * day).toISOString().slice(0, 10),
  );
  if (days[0] !== start || days.at(-1) !== end) throw new UserError("Use valid calendar dates.");
  return days;
}
function round(n: number) {
  return Math.round(n * 100) / 100;
}
function avg(ns: (number | null)[]) {
  const valid = ns.filter((v) => v !== null);
  return {
    mean: valid.length ? round(valid.reduce((a, b) => a + b, 0) / valid.length) : null,
    days: valid.length,
  };
}
function sum(ns: (number | null)[]) {
  return ns.includes(null) ? null : ns.reduce<number>((a, b) => a + (b ?? 0), 0);
}
export function pace(meters: number | null, seconds: number | null) {
  return meters && seconds ? Math.round((1000 * seconds) / meters) : null;
}
function period(days: string[]) {
  return { start: days[0]!, end: days.at(-1)!, calendar_days: days.length };
}
export function summarize(calendar: string[], sport: string, items: Activity[]) {
  const found = new Map<string, Activity>();
  for (const a of items) {
    if (!a.start_local) throw new UserError("Cannot group an activity without a local date.");
    if (calendar.includes(a.start_local.slice(0, 10))) found.set(a.id, a);
  }
  const periods = [];
  for (let i = 0; i < calendar.length; i += 7) {
    const days = calendar.slice(i, i + 7);
    const group = [...found.values()].filter((a) => days.includes(a.start_local!.slice(0, 10)));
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
export function trends(days: RecoveryDay[]) {
  const periods = [];
  for (let i = 0; i < days.length; i += 7) {
    const week = days.slice(i, i + 7);
    periods.push({
      ...period(week.map((d) => d.date)),
      hrv_ms: avg(week.map((d) => d.hrv_ms)),
      sleep_minutes: avg(week.map((d) => d.sleep_minutes)),
      resting_hr_bpm: avg(week.map((d) => d.resting_hr_bpm)),
      stress_avg: avg(week.map((d) => d.stress_avg)),
    });
  }
  return { periods };
}
