import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fixtureWorker } from "../fixtures/fixture-worker.ts";
import { demoArchive } from "../fixtures/demo-fit.ts";

// Process RSS includes the workerd runtime and simulator overhead, not just our isolate.
function rss() {
  const line = execFileSync("ps", ["-axo", "ppid,rss,comm"], { encoding: "utf8" })
    .split("\n")
    .find((row) => new RegExp(`^\\s*${process.pid}\\s+\\d+\\s+.*workerd$`).test(row));
  return line ? Math.round(Number(line.trim().split(/\s+/)[1]) / 1024) : null;
}
let reads = 0;
let archive = new Uint8Array();
const { worker, proof } = await fixtureWorker(async (url, init) => {
  if (init.method === "POST") return new Response("token");
  assert.ok(url.endsWith("/download-service/files/activity/103"));
  reads++;
  return new Response(archive);
});
try {
  for (const duration of [1800, 7200, 21600]) {
    archive = demoArchive(duration, duration * 3, 145, 120);
    for (const interval of [0, 10, 30, 60]) {
      const name = interval ? "get_activity_timeline" : "get_activity_splits";
      const args = interval
        ? { id: "103", interval_seconds: interval, end_s: Math.min(duration, 360 * interval) }
        : { id: "103" };
      const times = [];
      let bytes = 0;
      for (let i = 0; i < 6; i++) {
        reads = 0;
        const before = performance.now();
        const response = await worker.dispatchFetch("https://pace-mcp.example.workers.dev/mcp", {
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
        });
        const text = await response.text();
        if (i) times.push(performance.now() - before);
        bytes = Buffer.byteLength(text);
        assert.equal(response.status, 200);
        const { result } = JSON.parse(
          text
            .split("\n")
            .find((line) => line.startsWith("data:"))
            ?.slice(5) ?? text,
        );
        assert.ok(!result.isError, JSON.stringify(result.content).slice(0, 300));
        const data = result.structuredContent.data;
        assert.equal(
          (data.windows ?? data.splits).length,
          interval ? Math.min(360, duration / interval) : Math.ceil((duration * 3) / 1000),
        );
        assert.equal(reads, 1);
        assert.ok(bytes < 256 * 1024);
      }
      console.log(
        duration,
        interval || "splits",
        times.sort((a, b) => a - b)[2]!.toFixed(2),
        "ms",
        bytes,
        "bytes",
        rss(),
        "MiB RSS",
        reads,
        "download",
      );
    }
  }
} finally {
  await worker.dispose();
}
