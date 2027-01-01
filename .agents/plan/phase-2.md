# Phase 2 — Private ChatGPT pilot

- [x] [Cache isolation](2027-01-01-cache-isolation.md): two owner configurations use the same activity ID with distinct measurements. Exercise concurrent cold and warm calls and reject both cross-owner assertions.

- [x] Deployed `78fec6e` with FIT, 60-second reuse and live diagnostics enabled. Verified version `54acfc9d-6ef1-4c92-be73-77736886a685` at 100%, all three flags, existing bindings and anonymous HTTP 401. Keep these flags on private redeployments. No live Garmin call or authenticated production log capture.

- [x] Add opt-in `ENABLE_DIAGNOSTICS` for Cloudflare live logs. Keep persisted logging disabled. Log fixed numeric counters on tool completion after owner and quota checks. Keep diagnostics outside MCP responses.

- [x] The owner enabled 60-second FIT reuse to reduce repeat downloads. Redeployed `47964e3` with `ENABLE_FIT=true` and `ENABLE_FIT_CACHE=true`. Verified version `5d075054-d2ec-4dfe-9c3f-166abb476df9` at 100%, existing bindings and anonymous HTTP 401 Bearer protection. Preserve both flags on future private deployments. No live Garmin reads.

- [x] Optional `ENABLE_FIT_CACHE=true` permits reuse of one decoded run for 60 seconds after Access and quota checks. Clear on expiry at next authorized POST, key or owner changes, and observed access denial. Keep HTTP no-store. Default off because health data can remain in a warm instance.

Authorized for the private pilot after [local validation](phase-1.5.md). [Plan index](README.md) · [Setup](../../CLOUDFLARE.md)

The observed HTTP 504 prompted [Phase 2.1](phase-2.1.md). The January 1 rollout includes the retry and partial-result changes. Their behavior is verified locally only. Include retries in deployed subrequest measurements when authorized.

- [x] Deploy the locked Worker with no secrets using Wrangler. First deployment registered a `workers.dev` subdomain. Cloudflare reported startup of 48 ms and 249.55 KiB gzip. The owner chose dashboard setup for Access.
- [x] Add host and origin checks, approximate per-location limit of 30 authenticated POSTs/minute and elapsed `Server-Timing` without payload logging. Keep the local benchmark binding at 500/minute to exercise all 360 synthetic requests. All 33 tests and the local compiled Worker check passed.
- [x] Verified TLS, OAuth discovery, matching issuer, PKCE S256 and registration metadata. Configured the production hostname, discovered team, supplied audience and owner email. Missing and invalid credentials received HTTP 401 and an OAuth challenge.
- [x] Deploy discovery before enabling Garmin so sign-in can be tested without health data. With four Access settings and no Garmin key, the authenticated owner can list tools but all reads fail safely. Verified with synthetic signed requests; all 34 tests and the compiled Worker check passed.
- [ ] Owner removed the temporary wildcard. Confirm exact owner policy and exact ChatGPT callback before testing new registrations. Public discovery cannot verify either setting.
- [x] Owner reports ChatGPT connected after the initial settings rejection. Cause unconfirmed. Anonymous POST still returns 401; only the four Access settings are configured. Remove any temporary callback wildcard and test an authenticated tool call with Garmin disabled.
- [x] Owner reports all five tools and disabled-data response in Run Analyzer, confirmed key rotation and authorized secret upload and one live check. Local check returned HTTP 504; no retry. Verified all five Worker settings by name after upload and anonymous POST returned 401. Live results via ChatGPT remain unverified.
- [x] On the owner's separately authorized local retry, token exchange and one activity read both returned HTTP 200. Parsing succeeded; no health data printed.
- [ ] Finish reviewing third-party handling, Garmin terms and permitted metrics before live ChatGPT validation. Obtain separate consent for additional reads.
- [ ] Verify deployed Access signature, issuer, audience, expiry, exact owner and uncached responses. Confirm rejected requests never reach Garmin.
- [ ] Verify ChatGPT authorization, tool discovery, fresh sign-in, reconnect and account compatibility. Verify mobile separately. Keep the local fallback if custom MCP connections are unavailable.
- [ ] Compare last week's distance, four weeks of running pace and recovery sample sufficiency with Garmin Connect, with the owner's consent.
- [ ] Measure deployed CPU percentiles, startup, latency, errors and subrequests for ordinary, maximum, cold and expired-token cases. Check the free-tier budget. Log counts and timing only.
