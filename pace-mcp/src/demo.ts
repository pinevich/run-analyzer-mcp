import type { FetchFn } from "./garmin.ts";

const samples = [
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
export const demoFetch: FetchFn = async (url, options) => {
  const { pathname, searchParams: q } = new URL(url);
  if (options.method === "POST" && pathname.endsWith("/token")) return new Response("demo-token");
  if (pathname.startsWith("/activitylist-service/")) {
    const start = Number(q.get("start"));
    const items = samples.filter((a) => {
      const date = a.startTimeLocal.slice(0, 10);
      return (
        (!q.has("activityType") || q.get("activityType") === a.activityType.typeKey) &&
        date >= (q.get("startDate") ?? "") &&
        date <= (q.get("endDate") ?? "9999-12-31")
      );
    });
    return Response.json(items.slice(start, start + Number(q.get("limit"))));
  }
  if (pathname.startsWith("/activity-service/activity/")) {
    const item = samples.find((a) => String(a.activityId) === pathname.split("/").at(-1));
    if (item)
      return Response.json({
        activityId: item.activityId,
        activityTypeDTO: item.activityType,
        summaryDTO: { ...item, calories: 390 },
      });
  }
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
  return new Response(null, { status: 404 });
};
