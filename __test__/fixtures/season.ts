import { fixtureFetch, type Sample } from "./demo.ts";

// Fictional Monday–Sunday weeks, 17 August through 8 November 2026. No network access.
export function seasonFetch(feedback = false) {
  const activities: Sample[] = [];
  const summaries: Record<string, string | number>[] = [];
  const nights: { calendarDate: string; sleepTimeSeconds: number }[] = [];
  const hrvSummaries: { calendarDate: string; lastNightAvg: number }[] = [];
  const hrvBase = [57, 58, 59, 60, 61, 62, 63, 64, 60, 45, 55, 65];
  for (let i = 0; i < 84; i++) {
    const week = Math.floor(i / 7);
    const day = i % 7;
    const calendarDate = new Date(Date.UTC(2026, 7, 17 + i)).toISOString().slice(0, 10);
    function session(typeKey: string, km: number | null, duration: number, averageHR: number) {
      activities.push({
        activityId: 1000 + i,
        startTimeLocal: calendarDate + " 07:00:00",
        activityType: { typeKey },
        ...(km !== null && { distance: km * 1000 }),
        duration,
        averageHR,
        // Separate feedback scenario: only the list endpoint supplies zone time.
        ...(feedback &&
          i === 83 && {
            hrTimeInZone_1: 300,
            hrTimeInZone_2: 1200,
            hrTimeInZone_3: 4600,
            hrTimeInZone_4: 375,
            hrTimeInZone_5: 5,
          }),
        ...(feedback &&
          i === 80 && {
            lactateThresholdBpm: 166,
            getlactateThresholdSpeed: 0.4,
            lactateThresholdHeartRate: 166,
            lactateThresholdSpeed: 4,
          }),
        maxHR: averageHR + 15,
        ...(typeKey === "running" && { averageRunCadence: 170, elevationGain: 50 }),
      });
    }
    // Mondays are planned rest. Increase only the Sunday long run.
    switch (day) {
      case 1:
        session("running", 5, 1800, 130);
        break; // Easy
      case 2:
        session("strength_training", null, 2400, 110);
        break;
      case 3:
        session("running", 5, 1500, 165);
        break; // Intervals
      case 4:
        session("running", 6, 1920, 155);
        break; // Tempo
      case 5:
        session("cycling", 20, 3600, 120);
        break;
      case 6:
        session("running", 8 + week, (8 + week) * 345, 145);
        break;
    }

    // A missing daily sync can coexist with a recorded session.
    if (calendarDate === "2026-11-04") continue;
    const dip = week === 9;
    const zero = calendarDate === "2026-11-02";
    summaries.push({
      calendarDate,
      restingHeartRate: dip ? 58 : 50,
      totalSteps: zero ? 0 : 6000 + day * 1000,
      averageStressLevel: zero ? 0 : dip ? 42 : 24,
      bodyBatteryHighestValue: dip ? 58 : 90,
      bodyBatteryLowestValue: 20,
    });
    nights.push({ calendarDate, sleepTimeSeconds: ((dip ? 360 : 420) + 5 * day) * 60 });
    if (calendarDate !== "2026-11-05")
      hrvSummaries.push({ calendarDate, lastNightAvg: hrvBase[week]! + day });
  }
  activities.reverse();
  return fixtureFetch(activities, (path) => {
    if (path.includes("/dailysummaries")) return Response.json({ data: summaries });
    if (path.startsWith("/sleep-service/")) return Response.json(nights);
    if (path.startsWith("/hrv-service/")) return Response.json({ hrvSummaries });
  });
}
