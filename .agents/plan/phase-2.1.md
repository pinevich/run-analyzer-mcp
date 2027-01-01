# Phase 2.1 — Resilience

- [x] [HTTP regression matrix](2027-01-01-cache-isolation.md): verify the MCP envelope, redaction, delay, retry limits and logged request counts for Garmin 429, 500, 502, 503 and 504 responses.

- [x] Count actual fetch attempts, including retries, and separate token and download HTTP 504s. Test misses, hits, denied access and disabled logging without real credentials.

- [x] [FIT error checks](2027-01-01-fit-timeouts.md): verify upstream HTTP 504, local timeout and input validation separately on both FIT reads. Keep the existing retry limits.

## November long-run follow-up

[Results](2027-01-01-long-run.md). The README and contributor instructions now require plain-language docs in the same PR so retry and paging guidance stays current.

- [x] A manual token exchange returned 504 with a two-minute retry delay before any data could be read. Cache valid HTTP 5xx cooldowns per service in the existing account cache so consecutive requests respect the delay without disabling unrelated endpoints. Preserve the shared account HTTP 429 cooldown. Neither cooldown crosses isolates.
- [x] Extend the single shared transient GET retry to transport failures and timeouts before headers, retaining the deadline, jitter, no-retry verification mode and 401 refresh. Never retry failed token POSTs, invalid data or rate limits automatically. Test recovery after a simulated 120-second delay without live traffic.
- [x] Preserve verified weekly load with a warning and null baseline if optional recovery fails. Authorization failures and incomplete activity pages remain fatal. Return the first 360 windows for long open-ended timelines, with `partial` and an explicit continuation offset. Never silently change resolution or download more files.

The private pilot encountered a Garmin 504. Keep all five tools and their data shapes, add explicit failure information and avoid extra upstream work during outages.

- [x] Share one transient GET retry across pages and recovery sources. Use jitter, a 24-second upstream deadline and a 12-second request timeout. Preserve one token refresh on 401. Never automatically retry 429, 403 or token POST failures. Honor 429 cooldown on the warm cache. Disable retries in the manual smoke check.
- [x] Settle and validate daily, sleep and HRV separately. Report component failures with `partial` and `warnings`. Preserve missing values and measured counts. Reject failed authorization, total outages and incomplete training pagination.
- [x] Provide safe JSON error text and MCP instructions to discourage alternate sources or automatic client retries. Keep health data out of storage and logs.
- [x] Node 24 `npm run check`: 38 synthetic tests, lint, types and compiled Worker passed. Offline demo passed. No Garmin reads.
- [x] PR #1 review: handle 401 and transient errors in either order within existing budgets. Keep body timeouts actionable and report the default 60-second cooldown. Reject JSON `null` and null list envelopes to prevent false totals and missing source warnings. Preserve HTTP 204 as empty. Node 24 checks passed with 54 synthetic tests.
- [x] January 1, 2027: deployed `main` at `4f3e9e1` to the existing `pace-mcp` Worker with owner authorization. Node 24.24.0 clean install and `npm run check` passed 71 synthetic tests and the compiled Worker. Cloudflare confirmed 100% traffic on `2543a3c3-f7e1-41cf-86d7-cba399e0a3b0` (61 ms startup, 263.84 KiB gzip). Previous version for rollback: `c27c7544-bcd4-46e5-977a-ea0080b86cc6`. Confirmed all five secret names, rate limiter and anonymous HTTP 401 with Bearer challenge. The build exposes 11 default tools; FIT remains disabled. No live Garmin reads.
- [ ] Verify authenticated client discovery and handling of updated output metadata. Live Garmin reads require separate authorization.

- [x] Validate Garmin lists and daily/HRV envelopes through Zod before normalization. Preserve HTTP 204 and report malformed rows with a safe error, without copying private fields or returning validation details.

See the [Garmin validation results](2027-01-01-reader-experiments.md#changes-merged-into-main).

## Activity dynamics feasibility → [Phase 2.2](phase-2.2.md)

The [official client](https://github.com/garmin/connect-personal-api-python) exposes one activity download. The [FIT activity format](https://developer.garmin.com/fit/file-types/activity/) can contain lap, distance, sensor and GPS records. [Garmin's FAQ](https://developer.garmin.com/gc-developer-program/personal/personal-faq/) gives no guaranteed numeric quota. A single download could support both distance and time buckets; separate stateless calls would download twice. Kilometres require measured distance boundaries because device laps vary. Sampling frequency affects payload size. FIT handling remains outside this change pending privacy review, synthetic decompression and CPU benchmarks, and separate authorization.
