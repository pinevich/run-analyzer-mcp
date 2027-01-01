import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync, chmodSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { legacyKey, removeKey, saveKey } from "../src/key.ts";

test("setup and logout detect silent credential store failures", () => {
  const store = {
    getPassword: () => "synthetic-original",
    setPassword: () => {},
    deletePassword: () => false,
  };
  assert.throws(() => saveKey(store, "synthetic-new", true), /verify the stored key/);
  assert.throws(() => removeKey(store), /remove the stored key/);
});

test("credential setup requires an explicit rotation and never accepts whitespace", () => {
  let value: string | null = null;
  const store = {
    getPassword: () => value,
    setPassword: (key: string) => {
      value = key;
    },
    deletePassword: () => {
      value = null;
      return true;
    },
  };
  for (const key of ["", "foo bar", "x\n"]) assert.throws(() => saveKey(store, key, false));
  saveKey(store, "synthetic", false);
  assert.throws(() => saveKey(store, "replacement", false), /--replace/);
  assert.equal(value, "synthetic");
  saveKey(store, "replacement", true);
  assert.equal(value, "replacement");
});

test("legacy key files must remain private", { skip: process.platform === "win32" }, (t) => {
  const home = mkdtempSync(join(tmpdir(), "pace-test-"));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  assert.equal(legacyKey(home), undefined);
  const dir = join(home, ".config/garmin");
  mkdirSync(dir, { recursive: true });
  const file = join(dir, "connect-personal-api-key");
  writeFileSync(file, "synthetic", { mode: 0o600 });
  assert.equal(legacyKey(home), "synthetic");
  chmodSync(file, 0o644);
  assert.throws(() => legacyKey(home), /chmod 600/);
});
