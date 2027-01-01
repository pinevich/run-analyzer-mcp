import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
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
  assert.equal(pack.name, "run-analyzer-mcp");
  const manifest = JSON.parse(readFileSync("server.json", "utf8"));
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  assert.equal(manifest.name, pkg.mcpName);
  assert.equal(manifest.version, pack.version);
  assert.equal(manifest.packages[0].version, pack.version);
  assert.equal(manifest.packages[0].identifier, pack.name);
  assert.equal(pkg.repository.url, `git+${manifest.repository.url}.git`);
  assert.ok(readFileSync("CHANGELOG.md", "utf8").includes(`## ${pack.version}\n`));
  assert.equal(pack.filename, `run-analyzer-mcp-${pack.version}.tgz`);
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
  const entry = join(cwd, "node_modules/run-analyzer-mcp/lib/stdio.js");
  writeFileSync(
    join(cwd, "consumer.mts"),
    `
    import { RunAnalyzer, RunAnalyzerError, type RunAnalyzerOptions, Pace } from "run-analyzer-mcp";
    if (Pace !== RunAnalyzer) throw Error("Broken legacy export");
    const options: RunAnalyzerOptions = { apiKey: "synthetic", fetch: async (_, init) =>
      init.method === "POST" ? new Response("token") : Response.json([]) };
    const pace = new RunAnalyzer(options);
    const page = await pace.activities.list();
    const id: string | undefined = page.data.items.at(0)?.id;
    if (id || page.partial || !RunAnalyzerError) throw Error("Unexpected SDK response");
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
  const bin = join(cwd, "node_modules/.bin/run-analyzer-mcp");
  const help = execFileSync(
    process.platform === "win32" ? node : bin,
    process.platform === "win32" ? [entry, "--help"] : ["--help"],
    { cwd, encoding: "utf8" },
  );
  assert.match(help, /run-analyzer-mcp setup/);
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
    assert.equal(client.getServerVersion()?.name, pack.name);
    assert.equal(client.getServerVersion()?.version, pack.version);
    const { tools } = await client.listTools();
    assert.ok(tools.some((t) => t.name === "get_activities"));
    assert.ok(!tools.some((t) => t.name === "get_activity_splits"));
    assert.ok(!tools.some((t) => t.name === "get_activity_pauses"));
    assert.ok(tools.some((t) => t.name === "get_running_threshold"));
  } finally {
    await client.close();
  }
  console.log("Installed tarball: contents, CLI and offline tool discovery passed.");
  if (process.argv.includes("--release")) {
    const archive = join(cwd, pack.filename);
    execFileSync(
      node,
      [
        npm,
        "publish",
        archive,
        "--dry-run",
        "--ignore-scripts",
        "--access=public",
        "--registry=https://registry.npmjs.org/",
      ],
      { stdio: "inherit" },
    );
    copyFileSync(archive, pack.filename);
    console.log(`Checked locally: ${pack.filename}\nIntegrity: ${pack.integrity}`);
  }
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
