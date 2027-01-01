# 2.5 — Load and baselines

- [x] Add `get_training_load` with weekly changes, consecutive running days and long-run share. Intensity unavailable from summaries.
- [x] Compare the last seven dates with up to 21 prior dates within the request to respect the recovery limit. Retain sample counts and require half of each period for deltas. Health reads opt in.
- [x] Test missing weeks, zero denominators and recovery dips. Avoid readiness scores or proprietary load claims.
