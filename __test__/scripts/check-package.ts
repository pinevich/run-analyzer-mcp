import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const cwd = mkdtempSync(join(tmpdir(), "pace package "));
const npm = process.env.npm_execpath!;
const node = process.execPath;
try {
  const [pack] = JSON.parse(
    execFileSync(node, [npm, "pack", "--json", "--pack-destination", cwd], { encoding: "utf8" }),
  );
  for (const { path } of pack.files)
    assert.match(
      path,
      /^(lib\/[\w/-]+(?:\.d\.ts|\.js)|package\.json|LICENSE|README\.md|CLOUDFLARE\.md|wrangler\.jsonc)$/,
    );
  execFileSync(
    node,
    [
      npm,
      "install",
      "--prefer-offline",
      "--ignore-scripts",
      "--no-fund",
      "--no-audit",
      join(cwd, pack.filename),
    ],
    { cwd },
  );
  const entry = join(cwd, "node_modules/pace-garmin-mcp/lib/stdio.js");
  writeFileSync(
    join(cwd, "consumer.mts"),
    `
    import { Pace, PaceError, type PaceOptions } from "pace-garmin-mcp";
    const options: PaceOptions = { apiKey: "synthetic", fetch: async (_, init) =>
      init.method === "POST" ? new Response("token") : Response.json([]) };
    const pace = new Pace(options);
    const page = await pace.activities.list();
    const id: string | undefined = page.data.items.at(0)?.id;
    if (id || page.partial || !PaceError) throw Error("Unexpected SDK response");
    if (false) {
      // @ts-expect-error IDs must be strings
      await pace.activities.details({id: 123});
    }
  `,
  );
  execFileSync(
    node,
    [
      join(process.cwd(), "node_modules/typescript/bin/tsc"),
      "--strict",
      "--module",
      "NodeNext",
      "--target",
      "ES2023",
      "consumer.mts",
    ],
    { cwd, stdio: "inherit" },
  );
  execFileSync(node, ["consumer.mjs"], { cwd });
  const bin = join(cwd, "node_modules/.bin/pace-garmin-mcp");
  const help = execFileSync(
    process.platform === "win32" ? node : bin,
    process.platform === "win32" ? [entry, "--help"] : ["--help"],
    { cwd, encoding: "utf8" },
  );
  assert.match(help, /setup/);
  execFileSync(
    node,
    [entry, "deploy", "--name", "synthetic-pace", "--namespace", "123456", "--dry-run"],
    { cwd, env: { ...process.env, WRANGLER_HIDE_BANNER: "true" } },
  );
  for (const name of ["opencode", "codex"]) {
    const preview = execFileSync(node, [entry, "connect", name, "--dry-run"], {
      cwd,
      encoding: "utf8",
      env: { ...process.env, GARMIN_PERSONAL_API_KEY: "synthetic-private-key" },
    });
    assert.ok(preview.includes(JSON.stringify(realpathSync(entry))));
    assert.doesNotMatch(preview, /synthetic-private-key/);
  }
  const client = new Client({ name: "pack-check", version: "1" });
  try {
    await client.connect(
      new StdioClientTransport({
        command: node,
        args: [entry],
        cwd,
        env: { HOME: cwd, GARMIN_PERSONAL_API_KEY: "synthetic" },
      }),
    );
    const { tools } = await client.listTools();
    assert.ok(tools.some((t) => t.name === "get_activities"));
    assert.ok(!tools.some((t) => t.name === "get_activity_splits"));
  } finally {
    await client.close();
  }
  console.log("Installed tarball: contents, CLI and offline tool discovery passed.");
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
