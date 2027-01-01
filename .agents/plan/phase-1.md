# Phase 1 — Stateless personal MVP

Complete locally with synthetic data. [Plan index](README.md) · [Next: local validation](phase-1.5.md)

- [x] Baseline: Node 24.24.0, `npm ci`, `npm run check` (12 tests and compiled Worker), `npm run demo`, 236.64 KiB gzip.
  Sample: Nov 2–8 2026, two runs, 15 km, 5,220 s, 348 s/km. Nov 7–8: sleep 450/470 min, HRV 65/67 ms, resting HR 50/51 bpm, steps 6200/14200.
- [x] Benchmark original bundle using the harness now available via `npm run bench`.
- [x] Extract normalized owner-bound provider and pure calculations. Retain local dates, nulls, units, bounded pagination, single 401 retry and safe errors.
- [x] Wire both transports, preserve five tool inputs, make coverage and limits explicit.
- [x] Use Hono for exact routing, owner middleware, request-scoped provider, uncached responses and safe errors. Verify POST `/mcp` hands the raw Fetch request to the SDK, including in workerd.
- [x] Test contracts, safety, stdio and compiled Worker. Repeat install, checks, demo and benchmark. [Results and limitations](../../__test__/eval/VALIDATION.md#historical-worker-benchmarks): 24 tests passed, 249.24 KiB gzip, unchanged read counts.
- [x] Run [GitHub Actions CI](../../.github/workflows/ci.yml) on pushes to `main` and PRs targeting `main`. This supersedes PR #1’s push policy because branch pushes duplicated the PR check on #59. Keep read-only access without live credentials or deployment.
- [x] Add [ESLint rules](../../eslint.config.mjs) to `npm run check` and CI. Catch unsafe evaluation, accidental logging and Node imports in Worker code. Use Babel for TypeScript syntax because typescript-eslint 8.79 requires TypeScript below 6.1. Keep TypeScript 7 for type and unused declaration checks.

## Adjustments and research

- Move [native credentials](../../.github/workflows/credentials.yml) to a separate workflow for PRs targeting `main`. Pushes keep the full Node and Worker checks without a skipped matrix. Only Linux needs development dependencies for the onboarding client.
- [x] Filter native checks by CLI, key storage, runtime, package and test inputs so website and documentation PRs avoid macOS queues. Keep three parallel runners for real OS stores. The workflow pin change also exercises npm 0.2.2 on Linux.
- [x] Advance the Linux onboarding pin to npm 0.2.3 after the homepage release.

See the [cleanup results](2027-01-01-reader-experiments.md#changes-merged-into-main).

- [x] Simplify shared code: use Fetch JSON parsing, one Garmin activity ID schema, Zod local timestamp validation, shared pace and rounding functions, and common synthetic Worker requests. Reject impossible clock readings while preserving the local date. Node 24 checks passed with 55 tests.

- [x] PR #1 review: map `strength_training` to Garmin's `fitness_equipment` parent and `activitySubType` filter. Use the activity IDs already needed for deduplication to stop repeated pages early. Explain Garmin's possible daily-minimum fallback in both resting HR tool descriptions and schemas.

- PR #1: per owner clarification, leave pushes unfiltered and restrict pull requests to the `main` base branch. Restore the original MIT attribution and consolidate the test guide and Prettier settings. Keep the standard Linux runner, prefer cached npm packages and run independent checks concurrently after one install to reduce latency without buying a larger runner. Collect all exit codes before the demo.

- Adopt Hono from Step 1 at the owner's request so HTTP policies and future routes share a middleware framework across all phases. Keep workerd, native SDK Fetch handling, stdio, provider contracts and pure calculations independent of Hono-specific application logic.
- Companion benchmark absent. Use the same local synthetic harness before and after; keep published Linux figures separate.
- Keep the shared safe error type with the provider contract. Reject partial HTTP responses, malformed empty bodies, non-advancing pagination and incomplete normalized recovery calendars. Preserve HTTP 204 as empty.
- [OpenAI tool design](https://developers.openai.com/apps-sdk/build/mcp-server) and [MCP tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools): add titles, selection guidance, exact output schemas, structured plus text results and actionable errors. Set `openWorldHint: false` for the bounded owner account. Authorization remains mandatory.
- Keep decimal strings at the existing public boundary; internally IDs are opaque. Separate orchestration from pure math. Distinguish queried days, observed samples and unknown device coverage.
- [Garmin Personal API](https://developer.garmin.com/gc-developer-program/personal/swagger-docs/), [official client](https://github.com/garmin/connect-personal-api-python) and [FAQ](https://developer.garmin.com/gc-developer-program/personal/personal-faq/): retain activity search/detail, daily summaries, sleep and HRV. Future candidates include VO₂ max, configured HR zones, workouts and activity subtypes. Zone settings and average HR cannot establish time in zone. FIT, locations, profiles and additional health categories stay out. Verify device availability and permitted use separately. Personal access is individual and non-commercial.
