# Pace — Running Analytics

Local prototype. See the [phase plans](.agents/plan/README.md), [local validation checklist](.agents/plan/phase-1.5.md) and [CI workflow](.github/workflows/ci.yml). One authorized live check verified Garmin authentication and parsing a single activity. All automated checks use synthetic data. Deployment requires separate approval.

Ask your MCP client about runs, training volume, sleep and recovery using the [Garmin Connect Personal API](https://developer.garmin.com/gc-developer-program/personal/personal-api/). Five read-only tools are enabled by default. Two optional tools analyze splits and time series within a run.

**One person per installation.** Each user runs their own copy and supplies their own Garmin key. The server has no database, account signup, shared analytics or public demo. This independent project has no affiliation with Garmin.

## Try it in a minute

Install Node.js 24 LTS with npm. From the project directory, run

```bash
npm ci
npm run demo
```

The demo starts a real MCP server over stdin/stdout, lists its tools, queries two synthetic runs and prints a two-day recovery report. The two runs total 15 km at 348 seconds per kilometre (5:48/km). Demo mode never reads a real key or contacts Garmin.

For an interactive demo, point a local MCP client at `node` with arguments `"/absolute/path/to/garmin-activity-analyzer/src/stdio.ts"` and `--demo`. Ask it to compare November 7 and 8, 2026. The fictional activities span November 3–8.

Use `--season` instead of `--demo` for 12 fictional weeks, August 17–November 8, 2026. Try “Compare my weekly running distance for all 12 weeks” or “How many nights contributed to my mean HRV November 2–8?” Both modes bypass local credentials. See [validation questions and results](VALIDATION.md) for the answer key, Inspector commands and optional on-device evaluation.

## Connect your own Garmin account

1. Generate a [Personal API key](https://connect.garmin.com/app/settings/personalApiToken) while signed in to Garmin Connect. Save it in a password manager. Keep it out of prompts, command arguments and Git.
2. On macOS or Linux, run the commands below in your terminal. Paste the key only at the hidden prompt. If you already use Garmin's CLI key file, skip setup.

```bash
npm run setup
npm run verify:live
```

Setup creates the Garmin CLI-compatible plaintext file `~/.config/garmin/connect-personal-api-key` with mode `0600`. It leaves an existing file untouched. The live check reads up to one activity and prints only a status message. Other platforms can set `GARMIN_PERSONAL_API_KEY` via a secret manager in the MCP child process. That variable takes precedence over the file.

### OpenCode

Register the live server in a trusted project. From this directory, use

```bash
opencode mcp add pace -- "$(command -v node)" "$PWD/src/stdio.ts"
opencode mcp list
```

The registration is project-scoped. If you want it in a separate training project, run the first command from there with the absolute path to this repository's `src/stdio.ts`. Keep personal tools out of shared work configurations. See [OpenCode MCP](https://opencode.ai/docs/mcp-servers/).

### ChatGPT Desktop and Codex

In the ChatGPT desktop app open **Settings → MCP servers → Add server**. Choose **STDIO**. Use the absolute path printed by `command -v node` for the command and the path printed by `echo "$PWD/src/stdio.ts"` as a single argument. Save and restart. Alternatively, if you use the Codex CLI on the same host, run

```bash
codex mcp add pace -- "$(command -v node)" "$PWD/src/stdio.ts"
codex mcp list
```

Local clients start the process themselves. Running `npm start` manually waits for MCP input. Use `npm run demo` for human-readable output. ChatGPT web cannot load local stdio settings. Connecting a custom remote MCP server on web depends on plan and workspace permissions. See [OpenAI MCP configuration](https://learn.chatgpt.com/docs/extend/mcp) and [ChatGPT web availability](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt).

## What to ask

- “List my last five runs and compare pace and average heart rate.”
- “Compare my last four complete weeks of running, Monday through Sunday. Flag partial weeks.”
- “Show sleep and overnight HRV for the last 14 days and tell me how many readings are missing.”

| Tool | Inputs | Result |
| --- | --- | --- |
| `get_activities` | Optional `start`, `end`, `sport`, `offset` and `limit` (1–40) | Selected activity metrics and a possible next offset |
| `get_activity_details` | `id` as a string from the list | Activity summary, moving time, ascent, cadence and training effect where available |
| `get_training_summary` | `start`, `end`, optional `sport` (defaults to `running`) | Up to 84 days of volume in consecutive seven-day blocks |
| `get_recovery` | `start`, `end` | Up to 28 days of HRV, sleep, resting HR, Body Battery, stress and steps |
| `get_trends` | `start`, `end` | Up to 28 days of weekly means and sample counts |
| `get_activity_splits` (FIT) | `id` from the activity list | Kilometre splits with timer pace, average/peak HR, ascent, descent and cadence |
| `get_activity_timeline` (FIT) | `id`, optional `interval_seconds` (10–60, default 30), `start_s`, `end_s` | Elapsed-time windows with pace, HR, cadence, elevation and paused seconds |

Dates use the local Garmin calendar in `YYYY-MM-DD` format. Both endpoints count. Weeks start at the requested start date and the last block can be shorter. Use a Garmin parent type such as `running` or `cycling`. Running pace uses total activity duration divided by distance. Missing readings return `null` and are excluded from means. A window with no recorded sessions shows zero volume. A full list page can yield an empty next page. For very busy training windows, use shorter ranges if the server hits its 400-result safety limit.

### Optional running dynamics

`node src/stdio.ts --demo` and `--season` expose all seven tools with fictional data. Try “Show the kilometre splits for run 103” or “Show heart rate and pace every 20 seconds for the first two minutes of run 103” in demo mode. For real local use, append `--fit` to the stdio arguments only if you consent to activity file processing. See [Worker restrictions](CLOUDFLARE.md#optional-fit-processing).

Each call downloads the original ZIP once in normal operation, even for a short time range. Separate calls download separately. The archive can contain GPS and device data. Pace processes it in memory, skips those fields and returns only derived measurements. No route maps, raw tracking points or workout writes are available. Limit: one running session in one FIT file, 4 MiB compressed, 8 MiB expanded, 30,000 records, 24 hours and 360 result rows. Unsupported files fail explicitly.

Splits use cumulative distance, independent of watch laps. The final short split has `partial: true` inside its row. Timeline bounds are elapsed seconds from the start, end exclusive, through the last recorded sample. For long runs select a coarser interval or pass `start_s` and `end_s`. At 10 seconds, 360 windows cover one hour.

Distance and altitude are interpolated over timer-on seconds. Pace is seconds per kilometre, excluding pauses. HR and cadence use each interval's ending reading weighted by active time; peak HR uses actual samples within the split. FIT running cadence is converted from cycles to steps per minute. Ascent and descent sum recorded altitude changes without smoothing. `covered_s` excludes recording gaps over 30 active seconds. Missing sensors produce warnings and nulls where unavailable. Missing timer events trigger an elapsed-time fallback warning. Distance resets, missing distance or a long gap across a kilometre boundary prevent reliable splits. These estimates may differ from Garmin Connect.

Run `npm run bench:fit` to exercise the compiled Worker against synthetic archives. See [measurements and routing results](FIT-EVAL.md).

Every result includes `source` and `data` as structured content and JSON text. For comparisons, `calendar_days` counts requested days in each block. `days_with_sessions` counts distinct local dates with recorded sessions. For recovery trends, each metric's `days` counts actual readings, including zeroes. A zero-session day does not establish rest or device wear. Missing distance or duration makes the corresponding total and running pace unavailable. Pace uses unrounded totals.

Choose `get_training_summary` for weekly totals and `get_trends` for weekly recovery comparisons. Use the list for individual sessions, copy the string ID unchanged for details, and use `get_recovery` to inspect individual days. No tool accepts an owner argument.

## Optional remote deployment

Hono 5.0.7 handles HTTP routing on workerd. Middleware verifies the Access assertion and owner, binds the provider to the request and sets `Cache-Control: private, no-store` on all responses. Only `POST /mcp` passes the raw Fetch request to the MCP SDK. Local stdio and analytics run independently of Hono.

See [Cloudflare setup](CLOUDFLARE.md) for managed OAuth and an owner-only Worker. You can use every tool locally without creating a Cloudflare account. The Worker uses the same TypeScript code for tool definitions, requests and summaries.

## Development

```bash
npm ci
npm run check
npm run demo
node pace-bench.mjs
```

`npm run lint` runs ESLint with zero warnings allowed. `npm test` runs Node tests, including real stdio and HTTP MCP clients with synthetic Garmin responses. `npm run check` runs lint, type checking and tests, builds the Worker in dry-run mode and exercises the bundle locally in workerd with mocked external services. No live keys are needed. `npm run format` formats TypeScript. See [Garmin's endpoint reference](https://developer.garmin.com/gc-developer-program/personal/swagger-docs/) and the [official Python client](https://github.com/garmin/connect-personal-api-python) for API details.

### Provider contract

`src/provider.ts` defines normalized fields, units and safe errors. `GarminPersonalProvider` owns Garmin endpoints, field selection, offsets and the three-source recovery join. `src/analytics.ts` follows continuations and verifies recovery calendars. `src/metrics.ts` groups local dates, deduplicates opaque IDs and calculates totals and means without I/O. Both transports bind one provider per owner. The Worker creates it after verifying the Access assertion; demo stdio uses an isolated fixture fetcher.

The adapter assumes a short page ends Garmin search, a 204 means no data and offsets remain stable during a query. Ten full pages trigger an error because another page could exist. Upstream corrections during pagination, silent upstream omissions and historical device coverage cannot be detected reliably. A cold cache performs token exchange; a warm cache reuses completed credentials. The server retries a 401 once and surfaces 429s without automatic retry.

### Handling upstream failures

Successful MCP results keep `source` and `data` and add `partial` and `warnings`. A failed daily, sleep or HRV source produces a named warning when another source succeeds. Both recovery tools keep available readings. Missing values remain `null`, and trends count only measured days. `partial: false` means no source failure was detected; device coverage may still be incomplete. Check `next_offset` separately for activity lists.

Access failures, total outages and failed training pages return MCP `isError` with JSON text containing `error.code`, `error.message`, `error.retry_after_seconds` and guidance. Clients should report the limitation and ask before retrying or switching services.

Each tool call has a 24-second upstream deadline and a 12-second per-request timeout. Concurrent sources and pages share one extra GET for HTTP 502/503/504 after 200–400 ms of jitter, skipped when `Retry-After` is present. The token exchange POST has no transient retry. A 429 blocks new requests on that warm token cache for the indicated delay (default 60 seconds); other isolates can have independent caches. In-flight reads may still complete. The manual live check disables all retries.

### Local verification · 1 January 2027

macOS arm64, Node 24.24.0, Wrangler 4.177.0, Miniflare 5.20261217.1. Before and after: clean npm install, type checking, real stdio demo, HTTP client, dry-run bundle and local workerd smoke test. Tests increased from 12 to 22. Gzip size grew from 236.64 to 237.90 KiB. Input schema comparison excluded descriptions; all five matched. Provider tests also passed with `TZ=America/Los_Angeles` and `TZ=Pacific/Kiritimati`.

| Synthetic workload | Warm data reads | Before p50 / p95 (ms) | After p50 / p95 (ms) |
| --- | ---: | ---: | ---: |
| 10 recent activities | 1 | 1.49 / 2.18 | 1.56 / 2.88 |
| 84 days, 84 runs | 3 sequential | 2.49 / 4.01 | 2.86 / 4.23 |
| 28 recovery days | 3 parallel | 1.91 / 3.37 | 2.11 / 3.31 |

`pace-bench.mjs` uses the compiled `dist/worker.js` from `npm run check`. The original companion script was unavailable, so both columns use the replacement harness in this directory. Each column reports the median of three fresh processes with rotated case order, 20 warm-ups and 100 sequential timed dispatches per case. Timing ends after body consumption. Each run verifies synthetic signed requests, output, exchange count and read counts with all outbound calls intercepted. Small timing changes can include local noise. These figures measure local wall time only. Live Garmin responses, ChatGPT discovery, production CPU, cold-start latency, concurrency, billing and deployed authorization remain unverified.

### Hono verification

After adding Hono, `npm ci`, `npm run check` (24 tests and compiled Worker), `npm run demo` and `node pace-bench.mjs` passed. The gzipped Worker grew from 237.90 to 249.24 KiB. The same local workloads measured p50/p95 of 1.80/3.08 ms for activities, 2.62/4.19 ms for training and 2.07/3.39 ms for recovery. Warm read counts stayed at 1, 3 and 3 respectively. Tests cover exact paths, authentication before method rejection, private error responses and successful signed calls.

### Privacy and sharing

- Share the repository or a clean source archive. Each user supplies their own key and controls their own deployment. Never distribute a configured instance, local key file or activity export.
- Garmin credentials go only to Garmin. The process caches bearer tokens in memory. A deployed Worker also holds your key as a Cloudflare secret. Calls use a fixed set of endpoints on `personal.connectapi.garmin.com`.
- The MCP client and any connected model provider can receive selected health metrics, dates and activity IDs. GPS coordinates, free-text titles, descriptions, profile data and raw upstream errors are omitted. Local execution alone does not keep model prompts local.
- Revoke a lost or expired key in Garmin Connect. Update the key file or environment secret, then restart the local process or update the Worker secret. Restrict any device backups that include secrets.
- For contributions, run `npm run check` and use fictional fixtures in tests and issue reports. Keep logs and real user payloads private.

## License

The code uses the [MIT license](LICENSE). Garmin's [Personal API terms and usage limits](https://developer.garmin.com/gc-developer-program/personal/personal-faq/) apply separately. Use it for personal, non-commercial analysis. For a service managing multiple users, review the [Garmin Connect Developer Program](https://developer.garmin.com/gc-developer-program/).
