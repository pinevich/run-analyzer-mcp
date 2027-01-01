import assert from "node:assert/strict";
import { demoFetch } from "../fixtures/demo.ts";

// Preload only in disposable onboarding processes. Never fall back to the network.
globalThis.fetch = async (input, init) => {
  const url = String(input);
  assert.equal(new URL(url).hostname, "personal.connectapi.garmin.com");
  const expected = init?.method === "POST" ? "ApiKey synthetic-key" : "Bearer demo-token";
  assert.ok(new Headers(init?.headers).get("Authorization") === expected);
  return demoFetch(url, init ?? {});
};
