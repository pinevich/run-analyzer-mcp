# Run Analyzer

Use your Garmin Connect history to plan training with your AI assistant. Review up to 12 weeks of runs and compare pace and heart rate.

**[Copy the setup prompt](https://tunknownlegend.github.io/run-analyzer-mcp/#setup)** · [Русский](https://tunknownlegend.github.io/run-analyzer-mcp/ru/#setup) · [Հայերեն](https://tunknownlegend.github.io/run-analyzer-mcp/hy/#setup)

Paste the prompt into Codex or OpenCode. **Enter your [Garmin key](https://connect.garmin.com/app/settings/personalApiToken) only in your terminal.**

Run Analyzer reads one account. Your assistant can suggest a training plan but cannot save workouts to Garmin. Your chat app and AI provider may store results, including health data.

## Local setup

Prefer to set it up yourself? Install [Node.js 24+](https://nodejs.org/) and your client’s command-line tools.

**1. Install Run Analyzer and save your key.** Paste it when prompted. Your computer stores it in the system credential manager.

```sh
npm install -g run-analyzer-mcp
run-analyzer-mcp setup
```

**2. Run the command for your app.** Review the paths before you approve adding or replacing `pace` for your user account.

| App | Command |
| --- | --- |
| Codex | `run-analyzer-mcp connect codex` |
| OpenCode | `run-analyzer-mcp connect opencode` |

For other local MCP clients, select **stdio** and set the command to `run-analyzer-mcp`.

**3. Restart your app** and enable `pace` in a new chat. To check Garmin access, run `run-analyzer-mcp verify`. It asks permission to read one activity.

For kilometre splits, add `--fit` to the connection command. This downloads full activity files, which can contain GPS coordinates. [How metrics are calculated](https://github.com/tUnknownLegend/run-analyzer-mcp/blob/main/METRICS.md)

## ChatGPT web

You’ll need your own Cloudflare Worker and a ChatGPT account that supports custom MCP servers. [Set up ChatGPT](https://github.com/tUnknownLegend/run-analyzer-mcp/blob/main/CLOUDFLARE.md)

## Help

- **Missing tools:** Check `codex mcp list` or `opencode mcp list`. Reconnect if you moved Node.js or Run Analyzer.
- **Change your key:** Run `run-analyzer-mcp setup --replace`.
- **Remove your key:** Run `run-analyzer-mcp logout` and revoke it in Garmin. Remove any environment variable or file copies separately.
- **Report a problem:** [Setup](https://github.com/tUnknownLegend/run-analyzer-mcp/issues/new?template=installation.yml) · [Incorrect data](https://github.com/tUnknownLegend/run-analyzer-mcp/issues/new?template=accuracy.yml) · [Feature request](https://github.com/tUnknownLegend/run-analyzer-mcp/issues/new?template=feature.yml)

Issues are public. Keep keys, activity files and health data private. [Report a security issue privately](https://github.com/tUnknownLegend/run-analyzer-mcp/security/advisories/new).

## TypeScript SDK

Install with `npm install run-analyzer-mcp`. Use `RunAnalyzer` in a trusted server process and supply the key directly. The SDK never reads your keychain.

[npm](https://www.npmjs.com/package/run-analyzer-mcp) · [Release notes](https://github.com/tUnknownLegend/run-analyzer-mcp/releases) · [MCP Registry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.tUnknownLegend%2Frun-analyzer-mcp/versions/latest) · [Contribute](https://github.com/tUnknownLegend/run-analyzer-mcp/blob/main/CONTRIBUTING.md) · [MIT license](LICENSE)

Independent project for personal, non-commercial use. [Garmin API terms](https://developer.garmin.com/gc-developer-program/personal/personal-faq/)
