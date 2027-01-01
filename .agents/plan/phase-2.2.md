# Phase 2.2 — Activity splits and timeline

- [x] Suppress paused-distance adjustments when neither pace nor distance is requested. Keep pause duration on HR-only windows and test both selections.

- [x] Independent downloads remain the default. The private Worker can opt into [bounded reuse](phase-2.md) between FIT operations. No archive, raw coordinates or promise is shared.

Report FIT session fields 22 and 23 as recorded ascent and descent. Preserve zeroes and return null when absent. Leave timeline samples unchanged. A synthetic recording verifies 23 watch laps and 13 independently calculated kilometre rows. Only Garmin laps carry lap elevation.

Timeline windows flag `low_movement: true` for positive speeds below 0.5 m/s. Keep the raw pace. Tests cover slow movement, the cutoff and zero distance.

Long-run update: an omitted `end_s` allows one 360-row page with `next_start_s` when needed. Explicit oversized ranges remain errors. See [resilience checks](phase-2.1.md).

Update: the owner enabled the [private FIT pilot](phase-2.14.md) after the original evaluation below. The [pause-distance fix](phase-2.11.md) supersedes rejection of distance increases wholly within a confirmed pause. Installation defaults remain unchanged.

Implemented and verified locally with synthetic data. [Plan index](README.md) · [FIT feasibility and sources](phase-2.1.md) · [Measurements](../../__test__/eval/FIT-EVAL.md)

Summary data cannot show how pace and heart rate change within a run. Two optional read-only tools preserve the existing five. The owner authorized implementation, testing and Git push. The demo and season servers expose seven tools. Real stdio requires `--fit`; the Worker requires `ENABLE_FIT=true`. Neither was enabled against real data.

## Tools

- [x] `get_activity_splits({ id })`: consecutive kilometre splits, final partial distance, timer pace, mean/peak HR and cadence. Ignore device laps.
- [x] Default to 60 seconds to reduce timeline size. Support unique `fields` selections over 10–60 second windows with timing and selected coverage. Preserve all metrics when omitted. Test invalid selections before download, explicit missing power, and paging.
- [x] Document [timer and measurement conventions](../../README.md#optional-running-dynamics). Exclude gaps over 30 active seconds from sensor averages. Warn on missing readings and reject unreliable splits.

## Limits and privacy

- [x] Share a narrow FIT decoder across both tools. One normal GET per invocation, including bounded timeline requests. Separate calls download independently. Keep Phase 2.1 timeouts, retries and 429 handling.
- [x] Bound ZIP/FIT sizes to 4/8 MiB, 30,000 records and 360 response rows. Validate checksums, reject multiple files or sessions, skip unknown fields including GPS and identifiers, and keep files in memory.
- [x] Benchmark synthetic 30-minute, 2-hour and 6-hour runs in workerd at 10, 30 and 60 seconds. Report elapsed time, process RSS, bytes and download count.
- [ ] Review consent and Garmin terms before live file processing. Verify production CPU and isolate memory against the free tier before remote enablement. Live downloads and deployment need separate authorization.

## Acceptance

- [x] [Garmin SDK functional trial](2027-01-01-garmin-sdk-integration.md): keep the current decoder. SDK 21.225.0 rejects compressed timestamps and decodes private fields before the adapter callback. Benchmark the SDK-free application separately.

See [FIT, ZIP and Garmin SDK decisions](2027-01-01-reader-experiments.md#reader-trials).

- [x] Add ZIP regression tests for local header mismatches, unaccounted bytes, valid data descriptors and incorrect descriptor CRCs. Retain the single-member reader after the [replacement trials](../../__test__/eval/FIT-EVAL.md#reader-experiments).

- [x] PR #1 review: when session start is missing, use the first timer start at or before the first record to preserve elapsed time. Compute peak HR from the same active interval readings as mean HR so a split cannot report a lower peak than mean. Node 24 checks passed with 54 synthetic tests, including delayed first samples, split boundaries and pauses. The routing scores below predate the updated tool descriptions.

- [x] Verify independent numerical answers, pauses, smart recording, partial windows, missing data, compressed timestamps, corrupt files and oversized archives.
- [x] Test both transports, filtering, errors and download counts. Node 24 `npm run check` passed all 46 tests, lint, type checking and compiled Worker checks.
- [x] Move the FIT encoder and benchmark into `__test__` and keep `fflate` development-only. All 47 tests passed including the new stdio separation guard.
- [x] Test seven-tool discovery and routing on fresh synthetic questions. Apple routing finished at 26/30.
- [x] Meet the 95% routing target on a new independent client evaluation. Standard GPT-6.2 Sol scored 30/30 on the original route choices and [30/30 fresh questions](../../__test__/eval/FIT-SOL.md) with synthetic MCP calls. All answers matched. Keep the existing descriptions; the Apple result remains 26/30. Remote resource and consent checks remain open.
