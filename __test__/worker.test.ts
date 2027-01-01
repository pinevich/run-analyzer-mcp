import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRemoteJWKSet, customFetch, exportJWK, generateKeyPair, SignJWT } from "jose";
import { buildWorker, type Env } from "../src/worker.ts";
import { demoFetch } from "./fixtures/demo.ts";
import { demoArchive } from "./fixtures/demo-fit.ts";
const env: Env = {
  MCP_HOST: "pace-mcp.example.workers.dev",
  MCP_LIMIT: {
    async limit() {
      return { success: true };
    },
  },
  ACCESS_TEAM: "example",
  ACCESS_AUD: "test-aud",
  OWNER_EMAIL: "me@example.com",
  GARMIN_PERSONAL_API_KEY: "only-test",
};
const issuer = "https://example.cloudflareaccess.com";
const pair = await generateKeyPair("RS256");
const jwk = await exportJWK(pair.publicKey);
const keys = (url: URL) =>
  createRemoteJWKSet(url, { [customFetch]: async () => Response.json({ keys: [jwk] }) });
const sign = (email: string, aud = "test-aud", exp = "2m") =>
  new SignJWT({ email })
    .setProtectedHeader({ alg: "RS256" })
    .setIssuer(issuer)
    .setAudience(aud)
    .setExpirationTime(exp)
    .sign(pair.privateKey);
function req(
  token?: string,
  headers: Record<string, string> = {},
  method = "tools/list",
  params: object = {},
) {
  return new Request("https://pace-mcp.example.workers.dev/mcp", {
    method: "POST",
    headers: {
      Accept: "application/json, text/event-stream",
      "Content-Type": "application/json",
      "MCP-Protocol-Version": "2025-11-25",
      ...(token && { "Cf-Access-Jwt-Assertion": token }),
      ...headers,
    },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
}

test("two owners with the same activity ID only see their own cached measurements", async (t) => {
  const logs: {
    cache_hit: number;
    cache_miss: number;
    garmin_requests: number;
    token_requests: number;
    fit_requests: number;
  }[] = [];
  t.mock.method(console, "log", (line: string) => logs.push(JSON.parse(line)));
  const owners = await Promise.all(
    ["alice", "bob"].map(async (name, i) => ({
      proof: await sign(`${name}@example.com`),
      settings: {
        ...env,
        OWNER_EMAIL: `${name}@example.com`,
        GARMIN_PERSONAL_API_KEY: name,
        ENABLE_FIT: "true",
        ENABLE_FIT_CACHE: "true",
        ENABLE_DIAGNOSTICS: "true",
      },
      hr: 130 + i * 25,
      tokens: 0,
      files: 0,
    })),
  );
  const app = buildWorker(keys, async (_, init) => {
    const auth = new Headers(init.headers).get("authorization");
    const token = init.method === "POST";
    const owner = owners.find(
      ({ settings }) =>
        auth === (token ? "ApiKey " : "Bearer token-") + settings.GARMIN_PERSONAL_API_KEY,
    );
    assert.ok(owner);
    if (token) {
      owner.tokens++;
      return new Response(`token-${owner.settings.GARMIN_PERSONAL_API_KEY}`);
    }
    owner.files++;
    return new Response(demoArchive(60, 180, owner.hr, 0));
  });
  const call = (owner: (typeof owners)[number], proof = owner.proof) =>
    app.fetch(
      req(proof, {}, "tools/call", {
        name: "get_activity_timeline",
        arguments: { id: "103", fields: ["hr"] },
      }),
      owner.settings,
    );
  for (const warm of [false, true]) {
    const responses = await Promise.all(
      owners.map(async (owner) => {
        const response = await call(owner);
        const wire = await response.text();
        const line = wire.split("\n").find((s) => s.startsWith("data:"));
        assert.ok(line);
        return JSON.parse(line.slice(5)).result.structuredContent.data.windows[0].avg_hr_bpm;
      }),
    );
    assert.deepEqual(
      responses,
      owners.map((o) => o.hr),
    );
    for (const log of logs.slice(-2)) {
      assert.equal(log.cache_hit, Number(warm));
      assert.equal(log.cache_miss, Number(!warm));
    }
    for (const [i, owner] of owners.entries()) {
      assert.equal((await call(owner, owners[1 - i]!.proof)).status, 403);
      assert.equal(owner.tokens, 1);
      assert.equal(owner.files, 1);
    }
  }
  assert.equal(logs.length, 4);
  const tokens = owners.reduce((sum, o) => sum + o.tokens, 0);
  const files = owners.reduce((sum, o) => sum + o.files, 0);
  assert.equal(
    logs.reduce((sum, l) => sum + l.token_requests, 0),
    tokens,
  );
  assert.equal(
    logs.reduce((sum, l) => sum + l.fit_requests, 0),
    files,
  );
  assert.equal(
    logs.reduce((sum, l) => sum + l.garmin_requests, 0),
    tokens + files,
  );
});

test("Garmin HTTP failures preserve codes, retry limits and diagnostic counts", async (t) => {
  const proof = await sign("me@example.com");
  const logs: {
    garmin_requests: number;
    fit_requests: number;
    cache_miss: number;
    cache_hit: number;
    garmin_504s: number;
  }[] = [];
  t.mock.method(console, "log", (line: string) => logs.push(JSON.parse(line)));
  for (const [status, attempts] of [
    [429, 1],
    [500, 1],
    [502, 2],
    [503, 2],
    [504, 2],
  ] as const) {
    await t.test(`HTTP ${status}`, async () => {
      const settings = {
        ...env,
        ENABLE_FIT: "true",
        ENABLE_FIT_CACHE: "true",
        ENABLE_DIAGNOSTICS: "true",
      };
      let tokens = 0,
        downloads = 0;
      const app = buildWorker(keys, async (_, init) => {
        if (init.method === "POST") {
          tokens++;
          return new Response("fake-token");
        }
        downloads++;
        return new Response("private-body", {
          status,
          headers: status === 429 ? { "Retry-After": "45" } : {},
        });
      });
      const before = logs.length;
      const response = await app.fetch(
        req(proof, {}, "tools/call", { name: "get_activity_splits", arguments: { id: "103" } }),
        settings,
      );
      const wire = await response.text();
      assert.equal(response.status, 200);
      assert.doesNotMatch(wire, /private-body|fake-token|invalid_argument/i);
      const line = wire.split("\n").find((s) => s.startsWith("data:"));
      assert.ok(line);
      const { result } = JSON.parse(line.slice(5));
      assert.equal(result.isError, true);
      assert.deepEqual(JSON.parse(result.content[0].text), result.structuredContent);
      const { error } = result.structuredContent;
      assert.equal(error.code, status === 429 ? "rate_limited" : "unavailable");
      assert.equal(error.retry_after_seconds, status === 429 ? 45 : null);
      assert.equal(tokens, 1);
      assert.equal(downloads, attempts);
      assert.equal(logs.length, before + 1);
      assert.partialDeepStrictEqual(logs.at(-1), {
        garmin_requests: tokens + downloads,
        fit_requests: downloads,
        cache_hit: 0,
        cache_miss: 1,
        garmin_504s: status === 504 ? downloads : 0,
      });
    });
  }
});

test("opt-in diagnostics count real Garmin attempts and completed lookups without private fields", async (t) => {
  const events: string[] = [];
  t.mock.method(console, "log", (...args: unknown[]) => events.push(JSON.stringify(args)));
  const proof = await sign("me@example.com");
  const settings = {
    ...env,
    ENABLE_FIT: "true",
    ENABLE_FIT_CACHE: "true",
    ENABLE_DIAGNOSTICS: "true",
  };
  let mode = "ok";
  const app = buildWorker(keys, async (url, init) => {
    if (mode === "token" || (mode === "file" && init.method === "GET"))
      return new Response("private-upstream", { status: 504 });
    return demoFetch(url, init);
  });
  async function call(id: string, e = settings, owner = proof) {
    const response = await app.fetch(
      req(owner, {}, "tools/call", {
        name: "get_activity_timeline",
        arguments: { id, fields: ["hr"] },
      }),
      e,
    );
    const text = await response.text();
    assert.doesNotMatch(text, /pace_metrics/);
    return text;
  }
  await call("103", { ...settings, ENABLE_DIAGNOSTICS: "false" });
  await call("103", settings, await sign("other@example.com"));
  assert.equal(events.length, 0);
  await call("103");
  mode = "file";
  await call("103");
  assert.match(await call("101"), /unavailable/);
  mode = "token";
  assert.match(await call("103", { ...settings }), /unavailable/);
  assert.equal(events.length, 4);
  const zero = {
    event: "pace_metrics",
    cache_hit: 0,
    cache_miss: 0,
    garmin_requests: 0,
    token_requests: 0,
    fit_requests: 0,
    garmin_504s: 0,
    token_504s: 0,
    fit_504s: 0,
  };
  const stats = events.map((line) => {
    const args = JSON.parse(line);
    assert.equal(args.length, 1);
    const { duration_ms, ...data } = JSON.parse(args[0]);
    assert.ok(Number.isInteger(duration_ms) && duration_ms >= 0);
    return data;
  });
  assert.deepEqual(stats, [
    { ...zero, cache_miss: 1, garmin_requests: 2, token_requests: 1, fit_requests: 1 },
    { ...zero, cache_hit: 1 },
    { ...zero, cache_miss: 1, garmin_requests: 2, fit_requests: 2, fit_504s: 2, garmin_504s: 2 },
    {
      ...zero,
      cache_miss: 1,
      garmin_requests: 1,
      token_requests: 1,
      token_504s: 1,
      garmin_504s: 1,
    },
  ]);
});

test("FIT reuse is opt-in, short lived, owner protected and scoped to one installation and key", async (t) => {
  const proof = await sign("me@example.com");
  const other = await sign("other@example.com");
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  let files = 0;
  const app = buildWorker(keys, async (url, init) => {
    if (url.includes("activitylist-service")) return new Response(null, { status: 403 });
    if (init.method === "GET") files++;
    return demoFetch(url, init);
  });
  const settings: Env = { ...env, ENABLE_FIT: "true" };
  const call = async (name: string, e = settings, token = proof, id = "103") => {
    const response = await app.fetch(req(token, {}, "tools/call", { name, arguments: { id } }), e);
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    if (response.status === 200) assert.doesNotMatch(await response.text(), /"isError":true/);
    return response.status;
  };
  const splits = "get_activity_splits";
  await call(splits);
  await call(splits);
  assert.equal(files, 2);
  settings.ENABLE_FIT_CACHE = "true";
  await call(splits);
  assert.equal(await call(splits, settings, other), 403);
  assert.equal(
    await call(splits, { ...settings, MCP_LIMIT: { limit: async () => ({ success: false }) } }),
    429,
  );
  t.mock.timers.tick(59000);
  for (const name of ["get_activity_timeline", "get_activity_pauses", "get_running_dynamics"])
    assert.equal(await call(name), 200);
  assert.equal(files, 3);
  t.mock.timers.tick(1000);
  await call(splits);
  assert.equal(files, 4);
  await call(splits, { ...settings });
  assert.equal(files, 5);
  settings.GARMIN_PERSONAL_API_KEY = "rotated";
  await call(splits);
  assert.equal(files, 6);
  settings.OWNER_EMAIL = "other@example.com";
  await call(splits, settings, other);
  assert.equal(files, 7);
  const denied = await app.fetch(
    req(other, {}, "tools/call", { name: "get_activities", arguments: { limit: 1 } }),
    settings,
  );
  assert.match(await denied.text(), /access_denied/);
  await call(splits, settings, other);
  assert.equal(files, 8);
});

test("a failed FIT download cannot populate the cache or serve a different activity", async () => {
  let reads = 0;
  const app = buildWorker(keys, async (url, init) => {
    if (init.method === "GET" && ++reads === 2) return new Response("private", { status: 404 });
    return demoFetch(url, init);
  });
  const proof = await sign("me@example.com");
  const settings = { ...env, ENABLE_FIT: "true", ENABLE_FIT_CACHE: "true" };
  for (const [id, failed] of [
    ["103", false],
    ["101", true],
    ["101", false],
    ["101", false],
  ] as const) {
    const response = await app.fetch(
      req(proof, {}, "tools/call", { name: "get_activity_splits", arguments: { id } }),
      settings,
    );
    const wire = await response.text();
    assert.equal(wire.includes('"isError":true'), failed);
    if (failed) assert.match(wire, /not_found/);
  }
  assert.equal(reads, 3);
});

test("Worker fails closed without config, valid Access proof and the exact owner", async () => {
  let hits = 0;
  const app = buildWorker(keys, async () => {
    hits++;
    return new Response("invalid");
  });
  const ok = await sign("me@example.com");
  assert.equal((await app.fetch(req(), {})).status, 503);
  const tool = { name: "get_activities", arguments: { limit: 1 } };
  assert.equal((await app.fetch(req(undefined, {}, "tools/call", tool), env)).status, 401);
  assert.equal((await app.fetch(req("invalid"), env)).status, 401);
  assert.equal(
    (await app.fetch(req(await sign("other@example.com"), {}, "tools/call", tool), env)).status,
    403,
  );
  assert.equal((await app.fetch(req(await sign("me@example.com", "unrelated")), env)).status, 401);
  assert.equal(
    (await app.fetch(req(await sign("me@example.com", "test-aud", "-5s")), env)).status,
    401,
  );
  assert.equal((await app.fetch(req(ok, { Origin: "https://other.example" }), env)).status, 403);
  assert.equal((await app.fetch(req(ok), { ...env, ACCESS_TEAM: "other" })).status, 401);
  assert.equal(hits, 0);
});

test("host and origin checks precede auth; only authenticated owner POSTs consume quota", async () => {
  let reads = 0;
  let checks = 0;
  const app = buildWorker(keys, async () => {
    reads++;
    return new Response("unexpected");
  });
  const limited = {
    ...env,
    MCP_LIMIT: {
      async limit({ key }: { key: string }) {
        assert.equal(key, "pace-owner");
        checks++;
        return { success: false };
      },
    },
  };
  const proof = await sign("me@example.com");
  assert.equal((await app.fetch(req(proof), { ...limited, MCP_HOST: undefined })).status, 503);
  assert.equal((await app.fetch(req(proof), { ...limited, MCP_LIMIT: undefined })).status, 503);
  assert.equal(
    (await app.fetch(req(proof), { ...limited, MCP_HOST: "other.example.com" })).status,
    403,
  );
  assert.equal((await app.fetch(req(proof, { Origin: "null" }), limited)).status, 403);
  assert.equal((await app.fetch(req(await sign("other@example.com")), limited)).status, 403);
  assert.equal(checks, 0);
  const response = await app.fetch(
    req(proof, { Origin: `https://${env.MCP_HOST}` }, "tools/call", {
      name: "get_activities",
      arguments: {},
    }),
    limited,
  );
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("Retry-After"), "60");
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
  assert.match(response.headers.get("Server-Timing") ?? "", /^pace;dur=\d+$/);
  assert.equal(checks, 1);
  assert.equal(reads, 0);
});

test("Hono enforces exact routes, owner before method checks and private responses", async () => {
  let hits = 0;
  const app = buildWorker(keys, async () => {
    hits++;
    throw Error("unexpected Garmin call");
  });
  const base = "https://pace-mcp.example.workers.dev";
  const proof = await sign("me@example.com");
  for (const [path, method, signed, status] of [
    ["/", "POST", false, 404],
    ["/mcp/", "POST", true, 404],
    ["/%6dcp", "POST", true, 404],
    ["/mcp", "GET", false, 401],
    ["/mcp", "GET", true, 405],
    ["/mcp", "HEAD", true, 405],
    ["/mcp", "OPTIONS", true, 405],
  ] as const) {
    const response = await app.fetch(
      new Request(base + path, {
        method,
        headers: signed ? { "Cf-Access-Jwt-Assertion": proof } : {},
      }),
      env,
    );
    assert.equal(response.status, status, `${method} ${path}`);
    assert.equal(response.headers.get("Cache-Control"), "private, no-store");
    assert.equal(response.headers.get("Allow"), status === 405 ? "POST" : null);
    assert.equal(await response.text(), "");
  }
  assert.equal(hits, 0);
});

test("Hono hides unexpected middleware errors", async () => {
  const app = buildWorker(() => {
    throw Error("sensitive");
  });
  const response = await app.fetch(req(await sign("me@example.com")), env);
  assert.equal(response.status, 500);
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
  assert.equal(await response.text(), "");
});

test("without a Garmin key only the verified owner can discover tools and no data leaves Garmin", async () => {
  const discovery = { ...env, GARMIN_PERSONAL_API_KEY: undefined };
  let calls = 0;
  const app = buildWorker(keys, async () => {
    calls++;
    throw Error("Unexpected Garmin request");
  });
  assert.equal((await app.fetch(req(), discovery)).status, 401);
  assert.equal((await app.fetch(req(await sign("other@example.com")), discovery)).status, 403);
  const owner = await sign("me@example.com");
  const list = await app.fetch(req(owner), discovery);
  assert.equal(list.status, 200);
  const body = await list.text();
  const range = { start: "2026-11-07", end: "2026-11-08" };
  for (const name of [
    "get_activities",
    "get_activity_details",
    "get_training_summary",
    "get_recovery",
    "get_trends",
  ]) {
    assert.ok(body.includes(name));
    const request = req(owner, {}, "tools/call", {
      name,
      arguments: name === "get_activity_details" ? { id: "103" } : range,
    });
    const response = await app.fetch(request, discovery);
    const result = await response.text();
    assert.match(result, /"isError":true/);
    assert.match(result, /Garmin data access is disabled/);
  }
  assert.equal(calls, 0);
});

test("signed owner can discover and call the same tools over streamable HTTP", async () => {
  const app = buildWorker(keys, demoFetch);
  const token = await sign("me@example.com");
  const client = new Client({ name: "test", version: "1.0.0" });
  const transport = new StreamableHTTPClientTransport(
    new URL("https://pace-mcp.example.workers.dev/mcp"),
    {
      fetch: async (url, options) => {
        const request = new Request(url, options);
        request.headers.set("Cf-Access-Jwt-Assertion", token);
        const res = await app.fetch(request, env);
        assert.match(res.headers.get("Cache-Control") ?? "", /no-store/);
        return res;
      },
    },
  );
  try {
    await client.connect(transport);
    assert.equal((await client.listTools()).tools.length, 12);
    const result = await client.callTool({ name: "get_activities", arguments: { limit: 1 } });
    const json = JSON.stringify(result.structuredContent);
    assert.match(json, /"id":"103"/);
    assert.match(json, /"next_offset":1/);
    assert.doesNotMatch(json, /only-test|demo-token|example.com/);
  } finally {
    await client.close();
  }
});

test("FIT download 504s stay unavailable on the MCP wire, distinct from invalid IDs", async () => {
  const owner = await sign("me@example.com");
  for (const name of ["get_activity_splits", "get_running_dynamics"]) {
    let reads = 0;
    const app = buildWorker(keys, async (url, init) => {
      if (init.method === "POST") return demoFetch(url, init);
      reads++;
      return new Response("private-upstream", { status: 504 });
    });
    const settings = { ...env, ENABLE_FIT: "true" };
    for (const [id, code] of [
      ["bad", "invalid_argument"],
      ["103", "unavailable"],
    ] as const) {
      const response = await app.fetch(
        req(owner, {}, "tools/call", { name, arguments: { id } }),
        settings,
      );
      assert.equal(response.status, 200);
      const wire = await response.text();
      const payload = wire
        .split("\n")
        .find((line) => line.startsWith("data:"))
        ?.slice(5);
      assert.ok(payload);
      const envelope = JSON.parse(payload);
      assert.equal(envelope.error, undefined);
      const { isError, structuredContent, content } = envelope.result;
      assert.equal(isError, true);
      assert.equal(structuredContent.error.code, code);
      assert.deepEqual(JSON.parse(content[0].text), structuredContent);
      assert.doesNotMatch(wire, /private-upstream|demo-token/);
      if (code === "unavailable") {
        assert.match(structuredContent.error.message, /HTTP 504/);
        assert.doesNotMatch(wire, /invalid_argument/i);
        assert.equal(reads, 2);
      } else assert.equal(reads, 0);
    }
  }
});

test("monthly activity requests distinguish date range and page size before Garmin reads", async () => {
  let calls = 0;
  const app = buildWorker(keys, async (url, init) => {
    calls++;
    return demoFetch(url, init);
  });
  const owner = await sign("me@example.com");
  const month = { start: "2026-12-01", end: "2026-12-31", sport: "running" };
  const call = async (args: Record<string, unknown>) =>
    (
      await app.fetch(
        req(owner, {}, "tools/call", { name: "get_activities", arguments: { ...month, ...args } }),
        env,
      )
    ).text();
  for (const [bad, hint] of [
    [{ limit: 100 }, /limit:.*1 to 40.*next_offset/],
    [{ offset: -1 }, /offset:.*0 to 100000/],
    [{ start: "2026-12-32" }, /start:.*YYYY-MM-DD/],
    [{ end: "2026-11-30" }, /end:.*on or after start/],
    [{ end: "2028-12-31" }, /end:.*366/],
    [{ sport: "PRIVATE-VALUE" }, /sport:.*lowercase/],
    [{ "PRIVATE-KEY": "PRIVATE-VALUE" }, /arguments:.*input schema/],
  ] as const) {
    const response = await call(bad);
    assert.match(response, /"isError":true/);
    assert.match(response, hint);
    assert.match(response, /"structuredContent":\{"error":\{"code":"invalid_argument","message":/);
    assert.doesNotMatch(response, /PRIVATE-|demo-token/);
  }
  assert.equal(calls, 0);
  assert.match(await call({ limit: 40 }), /"items":\[\]/);
  assert.equal(calls, 2);
});

test("MCP exposes partial recovery and trend coverage; access failures and total outages stay errors", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  let mode = "partial";
  const app = buildWorker(keys, async (url, init) => {
    if (
      init.method === "GET" &&
      (mode === "all" || (mode !== "ok" && url.includes("/sleep-service/")))
    )
      return new Response("private-body", {
        status: mode === "denied" ? 403 : 503,
        headers: { "Retry-After": "30" },
      });
    return demoFetch(url, init);
  });
  const owner = await sign("me@example.com");
  const client = new Client({ name: "test", version: "1" });
  t.after(() => client.close());
  await client.connect(
    new StreamableHTTPClientTransport(new URL(`https://${env.MCP_HOST}/mcp`), {
      fetch: async (url, init) => {
        const request = new Request(url, init);
        request.headers.set("Cf-Access-Jwt-Assertion", owner);
        return app.fetch(request, env);
      },
    }),
  );
  await client.listTools();
  const call = (name: string) =>
    client.callTool({ name, arguments: { start: "2026-11-07", end: "2026-11-08" } });
  const daily = await call("get_recovery");
  assert.partialDeepStrictEqual(daily.structuredContent, {
    partial: true,
    warnings: [{ component: "sleep", code: "unavailable", retry_after_seconds: 30 }],
    data: [
      {
        hrv_ms: 65,
        sleep_minutes: null,
        steps: 6200,
        coverage: { sleep: "failed", daily: "available", hrv: "available" },
      },
    ],
  });
  assert.doesNotMatch(JSON.stringify(daily), /private-body/);
  const weekly = await call("get_trends");
  assert.partialDeepStrictEqual(weekly.structuredContent, {
    partial: true,
    data: { periods: [{ sleep_minutes: { mean: null, days: 0 }, hrv_ms: { mean: 66, days: 2 } }] },
  });
  for (mode of ["denied", "all"]) {
    t.mock.timers.tick(31000);
    const error = await call("get_recovery");
    assert.equal(error.isError, true);
    const block = error.content[0];
    assert.ok(block?.type === "text");
    assert.deepEqual(error.structuredContent, JSON.parse(block.text));
    assert.equal(
      JSON.parse(block.text).error.code,
      mode === "denied" ? "access_denied" : "unavailable",
    );
    assert.doesNotMatch(block.text, /private-body/);
  }
  mode = "ok";
  t.mock.timers.tick(31000);
  const restored = await call("get_recovery");
  assert.partialDeepStrictEqual(restored.structuredContent, { partial: false, warnings: [] });
});

test("FIT is opt-in; invalid ranges and owner overrides are rejected before downloads", async () => {
  let calls = 0;
  const app = buildWorker(keys, async (url, init) => {
    calls++;
    return demoFetch(url, init);
  });
  const owner = await sign("me@example.com");
  const enabled = { ...env, ENABLE_FIT: "true" };
  const defaults = await (await app.fetch(req(owner), env)).text();
  const fit = await (await app.fetch(req(owner), enabled)).text();
  for (const tool of [
    "get_activity_timeline",
    "get_activity_pauses",
    "get_activity_splits",
    "get_running_dynamics",
  ]) {
    assert.ok(!defaults.includes(tool));
    assert.ok(fit.includes(tool));
  }
  for (const args of [
    { interval_seconds: 9 },
    { interval_seconds: 61 },
    { start_s: 10, end_s: 5 },
    { owner: "other" },
    { end_s: 21601 },
    { fields: [] },
    { fields: ["hr", "hr"] },
    { fields: ["private-sentinel"] },
  ]) {
    const response = await app.fetch(
      req(owner, {}, "tools/call", {
        name: "get_activity_timeline",
        arguments: { id: "103", ...args },
      }),
      enabled,
    );
    const text = await response.text();
    assert.match(text, /"isError":true|"error":/);
    assert.doesNotMatch(text, /private-sentinel/);
  }
  assert.equal(calls, 0);
});

test("legacy HTTP request returns a stream or JSON with tool definitions", async () => {
  const app = buildWorker(keys, demoFetch);
  const list = await app.fetch(req(await sign("me@example.com")), env);
  assert.equal(list.status, 200);
  assert.match(await list.text(), /get_activities/);
});
