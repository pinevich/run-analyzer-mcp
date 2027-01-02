# Pace project instructions

Always update the relevant docs in the same PR. Keep them short and use plain language. Check examples against the current behavior.

For every website PR, embed labeled **Before** and **After** screenshots in the PR description. Capture the same pages and states on current `main` and the proposed production build at matching desktop and mobile sizes. Include all languages for shared changes. Use synthetic data, add alt text and refresh the screenshots after visual changes. For a new page, show the previous URL response and explain that no page existed.

Use Meta Astryx as the website’s primary design system. Check the official docs and `npm run astryx -- component <Name>` in `site/` first. Prefer Astryx layout, typography, controls and tokens with the theme provider and precompiled CSS. Explain any custom UI in the PR. Keep React static unless interaction requires hydration. Keep all translations concise. Verify full language labels in the closed and open selector at 320px.

Read `.agents/plan/README.md` and the relevant `.agents/plan/phase-*.md` files before starting work. Whenever you adjust scope, design, assumptions, implementation steps or verification criteria, update the affected phase files in the same change. Record what changed and why. Keep checklists and the index status current.

Run `npm run check` from the repository root with Node 24 for code changes. Keep fixtures synthetic. Live credentials, deployment, paid services and account linking require separate authorization.

## Prevent regressions

When fixing a recurring bug, add a synthetic regression test and a one-line prevention rule here. Update an existing rule if it already covers the issue.

- Reserve feature illustration widths before SVGs load. Compare text positions with the images pending and decoded.
- Treat HTTP 204 as empty. Reject HTTP 206, JSON `null` and malformed lists.
- Stop on stalled or failed pagination. Never report incomplete training totals.
- Count eligible runs in comparison periods only. Round public measurements after calculations.
- Keep expected adjustments and absent optional thresholds separate from incomplete requested data.
- Join recovery data by Garmin local date. Isolate invalid and duplicate dates, preserve valid days and count measured zeroes.
- Share one transient GET retry per tool call. Keep the single 401 refresh separate, never replay failed token POSTs and honor service-specific `Retry-After` across calls.
- Calculate split mean and peak heart rate from the same active intervals.
- Keep Worker FIT reuse opt-in and account-specific. Never cache archives, failures, GPS or in-flight requests.
- Restrict diagnostic events to fixed counters and elapsed time. Keep distance warnings off timelines that omit distance and pace.
- Never infer a structured workout from FIT intensity alone. Use elapsed lap durations for timing, never timer durations.
- Check lap duration totals against the FIT session clock. Keep sensor analysis within recorded samples.
- Use Garmin’s recorded session and lap elevation totals. Never derive ascent or descent from altitude samples or assign lap totals to kilometre splits.
- Report signed efficiency change from unrounded readings. Leave interpretation to the client.
- Exclude distance gained wholly during confirmed timer pauses before placing kilometre boundaries; reject missing or reset distances.
- Keep activity date limits separate from page sizes and never echo submitted values in validation errors.
- Match zone enrichment by exact activity ID and local date; leave unexplained time unclassified.
- Test npm release decisions against both the incoming push and the last release tag. Skip unrelated changes and repeat runs. Generate notes from commit subjects without a local changelog.

## Experiment results

For every experiment, merge a PR to `main` with a Markdown report under `.agents/plan/`, including rejected and blocked trials. Record the branch and commit, what changed, verification, results, and the decision with its reason. Link the report from the plan index and relevant phase. Include accepted code with its report. For rejected or blocked trials, open a documentation-only PR from `main` and keep prototype code and dependencies off `main`.

## Garmin API usage

- Use synthetic data for routine testing, CI, demos, benchmarks and repeated evaluations. Never use the live key for load tests, polling or automated retries in test scripts.
- Keep the root `.env` private (mode `0600`) and ignored by Git. Never print, log, commit or copy its contents into prompts or fixtures. Storing the key does not authorize live requests.
- For an explicitly approved live check, start with one request for a single activity after token exchange. Use the smallest necessary date range and avoid repeated or parallel checks. Stop on HTTP 429 and respect `Retry-After` before any later attempt.
