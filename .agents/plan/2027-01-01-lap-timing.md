# Lap classification and timing

`fix/structured-threshold`, implementation `8eadcca`.

Two authorized checks used the same recording. Each made one lookup and one download. No file was saved. The watch marked distance laps and the end of the session as intervals without a workout step. Using the trigger removed the interval objection. Other checks still ruled out drift.

Neither check returned usable timestamp pairs. The second check showed that invalid pairs blocked the elapsed-time fallback even though the durations matched the recording within a second. The final fix drops those pairs before checking the sequence. It passed synthetic tests and has not been run on the live file again.

Accept the change. It distinguishes automatic laps from workouts, identifies reconstructed times, and preserves slow pace readings for users who need them. Node 24 passed 105 tests, lint, types, Worker and installed package checks. All 18 synthetic FIT benchmark cases passed.
