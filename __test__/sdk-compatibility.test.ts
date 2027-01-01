import assert from "node:assert/strict";
import { test } from "node:test";
import { Decoder, Stream } from "@garmin/fitsdk";
import { decodeRun, fitCrc } from "../src/fit.ts";

// Two big-endian records at FIT seconds 31 and 34. Only the second timestamp
// representation differs. The compressed header uses local definition 1.
function activity(compressed: boolean) {
  const body = [
    64,
    0,
    0,
    0,
    0,
    1,
    0,
    1,
    0,
    0,
    4,
    65,
    0,
    1,
    0,
    20,
    2,
    253,
    4,
    134,
    5,
    4,
    134,
    1,
    0,
    0,
    0,
    31,
    0,
    0,
    0,
    0,
    ...(compressed ? [0xa2] : [1, 0, 0, 0, 34]),
    0,
    0,
    3,
    232,
    66,
    0,
    0,
    18,
    0,
    1,
    5,
    1,
    0,
    2,
    1,
  ];
  const bytes = Uint8Array.from([
    12,
    32,
    0,
    0,
    body.length,
    0,
    0,
    0,
    46,
    70,
    73,
    84,
    ...body,
    0,
    0,
  ]);
  new DataView(bytes.buffer).setUint16(bytes.length - 2, fitCrc(bytes.subarray(0, -2)), true);
  return bytes;
}

test("isolate the SDK compressed timestamp error from endianness and developer fields", () => {
  for (const compressed of [false, true]) {
    const bytes = activity(compressed);
    const decoder = new Decoder(Stream.fromByteArray(bytes));
    assert.ok(decoder.checkIntegrity());
    const { errors } = decoder.read();
    if (compressed) {
      assert.match(errors[0]!.message, /unexpected compressed timestamp header/i);
      assert.throws(() => decodeRun(bytes), /Invalid or unsupported/);
    } else {
      assert.deepEqual(errors, []);
      assert.deepEqual(
        decodeRun(bytes).points.map((p) => [p.t, p.distance]),
        [
          [0, 0],
          [3, 10],
        ],
      );
    }
  }
});
