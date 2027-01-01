import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { CliError } from "../key.ts";

function wrangler(args: string[], cwd: string) {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: "false",
    WRANGLER_SEND_METRICS: "false",
  };
  delete env.GARMIN_PERSONAL_API_KEY;
  const child = spawnSync("wrangler", args, { cwd, env, stdio: "inherit" });
  if (child.error) throw new CliError("Install Wrangler 4 on PATH, then retry.");
  if (child.status !== 0) throw new CliError("Wrangler failed. Check the output above.");
}

export async function deploy(
  args: string[],
  approve: (message: string) => Promise<boolean>,
  run = wrangler,
) {
  const { values } = parseArgs({
    args,
    options: {
      name: { type: "string" },
      namespace: { type: "string" },
      "dry-run": { type: "boolean" },
    },
  });
  const { name, namespace } = values;
  if (
    !name ||
    !/^[a-z][a-z0-9-]{0,61}[a-z0-9]$/.test(name) ||
    !namespace ||
    !/^[1-9]\d{0,8}$/.test(namespace)
  )
    throw new CliError(
      "Choose a unique lowercase Worker name and unused numeric namespace: deploy --name my-pace --namespace 123456 --dry-run",
    );
  const config = JSON.parse(readFileSync(new URL("../../wrangler.jsonc", import.meta.url), "utf8"));
  delete config.$schema;
  config.name = name;
  config.main = fileURLToPath(
    new URL(
      import.meta.filename.endsWith(".ts") ? "../worker.ts" : "../worker.js",
      import.meta.url,
    ),
  );
  config.ratelimits[0].namespace_id = namespace;
  const cwd = mkdtempSync(join(tmpdir(), "pace-worker-"));
  try {
    const path = join(cwd, "wrangler.json");
    writeFileSync(path, JSON.stringify(config), { mode: 0o600 });
    const command = ["deploy", "--config", path];
    console.log(
      `Worker: ${name}. Rate limit namespace: ${namespace}. No secrets will be uploaded.`,
    );
    run([...command, "--dry-run"], cwd);
    if (values["dry-run"]) return;
    if (!(await approve("Check the active Wrangler account? Run wrangler login separately first.")))
      return;
    run(["whoami"], cwd);
    if (
      !(await approve(
        `Deploy ${name} to this account? This can replace an existing Worker. Only proceed with an unused name and namespace.`,
      ))
    )
      return;
    run(command, cwd);
    console.log(`Use the printed workers.dev URL with /mcp. See ${fileURLToPath(new URL("../../CLOUDFLARE.md", import.meta.url))}, steps 3–5.
1. Set up Access for your email only. Enable Managed OAuth and restrict callback URLs.
2. Check that an anonymous POST returns 401 with an OAuth challenge.
3. Use these secret prompts, then sign in and check tool discovery:`);
    for (const secret of ["MCP_HOST", "ACCESS_TEAM", "ACCESS_AUD", "OWNER_EMAIL"])
      console.log(`wrangler secret put ${secret} --name ${name}`);
    console.log(
      `4. Only after verifying owner access and consent: wrangler secret put GARMIN_PERSONAL_API_KEY --name ${name}`,
    );
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}
