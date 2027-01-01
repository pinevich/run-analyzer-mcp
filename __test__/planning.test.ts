import assert from "node:assert/strict";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

test("synthetic planning conversations over MCP", async (t) => {
  const client = new Client({ name: "planning-evaluation", version: "1" });
  t.after(() => client.close());
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: ["__test__/stdio.ts", "--planning"],
      env: { HOME: "/nonexistent-pace-demo" },
    }),
  );
  await client.listTools();
  async function call(name: string, args: Record<string, unknown>, expected: object) {
    const result = await client.callTool({ name, arguments: args });
    assert.ok(!result.isError, JSON.stringify(result.content));
    assert.doesNotMatch(
      JSON.stringify(result),
      /private-note|private-name|latitude|longitude|demo-token/,
    );
    assert.partialDeepStrictEqual(result.structuredContent, {
      source: "synthetic demo",
      ...expected,
    });
  }
  const base = { start: "2026-08-17", end: "2026-09-13" };
  await t.test("maintenance: stable frequency and distance", () =>
    call("get_running_profile", base, {
      data: {
        full_weeks: 4,
        weeks_with_runs: 4,
        mean_running_days_per_week: 2,
        mean_weekly_km: 10,
      },
    }),
  );
  await t.test("same HR: 15 seconds faster per km", () =>
    call("get_performance_trends", base, {
      data: {
        similar_hr: {
          pairs: 4,
          pace_delta_s_per_km: -15,
          hr_delta_bpm: 0,
          efficiency_delta_m_per_beat: 0.05,
        },
        similar_pace: { pairs: 0, hr_delta_bpm: null },
      },
    }),
  );
  await t.test("return after three weeks without recorded runs", () =>
    call(
      "get_running_profile",
      { ...base, end: "2026-10-05" },
      { data: { longest_gap_days: 21, sessions: 9 } },
    ),
  );
  await t.test("10K: find the run and distinguish workout roles from timed laps", async () => {
    const date = "2026-10-15";
    await call(
      "get_activities",
      { start: date, end: date, sport: "running" },
      { data: { items: [{ id: "2059", distance_m: 10000 }] } },
    );
    await call(
      "get_activity_workout",
      { id: "2059" },
      { data: [{ step_roles: ["ACTIVE", "RECOVERY"] }] },
    );
    await call(
      "get_running_dynamics",
      { id: "2059" },
      {
        data: {
          speed_cv_pct: 20,
          efficiency_change_pct: -3.92,
          labeled_laps: [
            { label: "interval", distance_m: 1200, avg_hr_bpm: 165 },
            { label: "recovery", distance_m: 800, avg_hr_bpm: 135 },
          ],
        },
      },
    );
  });
  await t.test("half marathon: longest recorded run and benchmark candidate", () =>
    call(
      "get_running_profile",
      { ...base, end: "2026-10-25" },
      {
        data: {
          longest_observed_run: { id: "2069", distance_m: 18000 },
          benchmark_candidates: [{ id: "2059", duration_s: 3000 }],
        },
      },
    ),
  );
  await t.test("long-run drift at constant speed", () =>
    call(
      "get_running_dynamics",
      { id: "2069" },
      {
        data: {
          first_half: { avg_hr_bpm: 135 },
          second_half: { avg_hr_bpm: 150 },
          speed_cv_pct: 0,
          efficiency_change_pct: -10,
        },
      },
    ),
  );
  await t.test("rising volume and declining recovery", () =>
    call(
      "get_training_load",
      { start: "2026-10-12", end: "2026-10-25", include_recovery: true },
      {
        data: {
          weeks: [{ distance_km: 10 }, { distance_km: 18, distance_change_pct: 80 }],
          recovery: { hrv_ms: { delta: -15 }, sleep_minutes: { delta: -60 } },
        },
      },
    ),
  );
  await t.test("sparse HR cannot support drift", () =>
    call(
      "get_running_dynamics",
      { id: "2049" },
      {
        partial: true,
        data: {
          first_half: { hr_covered_s: 300 },
          second_half: { hr_covered_s: 0, avg_hr_bpm: null },
          efficiency_change_pct: null,
        },
      },
    ),
  );
});
