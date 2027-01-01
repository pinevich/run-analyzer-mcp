# FIT cache diagnostics

`fix/fit-diagnostics`, implementation `2b5285c`. Latency alone cannot identify a cache hit. In two local workerd instances with synthetic Garmin responses, two concurrent cold calls on A made two token exchanges and two downloads. A warm repeat made zero Garmin requests. B encountered a simulated 504 twice after its own token exchange. A still served a hit. This reproduces a possible sequence without attributing any live failure to it.

Keep one completed run per warm installation. Avoid sharing in-flight work across Worker requests. Add optional live counters for hits, misses, Garmin attempts, HTTP 504s and duration. Separate token and download attempts. Keep persistent logs disabled and preserve both MCP response representations.

Node 24 passed 122 tests, the package check and 18 FIT cases. Signed tests verified the exact diagnostic fields on hits, misses and errors. Disabled logging and denied requests emitted nothing. HR-only windows retained paused time without distance warnings. No live Garmin reads.
