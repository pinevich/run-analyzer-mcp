import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { Miniflare, Response as RuntimeResponse } from "miniflare";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import type { FetchFn } from "../../src/garmin.ts";

export function toolRequest(proof: string, name: string, args: Record<string, unknown>) {
  return {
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
}

// The synthetic Worker returns a single JSON response or a single SSE data line.
export function toolData(text: string) {
  const json =
    text
      .split("\n")
      .find((line) => line.startsWith("data:"))
      ?.slice(5) ?? text;
  const { result } = JSON.parse(json);
  assert.ok(result && !result.isError, "Expected a successful tool response");
  return result.structuredContent.data;
}

export async function fixtureWorker(send: FetchFn, cache = false, diagnostics = false) {
  const issuer = "https://test-only.cloudflareaccess.com";
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const publicJwk = await exportJWK(publicKey);
  const proof = await new SignJWT({ email: "runner@example.com" })
    .setProtectedHeader({ alg: "RS256" })
    .setIssuer(issuer)
    .setAudience("demo-audience")
    .setExpirationTime("2m")
    .sign(privateKey);
  const worker = new Miniflare({
    workers: [
      {
        config: {
          name: "pace-mcp",
          manifest: {
            mainModule: "worker.js",
            modules: {
              "worker.js": { type: "esm", contents: readFileSync("dist/worker.js", "utf8") },
            },
          },
          compatibilityDate: "2026-12-01",
          env: {
            ENABLE_FIT: { type: "text", value: "true" },
            ENABLE_FIT_CACHE: { type: "text", value: String(cache) },
            ENABLE_DIAGNOSTICS: { type: "text", value: String(diagnostics) },
            MCP_HOST: { type: "text", value: "pace-mcp.example.workers.dev" },
            // Local benchmark sends 360 requests per process; keep the binding active.
            MCP_LIMIT: {
              type: "rate-limit",
              namespace: "704192",
              simple: { limit: 500, period: 60 },
            },
            ACCESS_TEAM: { type: "text", value: "test-only" },
            ACCESS_AUD: { type: "text", value: "demo-audience" },
            OWNER_EMAIL: { type: "text", value: "runner@example.com" },
            GARMIN_PERSONAL_API_KEY: { type: "text", value: "fake" },
          },
        },
        dev: {
          outboundService: {
            type: "fetcher",
            async handler(request) {
              if (request.url === issuer + "/cdn-cgi/access/certs")
                return RuntimeResponse.json({ keys: [publicJwk] });
              assert.equal(new URL(request.url).origin, "https://personal.connectapi.garmin.com");
              const data = await send(request.url, { method: request.method });
              return new RuntimeResponse(await data.arrayBuffer(), { status: data.status });
            },
          },
        },
      },
    ],
  });
  return { worker, proof };
}
