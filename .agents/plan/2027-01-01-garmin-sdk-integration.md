# Garmin FIT SDK integration · 1 January 2027

**Decision: keep Pace's current decoder.** The official JavaScript SDK rejects compressed timestamp headers used by a supported FIT fixture. The prototype stays on `experiment/garmin-sdk-integration` (`da70ccb`). The dependency and adapter are excluded from `main`.

## Functional checks

Starting from `3111d90`, the prototype uses `@garmin/fitsdk` 21.225.0 for integrity checks and message decoding. It keeps the existing ZIP reader, independent synthetic encoder, split calculations and timeline calculations.

- Node 24 lint and type checks passed. **56 of 57 original tests passed.** The compressed timestamp rollover test failed. The compiled Worker smoke check and offline demo passed separately.
- A diagnostic test on the branch isolates the failure. Two big-endian fixtures encode timestamps 31 and 34 with identical distances and no developer fields. Both pass `checkIntegrity()`. The explicit timestamp decodes correctly. With the second timestamp compressed, `read()` reports `unexpected compressed timestamp header found`. Including this diagnostic, 57 of 58 tests passed.
- The SDK decodes latitude and serial number fields before calling the adapter. Clearing them in the callback keeps them out of the result but cannot prevent their initial decoding. Pace's current reader skips those fields.

Reconsider adoption if the SDK supports compressed timestamps and field selection before decoding. Confirm distribution rights before shipping. No SDK benchmarks were run; see [license §2(f)](https://unpkg.com/@garmin/fitsdk@21.225.0/LICENSE.txt).

## Pace application benchmark

These measurements used **only `main` at `3111d90`**, without the SDK. Node 24.24.0, macOS arm64, local workerd, synthetic Garmin responses. Timings cover signed HTTP dispatch through response body consumption. No live network latency, model inference or production CPU measurements are included.

| Tool | Synthetic request | p50 | p95 |
|---|---|---:|---:|
| `get_activities` | 10 recent sessions | 2.41 ms | 3.65 ms |
| `get_activity_details` | Run 103 | 2.21 ms | 3.48 ms |
| `get_training_summary` | 84 days, 84 runs | 3.44 ms | 5.20 ms |
| `get_recovery` | 28 days | 2.70 ms | 4.13 ms |
| `get_trends` | November 7–8, 2026 | 2.91 ms | 4.22 ms |

`npm run bench` covers activities, training and recovery. Details and trends used a separate local run with `fixtureWorker`, `demoFetch` and the same request helpers. Each case used 20 warm-ups and 100 measured calls per Worker, with the median percentile across three Workers.

| Synthetic run | Splits | Timeline 10 s | Timeline 30 s | Timeline 60 s |
|---|---:|---:|---:|---:|
| 30 minutes | 6.95 ms | 5.68 ms | 4.31 ms | 4.80 ms |
| 2 hours | 8.36 ms | 8.94 ms | 8.25 ms | 8.00 ms |
| 6 hours | 17.15 ms | 17.16 ms | 16.67 ms | 17.02 ms |

`npm run bench:fit` reports the median of five calls after one warm-up. Timelines cover at most 360 windows. Each request downloaded one complete synthetic archive. All 57 tests passed on `main`.
