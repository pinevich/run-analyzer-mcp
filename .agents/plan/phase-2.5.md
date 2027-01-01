# 2.5 — Load and baselines

The [resilience follow-up](phase-2.1.md) retains verified running totals when optional health data is unavailable, with a warning and a null recovery comparison. Denied access still fails the call.

- [x] Add `get_training_load` with weekly changes, consecutive running days and long-run share. Intensity unavailable from summaries.
- [x] Compare the last seven dates with up to 21 prior dates within the request to respect the recovery limit. Retain sample counts and require half of each period for deltas. Health reads opt in.
- [x] Test missing weeks, zero denominators and recovery dips. Avoid readiness scores or proprietary load claims.
