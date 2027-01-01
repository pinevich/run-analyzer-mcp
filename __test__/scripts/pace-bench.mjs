import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fixtureWorker } from "../fixtures/fixture-worker.ts";

const run = process.argv[2];
if (run === undefined) {
  const runs = [0, 1, 2].map((i) =>
    JSON.parse(execFileSync(process.execPath, [process.argv[1], String(i)], { encoding: "utf8" })),
  );
  const median = (key, field) => runs.map((r) => r[key][field]).sort((a, b) => a - b)[1];
  for (const key of Object.keys(runs[0]))
    console.log(key, "p50/p95 ms", median(key, 0), median(key, 1));
} else {
  const dates = Array.from({ length: 84 }, (_, i) =>
    new Date(Date.UTC(2026, 0, i + 1)).toISOString().slice(0, 10),
  );
  const activities = dates
    .map((date, i) => ({
      activityId: i + 1,
      startTimeLocal: date + " 08:00:00",
      activityType: { typeKey: "running" },
      duration: 1500,
      distance: 5000,
      averageHR: 135,
    }))
    .reverse();
  const daily = dates
    .slice(0, 28)
    .map((calendarDate) => ({ calendarDate, restingHeartRate: 52, totalSteps: 8000 }));
  const nights = daily.map(({ calendarDate }) => ({ calendarDate, sleepTimeSeconds: 27000 }));
  const hrvSummaries = daily.map(({ calendarDate }) => ({ calendarDate, lastNightAvg: 65 }));
  let reads = 0,
    exchanges = 0;
  const { worker, proof } = await fixtureWorker(async (url, init) => {
    if (init.method === "POST") {
      exchanges++;
      return new Response("fixture-token");
    }
    reads++;
    const { pathname, searchParams: q } = new URL(url);
    if (pathname.startsWith("/activitylist-service/")) {
      const start = Number(q.get("start"));
      return Response.json(activities.slice(start, start + Number(q.get("limit"))));
    }
    if (pathname.startsWith("/sleep-service/")) return Response.json(nights);
    if (pathname.startsWith("/hrv-service/")) return Response.json({ hrvSummaries });
    if (pathname.startsWith("/usersummary-service/")) return Response.json({ data: daily });
    throw Error("Unexpected fixture request");
  });
  const cases = [
    ["get_activities", { limit: 10 }, 1, (d) => d.items.length === 10 && d.items[0].id === "84"],
    [
      "get_training_summary",
      { start: dates[0], end: dates[83] },
      3,
      (d) =>
        d.periods.length === 12 &&
        d.periods.every((p) => p.sessions === 7 && p.distance_km === 35 && p.pace_s_per_km === 300),
    ],
    [
      "get_recovery",
      { start: dates[0], end: dates[27] },
      3,
      (d) =>
        d.length === 28 &&
        d.every((x) => x.hrv_ms === 65 && x.sleep_minutes === 450 && x.steps === 8000),
    ],
  ];
  const results = {};
  try {
    for (let i = 0; i < 3; i++) {
      const [name, args, count, valid] = cases[(Number(run) + i) % 3];
      const options = {
        method: "POST",
        headers: {
          Accept: "application/json, text/event-stream",
          "Content-Type": "application/json",
          "MCP-Protocol-Version": "2025-11-25",
          "Cf-Access-Jwt-Assertion": proof,
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: { name, arguments: args },
        }),
      };
      const times = [];
      for (let j = -20; j < 100; j++) {
        reads = 0;
        const start = performance.now();
        const res = await worker.dispatchFetch("https://pace-mcp.example.workers.dev/mcp", options);
        const text = await res.text();
        if (j >= 0) times.push(performance.now() - start);
        assert.equal(res.status, 200);
        const json = JSON.parse(
          text
            .split("\n")
            .find((line) => line.startsWith("data:"))
            ?.slice(5) ?? text,
        );
        assert.ok(valid(json.result.structuredContent.data));
        assert.equal(reads, count);
        assert.equal(exchanges, 1);
      }
      times.sort((a, b) => a - b);
      results[name] = [times[49], times[94]].map((n) => +n.toFixed(2));
    }
    console.log(JSON.stringify(results));
  } finally {
    await worker.dispose();
  }
}
