# Pace — Running Analytics

Decision: 1 January 2027. Each phase is a separately authorized step.

| Phase | Status |
| --- | --- |
| [1 — Stateless personal MVP](phase-1.md) | Complete locally; shared validation and test helpers verified with 55 tests |
| [1.5 — Local validation](phase-1.5.md) | Local acceptance passed: GPT-6.2 Sol 30/30; 32 automated tests passed |
| [2 — Private ChatGPT pilot](phase-2.md) | Run Analyzer connected; local Garmin read passed, live ChatGPT read pending |
| [2.1 — Resilience](phase-2.1.md) | Garmin list validation verified locally; 56 tests passed on the validation branch, deployment of these changes pending |
| [2.2 — Activity splits and timeline](phase-2.2.md) | 54 tests passed; prior GPT-6.2 Sol routing 30/30 on each of two sets, Apple 26/30; remote enablement pending |
| [3 — Shared plugin and D1](phase-3.md) | Pending program approval and authorization |

Preserve MIT and independent personal installations. Use Hono for HTTP policies and routing on workerd, native MCP SDK Fetch handling, and Node 24/npm for development and stdio. Keep calculations deterministic with Memory disabled. Pace has no model calls, conversation storage, separate chat UI or PWA.

The plan is split by phase so verification and decisions stay with the work they affect. Follow [AGENTS.md](../../AGENTS.md) when changing it.
