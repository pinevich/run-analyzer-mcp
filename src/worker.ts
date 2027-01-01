import { createMcpHandler } from "@modelcontextprotocol/server";
import { Hono } from "hono";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { garmin, type TokenCache, type FetchFn } from "./garmin.ts";
import { makeServer } from "./server.ts";
import { GarminPersonalProvider } from "./garmin-provider.ts";

export type Env = {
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
    await next();
    c.header("Cache-Control", "private, no-store");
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
    } = env;
    if (!team || !/^[a-z0-9-]{1,63}$/.test(team) || !aud || !owner?.trim() || !key?.trim())
      return c.body(null, 503);
    const origin = c.req.header("Origin");
    if (url.protocol !== "https:" || (origin !== undefined && origin !== url.origin))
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
    c.set("provider", new GarminPersonalProvider(garmin(key.trim(), send, instance.tokens)));
    await next();
  });

  app.post("/mcp", (c) => {
    const provider = c.get("provider");
    return createMcpHandler(() => makeServer(provider)).fetch(c.req.raw);
  });
  app.all("/mcp", (c) => c.body(null, 405, { Allow: "POST" }));
  return app;
}

export default buildWorker();
