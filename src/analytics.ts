import { dates, summarize, type Alignment } from "./metrics.ts";
import {
  UserError,
  type Activity,
  type DateRange,
  type TrainingDataProvider,
  type Warn,
} from "./provider.ts";

export function warnMissing(rows: object[], component: "activity" | "daily", warn?: Warn) {
  if (!warn) return;
  const fields = new Set<string>();
  for (const row of rows) {
    for (const [key, value] of Object.entries(row)) {
      if (
        (value === null || (Array.isArray(value) && value.includes(null))) &&
        key !== "pace_s_per_km" &&
        key !== "threshold_hr_bpm" &&
        key !== "threshold_pace_s_per_km"
      )
        fields.add(key);
    }
  }
  if (fields.size)
    warn({
      component,
      code: "missing_reading",
      message: `Missing in one or more records: ${[...fields].join(", ")}.`,
      retry_after_seconds: null,
    });
}

export async function training(
  provider: TrainingDataProvider,
  { alignment, ...range }: DateRange & { sport: string; alignment?: Alignment },
  warn?: Warn,
) {
  const { calendar, items } = await history(provider, range);
  const summary = summarize(calendar, range.sport, items, alignment);
  warnMissing(summary.periods, "activity", warn);
  return summary;
}

export async function history(
  provider: TrainingDataProvider,
  range: DateRange & { sport: string },
) {
  const calendar = dates(range, 84);
  const items = new Map<string, Activity>();
  let offset = 0;
  for (let page = 0; page < 10; page++) {
    const result = await provider.listActivities({ ...range, offset, limit: 40 });
    const before = items.size;
    for (const item of result.items) items.set(item.id, item);
    if (result.next_offset === null) {
      return { calendar, items: [...items.values()] };
    }
    if (result.next_offset <= offset || items.size === before)
      throw new UserError("Activity pagination stalled. Narrow the date range.");
    offset = result.next_offset;
  }
  throw new UserError("Too many results. Narrow the date range.");
}

export async function recovery(provider: TrainingDataProvider, range: DateRange, warn?: Warn) {
  const calendar = dates(range, 28);
  const days = await provider.getRecovery(range, warn);
  if (days.length !== calendar.length || days.some((d, i) => d.date !== calendar[i]))
    throw new UserError("Incomplete recovery calendar. Try a shorter range.");
  warnMissing(days, "daily", warn);
  return days;
}
