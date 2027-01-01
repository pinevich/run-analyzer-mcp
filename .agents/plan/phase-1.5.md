# Phase 1.5 — Local validation

Between the [personal MVP](phase-1.md) and the [private pilot](phase-2.md). Validate the five tools and how an MCP client selects them before deploying. Use synthetic data throughout the required checks. The owner separately authorized one live smoke check. No cloud deployment.

**Status: local acceptance passed.** January 1, 2027: 32 automated tests passed and 5 tools inspected. After the [original 25/30 routing trial](../../__test__/eval/VALIDATION.md#results), clarify list pagination, sport totals and average selection. Evaluate model-generated arguments and answers using [30 fresh GPT-6.2 Sol questions](../../__test__/eval/SOL-EVAL.md), as requested. The model, prompts and evaluation method changed.

- [x] Isolate all validation code, benchmarks, demo data and reports under [the test directory](../../__test__/eval/VALIDATION.md) to keep production independent of fixtures. Use a separate synthetic entry point and reject legacy fixture flags before production loads credentials.

## 1. Reproduce the baseline

The single npm package now lives at the repository root to remove an unnecessary directory level. Run local checks and CI from there with Node 24:

```sh
nvm use
npm ci
npm run check
npm run demo
```

- [x] Confirm ESLint, type checking, all automated tests (24 at baseline) and the compiled Hono Worker pass. Verify unsigned and wrong-owner calls make zero Garmin requests.
- [x] Confirm the existing demo still returns two runs on November 2–8, 2026: 15 km, 5,220 seconds, 348 s/km (5:48/km). Check `get_trends` separately for November 7–8: HRV 65 and 67 ms, mean 66 ms, two measured days.

## 2. Expand synthetic data

- [x] Preserve the small demo and add a reproducible 12-week scenario with fixed dates, stable IDs, 48 runs, easy sessions, intervals, tempo runs, long runs, cycling and strength work.
- [x] Include progressive training load, rest days, recovery dips and improvements, zeroes, missing readings, partial weeks and pagination across 40 records. Keep known rest days distinct from missing device data in the answer key.
- [x] Calculate expected answers independently. Record units, rounding, weekly totals, sample counts and missing fields. Test 84-day training and 28-day recovery limits.

## 3. Inspect the tool contracts

- [x] PR #1 review: assert Garmin's strength filter parameters directly and reject the invalid parent in the synthetic server. Cover repeated pages and the independent ten-page cap.

From the repository root, launch [MCP Inspector](https://github.com/modelcontextprotocol/inspector) locally with the synthetic server:

```sh
npx @modelcontextprotocol/inspector node __test__/stdio.ts --demo
```

- [x] Discover all five tools. Inspect descriptions, schemas, read-only annotations, `source`, text and structured output. Copy an activity ID unchanged into the detail tool.
- [x] Call `get_training_summary` with `{"start":"2026-11-02","end":"2026-11-08","sport":"running"}`. Compare against the baseline.
- [x] Exercise missing values, unknown IDs, impossible dates, reversed or excessive windows and unexpected owner arguments. Check errors for redaction and useful next steps.

Inspector 2.21.0 CLI reported 11 output portability warnings. Restricting present values to nonempty sport/timestamp strings and nonnegative metrics preserved missing `null` values and cleared all warnings.

## 4. Evaluate conversations

- [x] Connect the MCP SDK client to `--demo` and `--season`. Use fictional prompts only. Keep model calls in the optional local evaluation client. Start with fresh sessions and explicit fixture dates.
- [x] Prepare [30 questions](../../__test__/eval/VALIDATION.md) with acceptable tool sequences and expected answers before running them. Include follow-ups, ambiguous dates, unsupported requests and questions requiring multiple calls. For relative dates, supply a fixed reference date.
- [x] Record the routing client, model environment, prompts, selected sequences and failures. After six misses on the first run, clarify pagination, ID lookup, aggregate queries and unsupported data in tool descriptions. Use a separate optional on-device Swift client to avoid external model dependencies in Pace.
- [x] Review model-generated arguments, extra calls, numerical errors and unsupported claims. Three GPT-6.2 Sol clients used synthetic MCP via the stdio probe, ten questions per batch. Record reported calls and limitations separately from the earlier classifier.

| Example question | Expected behavior |
| --- | --- |
| How far did I run November 2–8, 2026? | `get_training_summary`: 15 km |
| Show my last two runs. | `get_activities` filtered to running |
| How hard was my latest run? | Find the ID, then `get_activity_details`; qualify interpretation using available metrics |
| How did I sleep November 8, 2026? | `get_recovery`: 470 minutes |
| Is my recovery improving November 2–8, 2026? | `get_trends`: report sparse samples and insufficient evidence for a trend |
| How long did I spend in Zone 2? | Explain that session averages cannot establish zone time |
| Compare running and strength work November 2–8, 2026. | Separate sport summaries; compare duration and sessions |

## 5. Acceptance before Phase 2

- [x] All automated tests and compiled Worker checks pass; all five tools are discoverable.
- [x] Numerical answers match the independent fixture key at the documented precision, with zero invented readings.
- [x] At least 95% of 30 or more questions use an acceptable tool sequence: 30/30 including five appropriate no-call responses.
- [x] No credentials in validation output or Git; zero unauthorized Garmin requests. Record remaining limitations.
- [ ] Obtain separate approval for Phase 2 after meeting acceptance criteria.

## Live smoke check — authorized once

- [x] Keep the personal key in the Git-ignored root `.env` with owner-only access. Load it explicitly for approved checks so routine tests remain synthetic.
- [x] Ran the manual check (now `node --env-file=.env __test__/scripts/verify-live.ts`) once on January 1, 2027. One token exchange and one activity read succeeded. The check reports only status, caps requests and does not retry. Follow [AGENTS.md](../../AGENTS.md) for any future authorization.
- [ ] Compare selected results with Garmin Connect using a local client only with consent. Review privacy and obtain additional consent before sending any real health data to an AI provider. Keep this optional check separate from the synthetic acceptance results.
