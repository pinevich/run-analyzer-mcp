# 2.4 — Running profile and comparisons

- [x] Count eligible sessions only within the compared dates. A single run on the skipped middle day counts toward sessions only. Keep matching rules unchanged.

- [x] Add `get_running_profile` for half marathon, 10K and maintenance planning: weekly volume, frequency, longest runs, typical distance, progression, gaps and benchmark candidates.
- [x] Add `get_performance_trends` with comparable pace, HR, efficiency, cadence where available, sample counts and limitations. No invented race, threshold or easy pace.
- [x] Verify bounded pagination, sparse data and independently calculated comparisons. Season: 48 runs, 29.5 km/week, 20 comparable pairs including two increasing long runs.

Use explicit local dates to avoid guessing the runner's current date. Reuse list cadence when present to avoid a request per activity. The matching tolerances in the README are descriptive heuristics; suppress deltas below two pairs.
