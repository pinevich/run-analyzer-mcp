# Native FIT metrics

`refactor/native-fit-metrics`, implementation `f61b224`. The earlier elevation filter could hide small hills. The owner requested recorded totals and a comparison the client can interpret.

Use Garmin ascent and descent for sessions and device laps. Keep timeline altitude and reconstruct kilometres independently. Signed efficiency change uses the two unrounded values. It remains available on short, hilly, paused and variable runs when timer, distance and HR evidence are sufficient.

Node 24 passed 116 tests, the installed package check and 18 synthetic Worker cases. A synthetic FIT file with 23 device laps produced 12 full kilometres and a final partial split. No real files or credentials were used.

Compared with the previous integrated benchmark, the six-hour split response fell from 43,497 to 35,467 bytes. Dynamics fell from 195,853 to 168,285 bytes with 360 rows. These are HTTP response sizes, not model token counts. Missing elevation remains explicit. Omit absent lap triggers, absent workout indices and intensity values that repeat the classification.
