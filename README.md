# Run Analyzer — Garmin running analytics

[Website](https://tunknownlegend.github.io/run-analyzer-mcp/) · [По-русски](https://tunknownlegend.github.io/run-analyzer-mcp/ru/) · [Հայերեն](https://tunknownlegend.github.io/run-analyzer-mcp/hy/) · [Site development](https://github.com/tUnknownLegend/run-analyzer-mcp/blob/main/site/README.md)

[![npm](https://img.shields.io/npm/v/run-analyzer-mcp)](https://www.npmjs.com/package/run-analyzer-mcp)
[![CI](https://github.com/tUnknownLegend/run-analyzer-mcp/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/tUnknownLegend/run-analyzer-mcp/actions/workflows/ci.yml)
[![Node 24+](https://img.shields.io/badge/Node.js-24%2B-43853d)](https://nodejs.org/)
[![MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![MCP Registry](https://img.shields.io/badge/MCP-Registry-232323)](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.tUnknownLegend%2Frun-analyzer-mcp/versions/latest)

Run Analyzer is an independent, read-only MCP server and TypeScript SDK for one Garmin Connect account. Use your own key for personal, non-commercial analysis of activities, training, sleep and recovery.

- **[Local setup](#local-setup)** — OpenCode, Codex or a desktop client that supports stdio.
- **[ChatGPT web](#chatgpt-web)** — connect to your own Cloudflare Worker. Your computer can be off.
- **[Examples](#what-to-ask)** · **[TypeScript SDK](#typescript-sdk)** · **[Contribute](https://github.com/tUnknownLegend/run-analyzer-mcp/blob/main/CONTRIBUTING.md)**

Your chat app and model provider can see the health data you request. Keep your Garmin key out of chat, client configuration and Git.

## Local setup

Use Node.js 24 or newer. Install [Run Analyzer from npm](https://www.npmjs.com/package/run-analyzer-mcp):

```sh
npm install -g run-analyzer-mcp
run-analyzer-mcp --help
```

Create a [Garmin key](https://connect.garmin.com/app/settings/personalApiToken). Paste it at the hidden setup prompt. Verification asks before reading one activity.

```sh
run-analyzer-mcp setup
run-analyzer-mcp verify
```

Setup uses macOS Keychain, Windows Credential Manager or Linux Secret Service. Use `run-analyzer-mcp setup --replace` to rotate the stored key and `run-analyzer-mcp logout` to remove it. Headless users can inject `GARMIN_PERSONAL_API_KEY` with a secret manager. This variable overrides the stored key.

### Automatic client setup

Install the client CLI first. Choose one command:

```sh
run-analyzer-mcp connect codex
run-analyzer-mcp connect opencode
```

Review the paths and confirm. This adds or replaces `pace` for your user. Add `--dry-run` to preview without changes, or `--fit` for activity files. Run `codex mcp list` or `opencode mcp list` to verify. Register again if Node or Run Analyzer moves. Use a persistent install, since `npx` cache paths can expire.

For other clients, choose stdio and set the command to `run-analyzer-mcp`. Leave arguments empty unless you want `--fit`. Restart the client and ask **“Use pace to list my last three runs, with distance and average heart rate.”**

For a test without a Garmin key, run `npm ci` and `npm run demo` in a source checkout. The fictional runner has two runs totaling 15 km.

<details>
<summary>Manual setup from source</summary>

### From source

Install [Node.js 24](https://nodejs.org/) and npm. From the repository folder, run:

```sh
npm ci
npm run demo
```

The offline demo uses fictional data. You should see two runs totaling 15 km.

### 1. Connect Garmin

Create a [Garmin Personal API key](https://connect.garmin.com/app/settings/personalApiToken). Run:

```sh
npm run setup
```

Setup uses macOS Keychain, Windows Credential Manager or Linux Secret Service. Use `setup --replace` to rotate a key or `logout` to remove it. Setup never writes a plaintext key file.

Run Analyzer checks `GARMIN_PERSONAL_API_KEY` first, then the OS store, then an existing `~/.config/garmin/connect-personal-api-key` (mode `0600`). On headless machines use a secret manager to inject the environment variable. Logout leaves these other sources intact.

To check access, run `npm run verify:live`. It requests one activity and prints only the connection status.

### 2. Add Run Analyzer to your client

Choose one option. The client starts Run Analyzer automatically.

**OpenCode** — run in the repository folder. This registers Run Analyzer for the current project.

```sh
opencode mcp add pace -- "$(command -v node)" "$PWD/src/stdio.ts"
opencode mcp list
```

**Codex CLI** — run in the repository folder.

```sh
codex mcp add pace -- "$(command -v node)" "$PWD/src/stdio.ts"
codex mcp list
```

**Desktop clients** — open MCP settings, add a server and choose **stdio**. Use these values:

| Field | Value |
| --- | --- |
| Name | `pace` |
| Command | Absolute path to Node. Run `node -p "process.execPath"` to find it. |
| Argument | Absolute path to `src/stdio.ts`. Run `node -p "require('path').resolve('src/stdio.ts')"` in the repository folder. |

Save and restart the client. To try fictional data without a key, use `__test__/stdio.ts` instead and add `--demo` as a second argument. Ask about November 7–8, 2026.

### 3. Check the connection

Start a new chat, enable `pace` and ask: **“Use Run Analyzer to show my latest run, including distance, pace and average heart rate.”** Approve the tool call if prompted.

</details>

## TypeScript SDK

Install in your project with `npm install run-analyzer-mcp`. Use ESM in a trusted server process. Supply a key explicitly; the SDK never reads your keychain.

```ts
import { RunAnalyzer } from "run-analyzer-mcp";

const pace = new RunAnalyzer({ apiKey: process.env.GARMIN_PERSONAL_API_KEY! });
const page = await pace.activities.list({ sport: "running", limit: 10 });
const latest = page.data.items[0];
if (latest) {
  const details = await pace.activities.details({ id: latest.id });
  // Check details.partial and details.warnings before using details.data.
}
```

`activities` also offers `workout`, plus `splits`, `timeline`, `pauses` and `dynamics` with `enableFit: true`. Use `training.summary`, `profile`, `performance`, `load`, `threshold`, `vo2Max` and `recovery.daily` or `trends` with `{ start, end }` in `YYYY-MM-DD` format. `training.zones()` reads current settings. All methods return `{ source, data, partial, warnings }`. Catch `RunAnalyzerError` for `code` and optional `retryAfter` in seconds. Reuse one instance per account.

## ChatGPT web

With Run Analyzer and Wrangler 4 installed, choose an unused Worker name and numeric rate limit namespace. Preview locally:

```sh
run-analyzer-mcp deploy --name my-pace --namespace 123456 --dry-run
```

To publish your personal Worker, run `wrangler login`, repeat the command without `--dry-run` and confirm the account and name. The guide prints the next steps. It never uploads your Garmin key. Complete steps 3–5 of the Cloudflare guide.

1. Follow the [Cloudflare setup guide](CLOUDFLARE.md) to deploy your Worker and restrict access to your email. Pause at step 4 to register ChatGPT.
2. In [ChatGPT Plugins](https://chatgpt.com/plugins), select **+ → Add custom MCP server**. Name it `Run Analyzer`.
3. Enter `https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev/mcp` with your Worker hostname. Select **OAuth** with **dynamic client registration**. Leave static credentials blank.
4. Allow the exact ChatGPT callback URL in Cloudflare Access. Sign in as the owner and check that ChatGPT lists the tools enabled on the deployed version.
5. Finish step 4 of the guide to save your Garmin key as a Worker secret. In a new chat, select **Run Analyzer** and ask for your latest run.

If **Add custom MCP server** is missing, check your [plan and workspace permissions](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt).

## What to ask

| Example | Tool |
| --- | --- |
| List my last five runs with dates and IDs. | `get_activities` |
| What was the elevation gain and average cadence on my latest run? | `get_activity_details` |
| Compare weekly running distance for the last four complete weeks, Monday to Sunday. | `get_training_summary` |
| Show my sleep and resting heart rate for the last 14 days. | `get_recovery` |
| Compare average HRV over the last two weeks. How many nights had readings? | `get_trends` |

Dates follow your Garmin calendar and include both endpoints. Weekly blocks start on the first date you request. Training summaries cover up to 84 days per sport. Recovery and trends cover up to 28 days. Averages exclude missing readings.

Activity lists and details use `YYYY-MM-DDTHH:mm:ss` for `start_local`. This is Garmin’s local clock time without a time zone.

`get_activities` accepts up to 366 days per range and 1–40 sessions per page. For a month, try `{"start":"2026-12-01","end":"2026-12-31","sport":"running","limit":40}` and copy any `next_offset` into `offset` with the same filters. A client can reject arguments before the server sees them. Server validation describes the expected input without echoing private values.

`get_recovery` reports `coverage` for daily summaries, sleep and HRV: `available`, `partial`, `missing` or `failed`. Use `today_local` when the runner's local date is known. `possibly_ongoing` is null without it. A missing reading does not establish why it is unavailable. Compare completed days for trends.

Recovery, trends and training load keep valid days when a record lacks a usable date. Check `warnings` for skipped records. A duplicate date leaves that source blank for the day. Averages count only measured days.

`get_training_summary` and `get_trends` accept `alignment: "monday"` for Monday–Sunday weeks clipped to the requested dates. Default blocks begin on `start`. Use completed dates when comparing weeks.

`partial` flags incomplete requested data. An `adjustment` such as excluding paused distance is informational. Missing thresholds stay null on activities and count as missing when you request thresholds directly. Measurements display up to two decimal places. For performance comparisons, `sessions` includes the entire range; `eligible_sessions` excludes the middle day of an odd range and runs missing required metrics.

For a half marathon, 10K, maintenance or return plan, call `get_running_profile` with `start` and `end` (up to 84 inclusive dates). Full weeks start at the requested start. Gaps describe recorded history only. Confirm effort for benchmark candidates before setting targets. Ask for goals, schedule and limitations separately.

`get_performance_trends` compares two equal date spans, dropping an odd middle day. For each recent run in date order, select the closest earlier HR (within 3 bpm) or pace (within 10 s/km) without reuse per comparison, requiring distance within 20% and ascent per km within 5 m. Deltas are mean recent minus earlier, with at least two pairs. Efficiency is metres per heartbeat. Terrain, conditions, workout structure and sensor quality can still differ.

`get_training_load` calculates weekly changes from unrounded metres and seconds. It also reports the longest run’s share and the longest streak. A missing or zero prior total prevents percentage comparisons. With `include_recovery: true` and 14–84 dates, compare the last seven days with the prior 7–21 days inside the request. Differences require readings on at least half the dates in both periods. These are descriptive measures; avoid inferring readiness, injury risk or intensity from them.

### Garmin training evidence

| Question | Tool and limits |
|---|---|
| What are my HR zones? | `get_running_zones` reads configured running and default floors in bpm without generating defaults. |
| How long did I spend in Zone 2? | `get_activities` returns recorded seconds for zones 1–5. With an ID, use `get_activity_details` with `include_hr_zones: true` for up to three additional same-day list reads. `get_training_load` totals each zone only with complete records. |
| Why don't my zone times add up? | `hr_zone_total_s`, `hr_zone_unaccounted_s` and `hr_zone_coverage_pct` compare complete zones with duration. Missing or inconsistent distributions cannot establish a gap. Never attribute the difference to pauses, missing sensors or a particular zone without evidence. |
| What was my threshold pace? | `get_activity_details` reads one run. `get_running_threshold` searches up to 84 days of running summaries for the latest recorded HR and pace separately. Check each result's date and ID before treating it as current. |
| Why is my threshold missing? | `measured_status` tells you whether Garmin reported both readings, one, neither, or no runs. `get_running_zones` shows the HR used to set zones. That setting can differ from a measured threshold. |
| Was this a structured run? | `get_activity_workout` returns linked running step roles, excluding names and notes. Empty results cannot establish intent. |
| How has VO₂ max changed? | `get_vo2_max` requests the running filter and returns Garmin's daily generic estimates for up to 84 days. Missing estimates stay null. |

These reads were tested against synthetic responses based on the public Personal API specification. Availability on a particular device or account has not been verified.

### Optional running dynamics

For local use, add `--fit` after `src/stdio.ts` as a separate argument, then restart the client. For Cloudflare, review the [FIT processing limits](CLOUDFLARE.md#optional-fit-processing) first.

- **“Show each kilometre of my latest run.”** `get_activity_splits` ignores watch laps and includes the final partial kilometre. Distance increases entirely inside recorded timer pauses are removed before placing boundaries and reported as `excluded_paused_distance_m`. Totals may therefore be shorter than the watch summary. Timer time can include stationary periods; exact moving time per kilometre is unavailable.
- **“Show pace and heart rate every 20 seconds for the first two minutes.”** Pass `fields: ["pace", "hr"]`, `interval_seconds: 20` and `end_s: 120` with the activity ID to `get_activity_timeline`. The default is 60 seconds (10–60 allowed). Choose from `distance`, `pace`, `hr`, `power`, `cadence`, `elevation`, or omit `fields` for all. Timing and relevant coverage stay visible. Keep the same fields when paging.
- **“When did I pause?”** `get_activity_pauses` pairs timer stops and restarts relative to the start in elapsed seconds. An empty array means no recorded pauses, null means unreliable evidence. A stop without a restart before the final sample has unknown duration. Up to 360 pauses.
- **“How did my form and heart rate change?”** `get_running_dynamics` compares elapsed halves, including metres per heartbeat with sufficient coverage. It lists up to 360 device-labeled laps with available pace, power, HR and elapsed bounds. Check `labeled_laps_complete` before interpreting intervals.

**Laps:** `get_running_dynamics` returns Garmin laps. `get_activity_splits` builds consecutive kilometres from recorded distance. A run with 23 laps can have 13 kilometre splits. `label` describes the lap. `device_intensity` appears when the watch value differs. `auto_lap` and `manual` describe triggers. Neither proves workout intent.

`get_activity_workout` keeps unknown roles as `null`. Warnings count step positions from 1. A step omitted entirely by Garmin has no position to report.

**Lap times:** `start_s` and `end_s` count seconds from the start. `timing_source: "elapsed_sequence"` means the lap durations add up to `lap_clock_s` within one second. This uses Garmin’s session duration when available. The watch can stop recording sensor samples before the session ends. Unknown times stay `null`.

**Efficiency:** `efficiency_change_pct` compares metres per heartbeat in the second elapsed half with the first. A change of −10% means 10% fewer metres per beat. The calculation uses active time and unrounded readings. It returns `null` if either half lacks reliable timer, distance or heart rate data. Consider `paused_s`, `speed_cv_pct`, terrain and workout structure before attributing a change to cardiac drift.

**Elevation:** Splits and dynamics report `session_ascent_m` and `session_descent_m`. Dynamics also reports `ascent_m` and `descent_m` for each Garmin lap. Missing totals stay `null`. Kilometre splits have no elevation totals. Timeline windows average recorded altitude.

**Slow movement:** At speeds above zero and below 0.5 m/s, the timeline keeps the pace and adds `low_movement: true`. You can skip these points in pace charts. For overall pace, divide total timer seconds by total kilometres.

Each call downloads the full activity archive, which can contain GPS data. Run Analyzer processes it in memory and returns only derived metrics. Run Analyzer excludes pauses from split times when timer events are available. Gaps over 30 active seconds are excluded from sensor averages.

For long runs, omit `end_s` to get up to 360 windows per page. If you see `next_start_s`, use it as `start_s` and keep the same interval. Each page downloads the file again. Explicit ranges over 360 windows fail before download.

## Troubleshooting

- **Invalid arguments:** Check `structuredContent.error.message` or the matching JSON in `content`. A client may reject a request before it reaches the server.

- **HTTP 504:** Garmin’s gateway timed out. Run Analyzer returns `structuredContent.error.code: "unavailable"`. A local request timeout uses `"timeout"`. If the client shows a different label, check the tool error before changing the activity ID.

- **Garmin unavailable:** Wait at least `retry_after_seconds` before trying again. Each tool call can retry one failed read after a connection error, timeout before response headers or HTTP 502–504 without `Retry-After`. Failed sign-ins and rate limits never trigger automatic retries.
- **Missing Garmin key:** Check the key file or the environment inherited by the client. Restart the client after changing the key.
- **Key file accessible to others:** Run `chmod 600 ~/.config/garmin/connect-personal-api-key`.
- **No tools:** Check both absolute paths for local setup. For ChatGPT, verify the `/mcp` URL and [Cloudflare Access settings](CLOUDFLARE.md#troubleshooting).
- **Partial results:** Read `warnings` to see what’s missing. For example, training load can still show weekly totals when `recovery` is `null`.

## Feedback

[Installation problem](https://github.com/tUnknownLegend/run-analyzer-mcp/issues/new?template=installation.yml) · [Incorrect metric](https://github.com/tUnknownLegend/run-analyzer-mcp/issues/new?template=accuracy.yml) · [Feature request](https://github.com/tUnknownLegend/run-analyzer-mcp/issues/new?template=feature.yml)

Issues are public. Use fictional examples. Never attach personal data, logs, keys, or activity files. [Report vulnerabilities privately](https://github.com/tUnknownLegend/run-analyzer-mcp/security/advisories/new).

## Development

Always update the relevant docs in the same PR as the change. Use short sentences and plain language. Show an example when it helps.

Run `npm run check` for lint, type checks, tests and a local Worker check. All use synthetic data. See [tests and benchmarks](__test__/eval/VALIDATION.md).

## License

[MIT](LICENSE). [Garmin Personal API terms](https://developer.garmin.com/gc-developer-program/personal/personal-faq/) apply separately.
