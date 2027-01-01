import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { garmin } from "../src/garmin.ts";
import { GarminPersonalProvider } from "../src/garmin-provider.ts";
import { makeServer } from "../src/server.ts";
import { demoFetch } from "./fixtures/demo.ts";
import { seasonFetch } from "./fixtures/season.ts";

const send = process.argv.includes("--season") ? seasonFetch() : demoFetch;
const cache = {};
serveStdio(() =>
  makeServer(
    () => new GarminPersonalProvider(garmin("synthetic", send, cache), "synthetic demo"),
    true,
  ),
);
