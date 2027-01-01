# 2.6 — Running dynamics

- [x] Use the [filtered elevation profile](phase-2.12.md) to reduce false exclusions from accumulated sensor noise. A real hill still blocks drift when the limit is exceeded.

- [x] [Drift follow-up](phase-2.12.md): test steady speed, variable speed, a missing elevation sample and high-frequency elevation changes separately. Show measurements alongside eligibility reasons.

- [x] Add FIT-only `get_running_dynamics`: compare elapsed halves, pacing consistency, cadence and steady-run efficiency loss with sensor coverage. Use conservative descriptive filters in the README; do not diagnose fatigue.
- [x] Decode device lap intensity labels, power, step length, vertical oscillation and ratio, contact time and balance using the [public FIT field definitions](https://github.com/polyvertex/fitdecode/blob/master/fitdecode/profile.py). Report step length in mm, without assuming a full stride. No GPS or identifiers.
- [x] Test drift, pauses, hills, missing sensors, labels, units and bounded windows. Node 24 check passed with 61 tests. Changing-pace session evaluation follows in 2.8. Recheck production resources before any remote enablement because the additional optional measurements increase memory use.
