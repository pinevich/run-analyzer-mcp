# 2.14 — Validate the Run Analyzer feedback

Use the reported symptom classes with independent synthetic dates, activities and sensors. The original December call arguments are unknown; do not claim that a particular input caused the failure. Keep real data and credentials out of the evaluation. No deployment or live Garmin calls authorized for this round.

- [ ] Check the TypeScript SDK, MCP stdio, authenticated HTTP with mocks, compiled Worker and tarball on Node 24. Verify that errors cannot disclose raw arguments.
- [ ] Independently evaluate the [fixed prompts and answer key](../../__test__/eval/FEEDBACK.md) over synthetic stdio, with and without FIT. Require ≥29/30 acceptable routes, accurate values and no invented readings. Report exceptions without changing the questions.
- [ ] Production: separately review consent, terms and resource budgets before any deployment or FIT processing. Check authenticated discovery separately. If later authorized, follow the minimal live check in AGENTS.md; no automated retries.
