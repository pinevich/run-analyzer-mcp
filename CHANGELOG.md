# Changelog

## Unreleased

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
