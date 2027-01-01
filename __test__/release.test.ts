import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";

test("release only new package changes and keep MCP versions aligned", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "release-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args: string[]) => execFileSync("git", args, { cwd });
  const write = (file: string, text: string) => writeFileSync(join(cwd, file), text);
  const read = (file: string) => readFileSync(join(cwd, file), "utf8");
  function commit() {
    git("add", ".");
    git("commit", "--no-gpg-sign", "-qm", "Synthetic change");
  }
  function prepare() {
    execFileSync(process.execPath, [resolve(".github/prepare-release.mjs")], {
      cwd,
      env: { ...process.env, INPUT_VERSION: "", BEFORE: "HEAD^", GITHUB_OUTPUT: join(cwd, "out") },
    });
    return read("out");
  }
  git("init", "-q");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.invalid");
  mkdirSync(join(cwd, "src"));
  write("out", "");
  write("package.json", '{"name":"sample","version":"0.1.1"}');
  write("src/server.ts", 'const server = { version: "0.1.1" };');
  write("server.json", '{"packages":[{}]}');
  write("CHANGELOG.md", "## Unreleased\n");
  commit();
  git("tag", "v0.1.1");
  write("README.md", "Docs");
  write("package.json", '{"name":"sample","version":"0.1.1","devDependencies":{"test":"1"}}');
  commit();
  assert.equal(prepare(), "");
  write("src/example.ts", "export const value = 1;");
  commit();
  assert.equal(prepare(), "version=0.1.2\n");
  assert.equal(JSON.parse(read("package.json")).version, "0.1.2");
  assert.match(read("src/server.ts"), /"0\.1\.2"/);
  git("restore", ".");
  rmSync(join(cwd, "bundle"), { recursive: true });
  git("tag", "v0.1.2");
  assert.equal(prepare(), "");
  write("package.json", '{"name":"sample","version":"0.1.1","dependencies":{"test":"2"}}');
  write("CHANGELOG.md", "## Unreleased\n- Breaking: new format\n");
  commit();
  assert.equal(prepare(), "version=0.2.0\n");
  const server = JSON.parse(read("bundle/server.json"));
  assert.equal(server.version, "0.2.0");
  assert.equal(server.packages[0].version, server.version);
  assert.equal(read("bundle/notes.md"), "- Breaking: new format\n");
});
