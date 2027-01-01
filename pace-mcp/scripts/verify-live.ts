import { localKey } from "../src/key.ts";
import { garmin } from "../src/garmin.ts";
import { UserError } from "../src/provider.ts";
import { GarminPersonalProvider } from "../src/garmin-provider.ts";

try {
  const provider = new GarminPersonalProvider(garmin(localKey()));
  const { items: rows } = await provider.listActivities({ offset: 0, limit: 1 });
  console.log(
    rows.length
      ? "Garmin connected. Latest activity parsed."
      : "Garmin connected. No recent activities found.",
  );
} catch (error) {
  console.error(error instanceof UserError ? error.message : "Failed to parse Garmin response.");
  process.exitCode = 1;
}
