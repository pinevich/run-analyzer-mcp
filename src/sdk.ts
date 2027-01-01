import { garmin, type FetchFn } from "./garmin.ts";
import { GarminPersonalProvider } from "./garmin-provider.ts";
import { operations } from "./operations.ts";
import { UserError } from "./provider.ts";

export { UserError as RunAnalyzerError, UserError as PaceError, RunAnalyzer as Pace };
export type PaceOptions = RunAnalyzerOptions;

export interface RunAnalyzerOptions {
  apiKey: string;
  enableFit?: boolean;
  /** Trusted transport only: receives the key during token exchange. */
  fetch?: FetchFn;
}

/** One account per instance. Credentials and token cache stay in memory. */
export class RunAnalyzer {
  readonly activities;
  readonly training;
  readonly recovery;

  constructor({ apiKey, enableFit = false, fetch: request = fetch }: RunAnalyzerOptions) {
    if (typeof apiKey !== "string" || !apiKey || /\s/.test(apiKey))
      throw new UserError("Expected a Garmin Personal API key.");
    const cache = {};
    const api = operations(
      () => new GarminPersonalProvider(garmin(apiKey, request, cache)),
      enableFit === true,
    );
    this.activities = {
      list: (query: Parameters<typeof api.list.execute>[0] = {}) => api.list.execute(query),
      details: api.details.execute,
      workout: api.workout.execute,
      splits: api.splits.execute,
      timeline: api.timeline.execute,
      dynamics: api.dynamics.execute,
      pauses: api.pauses.execute,
    };
    this.training = {
      summary: api.training.execute,
      profile: api.profile.execute,
      performance: api.performance.execute,
      load: api.load.execute,
      zones: () => api.zones.execute({}),
      threshold: api.threshold.execute,
      vo2Max: api.vo2Max.execute,
    };
    this.recovery = { daily: api.recovery.execute, trends: api.trends.execute };
  }
}
