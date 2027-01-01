import {
  configure,
  ZipReader,
  Uint8ArrayReader,
  ERR_INVALID_UNCOMPRESSED_SIZE,
} from "@zip.js/zip.js/lib/zip-core-native.js";
import { checkTimeout, UserError } from "./provider.ts";

// Limit compressed input per inflate write before the output cap is checked.
configure({ chunkSize: 4096 });

const downloadLimit = 4 * 1024 * 1024;
const expandedLimit = 8 * 1024 * 1024;
function check(ok: unknown): asserts ok {
  if (!ok) throw new UserError("Expected a valid ZIP containing one supported FIT activity.");
}
function tooLarge(): never {
  throw new UserError("Activity file exceeds the allowed size.");
}

async function download(response: Response) {
  check(response.body);
  const declared = Number(response.headers.get("content-length"));
  const reader = response.body.getReader();
  try {
    if (declared > downloadLimit) tooLarge();
    const zip = new Uint8Array(
      Number.isInteger(declared) && declared > 0 ? declared : downloadLimit,
    );
    let offset = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return zip.subarray(0, offset);
      if (value.length > zip.length - offset) tooLarge();
      zip.set(value, offset);
      offset += value.length;
    }
  } finally {
    void reader.cancel().catch(() => {});
  }
}

export async function activityFile(response: Response) {
  try {
    const zip = await download(response);
    const reader = new ZipReader(new Uint8ArrayReader(zip), {
      strictness: "strict",
      maxAppendedDataSize: 0,
      useWebWorkers: false,
      checkSignature: true,
      checkOverlappingEntry: true,
    });
    try {
      const entries = reader.getEntriesGenerator();
      const first = await entries.next();
      check(!first.done && (await entries.next()).done);
      const entry = first.value;
      check(
        !entry.directory &&
          !entry.symlink &&
          !entry.encrypted &&
          !entry.zip64 &&
          entry.offset === 0 &&
          entry.rawFilename.length <= 255 &&
          /^[^/\\\0]+\.fit$/i.test(entry.filename) &&
          (entry.compressionMethod === 0 || entry.compressionMethod === 8) &&
          entry.uncompressedSize > 0 &&
          entry.uncompressedSize <= expandedLimit,
      );
      const bytes = new Uint8Array(entry.uncompressedSize);
      let offset = 0;
      await entry.getData(
        new WritableStream<Uint8Array>({
          write(chunk) {
            if (chunk.length > bytes.length - offset) tooLarge();
            bytes.set(chunk, offset);
            offset += chunk.length;
          },
        }),
      );
      check(offset === bytes.length);
      return bytes;
    } finally {
      await reader.close();
    }
  } catch (error) {
    checkTimeout(error);
    if (error instanceof UserError) throw error;
    if (error instanceof Error && error.message === ERR_INVALID_UNCOMPRESSED_SIZE) tooLarge();
    throw new UserError("Expected a valid ZIP containing one supported FIT activity.");
  }
}
