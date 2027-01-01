import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { deploy } from "../src/cli/deploy.ts";

const args = ["--name", "synthetic-pace", "--namespace", "912345"];
test("the deployment wizard gates account checks and publishing independently", async () => {
  for (const confirmations of [0, 1, 2]) {
    const calls: string[] = [];
    let folder = "",
      asked = 0;
    await deploy(
      args,
      async () => ++asked <= confirmations,
      (argv, cwd) => {
        folder = cwd;
        calls.push(argv.includes("--dry-run") ? "dry" : argv[0]!);
        if (argv[0] === "whoami") return;
        const config = JSON.parse(readFileSync(argv[2]!, "utf8"));
        assert.equal(config.name, "synthetic-pace");
        assert.equal(config.ratelimits[0].namespace_id, "912345");
        assert.equal(config.preview_urls, false);
        assert.equal(config.vars, undefined);
        assert.ok(existsSync(config.main));
      },
    );
    assert.deepEqual(calls, ["dry", "whoami", "deploy"].slice(0, confirmations + 1));
    assert.ok(!existsSync(folder));
  }
});
test("bad names, failed builds and dry runs never proceed to account access", async () => {
  const no = async () => assert.fail("unexpected prompt");
  await assert.rejects(
    deploy(["--name", "../x", "--namespace", "3"], no, () => assert.fail()),
    /unused numeric/,
  );
  await assert.rejects(
    deploy(args, no, () => {
      throw new Error("failed build");
    }),
    /failed build/,
  );
  await deploy([...args, "--dry-run"], no, (argv) => assert.ok(argv.includes("--dry-run")));
});
