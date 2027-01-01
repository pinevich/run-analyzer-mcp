# Publish Run Analyzer

1. Open a PR from current `main`. Update the version in `package.json`, the lockfile, `src/server.ts` and both versions in `server.json`. Add `## X.Y.Z` and release notes to [CHANGELOG.md](CHANGELOG.md).
2. Use Node 24. Run `npm ci` and `npm run release:check`. This tests the package and performs a dry run. Inspect the file list. Review CI, including the isolated npm installation on Linux and native credential checks.
3. After merging and getting release approval, open **Actions → Publish Run Analyzer → Run workflow**. Choose `main` and enter the exact version without `v`. The equivalent CLI command for 0.1.1 is:

   ```sh
   gh workflow run release.yml --ref main -f version=0.1.1
   ```

The workflow verifies `main` before publishing. npm trusts this repository's `release.yml` in the `npm-release` environment, restricted to `main`. GitHub provides short-lived OIDC credentials. Never add an npm token to the repo.

After npm marks the version `latest`, the workflow compares the public archive with the tested file. It then creates the GitHub tag and release and submits `server.json` to the official MCP Registry. Check both jobs. Confirm the version on [npm](https://www.npmjs.com/package/run-analyzer-mcp) and in the [MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers?search=io.github.tUnknownLegend%2Frun-analyzer-mcp).

After publication, update `ONBOARD_VERSION` in `.github/workflows/credentials.yml` and record the release in the plan so the next PR exercises the public build.

If npm processing times out, check the registry and `npm stage list` before retrying. Rerun only failed jobs for the same commit. A mismatched archive must stop the release. Never reuse a published version. Deprecate a broken version and release a fix.
