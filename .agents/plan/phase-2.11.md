# 2.11 — FIT power and pauses

- [x] Add `avg_power_w` and `power_covered_s` to splits and windows. Weight the interval-ending record by active seconds within each row. Count zero watts and exclude missing samples, pauses and gaps over 30 active seconds. No readings means null mean and zero coverage.
- [x] Pair alternating timer events in file order, starting at elapsed zero. Use elapsed offsets through the final record. A stop at that boundary ends the recording. A prior unpaired stop leaves restart, duration and totals null. Absent or ambiguous events leave the list and totals null with a warning. Reject more than 360 rows to avoid partial totals.
- [x] Keep the existing warned elapsed fallback for split and timeline timer calculations when timer evidence is unavailable. Leave uncertain timeline pause durations null. No GPS or motion inference: timer time cannot establish moving time.
- [x] Node 24 synthetic FIT tests cover power across boundaries, exact and open pauses, stationary samples, ambiguous events and row limits. Full repository verification belongs to the integration pass.
