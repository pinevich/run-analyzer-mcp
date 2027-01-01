import { checkTimeout, UserError } from "./provider.ts";
import { activityFile } from "./fit-archive.ts";
const origin = "https://personal.connectapi.garmin.com";
const tokenPath = "/personalapitoken-service/personal-api/personal-api-key/token";
const downloadPath = "/download-service/files/activity/";

export type FetchFn = (url: string, options: RequestInit) => Promise<Response>;
export type TokenCache = {
  value?: string;
  renewAt?: number;
  blockedUntil?: number;
  unavailableUntil?: Map<string, number>;
};

function retryAfter(response: Response) {
  const raw = response.headers.get("Retry-After");
  if (!raw) return;
  if (/^\d{1,10}$/.test(raw)) return Number(raw);
  const date = Date.parse(raw);
  if (Number.isFinite(date) && new Date(date).toUTCString() === raw)
    return Math.max(0, Math.ceil((date - Date.now()) / 1000));
}

const defaultCooldown = 60;
function limited(seconds = defaultCooldown) {
  return new UserError(
    `Garmin rate limit reached. Retry after ${seconds} seconds.`,
    "rate_limited",
    seconds,
  );
}

function statusError(response: Response): UserError {
  const { status } = response;
  switch (status) {
    case 401:
    case 403:
      return new UserError(
        "Garmin denied access. Check the Personal API key and expiry.",
        "access_denied",
      );
    case 404:
      return new UserError("Garmin could not find this resource.", "not_found");
    case 429:
      return limited(retryAfter(response));
    default:
      return new UserError(
        "Garmin returned HTTP " + status + ". Try again later.",
        "unavailable",
        retryAfter(response),
      );
  }
}

// Keep the in-flight request local to one Worker invocation. Only completed
// bearer tokens can be reused across requests in a warm isolate.
export function garmin(
  apiKey: string,
  send: FetchFn = fetch,
  cache: TokenCache = {},
  retry = true,
) {
  let pending: Promise<string> | undefined;
  let transientRetry = retry;
  let refresh: Promise<string> | undefined;
  const deadline = Date.now() + 24_000;
  async function reserveRetry() {
    const delay = 200 + Math.floor(Math.random() * 201);
    if (!transientRetry || deadline - Date.now() <= delay + 1000) return false;
    transientRetry = false;
    await new Promise((resolve) => setTimeout(resolve, delay));
    return true;
  }
  async function request(path: string, method: "GET" | "POST", authorization: string) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new UserError("Garmin timed out. Try again later.", "timeout");
    if (cache.blockedUntil && cache.blockedUntil > Date.now())
      throw limited(Math.ceil((cache.blockedUntil - Date.now()) / 1000));
    // Share cooldowns by service, never by private query, date or activity ID.
    const service = path.split(/[/?]/, 2)[1] ?? "";
    const resume = cache.unavailableUntil?.get(service);
    if (resume && resume > Date.now()) {
      const seconds = Math.ceil((resume - Date.now()) / 1000);
      throw new UserError(
        `Garmin service unavailable. Retry after ${seconds} seconds.`,
        "unavailable",
        seconds,
      );
    }
    try {
      const response = await send(origin + path, {
        method,
        headers: {
          Authorization: authorization,
          Accept: path.startsWith(downloadPath)
            ? "application/zip, application/x-zip-compressed, application/octet-stream"
            : "*/*",
        },
        signal: AbortSignal.timeout(Math.min(remaining, 12_000)),
        redirect: "manual",
        cache: "no-store",
      });
      if (response.status === 429) {
        cache.blockedUntil = Math.max(
          cache.blockedUntil ?? 0,
          Date.now() + (retryAfter(response) ?? defaultCooldown) * 1000,
        );
      } else if (response.status >= 500) {
        const seconds = retryAfter(response);
        if (seconds) {
          const cool = (cache.unavailableUntil ??= new Map());
          cool.set(service, Math.max(cool.get(service) ?? 0, Date.now() + seconds * 1000));
        }
      }
      if (!response.ok) void response.body?.cancel().catch(() => {});
      return response;
    } catch (error) {
      checkTimeout(error);
      throw new UserError("Garmin could not be reached. Try again later.", "unavailable");
    }
  }

  async function exchange() {
    const response = await request(tokenPath, "POST", "ApiKey " + apiKey);
    if (!response.ok) throw statusError(response);
    // The Personal API returns a plain text bearer token.
    const token = (
      await response.text().catch((error) => {
        checkTimeout(error);
        throw new UserError("Cannot read Garmin credentials. Try again later.");
      })
    ).trim();
    if (!/^[A-Za-z0-9._~+/-]+=*$/.test(token))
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
    let token = await bearer();
    let canRefresh = retry;
    let res: Response;
    for (;;) {
      try {
        res = await request(target, "GET", "Bearer " + token);
      } catch (error) {
        if (
          error instanceof UserError &&
          (error.code === "timeout" || error.code === "unavailable") &&
          error.retryAfter === undefined &&
          (await reserveRetry())
        )
          continue;
        throw error;
      }
      if (res.status === 401) {
        if (cache.value === token) delete cache.value;
        if (!canRefresh) break;
        canRefresh = false;
        refresh ??= bearer();
        const replacement = await refresh;
        if (replacement === token && cache.value !== replacement) break;
        token = replacement;
        continue;
      }
      // Share one transient retry across pages and parallel recovery reads.
      if (
        ![502, 503, 504].includes(res.status) ||
        res.headers.has("Retry-After") ||
        !(await reserveRetry())
      )
        break;
    }
    if (!res.ok) throw statusError(res);
    if (res.status === 206)
      throw new UserError("Garmin returned partial data. Narrow the date range.");
    if (res.status === 204) return null;
    if (path.startsWith(downloadPath)) return activityFile(res);
    try {
      const data: unknown = await res.json();
      if (data !== null) return data;
    } catch (error) {
      checkTimeout(error);
    }
    throw new UserError("Garmin returned an unreadable data response.");
  };
}
export type Get = ReturnType<typeof garmin>;
