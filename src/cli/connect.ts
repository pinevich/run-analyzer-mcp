import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";
import { CliError } from "../key.ts";

export function registration(args: string[], node: string, entry: string) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { fit: { type: "boolean" }, "dry-run": { type: "boolean" } },
  });
  const client = positionals[0];
  if (positionals.length !== 1 || (client !== "codex" && client !== "opencode"))
    throw new CliError("Use connect codex or connect opencode.");
  if (/[\\/]_npx[\\/]/.test(entry))
    throw new CliError(
      "Install Run Analyzer persistently before connecting. npm cache paths can expire.",
    );
  const command = [
    "mcp",
    "add",
    "pace",
    ...(client === "opencode" ? ["--global"] : []),
    "--",
    node,
    entry,
  ];
  if (values.fit) command.push("--fit");
  return { client, command, preview: values["dry-run"] };
}

export async function connect(
  args: string[],
  entry: string,
  approve: (message: string) => Promise<boolean>,
) {
  const { client, command, preview } = registration(args, process.execPath, entry);
  console.log("User-wide MCP registration:", JSON.stringify([client, ...command]));
  if (
    preview ||
    !(await approve(`Add pace to ${client}? This can replace an existing pace entry.`))
  )
    return;
  const env = { ...process.env };
  delete env.GARMIN_PERSONAL_API_KEY;
  const child = spawnSync(client, command, { env, stdio: "ignore", timeout: 30000 });
  if (child.status !== 0)
    throw new CliError(
      `Could not register Run Analyzer. Check that ${client} is on PATH and supports mcp add.`,
    );
  console.log(`Run Analyzer registered. Check with ${client} mcp list.`);
}
