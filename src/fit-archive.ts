import { checkTimeout, UserError } from "./provider.ts";

const downloadLimit = 4 * 1024 * 1024;
const expandedLimit = 8 * 1024 * 1024;
function check(ok: unknown): asserts ok {
  if (!ok) throw new UserError("Expected a valid ZIP containing one supported FIT activity.");
}

// Enforce the byte limit while reading, even when size headers are absent or wrong.
async function bounded(stream: ReadableStream<Uint8Array>, limit: number) {
  const reader = stream.getReader();
  const result = new Uint8Array(limit);
  let offset = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return result.subarray(0, offset);
      if (value.length > limit - offset)
        throw new UserError("Activity file exceeds the allowed size.");
      result.set(value, offset);
      offset += value.length;
    }
  } finally {
    void reader.cancel().catch(() => {});
  }
}

const table = Uint32Array.from({ length: 256 }, (_, i) => {
  for (let bit = 0; bit < 8; bit++) i = (i >>> 1) ^ (i & 1 ? 0xedb88320 : 0);
  return i;
});
function crc32(bytes: Uint8Array) {
  let crc = -1;
  for (const b of bytes) crc = (crc >>> 8) ^ table[(crc ^ b) & 255]!;
  return ~crc >>> 0;
}

// Accept only a single, unencrypted ZIP32 member. Never extract files to disk.
export async function activityFile(response: Response) {
  try {
    check(response.body);
    if (Number(response.headers.get("content-length")) > downloadLimit) {
      void response.body.cancel().catch(() => {});
      throw new UserError("Activity file exceeds the allowed size.");
    }
    const declared = Number(response.headers.get("content-length"));
    const zip = await bounded(
      response.body,
      Number.isInteger(declared) && declared > 0 ? declared : downloadLimit,
    );
    const view = new DataView(zip.buffer, zip.byteOffset, zip.length);
    const u16 = (i: number) => view.getUint16(i, true);
    const u32 = (i: number) => view.getUint32(i, true);
    const end = zip.length - 22;
    check(
      end >= 76 &&
        u32(end) === 0x06054b50 &&
        u16(end + 20) === 0 &&
        u32(end + 4) === 0 &&
        u32(end + 8) === 0x10001,
    );
    const dir = u32(end + 16);
    check(
      dir + u32(end + 12) === end &&
        u32(dir) === 0x02014b50 &&
        u32(dir + 42) === 0 &&
        u16(dir + 34) === 0,
    );
    const flags = u16(dir + 8),
      method = u16(dir + 10),
      crc = u32(dir + 16),
      size = u32(dir + 20),
      length = u32(dir + 24);
    check(
      !(flags & ~0x80e) && (method === 0 || method === 8) && length > 0 && length <= expandedLimit,
    );
    const nameLength = u16(dir + 28);
    check(dir + 46 + nameLength + u16(dir + 30) + u16(dir + 32) === end);
    check(u32(0) === 0x04034b50 && u16(6) === flags && u16(8) === method && u16(26) === nameLength);
    const name = zip.subarray(30, 30 + nameLength);
    check(
      nameLength <= 255 &&
        name.every((b, i) => b === zip[dir + 46 + i]) &&
        /^[^/\\\0]+\.fit$/i.test(new TextDecoder().decode(name)),
    );
    const start = 30 + nameLength + u16(28);
    const after = start + size;
    if (flags & 8) {
      const descriptor = after + (u32(after) === 0x08074b50 ? 4 : 0);
      check(
        descriptor + 12 === dir &&
          u32(descriptor) === crc &&
          u32(descriptor + 4) === size &&
          u32(descriptor + 8) === length,
      );
    } else check(after === dir && u32(14) === crc && u32(18) === size && u32(22) === length);
    const member = zip.subarray(start, after);
    // Limit each inflate write, too: a forged member can expand far beyond
    // its declared length before the output reader gets a chance to cancel.
    let offset = 0;
    const bytes =
      method === 0
        ? member
        : await bounded(
            new ReadableStream<Uint8Array<ArrayBuffer>>({
              pull(controller) {
                if (offset >= member.length) controller.close();
                else {
                  controller.enqueue(member.slice(offset, offset + 4096));
                  offset += 4096;
                }
              },
            }).pipeThrough(new DecompressionStream("deflate-raw")),
            length,
          );
    check(bytes.length === length && crc32(bytes) === crc);
    return bytes;
  } catch (error) {
    checkTimeout(error);
    if (error instanceof UserError) throw error;
    throw new UserError("Could not read the activity archive.");
  }
}
