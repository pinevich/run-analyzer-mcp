import { test } from "node:test";
import assert from "node:assert/strict";
import { RunAnalyzer, RunAnalyzerError } from "../src/sdk.ts";
import { demoFetch } from "./fixtures/demo.ts";
import { seasonFetch } from "./fixtures/season.ts";

test("optional thresholds, display precision and a middle-day run", async () => {
  const client = new RunAnalyzer({
    apiKey: "synthetic",
    fetch: async (url, init) => {
      if (init.method === "POST") return new Response("token");
      const run = {
        activityId: 103,
        startTimeLocal: "2026-12-30 09:00:00",
        activityType: { typeKey: "running" },
        distance: 7007.56982421875,
        duration: 2400,
        averageHR: 142,
        maxHR: 160,
        elevationGain: 10,
        averageRunCadence: 170,
        hrTimeInZone_1: 0,
        hrTimeInZone_2: 2400,
        hrTimeInZone_3: 0,
        hrTimeInZone_4: 0,
        hrTimeInZone_5: 0,
      };
      return Response.json(
        url.includes("activitylist-service")
          ? [run]
          : {
              ...run,
              summaryDTO: {
                ...run,
                groundContactTime: 303.79998779296875,
                trainingEffect: 3.299999952316284,
              },
            },
      );
    },
  });
  const range = { start: "2026-12-29", end: "2026-12-31" };
  const page = await client.activities.list({ limit: 1 });
  assert.equal(page.partial, false);
  assert.deepEqual(page.warnings, []);
  assert.equal(page.data.items[0]?.distance_m, 7007.57);
  assert.partialDeepStrictEqual((await client.activities.details({ id: "103" })).data, {
    ground_contact_ms: 303.8,
    aerobic_training_effect: 3.3,
  });
  assert.equal((await client.training.threshold(range)).partial, true);
  assert.partialDeepStrictEqual((await client.training.performance(range)).data, {
    sessions: 1,
    eligible_sessions: 0,
    similar_hr: { pairs: 0 },
    similar_pace: { pairs: 0 },
  });
});

test("unknown workout steps retain their positions without exposing notes", async () => {
  const client = new RunAnalyzer({
    apiKey: "synthetic",
    fetch: async (_, init) =>
      init.method === "POST"
        ? new Response("token")
        : Response.json([
            {
              sport: "RUNNING",
              steps: [
                { intensity: "WARMUP" },
                null,
                { intensity: "private-note" },
                { intensity: "COOLDOWN" },
              ],
            },
          ]),
  });
  const result = await client.activities.workout({ id: "100" });
  assert.deepEqual(result.data, [{ step_roles: ["WARMUP", null, null, "COOLDOWN"] }]);
  assert.equal(result.partial, true);
  assert.match(result.warnings[0]!.message, /positions 2, 3/);
  assert.doesNotMatch(JSON.stringify(result), /private-note/);
});

test("timeline defaults to minutes and only reports requested metrics and coverage", async () => {
  const client = new RunAnalyzer({ apiKey: "synthetic", enableFit: true, fetch: seasonFetch() });
  const args = { id: "1083", end_s: 120 };
  const full = await client.activities.timeline(args);
  assert.equal(full.data.interval_seconds, 60);
  assert.equal(full.data.windows.length, 2);
  const selected = await client.activities.timeline({ ...args, fields: ["pace", "hr"] });
  assert.deepEqual(
    selected.data.windows,
    full.data.windows.map(
      ({
        timer_s,
        covered_s,
        start_s,
        end_s,
        paused_s,
        pace_s_per_km,
        avg_hr_bpm,
        hr_covered_s,
      }) => ({
        timer_s,
        covered_s,
        start_s,
        end_s,
        paused_s,
        pace_s_per_km,
        avg_hr_bpm,
        hr_covered_s,
      }),
    ),
  );
  assert.equal(selected.partial, false);
  const power = await client.activities.timeline({ ...args, fields: ["power"] });
  assert.equal(power.data.windows[0]?.avg_power_w, null);
  assert.equal(power.partial, true);
  assert.equal(power.warnings.length, 1);
});

test("long timeline keeps requested resolution and marks continuation without another download", async () => {
  let files = 0;
  const send = seasonFetch();
  const client = new RunAnalyzer({
    apiKey: "synthetic",
    enableFit: true,
    fetch: (url, init) => {
      if (url.includes("/download-service/")) files++;
      return send(url, init);
    },
  });
  const query = { id: "1083", interval_seconds: 10, fields: ["hr" as const] };
  const page = await client.activities.timeline(query);
  assert.equal(page.partial, true);
  assert.equal(page.data.windows.length, 360);
  assert.equal(page.data.next_start_s, 3600);
  assert.ok(page.warnings.some((w) => w.code === "page_limit"));
  assert.equal(files, 1);
  const tail = await client.activities.timeline({ ...query, start_s: page.data.next_start_s });
  assert.equal(tail.data.windows[0]?.start_s, 3600);
  assert.equal(tail.data.windows[0]?.avg_hr_bpm, 145);
  assert.equal(tail.data.windows[0]?.pace_s_per_km, undefined);
  assert.equal(tail.data.windows.at(-1)?.end_s, 6555);
  assert.equal(tail.data.next_start_s, undefined);
  assert.equal(files, 2);
});

test("load preserves verified runs if optional recovery fails; authorization stays fatal", async () => {
  for (const status of [504, 403]) {
    const client = new RunAnalyzer({
      apiKey: "synthetic",
      fetch: async (url, init) =>
        init.method === "POST" || url.includes("/activitylist-service/")
          ? demoFetch(url, init)
          : new Response("private", { status, headers: { "Retry-After": "120" } }),
    });
    const call = client.training.load({
      start: "2026-10-26",
      end: "2026-11-08",
      include_recovery: true,
    });
    if (status === 403) await assert.rejects(call, { code: "access_denied" });
    else {
      const result = await call;
      assert.equal(result.partial, true);
      assert.equal(result.data.weeks[1]?.distance_km, 15);
      assert.equal(result.data.recovery, null);
      assert.ok(result.warnings.some((w) => w.retry_after_seconds === 120));
      assert.doesNotMatch(JSON.stringify(result), /private/);
    }
  }
});

test("SDK validates requests and requires FIT consent before any network access", async () => {
  let calls = 0;
  const pace = new RunAnalyzer({
    apiKey: "synthetic",
    fetch: async () => {
      calls++;
      throw Error("private");
    },
  });
  await assert.rejects(
    pace.activities.list({ limit: 41 }),
    (e: unknown) =>
      e instanceof RunAnalyzerError &&
      e.code === "invalid_argument" &&
      /limit:.*1 to 40.*next_offset/.test(e.message),
  );
  await assert.rejects(pace.activities.details({ id: "../x" }), RunAnalyzerError);
  await assert.rejects(pace.activities.splits({ id: "103" }), { code: "disabled" });
  await assert.rejects(pace.activities.pauses({ id: "103" }), { code: "disabled" });
  assert.equal(calls, 0);
  assert.doesNotMatch(JSON.stringify(pace), /synthetic/);
});

test("feedback: optional exact-ID enrichment, independent threshold dates and current-day flags", async () => {
  const send = seasonFetch(true);
  let reads = 0;
  const pace = new RunAnalyzer({
    apiKey: "synthetic",
    enableFit: true,
    fetch: (url, init) => {
      if (init.method === "GET") reads++;
      return send(url, init);
    },
  });
  const run = { id: "1083" };
  const plain = await pace.activities.details(run);
  assert.equal(plain.data.hr_zone_seconds, undefined);
  assert.equal(plain.data.threshold_hr_bpm, null);
  assert.equal(reads, 1);
  const enriched = await pace.activities.details({ ...run, include_hr_zones: true });
  assert.equal(reads, 3);
  assert.partialDeepStrictEqual(enriched.data, {
    hr_zone_total_s: 6480,
    hr_zone_unaccounted_s: 75,
    hr_zone_coverage_pct: 98.86,
  });
  const latest = await pace.training.threshold({ start: "2026-11-01", end: "2026-11-08" });
  assert.equal(reads, 4);
  assert.partialDeepStrictEqual(latest.data, {
    threshold_hr_bpm: { value: 166, date: "2026-11-05" },
    threshold_pace_s_per_km: { value: 250, activity_id: "1080" },
  });
  assert.deepEqual((await pace.activities.pauses(run)).data.pauses, []);
  const today = "2026-11-04";
  const recovery = await pace.recovery.daily({ start: today, end: today, today_local: today });
  assert.deepEqual(recovery.data[0]?.coverage, {
    daily: "missing",
    sleep: "missing",
    hrv: "missing",
    possibly_ongoing: true,
  });
});

test("SDK uses one account cache, preserves warnings and supports optional FIT", async () => {
  let tokens = 0;
  const pace = new RunAnalyzer({
    apiKey: "synthetic",
    enableFit: true,
    fetch: (url, init) => {
      if (init.method === "POST") tokens++;
      return demoFetch(url, init);
    },
  });
  const page = await pace.activities.list({ sport: "running" });
  assert.equal(page.data.items.length, 2);
  const run = { id: page.data.items[0]!.id };
  assert.equal((await pace.activities.details(run)).data.distance_m, 10000);
  assert.equal((await pace.activities.splits(run)).data.splits.length, 10);
  const missing = await pace.recovery.daily({ start: "2026-01-01", end: "2026-01-01" });
  assert.ok(missing.partial && missing.warnings.length);
  assert.equal(tokens, 1);
});
