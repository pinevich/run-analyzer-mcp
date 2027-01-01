# 2.14 — Validate the Run Analyzer feedback

Use the reported symptom classes with independent synthetic dates, activities and sensors. The original December call arguments are unknown; do not claim that a particular input caused the failure. Keep real data and credentials out of the evaluation. The owner separately authorized the default deployment after the synthetic evaluation.

- [x] Check the TypeScript SDK, MCP stdio, authenticated HTTP with mocks, compiled Worker and tarball on Node 24. Verify that errors cannot disclose raw arguments. 93 tests passed.
- [x] Independently evaluate the [fixed prompts and answer key](../../__test__/eval/FEEDBACK.md) over synthetic stdio, with and without FIT. Require ≥29/30 acceptable routes, accurate values and no invented readings. [Results](2027-01-01-feedback-results.md): 30/30 accepted.
- [x] January 1, 2027: deployed `a3e87a8` from the default branch `main` to `pace-mcp` after a clean Node 24 install, 95 tests and compiled Worker checks. Cloudflare reported 74 ms startup, 268.20 KiB gzip and 100% traffic on `12f866fc-66a3-4194-8692-ed9f8da14e87`. Rollback version: `2543a3c3-f7e1-41cf-86d7-cba399e0a3b0`. Verified five secret names, rate limiter, absent FIT flag and anonymous HTTP 401 Bearer challenge.
- [x] Owner chose to keep FIT disabled after reviewing the [Garmin privacy considerations](https://developer.garmin.com/gc-developer-program/personal/personal-faq/) and [Cloudflare limits](https://developers.cloudflare.com/workers/platform/limits/). Local measurements cannot verify deployed CPU or isolate memory. No plan change or live Garmin reads.
- [ ] Confirm authenticated discovery of the 12 default tools. If later authorized, follow the minimal live check in AGENTS.md; no automated retries.
