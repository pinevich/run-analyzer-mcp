# Phase 2.1 — Resilience

The private pilot encountered a Garmin 504. Keep all five tools and their data shapes, add explicit failure information and avoid extra upstream work during outages.

- [x] Share one transient GET retry across pages and recovery sources. Use jitter, a 24-second upstream deadline and a 12-second request timeout. Preserve one token refresh on 401. Never automatically retry 429, 403 or token POST failures. Honor 429 cooldown on the warm cache. Disable retries in the manual smoke check.
- [x] Settle and validate daily, sleep and HRV separately. Report component failures with `partial` and `warnings`. Preserve missing values and measured counts. Reject failed authorization, total outages and incomplete training pagination.
- [x] Provide safe JSON error text and MCP instructions to discourage alternate sources or automatic client retries. Keep health data out of storage and logs.
- [x] Node 24 `npm run check`: 38 synthetic tests, lint, types and compiled Worker passed. Offline demo passed. No Garmin reads.
- [x] PR #1 review: handle 401 and transient errors in either order within existing budgets. Keep body timeouts actionable and report the default 60-second cooldown. Reject JSON `null` and null list envelopes to prevent false totals and missing source warnings. Preserve HTTP 204 as empty. Node 24 checks passed with 54 synthetic tests.
- [ ] Deploy separately when authorized and verify client handling of updated output metadata.

- [x] Validate Garmin lists and daily/HRV envelopes through Zod before normalization. Preserve HTTP 204 and report malformed rows with a safe error, without copying private fields or returning validation details.

See the [Garmin validation results](2027-01-01-reader-experiments.md#changes-merged-into-main).

## Activity dynamics feasibility → [Phase 2.2](phase-2.2.md)

The [official client](https://github.com/garmin/connect-personal-api-python) exposes one activity download. The [FIT activity format](https://developer.garmin.com/fit/file-types/activity/) can contain lap, distance, sensor and GPS records. [Garmin's FAQ](https://developer.garmin.com/gc-developer-program/personal/personal-faq/) gives no guaranteed numeric quota. A single download could support both distance and time buckets; separate stateless calls would download twice. Kilometres require measured distance boundaries because device laps vary. Sampling frequency affects payload size. FIT handling remains outside this change pending privacy review, synthetic decompression and CPU benchmarks, and separate authorization.
