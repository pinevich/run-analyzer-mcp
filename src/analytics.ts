import { dates, summarize } from "./metrics.ts";
import {
  UserError,
  type Activity,
  type DateRange,
  type TrainingDataProvider,
  type Warn,
} from "./provider.ts";

export async function training(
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
    if (result.next_offset === null) return summarize(calendar, range.sport, [...items.values()]);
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
  return days;
}
