import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { keyring, removeKey, saveKey } from "../../src/key.ts";

// Never select the user's service, even when invoked with arbitrary arguments.
const prefix = "run-analyzer-mcp-test-";
const service = process.argv[2] ?? prefix + randomUUID();
assert.match(service, /^run-analyzer-mcp-test-[a-f0-9-]{36}$/);
const store = await keyring(service);
if (process.argv[2]) {
  assert.ok(store.getPassword() === "synthetic-rotated", "New process could not read rotated key");
} else {
  assert.ok(store.getPassword() === null, "Test entry already exists");
  try {
    saveKey(store, "synthetic-original", false);
    assert.throws(() => saveKey(store, "synthetic-replacement", false), /--replace/);
    assert.ok(store.getPassword() === "synthetic-original");
    saveKey(store, "synthetic-rotated", true);
    execFileSync(process.execPath, [import.meta.filename, service], { stdio: "inherit" });
  } finally {
    removeKey(store);
  }
  assert.ok((await keyring(service)).getPassword() === null);
  console.log(
    `${process.platform}: native save, overwrite protection, rotation, cross-process read and logout passed`,
  );
}
