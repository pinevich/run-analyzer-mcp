# 2.12 — Half efficiency and labeled intervals

[Elevation comparison and decision](2027-01-01-elevation.md)

- [x] The elevation comparison confirmed that summing every sample change inflates ascent. Filter reversals below 2 m before allocating gain across splits and halves. Keep endpoints and gradual changes, reset at missing data, pauses and gaps. Preserve the existing 20 m/km, pause, speed and coverage checks. Test recorded totals, noise, gaps and true climbs.

[Lap classification and timing results](2027-01-01-lap-timing.md)

[Session clock and drift checks](2027-01-01-session-clock.md)

- [x] Follow-up: compare complete lap sequences with the FIT session elapsed duration (18:7) when available. The last sample can precede the session end. Keep the one-second tolerance, reject conflicting anchors and leave sample-based halves and timers unchanged.
- [x] Report pause time, complete speed window count and each half's vertical change per km. Separate missing data from exceeded limits. Retain the steady-run criteria: elevation noise matters, but the checked run also failed independent pause and speed checks.

- [x] Garmin FIT SDK 21.225.0: distinguish lap intensity (23), trigger (24) and workout step (71). A lone interval intensity no longer blocks drift. Keep rest, recovery, confirmed intervals and all other safety checks.
- [x] Report a manual trigger without step evidence as `manual` instead of treating a generic interval intensity as workout intent.
- [x] Preserve valid bounds. Use elapsed duration (7) with a single anchor or a complete sequence matching the recording within one second. Ignore nonpositive timestamp pairs, disclose timing source, and never use timer time to fill offsets. Synthetic tests cover conflicting anchors, incomplete sets, bad clocks, and pauses.
- [x] Keep raw timeline pace at low speeds. Flag positive speeds below 0.5 m/s for charts. This preserves real slow movement and leaves aggregate pace unchanged.

- [x] Report `efficiency_m_per_beat` per elapsed half as 60 times active metres divided by integrated BPM-seconds. Require reliable timer evidence, positive distance and complete active HR. Keep the stricter steady-run filters for percentage loss and calculate it before rounding.
- [x] Add timer pace, device peak HR, mean power and paired relative bounds to labeled laps. Use only explicit FIT lap fields; leave missing readings and unverified boundaries null. Avoid guessing interval roles or placing laps by summing timer durations across pauses.
- [x] Keep at most 360 labeled laps and indicate whether all device laps have labels in the result. Withhold steady-run loss for partial lists because omitted laps may contain recovery or intervals.
- [x] Node 24 synthetic FIT tests cover half units, missing evidence, explicit lap fields, absent sensors and truncation. Full repository verification belongs to the integration pass.
