# Phase 2.2 — Activity splits and timeline

Planned only. [Plan index](README.md) · [FIT feasibility and sources](phase-2.1.md#activity-dynamics-feasibility--phase-22)

The current summaries cannot show how pace and heart rate change within a run. Add two read-only MCP tools while preserving the existing five. Start with running activities and an exact activity ID from `get_activities`.

## Proposed tools

- [ ] `get_activity_splits({ id })`: compute consecutive 1 km splits from cumulative distance, including a labeled final partial kilometre. Return distance, timer duration, pace (s/km), average and maximum recorded HR (bpm), elevation gain/loss (m) and average cadence (steps/min). Test manual laps and mile-based auto-laps independently of kilometre boundaries.
- [ ] `get_activity_timeline({ id, interval_seconds })`: aggregate pace, average HR, elevation and cadence into 10–60 second windows (proposed default 30). Include relative elapsed time, sample coverage and pause markers. Cap output and suggest a coarser interval or shorter time range when necessary. Never silently truncate.
- [ ] Define pause handling, time weighting, unit conversions and interpolation at distance boundaries. Return nulls and explicit warnings for missing sensors or gaps. Reject unreliable distance splits if the distance stream is absent or resets.

## Limits and privacy

- [ ] Review Garmin terms and consent before processing FIT files. Share one decoder across tools. Budget one original activity download per successful call with a warm token and no retries. Compute all windows locally. Two independent calls may download twice. Preserve Phase 2.1 timeout, retry and 429 protections.
- [ ] Cap compressed and decompressed bytes, record counts and response size. Reject malformed archives and ambiguous activities. Allowlist only required measurements and timer events. Never persist files or expose GPS, device identifiers, absolute timestamps, raw records or archive contents in results, logs or errors.
- [ ] Benchmark synthetic 30-minute, 2-hour and 6-hour runs in workerd. Measure CPU where available, memory, latency, response bytes and upstream request count at 10, 30 and 60 seconds. Verify the free-tier budget before enabling remote use; keep a local option if Worker limits are exceeded.

## Acceptance

- [ ] Verify distance, duration, pace, HR, altitude and cadence against independent synthetic answers. Include pauses, smart recording, short runs, partial windows, missing data, corrupt files and oversized archives.
- [ ] Test both transports, privacy filtering and failure handling. Verify one download per normal tool call regardless of sampling interval. Run `npm run check` on Node 24.
- [ ] Update tool descriptions and test seven-tool discovery and routing on fresh questions. Require separate approval for implementation, live downloads and deployment.
