import type { FetchFn } from "../../src/garmin.ts";
import { demoArchive } from "./demo-fit.ts";

export type Sample = {
  activityId: number;
  startTimeLocal: string;
  activityType: { typeKey: string };
  distance?: number;
  duration: number;
  averageHR: number;
  maxHR: number;
  elevationGain?: number;
  averageRunCadence?: number;
};

const samples: Sample[] = [
  {
    activityId: 103,
    startTimeLocal: "2026-11-08 08:00:00",
    activityType: { typeKey: "running" },
    distance: 10000,
    duration: 3420,
    averageHR: 139,
    maxHR: 154,
    elevationGain: 72,
  },
  {
    activityId: 102,
    startTimeLocal: "2026-11-06 18:00:00",
    activityType: { typeKey: "strength_training" },
    duration: 2400,
    averageHR: 111,
    maxHR: 140,
  },
  {
    activityId: 101,
    startTimeLocal: "2026-11-03 07:00:00",
    activityType: { typeKey: "running" },
    distance: 5000,
    duration: 1800,
    averageHR: 133,
    maxHR: 145,
    elevationGain: 35,
  },
];
const daily = ["2026-11-07", "2026-11-08"];

// No network fallback. These fictional responses exercise the normal parsing code.
export function fixtureFetch(
  activities: Sample[],
  recovery: (path: string) => Response | undefined,
): FetchFn {
  return async (url, options) => {
    const { pathname, searchParams: q } = new URL(url);
    if (options.method === "POST" && pathname.endsWith("/token")) return new Response("demo-token");
    if (
      pathname === "/biometric-service/heartRateZones/v2" &&
      q.get("generateDefaults") === "false"
    )
      return Response.json([
        {
          sport: "RUNNING",
          trainingMethod: "HR_MAX",
          zone1Floor: 95,
          zone2Floor: 114,
          zone3Floor: 133,
          zone4Floor: 152,
          zone5Floor: 171,
          maxHeartRateUsed: 190,
        },
      ]);
    if (
      pathname.startsWith("/metrics-service/metrics/maxmet/daily/") &&
      q.get("sport") === "RUNNING"
    )
      return Response.json([
        { generic: { calendarDate: pathname.split("/").at(-1), vo2MaxPreciseValue: 48.6 } },
      ]);
    if (pathname.endsWith("/workouts"))
      return Response.json([
        {
          sport: "RUNNING",
          workoutName: "private-name",
          steps: [{ intensity: "WARMUP", notes: "private-note" }, { intensity: "ACTIVE" }],
        },
      ]);
    if (pathname.startsWith("/download-service/files/activity/")) {
      const run = activities.find((a) => String(a.activityId) === pathname.split("/").at(-1));
      if (run?.activityType.typeKey !== "running" || !run.distance)
        return new Response(null, { status: 404 });
      return new Response(
        demoArchive(run.duration, run.distance, run.averageHR, run.elevationGain ?? 0),
      );
    }
    if (pathname.startsWith("/activitylist-service/")) {
      if (q.get("activityType") === "strength_training") return new Response(null, { status: 400 });
      const start = Number(q.get("start"));
      const items = activities.filter((a) => {
        const date = a.startTimeLocal.slice(0, 10);
        const type = a.activityType.typeKey;
        const parent = type === "strength_training" ? "fitness_equipment" : type;
        return (
          (!q.has("activityType") || q.get("activityType") === parent) &&
          (!q.has("activitySubType") || q.get("activitySubType") === type) &&
          date >= (q.get("startDate") ?? "") &&
          date <= (q.get("endDate") ?? "9999-12-31")
        );
      });
      return Response.json(items.slice(start, start + Number(q.get("limit"))));
    }
    if (pathname.startsWith("/activity-service/activity/")) {
      const item = activities.find((a) => String(a.activityId) === pathname.split("/").at(-1));
      if (item) {
        const summary = Object.fromEntries(
          Object.entries(item).filter(([key]) => !key.startsWith("hrTimeInZone_")),
        );
        return Response.json({
          activityId: item.activityId,
          activityTypeDTO: item.activityType,
          summaryDTO: { ...summary, calories: 390 },
        });
      }
    }
    return recovery(pathname) ?? new Response(null, { status: 404 });
  };
}

export const demoFetch = fixtureFetch(samples, (pathname) => {
  if (pathname.includes("/dailysummaries"))
    return Response.json({
      data: daily.map((calendarDate, i) => ({
        calendarDate,
        heartRate: { restingValue: 50 + i },
        movement: { steps: { value: 6200 + 8000 * i } },
        bodyBattery: { minValue: 30 + i, maxValue: 89 - i },
        stress: { avgLevel: 28 + i },
      })),
    });
  if (pathname.startsWith("/hrv-service/"))
    return Response.json({
      hrvSummaries: daily.map((calendarDate, i) => ({
        calendarDate,
        lastNightAvg: 65 + i * 2,
        weeklyAvg: 66,
      })),
    });
  if (pathname.startsWith("/sleep-service/"))
    return Response.json(
      daily.map((calendarDate, i) => ({
        calendarDate,
        sleepTimeSeconds: 27000 + 1200 * i,
        sleepScores: { overall: { value: 80 + i } },
      })),
    );
});
