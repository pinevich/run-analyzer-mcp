# Timeline response sizes

`feat/timeline-fields`, tested commit `2ff4070`. The synthetic Worker returned the same 30 minutes of a six-hour recording in 35,821 bytes at 30 seconds, 18,209 at 60 seconds and 8,465 with `fields: ["pace", "hr"]` at 60 seconds. These include both MCP content formats. Token usage depends on the client.

Accept the minute default and optional selection: the smaller response retains timing and sensor coverage. Node 24 passed 119 tests, the installed package check and 18 FIT cases. The 361-window rejection made zero downloads.
