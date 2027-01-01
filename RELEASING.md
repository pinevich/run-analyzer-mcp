# Publish Run Analyzer

The repository is private. An npm release makes the packaged code, declarations, configuration and documentation public. Only release with the owner's explicit approval.

## Before the first release

- Check the PR's native credential jobs on macOS, Windows and Linux. `npm run check:credentials` exercises a disposable entry on a machine with an unlocked credential store. Never run `verify` with a test key.
- Check `npm view run-analyzer-mcp name --registry=https://registry.npmjs.org/`. A 404 does not reserve the name. Stop if another publisher owns it.

## Prepare a release

Use Node 24 and a clean checkout of the approved `main` commit. For later releases, update the version in `package.json`, `package-lock.json`, `src/server.ts` and examples together in a PR. npm versions cannot be reused.

```sh
npm ci
npm run release:check
```

This runs the full checks, audits production dependencies, installs and exercises the tarball, then runs `npm publish --dry-run`. It never uploads the package. Stop on any failure. Review the printed file list and integrity value. Publish only the exact archive from this successful run.

## Publish manually

Use the intended npm account with 2FA. Authenticate in the browser; keep credentials out of Git and shell arguments. Replace `0.1.0` below for later releases.

```sh
npm login --registry=https://registry.npmjs.org/
npm whoami --registry=https://registry.npmjs.org/
```

Confirm the account and release approval before continuing. The next command publishes publicly.

```sh
npm publish ./run-analyzer-mcp-0.1.0.tgz --ignore-scripts --access public --registry=https://registry.npmjs.org/
npm view run-analyzer-mcp@0.1.0 dist.integrity --registry=https://registry.npmjs.org/
```

The registry may show `0.0.0-stage` during processing. Check `npm stage list run-analyzer-mcp` with npm 11.15+ for pending approvals. If the queue is empty, allow time for [npm scanning](https://github.blog/changelog/2026-07-28-npm-publish-time-malware-scanning-and-dual-use-metadata/). Avoid resubmitting or bumping the version while processing.

Compare registry integrity with the checked archive and verify `npm view run-analyzer-mcp dist-tags.latest`. Record the version and commit in `.agents/plan/phase-distribution.md`. If a release is broken, deprecate it and ship a corrected version.
