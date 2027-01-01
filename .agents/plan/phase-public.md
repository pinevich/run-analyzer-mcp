# Public onboarding and distribution

The owner requested a clean install, public repository improvements, automated releases, directory listings and feedback collection. No user credentials, production reads or paid services.

- [ ] Install published 0.1.0 on a disposable Ubuntu runner, use the interactive CLI, Secret Service and Codex, and check a synthetic 10 km result through the registered command. Replace Garmin fetch before launching any tools.
  Codex requires a custom `CODEX_HOME` to exist. Create a private directory before registration to isolate the test.
- [x] GitHub was already public. Added topics, description, npm homepage, badges, examples and a [contribution guide](../../CONTRIBUTING.md). Enabled private security reports.
- [ ] Release from reviewed `main` with version tags, changelogs and npm trusted publishing.
- [ ] Publish an npm patch with `mcpName`, required to prove ownership to the official MCP Registry. Verify downstream directory listings separately.
- [ ] Collect installation, feature and accuracy reports without asking for personal health data.
