# Deploy a personal Worker

Use this option when you want an OAuth-capable remote MCP client to reach your server while your computer is off. For local use, follow the [README](README.md). Every user needs their own Cloudflare account, Worker, Access policy and Garmin Personal API key.

## 1. Check the build

**Installed CLI:** Install Wrangler 4 on your PATH. Pick an unused name and rate limit namespace for your account. Run `run-analyzer-mcp deploy --name my-pace --namespace 123456 --dry-run` with your values. After `wrangler login`, omit `--dry-run` to review the account and confirm deployment. Continue at step 3. For every secret command below, use `wrangler secret put KEY_NAME --name my-pace` with your chosen Worker name in a clean directory. Never paste a secret into the command line.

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

The deploy command publishes to Cloudflare. Record the resulting `workers.dev` hostname. The endpoint is `https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev/mcp`. Until the four Access settings are present, requests reaching `/mcp` return HTTP 503. The root path returns 404. The Worker needs no domain purchase, D1, KV or separate OAuth database.

## 3. Require owner sign-in

For `workers.dev`, open **Workers & Pages → your Worker → Settings → Domains & Routes** and enable Access on the production hostname. First deployment may register the account's subdomain. Allow time for DNS and TLS provisioning; keep certificate checks enabled.

1. Set up [Cloudflare Access](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) and a sign-in method such as email one-time PIN. Create or edit a self-hosted Access application covering the whole production hostname. Keep the Worker dedicated to this one account.
2. Add an Allow policy for only your exact email. Remove broader Allow or Bypass rules and leave preview URLs disabled. Use the default RS256 signing option.
3. In Zero Trust under **Access controls → Applications**, edit the application's **Advanced settings** and enable [Managed OAuth](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/managed-oauth/). Allow only redirect URIs your client needs. Enable loopback or localhost callbacks if your local client requires them.
4. Copy the application's [Audience (AUD) tag](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/) and the team slug. For `example.cloudflareaccess.com`, the slug is `example`.

Cloudflare handles login and forwards a signed identity assertion to the Worker. The Worker checks the signature, expiry, issuer, application audience and owner email before running an MCP tool. This is a single-user installation. Keep Garmin authentication separate from the login flow.

## 4. Verify Access and set the five secrets

First run the unauthenticated probe in step 5. Confirm HTTP 401 with an OAuth discovery challenge. A 503 at this stage means Access did not intercept the request. Correct the policy before adding secrets. Rotate any key previously shared in chat. Review the owner's ChatGPT data controls before enabling health reads.

For ChatGPT web, open [Plugins](https://chatgpt.com/plugins) → **+ → Add custom MCP server**, supply the HTTPS `/mcp` URL and select OAuth with dynamic client registration (DCR). Leave static credentials blank. Allow only the [exact redirect URI](https://developers.openai.com/plugins/build/auth) shown for the connection in ChatGPT. Keep localhost and loopback redirects disabled for this pilot.

If ChatGPT rejects settings before showing a callback, check **Advanced settings → Managed OAuth → Allowed redirect URIs**. When the issuer does not advertise `authorization_response_iss_parameter_supported: true`, new ChatGPT connections use a unique path. With Garmin disabled and an exact owner policy, you can temporarily allow `https://chatgpt.com/connector/oauth/*` for registration. This permits other ChatGPT callback IDs too. Replace it with the exact URI from the created connection before signing in, or remove it if creation fails. Never allow the entire domain.

Use the interactive prompts below. Keep the values out of shell arguments, Git and chat. Each [secret update](https://developers.cloudflare.com/workers/configuration/secrets/) deploys a new version. Add the Garmin key last.

```bash
npx wrangler secret put MCP_HOST
npx wrangler secret put ACCESS_TEAM
npx wrangler secret put ACCESS_AUD
npx wrangler secret put OWNER_EMAIL
```

Now sign into ChatGPT and verify that the owner can discover the deployed tool set (12 default tools in this version). Without a Garmin key the Worker returns an explicit disabled-data error on tool calls and makes no Garmin requests. After verifying the owner policy, callback restrictions and consent, enable health reads with a fresh key:

```bash
npx wrangler secret put GARMIN_PERSONAL_API_KEY
```

| Name | Value |
| --- | --- |
| `MCP_HOST` | Exact lowercase production hostname without scheme, port, path or trailing slash |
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
- **503 from the Worker** — check all four Access settings, the `MCP_LIMIT` binding and the lowercase team slug.
- **429 from the Worker** — respect `Retry-After`. The [rate limit binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) uses namespace `704192` (keep unique per account) and permits approximately 30 authenticated POSTs/minute per location. Each POST can trigger multiple Garmin reads. `Server-Timing: pace;dur=…` reports milliseconds until a response is available. CPU, streaming and end-to-end latency need separate measurements.
- **Garmin tool error after discovery** — for access errors, check the key and its expiry. For outages or rate limits, wait at least `retry_after_seconds` before trying again. Each warm Worker instance tracks its own cooldowns.
- **Resource limits** — check the [Workers rate card](https://developers.cloudflare.com/workers/platform/pricing/) and dashboard. The simulator does not establish production CPU time, real network reachability or billing.

## Optional FIT processing

Leave `ENABLE_FIT` unset for 12 summary tools. Set it to the string `true` for four more tools: splits, timeline, pauses and running dynamics. Keep the setting on each deployment. Refresh the tools in ChatGPT after changing it. The local `--fit` flag works separately.

By default each FIT call downloads the full activity file into Worker memory. It can include GPS coordinates. The Worker returns calculated metrics and selected lap labels. Check consent, Garmin terms and Cloudflare limits first. [Local tests](.agents/plan/phase-2.10.md) can’t confirm production CPU or memory use.

Optional: set `ENABLE_FIT_CACHE` to the string `true` to reuse the last decoded run for 60 seconds in one warm Worker instance. This includes health measurements. The archive and GPS coordinates are never cached. Expired data is discarded on the next authorized POST or when the instance is reclaimed. Concurrent requests and different instances may download separately. Edits or revoked Garmin access may take up to a minute to be reflected. Owner verification and rate limits always apply. Leave unset for fresh reads.

## Live diagnostics

Set `ENABLE_DIAGNOSTICS` to the string `true` to emit one `pace_metrics` event per completed tool call. Open **Workers & Pages → your Worker → Logs → Live** before calling a tool. Search for `pace_metrics`. Or run this from the project directory with your Worker name:

```sh
npx wrangler tail my-pace --search pace_metrics --format pretty
```

`cache_hit: 1` means the Worker reused the decoded run. `cache_miss: 1` means it looked but found no usable entry. Both are zero when no cache lookup occurred. `garmin_requests` counts all attempts, including retries. `token_requests` and `fit_requests` are subsets. Compare `garmin_504s`, `token_504s` and `fit_504s` to locate timeouts. `duration_ms` measures Worker time after authorization and quota checks through tool completion.

The project leaves persistent Worker logging off. [Cloudflare live logs](https://developers.cloudflare.com/workers/observability/logs/real-time-logs/) may be sampled and include platform request metadata. Share only the `pace_metrics` line. It contains no IDs, credentials, URLs or health readings.

For updates, review the code and dependency lockfile, run `npm ci` and `npm run check`, then redeploy. Revoke credentials at Garmin and remove the Worker if retiring the service. Remove its Access application after the Worker is offline.
