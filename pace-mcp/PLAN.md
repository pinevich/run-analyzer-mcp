# Pace — Running Analytics

Decision: 1 January 2027. Each phase is a separately authorized step. Update this file when scope, assumptions or verification change. Preserve MIT, one private installation per runner, native Fetch on workerd, Node 24/npm for development and stdio. No model calls, conversation storage or UI.

## Step 1 — Stateless personal MVP (complete locally, synthetic only)

- [x] Baseline: Node 24.24.0, `npm ci`, `npm run check` (12 tests and compiled Worker), `npm run demo`, 236.64 KiB gzip.
  Sample: Nov 2–8 2026, two runs, 15 km, 5,220 s, 348 s/km. Nov 7–8: sleep 450/470 min, HRV 65/67 ms, resting HR 50/51 bpm, steps 6200/14200.
- [x] Benchmark original bundle using `node pace-bench.mjs` (see README for comparison).
- [x] Extract normalized owner-bound provider and pure calculations. Retain local dates, nulls, units, bounded pagination, single 401 retry and safe errors.
- [x] Wire both transports, preserve five tool inputs, make coverage and limits explicit.
- [x] Use Hono for exact routing, owner middleware, request-scoped provider, uncached responses and safe errors. Verify POST `/mcp` hands the raw Fetch request to the SDK, including in workerd.
- [x] Test contracts, safety, stdio and compiled Worker. Repeat install, checks, demo and benchmark. [Results and limitations](README.md#local-verification--1-january-2027): 24 tests passed, 249.24 KiB gzip, unchanged read counts.
- [x] Include [GitHub Actions CI](../.github/workflows/ci.yml) in the first `v0` push. Run a clean Node 24 install, checks, local workerd verification and synthetic demo on pushes to `v0` and `main` and on pull requests. Use read-only repository access without live credentials or deployment.

## Step 2 — Private ChatGPT pilot (pending authorization)

- [ ] Extend Hono middleware for the configured host and origin allowlist, request limits and privacy-safe timing. Keep managed OAuth and callback restrictions in Cloudflare Access. Verify rejected requests never reach Garmin.
- [ ] Review consent, third-party handling, Garmin terms and permitted metrics. Deploy privately only after approval. Restrict host, origin, callbacks and request rates. Verify Access signature, issuer, audience, expiry, owner and uncached responses.
- [ ] Verify discovery, reconnect, denied access before Garmin, account compatibility and mobile separately. Keep local fallback.
- [ ] Compare last week's distance, four weeks of pace and recovery sample sufficiency with Garmin Connect.
- [ ] Measure deployed CPU percentiles, startup, latency, errors and subrequests for ordinary, maximum, cold and expired-token cases. Log counts and timing only.

## Step 3 — Shared plugin and D1 (pending program approval and authorization)

- [ ] Use separate Hono route groups for MCP reads, OAuth/account callbacks and Garmin event ingestion. Apply route-specific verification before parsing deliveries or selecting a user. Bind the owner-scoped D1 provider to the MCP request context. Test that credentials cannot be reused across routes.
- [ ] Confirm Developer Program eligibility, push limits and history restrictions. Separate verified event ingestion, deduplication, corrections and per-owner coverage from reads.
- [ ] Add owner-scoped D1 provider and protected account links. Reuse contract tests; cover colliding IDs, partial history, revoked access and deletion. Separate ChatGPT OAuth with PKCE from Garmin linking.
- [ ] Review privacy, consent, retention, deletion, AI and attribution terms, OpenAI sensitive-data rules, review fixtures, client tests and publication materials.

## Adjustments and research

- Adopt Hono from Step 1 at the owner's request so HTTP policies and future routes share a middleware framework across all phases. Keep workerd, native SDK Fetch handling, stdio, provider contracts and pure calculations independent of Hono-specific application logic.
- Companion benchmark absent. Use the same local synthetic harness before and after; keep published Linux figures separate.
- Keep the shared safe error type with the provider contract. Reject partial HTTP responses, malformed empty bodies, non-advancing pagination and incomplete normalized recovery calendars. Preserve HTTP 204 as empty.
- [OpenAI tool design](https://developers.openai.com/apps-sdk/build/mcp-server) and [MCP tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools): add titles, selection guidance, exact output schemas, structured plus text results and actionable errors. Set `openWorldHint: false` for the bounded owner account. Authorization remains mandatory.
- Keep decimal strings at the existing public boundary; internally IDs are opaque. Separate orchestration from pure math. Distinguish queried days, observed samples and unknown device coverage.
- [Garmin Personal API](https://developer.garmin.com/gc-developer-program/personal/swagger-docs/), [official client](https://github.com/garmin/connect-personal-api-python) and [FAQ](https://developer.garmin.com/gc-developer-program/personal/personal-faq/): retain activity search/detail, daily summaries, sleep and HRV. Future candidates include VO₂ max, configured HR zones, workouts and activity subtypes. Zone settings and average HR cannot establish time in zone. FIT, locations, profiles and additional health categories stay out. Verify device availability and permitted use separately. Personal access is individual and non-commercial.
