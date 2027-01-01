# Public onboarding and distribution

The owner requested a clean install, public repository improvements, automated releases, directory listings and feedback collection. No user credentials, production reads or paid services.

- [x] [Clean Ubuntu onboarding](https://github.com/tUnknownLegend/run-analyzer-mcp/actions/runs/53169001518/job/164646560118) passed with npm 0.1.0, interactive setup and verification, Secret Service, Codex, a synthetic 10 km result through the registered command and logout. No live Garmin requests.
  Codex requires a custom `CODEX_HOME` to exist. Create a private directory before registration to isolate the test.
- [x] GitHub was already public. Added topics, description, npm homepage, badges, examples and a [contribution guide](../../CONTRIBUTING.md). Enabled private security reports.
- [x] Configured npm trust for `release.yml` in the main-only `npm-release` environment. [Release workflow](../../RELEASING.md) checks the archive, publishes via OIDC, verifies the public bytes and generates the tag and release from the changelog. Tagged 0.1.0 at `01c403c`.
- [x] [Workflow run](https://github.com/tUnknownLegend/run-analyzer-mcp/actions/runs/53170031127) published 0.1.1 from `18f744f` to npm and the [official MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.tUnknownLegend%2Frun-analyzer-mcp/versions/latest). The public bytes matched the checked archive. [Ubuntu onboarding passed on 0.1.1](https://github.com/tUnknownLegend/run-analyzer-mcp/actions/runs/53170683451/job/164651979942). Preserve this version in the separate credential workflow introduced by PR #30.
  The official publisher validated `server.json` for 0.1.1. Local release check passed 108 tests, the compiled Worker, audit and clean package installation.
- [ ] Verify downstream listings after review. Submitted the [GitHub gallery request](https://github.com/github/github-mcp-server/discussions/1257#discussioncomment-20989073). For PulseMCP, the [AI catalog](../../.well-known/ai-catalog.json) links to the local stdio package descriptor. Never advertise a personal Worker as a public endpoint.
- [x] Add three public issue forms and README links. Triage `installation`, `accuracy` and `enhancement` separately. Ask for synthetic reproductions and add regression tests for confirmed errors. No automatic collection.
