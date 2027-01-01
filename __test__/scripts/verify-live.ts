import { localKey, CliError } from "../../src/key.ts";
import { garmin } from "../../src/garmin.ts";
import { UserError } from "../../src/provider.ts";
import { GarminPersonalProvider } from "../../src/garmin-provider.ts";

try {
  // Limit the manual smoke check to one exchange and one read, even on 401.
  let exchange = false;
  let read = false;
  const get = garmin(
    await localKey(),
    async (url, init) => {
      if (init.method === "POST" && !exchange) exchange = true;
      else if (
        init.method === "GET" &&
        exchange &&
        !read &&
        new URL(url).searchParams.get("limit") === "1"
      )
        read = true;
      else throw new Error("Live check request budget exhausted.");
      return fetch(url, init);
    },
    {},
    false,
  );
  const provider = new GarminPersonalProvider(get);
  const { items: rows } = await provider.listActivities({ offset: 0, limit: 1 });
  console.log(
    rows.length
      ? "Garmin connected. Latest activity parsed."
      : "Garmin connected. No recent activities found.",
  );
} catch (error) {
  console.error(
    error instanceof UserError || error instanceof CliError
      ? error.message
      : "Failed to parse Garmin response.",
  );
  process.exitCode = 1;
}
