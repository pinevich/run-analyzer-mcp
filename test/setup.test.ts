import { test } from "node:test";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, statSync, rmSync, chmodSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test(
  "setup keeps an existing key, restricts access and never echoes the key",
  { skip: process.platform === "win32" },
  () => {
    const home = mkdtempSync(join(tmpdir(), "pace-test-"));
    const env = { PATH: process.env.PATH, HOME: home };
    try {
      const run = (input: string) =>
        spawnSync("bash", ["scripts/setup.sh"], { env, encoding: "utf8", input: input + "\n" });
      const setup = run("synthetic-private-key");
      assert.equal(setup.status, 0);
      assert.doesNotMatch(setup.stdout + setup.stderr, /synthetic-private-key/);
      const file = join(home, ".config/garmin/connect-personal-api-key");
      assert.equal(statSync(file).mode & 0o777, 0o600);
      assert.equal(run("replacement").status, 0);
      assert.equal(readFileSync(file, "utf8").trim(), "synthetic-private-key");
      chmodSync(file, 0o644);
      const denied = spawnSync(process.execPath, ["src/stdio.ts"], {
        env,
        encoding: "utf8",
        input: "",
      });
      assert.equal(denied.status, 1);
      assert.match(denied.stderr, /chmod 600/);
    } finally {
      rmSync(home, { recursive: true, force: true });
    }
  },
);
