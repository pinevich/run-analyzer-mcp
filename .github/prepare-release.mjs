import { execFileSync } from "node:child_process";
import { isDeepStrictEqual } from "node:util";
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const read = (path) => readFileSync(path, "utf8");
const pkg = JSON.parse(read("package.json"));
const inputs = ["src", "wrangler.jsonc", "tsconfig.json", "tsconfig.build.json"];

function changed(base) {
  if (git("diff", "--name-only", base, "HEAD", "--", ...inputs)) return true;
  const previous = JSON.parse(git("show", `${base}:package.json`));
  return [
    "dependencies",
    "optionalDependencies",
    "peerDependencies",
    "engines",
    "exports",
    "bin",
    "files",
    "types",
    "type",
    "license",
    "mcpName",
  ].some((key) => !isDeepStrictEqual(previous[key], pkg[key]));
}

function prepare() {
  const tag = git("tag", "--list", "v*", "--sort=-version:refname")
    .split("\n")
    .find((name) => /^v\d+\.\d+\.\d+$/.test(name));
  if (!tag) throw Error("Missing previous release tag");
  git("merge-base", "--is-ancestor", tag, "HEAD");
  const manual = process.env.INPUT_VERSION;
  if (!manual && (!changed(process.env.BEFORE) || !changed(tag))) {
    console.log("No new package changes to publish.");
    return;
  }

  const changelog = read("CHANGELOG.md");
  const additions = git("diff", "-U0", tag, "HEAD", "--", "CHANGELOG.md")
    .split("\n")
    .filter((line) => line.startsWith("+- "))
    .map((line) => line.slice(1));
  const [major, minor, patch] = tag.slice(1).split(".").map(Number);
  const breaking = additions.some((line) => /^- Breaking:/i.test(line));
  const next = breaking
    ? major === 0
      ? `0.${minor + 1}.0`
      : `${major + 1}.0.0`
    : `${major}.${minor}.${patch + 1}`;
  const version = manual || next;
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw Error("Invalid release version");
  if (manual && version.localeCompare(tag.slice(1), "en", { numeric: true }) <= 0)
    throw Error("Manual release must be newer than the last tag");
  const notes = manual
    ? changelog.split(`## ${version}\n`)[1]?.split("\n## ")[0].trim()
    : additions.join("\n") ||
      git("log", "--format=- %s", `${tag}..HEAD`, "--", ...inputs, "package.json");
  if (!notes || (manual && version !== pkg.version)) throw Error("Check version and release notes");

  if (!manual) {
    // Stamp only the runner's checkout. Protected main stays free of bot pushes.
    const server = JSON.parse(read("server.json"));
    server.version = server.packages[0].version = version;
    writeFileSync("server.json", JSON.stringify(server, null, 2) + "\n");
    writeFileSync(
      "src/server.ts",
      read("src/server.ts").replace(`version: "${pkg.version}"`, `version: "${version}"`),
    );
    execFileSync("npm", [
      "version",
      version,
      "--no-git-tag-version",
      "--ignore-scripts",
      "--allow-same-version",
    ]);
    appendFileSync("CHANGELOG.md", `\n## ${version}\n\n${notes}\n`);
  }
  mkdirSync("bundle");
  writeFileSync("bundle/notes.md", notes + "\n");
  writeFileSync("bundle/server.json", read("server.json"));
  appendFileSync(process.env.GITHUB_OUTPUT, `version=${version}\n`);
}

prepare();
