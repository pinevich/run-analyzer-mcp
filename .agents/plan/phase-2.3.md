# 2.3 — Coverage and weeks

Owner requested sequential implementation and merged PRs for 2.3–2.8. Use Node 24 `npm run check` with synthetic data for each code change. Keep the existing tools and FIT opt-in. No deployment, account linking or live Garmin reads.

- [x] Warn on missing running measurements and recovery samples. Separate sensor coverage from recording time.
- [x] Offer Monday alignment without changing default week boundaries. Distinguish shorter blocks from missing device data. Never prescribe aggregate pace.
- [x] Include all daily measures in recovery means and test sparse weeks and true zeros. Local check passed, including the compiled Worker.
