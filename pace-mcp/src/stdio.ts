import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { localKey } from "./key.ts";
import { garmin } from "./garmin.ts";
import { demoFetch } from "./demo.ts";
import { makeServer } from "./server.ts";
import { GarminPersonalProvider } from "./garmin-provider.ts";

const demo = process.argv.includes("--demo");
const get = demo ? garmin("synthetic", demoFetch) : garmin(localKey());
const provider = new GarminPersonalProvider(get, demo ? "synthetic demo" : "Garmin Connect");
serveStdio(() => makeServer(provider));
