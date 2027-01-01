# 2.7 — Garmin capabilities

- [x] Keep missing or unsupported workout steps as null placeholders. Warn with one-based positions and exclude private text. An absent step cannot be reconstructed from a manual lap.

- [x] Normalize both list and detail `start_local` to `YYYY-MM-DDTHH:mm:ss`. Preserve the local wall clock even when source timestamps include an offset. Test near midnight.

- [x] Check [Personal API Swagger 1.0.0](https://developer.garmin.com/gc-developer-program/personal/swagger-docs/). `SummarizedActivityDTO` documents `hrTimeInZone_1` through `_5` in seconds and event classification. Sum each zone only with complete records. Use `SummaryDTO.lactateThresholdSpeed` in m/s, avoiding the differently scaled list field. Preserve missing values.
- [x] Separate explicit reads for running-filtered generic daily VO₂ max, zone floors without generated defaults and linked running workout step roles. Exclude names, notes, free text and other sports. Verify synthetic response filtering, units, missing dates, bounds and private fields. Node 24 checks passed.
- [x] [Production rollout](phase-2.1.md) authorized separately. Retained existing bindings and private Access protection. No new grants or live Garmin requests.
- [ ] Live verification needs separate authorization and review. Availability depends on Garmin, device and account. Configured floors cannot establish historical zone time; no hard-session labels inferred.
