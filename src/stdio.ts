import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { localKey } from "./key.ts";
import { garmin } from "./garmin.ts";
import { makeServer } from "./server.ts";
import { GarminPersonalProvider } from "./garmin-provider.ts";

if (process.argv.slice(2).some((flag) => flag !== "--fit")) {
  console.error("Usage: node src/stdio.ts [--fit]. For synthetic data use npm run demo.");
  process.exit(1);
}
const key = localKey();
const cache = {};
serveStdio(() =>
  makeServer(
    () => new GarminPersonalProvider(garmin(key, fetch, cache)),
    process.argv.includes("--fit"),
  ),
);
