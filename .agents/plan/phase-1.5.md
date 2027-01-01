# Phase 1.5 — Local validation

Planned between the [personal MVP](phase-1.md) and the [private pilot](phase-2.md). Validate the five tools and how an MCP client selects them before deploying. Use synthetic data throughout the required checks. No cloud deployment or live keys.

## 1. Reproduce the baseline

From `pace-mcp/` with Node 24:

```sh
nvm use
npm ci
npm run check
npm run demo
```

- [ ] Confirm ESLint, type checking, all automated tests (24 at baseline) and the compiled Hono Worker pass. Verify unsigned and wrong-owner calls make zero Garmin requests.
- [ ] Confirm the existing demo still returns two runs on November 2–8, 2026: 15 km, 5,220 seconds, 348 s/km (5:48/km). Check `get_trends` separately for November 7–8: HRV 65 and 67 ms, mean 66 ms, two measured days.

## 2. Expand synthetic data

- [ ] Preserve the small demo and add a reproducible 12-week scenario with fixed dates, stable IDs, 45–60 runs, easy sessions, intervals, tempo runs, long runs, cycling and strength work.
- [ ] Include progressive training load, rest days, recovery dips and improvements, zeroes, missing readings, partial weeks and pagination across 40 records. Keep known rest days distinct from missing device data in the answer key.
- [ ] Calculate expected answers independently. Record units, rounding, weekly totals, sample counts and missing fields. Test 84-day training and 28-day recovery limits.

## 3. Inspect the tool contracts

From `pace-mcp/`, launch [MCP Inspector](https://github.com/modelcontextprotocol/inspector) locally with the synthetic server:

```sh
npx @modelcontextprotocol/inspector node src/stdio.ts --demo
```

- [ ] Discover all five tools. Inspect descriptions, schemas, read-only annotations, `source`, text and structured output. Copy an activity ID unchanged into the detail tool.
- [ ] Call `get_training_summary` with `{"start":"2026-11-02","end":"2026-11-08","sport":"running"}`. Compare against the baseline.
- [ ] Exercise missing values, unknown IDs, impossible dates, reversed or excessive windows and unexpected owner arguments. Check errors for redaction and useful next steps.

## 4. Evaluate conversations

- [ ] Connect OpenCode or another MCP client to `node /absolute/path/to/pace-mcp/src/stdio.ts --demo`. Use fictional prompts only. Keep any model calls in the client. Start with Memory disabled and explicit fixture dates.
- [ ] Prepare at least 30 questions with acceptable tool sequences and expected answers before running them. Include follow-ups, ambiguous dates, unsupported requests and questions requiring multiple calls. For relative dates, supply a fixed reference date.
- [ ] Record client/model version, prompt, selected tools, arguments, redundant calls, numerical errors, unsupported claims and pass/fail. Review missed selections before changing descriptions or adding tools.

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

- [ ] All automated tests and compiled Worker checks pass; all five tools are discoverable.
- [ ] Numerical answers match the independent fixture key at the documented precision, with zero invented readings.
- [ ] At least 95% of 30 or more questions use an acceptable tool sequence, including appropriate no-call responses (at least 29 of 30).
- [ ] Zero exposed credentials and zero unauthorized Garmin requests. Record remaining limitations and obtain separate approval for Phase 2.

## Optional live comparison — separate authorization required

- [x] Keep the personal key in the Git-ignored `pace-mcp/.env` with owner-only access. Load it explicitly for approved checks so routine tests remain synthetic.
- [ ] Only after explicit owner consent, run `node --env-file=.env scripts/verify-live.ts` once from `pace-mcp/` to fetch at most one activity after token exchange. Avoid repeated requests and stop on HTTP 429 to protect the owner's rate limit. Follow [AGENTS.md](../../AGENTS.md).
- [ ] Compare selected results with Garmin Connect using a local client only with consent. Review privacy and obtain additional consent before sending any real health data to an AI provider. Keep this optional check separate from the synthetic acceptance results.
