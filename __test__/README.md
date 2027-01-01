# Tests and evaluation

Run commands from the repository root using Node 24. `npm run check` runs lint, type checking, `*.test.ts` and the compiled Worker checks. `npm run demo` runs the offline MCP demo.

- `stdio.ts` serves fictional data only. Pass `--demo` or `--season`. Update any old demo client configured with `src/stdio.ts` to use `__test__/stdio.ts`.
- `fixtures/` contains synthetic activities, FIT archives and the isolated workerd harness.
- `scripts/` contains the demo, compiled Worker checks and benchmarks (`npm run bench`, `npm run bench:fit`). The separately authorized `npm run verify:live` is the only live check. It is excluded from CI and `npm run check`.
- `eval/` contains the model clients, scoring tools and reports: [baseline](eval/VALIDATION.md), [five-tool GPT-6.2 Sol](eval/SOL-EVAL.md), [seven-tool comparison](eval/FIT-EVAL.md), [fresh seven-tool GPT-6.2 Sol](eval/FIT-SOL.md).

## Local verification · 1 January 2027

macOS arm64, Node 24.24.0, Wrangler 4.177.0, Miniflare 5.20261217.1. Before and after: clean npm install, type checking, real stdio demo, HTTP client, dry-run bundle and local workerd smoke test. Tests increased from 12 to 22. Gzip size grew from 236.64 to 237.90 KiB. Input schema comparison excluded descriptions; all five matched. Provider tests also passed with `TZ=America/Los_Angeles` and `TZ=Pacific/Kiritimati`.

| Synthetic workload | Warm data reads | Before p50 / p95 (ms) | After p50 / p95 (ms) |
| --- | ---: | ---: | ---: |
| 10 recent activities | 1 | 1.49 / 2.18 | 1.56 / 2.88 |
| 84 days, 84 runs | 3 sequential | 2.49 / 4.01 | 2.86 / 4.23 |
| 28 recovery days | 3 parallel | 1.91 / 3.37 | 2.11 / 3.31 |

`npm run bench` builds `dist/worker.js` and runs `scripts/pace-bench.mjs`. Both columns use the replacement harness because the original companion script was unavailable. Each column reports the median of three fresh processes with rotated case order, 20 warm-ups and 100 sequential timed dispatches per case. Timing ends after body consumption. Each run verifies synthetic signed requests, output, exchange count and read counts with all outbound calls intercepted. Small timing changes can include local noise. These figures measure local wall time only.

## Hono verification

After adding Hono, `npm ci`, `npm run check` (24 tests and compiled Worker), `npm run demo` and the benchmark passed. The gzipped Worker grew from 237.90 to 249.24 KiB. The same local workloads measured p50/p95 of 1.80/3.08 ms for activities, 2.62/4.19 ms for training and 2.07/3.39 ms for recovery. Warm read counts stayed at 1, 3 and 3 respectively. Tests cover exact paths, authentication before method rejection, private error responses and successful signed calls.
