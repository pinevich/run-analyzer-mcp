import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { localKey } from "./key.ts";
import { garmin } from "./garmin.ts";
import { demoFetch } from "./demo.ts";
import { makeServer } from "./server.ts";
import { GarminPersonalProvider } from "./garmin-provider.ts";

const season = process.argv.includes("--season");
const demo = season || process.argv.includes("--demo");
const get = demo
  ? garmin("synthetic", season ? (await import("./season.ts")).seasonFetch() : demoFetch)
  : garmin(localKey());
const provider = new GarminPersonalProvider(get, demo ? "synthetic demo" : "Garmin Connect");
serveStdio(() => makeServer(provider));
