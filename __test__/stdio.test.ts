import { test } from "node:test";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

test("the production entry rejects old fixture flags before loading any credentials", () => {
  for (const flag of ["--demo", "--season"]) {
    const result = spawnSync(process.execPath, ["src/stdio.ts", flag], {
      encoding: "utf8",
      env: { HOME: "/nonexistent-pace-demo" },
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /npm run demo/);
  }
});

test("MCP over real stdio discovers and exercises all tools in demo mode", async () => {
  const client = new Client({ name: "pace-test", version: "1.0.0" });
  try {
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: ["__test__/stdio.ts", "--demo"],
        env: { GARMIN_PERSONAL_API_KEY: "unused-sentinel", HOME: "/nonexistent-pace-demo" },
      }),
    );
    const { tools } = await client.listTools();
    assert.equal(tools.length, 16);
    const range = { start: "2026-11-02", end: "2026-11-08" };
    for (const t of tools) {
      assert.equal(t.annotations?.readOnlyHint, true);
      assert.equal(t.annotations?.openWorldHint, false);
      assert.ok(t.title && t.outputSchema);
      const result = await client.callTool({
        name: t.name,
        arguments:
          t.name === "get_running_zones"
            ? {}
            : t.name.startsWith("get_activity_") || t.name === "get_running_dynamics"
              ? { id: "103" }
              : range,
      });
      assert.ok(!result.isError, JSON.stringify(result.content));
      assert.match(JSON.stringify(result.structuredContent), /synthetic demo/);
      assert.doesNotMatch(
        JSON.stringify(result),
        /unused-sentinel|demo-token|private-name|private-note/,
      );
      const block = result.content[0];
      assert.ok(block?.type === "text");
      assert.deepEqual(JSON.parse(block.text), result.structuredContent);
      if (t.name === "get_activity_splits")
        assert.equal(JSON.parse(block.text).data.splits.length, 10);
      if (t.name === "get_activity_timeline")
        assert.equal(JSON.parse(block.text).data.windows.length, 114);
      if (t.name === "get_training_summary")
        assert.match(JSON.stringify(result.structuredContent), /"distance_km":15/);
    }
    const unknown = await client.callTool({
      name: "get_activity_details",
      arguments: { id: "999999" },
    });
    assert.equal(unknown.isError, true);
    assert.doesNotMatch(JSON.stringify(unknown), /999999|unused-sentinel|demo-token/);
    await assert.rejects(async () => {
      const result = await client.callTool({
        name: "get_recovery",
        arguments: { ...range, end: "2026-02-30" },
      });
      if (result.isError) throw Error("rejected");
    }, /rejected|valid|date/i);
  } finally {
    await client.close();
  }
});
