# Distribution 2.3–2.6

- [x] [0.2.3](https://github.com/pinevich/run-analyzer-mcp/releases/tag/v0.2.3) published from `caac046`. Verified the new Pages homepage in npm latest and version 0.2.3 in the MCP Registry. Update Linux onboarding to test this release.

- [x] Include `homepage` in automatic release detection. Verify a homepage-only edit produces a patch and preserves the URL when stamping the version.

The owner requested one npm package in four sequential changes. This track keeps the existing analytics phase numbers intact. Use Node 24, synthetic fixtures and isolated client and deployment tests. No live access, deployment or account linking.

- [x] Published owner-approved [0.2.2](https://github.com/pinevich/run-analyzer-mcp/releases/tag/v0.2.2) from `78fec6e`. Verified npm latest and MCP Registry version after the checked archive passed publication.

- [x] **2.3 Package and CLI.** ESM build, allowlisted tarball, OS credential store, legacy key reads and confirmation before one live read. `feat/npm-cli` from `4f3e9e1`: 72 tests, Worker and clean tarball discovery passed. Storage tests used an injected store; platform keychains and live access remain untested.
- [x] **2.4 Clients.** `feat/client-setup`: use the client CLIs for user-wide registration with preview, confirmation and explicit FIT opt-in. Both OpenCode and Codex wrote the expected paths in disposable homes. 73 tests and installed tarball previews passed. No user configuration changed.
- [x] `feat/claude-setup`: use Claude Code’s native `claude mcp add --scope user pace -- run-analyzer-mcp` with the published package. Verified the command and empty arguments in a disposable Claude profile. No change to the Run Analyzer CLI or live account.
- [x] **2.5 Cloudflare.** `feat/guided-worker`: isolate the config, require name and namespace, dry-run before account and upload confirmations. Leave Access and secret prompts separate. 75 tests, simulated deployment and local Wrangler dry run from the installed package passed. No deployment.
- [x] **2.6 SDK.** `feat/typescript-sdk`: share 14 operations and schemas with MCP to keep results and privacy rules consistent. Export `Pace`, `PaceOptions` and `PaceError` from the package root. 77 tests and the compiled Worker passed on Node 24. A clean ESM consumer compiled and ran against the tarball, including a type check rejecting numeric IDs. No SDK keychain access.

## Publication

- [x] Rename the provisional package, binary and MCP identity to `run-analyzer-mcp` at the owner's request. Use `RunAnalyzer` in the SDK. Retain `Pace` aliases, the credential service, client entry `pace` and existing Worker name for compatibility.
- [x] `feat/run-analyzer-release`: `npm run release:check` passed on Node 24 with synthetic data. The 0.1.0 tarball passed clean installation, SDK compilation, CLI discovery, Worker dry run and npm publication dry run. Production audit: zero known vulnerabilities.
- [x] Remove distribution review from the release checklist at the owner's request. Keep the personal-use notice in the README.
- [x] [Native checks](https://github.com/pinevich/run-analyzer-mcp/actions/runs/53160759120) on `feat/native-credential-checks` (`04ab03a`): macOS Keychain, Windows Credential Manager and Linux Secret Service passed save, overwrite protection, rotation, fresh-process read and removal. Both client launchers passed with disposable commands, including Windows `.cmd` shims via `cross-spawn`. Preserve Windows shell lookup in isolated tests. Node 24 passed 79 tests and the Worker check.
- [x] Owner approved `run-analyzer-mcp@0.1.0` from fresh `main` at `01c403c` (PR #22). `vgpinevich` submitted the checked tarball after 105 tests, native checks, production audit and clean installation passed. The initial registry response was a temporary placeholder; see [release checks](../../RELEASING.md).
- [x] After PR #17, 95 tests and the npm dry run passed locally. A repeat Linux job exposed a startup race: start D-Bus with the isolated runtime directory and wait for Secret Service before writing.
- [x] 1 January 2027: npm tagged [0.1.0](https://www.npmjs.com/package/run-analyzer-mcp/v/0.1.0) as `latest`. The public download matched the tested archive byte for byte. Registry SHA-512: `UJlVW/+Zp0+Fz69lYsVPFbZ3gWRfYuhE0QwHPd3DeAMHp3zXgtIB6ayzl91Q06xQ9P8E64sFAufn8b236hONuQ==`.
