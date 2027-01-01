#!/usr/bin/env node
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { CliError, keyring, localKey, saveKey } from "./key.ts";
import { garmin } from "./garmin.ts";
import { makeServer } from "./server.ts";
import { GarminPersonalProvider } from "./garmin-provider.ts";
import { UserError } from "./provider.ts";
import { connect } from "./cli/connect.ts";
import { deploy } from "./cli/deploy.ts";

const usage = `pace-garmin-mcp [--fit]   Start the stdio server
pace-garmin-mcp setup [--replace]   Store a key in your OS credential manager
pace-garmin-mcp verify   With confirmation, read one activity
pace-garmin-mcp logout   Remove the stored key
pace-garmin-mcp connect codex|opencode [--fit] [--dry-run]   Register Pace for your user
pace-garmin-mcp deploy --name NAME --namespace NUMBER [--dry-run]   Guided personal Worker
Offline demo from a source checkout: npm run demo`;

function terminal() {
  if (!process.stdin.isTTY || !process.stdout.isTTY)
    throw new CliError("Run this command in an interactive terminal.");
}

async function approve(message: string) {
  terminal();
  const { default: confirm } = await import("@inquirer/confirm");
  return confirm({ message, default: false });
}

async function main(args: string[]) {
  if (args[0] === "deploy") return deploy(args.slice(1), approve);
  if (args[0] === "connect") return connect(args.slice(1), import.meta.filename, approve);
  const command = args.join(" ");
  if (!args.length || command === "--fit") {
    const key = await localKey();
    const cache = {};
    return serveStdio(() =>
      makeServer(() => new GarminPersonalProvider(garmin(key, fetch, cache)), command === "--fit"),
    );
  }
  if (command === "--help" || command === "-h") return console.log(usage);
  if (command === "setup" || command === "setup --replace") {
    terminal();
    if (process.env.GARMIN_PERSONAL_API_KEY?.trim())
      throw new CliError(
        "Unset GARMIN_PERSONAL_API_KEY before setup. It overrides stored credentials.",
      );
    const store = await keyring();
    const { default: password } = await import("@inquirer/password");
    console.log("Create a key: https://connect.garmin.com/app/settings/personalApiToken");
    const key = await password({ message: "Garmin Personal API key:" });
    saveKey(store, key, command === "setup --replace");
    return console.log(
      "Key saved to your OS credential store. Run pace-garmin-mcp verify to check access.",
    );
  }
  if (command === "logout" || command === "verify") {
    if (command === "logout") {
      if (await approve("Remove Pace's key from the OS credential store?")) {
        (await keyring()).deletePassword();
        console.log("Environment variables and legacy key files are unchanged.");
      }
      return;
    }
    if (!(await approve("Contact Garmin and request your latest activity?"))) return;
    const provider = new GarminPersonalProvider(garmin(await localKey(), fetch, {}, false));
    const page = await provider.listActivities({ limit: 1, offset: 0 });
    return console.log(
      page.items.length ? "Garmin connected." : "Garmin connected. No recent activities.",
    );
  }
  throw new CliError(usage);
}
try {
  await main(process.argv.slice(2));
} catch (error) {
  console.error(
    error instanceof CliError || error instanceof UserError
      ? error.message
      : error instanceof TypeError &&
          "code" in error &&
          String(error.code).startsWith("ERR_PARSE_ARGS")
        ? usage
        : "Command cancelled or failed. Check your terminal and OS credential store.",
  );
  process.exitCode = 1;
}
