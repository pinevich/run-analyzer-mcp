# Contribute to Run Analyzer

Use Node 24. Fork the repo, branch from `main` and keep each PR focused on one change.

```sh
npm ci
npm run demo
npm run check
npm run check:package
```

Pace CI checks PRs targeting `main` and pushes to `main`. Website builds run for changes to `site/`, `.nvmrc` or the [Pages workflow](.github/workflows/pages.yml).

PRs that change the CLI, key storage, Node or npm setup, or [credential checks and their inputs](.github/workflows/credentials.yml) also run Native credentials in parallel on Linux, Windows and macOS. Linux includes a clean install of the published npm package.

The demo and tests use fictional data. Never commit keys, `.env`, activity downloads, health records or private chat logs. Never call Garmin from a test. Describe bugs with synthetic inputs, units and expected results.

Add a regression test for a fix. Update the relevant docs and [plan](.agents/plan/README.md) in the same PR. Include what changed, why, and which checks you ran. See [AGENTS.md](AGENTS.md) for project rules.

Package commit subjects become [release notes](RELEASING.md). Describe the change for users and start the squash commit title with `Breaking:` for incompatible changes.

Report suspected vulnerabilities through [private security reporting](https://github.com/pinevich/run-analyzer-mcp/security/advisories/new). Keep exploit details out of public issues.
