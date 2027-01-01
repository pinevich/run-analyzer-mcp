import { UserError } from "./provider.ts";
const origin = "https://personal.connectapi.garmin.com";
const tokenPath = "/personalapitoken-service/personal-api/personal-api-key/token";

export type FetchFn = (url: string, options: RequestInit) => Promise<Response>;
export type TokenCache = { value?: string; renewAt?: number };

function statusError(response: Response): UserError {
  const { status } = response;
  switch (status) {
    case 401:
    case 403:
      return new UserError("Garmin denied access. Check the Personal API key and expiry.");
    case 404:
      return new UserError("Garmin could not find this resource.");
    case 429: {
      const wait = response.headers.get("Retry-After");
      if (wait && /^\d{1,6}$/.test(wait))
        return new UserError(`Garmin rate limit reached. Retry after ${Number(wait)} seconds.`);
      return new UserError("Garmin rate limit reached. Wait before trying again.");
    }
    default:
      return new UserError("Garmin returned HTTP " + status + ".");
  }
}

// Keep the in-flight request local to one Worker invocation. Only completed
// bearer tokens can be reused across requests in a warm isolate.
export function garmin(apiKey: string, send: FetchFn = fetch, cache: TokenCache = {}) {
  let pending: Promise<string> | undefined;
  async function request(path: string, method: "GET" | "POST", authorization: string) {
    try {
      return await send(origin + path, {
        method,
        headers: { Authorization: authorization, Accept: "*/*" },
        signal: AbortSignal.timeout(12_000),
        redirect: "manual",
        cache: "no-store",
      });
    } catch (error) {
      if (error instanceof Error && error.name === "TimeoutError")
        throw new UserError("Garmin timed out. Try again later.");
      throw new UserError("Garmin could not be reached. Try again later.");
    }
  }

  async function exchange() {
    const response = await request(tokenPath, "POST", "ApiKey " + apiKey);
    if (!response.ok) throw statusError(response);
    // The Personal API returns a plain text bearer token.
    const token = (
      await response.text().catch(() => {
        throw new UserError("Cannot read Garmin credentials. Try again later.");
      })
    ).trim();
    if (!/^[A-Za-z0-9._~+\/-]+=*$/.test(token))
      throw new UserError("Unexpected token response from Garmin.");
    cache.value = token;
    cache.renewAt = Date.now() + 23 * 3600_000;
    return token;
  }

  async function bearer() {
    if (cache.value && cache.renewAt && Date.now() < cache.renewAt) return cache.value;
    pending ??= exchange().finally(() => {
      pending = undefined;
    });
    return pending;
  }

  return async function get(
    path: string,
    query: Record<string, string | number> = {},
  ): Promise<unknown> {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) params.set(k, String(v));
    const target = path + (params.size ? "?" + params.toString() : "");
    const token = await bearer();
    let res = await request(target, "GET", "Bearer " + token);
    if (res.status === 401) {
      if (cache.value === token) delete cache.value;
      res = await request(target, "GET", "Bearer " + (await bearer()));
    }
    if (!res.ok) throw statusError(res);
    if (res.status === 206)
      throw new UserError("Garmin returned partial data. Narrow the date range.");
    if (res.status === 204) return null;
    try {
      const body = await res.text();
      return JSON.parse(body);
    } catch {
      throw new UserError("Garmin returned an unreadable data response.");
    }
  };
}
export type Get = ReturnType<typeof garmin>;
