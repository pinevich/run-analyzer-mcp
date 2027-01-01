# FIT timeout responses

Branch `test/fit-504-response`, tested implementation `897098e`. Signed synthetic Worker requests and the MCP client exercised splits and dynamics. No live reads.

| Simulated outcome | Observed result |
| --- | --- |
| Invalid ID | `invalid_argument`, no download |
| Persistent download 504 | `unavailable` after two attempts per tool |
| Download 504 with 120-second Retry-After | `unavailable`, one download across both calls during cooldown |
| Token exchange 504 | `unavailable`, one exchange per call, no download |
| Local fetch timeout | `timeout` after two attempts per tool |
| Download 504 then success | Both tools succeeded on their second attempt |

The raw MCP response used `result.isError` with matching text and structured errors. No JSON-RPC error or `INVALID_ARGUMENT` appeared for a 504. Keep the current error mapping. The reported outer label remains unverified without a redacted client response. Added a regression test for the 504 and invalid ID cases.
