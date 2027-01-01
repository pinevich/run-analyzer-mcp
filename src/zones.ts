import { z } from "zod";
import { round } from "./metrics.ts";
import {
  UserError,
  type ActivityDetail,
  type TrainingDataProvider,
  type Warn,
} from "./provider.ts";

export function zoneTimes(seconds: (number | null)[], duration: number | null) {
  const readings = seconds.filter((value) => value !== null);
  const sum = readings.reduce((total, value) => total + value, 0);
  // Reject impossible distributions before they can feed multi-run zone totals.
  // Allow only floating-point addition error, not extra recorded seconds.
  const invalid =
    !Number.isFinite(sum) || (duration !== null && sum - duration > Number.EPSILON * 5 * duration);
  const total =
    invalid || readings.length !== 5 ? null : duration === null ? sum : Math.min(sum, duration);
  return {
    hr_zone_seconds: invalid ? [null, null, null, null, null] : seconds,
    hr_zone_total_s: total,
    hr_zone_unaccounted_s: duration !== null && total !== null ? round(duration - total) : null,
    hr_zone_coverage_pct: duration && total !== null ? round((total / duration) * 100) : null,
  };
}

async function findZones(provider: TrainingDataProvider, id: string, date: string) {
  const seen = new Set<string>();
  let offset = 0;
  for (let page = 0; page < 3; page++) {
    const { items, next_offset } = await provider.listActivities({
      start: date,
      end: date,
      sport: "running",
      offset,
      limit: 40,
    });
    const matches = items.filter((item) => item.id === id);
    if (matches.length > 1) throw new UserError("Duplicate activity ID in zone lookup.");
    const match = matches[0];
    if (match) {
      if (match.start_local?.slice(0, 10) !== date || !match.sport?.includes("running"))
        throw new UserError("Activity date or sport mismatch in zone lookup.");
      return match.hr_zone_seconds;
    }
    if (next_offset === null) return;
    const before = seen.size;
    for (const item of items) seen.add(item.id);
    if (next_offset <= offset || seen.size === before)
      throw new UserError("Activity pagination stalled during zone lookup.");
    offset = next_offset;
  }
  throw new UserError("Activity page limit reached during zone lookup.");
}

export async function activityDetails(
  provider: TrainingDataProvider,
  id: string,
  include_hr_zones: boolean,
  warn: Warn,
): Promise<ActivityDetail> {
  const detail = await provider.getActivity(id);
  if (!include_hr_zones) return detail;
  try {
    const date = z.iso.date().safeParse(detail.start_local?.slice(0, 10));
    if (!detail.sport?.includes("running") || !date.success)
      throw new UserError("Zone times require a run with a local start date.", "missing_reading");
    const seconds = await findZones(provider, id, date.data);
    if (!seconds) throw new UserError("No matching run with zone times.", "missing_reading");
    return { ...detail, ...zoneTimes(seconds, detail.duration_s) };
  } catch (error) {
    if (
      !(error instanceof UserError) ||
      error.code === "access_denied" ||
      error.code === "disabled"
    )
      throw error;
    warn({
      component: "activity",
      ...error.details(),
      message: `HR zone times unavailable. ${error.message}`,
    });
    return detail;
  }
}
