import { zipSync } from "fflate";
import type { Run } from "../../src/fit.ts";

const crcTable = Uint16Array.from({ length: 256 }, (_, i) => {
  for (let bit = 0; bit < 8; bit++) i = (i >>> 1) ^ (i & 1 ? 0xa001 : 0);
  return i;
});
export function fitCrc(bytes: Uint8Array) {
  let crc = 0;
  for (const b of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ b) & 255]!;
  return crc;
}

// Synthetic wire fixture. Keep coordinates and serial sentinels in the input only.
export function encodeRun(run: Run, sport = 1) {
  const bytes: number[] = [];
  const u16 = (v: number) => bytes.push(v & 255, (v >>> 8) & 255);
  const u32 = (v: number) => {
    u16(v);
    u16(v >>> 16);
  };
  const epoch = 1100000000;
  function define(local: number, global: number, fields: number[]) {
    bytes.push(64 + local, 0, 0, global, 0, fields.length / 3, ...fields);
  }
  define(0, 0, [0, 1, 0, 3, 4, 140]);
  bytes.push(0, 4);
  u32(987654321);
  define(1, 20, [253, 4, 134, 5, 4, 134, 3, 1, 2, 4, 1, 2, 2, 2, 132, 0, 4, 133, 53, 1, 2]);
  define(2, 21, [253, 4, 134, 0, 1, 0, 1, 1, 0]);
  define(3, 19, [9, 4, 134]);
  let lap = 0;
  for (const p of run.points) {
    bytes.push(1);
    u32(epoch + p.t);
    u32(p.distance === null ? 0xffffffff : Math.round(p.distance * 100));
    bytes.push(p.hr ?? 255, p.cadence === null ? 255 : Math.floor(p.cadence / 2));
    u16(p.altitude === null ? 65535 : Math.round((p.altitude + 500) * 5));
    u32(123456789);
    bytes.push(p.cadence === null ? 255 : Math.round((p.cadence % 2) * 64));
    if (p.distance !== null && p.distance >= (lap === 0 ? 500 : 2109.34) && lap < 2) {
      bytes.push(3);
      u32(lap++ === 0 ? 50000 : 160934);
    }
  }
  for (const e of run.timers) {
    bytes.push(2);
    u32(epoch + e.t);
    bytes.push(0, e.running ? 0 : 4);
  }
  define(4, 18, [2, 4, 134, 5, 1, 0]);
  bytes.push(4);
  u32(epoch);
  bytes.push(sport);
  const file = new Uint8Array(bytes.length + 16);
  file.set([14, 32, 0, 0, 0, 0, 0, 0, 46, 70, 73, 84]);
  const view = new DataView(file.buffer);
  view.setUint32(4, bytes.length, true);
  view.setUint16(12, fitCrc(file.subarray(0, 12)), true);
  file.set(bytes, 14);
  view.setUint16(file.length - 2, fitCrc(file.subarray(14, -2)), true);
  return file;
}

export function demoArchive(duration: number, distance: number, hr: number, gain: number) {
  const points = Array.from({ length: duration + 1 }, (_, t) => ({
    t,
    distance: (distance * t) / duration,
    hr,
    cadence: 170,
    altitude: 30 + (gain * t) / duration,
  }));
  const file = encodeRun({
    points,
    timers: [
      { t: 0, running: true },
      { t: duration, running: false },
    ],
  });
  return zipSync({ "fictional.fit": file }).slice();
}
