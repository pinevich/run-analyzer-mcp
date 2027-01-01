import { fixtureWorker, toolRequest, toolData } from "../fixtures/fixture-worker.ts";
// Exercise the actual bundle in workerd with an isolated mock for every outbound call.
import assert from "node:assert/strict";
import { demoFetch } from "../fixtures/demo.ts";

let calls = 0;
const { worker, proof } = await fixtureWorker(async (url, init) => {
  calls++;
  return demoFetch(url, init);
});
try {
  const url = "https://pace-mcp.example.workers.dev/mcp";
  const wrongHost = await worker.dispatchFetch("https://other.example.workers.dev/mcp", {
    method: "POST",
    headers: { "Cf-Access-Jwt-Assertion": proof },
  });
  assert.equal(wrongHost.status, 403);
  const blocked = await worker.dispatchFetch(url, { method: "POST" });
  assert.equal(blocked.status, 401);
  assert.equal(blocked.headers.get("Cache-Control"), "private, no-store");
  const unsupported = await worker.dispatchFetch(url, {
    method: "GET",
    headers: { "Cf-Access-Jwt-Assertion": proof },
  });
  assert.equal(unsupported.status, 405);
  assert.equal(unsupported.headers.get("Allow"), "POST");
  assert.equal(calls, 0);
  const result = await worker.dispatchFetch(
    url,
    toolRequest(proof, "get_recovery", { start: "2026-11-07", end: "2026-11-08" }),
  );
  const body = await result.text();
  assert.equal(result.status, 200, body);
  assert.equal(result.headers.get("Cache-Control"), "private, no-store");
  assert.match(result.headers.get("Server-Timing") ?? "", /^pace;dur=\d+$/);
  assert.match(body, /"hrv_ms":65/);
  assert.equal(calls, 4);
  for (const name of [
    "get_activity_splits",
    "get_activity_timeline",
    "get_activity_pauses",
    "get_running_dynamics",
  ]) {
    const before: number = calls;
    const response = await worker.dispatchFetch(url, toolRequest(proof, name, { id: "103" }));
    const text = await response.text();
    assert.equal(response.status, 200);
    if (name === "get_activity_pauses") assert.match(text, /"pauses":\[\]/);
    else assert.match(text, /"pace_s_per_km":342/);
    assert.doesNotMatch(text, /987654321|123456789|1100000000|fictional.fit/);
    assert.equal(calls - before, 1);
  }
  console.log("Worker OK · unsigned call blocked, signed call returned synthetic recovery data");
} finally {
  await worker.dispose();
}

// Emit real workerd pace_metrics alongside independently counted synthetic requests.
const cached = await fixtureWorker(async (url, init) => {
  calls++;
  return demoFetch(url, init);
}, true, true);
try {
  for (const [name, id, expected] of [
    ["get_activity_splits", "103", 2],
    ["get_activity_timeline", "103", 0],
    ["get_running_dynamics", "103", 0],
    ["get_activity_pauses", "103", 0],
    ["get_activity_splits", "101", 1],
    ["get_activity_timeline", "101", 0],
  ] as const) {
    const before: number = calls;
    const response = await cached.worker.dispatchFetch(
      "https://pace-mcp.example.workers.dev/mcp",
      toolRequest(cached.proof, name, { id }),
    );
    toolData(await response.text());
    assert.equal(calls - before, expected);
    console.log("Synthetic Garmin requests observed:", calls - before);
  }
} finally {
  await cached.worker.dispose();
}
