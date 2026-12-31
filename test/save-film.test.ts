// 31 Dec: a long film streams to disk; nothing half stays behind.
import { mkdtemp, readdir, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { expect, it } from "vitest";
import { videoFile } from "../src/agents/youtubeUpload.js";
import { saveFilm } from "../src/lib/videoPosts.js";

const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 24]), Buffer.from("ftypisom"), Buffer.alloc(100, 7)]);
const pieces = (b: Buffer) => Readable.from([b.subarray(0, 5), b.subarray(5)]);
it("stores a film and reads any piece of it back", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "film-"));
  const r = await saveFilm(pieces(mp4), { dir, publicUrl: "https://x.nl/", max: 1000 });
  expect(r.url).toBe(`https://x.nl/files/videos/${r.name}`);
  expect(r.bytes).toBe(mp4.length);
  expect(await readFile(path.join(dir, r.name))).toEqual(mp4);
  const f = await videoFile(path.join(dir, r.name));
  expect(f.length).toBe(mp4.length);
  expect(await f.read(4, 12)).toEqual(Buffer.from("ftypisom"));
});
it("refuses what is no mp4, too big or does not fit, and leaves nothing behind", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "film-"));
  await expect(saveFilm(pieces(Buffer.alloc(50)), { dir, max: 1000 })).rejects.toThrow(/geen mp4/);
  await expect(saveFilm(pieces(mp4), { dir, max: 50 })).rejects.toThrow(/groter/);
  await expect(saveFilm(pieces(mp4), { dir, max: 1000, free: async () => 1500 })).rejects.toThrow(/ruimte/);
  expect(await readdir(dir)).toEqual([]);
});
