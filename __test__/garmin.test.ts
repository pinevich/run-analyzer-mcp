import { test } from "node:test";
import assert from "node:assert/strict";
import { garmin } from "../src/garmin.ts";
import { GarminPersonalProvider } from "../src/garmin-provider.ts";
import { recovery, training } from "../src/analytics.ts";
import { trends } from "../src/metrics.ts";

test("token 504 Retry-After blocks a second exchange until the service recovers", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  const cache = {};
  let exchanges = 0;
  const make = () =>
    garmin(
      "synthetic",
      async (_, init) => {
        if (init.method === "POST")
          return ++exchanges === 1
            ? new Response(null, { status: 504, headers: { "Retry-After": "120" } })
            : new Response("token");
        return Response.json([]);
      },
      cache,
    );
  await assert.rejects(make()("/activity-service/x"), { code: "unavailable", retryAfter: 120 });
  t.mock.timers.tick(119000);
  await assert.rejects(make()("/activity-service/y"), { code: "unavailable", retryAfter: 1 });
  assert.equal(exchanges, 1);
  t.mock.timers.tick(1000);
  assert.deepEqual(await make()("/activity-service/x"), []);
  assert.equal(exchanges, 2);
});

test("GET transport failures consume one shared retry; manual checks never replay", async () => {
  for (const retry of [true, false]) {
    let gets = 0;
    const get = garmin(
      "synthetic",
      async (_, init) => {
        if (init.method === "POST") return new Response("token");
        if (++gets === 1) throw new DOMException("sensitive", "TimeoutError");
        if (gets === 2) return Response.json([]);
        throw new TypeError("private");
      },
      {},
      retry,
    );
    if (retry) {
      assert.deepEqual(await get("/download"), []);
      await assert.rejects(get("/another"), { code: "unavailable" });
      assert.equal(gets, 3);
    } else {
      await assert.rejects(get("/download"), { code: "timeout" });
      assert.equal(gets, 1);
    }
  }
});

test("one transient retry shared across concurrent GETs, never token POST or manual verification", async () => {
  let reads = 0;
  const get = garmin("test", async (_, init) => {
    if (init.method === "POST") return new Response("token");
    return ++reads <= 3 ? new Response("private", { status: 504 }) : Response.json([]);
  });
  const results = await Promise.allSettled(["a", "b", "c"].map((path) => get("/" + path)));
  assert.equal(reads, 4);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  for (const [method, retry] of [
    ["POST", true],
    ["GET", false],
  ] as const) {
    let calls = 0;
    const once = garmin(
      "test",
      async (_, init) => {
        if (init.method !== method) return new Response("token");
        calls++;
        return new Response(null, { status: 502 });
      },
      {},
      retry,
    );
    await assert.rejects(once("/a"), { code: "unavailable" });
    assert.equal(calls, 1);
  }
});

test("429 cooldown survives a new tool call on the same cache; date and delta headers are honored", async () => {
  for (const wait of ["90", new Date(Date.now() + 90000).toUTCString()]) {
    let hits = 0;
    const cache = {};
    const make = () =>
      garmin(
        "test",
        async () => {
          hits++;
          return new Response("private", { status: 429, headers: { "Retry-After": wait } });
        },
        cache,
      );
    for (let i = 0; i < 2; i++)
      await assert.rejects(
        make()("/a"),
        (e: { code: string; retryAfter: number }) =>
          e.code === "rate_limited" && e.retryAfter > 80 && e.retryAfter <= 90,
      );
    assert.equal(hits, 1);
  }
});

test("a failed second page prevents totals and a Retry-After suppresses transient retries", async () => {
  let reads = 0;
  const get = garmin("test", async (_, init) => {
    if (init.method === "POST") return new Response("token");
    if (++reads === 1)
      return Response.json(
        Array.from({ length: 40 }, (_, i) => ({
          activityId: i + 1,
          startTimeLocal: "2026-11-01 09:00:00",
          distance: 100,
        })),
      );
    return new Response(null, { status: 503, headers: { "Retry-After": "60" } });
  });
  await assert.rejects(
    training(new GarminPersonalProvider(get), {
      start: "2026-11-01",
      end: "2026-11-01",
      sport: "running",
    }),
    { code: "unavailable", retryAfter: 60 },
  );
  assert.equal(reads, 2);
});

test("concurrent reads share one exchange and correctly encode range and authorization", async () => {
  const requests: { url: URL; auth: string | null; method: string | undefined }[] = [];
  const get = garmin("test-key", async (url, init) => {
    requests.push({
      url: new URL(url),
      auth: new Headers(init.headers).get("authorization"),
      method: init.method,
    });
    if (init.method === "POST") return new Response("  token1\n");
    return Response.json([]);
  });
  const args = { start: "2026-11-01", end: "2026-11-07", sport: "running", offset: 0, limit: 10 };
  const provider = new GarminPersonalProvider(get);
  await Promise.all([provider.listActivities(args), provider.listActivities(args)]);
  await provider.listActivities(args);
  assert.equal(requests.length, 4);
  assert.equal(
    requests[0]?.url.href,
    "https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token",
  );
  assert.equal(requests[0]?.auth, "ApiKey test-key");
  for (const req of requests.slice(1)) {
    assert.equal(req.auth, "Bearer token1");
    assert.equal(req.method, "GET");
    assert.equal(req.url.pathname, "/activitylist-service/activities/search/activities");
    assert.deepEqual(Object.fromEntries(req.url.searchParams), {
      start: "0",
      limit: "10",
      startDate: args.start,
      endDate: args.end,
      activityType: "running",
    });
  }
});

test("stale token is exchanged once after 401, empty data is supported", async () => {
  let exchanges = 0;
  const get = garmin("k", async (_, init) => {
    if (init.method === "POST") return new Response("b" + ++exchanges);
    return new Response(null, {
      status: new Headers(init.headers).get("Authorization") === "Bearer b1" ? 401 : 204,
    });
  });
  assert.equal(await get("/test"), null);
  assert.equal(exchanges, 2);
});

test("secrets and upstream bodies never appear in rate-limit or network errors", async () => {
  const key = "test-private";
  let calls = 0;
  const get = garmin(key, async (_, init) => {
    if (init.method === "POST") return new Response("secret-token");
    calls++;
    return new Response(key, { status: 429 });
  });
  await assert.rejects(get("/test"), {
    message: "Garmin rate limit reached. Retry after 60 seconds.",
    retryAfter: 60,
  });
  assert.equal(calls, 1);
  const bad = garmin(key, async () => {
    throw Error(key);
  });
  await assert.rejects(bad("/test"), { message: "Garmin could not be reached. Try again later." });
});

test("only selected fields are returned for nested activity details", async () => {
  const data = await new GarminPersonalProvider(async () => ({
    activityId: 44,
    activityTypeDTO: { typeKey: "running" },
    ownerDisplayName: "private",
    activityName: "private",
    locationName: "private",
    description: "private",
    summaryDTO: {
      averageHR: 141,
      startLatitude: 50.1234,
      startLongitude: 51.1234,
      distance: 5000,
      duration: 1600,
      calories: 381,
      averageRunCadence: 170,
    },
  })).getActivity("44");
  assert.equal(data.avg_hr_bpm, 141);
  assert.equal(data.pace_s_per_km, 320);
  assert.equal(data.avg_running_cadence_spm, 170);
  assert.doesNotMatch(JSON.stringify(data), /private|latitude|longitude|\.1234/i);
});

test("recovery joins by calendar date, not order. Missing values stay null, zero steps count", async () => {
  const start = "2026-11-01",
    end = "2026-11-03";
  const get = async (path: string) => {
    if (path.startsWith("/hrv-service/"))
      return {
        hrvSummaries: [
          { calendarDate: end, lastNightAvg: 59 },
          { calendarDate: start, lastNightAvg: 61 },
        ],
      };
    if (path.startsWith("/sleep-service/")) return [{ calendarDate: end, sleepTimeSeconds: 27000 }];
    return {
      data: [
        {
          calendarDate: start,
          stress: { avgLevel: -1 },
          movement: { steps: { value: 0 } },
          heartRate: { restingValue: 44 },
        },
      ],
    };
  };
  const days = await recovery(new GarminPersonalProvider(get), { start, end });
  assert.equal(days[0]?.resting_hr_bpm, 44);
  assert.equal(days[0]?.steps, 0);
  assert.equal(days[0]?.stress_avg, null);
  assert.equal(days[1]?.hrv_ms, null);
  assert.equal(days[2]?.sleep_minutes, 450);
  const weekly = trends(days);
  assert.deepEqual(weekly.periods[0]?.hrv_ms, { mean: 60, days: 2 });
  assert.deepEqual(weekly.periods[0]?.sleep_minutes, { mean: 450, days: 1 });
});

test("training paginates, deduplicates, preserves empty weeks and never guesses missing distances", async () => {
  const rows = Array.from({ length: 40 }, (_, i) => ({
    activityId: i + 1,
    startTimeLocal: "2026-12-28 10:00:00",
    distance: 500,
    duration: 150,
  }));
  const result = await training(
    new GarminPersonalProvider(async (_, q) =>
      q?.start === 0
        ? rows
        : [rows[0], { activityId: 41, startTimeLocal: "2027-01-11 13:00:00", duration: 200 }],
    ),
    { start: "2026-12-28", end: "2027-01-11", sport: "running" },
  );
  assert.deepEqual(
    result.periods.map((p) => [p.sessions, p.distance_km]),
    [
      [40, 20],
      [0, 0],
      [1, null],
    ],
  );
  assert.equal(result.periods[0]?.pace_s_per_km, 300);
  assert.equal(result.periods[2]?.end, "2027-01-11");
});

test("invalid inputs never hit Garmin", async () => {
  let hits = 0;
  const get = async () => {
    hits++;
    return null;
  };
  const provider = new GarminPersonalProvider(get);
  await assert.rejects(recovery(provider, { start: "2026-01-01", end: "2026-03-01" }), /28 days/);
  await assert.rejects(
    training(provider, { start: "2026-01-03", end: "2026-01-02", sport: "running" }),
    /84 days/,
  );
  await assert.rejects(provider.getActivity("-11"), /ID/);
  assert.equal(hits, 0);
});

test("expired cache renews before reading and a persistent 401 stops after one retry", async () => {
  let exchanges = 0,
    reads = 0;
  const get = garmin(
    "synthetic",
    async (_, init) => {
      if (init.method === "POST") return new Response("fresh" + ++exchanges);
      assert.equal(new Headers(init.headers).get("Authorization"), "Bearer fresh" + ++reads);
      return new Response("secret", { status: 401 });
    },
    { value: "expired", renewAt: 1 },
  );
  await assert.rejects(get("/test"), /denied access/);
  assert.deepEqual([exchanges, reads], [2, 2]);
});
test("timeouts and retry instructions disclose only safe metadata", async () => {
  const slow = garmin("synthetic", async (_, init) => {
    assert.ok(init.signal);
    throw new DOMException("sensitive", "TimeoutError");
  });
  await assert.rejects(slow("/test"), { message: "Garmin timed out. Try again later." });
  const limited = garmin(
    "synthetic",
    async () => new Response("sensitive", { status: 429, headers: { "Retry-After": "60" } }),
  );
  await assert.rejects(limited("/test"), {
    message: "Garmin rate limit reached. Retry after 60 seconds.",
  });
});

test("strength searches use Garmin's parent and subtype parameters", async () => {
  const provider = new GarminPersonalProvider(async (_, query) => {
    assert.deepEqual(query, {
      start: 40,
      limit: 40,
      activityType: "fitness_equipment",
      activitySubType: "strength_training",
    });
    return [];
  });
  await provider.listActivities({ sport: "strength_training", offset: 40, limit: 40 });
});

test("JSON null cannot signal an empty or completed activity search", async () => {
  const page = Array.from({ length: 40 }, (_, i) => ({
    activityId: i + 1,
    startTimeLocal: "2026-01-01 09:00:00",
  }));
  for (const first of [null, page]) {
    const get = garmin("test", async (url, init) => {
      if (init.method === "POST") return new Response("token");
      return Response.json(new URL(url).searchParams.get("start") === "0" ? first : null);
    });
    await assert.rejects(
      training(new GarminPersonalProvider(get), {
        start: "2026-01-01",
        end: "2026-01-01",
        sport: "running",
      }),
      /unreadable/,
    );
  }
});

test("malformed Garmin list entries fail without echoing the upstream value", async () => {
  for (const payload of [undefined, [null], [[]], ["private"]]) {
    const provider = new GarminPersonalProvider(async () => payload);
    await assert.rejects(provider.listActivities({ limit: 10, offset: 0 }), {
      message: "Unexpected Garmin list format.",
    });
  }
});

test("null recovery lists trigger source warnings", async () => {
  const provider = new GarminPersonalProvider(async (path) =>
    path.startsWith("/sleep-service") ? [] : { data: null, hrvSummaries: null },
  );
  const warnings: string[] = [];
  await provider.getRecovery({ start: "2026-01-01", end: "2026-01-01" }, (w) =>
    warnings.push(w.component),
  );
  assert.deepEqual(warnings, ["daily", "hrv"]);
});

test("401 refresh and transient retry work in either order", async () => {
  for (const statuses of [
    [401, 503],
    [503, 401],
  ]) {
    let exchanges = 0;
    const auth: string[] = [];
    const get = garmin("test", async (_, init) => {
      if (init.method === "POST") return new Response("t" + ++exchanges);
      auth.push(new Headers(init.headers).get("Authorization")!);
      return new Response(null, { status: statuses.shift() ?? 204 });
    });
    await get("/test");
    assert.equal(exchanges, 2);
    assert.equal(auth.length, 3);
    assert.equal(auth.at(-1), "Bearer t2");
  }
});

test("timeouts reading token, JSON and ZIP bodies retain the timeout error code", async () => {
  for (const path of ["token", "/test", "/download-service/files/activity/1"]) {
    const get = garmin("test", async (_, init) => {
      if (init.method === "POST" && path !== "token") return new Response("token");
      return new Response(
        new ReadableStream({
          start(controller) {
            controller.error(new DOMException("private", "TimeoutError"));
          },
        }),
      );
    });
    await assert.rejects(get(path), {
      code: "timeout",
      message: "Garmin timed out. Try again later.",
    });
  }
});

test("partial responses and broken JSON cannot silently end a training window", async () => {
  for (const status of [206, 200]) {
    const get = garmin("synthetic", async (_, init) =>
      init.method === "POST"
        ? new Response("token")
        : new Response(status === 206 ? "[]" : "", { status }),
    );
    await assert.rejects(
      training(new GarminPersonalProvider(get), {
        start: "2026-01-01",
        end: "2026-01-01",
        sport: "running",
      }),
      /partial|unreadable/,
    );
  }
});
