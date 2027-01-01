# 2.8 — Planning evaluation

- [x] [Scripted MCP conversations](../../__test__/planning.test.ts) cover half marathon, 10K intervals, maintenance, return after a break, recovery decline, same-HR improvement, long-run drift and sparse sensors.
- [x] Separate `--planning` fixtures preserve prior evaluation keys. Test changing FIT samples, known lap roles and missing sensor intervals. Keep goal, schedule, injuries and preferences in the client; never infer workout intent from average pace.

On `test/pace-planning`, based on `190ae6e`, Node 24 `npm run check` passed 71 tests and the compiled Worker. The offline demo discovers 14 tools (11 without FIT). Accept the synthetic regression suite: it verifies structured evidence and transport, not independent model routing or coaching quality. Earlier routing scores apply only to their original tool sets.

| Scenario | Verified answer |
| --- | --- |
| Maintenance | Four weeks at two runs and 10 km per week |
| Same HR | Four pairs, 15 s/km faster, +0.05 m/beat |
| Return | 21 consecutive dates without recorded runs |
| 10K workout | 1,200 m work and 800 m recovery laps, 20% speed variation; −3.92% raw efficiency change |
| Half marathon | 18 km longest run. The 10 km candidate was an interval session, so confirm race status before prescribing pace. |
| Long run | 135 to 150 bpm at constant speed; 10% efficiency loss |
| Recovery | +80% distance, −15 ms HRV and −60 minutes sleep |
| Sparse sensors | Only 300 s HR in the first half, none in the second; drift withheld |
