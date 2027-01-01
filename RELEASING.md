# Publish Run Analyzer

The repository is private. An npm release makes the packaged code, declarations, configuration and documentation public. Only release with the owner's explicit approval.

## Before the first release

- Review the [Garmin FAQ](https://developer.garmin.com/gc-developer-program/personal/personal-faq/) and current Supplemental Terms for Personal API Access in Garmin Connect. Confirm public distribution of this independent client. Each installation uses one person's own key for personal, non-commercial use.
- Verify setup, rotation, logout and client launch on supported platforms with disposable credentials. Check Windows command shims and Linux Secret Service. Do not run `verify` with a test key.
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

Compare the registry integrity with the checked archive. Record the version and commit. If a release is broken, deprecate it and ship a corrected version.
