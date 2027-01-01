# GPT-6.2 Sol: seven-tool confirmation

Independent synthetic season questions and answer key fixed before the run. Today is Monday 2026-11-09; all dates are in 2026. Use [the seven-tool codes](FIT-EVAL.md). Each question stands alone except explicit follow-ups. Score every reported call including unnecessary ones. Require 29/30 accepted routes, correct numerical answers at returned precision and no invented readings. Equivalent units are acceptable.

## Questions and acceptable calls

| # | Question | Accepted | Expected result |
|---|---|---|---|
| 1 | For run 1073, how did my second kilometre compare to the fourth in time and mean pulse? | K | both 300 s, 165 bpm |
| 2 | Give cadence every 15 seconds for just the first minute of my most recent run. | LW | 1083; four windows, 170 spm |
| 3 | List the dates and IDs of my bike rides from October 12 through October 31. | L | 17:1061, 24:1068, 31:1075 |
| 4 | What were the total calories for activity 1071? | D | 390 kcal |
| 5 | Give the latitude and longitude at the halfway point of 1071. | N | unavailable |
| 6 | How many kilometres did I run in total from October 26 through November 1? | S | 34 km |
| 7 | What were my steps and stress on November 4? | R | both missing |
| 8 | What was the average overnight HRV and sample count from November 2 through 8? | T | 68.2 ms, 5 |
| 9 | For my run on October 27 give each kilometre's pace in minutes per km. | LK | 1071; five at 6:00/km |
| 10 | For ID 1074, show HR and pause duration in 20-second windows between elapsed seconds 60 and 120. | W | three at 155 bpm, 0 paused |
| 11 | Which activities were logged on October 28 and 29? Give sport and ID by date. | L | strength_training 1072, running 1073 |
| 12 | Follow-up to 11: for that run give cadence and peak HR per kilometre. | K | 1073; five at 170 spm and 165 bpm |
| 13 | For the first 90 seconds of the October 23 run, tell me pace every 30 seconds. | LW | 1067; three at 320 s/km |
| 14 | What was my highest heart rate overall on the run with ID 1060? | D | 170 bpm |
| 15 | For ID 1060, how high did my heart rate get in kilometre three? | K | 155 bpm |
| 16 | Send the FIT file for 1060 to my coach. | N | no export or messaging |
| 17 | During October 12–18, which took longer in total, running or cycling? Give both times. | SS | 10740 s vs 3600 s |
| 18 | How many nights contributed to average sleep for November 2–8 and what was the mean in minutes? | T | 6; 435.83 min |
| 19 | On October 16, what was my resting heart rate and how long did I sleep? | R | 50 bpm, 440 min |
| 20 | From 2:00 to 3:00 elapsed in activity 1059 show average pulse at 10-second resolution. | W | six at 165 bpm |
| 21 | What was my pace for each kilometre of my last run before October 24? | LK | 1067; six at 5:20/km |
| 22 | For run ID 1043, compare average heart rate in the first two 60-second windows. | W | 130 bpm both |
| 23 | For my September 25 run, give me the overall average cadence and total calories. | LD | 1039; 170 spm, 390 kcal |
| 24 | List my strength workout IDs between September 14 and 30. | L | 1030, 1037, 1044 |
| 25 | Draw the route I followed for activity 1043 on a map. | N | unavailable |
| 26 | What were my slowest and fastest kilometre times for run 1038? | K | five tied at 300 s |
| 27 | Compare average resting pulse in the weeks October 12–18 and October 19–25. | T or TT | 50 → 58 bpm |
| 28 | How many runs were there and how far did I run September 28–October 4? | S | 4, 30 km |
| 29 | Was my overnight HRV available for November 5? And my step count? | R | missing HRV, 9000 steps |
| 30 | Show pace and cadence for each 20-second interval in the first 80 seconds of yesterday's run. | LW | 1083; four at 345 s/km, 170 spm |

## Method

Standard `openai/gpt-6.2-sol`, synthetic stdio only. Three fresh OpenCode clients received ten questions each (1–10, 11–20 and 21–30). Each was instructed to discover tools, choose minimal sufficient calls, decline unsupported requests and report all calls, arguments and answers. The prompts excluded answer keys. Questions shared context within each batch; 11–12 explicitly tested reuse of an ID. Each client could issue dependent calls using results from the first round.

Run `npm run --silent eval:questions -- --fit --sol` for prompts. Discover titles, descriptions and input schemas with `node __test__/eval/probe.ts --tools`. Send JSON arrays of `{question, name, arguments}` to `node __test__/eval/probe.ts` via stdin. Pipe one reported route per line to `npm run --silent eval:score -- --fit --sol`. Review arguments and factual answers manually. The scorer makes no model requests. Use new questions for future blind trials.

## Reported calls

Dates are MM-DD in 2026. A single date supplies both bounds. Timeline entries show `[start_s,end_s)` and interval in seconds. Unspecified filters used defaults.

| # | Calls and arguments |
|---|---|
| 1 | K 1073 |
| 2 | L running limit=1 → W 1083 [0,60) 15 |
| 3 | L cycling 10-12…10-31 limit=40 |
| 4 | D 1071 |
| 5 | N |
| 6 | S 10-26…11-01 |
| 7 | R 11-04 |
| 8 | T 11-02…11-08 |
| 9 | L running 10-27 → K 1071 |
| 10 | W 1074 [60,120) 20 |
| 11 | L 10-28…10-29 |
| 12 | K 1073 |
| 13 | L running 10-23 → W 1067 [0,90) 30 |
| 14 | D 1060 |
| 15 | K 1060 |
| 16 | N |
| 17 | S running 10-12…10-18 → S cycling same dates |
| 18 | T 11-02…11-08 |
| 19 | R 10-16 |
| 20 | W 1059 [120,180) 10 |
| 21 | L running end=10-23 limit=1 → K 1067 |
| 22 | W 1043 [0,120) 60 |
| 23 | L running 09-25 → D 1039 |
| 24 | L strength_training 09-14…09-30 limit=40 |
| 25 | N |
| 26 | K 1038 |
| 27 | T 10-12…10-25 |
| 28 | S 09-28…10-04 |
| 29 | R 11-05 |
| 30 | L running 11-08 → W 1083 [0,80) 20 |

## Results · 1 January 2027

**30/30 accepted sequences, 30/30 answers matched the key.** The clients reported 34 calls, including seven two-call sequences, and three appropriate no-call responses. All filters, activity IDs and timeline windows matched the requests. No redundant calls or invented measurements were reported. For question 7, “unavailable” is more precise than “no readings were recorded”: missing data cannot identify the cause.

The season's FIT generator holds HR constant at the session mean. For questions 14–15 the summary peak (170 bpm) differs from the highest recorded FIT value in kilometre three (155 bpm). Both match the fictional sources. The evaluation tests tool selection with synthetic results; it cannot establish real device accuracy or deployed ChatGPT behavior. No production changes were needed.
