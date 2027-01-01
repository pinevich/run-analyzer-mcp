import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { localKey } from "./key.ts";
import { garmin } from "./garmin.ts";
import { demoFetch } from "./demo.ts";
import { makeServer } from "./server.ts";
import { GarminPersonalProvider } from "./garmin-provider.ts";

const season = process.argv.includes("--season");
const demo = season || process.argv.includes("--demo");
const send = season ? (await import("./season.ts")).seasonFetch() : demo ? demoFetch : fetch;
const key = demo ? "synthetic" : localKey();
const cache = {};
serveStdio(() =>
  makeServer(
    () =>
      new GarminPersonalProvider(
        garmin(key, send, cache),
        demo ? "synthetic demo" : "Garmin Connect",
      ),
    demo || process.argv.includes("--fit"),
  ),
);
