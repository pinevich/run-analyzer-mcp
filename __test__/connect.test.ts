import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { connect, registration } from "../src/cli/connect.ts";

test("client launchers handle spaces and omit Garmin credentials", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "run analyzer "));
  const originalPath = process.env.PATH!;
  const originalKey = process.env.GARMIN_PERSONAL_API_KEY;
  t.after(() => {
    process.env.PATH = originalPath;
    if (originalKey === undefined) delete process.env.GARMIN_PERSONAL_API_KEY;
    else process.env.GARMIN_PERSONAL_API_KEY = originalKey;
    rmSync(dir, { recursive: true, force: true });
  });
  const windows = process.platform === "win32";
  const entry = join(dir, "server with spaces.js");
  const output = join(dir, "received.json");
  const probe = join(dir, "probe.cjs");
  writeFileSync(
    probe,
    `
    if (process.env.GARMIN_PERSONAL_API_KEY) process.exit(1);
    require("node:fs").writeFileSync(${JSON.stringify(output)}, JSON.stringify(process.argv.slice(2)));
  `,
  );
  // Preserve Windows' case-insensitive ComSpec lookup and access to cmd.exe.
  process.env.PATH = windows ? `${dir};${join(process.env.SystemRoot!, "System32")}` : dir;
  process.env.GARMIN_PERSONAL_API_KEY = "synthetic";
  for (const client of ["codex", "opencode"]) {
    writeFileSync(
      join(dir, client + (windows ? ".cmd" : "")),
      windows
        ? `@echo off\r\n"${process.execPath}" "${probe}" %*\r\n`
        : `#!/bin/sh\nexec "${process.execPath}" "${probe}" "$@"\n`,
      { mode: 0o700 },
    );
    const args = [client, "--fit"];
    await connect(args, entry, async () => true);
    assert.deepEqual(
      JSON.parse(readFileSync(output, "utf8")),
      registration(args, process.execPath, entry).command,
    );
  }
});

test("registrations preserve paths and keep FIT opt-in", () => {
  const node = "/my node",
    entry = "/pace folder/stdio.js";
  assert.deepEqual(registration(["codex", "--dry-run"], node, entry).command, [
    "mcp",
    "add",
    "pace",
    "--",
    node,
    entry,
  ]);
  assert.deepEqual(registration(["opencode", "--fit"], node, entry).command, [
    "mcp",
    "add",
    "pace",
    "--global",
    "--",
    node,
    entry,
    "--fit",
  ]);
  for (const args of [["other"], ["codex", "--env"], ["opencode", "foo"]])
    assert.throws(() => registration(args, node, entry));
  assert.throws(() => registration(["codex"], node, "/cache/_npx/test/stdio.js"), /persistently/);
});
