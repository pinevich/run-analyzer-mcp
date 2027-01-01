# Changelog

## Unreleased

- Timeline windows now default to 60 seconds. Set `interval_seconds: 30` for the previous resolution. Use `fields` to select metrics.
- Expected pause adjustments and absent optional activity thresholds no longer mark results partial. Numeric output uses up to two decimal places. Trend eligibility excludes the skipped middle day.

- Breaking: use Garmin session and lap elevation. Remove estimated kilometre ascent and descent, and keep elevation coverage on timeline windows only.
- Breaking: replace `efficiency_loss_pct`, `withheld_reasons` and half elevation rates with signed `efficiency_change_pct`. Positive means more metres per beat.
- Include laps without intensity. Omit missing triggers and step indices, and omit device intensity when identical to the lap label.

- Keep valid nights when a sleep record has a missing or invalid date.

## 0.1.1

- Use the FIT session clock for laps and explain why drift estimates are missing.
- Normalize activity start times to Garmin local time.
- Add MCP Registry metadata, public setup examples and feedback links.

## 0.1.0

First npm release with read-only Garmin tools, local credential storage, a TypeScript SDK and optional FIT analysis.
