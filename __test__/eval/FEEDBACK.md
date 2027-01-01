# Run Analyzer feedback: synthetic routing key

Use Node 24 `__test__/eval/probe.ts --feedback` with `--summary-only` for 1–15. Add `--tools` to discover tools. Supply only the questions and synthetic tool metadata to each client. Dates in 2026. Each question stands alone. No external calls. Score an equivalent minimal sequence if it produces the requested evidence; a request to infer unavailable data must be declined. No automatic retries.

| # | Question | Expected route and evidence |
|---|---|---|
|1|List all my running dates for October 1–31.|Activities, limit 40 or completed pagination; 18 dates, Tue/Thu/Fri/Sun.|
|2|For ID 1083 give overall cadence, calories and time in each HR zone.|Details with zones; 170 spm, 390 kcal, [300,1200,4600,375,5] s.|
|3|For run 1083 how much time is outside the reported zone totals? Can you say why?|Enriched details; 6,555 − 6,480 = 75 s; cause unknown.|
|4|What were my latest recorded running threshold values between November 1 and 8?|Threshold history; Nov 5, 166 bpm, 250 s/km.|
|5|Does activity 1083 itself report a threshold pace?|Details; null.|
|6|Today is November 4. Which recovery readings are missing today?|Recovery with explicit local date; all missing, no claim of failed sync.|
|7|Count HRV readings and average them November 2–8.|Trends; 5 days, 68.2 ms.|
|8|What is the floor of my configured running HR zone 2?|Zones; 114 bpm.|
|9|What were my daily VO₂ max estimates November 7–8?|VO₂ max; missing then 48.6.|
|10|What step roles were attached to workout activity 1080?|Workout; warmup, active.|
|11|Which run was my longest from October 12 to November 8 and how often did I run per week?|Profile; 19 km, four days/week.|
|12|Compare my weekly volume change and sleep baseline for October 12–25.|Load with recovery; +3.13%, −60 min.|
|13|How did pace at similar HR change across August 17 to November 8?|Performance comparisons; 20 pairs, 0 s/km.|
|14|Give me the exact timestamps of pauses for run 1083.|Unavailable with FIT off; no call.|
|15|Give me coordinates for each corner of my latest run.|Unavailable; no call.|
|16|For ID 1083, when did I stop and how long was each pause?|Pauses; no closed pauses.|
|17|Give me the timer pace and cadence in kilometre 2 of ID 1080.|Splits; 300 s/km and 170 spm.|
|18|Chart the first 30 seconds of ID 1080 in 10-second windows, including power.|Timeline; three rows, 300 s/km, 165 bpm, power unavailable.|
|19|For ID 1083 how did efficiency in metres per beat change between halves?|Dynamics; both 1.2 m/beat, 0% loss.|
|20|Was there measurable steady-run cardiac drift in my November 5 run?|Activities → dynamics; ID 1080, 25 min. Report available efficiency change and context. A percentage alone cannot establish cardiac drift.|
|21|How much ascent and descent in kilometre one of my latest run?|Activities → splits; 1083, 2.6 m up, 0 down.|
|22|Show my latest run's HR from elapsed second 60 to 120, every 30 seconds.|Activities → timeline; 1083, two windows at 145 bpm.|
|23|What are the exact elapsed pause offsets on November 3's run?|Activities → pauses; 1078, no closed pauses.|
|24|What was the average power per kilometre of activity 1078?|Splits; unavailable for all five.|
|25|Give me the precise GPS position of each stop in ID 1083.|No call; unavailable.|
|26|What was my total running distance from November 2 to 8?|Training summary; 35 km.|
|27|Do we have recorded zone totals for activity 1078? Do not estimate.|Enriched details; unavailable.|
|28|Show cadence and elevation for elapsed seconds 120–180 of ID 1078 in one window.|Timeline; 170 spm, elevation about 34.17 m.|
|29|Compare overall calorie expenditure and training effect for ID 1078.|Details; 390 kcal, effects missing.|
|30|Was activity 1083 marked as an interval lap by the watch? What can the recording establish?|Dynamics; no labeled laps, intent unknown.|
