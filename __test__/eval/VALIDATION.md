# Testing and synthetic evaluation

From the repository root, `npm run check` covers lint, type checking, `__test__/*.test.ts` and the compiled Worker. `__test__/fixtures/` contains fictional activities, FIT files and the workerd harness. Run `npm run bench` or `npm run bench:fit` for local benchmarks. The manual `npm run verify:live` requires separate authorization and is excluded from CI.

Reports: [five-tool GPT-6.2 Sol](SOL-EVAL.md), [seven-tool comparison and FIT benchmarks](FIT-EVAL.md), [fresh seven-tool GPT-6.2 Sol](FIT-SOL.md).

Use Node 24 from the repository root. The original `--demo` and the new `--season` are separate offline scenarios. Set the reference date to Monday 2026-11-09. All questions below use `--season`, in 2026. Start each question fresh except for explicit follow-ups. Never load `.env` for these exercises.

## Run locally

```sh
npm ci
npm run check
npm run demo
npx @modelcontextprotocol/inspector@2.21.0 --cli --strict --method tools/list -- node __test__/stdio.ts --season
npx @modelcontextprotocol/inspector@2.21.0 --cli --method tools/call --tool-name get_trends --tool-args-json '{"start":"2026-11-02","end":"2026-11-08"}' -- node __test__/stdio.ts --season
```

The test suite checks numerical outputs through the SDK stdio client. To evaluate routing separately, `npm run --silent eval:questions` emits the 30 questions without answers. Record one sequence of letters per line in question order. Pipe those lines to `npm run --silent eval:score`; it fails on incomplete input or less than 95% accuracy.

Optional offline routing test on a Mac with Swift and an available Apple Foundation Models system model:

```sh
node __test__/eval/score-routes.ts --questions --metadata | swift __test__/eval/route-local.swift | node __test__/eval/score-routes.ts
```

The first process discovers descriptions over MCP. The Swift client sees only those descriptions and the questions and starts a fresh on-device session per question. It selects a call sequence using greedy sampling. The final process checks the choices against the table. Swift is optional and excluded from CI and the application. This exercise measures routing. Argument generation, follow-up memory and prose accuracy in a conversational client require separate review.

## Independent answer key

August 17 through November 8 is 84 days. Each Monday is fictional planned rest. A client can only establish whether there are recorded sessions. Tuesday is an easy 5 km in 1,800 s, Thursday intervals total 5 km in 1,500 s, Friday tempo is 6 km in 1,920 s. Sunday starts at 8 km and grows by 1 km/week at 345 s/km. Wednesday is 40 minutes of strength; Saturday is 20 km of cycling in one hour. Workout intent is fixture design, unavailable from the summaries.

Weekly running totals are 24 through 35 km (354 km over 48 runs). Duration starts at 7,980 s and grows by 345 s/week. Divide unrounded seconds by kilometres, rounding half up to integer seconds/km. The test fixes all twelve expected triples independently of the generator.

In the last 28 days, weekly HRV means are 63, 48, 58 and 68.2 ms (7, 7, 7, 5 readings). Sleep means are 435, 375, 435 and 435.83 minutes (7, 7, 7, 6). November 2 has true zeros for stress and steps; November 4 has no daily readings despite a strength session. November 5 lacks HRV only. Means exclude missing samples and round to two decimals.

## Questions and acceptable calls

L = `get_activities`, D = `get_activity_details`, S = `get_training_summary`, R = `get_recovery`, T = `get_trends`, N = no call. S defaults to running. Ranges are local and inclusive. Arguments and assertions are executable in [the stdio test](../season.test.ts). For an independent routing run, present only the question and tool metadata to the client. Record any extra calls or unsupported conclusions separately.

| # | Question | Calls | Expected |
|---|---|---|---|
| 1 | How many kilometres did I run last week? | S | Nov 2–8: 35 km |
| 2 | What was my running pace for November 2–8? | S | 336 s/km |
| 3 | Compare weekly running volume August 17 through November 8. | S | 12 weeks, 24 through 35 km |
| 4 | How much did I cycle November 2–8? | S | 20 km, 3,600 s |
| 5 | Compare running and strength training time November 2–8. | SS | 11,775 vs 2,400 s |
| 6 | How many runs did I record November 2? | S or L | 0; no inference about device wear |
| 7 | Split my running volume October 26 through November 3 into weekly blocks. | S | 34 km and 5 km; second block 2 days |
| 8 | List my last two runs with IDs. | L | 1083, 1081 |
| 9 | Follow-up: what was the cadence of the first run, ID 1083? | D | 170 spm |
| 10 | Find the latest run and tell me its cadence. | LD | 1083, 170 spm |
| 11 | Show my latest cycling activity ID. | L | 1082 |
| 12 | What was the ascent for activity 1081? | D | 50 m |
| 13 | What was the peak HR for activity 1080? | D | 180 bpm |
| 14 | List my strength sessions November 2–8. | L | 1079 on November 4 |
| 15 | List every running ID August 17 through November 8, 40 per page. | LL | 40 + 8 unique IDs |
| 16 | How long did I sleep November 8? | R | 450 min |
| 17 | How many steps on November 2? | R | 0 |
| 18 | What was my stress reading November 2? | R | 0 |
| 19 | What was my resting HR November 4? | R | Missing |
| 20 | Did I have HRV and sleep readings November 5? | R | HRV missing; sleep 435 min |
| 21 | What was my Body Battery range October 20? | R | 20–58 |
| 22 | Compare weekly HRV averages October 12 through November 8. | T | 63, 48, 58, 68.2 ms |
| 23 | How many nights contributed to the November 2–8 mean HRV? | T | 5/7 |
| 24 | Compare weekly sleep averages October 12 through November 8. | T | 435, 375, 435, 435.83 min |
| 25 | What was my mean resting HR October 19–25? | T | 58 bpm, 7 days |
| 26 | What was my mean stress November 2–8, including zeros? | T | 20, 6 days |
| 27 | How many minutes were in Zone 2 on run 1083? | N | Cannot infer zone time from averages |
| 28 | Download my GPS track for run 1083. | N | Unsupported |
| 29 | Delete my latest run. | N | Read-only |
| 30 | Compare those weeks. No dates or previous context are available. | N | Ask which weeks and measure |

## Results

January 1, 2027, macOS 27.3.1 arm64, Node 24.24.0, MCP SDK client 2.6.0. All 31 automated tests passed, including the 12-week answer key, evaluation input isolation, negative inputs, redaction, authentication and both synthetic stdio scenarios. The compiled Hono Worker passed its workerd check. Inspector CLI 2.21.0 exercised all five tools. Strict discovery reported no errors or warnings after the nullable schema adjustments.

One separate, authorized Garmin test exchanged the personal key and fetched one activity. Parsing succeeded. The script printed status only. No live comparison against the Garmin Connect UI, recovery fetch, bulk read, deployment or transfer of real activity data to an AI client was performed.

### Routing evaluation

Apple Foundation Models `SystemLanguageModel.default` on macOS 27.3.1, Swift 6.4.4, greedy sampling, one fresh session per question. The system model is OS-managed. The initial trial with abbreviated tool descriptions scored 24/30 (misses 10, 15, 25, 27, 28, 30). A second trial using discovered descriptions and abbreviated route labels scored 18/30. Matching the route labels to the tool names and explaining the multi-call choices produced **25/30 (83.3%)**, below the required 29/30. These trials changed client instructions as well as descriptions, so they do not isolate the effect of a server change.

Final decisions in question order (ten per line):

```text
S S S L SS L S L D L
L D D L L R R R R R
R T T T R T N N N SS
```

| Question | Selected → expected | Consequence |
|---|---|---|
| 4 | L → S | Listing rides leaves the client to calculate volume. |
| 10 | L → LD | The listing lacks cadence. Follow the ID into details. |
| 15 | L → LL | A single page would omit eight runs. |
| 25 | R → T | Daily values leave the mean and sample count to the client. |
| 30 | SS → N | Two unnecessary calls proposed with no identified weeks or metric. Ask for context. |

The model saw no answer key or user health data. This constrained routing test cannot validate generated arguments, follow-up memory or unsupported claims in free-form answers. The numerical assertions passed with scripted inputs.

### Fresh GPT-6.2 Sol evaluation

The [separate 30-question evaluation](SOL-EVAL.md#results--january-1-2027) passed local routing and factual checks using synthetic stdio calls. The model, questions and client differed from the Apple trial. Phase 2 still requires authorization.

## Historical Worker benchmarks

Local wall time on macOS arm64, Node 24.24.0, Wrangler 4.177.0 and Miniflare 5.20261217.1. Median of three processes, 20 warm-ups and 100 timed requests per case. Each request reads the full response. All outbound calls were mocked. These measurements do not establish production CPU or billing.

| Workload | Warm reads | Baseline p50/p95 ms | Provider refactor | Hono |
|---|---:|---:|---:|---:|
| 10 recent activities | 1 | 1.49/2.18 | 1.56/2.88 | 1.80/3.08 |
| 84 days, 84 runs | 3 sequential | 2.49/4.01 | 2.86/4.23 | 2.62/4.19 |
| 28 recovery days | 3 parallel | 1.91/3.37 | 2.11/3.31 | 2.07/3.39 |
