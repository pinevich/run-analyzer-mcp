import { Decoder, Stream } from "@garmin/fitsdk";
import { UserError } from "./provider.ts";

export type Point = {
  t: number;
  distance: number | null;
  hr: number | null;
  cadence: number | null;
  altitude: number | null;
};
export type Run = { points: Point[]; timers: { t: number; running: boolean }[] };

// Independent CRC for the unchanged synthetic fixture encoder only.
const crcTable = Uint16Array.from({ length: 256 }, (_, i) => {
  for (let bit = 0; bit < 8; bit++) i = (i >>> 1) ^ (i & 1 ? 0xa001 : 0);
  return i;
});
export function fitCrc(bytes: Uint8Array) {
  let crc = 0;
  for (const b of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ b) & 255]!;
  return crc;
}
function valid(ok: unknown): asserts ok {
  if (!ok) throw new UserError("Invalid or unsupported running FIT file.");
}

// Functional experiment only. The SDK decodes private fields before calling us.
export function decodeRun(bytes: Uint8Array): Run {
  try {
    return readRun(bytes);
  } catch (error) {
    if (error instanceof UserError) throw error;
    throw new UserError("Invalid or unsupported running FIT file.");
  }
}

function readRun(bytes: Uint8Array): Run {
  valid(bytes.length <= 8 * 1024 * 1024);
  const decoder = new Decoder(Stream.fromByteArray(bytes));
  valid(decoder.checkIntegrity());
  const points: Point[] = [],
    timers: Run["timers"] = [];
  let start: number | undefined;
  let sessions = 0,
    files = 0,
    messages = 0;
  const { errors } = decoder.read({
    expandSubFields: false,
    expandComponents: false,
    applyScaleAndOffset: false,
    convertTypesToStrings: false,
    convertDateTimesToDates: false,
    mergeHeartRates: false,
    mesgDefinitionListener(def) {
      valid(++messages <= 60000 && def.messageSize + def.developerDataSize > 0);
    },
    mesgListener(global, message) {
      valid(++messages <= 60000);
      const fields = message as Record<string, unknown>;
      function read(key: string) {
        const value = fields[key];
        if (value == null) return null;
        valid(typeof value === "number" && Number.isSafeInteger(value) && value >= 0);
        return value;
      }
      if (global === 0) valid(++files === 1 && read("type") === 4);
      if (global === 18) {
        if (++sessions !== 1 || read("sport") !== 1)
          throw new UserError("Only a single running session is supported.");
        start = read("startTime") ?? undefined;
      }
      if (global === 21 && read("event") === 0) {
        const t = read("timestamp"),
          type = read("eventType");
        valid(
          t !== null && type !== null && [0, 1, 4, 8, 9].includes(type) && timers.length < 4096,
        );
        timers.push({ t, running: type === 0 });
      }
      if (global === 20) {
        const t = read("timestamp");
        valid(t !== null && points.length < 30000 && (!points.length || points.at(-1)!.t < t));
        const distance = read("distance"),
          altitude = read("enhancedAltitude") ?? read("altitude"),
          cadence = read("cadence");
        points.push({
          t,
          distance: distance === null ? null : distance / 100,
          hr: read("heartRate") || null,
          cadence: cadence === null ? null : 2 * (cadence + (read("fractionalCadence") ?? 0) / 128),
          altitude: altitude === null ? null : altitude / 5 - 500,
        });
      }
      // The SDK stores the same mutable object in its message list.
      for (const key of Object.keys(fields)) delete fields[key];
    },
  });
  if (errors[0] instanceof UserError) throw errors[0];
  valid(!errors.length && files === 1 && sessions === 1 && points.length >= 2);
  const first = points[0]!;
  timers.sort((a, b) => a.t - b.t);
  const firstStart = timers.find((timer) => timer.running && timer.t <= first.t);
  const origin = start ?? firstStart?.t ?? first.t;
  valid(origin <= first.t && points.at(-1)!.t - origin <= 86400);
  for (const point of points) point.t -= origin;
  for (const timer of timers) timer.t -= origin;
  if (first.t > 0) points.unshift({ t: 0, distance: 0, hr: null, cadence: null, altitude: null });
  return { points, timers };
}
