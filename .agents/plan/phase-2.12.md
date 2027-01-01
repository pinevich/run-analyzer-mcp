# 2.12 — Half efficiency and labeled intervals

[Native FIT metrics and response sizes](2027-01-01-native-fit.md)

[Elevation comparison and decision](2027-01-01-elevation.md)

- [x] Supersede the earlier filter experiment. Use recorded FIT elevation only: session 22/23 and lap 21/22. Keep unknown values null. Include laps with missing intensity. Drop derived split and half elevation and redundant lap metadata.

[Lap classification and timing results](2027-01-01-lap-timing.md)

[Session clock and drift checks](2027-01-01-session-clock.md)

- [x] Follow-up: compare complete lap sequences with the FIT session elapsed duration (18:7) when available. The last sample can precede the session end. Keep the one-second tolerance, reject conflicting anchors and leave sample-based halves and timers unchanged.
- [x] Report pause time, speed variation and complete speed window count. Remove the eligibility rules: the client needs these measurements to interpret the comparison.

- [x] Garmin FIT SDK 21.225.0: distinguish lap intensity (23), trigger (24) and workout step (71). A lone interval intensity no longer blocks drift. Keep rest, recovery, confirmed intervals and all other safety checks.
- [x] Report a manual trigger without step evidence as `manual` instead of treating a generic interval intensity as workout intent.
- [x] Preserve valid bounds. Use elapsed duration (7) with a single anchor or a complete sequence matching the recording within one second. Ignore nonpositive timestamp pairs, disclose timing source, and never use timer time to fill offsets. Synthetic tests cover conflicting anchors, incomplete sets, bad clocks, and pauses.
- [x] Keep raw timeline pace at low speeds. Flag positive speeds below 0.5 m/s for charts. This preserves real slow movement and leaves aggregate pace unchanged.

- [x] Report `efficiency_m_per_beat` per elapsed half as 60 times active metres divided by integrated BPM-seconds. Require reliable timer evidence, positive distance and complete active HR. Calculate `efficiency_change_pct` as 100 × (second / first − 1) before rounding.
- [x] Add timer pace, device peak HR, mean power and paired relative bounds to labeled laps. Use only explicit FIT lap fields; leave missing readings and unverified boundaries null. Avoid guessing interval roles or placing laps by summing timer durations across pauses.
- [x] Return at most 360 laps and flag truncation separately from half calculations.
- [x] Node 24 synthetic FIT tests cover half units, missing evidence, explicit lap fields, absent sensors and truncation. Full repository verification belongs to the integration pass.
