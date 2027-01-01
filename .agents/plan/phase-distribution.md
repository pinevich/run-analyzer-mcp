# Distribution 2.3–2.6

The owner requested one npm package in four sequential changes. This track keeps the existing analytics phase numbers intact. `pace-mcp` is already taken; use `pace-garmin-mcp` provisionally. Confirm ownership, terms and release approval before publishing. Use Node 24, synthetic fixtures and isolated client and deployment tests. No live access, deployment or account linking.

- [x] **2.3 Package and CLI.** ESM build, allowlisted tarball, OS credential store, legacy key reads and confirmation before one live read. `feat/npm-cli` from `4f3e9e1`: 72 tests, Worker and clean tarball discovery passed. Storage tests used an injected store; platform keychains and live access remain untested.
- [ ] **2.4 Clients.** Register stdio via official client CLIs with preview, confirmation, no embedded credentials and explicit FIT opt-in. Verify paths and failed registrations.
- [ ] **2.5 Cloudflare.** Guide an owner through deployment with an isolated config, explicit confirmation and separate Access and secret steps. Test with simulated Wrangler and a real local dry run.
- [ ] **2.6 SDK.** Export a typed client with the same validation, safeguards, warnings and analytics as MCP. Test a clean consumer and keep Node credential storage out of the SDK.
