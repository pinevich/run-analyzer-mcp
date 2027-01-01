# 2.10 — Offline FIT readiness

- [x] [Compare local Worker logs](2027-01-01-cache-isolation.md) with independently counted requests across all four FIT tools and a change of activity. Keep production measurements separate.

- [x] [FIT cache diagnostics](2027-01-01-live-diagnostics.md): reproduce cold concurrent downloads and an independent instance failing while the first serves a warm hit.

- [x] Following the synthetic cache test, the owner opted into [private Worker reuse](phase-2.md). Other installations default to fresh downloads. Live cache hits remain unmeasured.

[Timeline response sizes](2027-01-01-timeline-fields.md)

- [x] Measure the same 30 minutes through workerd at 30 seconds, the new minute default and selected pace/HR. Require minute windows below 55% and selected windows below 30% of the original response bytes.

[Plan index](README.md) · [Splits and timeline](phase-2.2.md) · [Running dynamics](phase-2.6.md)

The earlier workerd benchmark omitted the additional sensor processing introduced in 2.6. Exercise the current bundled Worker with synthetic FIT files and mocked outbound requests. Keep FIT opt-in.

- [x] [Cache experiment](2027-01-01-worker-fit-cache.md): four tools and three alternating run selections made three downloads across 12 calls. Check expiry, disabled mode, owner, key rotation, failures and rate limits separately.

- [x] Extend `__test__/scripts/bench-fit.ts` to exercise splits, dynamics and 10/30/60-second timelines over 30 minutes, two hours and six hours. Generate one-second records at 3 m/s with gradual HR drift, changing cadence and elevation, six varying mechanics fields and labeled laps. Reuse the test encoder and existing ZIP writer.
- [x] Assert one normal file GET per successful invocation. Check complete mechanics coverage, negative efficiency change for rising HR at constant speed, at most 360 consistency windows, and 361 input laps capped at 360 without discarding the independent half comparison. Reject a 361-window timeline before download. Require private, no-store responses below 256 KiB and check for synthetic private field sentinels.
- [x] Run Node 24 `npm run check`, then `node __test__/scripts/bench-fit.ts` against that build. [Results and decision](2027-01-01-feedback-results.md): 18 local scenarios passed, remote enablement remains gated.
- [x] The owner subsequently requested [private FIT enablement and a live check](phase-2.14.md) after reviewing processing risks and limits. Keep other installations opt-in.
- [ ] Verify deployed CPU and isolate memory before wider use. Owner accepted a limited private pilot with those measurements outstanding; no plan upgrades or live benchmarks.

## Reading the measurements

Each of 18 cases runs once to warm up and five more times sequentially. JSON lines report the median and maximum timed milliseconds from dispatch through response body consumption, FIT and ZIP bytes, maximum response bytes across all six calls, downloads per call and row count (labeled laps for dynamics). The final rejection probe is untimed in the report. Keep payloads, identifiers, headers and credentials out of reports.

Elapsed time includes local transport and mocked service overhead. RSS is a post-case workerd process snapshot in MiB, including runtime overhead and previous cases; `null` means no matching process. Neither metric establishes production CPU, peak isolate memory or free-tier suitability. These deterministic runs omit real network latency, concurrency, recording gaps and worst-case file sizes. The richer inputs limit direct comparisons with earlier timings.
