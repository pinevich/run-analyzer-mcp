import { z } from "zod";
import { history, recovery, warnMissing } from "./analytics.ts";
import { dates, round, summarize, sum } from "./metrics.ts";
import {
  UserError,
  type Activity,
  type RecoveryDay,
  type DateRange,
  type TrainingDataProvider,
  type Warn,
} from "./provider.ts";

const value = z.number().nullable();
const example = z.strictObject({
  race_tag: z.boolean().optional(),
  id: z.string(),
  date: z.iso.date(),
  distance_m: z.number(),
  duration_s: value,
  pace_s_per_km: value,
});
const week = z.strictObject({
  start: z.iso.date(),
  end: z.iso.date(),
  calendar_days: z.int(),
  sessions: z.int(),
  days_with_sessions: z.int(),
  distance_km: value,
  duration_s: value,
  pace_s_per_km: value,
  longest_observed_run: example.nullable(),
});
export const profileSchema = z.strictObject({
  weeks: z.array(week),
  full_weeks: z.int(),
  weeks_with_runs: z.int(),
  mean_weekly_km: value,
  mean_weekly_duration_s: value,
  mean_running_days_per_week: value,
  sessions: z.int(),
  measured_distances: z.int(),
  median_observed_run_km: value,
  longest_observed_run: example.nullable(),
  longest_gap_days: z
    .int()
    .describe(
      "Consecutive dates without recorded runs, including range edges. Device coverage unknown.",
    ),
  benchmark_candidates: z
    .array(example)
    .describe(
      "Fastest whole sessions within 1% of 5 km, 10 km or half marathon. Only race_tag=true indicates a Garmin race classification.",
    ),
});
function mean(values: (number | null)[]) {
  if (!values.length || values.includes(null)) return null;
  return round(values.reduce<number>((a, b) => a + b!, 0) / values.length);
}
export async function running(
  provider: TrainingDataProvider,
  { start, end }: DateRange,
  warn: Warn,
) {
  const { calendar, items } = await history(provider, { start, end, sport: "running" });
  if (items.some((a) => !a.start_local || !calendar.includes(a.start_local.slice(0, 10))))
    throw new UserError("Missing or out-of-range local run date.");
  warnMissing(
    items.map(({ distance_m, duration_s }) => ({ distance_m, duration_s })),
    "activity",
    warn,
  );
  return {
    calendar,
    items: items.sort(
      (a, b) => a.start_local!.localeCompare(b.start_local!) || a.id.localeCompare(b.id),
    ),
  };
}
type History = Awaited<ReturnType<typeof running>>;
export function profile({ calendar, items }: History) {
  const observed = items
    .flatMap((a) =>
      a.distance_m === null
        ? []
        : [
            {
              id: a.id,
              ...(a.race_tag !== undefined && { race_tag: a.race_tag }),
              date: a.start_local!.slice(0, 10),
              distance_m: a.distance_m,
              duration_s: a.duration_s,
              pace_s_per_km: a.pace_s_per_km,
            },
          ],
    )
    .sort((a, b) => b.distance_m - a.distance_m);
  const weeks = summarize(calendar, "running", items).periods.map((p) => ({
    ...p,
    longest_observed_run: observed.find((a) => a.date >= p.start && a.date <= p.end) ?? null,
  }));
  const full = weeks.filter((w) => w.calendar_days === 7);
  const days = new Set(items.map((a) => a.start_local!.slice(0, 10)));
  let gap = 0,
    longest = 0;
  for (const date of calendar) {
    gap = days.has(date) ? 0 : gap + 1;
    longest = Math.max(longest, gap);
  }
  const mid = observed.length / 2;
  return {
    weeks,
    full_weeks: full.length,
    weeks_with_runs: full.filter((w) => w.sessions).length,
    mean_weekly_km: mean(full.map((w) => w.distance_km)),
    mean_weekly_duration_s: mean(full.map((w) => w.duration_s)),
    mean_running_days_per_week: mean(full.map((w) => w.days_with_sessions)),
    sessions: items.length,
    measured_distances: observed.length,
    median_observed_run_km: observed.length
      ? round(
          (observed[Math.floor(mid)]!.distance_m + observed[Math.ceil(mid) - 1]!.distance_m) / 2000,
        )
      : null,
    longest_observed_run: observed[0] ?? null,
    longest_gap_days: longest,
    benchmark_candidates: [5000, 10000, 21097.5].flatMap((target) =>
      observed
        .filter((a) => a.duration_s && Math.abs(a.distance_m - target) <= target * 0.01)
        .sort((a, b) => a.duration_s! - b.duration_s!)
        .slice(0, 1),
    ),
  };
}

const baselineMetric = z.strictObject({
  recent_days: z.int(),
  baseline_days: z.int(),
  recent_mean: value,
  baseline_mean: value,
  delta: value,
});
export const loadSchema = z.strictObject({
  hr_zone_seconds: z
    .array(value)
    .length(5)
    .describe(
      "Total seconds per Garmin zone 1–5 only where every session reports that zone. Zone definitions may differ over time.",
    ),
  sessions_with_all_zones: z.int(),
  weeks: z.array(
    week.extend({
      distance_change_pct: value,
      duration_change_pct: value,
      longest_run_share_pct: value,
    }),
  ),
  longest_running_streak_days: z.int(),
  recovery: z
    .strictObject({
      baseline_start: z.iso.date(),
      baseline_end: z.iso.date(),
      recent_start: z.iso.date(),
      recent_end: z.iso.date(),
      hrv_ms: baselineMetric,
      sleep_minutes: baselineMetric,
      resting_hr_bpm: baselineMetric,
      stress_avg: baselineMetric,
    })
    .nullable(),
});

function compareRecovery(days: RecoveryDay[]) {
  const recent = days.slice(-7),
    baseline = days.slice(0, -7);
  function measure(key: "hrv_ms" | "sleep_minutes" | "resting_hr_bpm" | "stress_avg") {
    const values = (rows: RecoveryDay[]) => rows.map((r) => r[key]).filter((v) => v !== null);
    const a = values(baseline),
      b = values(recent);
    const baseline_mean = mean(a),
      recent_mean = mean(b);
    return {
      recent_days: b.length,
      baseline_days: a.length,
      recent_mean,
      baseline_mean,
      delta:
        b.length >= 4 && a.length >= Math.ceil(baseline.length / 2)
          ? round(recent_mean! - baseline_mean!)
          : null,
    };
  }
  return {
    baseline_start: baseline[0]!.date,
    baseline_end: baseline.at(-1)!.date,
    recent_start: recent[0]!.date,
    recent_end: recent.at(-1)!.date,
    hrv_ms: measure("hrv_ms"),
    sleep_minutes: measure("sleep_minutes"),
    resting_hr_bpm: measure("resting_hr_bpm"),
    stress_avg: measure("stress_avg"),
  };
}
export async function load(
  provider: TrainingDataProvider,
  args: DateRange & { include_recovery: boolean },
  warn: Warn,
) {
  if (args.include_recovery && dates(args, 84).length < 14)
    throw new UserError("Include at least 14 days for a recovery baseline.");
  const data = await running(provider, args, warn);
  const { weeks } = profile(data);
  // Displayed kilometres and seconds are rounded. Use the original
  // measurements for percentages, including the longest run share.
  const totals = weeks.map(({ start, end }) => {
    const runs = data.items.filter((a) => {
      const date = a.start_local!.slice(0, 10);
      return date >= start && date <= end;
    });
    return {
      meters: sum(runs.map((a) => a.distance_m)),
      seconds: sum(runs.map((a) => a.duration_s)),
    };
  });
  const zones = data.items.map((a) => a.hr_zone_seconds);
  const sessions_with_all_zones = zones.filter((z) => z && !z.includes(null)).length;
  if (sessions_with_all_zones < data.items.length)
    warnMissing([{ hr_zone_seconds: null }], "activity", warn);
  const days = new Set(data.items.map((a) => a.start_local!.slice(0, 10)));
  let streak = 0,
    longest = 0;
  for (const date of data.calendar) {
    streak = days.has(date) ? streak + 1 : 0;
    longest = Math.max(longest, streak);
  }
  let baseline = null;
  if (args.include_recovery) {
    try {
      baseline = compareRecovery(
        await recovery(provider, { start: data.calendar.slice(-28)[0]!, end: args.end }, warn),
      );
    } catch (error) {
      if (
        !(error instanceof UserError) ||
        !["timeout", "unavailable", "rate_limited", "not_found", "invalid_data"].includes(
          error.code,
        )
      )
        throw error;
      warn({
        component: "recovery",
        ...error.details(),
        message: `Recovery baseline unavailable. ${error.message}`,
      });
    }
  }
  return {
    sessions_with_all_zones,
    hr_zone_seconds: Array.from({ length: 5 }, (_, i) =>
      zones.length && zones.every((z) => z?.[i] != null)
        ? round(zones.reduce((s, z) => s + z![i]!, 0))
        : null,
    ),
    weeks: weeks.map((w, i) => {
      function change(key: "meters" | "seconds") {
        const before = totals[i - 1]?.[key],
          current = totals[i]![key];
        return w.calendar_days === 7 && before && current !== null
          ? round(((current - before) * 100) / before)
          : null;
      }
      const { meters } = totals[i]!;
      return {
        ...w,
        distance_change_pct: change("meters"),
        duration_change_pct: change("seconds"),
        longest_run_share_pct:
          meters && w.longest_observed_run
            ? round((100 * w.longest_observed_run.distance_m) / meters)
            : null,
      };
    }),
    longest_running_streak_days: longest,
    recovery: baseline,
  };
}

const comparison = z.strictObject({
  pairs: z.int(),
  pace_delta_s_per_km: value,
  hr_delta_bpm: value,
  efficiency_delta_m_per_beat: value,
  cadence_pairs: z.int(),
  cadence_delta_spm: value,
});
export const performanceSchema = z.strictObject({
  days_per_period: z.int(),
  previous_end: z.iso.date(),
  recent_start: z.iso.date(),
  sessions: z.int(),
  eligible_sessions: z.int(),
  similar_hr: comparison,
  similar_pace: comparison,
});
function eligible(a: Activity) {
  if (!a.distance_m || !a.duration_s || !a.avg_hr_bpm || a.ascent_m === null) return [];
  const pace = (1000 * a.duration_s) / a.distance_m;
  return [
    {
      date: a.start_local!.slice(0, 10),
      km: a.distance_m / 1000,
      climb: (1000 * a.ascent_m) / a.distance_m,
      pace,
      hr: a.avg_hr_bpm,
      efficiency: 60000 / pace / a.avg_hr_bpm,
      cadence: a.avg_running_cadence_spm,
    },
  ];
}
export function performance({ calendar, items }: History, warn: Warn) {
  const half = Math.floor(calendar.length / 2);
  if (!half) throw new UserError("Use at least two days to compare periods.");
  const previous_end = calendar[half - 1]!,
    recent_start = calendar[calendar.length - half]!;
  const compared = items.filter(({ start_local }) => {
    const date = start_local!.slice(0, 10);
    return date <= previous_end || date >= recent_start;
  });
  const valid = compared.flatMap(eligible);
  warnMissing(
    compared.map(({ avg_hr_bpm, ascent_m, avg_running_cadence_spm }) => ({
      avg_hr_bpm,
      ascent_m,
      avg_running_cadence_spm: avg_running_cadence_spm ?? null,
    })),
    "activity",
    warn,
  );
  function compare(key: "pace" | "hr", limit: number) {
    const earlier = valid.filter((r) => r.date <= previous_end);
    const pairs = valid
      .filter((r) => r.date >= recent_start)
      .flatMap((b) => {
        const diff = (a: typeof b) => Math.abs(b[key] - a[key]);
        const match = earlier
          .filter(
            (a) =>
              Math.abs(a.km - b.km) <= a.km * 0.2 &&
              Math.abs(a.climb - b.climb) <= 5 &&
              diff(a) <= limit,
          )
          .sort((a, c) => diff(a) - diff(c))[0];
        if (!match) return [];
        earlier.splice(earlier.indexOf(match), 1);
        return [{ a: match, b }];
      });
    const cadence = pairs.flatMap(({ a, b }) =>
      a.cadence && b.cadence ? [b.cadence - a.cadence] : [],
    );
    const delta = (metric: "pace" | "hr" | "efficiency") =>
      pairs.length >= 2 ? mean(pairs.map(({ a, b }) => b[metric] - a[metric])) : null;
    return {
      pairs: pairs.length,
      pace_delta_s_per_km: delta("pace"),
      hr_delta_bpm: delta("hr"),
      efficiency_delta_m_per_beat: delta("efficiency"),
      cadence_pairs: cadence.length,
      cadence_delta_spm: cadence.length >= 2 ? mean(cadence) : null,
    };
  }
  return {
    days_per_period: half,
    previous_end,
    recent_start,
    sessions: items.length,
    eligible_sessions: valid.length,
    similar_hr: compare("hr", 3),
    similar_pace: compare("pace", 10),
  };
}
