# Distribution 2.3–2.6

The owner requested one npm package in four sequential changes. This track keeps the existing analytics phase numbers intact. `pace-mcp` is already taken; use `pace-garmin-mcp` provisionally. Confirm ownership, terms and release approval before publishing. Use Node 24, synthetic fixtures and isolated client and deployment tests. No live access, deployment or account linking.

- [x] **2.3 Package and CLI.** ESM build, allowlisted tarball, OS credential store, legacy key reads and confirmation before one live read. `feat/npm-cli` from `4f3e9e1`: 72 tests, Worker and clean tarball discovery passed. Storage tests used an injected store; platform keychains and live access remain untested.
- [x] **2.4 Clients.** `feat/client-setup`: use the client CLIs for user-wide registration with preview, confirmation and explicit FIT opt-in. Both OpenCode and Codex wrote the expected paths in disposable homes. 73 tests and installed tarball previews passed. No user configuration changed.
- [x] **2.5 Cloudflare.** `feat/guided-worker`: isolate the config, require name and namespace, dry-run before account and upload confirmations. Leave Access and secret prompts separate. 75 tests, simulated deployment and local Wrangler dry run from the installed package passed. No deployment.
- [x] **2.6 SDK.** `feat/typescript-sdk`: share 14 operations and schemas with MCP to keep results and privacy rules consistent. Export `Pace`, `PaceOptions` and `PaceError` from the package root. 77 tests and the compiled Worker passed on Node 24. A clean ESM consumer compiled and ran against the tarball, including a type check rejecting numeric IDs. No SDK keychain access.

Before release, verify real credential stores and client launchers across supported platforms, particularly Windows command shims. Publishing and live verification require separate approval.
