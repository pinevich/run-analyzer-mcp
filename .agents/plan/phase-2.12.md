# 2.12 — Half efficiency and labeled intervals

- [x] Report `efficiency_m_per_beat` per elapsed half as 60 times active metres divided by integrated BPM-seconds. Require reliable timer evidence, positive distance and complete active HR. Keep the stricter steady-run filters for percentage loss and calculate it before rounding.
- [x] Add timer pace, device peak HR, mean power and paired relative bounds to labeled laps. Use only explicit FIT lap fields; leave missing readings and unverified boundaries null. Avoid guessing interval roles or placing laps by summing timer durations across pauses.
- [x] Keep at most 360 labeled laps and indicate whether all device laps have labels in the result. Withhold steady-run loss for partial lists because omitted laps may contain recovery or intervals.
- [x] Node 24 synthetic FIT tests cover half units, missing evidence, explicit lap fields, absent sensors and truncation. Full repository verification belongs to the integration pass.
