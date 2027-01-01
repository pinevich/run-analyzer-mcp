# Publish Run Analyzer

Merging to `main` automatically publishes changes to `src/`, TypeScript build settings, `wrangler.jsonc`, runtime dependencies or package entry points and metadata listed in [the release script](.github/prepare-release.mjs). Docs, site, tests, workflows, lockfile and dev dependency edits alone skip publication.

[GitHub Releases](https://github.com/pinevich/run-analyzer-mcp/releases) holds the release history. Automatic and manual releases use commit subjects since the last tag for the paths above, including all `package.json` edits. The default bump is a patch. Start a subject with `Breaking:`, `feat!:` or `feat(scope)!:` to bump the minor version before 1.0 and the major version thereafter.

Changing `homepage` triggers a release. Check `npm view run-analyzer-mcp@latest homepage` against the [website](https://pinevich.github.io/run-analyzer-mcp/) after publication.

Versions are stamped in the runner before `npm run release:check`. The GitHub tag points to the source commit. Use the tag and npm for published versions; files on `main` retain their development version.

For a manual release, **Actions → Publish Run Analyzer → Run workflow** requires a newer version already in `package.json`, the lockfile, `src/server.ts` and both `server.json` fields. Use `main` and enter the version without `v`.

Before merging an owner rename, verify the npm trusted publisher points to `pinevich/run-analyzer-mcp`, workflow `release.yml`, environment `npm-release` (main only). GitHub provides short-lived OIDC credentials. Never add an npm token to the repo. The new MCP name `io.github.pinevich/run-analyzer-mcp` creates a separate listing on first publication.

After npm marks the version `latest`, the workflow compares the public archive with the tested file. It then creates the GitHub tag and release and submits `server.json` to the official MCP Registry. Check both jobs. Confirm the version on [npm](https://www.npmjs.com/package/run-analyzer-mcp) and in the [MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.pinevich%2Frun-analyzer-mcp).

After publication, update `ONBOARD_VERSION` in `.github/workflows/credentials.yml` and record the release in the plan so the next PR exercises the public build.

If npm processing times out, check the registry and `npm stage list` before retrying. Rerun only failed jobs for the same commit. A mismatched archive must stop the release. Never reuse a published version. Deprecate a broken version and release a fix.
