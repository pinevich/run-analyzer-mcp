# Elevation comparison

`fix/elevation-evidence` at `cb4eb57`. One authorized day lookup and one in-memory FIT download. No retries, saved activity or live benchmarks.

The Garmin activity summary and FIT session agreed. Summing every upward sample overestimated the recorded ascent by about 53%. Filtering reversals smaller than 2 m reduced the difference to about 4%. Both profiles passed the drift checks on this recording. This comparison cannot establish how often drift would be available across a season.

Use the recorded FIT totals for the session. Estimate individual splits and vertical change per half using the filtered profile. Preserve gradual climbs and original timeline samples. Keep the remaining drift criteria. Real climbs below the reversal threshold can be lost. No attempt to rescale splits to the session total.

Node 24 passed 112 synthetic tests, lint, type checks, the compiled Worker and all 18 local FIT benchmark cases. Tests include a steady run with noisy altitude and a climb that still exceeds the drift limit.
