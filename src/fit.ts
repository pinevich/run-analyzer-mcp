import { readFitMessages, readFitUnsignedField } from "fit-file-parser/raw";
import { UserError } from "./provider.ts";

export type Point = {
  t: number;
  distance: number | null;
  hr: number | null;
  cadence: number | null;
  altitude: number | null;
};
export type Run = { points: Point[]; timers: { t: number; running: boolean }[] };

function valid(ok: unknown): asserts ok {
  if (!ok) throw new UserError("Invalid or unsupported running FIT file.");
}
export function decodeRun(bytes: Uint8Array): Run {
  try {
    return parse(bytes);
  } catch (error) {
    if (error instanceof UserError) throw error;
    throw new UserError("Invalid or unsupported running FIT file.");
  }
}
function parse(bytes: Uint8Array): Run {
  const { messages, issues } = readFitMessages(bytes, {
    messageNumbers: [0, 18, 20, 21],
    maxInputBytes: 8 * 1024 * 1024,
  });
  valid(!issues.length && messages.length <= 60000);
  let start: number | undefined;
  let sessions = 0,
    files = 0;
  const points: Point[] = [],
    timers: Run["timers"] = [];
  for (const { globalMessageNumber: global, timestamp: t, fields, littleEndian } of messages) {
    function read(id: number, type: number) {
      const field = fields.find((f) => f.fieldNumber === id);
      if (!field) return null;
      valid(field.baseType === type);
      return (
        readFitUnsignedField(field, type, type === 134 ? 4 : type === 132 ? 2 : 1, littleEndian) ??
        null
      );
    }
    if (global === 0) valid(++files === 1 && read(0, 0) === 4);
    if (global === 18) {
      if (++sessions !== 1 || read(5, 0) !== 1)
        throw new UserError("Only a single running session is supported.");
      start = read(2, 134) ?? undefined;
    }
    if (global === 21 && read(0, 0) === 0) {
      const type = read(1, 0);
      valid(
        t !== undefined && type !== null && [0, 1, 4, 8, 9].includes(type) && timers.length < 4096,
      );
      timers.push({ t, running: type === 0 });
    }
    if (global !== 20) continue;
    valid(t !== undefined && points.length < 30000 && (!points.length || points.at(-1)!.t < t));
    const distance = read(5, 134),
      altitude = read(78, 134) ?? read(2, 132),
      cadence = read(4, 2);
    points.push({
      t,
      distance: distance === null ? null : distance / 100,
      hr: read(3, 2) || null,
      cadence: cadence === null ? null : 2 * (cadence + (read(53, 2) ?? 0) / 128),
      altitude: altitude === null ? null : altitude / 5 - 500,
    });
  }
  valid(files === 1 && sessions === 1 && points.length >= 2);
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
