import { zipSync } from "fflate";
import type { Run } from "../../src/fit.ts";
import { encodeRun } from "./demo-fit.ts";
import { fixtureFetch, type Sample } from "./demo.ts";
import { seasonFetch } from "./season.ts";

// Four stable weeks, then 21 dates without runs. The return, intervals and
// drift runs have known elapsed-time samples independent of the summary math.
export function planningFetch() {
  const samples: Sample[] = [];
  function add(day: number, km: number, seconds: number, hr: number) {
    const date = new Date(Date.UTC(2026, 7, 17 + day)).toISOString().slice(0, 10);
    samples.unshift({
      activityId: 2000 + day,
      startTimeLocal: `${date} 08:00:00`,
      activityType: { typeKey: "running" },
      distance: km * 1000,
      duration: seconds,
      averageHR: hr,
      maxHR: hr + 15,
      elevationGain: 0,
      averageRunCadence: 170,
    });
  }
  for (const day of [3, 6, 10, 13, 17, 20, 24, 27]) add(day, 5, day < 14 ? 1800 : 1725, 140);
  add(49, 3, 1200, 130);
  add(59, 10, 3000, 150);
  add(69, 18, 6000, 142.5);
  const standard = fixtureFetch(samples, () => undefined);
  const recovery = seasonFetch();
  return ((url, options) => {
    const path = new URL(url).pathname;
    if (/\/(usersummary|sleep|hrv)-service\//.test(path)) return recovery(url, options);
    if (path.endsWith("/2059/workouts"))
      return Promise.resolve(
        Response.json([
          {
            sport: "RUNNING",
            steps: Array.from({ length: 10 }, (_, i) => ({
              intensity: i % 2 ? "RECOVERY" : "ACTIVE",
            })),
          },
        ]),
      );
    if (!path.startsWith("/download-service/")) return standard(url, options);
    const id = path.split("/").at(-1);
    if (!["2049", "2059", "2069"].includes(id!)) return standard(url, options);
    const intervals = id === "2059",
      sparse = id === "2049";
    const duration = intervals ? 3000 : sparse ? 1200 : 6000;
    const points = Array.from({ length: duration / 10 + 1 }, (_, i) => {
      const t = i * 10;
      const work = (t - 1) % 600 < 300;
      const distance = intervals
        ? 2000 * Math.floor(t / 600) +
          4 * Math.min(300, t % 600) +
          (8 / 3) * Math.max(0, (t % 600) - 300)
        : t * (sparse ? 2.5 : 3);
      return {
        t,
        distance,
        altitude: 10,
        cadence: intervals ? (work ? 180 : 160) : 170,
        hr: intervals
          ? work
            ? 165
            : 135
          : sparse
            ? t > 300
              ? null
              : 130
            : t <= 3000
              ? 135
              : 150,
      };
    });
    const run: Run = {
      points,
      timers: [
        { t: 0, running: true },
        { t: duration, running: false },
      ],
    };
    if (intervals)
      run.labeledLaps = Array.from({ length: 10 }, (_, i) => ({
        lap: i + 1,
        label: i % 2 ? "recovery" : "interval",
        timer_s: 300,
        distance_m: i % 2 ? 800 : 1200,
        avg_hr_bpm: i % 2 ? 135 : 165,
      }));
    return Promise.resolve(new Response(zipSync({ "run.fit": encodeRun(run) }).slice()));
  }) satisfies typeof standard;
}
