# Phase 2 — Private ChatGPT pilot

Pending authorization after [local validation](phase-1.5.md). [Plan index](README.md)

- [ ] Review consent, third-party handling, Garmin terms and permitted metrics. Deploy privately only after approval.
- [ ] Extend Hono middleware for the configured host and origin allowlist, request limits and privacy-safe timing. Keep managed OAuth and callback restrictions in Cloudflare Access. Verify Access signature, issuer, audience, expiry, exact owner and uncached responses. Confirm rejected requests never reach Garmin.
- [ ] Verify ChatGPT authorization, tool discovery, fresh sign-in, reconnect and account compatibility. Verify mobile separately. Keep the local fallback if custom MCP connections are unavailable.
- [ ] Compare last week's distance, four weeks of running pace and recovery sample sufficiency with Garmin Connect, with the owner's consent.
- [ ] Measure deployed CPU percentiles, startup, latency, errors and subrequests for ordinary, maximum, cold and expired-token cases. Check the free-tier budget. Log counts and timing only.
