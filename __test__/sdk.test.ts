import { test } from "node:test";
import assert from "node:assert/strict";
import { RunAnalyzer, RunAnalyzerError } from "../src/sdk.ts";
import { demoFetch } from "./fixtures/demo.ts";

test("SDK validates requests and requires FIT consent before any network access", async () => {
  let calls = 0;
  const pace = new RunAnalyzer({
    apiKey: "synthetic",
    fetch: async () => {
      calls++;
      throw Error("private");
    },
  });
  await assert.rejects(pace.activities.list({ limit: 41 }), RunAnalyzerError);
  await assert.rejects(pace.activities.details({ id: "../x" }), RunAnalyzerError);
  await assert.rejects(pace.activities.splits({ id: "103" }), { code: "disabled" });
  assert.equal(calls, 0);
  assert.doesNotMatch(JSON.stringify(pace), /synthetic/);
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
