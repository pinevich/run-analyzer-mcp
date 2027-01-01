import assert from "node:assert/strict";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const client = new Client({ name: "onboarding", version: "1" });
const env: Record<string, string> = {};
for (const key of ["NODE_OPTIONS", "DBUS_SESSION_BUS_ADDRESS", "HOME", "XDG_RUNTIME_DIR"])
  env[key] = process.env[key]!;
assert.ok(env.NODE_OPTIONS?.endsWith("/offline-garmin.ts"));
try {
  await client.connect(
    new StdioClientTransport({ command: process.execPath, args: process.argv.slice(2), env }),
  );
  assert.equal(client.getServerVersion()?.version, process.env.ONBOARD_VERSION);
  const result = await client.callTool({ name: "get_activities", arguments: { limit: 1 } });
  assert.ok(!result.isError);
  const { data: page } = result.structuredContent as { data: { items: { distance_m: number }[] } };
  assert.equal(page.items.length, 1);
  assert.equal(page.items[0]?.distance_m, 10000);
} finally {
  await client.close();
}
