# Pace — Running Analytics

Decision: 1 January 2027. Each phase is a separately authorized step.

| Phase | Status |
| --- | --- |
| [1 — Stateless personal MVP](phase-1.md) | Complete locally; Pace CI on PRs to `main` and pushes to `main`; Website and native checks scoped by path |
| [1.5 — Local validation](phase-1.5.md) | Local acceptance passed: GPT-6.2 Sol 30/30; 32 automated tests passed |
| [2 — Private ChatGPT pilot](phase-2.md) | Run Analyzer connected; local Garmin read passed, live ChatGPT read pending |
| [2.1 — Resilience](phase-2.1.md) | Service cooldowns, bounded retries and partial results verified |
| [2.2 — Activity splits and timeline](phase-2.2.md) | Minute windows by default, optional field selection |
| [2.3 — Coverage and weeks](phase-2.3.md) | 58 synthetic tests and Worker passed |
| [2.4 — Running profile and comparisons](phase-2.4.md) | Eligibility limited to comparison periods |
| [2.5 — Load and baselines](phase-2.5.md) | Weekly percentages use unrounded measurements |
| [2.6 — Running dynamics](phase-2.6.md) | 61 tests passed; FIT remains opt-in |
| [2.7 — Garmin capabilities](phase-2.7.md) | Unknown workout roles retain step positions; manual laps distinguished |
| [2.8 — Planning evaluation](phase-2.8.md) | Eight scripted scenarios passed; 71 total tests |
| [2.9 — Request errors and zone coverage](phase-2.9.md) | Matching text and structured tool errors verified |
| [2.10 — FIT readiness](phase-2.10.md) | 60-second reuse enabled on the private Worker |
| [2.11 — Power and pauses](phase-2.11.md) | Pause-distance regression covered; 97 tests passed |
| [2.12 — Efficiency and intervals](phase-2.12.md) | Native session and lap totals; signed efficiency change |
| [2.13 — Thresholds and recovery](phase-2.13.md) | Invalid dates isolated across recovery, trends and load |
| [2.14 — Feedback validation](phase-2.14.md) | Private FIT enabled; all four analyses passed local live validation |
| [Distribution 2.3–2.6](phase-distribution.md) | [0.2.3 published](https://www.npmjs.com/package/run-analyzer-mcp/v/0.2.3) from `caac046`. [Release guide](../../RELEASING.md) |
| [Public onboarding and distribution](phase-public.md) | [GitHub Releases](https://github.com/pinevich/run-analyzer-mcp/releases) holds version history. Onboarding passed, feedback forms open. [Website](../../site/README.md) includes guided setup and a privacy FAQ in three languages. First-load illustration shifts covered by a browser test. Armenian native review pending. npm trust and MCP listing verified. |
| [3 — Shared plugin and D1](phase-3.md) | Pending program approval and authorization |

Preserve MIT and independent personal installations. Use Hono for HTTP policies and routing on workerd, native MCP SDK Fetch handling, and Node 24/npm for development and stdio. Keep calculations deterministic with Memory disabled. Pace has no model calls, conversation storage, separate chat UI or PWA.

The plan is split by phase so verification and decisions stay with the work they affect. Follow [AGENTS.md](../../AGENTS.md) when changing it.

## Experiment results

- [Cache isolation and request counts](2027-01-01-cache-isolation.md): two synthetic owners, five HTTP statuses and six matching Worker events.

- [FIT cache diagnostics](2027-01-01-live-diagnostics.md): concurrent misses, independent Worker instances and optional live counters.

- [Timeline response sizes](2027-01-01-timeline-fields.md): 76% fewer response bytes for minute pace and HR windows.
- [Optional Worker FIT reuse](2027-01-01-worker-fit-cache.md): three downloads for twelve synthetic calls.
- [2027-01-01 — Native FIT metrics](2027-01-01-native-fit.md): independent lap and split tests, signed efficiency and response sizes.

- [2027-01-01 — FIT timeout responses](2027-01-01-fit-timeouts.md): checked raw HTTP replies and MCP client results for splits and dynamics.

- [2027-01-01 — FIT elevation comparison](2027-01-01-elevation.md): recorded ascent and filtered estimates.

- [2027-01-01 — Session clock and drift checks](2027-01-01-session-clock.md): lap timing and sensitivity to elevation noise.

- [2027-01-01 — Lap classification and timing](2027-01-01-lap-timing.md): device evidence, fallback checks and limits.

- [2027-01-01 — Long runs and Garmin outages](2027-01-01-long-run.md): live FIT check, timeline paging and retry limits.

- [2027-01-01 — FIT private pilot and split correction](2027-01-01-fit-pilot.md): live diagnostic and synthetic regression checks.

- [2027-01-01 — Run Analyzer feedback](2027-01-01-feedback-results.md): 93 tests, independent synthetic routing 30/30 and 18 FIT benchmark scenarios.

- [2027-01-01 — Garmin SDK integration and Pace benchmarks](2027-01-01-garmin-sdk-integration.md): rejected the adapter after a compressed timestamp failure. Timed all seven tools on `main` without the SDK.
- [2027-01-01 — Code cleanup and reader replacements](2027-01-01-reader-experiments.md): three changes merged, two prototypes rejected, Garmin SDK evaluation blocked.
