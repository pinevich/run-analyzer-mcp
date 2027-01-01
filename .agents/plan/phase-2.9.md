# 2.9 — Activity feedback

## Request validation

- [x] Reject empty, repeated and unsupported timeline fields before provider access. Never include unknown values in errors.

- [x] [FIT HTTP regression](2027-01-01-fit-timeouts.md): malformed IDs return `invalid_argument` before reading. An upstream 504 returns `unavailable` in both content fields. The reported outer label could not be reproduced on the Worker.

- [x] Follow-up: keep discovery schemas and run validation once in the operation before provider access. The SDK's early validation produced text alone. Return matching redacted errors in `structuredContent` and `content`. HTTP tests cover both and confirm zero calls for invalid input. Protocol and client errors outside the tool handler remain separate.

- [x] Reproduce a 31-day query over authenticated synthetic HTTP. The inclusive range succeeds with `limit=40`. A page limit of 100, negative offset, malformed dates, reversed and excessive ranges, uppercase sports and unknown keys fail before any upstream request. Exact arguments for the original client error remain unknown.
- [x] Use a Standard Schema adapter so MCP's validation before the handler gives the same field guidance as the TypeScript SDK. Preserve discovery constraints and redact unknown keys and submitted values. The MCP framework formats early failures as text. Client-side rejection outside the server is still possible.

## Running heart-rate zones

- [x] Use Garmin’s five recorded [list fields](phase-2.7.md). Keep measured zeroes and partial readings. Report `hr_zone_total_s` only for a complete set. If recorded seconds exceed duration beyond floating-point error, discard that distribution so it cannot inflate training totals.
- [x] Compare the sum with `duration_s`, not moving or elapsed time. Report `hr_zone_unaccounted_s` and `hr_zone_coverage_pct` to two decimal places. Missing duration leaves both comparisons unknown; zero duration has no percentage. A gap does not identify a zone, a pause or sensor loss.
- [x] Keep detail reads single-request by default. For `include_hr_zones`, search runs on the Garmin local date, requiring an exact string ID and matching date. Stop on a match, stalled pagination or three pages of 40. Recompute comparisons against detail duration. Keep the [shared retry budget](phase-2.1.md); preserve details and warn on lookup failures including rate limits, while authorization failures remain fatal.
- [x] Node 24: 14 synthetic tests passed across `zones.test.ts` and `provider.test.ts`, including SDK list output, detail schema, pagination and retry behavior. TypeScript and scoped ESLint passed. No live Garmin reads.
