// Evaluation client: the caller supplies only MCP arguments, never a transport or credentials.
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { text } from "node:stream/consumers";
import { z } from "zod";
import { warningSchema } from "../../src/provider.ts";

const batch = z
  .array(
    z.strictObject({
      question: z.int().positive(),
      name: z.string(),
      arguments: z.record(z.string(), z.unknown()),
    }),
  )
  .min(1)
  .max(40);
const client = new Client({ name: "pace-probe", version: "0.1.0" });
try {
  await client.connect(
    new StdioClientTransport({
      command: process.execPath,
      args: [
        "__test__/stdio.ts",
        "--season",
        ...process.argv
          .slice(2)
          .filter((flag) => flag === "--feedback" || flag === "--summary-only"),
      ],
      env: { HOME: "/nonexistent-pace-demo", GARMIN_PERSONAL_API_KEY: "synthetic-only" },
    }),
  );
  const { tools } = await client.listTools();
  if (process.argv.includes("--tools")) {
    for (const { name, title, description, inputSchema } of tools)
      console.log(JSON.stringify({ name, title, description, inputSchema }));
  } else {
    for (const request of batch.parse(JSON.parse(await text(process.stdin)))) {
      const { question, name, arguments: args } = request;
      if (!tools.some((tool) => tool.name === name)) throw Error("Unknown tool");
      const result = await client.callTool({ name, arguments: args });
      if (result.isError) {
        console.log(JSON.stringify({ question, error: result.content }));
        continue;
      }
      const output = z
        .object({
          source: z.literal("synthetic demo"),
          data: z.unknown(),
          partial: z.boolean(),
          warnings: z.array(warningSchema),
        })
        .parse(result.structuredContent);
      console.log(JSON.stringify({ question, ...output }));
    }
  }
} finally {
  await client.close();
}
