import { test } from "node:test";
import assert from "node:assert/strict";
import { registration } from "../src/cli/connect.ts";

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
