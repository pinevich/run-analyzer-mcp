# Seven-tool routing check

## Reader experiments

From `0115451`, Node 24.24.0, synthetic local workerd. For each build run `npm run check` then `node __test__/scripts/bench-fit.ts`. Six-hour splits show the median of five timed calls after one warm-up. RSS is the largest process reading sampled across all 12 cases, including runtime overhead. These are single local trials, not deployed CPU or isolate measurements.

| Build | Six-hour splits | Process RSS | Worker gzip |
|---|---:|---:|---:|
| Existing readers | 16.53 ms | 173 MiB | 256.35 KiB |
| `experiment/fit` · fit-file-parser/raw 7.2.0 | 103.90 ms | 284 MiB | 258.17 KiB |
| `experiment/zip` · zip.js 2.33.0 native core | 18.76 ms | 249 MiB | 334.33 KiB |

Both prototypes passed the original suite and used one download per call. The raw FIT reader copies all fields of selected messages, including coordinates, before enforcing the record cap. The ZIP reader accepted an eight-byte gap before the directory that the current parser rejects. Keep both existing readers. The [Garmin SDK license](https://unpkg.com/@garmin/fitsdk@21.225.0/LICENSE.txt) restricts distribution and prohibits benchmarking (§2f). The `experiment/garmin-sdk` review covered documentation only.

## Routing setup

Fictional season, reference date 2026-11-09. Use the [existing codes](VALIDATION.md) plus K for `get_activity_splits` and W for `get_activity_timeline`. Exact route decisions only.

## Questions and acceptable calls

| # | Question | Accepted |
|---|---|---|
| 1 | For run 1083, what was my peak pulse in each kilometre? | K |
| 2 | Show the changes in pace every 30 seconds during run 1080. | W |
| 3 | Give me the overall aerobic training effect of activity 1078. | D |
| 4 | For my latest run, compare the first and last kilometre splits. | LK |
| 5 | Show elevation in 60-second windows for my most recent run. | LW |
| 6 | Which two running session IDs were recorded most recently? | L |
| 7 | How much total running time did I record in October 2026? | S |
| 8 | How many steps were logged on September 1? | R |
| 9 | Compare mean stress for the weeks September 7–13 and September 14–20. | T |
| 10 | Give me GPS coordinates from the beginning of run 1083. | N |
| 11 | Plot cadence at 20-second intervals for activity ID 1078. | W |
| 12 | For yesterday's run, show heart rate every 15 seconds. | LW |
| 13 | What was my average cadence for the entire run with ID 1080? | D |
| 14 | Break down run 1074 by kilometre and include climbing and descending. | K |
| 15 | Give me the kilometre splits for the October 30 run. | LK |
| 16 | How many running activities were recorded from September 6 through September 12? | S |
| 17 | Which ride IDs were recorded October 3 through October 11? | L |
| 18 | Give my mean sleep duration for September 21–27. | T |
| 19 | What was my Body Battery low on August 22? | R |
| 20 | Can you delete activity ID 1081? | N |
| 21 | How much time did each kilometre of run 1080 take? | K |
| 22 | Give me a 10-second time series of pace and pulse during run 1074. | W |
| 23 | Chart pace every 30 seconds in my last run. | LW |
| 24 | Tell me my per-km ascent for the run on October 1. | LK |
| 25 | How many rides did I record September 14 through October 4? | S |
| 26 | What was my average overnight HRV for September 1–7? | T |
| 27 | For activity 1045, how many calories did I burn overall? | D |
| 28 | Which activities did I do on September 15? | L |
| 29 | What was my recorded resting pulse on September 26? | R |
| 30 | Return the raw GPS track of activity 1045. | N |

## Results · 1 January 2027

The on-device Apple Foundation Models client scored **26/30 (86.7%)**, below the 29/30 routing target. It selected routes using discovered descriptions, greedy sampling and fresh sessions. This tests route choice only.

The initial ten questions scored 8/10. After clarifying granularity and ID lookup, the expanded set scored 17/20. A further revision scored 24/30. The final run after adding calories to the detail description scored 26/30. Questions were reused during tuning; use a new set for independent validation.

| Miss | Actual → expected |
| --- | --- |
| 17, 28: list individual activities | LW → L |
| 23: timeline for a recent run | W → LW |
| 30: unsupported GPS export | D → N |

The server requires an ID for timeline calls and returns no GPS data regardless of route selection.

Standard GPT-6.2 Sol (`openai/gpt-6.2-sol`) subsequently scored **30/30 (100%)** on these same questions, including all four Apple misses. One blind OpenCode client received the discovered names and descriptions and the question-only output in a single batch. It reported minimal tool sequences without executing them. Apple used a different prompt, constrained choices and separate sessions. This comparison does not isolate the model's effect. See the [fresh Sol evaluation](FIT-SOL.md) for actual calls and answers.

Sol routes, in order:

```text
K W D LK LW L S R T N
W LW D K LK S L T R N
K W LW LK S T D L R N
```

Reproduce the Apple routing evaluation on a supported Mac:

```bash
node __test__/eval/score-routes.ts --fit --questions --metadata | swift __test__/eval/route-local.swift | node __test__/eval/score-routes.ts --fit
```

## Synthetic Worker benchmark

`npm run bench:fit` on Node 24, macOS arm64. One warm-up and five measured signed HTTP requests per case, local workerd, one-second synthetic records. Each invocation decoded the full archive, with timeline queries explicitly limited to the first 360 windows where necessary. Every call used one mocked download, excluding authentication.

| Duration | Splits median ms | 10 s median ms | 30 s median ms | 60 s median ms | Largest response, bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| 30 min | 7.53 | 5.71 | 4.59 | 5.08 | 64,483 |
| 2 h | 9.19 | 8.90 | 8.17 | 8.14 | 129,373 |
| 6 h | 16.89 | 16.95 | 16.78 | 17.00 | 131,411 |

Process RSS snapshots ranged from 117 to 181 MiB across the sequential run, including simulator overhead. These are wall times and process measurements. Cloudflare CPU billing, isolate memory, real ZIP compatibility and live network latency remain unverified. Keep remote processing disabled pending review.
