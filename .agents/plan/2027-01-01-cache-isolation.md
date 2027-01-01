# Cache isolation and request counts

`docs/diagnostics-release-022`, tests `76de3c5`. Node 24 passed 129 tests and the compiled Worker check. Synthetic requests only.

Two owner installations on one app requested the same activity ID concurrently with different credentials and heart rates. Each received only its own measurements on cold and warm calls. Both directions of cross-owner access returned 403. Each account made one exchange and one download.

Six calls in local workerd emitted four hits and two misses. Logged requests matched independent fetch counts: 2, 0, 0, 0, 1, 0. Only the first miss needed a token; both misses downloaded one file. This verifies the counters, not the production hit rate.

Persistent FIT failures returned `rate_limited` for 429 and `unavailable` for 500, 502, 503 and 504. The 429 preserved its 45-second delay. Only 502–504 without a delay retried once. Keep the existing single-owner cache and retry policy.
