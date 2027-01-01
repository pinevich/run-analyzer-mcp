# Run Analyzer feedback: FIT and routing results

`feat/pace-feedback`, implementation `e3fd853`, integrated with `741a266`. All inputs were synthetic. No Garmin credentials, deployment, published packages or external model services were used for verification.

## Verification and decision

Accept the implementation for the SDK and MCP with FIT opt-in. Node 24.24.0 `npm run check` passed ESLint, type checking, 93 tests, the compiled workerd check and package build. `npm run check:package` passed with the installed tarball. A valid month request succeeded. The missing original request arguments prevent attribution of the reported error. An independent test run with 75 seconds outside recorded HR zones preserved the gap without assigning a cause.

## Routing

Two independent clients (fresh general subagents) chose tools and arguments using only the prompts and metadata from synthetic MCP stdio. The [questions and expected results](../../__test__/eval/FEEDBACK.md) were fixed before the trial. Questions were evaluated in two batches, with fresh calls per question, using the implementation before rebasing the package rename. No tool behavior changed in the rebase. The trial does not validate the deployed ChatGPT client.

| Mode | Accepted | Data calls | No call |
| --- | ---: | ---: | ---: |
| Summary, 12 tools, Q1–15 | 15/15 | 13 | 2 |
| FIT, 16 tools, Q16–30 | 15/15 | 18 | 1 |

Reported routes and answers matched the key. Q1 used `limit=40`. Q2, Q3 and Q27 requested `include_hr_zones`. Q6 supplied `today_local`. Q20–23 each resolved an ID before requesting FIT data. Q14, Q15 and Q25 correctly declined unavailable observations. No retries or invented sensor readings. The two batches used different prompts, so their scores do not compare the two configurations.

## Local FIT benchmark

`node __test__/scripts/bench-fit.ts` after `npm run check`. Each cell under the tool names is the median elapsed time in milliseconds for five sequential calls after warm-up. Maxima include all six scenarios in each row. RSS is a process snapshot, not peak isolate memory.

| Run | Splits | Dynamics | Pauses | 10 s | 30 s | 60 s | Max ms | Max response bytes | Process RSS MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 30 min | 7.53 | 7.32 | 5.50 | 7.54 | 6.10 | 5.48 | 14.81 | 105411 | 125–148 |
| 2 h | 12.22 | 13.04 | 9.95 | 13.04 | 12.48 | 11.93 | 14.07 | 210877 | 171–208 |
| 6 h | 26.41 | 30.06 | 19.09 | 24.26 | 23.65 | 24.65 | 38.76 | 216383 | 212–224 |

One mock file download per successful invocation. An explicit 361-window request failed before download. Every timed response stayed under 256 KiB and at most 360 rows, with private cache policy and no synthetic GPS or identifier sentinels. The 361-lap case disclosed truncation and withheld efficiency loss.

Keep remote FIT disabled: local elapsed time and RSS cannot verify deployed CPU or memory limits. Review terms and consent and measure those limits separately before enabling downloads. See [method and remaining checks](phase-2.10.md).
