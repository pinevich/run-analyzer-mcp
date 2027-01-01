import { test } from "node:test";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { z } from "zod";
import { detailSchema, pageSchema } from "../src/provider.ts";
import { recoveryCoverageSchema } from "../src/context.ts";

const full = { start: "2026-08-17", end: "2026-11-08" };
const week = { ...full, start: "2026-11-02" };
const month = { ...full, start: "2026-10-12" };
const running = { ...full, sport: "running" };

test("evaluation input excludes the answer key and results table", () => {
  const questions = (...flags: string[]) =>
    execFileSync(process.execPath, ["__test__/eval/score-routes.ts", "--questions", ...flags], {
      encoding: "utf8",
    })
      .trim()
      .split("\n");
  const prompts = questions();
  const fresh = questions("--sol");
  const fit = questions("--fit");
  const confirmation = questions("--fit", "--sol");
  for (const set of [prompts, fresh, fit, confirmation]) {
    assert.equal(set.length, 30);
    assert.ok(set.every((prompt) => !prompt.includes("|") && !prompt.includes("→")));
  }
  assert.equal(new Set([...prompts, ...fresh, ...fit, ...confirmation]).size, 120);
  assert.match(prompts.at(-1)!, /No dates/);
});

test("blind probe only exposes synthetic tools and rejects transport overrides", () => {
  const run = (input: unknown) =>
    execFileSync(process.execPath, ["__test__/eval/probe.ts"], {
      input: JSON.stringify(input),
      encoding: "utf8",
      stdio: ["pipe", "pipe", "pipe"],
    });
  const query = { question: 1, name: "get_activities", arguments: { limit: 1 } };
  const result = JSON.parse(run([query]));
  assert.equal(result.source, "synthetic demo");
  assert.equal(result.data.items[0].id, "1083");
  assert.throws(() => run([{ ...query, command: "other" }]));
});

test("season: replay the synthetic answer key over MCP stdio", async (t) => {
  const client = new Client({ name: "pace-validation", version: "0.1.0" });
  t.after(() => client.close());
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: ["__test__/stdio.ts", "--season"],
      env: { HOME: "/nonexistent-pace-demo", GARMIN_PERSONAL_API_KEY: "unused-sentinel" },
    }),
  );
  const { tools } = await client.listTools();
  assert.equal(tools.length, 16);
  async function call(name: string, args: Record<string, unknown>) {
    const result = await client.callTool({ name, arguments: args });
    assert.ok(!result.isError, JSON.stringify(result.content));
    assert.doesNotMatch(
      JSON.stringify(result),
      /unused-sentinel|demo-token|latitude|longitude|description/i,
    );
    const block = result.content[0];
    assert.ok(block?.type === "text");
    assert.deepEqual(JSON.parse(block.text), result.structuredContent);
    return z
      .object({ source: z.literal("synthetic demo"), data: z.unknown() })
      .parse(result.structuredContent).data;
  }
  const summary = (args: Record<string, unknown>) => call("get_training_summary", args);
  await t.test("load uses separate recovery dates and clips incomplete weeks", async () => {
    assert.partialDeepStrictEqual(
      await call("get_training_load", {
        start: "2026-10-12",
        end: "2026-10-25",
        include_recovery: true,
      }),
      {
        weeks: [
          { distance_change_pct: null },
          { distance_change_pct: 3.13, longest_run_share_pct: 51.52 },
        ],
        longest_running_streak_days: 2,
        recovery: {
          hrv_ms: { delta: -15 },
          sleep_minutes: { delta: -60 },
          resting_hr_bpm: { delta: 8 },
        },
      },
    );
    assert.partialDeepStrictEqual(
      await call("get_training_load", { start: "2026-08-10", end: "2026-08-25" }),
      {
        weeks: [
          { distance_km: 0, longest_run_share_pct: null },
          { distance_change_pct: null },
          { calendar_days: 2, distance_change_pct: null },
        ],
        recovery: null,
      },
    );
  });
  await t.test("profile covers both activity pages; paired changes require evidence", async () => {
    assert.partialDeepStrictEqual(await call("get_running_profile", full), {
      sessions: 48,
      full_weeks: 12,
      mean_weekly_km: 29.5,
      mean_running_days_per_week: 4,
      longest_observed_run: { distance_m: 19000 },
      median_observed_run_km: 5.5,
      longest_gap_days: 1,
    });
    assert.partialDeepStrictEqual(await call("get_performance_trends", full), {
      // 18 fixed-distance sessions plus 12→14 and 13→15 km.
      similar_hr: { pairs: 20, pace_delta_s_per_km: 0, cadence_delta_spm: 0 },
    });
    assert.partialDeepStrictEqual(await call("get_performance_trends", week), {
      similar_hr: { pairs: 0, pace_delta_s_per_km: null },
    });
  });
  const list = async (args: Record<string, unknown>) =>
    pageSchema.parse(await call("get_activities", args));
  const detail = async (id: string) =>
    detailSchema.parse(await call("get_activity_details", { id }));
  await t.test("1–7: weighted pace, sports, empty and partial weeks", async () => {
    assert.deepEqual(await summary(week), {
      sport: "running",
      periods: [
        {
          ...week,
          calendar_days: 7,
          days_with_sessions: 4,
          sessions: 4,
          distance_km: 35,
          duration_s: 11775,
          pace_s_per_km: 336,
        },
      ],
    });
    const totals = [
      [24, 7980, 333],
      [25, 8325, 333],
      [26, 8670, 333],
      [27, 9015, 334],
      [28, 9360, 334],
      [29, 9705, 335],
      [30, 10050, 335],
      [31, 10395, 335],
      [32, 10740, 336],
      [33, 11085, 336],
      [34, 11430, 336],
      [35, 11775, 336],
    ];
    const result = z
      .object({
        periods: z
          .array(
            z.object({
              distance_km: z.number(),
              duration_s: z.number(),
              pace_s_per_km: z.number(),
              sessions: z.literal(4),
            }),
          )
          .length(12),
      })
      .parse(await summary(full));
    assert.deepEqual(
      result.periods.map((p) => [p.distance_km, p.duration_s, p.pace_s_per_km]),
      totals,
    );
    assert.partialDeepStrictEqual(await summary({ ...week, sport: "cycling" }), {
      periods: [{ distance_km: 20, duration_s: 3600, pace_s_per_km: null }],
    });
    assert.partialDeepStrictEqual(await summary({ ...week, sport: "strength_training" }), {
      periods: [{ distance_km: null, duration_s: 2400 }],
    });
    assert.partialDeepStrictEqual(await summary({ ...week, end: week.start }), {
      periods: [{ sessions: 0, distance_km: 0, pace_s_per_km: null }],
    });
    assert.partialDeepStrictEqual(await summary({ start: "2026-10-26", end: "2026-11-03" }), {
      periods: [{ distance_km: 34 }, { distance_km: 5, calendar_days: 2 }],
    });
  });
  await t.test("8–15: follow-up IDs, details and a full page plus continuation", async () => {
    const latest = await list({ sport: "running", limit: 2 });
    assert.deepEqual(
      latest.items.map((a) => a.id),
      ["1083", "1081"],
    );
    assert.equal((await detail(latest.items[0]!.id)).avg_running_cadence_spm, 170);
    assert.equal((await list({ sport: "cycling", limit: 1 })).items[0]?.id, "1082");
    assert.equal((await detail("1081")).ascent_m, 50);
    assert.equal((await detail("1080")).max_hr_bpm, 180);
    assert.deepEqual(
      (await list({ ...week, sport: "strength_training" })).items.map((a) => a.id),
      ["1079"],
    );
    const first = await list({ ...running, limit: 40 });
    assert.equal(first.next_offset, 40);
    const last = await list({ ...running, limit: 40, offset: first.next_offset });
    assert.equal(last.next_offset, null);
    assert.deepEqual([first.items.length, last.items.length], [40, 8]);
    const all = [...first.items, ...last.items];
    assert.equal(new Set(all.map((a) => a.id)).size, 48);
    assert.equal(
      all.reduce((m, a) => m + a.distance_m!, 0),
      354000,
    );
  });
  await t.test("16–21: missing sync, partial records and true zeroes", async () => {
    const days = recoveryCoverageSchema.parse(await call("get_recovery", month));
    assert.equal(days.length, 28);
    const day = (date: string) => days.find((d) => d.date === date)!;
    assert.equal(day("2026-11-08").sleep_minutes, 450);
    assert.equal(day(week.start).steps, 0);
    assert.equal(day(week.start).stress_avg, 0);
    assert.equal(day("2026-11-04").resting_hr_bpm, null);
    assert.equal(day("2026-11-05").hrv_ms, null);
    assert.equal(day("2026-11-05").sleep_minutes, 435);
    assert.partialDeepStrictEqual(day("2026-10-20"), { battery_low: 20, battery_high: 58 });
  });
  await t.test("22–26: weekly means and per-metric sample counts", async () => {
    assert.partialDeepStrictEqual(await call("get_trends", month), {
      periods: [
        ["2026-10-12", "2026-10-18", 63, 7, 435, 7, 50, 24],
        ["2026-10-19", "2026-10-25", 48, 7, 375, 7, 58, 42],
        ["2026-10-26", "2026-11-01", 58, 7, 435, 7, 50, 24],
        ["2026-11-02", "2026-11-08", 68.2, 5, 435.83, 6, 50, 20],
      ].map(([start, end, hrv, n, sleep, days, hr, stress]) => ({
        start,
        end,
        calendar_days: 7,
        hrv_ms: { mean: hrv, days: n },
        sleep_minutes: { mean: sleep, days },
        resting_hr_bpm: { mean: hr, days },
        stress_avg: { mean: stress, days },
      })),
    });
  });
  await t.test(
    "Monday alignment clips edges; missing readings warn and measured zeros count",
    async () => {
      assert.partialDeepStrictEqual(
        await summary({ start: "2026-10-31", end: "2026-11-03", alignment: "monday" }),
        {
          periods: [
            { calendar_days: 2, distance_km: 18 },
            { calendar_days: 2, distance_km: 5 },
          ],
        },
      );
      const response = await client.callTool({ name: "get_trends", arguments: week });
      assert.partialDeepStrictEqual(response.structuredContent, {
        partial: true,
        warnings: [{ code: "missing_reading" }],
        data: { periods: [{ steps: { days: 6 }, battery_high: { days: 6 } }] },
      });
    },
  );
  await t.test("reject invalid arguments, excessive windows and owner overrides", async () => {
    for (const [name, args] of [
      ["get_activity_details", { id: "999999" }],
      ["get_activities", { owner: "another-runner" }],
      ["get_recovery", { ...week, start: "2026-02-30" }],
      ["get_recovery", { ...month, start: "2026-10-11" }],
      ["get_training_summary", { ...full, start: "2026-08-16" }],
      ["get_trends", { start: week.end, end: week.start }],
    ] as const) {
      const result = await client.callTool({ name, arguments: args });
      assert.equal(result.isError, true);
      assert.doesNotMatch(JSON.stringify(result), /unused-sentinel|demo-token|another-runner/);
    }
  });
});
