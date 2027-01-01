# Distribution 2.3–2.6

The owner requested one npm package in four sequential changes. This track keeps the existing analytics phase numbers intact. Use Node 24, synthetic fixtures and isolated client and deployment tests. No live access, deployment or account linking.

- [x] **2.3 Package and CLI.** ESM build, allowlisted tarball, OS credential store, legacy key reads and confirmation before one live read. `feat/npm-cli` from `4f3e9e1`: 72 tests, Worker and clean tarball discovery passed. Storage tests used an injected store; platform keychains and live access remain untested.
- [x] **2.4 Clients.** `feat/client-setup`: use the client CLIs for user-wide registration with preview, confirmation and explicit FIT opt-in. Both OpenCode and Codex wrote the expected paths in disposable homes. 73 tests and installed tarball previews passed. No user configuration changed.
- [x] **2.5 Cloudflare.** `feat/guided-worker`: isolate the config, require name and namespace, dry-run before account and upload confirmations. Leave Access and secret prompts separate. 75 tests, simulated deployment and local Wrangler dry run from the installed package passed. No deployment.
- [x] **2.6 SDK.** `feat/typescript-sdk`: share 14 operations and schemas with MCP to keep results and privacy rules consistent. Export `Pace`, `PaceOptions` and `PaceError` from the package root. 77 tests and the compiled Worker passed on Node 24. A clean ESM consumer compiled and ran against the tarball, including a type check rejecting numeric IDs. No SDK keychain access.

## Publication

- [x] Rename the provisional package, binary and MCP identity to `run-analyzer-mcp` at the owner's request. Use `RunAnalyzer` in the SDK. Retain `Pace` aliases, the credential service, client entry `pace` and existing Worker name for compatibility.
- [x] `feat/run-analyzer-release`: `npm run release:check` passed on Node 24 with synthetic data. The 0.1.0 tarball passed clean installation, SDK compilation, CLI discovery, Worker dry run and npm publication dry run. Production audit: zero known vulnerabilities.
- [ ] Follow [RELEASING.md](../../RELEASING.md): review terms and public contents, verify native storage and client launchers, confirm name availability and authenticate the publisher. The initial registry lookup returned 404 and `npm whoami` returned `ENEEDAUTH`. Publishing requires explicit approval.
