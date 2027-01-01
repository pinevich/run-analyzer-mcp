import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRemoteJWKSet, customFetch, exportJWK, generateKeyPair, SignJWT } from "jose";
import { buildWorker, type Env } from "../src/worker.ts";
import { demoFetch } from "../src/demo.ts";
const env: Env = {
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
    assert.equal((await client.listTools()).tools.length, 5);
    const result = await client.callTool({ name: "get_activities", arguments: { limit: 1 } });
    const json = JSON.stringify(result.structuredContent);
    assert.match(json, /"id":"103"/);
    assert.match(json, /"next_offset":1/);
    assert.doesNotMatch(json, /only-test|demo-token|example.com/);
  } finally {
    await client.close();
  }
});

test("legacy HTTP request returns a stream or JSON with tool definitions", async () => {
  const app = buildWorker(keys, demoFetch);
  const list = await app.fetch(req(await sign("me@example.com")), env);
  assert.equal(list.status, 200);
  assert.match(await list.text(), /get_activities/);
});
