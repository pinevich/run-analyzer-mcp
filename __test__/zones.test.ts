import assert from "node:assert/strict";
import { test } from "node:test";
import { garmin } from "../src/garmin.ts";
import { GarminPersonalProvider } from "../src/garmin-provider.ts";
import { detailSchema, type Warn } from "../src/provider.ts";
import { Pace } from "../src/sdk.ts";
import { activityDetails } from "../src/zones.ts";

const id = "9007199254740993";
const activityType = { typeKey: "trail_running" };
const startTimeLocal = "2026-12-31T23:55:00-08:00";
const run = {
  activityId: id,
  activityType,
  startTimeLocal,
  duration: 120,
  hrTimeInZone_1: 0,
  hrTimeInZone_2: 30.5,
  hrTimeInZone_3: 20,
  hrTimeInZone_4: 10,
  hrTimeInZone_5: 0,
};
const detail = {
  activityId: id,
  activityTypeDTO: activityType,
  summaryDTO: { startTimeLocal, duration: 100 },
};

test("SDK list accounts for complete zone times and preserves gaps, zeros and non-runs", async () => {
  const rows = [
    run,
    { ...run, hrTimeInZone_3: -1 },
    { ...run, duration: 60 },
    { ...run, duration: null },
    { ...run, hrTimeInZone_2: 0, hrTimeInZone_3: 0, hrTimeInZone_4: 0 },
    { ...run, activityType: { typeKey: "cycling" } },
  ].map((row, i) => ({ ...row, activityId: i + 1 }));
  const pace = new Pace({
    apiKey: "synthetic",
    fetch: async (_, init) =>
      init.method === "POST" ? new Response("token") : Response.json(rows),
  });
  const {
    data: { items },
    partial,
  } = await pace.activities.list();
  assert.equal(partial, true);
  assert.deepEqual(
    items.map((a) => [a.hr_zone_total_s, a.hr_zone_unaccounted_s, a.hr_zone_coverage_pct]),
    [
      [60.5, 59.5, 50.42],
      [null, null, null],
      [null, null, null],
      [60.5, null, null],
      [0, 120, 0],
      [undefined, undefined, undefined],
    ],
  );
  assert.deepEqual(items[1]?.hr_zone_seconds, [0, 30.5, null, 10, 0]);
  assert.deepEqual(items[2]?.hr_zone_seconds, [null, null, null, null, null]);
  assert.ok(!("hr_zone_seconds" in items[5]!));
});

test("detail enrichment is opt-in, matches exact string IDs and uses the detail duration", async () => {
  const queries: unknown[] = [];
  const provider = new GarminPersonalProvider(async (path, query) => {
    if (path.startsWith("/activity-service/")) return detail;
    queries.push(query);
    if (queries.length === 1)
      return Array.from({ length: 40 }, (_, i) => ({
        ...run,
        activityId: i || "9007199254740992",
        hrTimeInZone_2: 1,
      }));
    return [{ ...run, description: "private" }];
  });
  const warn: Warn = (w) => assert.fail(w.message);
  const plain = await activityDetails(provider, id, false, warn);
  assert.ok(!("hr_zone_seconds" in plain));
  assert.equal(queries.length, 0);
  const result = detailSchema.parse(await activityDetails(provider, id, true, warn));
  assert.deepEqual(
    queries,
    [0, 40].map((start) => ({
      start,
      limit: 40,
      startDate: "2026-12-31",
      endDate: "2026-12-31",
      activityType: "running",
    })),
  );
  assert.deepEqual(result, {
    ...plain,
    hr_zone_seconds: [0, 30.5, 20, 10, 0],
    hr_zone_total_s: 60.5,
    hr_zone_unaccounted_s: 39.5,
    hr_zone_coverage_pct: 60.5,
  });
});

test("missing local date, other sports, unrelated runs and ambiguous matches never lend zone times", async () => {
  for (const [record, rows, expected] of [
    [{ ...detail, summaryDTO: {} }, [run], 0],
    [{ ...detail, activityTypeDTO: { typeKey: "cycling" } }, [run], 0],
    [detail, [{ ...run, activityId: 2 }], 1],
    [detail, [{ ...run, startTimeLocal: "2027-01-01 00:00:00" }], 1],
    [detail, [run, run], 1],
  ] as const) {
    let pages = 0;
    const provider = new GarminPersonalProvider(async (path) => {
      if (path.startsWith("/activity-service/")) return record;
      pages++;
      return rows;
    });
    const warnings: unknown[] = [];
    const result = await activityDetails(provider, id, true, (w) => warnings.push(w));
    assert.equal(warnings.length, 1);
    assert.equal(pages, expected);
    assert.equal(result.hr_zone_seconds, undefined);
  }
});

test("zone pagination stops on repeated pages and at the lookup bound", async () => {
  for (const repeat of [true, false]) {
    let pages = 0;
    const provider = new GarminPersonalProvider(async (path) => {
      if (path.startsWith("/activity-service/")) return detail;
      pages++;
      return Array.from({ length: 40 }, (_, i) => ({
        activityId: (repeat ? 0 : pages * 40) + i + 1,
      }));
    });
    const warnings: string[] = [];
    const result = await activityDetails(provider, id, true, (w) => warnings.push(w.message));
    assert.equal(result.id, id);
    assert.equal(pages, repeat ? 2 : 3);
    assert.match(warnings[0]!, repeat ? /stalled/ : /limit/);
  }
});

test("optional lookup shares the GET retry and preserves cooldown; denied access stays fatal", async () => {
  for (const status of [504, 429, 403]) {
    let reads = 0;
    const provider = new GarminPersonalProvider(
      garmin("synthetic", async (_, init) => {
        if (init.method === "POST") return new Response("token");
        reads++;
        if (status === 504 && reads === 1) return new Response(null, { status });
        if (reads === (status === 504 ? 2 : 1)) return Response.json(detail);
        return new Response(null, {
          status,
          headers: status === 429 ? { "Retry-After": "75" } : {},
        });
      }),
    );
    const warnings: Parameters<Warn>[0][] = [];
    const request = activityDetails(provider, id, true, (w) => warnings.push(w));
    if (status === 403) await assert.rejects(request, { code: "access_denied" });
    else {
      assert.equal((await request).duration_s, 100);
      assert.equal(warnings[0]?.code, status === 429 ? "rate_limited" : "unavailable");
      assert.equal(warnings[0]?.retry_after_seconds, status === 429 ? 75 : null);
    }
    assert.equal(reads, status === 504 ? 3 : 2);
  }
});
