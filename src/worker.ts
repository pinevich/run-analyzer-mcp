import { createMcpHandler } from "@modelcontextprotocol/server";
import { Hono } from "hono";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { garmin, type TokenCache, type FetchFn } from "./garmin.ts";
import { makeServer } from "./server.ts";
import { GarminPersonalProvider } from "./garmin-provider.ts";
import { UserError } from "./provider.ts";

// Allow the verified owner to test MCP discovery before enabling health reads.
async function unavailable(): Promise<never> {
  throw new UserError("Garmin data access is disabled. The owner must finish setup.", "disabled");
}

export type Env = {
  ENABLE_FIT?: string;
  MCP_HOST?: string;
  MCP_LIMIT?: { limit(options: { key: string }): Promise<{ success: boolean }> };
  GARMIN_PERSONAL_API_KEY?: string;
  ACCESS_TEAM?: string;
  ACCESS_AUD?: string;
  OWNER_EMAIL?: string;
};

type WorkerContext = {
  Bindings: Env;
  Variables: { provider: GarminPersonalProvider };
};

// Production uses Cloudflare Access managed OAuth. The Worker receives the
// signed Access assertion, never a Garmin key from the client.
export function buildWorker(keys = createRemoteJWKSet, send?: FetchFn) {
  const instances = new WeakMap<
    Env,
    { jwks: ReturnType<typeof createRemoteJWKSet>; tokens: TokenCache }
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
    if (!instance) {
      instance = { jwks: keys(new URL(issuer + "/cdn-cgi/access/certs")), tokens: {} };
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
      const get = key?.trim() ? garmin(key.trim(), send, instance.tokens) : unavailable;
      c.set("provider", new GarminPersonalProvider(get));
    }
    await next();
  });

  app.post("/mcp", (c) => {
    const provider = c.get("provider");
    return createMcpHandler(() => makeServer(() => provider, c.env.ENABLE_FIT === "true")).fetch(
      c.req.raw,
    );
  });
  app.all("/mcp", (c) => c.body(null, 405, { Allow: "POST" }));
  return app;
}

export default buildWorker();
