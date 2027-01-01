# 2.13 — Historical running thresholds and daily recovery coverage

- [x] Missing optional thresholds on activity lists and details stay null without warnings. Direct threshold requests still flag missing readings. Round public measurements to two decimal places after calculations to suppress floating-point noise.

- [x] Rechecked Garmin Personal API Swagger and FIT SDK 21.225.0. Activity summaries and details expose threshold fields when populated. Found no dedicated measured threshold history route or direct lactate reading in FIT session or lap fields. Keep configured HR separate. No inferred values or extra requests.

- [x] A bad sleep date previously discarded the whole source. Index daily, sleep and HRV records independently by requested calendar date. Skip undated, malformed and out-of-range rows. Discard conflicting dates and report one count per source without raw values. Keep transport and malformed envelope failures separate.
- [x] Synthetic 28-day regression: one undated night leaves 27 valid nights in recovery and trends, with 20 baseline and 7 recent nights in training load. Verify reversed order, duplicate dates, zeroes and independent HRV.

- [x] After a reported search with no measurements, expose `source: running_summaries` and `measured_status` (`available`, `partial`, `unavailable`, `no_runs`). Explain missing metrics and direct users to `get_running_zones` for configuration. Avoid extra detail requests or estimates. Test absent and partial readings separately.

- [x] Reuse `history` (84 days, up to ten pages of 40) for running summaries. Select each latest positive threshold independently by local start and retain its activity ID and date. Reject missing or out-of-range run dates. Missing thresholds remain null and trigger a warning. Historical observations cannot establish current settings.
- [x] Check the [Personal API Swagger](https://developer.garmin.com/gc-developer-program/personal/swagger-docs/). `SummarizedActivityDTO.lactateThresholdBpm` is in bpm; `getlactateThresholdSpeed` is in cm/ms, so seconds per km = 100 / speed. Using these exact list fields avoids additional detail reads. Keep the separate `SummaryDTO` conversion from m/s in phase 2.7.
- [x] Preserve the daily recovery array and readings. Report available, partial, missing or failed for daily, sleep and HRV groups. Component failures take precedence even if sleep supplies fallback resting HR. A general missing-reading warning does not imply a failed request. Flag a possibly ongoing day only by equality with an explicit `today_local`; otherwise leave the flag null when that input is absent.
- [x] Node 24: five synthetic context tests, targeted strict TypeScript and ESLint passed. No live reads. Operation, provider and SDK wiring and full verification belong to the shared integration change.
