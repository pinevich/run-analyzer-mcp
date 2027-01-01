import { homedir } from "node:os";
import { join } from "node:path";
import { readFileSync, statSync } from "node:fs";

export function localKey(): string {
  const env = process.env.GARMIN_PERSONAL_API_KEY?.trim();
  if (env) return env;
  const file = join(homedir(), ".config/garmin/connect-personal-api-key");
  try {
    if (process.platform !== "win32" && (statSync(file).mode & 0o077) !== 0) {
      console.error("The Garmin key file is accessible to others. Restrict it with chmod 600.");
      process.exit(1);
    }
    const key = readFileSync(file, "utf8").trim();
    if (key) return key;
  } catch {
    /* Never print credentials or filesystem errors. */
  }
  console.error("Missing Garmin key. See README.md for setup, or run npm run demo.");
  process.exit(1);
}
