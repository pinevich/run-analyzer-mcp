import type { Run } from "./fit.ts";

// Keep gradual climbs and descents. Confirm a change in direction only
// after a 2 m reversal. Clamp smaller wiggles within each monotone leg.
// This is an estimate for allocating gain to splits, not Garmin's algorithm.
export function elevationProfile({ points, timers }: Run) {
  const heights = points.map((p) => p.altitude);
  function filter(first: number, last: number) {
    if (last <= first) return;
    let anchor = first,
      low = first,
      high = first,
      direction = 0;
    function finish(end: number) {
      const up = heights[end]! >= heights[anchor]!;
      for (let i = anchor + 1; i < end; i++) {
        const prev = heights[i - 1]!,
          current = heights[i]!,
          target = heights[end]!;
        heights[i] = up
          ? Math.min(target, Math.max(current, prev))
          : Math.max(target, Math.min(current, prev));
      }
      anchor = end;
    }
    for (let i = first + 1; i <= last; i++) {
      const h = heights[i]!;
      if (h > heights[high]!) high = i;
      if (h < heights[low]!) low = i;
      if (direction <= 0 && h - heights[low]! >= 2) {
        finish(low);
        direction = 1;
        high = i;
      } else if (direction >= 0 && heights[high]! - h >= 2) {
        finish(high);
        direction = -1;
        low = i;
      }
    }
    finish(last);
  }
  let first = 0,
    event = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!,
      b = points[i]!;
    while (event < timers.length && timers[event]!.t <= a.t) event++;
    const stopped = event > 0 && !timers[event - 1]!.running;
    if (
      stopped ||
      (timers[event]?.t ?? Infinity) < b.t ||
      b.t - a.t > 30 ||
      a.altitude === null ||
      b.altitude === null
    ) {
      filter(first, i - 1);
      first = i;
    }
  }
  filter(first, points.length - 1);
  return heights;
}
