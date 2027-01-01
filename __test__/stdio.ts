import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { garmin } from "../src/garmin.ts";
import { GarminPersonalProvider } from "../src/garmin-provider.ts";
import { makeServer } from "../src/server.ts";
import { demoFetch } from "./fixtures/demo.ts";
import { seasonFetch } from "./fixtures/season.ts";
import { planningFetch } from "./fixtures/planning.ts";

const send = process.argv.includes("--planning")
  ? planningFetch()
  : process.argv.includes("--season")
    ? seasonFetch(process.argv.includes("--feedback"))
    : demoFetch;
const cache = {};
serveStdio(() =>
  makeServer(
    () => new GarminPersonalProvider(garmin("synthetic", send, cache), "synthetic demo"),
    !process.argv.includes("--summary-only"),
  ),
);
