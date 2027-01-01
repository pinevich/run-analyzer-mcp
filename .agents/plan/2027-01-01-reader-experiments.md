# Code cleanup and reader replacements · 1 January 2027

Keep the existing FIT and ZIP readers. Merge the shared helpers, Garmin response validation and archive tests. No new runtime dependencies.

## Changes merged into main

| Branch | Tested commit | Merge | Result |
|---|---|---|---|
| `experiment/simplify` | `365faa0` | `5f785d4` | 55 tests passed. Shared ID validation, pace calculations and Worker requests. Zod rejects impossible local times such as `29:99:99`. |
| `test/archive-integrity` | `60c517a` | `c344a99` | 56 tests passed after merge. Valid streaming ZIP descriptors work. Mismatched headers, corrupt descriptors, gaps and trailing bytes are rejected. |
| `experiment/garmin-validation` | `eb75041` | `0ce7e16` | 57 tests passed after merge. Malformed list entries produce safe errors. HTTP 204 still means no data. |

Each merge passed Node 24 `npm run check`, including the compiled Worker check. The final build also passed the offline demo and both synthetic benchmark suites.

## Reader trials

All builds used the same synthetic activities and local workerd setup. Split time is the median of five timed calls for a six-hour run. RSS is the highest sampled process memory across all cases, including simulator overhead. These figures cannot predict deployed isolate memory or CPU usage.

| Branch | Commit | Split time | RSS | Worker gzip |
|---|---|---:|---:|---:|
| `main` baseline | `0115451` | 16.53 ms | 173 MiB | 256.35 KiB |
| `experiment/fit` | `95903c4` | 103.90 ms | 284 MiB | 258.17 KiB |
| `experiment/zip` | `50ed97f` | 18.76 ms | 249 MiB | 334.33 KiB |

**FIT — rejected.** `fit-file-parser/raw` 7.2.0 passed 54 tests. It copied all fields from selected messages, including coordinates, before Pace could enforce the record limit. Six-hour splits took over six times as long as the baseline.

**ZIP — rejected.** `@zip.js/zip.js` 2.33.0 passed 55 tests with strict mode, CRC and overlap checks. A separate probe showed it accepted eight unaccounted bytes before the central directory. The existing reader rejects that archive. The probe is now a regression test on `main`.

**Garmin SDK — blocked.** `experiment/garmin-sdk` (`b34f2b3`) reviewed the [21.225.0 license](https://unpkg.com/@garmin/fitsdk@21.225.0/LICENSE.txt) and [decoder documentation](https://unpkg.com/@garmin/fitsdk@21.225.0/README.md). Section 2(f) prohibits benchmarking and competitive analysis. No SDK was installed or run. Before resuming, confirm permission for benchmarking and distribution, then verify that record limits and privacy filtering can be enforced during decoding.

See [benchmark method and commands](../../__test__/eval/FIT-EVAL.md#reader-experiments). No live Garmin requests or deployment were part of these trials.
