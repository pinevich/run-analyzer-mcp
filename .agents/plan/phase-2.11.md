# 2.11 — FIT power and pauses

- [x] Label expected paused distance exclusions `adjustment`. Only additional coverage issues make the result partial. Test both cases.

- [x] The [private pilot](phase-2.14.md) exposed distance increases while the timer was stopped. Exclude increments entirely inside confirmed stop/restart pairs from the cumulative split axis, using centimetres to avoid rounding into an extra bucket. Report their sum and a warning. Retain missing-distance, reset and unpaired-stop safeguards. Synthetic tests cover a pause spanning a kilometre, multiple fractional adjustments, exact totals, time and power, and fail-closed conditions. All 97 tests and 18 synthetic benchmark cases passed.

- [x] Add `avg_power_w` and `power_covered_s` to splits and windows. Weight the interval-ending record by active seconds within each row. Count zero watts and exclude missing samples, pauses and gaps over 30 active seconds. No readings means null mean and zero coverage.
- [x] Pair alternating timer events in file order, starting at elapsed zero. Use elapsed offsets through the final record. A stop at that boundary ends the recording. A prior unpaired stop leaves restart, duration and totals null. Absent or ambiguous events leave the list and totals null with a warning. Reject more than 360 rows to avoid partial totals.
- [x] Keep the existing warned elapsed fallback for split and timeline timer calculations when timer evidence is unavailable. Leave uncertain timeline pause durations null. No GPS or motion inference: timer time cannot establish moving time.
- [x] Node 24 synthetic FIT tests cover power across boundaries, exact and open pauses, stationary samples, ambiguous events and row limits. Full repository verification belongs to the integration pass.
