# Optional Worker FIT reuse

`feat/worker-fit-cache`, implementation `f7a5c79`. The original Worker fetched a new FIT file per invocation. A separate local workerd instance with reuse enabled made three downloads for 12 signed requests: splits, dynamics, timeline and pauses for A, B, then A. Replacing the activity evicted its predecessor. The 18 default cases still made one download per call.

Node 24 passed 119 tests and the Worker check. Synthetic tests covered 60-second expiry, owner verification, quota checks, separate installations, credential changes, upstream denial and failed downloads. The decoded run is bounded by the existing FIT parser. The archive is discarded. The simulator process used 166 MiB RSS after the cached case; this includes runtime overhead and cannot establish production isolate memory use.

Accept as an opt-in Worker setting only. Reuse can briefly serve stale health data. Expiry prevents reuse after 60 seconds; removal is lazy. Keep the default off until operators choose this tradeoff.

Combined check on `test/combined-usability` (`bec717a`): 121 tests, installed package and all 18 default benchmark cases passed. The compiled Worker exposed 16 tools and a 60-second timeline default. With reuse disabled, six requests selecting one field each made six synthetic downloads. The owner chose this setting for production.
