# Phase 3 — Shared plugin and D1

Pending Garmin Developer Program approval and separate authorization. [Plan index](README.md)

- [ ] Confirm eligibility, permitted use, push limits and history restrictions. Keep personal installations independent.
- [ ] Use separate Hono route groups for MCP reads, OAuth/account callbacks and Garmin event ingestion. Apply route-specific verification before parsing deliveries or selecting a user. Bind the owner-scoped D1 provider to the MCP request context. Test that credentials cannot be reused across routes.
- [ ] Separate verified event ingestion, deduplication, corrections and per-owner coverage from reads. Distinguish known rest days from dates before monitoring began.
- [ ] Add owner-scoped D1 queries, uniqueness and protected account links. Reuse contract tests; cover colliding IDs, repeat deliveries, partial history, revoked access and deletion. Separate ChatGPT OAuth with PKCE from Garmin linking.
- [ ] Review privacy, consent, retention, deletion, AI and attribution terms, OpenAI sensitive-data rules, review fixtures, client tests and publication materials.
