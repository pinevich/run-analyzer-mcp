# Deploy a personal Worker

Use this option when you want an OAuth-capable remote MCP client to reach your server while your computer is off. For local use, follow the [README](README.md). Every user needs their own Cloudflare account, Worker, Access policy and Garmin Personal API key.

## 1. Check the build

Run these commands from the repository root on Node 24. If you already ran `npm ci`, skip that line.

```bash
npm ci
npm run check
```

The last step launches the compiled Worker in a local simulator, with a temporary test identity and fictional Garmin responses. The simulator checks a rejected request and a successful data request. No cloud account is required for this test.

## 2. Create your Worker

Sign in to the intended account. Check the `name` field in `wrangler.jsonc` first. Choose an unused name to avoid replacing an existing Worker.

```bash
npx wrangler login
npx wrangler whoami
npm run deploy
```

The deploy command publishes to Cloudflare. Record the resulting `workers.dev` hostname. The endpoint is `https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev/mcp`. Until configuration is complete, requests to `/mcp` return HTTP 503. The root path returns 404. The Worker needs no domain purchase, D1, KV or separate OAuth database.

## 3. Require owner sign-in

1. Set up [Cloudflare Access](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) and a sign-in method such as email one-time PIN. Create or edit a self-hosted Access application covering the whole production hostname. Keep the Worker dedicated to this one account.
2. Add an Allow policy for only your exact email. Remove broader Allow or Bypass rules and leave preview URLs disabled. Use the default RS256 signing option.
3. In Zero Trust under **Access controls → Applications**, edit the application's **Advanced settings** and enable [Managed OAuth](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/managed-oauth/). Allow only redirect URIs your client needs. Enable loopback or localhost callbacks if your local client requires them.
4. Copy the application's [Audience (AUD) tag](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/) and the team slug. For `example.cloudflareaccess.com`, the slug is `example`.

Cloudflare handles login and forwards a signed identity assertion to the Worker. The Worker checks the signature, expiry, issuer, application audience and owner email before running an MCP tool. This is a single-user installation. Keep Garmin authentication separate from the login flow.

## 4. Set the four secrets

Use the interactive prompts below. Keep the values out of shell arguments, Git and chat. Each [secret update](https://developers.cloudflare.com/workers/configuration/secrets/) deploys a new version. Add the Garmin key last.

```bash
npx wrangler secret put ACCESS_TEAM
npx wrangler secret put ACCESS_AUD
npx wrangler secret put OWNER_EMAIL
npx wrangler secret put GARMIN_PERSONAL_API_KEY
```

| Name | Value |
| --- | --- |
| `ACCESS_TEAM` | Team slug without protocol or domain |
| `ACCESS_AUD` | Exact application audience tag |
| `OWNER_EMAIL` | Email address in your Access Allow policy |
| `GARMIN_PERSONAL_API_KEY` | Key you generated in your own Garmin Connect account |

## 5. Verify and connect

From a terminal without a signed-in browser session, replace the hostname and run

```bash
curl -i -X POST https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev/mcp
```

Expect HTTP 401 with an OAuth discovery challenge from Access. A 302 redirect suggests a browser-based Access login without managed OAuth. A 401 without a challenge can mean the request reached the Worker directly. Check that the Access application covers that hostname before proceeding.

Register in an OAuth-capable client, for example OpenCode in a trusted project.

```bash
opencode mcp add pace-remote --url https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev/mcp
opencode mcp auth pace-remote
opencode mcp list
```

Sign in as the owner, list the tools and ask for your most recent activity. You can also select **Streamable HTTP** in ChatGPT Desktop. Web support depends on your ChatGPT account and workspace permissions. A deployed Worker alone does not add access to custom MCP servers on ChatGPT web.

## Troubleshooting

- **401 after sign-in** — check the team slug, audience, signing algorithm, expiration and the Access policy.
- **403 from the Worker** — verify the signed-in email and use a native MCP client. Cross-origin browser calls are rejected.
- **503 from the Worker** — check that all four secrets are present and the team slug uses lowercase letters, digits and hyphens.
- **Garmin tool error after successful discovery** — check the Garmin key and its expiry. Wait before retrying a rate-limited request.
- **Resource limits** — check the [Workers rate card](https://developers.cloudflare.com/workers/platform/pricing/) and dashboard. The simulator does not establish production CPU time, real network reachability or billing.

For updates, review the code and dependency lockfile, run `npm ci` and `npm run check`, then redeploy. Revoke credentials at Garmin and remove the Worker if retiring the service. Remove its Access application after the Worker is offline.
