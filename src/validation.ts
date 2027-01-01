import type { z } from "zod";
import { UserError } from "./provider.ts";

// Only describe known fields. Unknown keys and supplied values can contain
// arbitrary private text, including when rejected before the tool runs.
const guidance = {
  start: "Use a valid local calendar date in YYYY-MM-DD format.",
  end: "Use a valid local calendar date in YYYY-MM-DD format.",
  today_local: "Use the runner's current local date in YYYY-MM-DD format.",
  limit: "Use an integer from 1 to 40 per page. For more, set limit=40 and follow next_offset.",
  offset: "Use an integer from 0 to 100000. Reuse next_offset with identical filters.",
  id: "Use the exact positive decimal string ID (1–19 digits) from get_activities.",
  sport: "Use a lowercase Garmin parent type such as running or cycling, or strength_training.",
  alignment: "Use start or monday.",
  include_recovery: "Use true or false.",
  include_hr_zones: "Use true or false.",
  interval_seconds: "Use an integer from 10 to 60 seconds.",
  start_s: "Use an integer from 0 to 86399 elapsed seconds.",
  end_s: "Use an integer from 1 to 86400 elapsed seconds.",
};

export function inputError(error: z.ZodError) {
  const messages = error.issues.map(({ path }) => {
    const key = path[0];
    if (typeof key === "string" && Object.hasOwn(guidance, key))
      return `${key}: ${guidance[key as keyof typeof guidance]}`;
    return "arguments: Supply only the fields listed in this tool's input schema.";
  });
  return new UserError([...new Set(messages)].join(" "), "invalid_argument");
}

// The MCP SDK validates before calling our handler. Preserve Zod's discovery
// schema and use the same sanitized field guidance here and in the direct SDK.
export function toolInput<I extends z.ZodType>(
  schema: I,
): Pick<z.ZodType<z.output<I>, z.input<I>>, "~standard"> {
  return {
    "~standard": {
      ...schema["~standard"],
      validate(input: unknown) {
        const parsed = schema.safeParse(input);
        if (parsed.success) return { value: parsed.data as z.output<I> };
        return { issues: [{ message: inputError(parsed.error).message }] };
      },
    },
  };
}
