import { homedir } from "node:os";
import { join } from "node:path";
import { lstatSync, readFileSync } from "node:fs";
import type { Entry } from "@napi-rs/keyring";

export class CliError extends Error {}
type Store = Pick<Entry, "getPassword" | "setPassword" | "deletePassword">;
export async function keyring(service = "pace-garmin-mcp"): Promise<Store> {
  const { Entry } = await import("@napi-rs/keyring");
  // Preserve access to keys saved by the original local builds.
  return new Entry(service, "personal-api", { linux: { store: "secret-service" } });
}

export function saveKey(store: Store, key: string, replace: boolean) {
  if (!key || /\s/.test(key)) throw new CliError("Expected one non-empty key without whitespace.");
  if (!replace && store.getPassword())
    throw new CliError("A key exists. Use setup --replace to rotate it.");
  store.setPassword(key);
  if (store.getPassword() !== key) throw new CliError("Could not verify the stored key.");
}

export function removeKey(store: Store) {
  store.deletePassword();
  if (store.getPassword() !== null) throw new CliError("Could not remove the stored key.");
}

export function legacyKey(home: string) {
  const file = join(home, ".config/garmin/connect-personal-api-key");
  try {
    const stat = lstatSync(file);
    if (!stat.isFile() || (process.platform !== "win32" && (stat.mode & 0o077) !== 0))
      throw new CliError("Restrict the Garmin key file with chmod 600.");
    return readFileSync(file, "utf8").trim();
  } catch (error) {
    if (error instanceof CliError) throw error;
    if ((error as NodeJS.ErrnoException).code !== "ENOENT")
      throw new CliError("Cannot read Garmin key file.");
  }
}

export async function localKey() {
  const env = process.env.GARMIN_PERSONAL_API_KEY?.trim();
  if (env) return env;
  let stored;
  try {
    stored = (await keyring()).getPassword();
  } catch {
    // Older installations may run on systems without a credential service.
    const file = legacyKey(homedir());
    if (file) return file;
    throw new CliError("Unlock the OS credential store or set GARMIN_PERSONAL_API_KEY.");
  }
  const key = stored || legacyKey(homedir());
  if (!key) throw new CliError("Missing Garmin key. Run run-analyzer-mcp setup.");
  return key;
}
