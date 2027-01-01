# Session clock and drift checks

Branch `fix/lap-session-timing`, implementation `22855b5`.

One authorized download, no retries or saved file. The elapsed lap durations matched the session duration exactly. The final sensor sample arrived more than a second before the session ended. Using the session duration as the time limit in an in-memory diagnostic recovered every lap. The implementation uses that limit for laps only. Synthetic tests cover the final code and reject conflicting durations.

The recording failed the pause, elevation and speed checks. Sampling elevation less often changed the total vertical change per kilometre enough to cross the cutoff in a whole-run comparison. This does not establish that both halves passed. A synthetic flat route with alternating altitude errors also failed the elevation check. A steady, level control returned zero loss. A variable-speed control failed only the speed check.

Keep the current limits. Smoothing can hide real climbs and a single recording cannot establish a better cutoff. Report the measurements so users can see why drift was withheld. No inference about other recordings.

Node 24 passed 108 tests, lint, type checks, the compiled Worker, installed package checks and 18 synthetic FIT benchmark cases.
