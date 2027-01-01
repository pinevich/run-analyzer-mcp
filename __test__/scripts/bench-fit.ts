import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { zipSync } from "fflate";
import { fixtureWorker, toolRequest, toolData } from "../fixtures/fixture-worker.ts";
import { encodeRun } from "../fixtures/demo-fit.ts";

function syntheticRun(duration: number) {
  const points = Array.from({ length: duration + 1 }, (_, t) => {
    const wave = Math.sin(t / 23);
    const cadence = 170 + Math.round(3 * wave);
    const step = 180000 / cadence; // 3 m/s at this cadence
    const oscillation = 82 + 2 * wave;
    return {
      t,
      distance: 3 * t,
      hr: 140 + Math.round((10 * t) / duration + 2 * wave),
      altitude: 30 + 2 * Math.sin(t / 120),
      cadence,
      mechanics: {
        power_w: Math.round(240 + 12 * wave),
        vertical_oscillation_mm: oscillation,
        ground_contact_ms: 255 - 5 * wave,
        vertical_ratio_pct: (100 * oscillation) / step,
        ground_contact_balance_pct: 50 + 0.4 * wave,
        step_length_mm: step,
      },
    };
  });
  // Split the first minute into two laps to exercise truncation at six hours.
  const lengths = [30, 30, ...Array<number>(duration / 60 - 1).fill(60)];
  let elapsed = 0;
  const file = encodeRun({
    points,
    timers: [
      { t: 0, running: true },
      { t: duration, running: false },
    ],
    labeledLaps: lengths.map((timer_s, i) => {
      const samples = points.slice(elapsed + 1, elapsed + timer_s + 1);
      elapsed += timer_s;
      return {
        lap: i + 1,
        label: "active",
        timer_s,
        distance_m: timer_s * 3,
        avg_hr_bpm: Math.round(samples.reduce((sum, p) => sum + p.hr, 0) / timer_s),
      };
    }),
  });
  return { fitBytes: file.length, zip: zipSync({ "fictional.fit": file }).slice() };
}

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
  if (init.method === "POST") {
    assert.ok(url.endsWith("/personalapitoken-service/personal-api/personal-api-key/token"));
    return new Response("token");
  }
  assert.equal(init.method, "GET");
  assert.ok(url.endsWith("/download-service/files/activity/103"));
  reads++;
  return new Response(archive);
});
async function call(name: string, args: Record<string, unknown>, downloads = 1) {
  reads = 0;
  const request = toolRequest(proof, name, args);
  const before = performance.now();
  const response = await worker.dispatchFetch("https://pace-mcp.example.workers.dev/mcp", request);
  const text = await response.text();
  const ms = performance.now() - before;
  const bytes = Buffer.byteLength(text);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
  assert.equal(reads, downloads);
  assert.ok(bytes < 256 * 1024);
  assert.ok(!/987654321|123456789|1100000000|fictional\.fit/.test(text), "Private FIT sentinel");
  return { text, ms, bytes };
}

try {
  for (const duration of [1800, 7200, 21600]) {
    const { fitBytes, zip } = syntheticRun(duration);
    archive = zip;
    for (const scenario of ["splits", "dynamics", "pauses", 10, 30, 60] as const) {
      const interval = typeof scenario === "number" ? scenario : 0;
      const end = Math.min(duration, 360 * interval);
      const name =
        scenario === "pauses"
          ? "get_activity_pauses"
          : scenario === "dynamics"
            ? "get_running_dynamics"
            : interval
              ? "get_activity_timeline"
              : "get_activity_splits";
      const args = interval ? { id: "103", interval_seconds: interval, end_s: end } : { id: "103" };
      const times = [];
      let maxBytes = 0;
      let rows = 0;
      for (let i = 0; i < 6; i++) {
        const { text, ms, bytes } = await call(name, args);
        if (i) times.push(ms);
        maxBytes = Math.max(maxBytes, bytes);
        const data = toolData(text);
        if (scenario === "pauses") {
          rows = data.pauses.length;
          assert.equal(rows, 0);
          assert.equal(data.timer_s, duration);
          assert.equal(data.paused_s, 0);
        } else if (scenario === "dynamics") {
          rows = data.labeled_laps.length;
          assert.equal(rows, Math.min(360, duration / 60 + 1));
          assert.equal(data.labeled_laps.at(-1).lap, rows);
          assert.equal(data.midpoint_s, duration / 2);
          assert.ok(Math.ceil(duration / data.window_seconds) <= 360);
          assert.equal(data.labeled_laps_complete, duration < 21600);
          assert.ok(data.efficiency_change_pct < 0);
          for (const half of [data.first_half, data.second_half]) {
            assert.equal(Object.keys(half.mechanics).length, 6);
            for (const sensor of Object.values<{ covered_s: number }>(half.mechanics))
              assert.equal(sensor.covered_s, duration / 2);
          }
        } else if (interval) {
          rows = data.windows.length;
          assert.equal(data.windows[0].power_covered_s, interval);
          assert.equal(rows, end / interval);
          assert.equal(data.windows.at(-1).end_s, end);
        } else {
          rows = data.splits.length;
          assert.ok(data.splits[0].avg_power_w > 0);
          assert.equal(rows, Math.ceil((duration * 3) / 1000));
        }
        assert.ok(rows <= 360);
      }
      times.sort((a, b) => a - b);
      console.log(
        JSON.stringify({
          duration_s: duration,
          tool: name,
          interval_s: interval || undefined,
          rows,
          fit_bytes: fitBytes,
          zip_bytes: zip.length,
          max_response_bytes: maxBytes,
          downloads_per_call: reads,
          median_ms: Number(times[2]!.toFixed(2)),
          max_ms: Number(times.at(-1)!.toFixed(2)),
          process_rss_mib: rss(),
        }),
      );
    }
  }
  const full = await call("get_activity_timeline", {
    id: "103",
    interval_seconds: 30,
    end_s: 1800,
  });
  const minute = await call("get_activity_timeline", { id: "103", end_s: 1800 });
  const selected = await call("get_activity_timeline", {
    id: "103",
    end_s: 1800,
    fields: ["pace", "hr"],
  });
  assert.equal(toolData(selected.text).windows.length, 30);
  assert.ok(minute.bytes < full.bytes * 0.55 && selected.bytes < full.bytes * 0.3);
  console.log(
    JSON.stringify({
      full_30s: full.bytes,
      default_60s: minute.bytes,
      pace_hr_60s: selected.bytes,
    }),
  );
  const rejected = await call(
    "get_activity_timeline",
    { id: "103", interval_seconds: 10, end_s: 3610 },
    0,
  );
  assert.ok(
    /"isError"\s*:\s*true/.test(rejected.text) &&
      rejected.text.includes("end_s:") &&
      rejected.text.includes("360"),
  );
  console.log(JSON.stringify({ requested_windows: 361, rejected: true, downloads: reads }));
} finally {
  await worker.dispose();
}

// Exercise the real Worker environment identity across separate authenticated requests.
const cached = await fixtureWorker(async (_url, init) => {
  if (init.method === "POST") return new Response("token");
  reads++;
  return new Response(archive);
}, true);
try {
  reads = 0;
  for (const id of ["103", "104", "103"]) {
    const before = reads;
    for (const name of [
      "get_activity_splits",
      "get_running_dynamics",
      "get_activity_timeline",
      "get_activity_pauses",
    ]) {
      const response = await cached.worker.dispatchFetch(
        "https://pace-mcp.example.workers.dev/mcp",
        toolRequest(cached.proof, name, { id }),
      );
      assert.equal(response.headers.get("cache-control"), "private, no-store");
      const text = await response.text();
      toolData(text);
      assert.doesNotMatch(text, /987654321|123456789|1100000000|fictional\.fit/);
    }
    assert.equal(reads - before, 1);
  }
  console.log(JSON.stringify({ cached_calls: 12, downloads: reads, process_rss_mib: rss() }));
} finally {
  await cached.worker.dispose();
}
