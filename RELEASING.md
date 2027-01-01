# Publish Run Analyzer

Merging to `main` automatically publishes changes to `src/`, TypeScript build settings, `wrangler.jsonc`, runtime dependencies or package entry points and metadata listed in [the release script](.github/prepare-release.mjs). Docs, site, tests, workflows, lockfile and dev dependency edits alone skip publication.

Add bullets under `## Unreleased` in [CHANGELOG.md](CHANGELOG.md). The workflow uses new bullets since the latest release tag, falling back to commit subjects. The default bump is a patch. A new `- Breaking:` bullet bumps the minor version before 1.0 and the major version thereafter.

Versions are stamped in the runner before `npm run release:check`. The GitHub tag points to the source commit. Use the tag and npm for published versions; files on `main` retain their development version.

For a manual release, **Actions → Publish Run Analyzer → Run workflow** requires a newer version already in `package.json`, the lockfile, `src/server.ts`, both `server.json` fields and a matching `## X.Y.Z` changelog section. Use `main` and enter the version without `v`.

npm trusts this repository's `release.yml` in the main-only `npm-release` environment. GitHub provides short-lived OIDC credentials. Never add an npm token to the repo.

After npm marks the version `latest`, the workflow compares the public archive with the tested file. It then creates the GitHub tag and release and submits `server.json` to the official MCP Registry. Check both jobs. Confirm the version on [npm](https://www.npmjs.com/package/run-analyzer-mcp) and in the [MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.tUnknownLegend%2Frun-analyzer-mcp).

After publication, update `ONBOARD_VERSION` in `.github/workflows/credentials.yml` and record the release in the plan so the next PR exercises the public build.

If npm processing times out, check the registry and `npm stage list` before retrying. Rerun only failed jobs for the same commit. A mismatched archive must stop the release. Never reuse a published version. Deprecate a broken version and release a fix.
