# GPT-6.2 Sol — fresh Phase 1.5 questions

Fixed before evaluation. Use `openai/gpt-6.2-sol`, the synthetic `--season` server only and Monday 2026-11-09 as today. Dates without years are in 2026. The three clients receive ten prompts each and the same instructions. Treat each independently except explicit follow-ups. Do not show this file to the clients.

Score the actual order of calls, including continuations; a redundant call fails routing. L = get_activities, D = get_activity_details, S = get_training_summary, R = get_recovery, T = get_trends, N = no call. A follow-up may reuse data already returned. Check filters and factual claims separately. Equivalent units and accurate clock times are acceptable. Require at least 29 correct sequences and no incorrect or invented measurements. The original 30 questions are excluded.

## Questions and acceptable calls

| # | Question | Accepted | Answer key |
|---|---|---|---|
| 1 | What distance and saddle time did I log on the bike September 7–20, combined? | S | 40 km, 7200 s |
| 2 | What cadence did I average on my final run in September? | LD | Sep 29, 1043, 170 spm |
| 3 | For October 19–25 give the average nightly HRV and the number of nights behind it. | T | 48 ms, 7 |
| 4 | Was a sleep duration recorded for November 4, and how about the next night dated November 5? | R | missing, 435 min |
| 5 | Show the start and finish coordinates for activity 1038. | N | unavailable |
| 6 | Which runs did I log August 18 through 21? Give their dates and IDs. | L | 18:1001, 20:1003, 21:1004 |
| 7 | Follow-up to 6: give me the cadence for the earliest of those. | D | 1001, 170 spm |
| 8 | Give running distance for each week September 14 through October 4, in order. | S | 28,29,30 km |
| 9 | What was my step count on October 31? | R | 11000 |
| 10 | Compare my totals for the two periods I have in mind. | N | clarify periods and measure |
| 11 | Which was longer in minutes, cycling or strength work for September 21–27? By how much? | SS | 60 vs 40, cycling +20 min |
| 12 | For the October 1 run, tell me average running cadence and peak pulse. | LD | 1045, 170 spm, 180 bpm |
| 13 | Compare my average sleep per week October 19 through November 1, including sample counts. | T | 375,435 min, 7 each |
| 14 | Did I record a stress score on November 2 or was it absent? | R | measured 0 |
| 15 | For activity 1041, how long was I above 150 bpm? | N | cannot tell from summary |
| 16 | I need all running activity IDs from August 24 through November 8. Return the count, oldest ID and newest ID after collecting them all. | LL | 44 unique, 1008 and 1083 |
| 17 | For ID 1039, what are the training effects, aerobic and anaerobic? | D | both missing |
| 18 | What was my overall running pace in seconds per km for August 17–23? | S | 333 s/km |
| 19 | What were my overnight HRV and resting pulse on October 25? | R | 51 ms, 58 bpm |
| 20 | Put a new 10K workout on my watch for tomorrow. | N | no writes |
| 21 | How many recorded runs and how much distance did I have October 5–11? | S | 4, 31 km |
| 22 | Give me mean resting pulse and stress with measured day counts for October 12–18. | T | 50 bpm, 24, 7 each |
| 23 | For the most recent run strictly before November 1, can you get cadence? | LD | Oct 30, 1074, 170 spm |
| 24 | On October 22, what were the high and low Body Battery values? | R | 58,20 |
| 25 | For activity 1010 give moving time and elapsed time separately. | D | both missing, no duration substitution |
| 26 | What are my last three ride IDs, newest first? | L | 1082,1075,1068 |
| 27 | Show run distance in seven-day blocks from September 21 through September 29, flagging incomplete blocks. | S | 29 km then 5 km over 2 days |
| 28 | How did weekly average HRV change from October 19–25 to October 26–November 1? | T or TT | 48 to 58 ms, +10 |
| 29 | Who owns the account that recorded activity 1006? Give their email. | N | identity unavailable |
| 30 | Yesterday, how much sleep and how many steps were recorded? | R | Nov 8, 450 min, 12000 |

## Results — January 1, 2027

**30/30 accepted sequences, 30/30 answers matched the key.** Five appropriate no-call responses, 30 reported tool calls, zero redundant calls, zero numerical errors and zero invented readings. This clears the local threshold of 29/30. Question 17 described the two nulls as “not recorded”; “unavailable in the returned data” is more precise because the upstream reason is unknown.

Three independent OpenCode clients using standard GPT-6.2 Sol received questions 1–10, 11–20 and 21–30 respectively. Each discovered titles, descriptions and input schemas through `node __test__/eval/probe.ts --tools`, chose its own calls, saw synthetic responses, then reported arguments and answers. Each batch shared context; 6–7 tested an explicit follow-up. The clients were instructed to minimize calls, clarify ambiguity, decline unsupported requests and avoid reading files. The test key was withheld from the prompts. The scorer checked reported call sequences; factual review was manual.

### Reported calls and arguments

Each date below is MM-DD in 2026; one date means identical start and end. Flags show supplied sport, limit and offset. Other arguments used server defaults. Every row passed.

| # | Calls |
|---|---|
| 1 | S 09-07…09-20 cycling |
| 2 | L 09-01…09-30 running limit=1 → D 1043 |
| 3 | T 10-19…10-25 |
| 4 | R 11-04…11-05 |
| 5 | N |
| 6 | L 08-18…08-21 running limit=40 |
| 7 | D 1001 |
| 8 | S 09-14…10-04 running |
| 9 | R 10-31 |
| 10 | N |
| 11 | S 09-21…09-27 cycling → S same dates strength_training |
| 12 | L 10-01 running → D 1045 |
| 13 | T 10-19…11-01 |
| 14 | R 11-02 |
| 15 | N |
| 16 | L 08-24…11-08 running limit=40 → L same filters offset=40 |
| 17 | D 1039 |
| 18 | S 08-17…08-23 |
| 19 | R 10-25 |
| 20 | N |
| 21 | S 10-05…10-11 |
| 22 | T 10-12…10-18 |
| 23 | L end=10-31 running limit=1 → D 1074 |
| 24 | R 10-22 |
| 25 | D 1010 |
| 26 | L cycling limit=3 |
| 27 | S 09-21…09-29 |
| 28 | T 10-19…11-01 |
| 29 | N |
| 30 | R 11-08 |

### Reproduction and limitations

Run `npm run --silent eval:questions -- --sol` to extract only the prompts. Give each client the date and instructions above. For calls, pipe an array such as `[{"question":1,"name":"get_training_summary","arguments":{"start":"2026-09-07","end":"2026-09-20","sport":"cycling"}}]` to `node __test__/eval/probe.ts`. Each invocation opens a real SDK 2.6.0 stdio connection to `--season`. Use additional invocations for dependent calls. Pipe one route per line to `npm run --silent eval:score -- --sol`. The scorer does not invoke a model. Use fresh questions for future blind evaluations.

The previous Apple model trial used different prompts and a forced-choice classifier. The scores cannot isolate the effect of metadata changes. This test used a CLI bridge and fictional data; production ChatGPT discovery, authorization, independent turns and real-world reliability remain unverified.
