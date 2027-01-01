# Running metrics

## Dates and missing data

Dates follow your Garmin calendar and include both endpoints. Weekly blocks start on the first date you request. Training summaries cover up to 84 days per sport. Recovery and trends cover up to 28 days. Averages exclude missing readings.

Activity lists and details use `YYYY-MM-DDTHH:mm:ss` for `start_local`. This is Garmin’s local clock time without a time zone.

`get_activities` accepts up to 366 days per range and 1–40 sessions per page. Pass `next_offset` as `offset` with the same filters. A client can reject arguments before the server sees them. Server validation describes the expected input without echoing private values.

`get_recovery` reports `coverage` for daily summaries, sleep and HRV: `available`, `partial`, `missing` or `failed`. Use `today_local` when the runner's local date is known. `possibly_ongoing` is null without it. A missing reading does not establish why it is unavailable. Compare completed days for trends.

Recovery, trends and training load keep valid days when a record lacks a usable date. Check `warnings` for skipped records. A duplicate date leaves that source blank for the day. Averages count only measured days.

`get_training_summary` and `get_trends` accept `alignment: "monday"` for Monday–Sunday weeks clipped to the requested dates. Default blocks begin on `start`. Use completed dates when comparing weeks.

`partial` flags incomplete requested data. An `adjustment` such as excluding paused distance is informational. Missing thresholds stay null on activities and count as missing when you request thresholds directly. Measurements display up to two decimal places. For performance comparisons, `sessions` includes the entire range; `eligible_sessions` excludes the middle day of an odd range and runs missing required metrics.

## Training and progress

`get_running_profile` covers up to 84 days. Full weeks start on the requested date. Gaps describe recorded history only. Confirm effort, goals, schedule and limitations before setting targets.

`get_performance_trends` compares two equal date spans, dropping an odd middle day. For each recent run in date order, select the closest earlier HR (within 3 bpm) or pace (within 10 s/km) without reuse per comparison, requiring distance within 20% and ascent per km within 5 m. Deltas are mean recent minus earlier, with at least two pairs. Efficiency is metres per heartbeat. Terrain, conditions, workout structure and sensor quality can still differ.

`get_training_load` calculates weekly changes from unrounded metres and seconds. It also reports the longest run’s share and the longest streak. A missing or zero prior total prevents percentage comparisons. With `include_recovery: true` and 14–84 dates, compare the last seven days with the prior 7–21 days inside the request. Differences require readings on at least half the dates in both periods. These are descriptive measures; avoid inferring readiness, injury risk or intensity from them.

## Heart rate, workouts and VO₂ max

- `get_running_zones` reads configured running and default floors in bpm without generating defaults.
- `get_activities` returns recorded seconds for zones 1–5. With an ID, use `get_activity_details` with `include_hr_zones: true` for up to three additional same-day list reads. `get_training_load` totals each zone only with complete records.
- `hr_zone_total_s`, `hr_zone_unaccounted_s` and `hr_zone_coverage_pct` compare complete zones with duration. Missing or inconsistent distributions cannot establish a gap. Never attribute the difference to pauses, missing sensors or a particular zone without evidence.
- `get_activity_details` reads one run. `get_running_threshold` searches up to 84 days of running summaries for the latest recorded HR and pace separately. Check each result's date and ID before treating it as current.
- `measured_status` tells you whether Garmin reported both readings, one, neither, or no runs. `get_running_zones` shows the HR used to set zones. That setting can differ from a measured threshold.
- `get_activity_workout` returns linked running step roles, excluding names and notes. Empty results cannot establish intent.
- `get_vo2_max` requests the running filter and returns Garmin's daily generic estimates for up to 84 days. Missing estimates stay null.

These reads were tested against synthetic responses based on the public Personal API specification. Availability on a particular device or account has not been verified.

## Optional FIT files

Add `--fit` to the connect command and restart the client. For Cloudflare, review the [FIT processing limits](CLOUDFLARE.md#optional-fit-processing) first.

- `get_activity_splits` ignores watch laps and includes the final partial kilometre. Distance increases entirely inside recorded timer pauses are removed before placing boundaries and reported as `excluded_paused_distance_m`. Totals may therefore be shorter than the watch summary. Timer time can include stationary periods; exact moving time per kilometre is unavailable.
- `get_activity_timeline` defaults to 60 seconds (10–60 allowed). Select `fields` from `distance`, `pace`, `hr`, `power`, `cadence` and `elevation`, or omit it for all metrics. Timing and relevant coverage stay visible. Paused-distance adjustments appear only for distance or pace. Keep the same fields when paging. Windows and splits report time-weighted power (`avg_power_w`) with `power_covered_s`.
- `get_activity_pauses` pairs timer stops and restarts relative to the start in elapsed seconds. An empty array means no recorded pauses, null means unreliable evidence. A stop without a restart before the final sample has unknown duration. Up to 360 pauses.
- `get_running_dynamics` compares elapsed halves, including metres per heartbeat with sufficient coverage. It lists up to 360 device-labeled laps with available pace, power, HR and elapsed bounds. Check `labeled_laps_complete` before interpreting intervals.

**Laps:** `get_running_dynamics` returns Garmin laps. `get_activity_splits` builds consecutive kilometres from recorded distance. A run with 23 laps can have 13 kilometre splits. `label` describes the lap. `device_intensity` appears when the watch value differs. `auto_lap` and `manual` describe triggers. Neither proves workout intent.

`get_activity_workout` keeps unknown roles as `null`. Warnings count step positions from 1. A step omitted entirely by Garmin has no position to report.

**Lap times:** `start_s` and `end_s` count seconds from the start. `timing_source: "elapsed_sequence"` means the lap durations add up to `lap_clock_s` within one second. This uses Garmin’s session duration when available. The watch can stop recording sensor samples before the session ends. Unknown times stay `null`.

**Efficiency:** `efficiency_change_pct` compares metres per heartbeat in the second elapsed half with the first.

**Elevation:** Splits and dynamics report `session_ascent_m` and `session_descent_m`. Dynamics also reports `ascent_m` and `descent_m` for each Garmin lap. Missing totals stay `null`. Kilometre splits have no elevation totals. Timeline windows average recorded altitude.

**Slow movement:** At speeds above zero and below 0.5 m/s, the timeline keeps the pace and adds `low_movement: true`. You can skip these points in pace charts. For overall pace, divide total timer seconds by total kilometres.

By default each call downloads the full activity archive, which can contain GPS data. Run Analyzer processes it in memory and returns only derived metrics. The [private Worker](CLOUDFLARE.md#optional-fit-processing) can optionally reuse one decoded run for 60 seconds. Run Analyzer excludes pauses from split times when timer events are available. Gaps over 30 active seconds are excluded from sensor averages.

For long runs, omit `end_s` to get up to 360 windows per page. If you see `next_start_s`, use it as `start_s` and keep the same interval. Each page can require another download. Explicit ranges over 360 windows fail before download.
