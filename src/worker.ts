import { createMcpHandler } from "@modelcontextprotocol/server";
import { Hono } from "hono";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { garmin, type TokenCache, type FetchFn } from "./garmin.ts";
import { makeServer } from "./server.ts";
import { GarminPersonalProvider, type RunCache } from "./garmin-provider.ts";
import { UserError } from "./provider.ts";

// Allow the verified owner to test MCP discovery before enabling health reads.
async function unavailable(): Promise<never> {
  throw new UserError("Garmin data access is disabled. The owner must finish setup.", "disabled");
}

export type Env = {
  ENABLE_FIT?: string;
  ENABLE_FIT_CACHE?: string;
  ENABLE_DIAGNOSTICS?: string;
  MCP_HOST?: string;
  MCP_LIMIT?: { limit(options: { key: string }): Promise<{ success: boolean }> };
  GARMIN_PERSONAL_API_KEY?: string;
  ACCESS_TEAM?: string;
  ACCESS_AUD?: string;
  OWNER_EMAIL?: string;
};

type WorkerContext = {
  Bindings: Env;
  Variables: { provider: GarminPersonalProvider; finish?: () => void };
};

// Keep counters local to this authorized invocation. Only count actual fetches,
// including retries, and never pass the request or response to the logger.
function diagnostics(send: FetchFn = fetch) {
  const start = Date.now();
  const counts = {
    cache_hit: 0,
    cache_miss: 0,
    garmin_requests: 0,
    token_requests: 0,
    fit_requests: 0,
    garmin_504s: 0,
    token_504s: 0,
    fit_504s: 0,
  };
  const counted: FetchFn = async (url, init) => {
    const token = init.method === "POST";
    const fit = new URL(url).pathname.startsWith("/download-service/");
    counts.garmin_requests++;
    if (token) counts.token_requests++;
    if (fit) counts.fit_requests++;
    const response = await send(url, init);
    if (response.status === 504) {
      counts.garmin_504s++;
      if (token) counts.token_504s++;
      if (fit) counts.fit_504s++;
    }
    return response;
  };
  return {
    send: counted,
    lookup(hit: boolean) {
      counts[hit ? "cache_hit" : "cache_miss"]++;
    },
    finish() {
      // eslint-disable-next-line no-console -- opt-in, fixed numeric counters only
      console.log(
        JSON.stringify({
          event: "pace_metrics",
          ...counts,
          duration_ms: Math.max(0, Date.now() - start),
        }),
      );
    },
  };
}

// Production uses Cloudflare Access managed OAuth. The Worker receives the
// signed Access assertion, never a Garmin key from the client.
export function buildWorker(keys = createRemoteJWKSet, send?: FetchFn) {
  const instances = new WeakMap<
    Env,
    {
      jwks: ReturnType<typeof createRemoteJWKSet>;
      tokens: TokenCache;
      runs: RunCache;
      owner: string;
      key: string | undefined;
      issuer: string;
    }
  >();
  const app = new Hono<WorkerContext>({
    getPath: (request) => new URL(request.url).pathname,
  });
  app.use("*", async (c, next) => {
    const start = Date.now();
    await next();
    c.header("Cache-Control", "private, no-store");
    c.header("Server-Timing", `pace;dur=${Math.max(0, Date.now() - start)}`);
  });
  app.notFound((c) => c.body(null, 404));
  app.onError((_error, c) => c.body(null, 500));

  app.use("/mcp", async (c, next) => {
    const env = c.env;
    const url = new URL(c.req.url);
    const {
      ACCESS_TEAM: team,
      ACCESS_AUD: aud,
      OWNER_EMAIL: owner,
      GARMIN_PERSONAL_API_KEY: key,
      MCP_HOST: host,
      MCP_LIMIT: limiter,
    } = env;
    if (
      !team ||
      !/^[a-z0-9-]{1,63}$/.test(team) ||
      !aud?.trim() ||
      !owner?.trim() ||
      !host ||
      !limiter
    )
      return c.body(null, 503);
    const origin = c.req.header("Origin");
    if (url.origin !== `https://${host}` || (origin !== undefined && origin !== url.origin))
      return c.body(null, 403);
    const token = c.req.header("Cf-Access-Jwt-Assertion");
    if (!token) return c.body(null, 401);
    const issuer = "https://" + team + ".cloudflareaccess.com";
    let instance = instances.get(env);
    if (
      !instance ||
      instance.owner !== owner ||
      instance.key !== key ||
      instance.issuer !== issuer
    ) {
      instance = {
        jwks: keys(new URL(issuer + "/cdn-cgi/access/certs")),
        tokens: {},
        runs: {},
        owner,
        key,
        issuer,
      };
      instances.set(env, instance);
    }
    try {
      const { payload } = await jwtVerify(token, instance.jwks, {
        issuer,
        audience: aud,
        algorithms: ["RS256"],
        requiredClaims: ["exp", "email"],
      });
      if (
        typeof payload.email !== "string" ||
        payload.email.toLowerCase() !== owner.trim().toLowerCase()
      )
        return c.body(null, 403);
    } catch {
      return c.body(null, 401);
    }
    if (c.req.method === "POST") {
      // One owner per installation. Never send an email or a Garmin ID as a counter key.
      const { success } = await limiter.limit({ key: "pace-owner" });
      if (!success) return c.body(null, 429, { "Retry-After": "60" });
      const metrics = env.ENABLE_DIAGNOSTICS === "true" ? diagnostics(send) : undefined;
      if (metrics) c.set("finish", metrics.finish);
      const get = key?.trim()
        ? garmin(key.trim(), metrics?.send ?? send, instance.tokens)
        : unavailable;
      const reuse = key?.trim() && env.ENABLE_FIT === "true" && env.ENABLE_FIT_CACHE === "true";
      if (
        !reuse ||
        !instance.tokens.value ||
        Date.now() >= (instance.tokens.renewAt ?? 0) ||
        Date.now() >= (instance.runs.entry?.expires ?? Infinity)
      )
        instance.runs = {};
      const account = instance;
      c.set(
        "provider",
        new GarminPersonalProvider(
          async (path, params) => {
            try {
              return await get(path, params);
            } catch (error) {
              if (error instanceof UserError && error.code === "access_denied") account.runs = {};
              throw error;
            }
          },
          "Garmin Connect",
          reuse ? account.runs : undefined,
          metrics?.lookup,
        ),
      );
    }
    await next();
  });

  app.post("/mcp", (c) => {
    const provider = c.get("provider");
    return createMcpHandler(() =>
      makeServer(() => provider, c.env.ENABLE_FIT === "true", c.get("finish")),
    ).fetch(c.req.raw);
  });
  app.all("/mcp", (c) => c.body(null, 405, { Allow: "POST" }));
  return app;
}

export default buildWorker();
