import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const client = new Client({ name: "pace-demo", version: "0.1.0" });
try {
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: ["__test__/stdio.ts", "--demo"],
    }),
  );
  const { tools } = await client.listTools();
  console.log("Offline demo · synthetic data only");
  console.log(tools.map((t) => t.name).join("  "));
  for (const [name, args] of [
    ["get_training_summary", { start: "2026-11-02", end: "2026-11-08" }],
    ["get_recovery", { start: "2026-11-07", end: "2026-11-08" }],
  ] as const) {
    const result = await client.callTool({ name, arguments: args });
    if (result.isError || !result.structuredContent) throw new Error("Demo failed for " + name);
    console.log("\n" + name);
    console.log(JSON.stringify(result.structuredContent, null, 2));
  }
} finally {
  await client.close();
}
