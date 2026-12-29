// A PlotFlight customer's own photos and floor plan (29 Dec): private, so never under /files and never readable without
// the admin token. Encrypted on the volume like the Crash Explainer case files, with the same key (CRASH_FILES_KEY); no
// key = nothing is stored. Every picture is decoded and written again as a plain JPEG: what is on disk is only pixels,
// without the location or other data of the phone, and never the visitor's own file or file name.
import { mkdir, readFile, readdir, rename, rm, stat, statfs, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp, { type Metadata } from "sharp";
import { config } from "../config.js";
import { FILES_KEY_ENV, decryptBuffer, encryptBuffer, parseFilesKey } from "./crashFiles.js";
import { FILE_ID, LIMITS, ORDER_ID } from "./plotHouse.js";
import { KEEP_FREE_BYTES } from "./stock.js";

export const photosKey = () => parseFilesKey(process.env[FILES_KEY_ENV]);
export const photosRoot = () => path.resolve(config.storageDir, "plotflight", "orders");
export function orderDir(orderId: string): string {
  if (!ORDER_ID.test(orderId)) throw new Error("bad order id");
  return path.join(photosRoot(), orderId);
}
const fileOf = (orderId: string, fileId: string) => {
  if (!FILE_ID.test(fileId)) throw new Error("bad file id");
  return path.join(orderDir(orderId), `${fileId}.enc`);
};

export async function freeOnVolume(): Promise<number> {
  await mkdir(photosRoot(), { recursive: true, mode: 0o700 });
  const s = await statfs(photosRoot());
  return s.bavail * s.bsize;
}
export const roomLeft = (free: number, bytes: number) => free - bytes > KEEP_FREE_BYTES;

export type Refusal = "heic" | "type" | "small" | "huge" | "broken" | "pdf";
export type Checked = { ok: true; type: "jpg" | "pdf"; data: Buffer; w?: number; h?: number } | { ok: false; why: Refusal };

/** What the bytes themselves say, never the name or the header. */
export function sniff(b: Buffer): "jpg" | "png" | "webp" | "pdf" | "heic" | null {
  if (b.length < 12) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "webp";
  if (b.toString("latin1", 0, 5) === "%PDF-") return "pdf";
  if (b.toString("latin1", 4, 8) === "ftyp" && /^(hei|hev|mif1|msf1)/.test(b.toString("latin1", 8, 12))) return "heic";
  return null;
}

// One picture is decoded at a time: a 60 megapixel photo takes real memory.
let turn: Promise<unknown> = Promise.resolve();
export async function checkFile(b: Buffer, plan: boolean): Promise<Checked> {
  const kind = sniff(b);
  if (kind === "heic") return { ok: false, why: "heic" };
  if (kind === "pdf") return plan ? { ok: true, type: "pdf", data: b } : { ok: false, why: "pdf" };
  if (!kind) return { ok: false, why: "type" };
  const work = async (): Promise<Checked> => {
    const open = () => sharp(b, { limitInputPixels: LIMITS.pixels, sequentialRead: true, failOn: "error" });
    let meta: Metadata;
    // The header alone gives the size: a "picture bomb" stops here, before anything is decoded.
    try { meta = await open().metadata(); } catch (e) { return { ok: false, why: /pixel limit/i.test(String(e)) ? "huge" : "broken" }; }
    const w = meta.width ?? 0, h = meta.height ?? 0;
    if (w * h > LIMITS.pixels) return { ok: false, why: "huge" };
    if (Math.max(w, h) < LIMITS.minSide) return { ok: false, why: "small" };
    try {
      // rotate() applies the phone's orientation; sharp writes no metadata unless asked.
      const r = await open().rotate().resize({ width: LIMITS.maxSide, height: LIMITS.maxSide, fit: "inside", withoutEnlargement: true })
        .flatten({ background: "#fff" }).toColourspace("srgb").jpeg({ quality: 88 }).toBuffer({ resolveWithObject: true });
      return { ok: true, type: "jpg", data: r.data, w: r.info.width, h: r.info.height };
    } catch { return { ok: false, why: "broken" }; }
  };
  const mine = turn.then(work, work);
  turn = mine.catch(() => undefined);
  return mine;
}

export async function storePhoto(orderId: string, fileId: string, data: Buffer): Promise<void> {
  const key = photosKey();
  if (!key) throw new Error(`${FILES_KEY_ENV} ontbreekt`);
  const file = fileOf(orderId, fileId), part = `${file}.part`;
  await mkdir(orderDir(orderId), { recursive: true, mode: 0o700 });
  try { await writeFile(part, encryptBuffer(data, key, `plotflight/${orderId}/${fileId}`), { mode: 0o600 }); await rename(part, file); }
  catch (e) { await rm(part, { force: true }); throw e; }
}
export async function readPhoto(orderId: string, fileId: string): Promise<Buffer | null> {
  const key = photosKey();
  if (!key) return null;
  const blob = await readFile(fileOf(orderId, fileId)).catch(() => null);
  return blob && decryptBuffer(blob, key, `plotflight/${orderId}/${fileId}`);
}
export const removePhoto = (orderId: string, fileId: string) => rm(fileOf(orderId, fileId), { force: true });
export const removeOrderPhotos = (orderId: string) => rm(orderDir(orderId), { recursive: true, force: true });

/** Files on disk that no order knows (an upload cut off half-way, an order that fell off the list), older than an hour. */
export async function removeStrays(known: Map<string, Set<string>>, now = Date.now()): Promise<number> {
  let gone = 0;
  for (const id of await readdir(photosRoot()).catch(() => [] as string[])) {
    if (!ORDER_ID.test(id)) continue;
    const dir = orderDir(id), mine = known.get(id);
    for (const f of await readdir(dir).catch(() => [] as string[])) {
      if (mine?.has(f.replace(/\.enc$/, ""))) continue;
      const s = await stat(path.join(dir, f)).catch(() => null);
      if (s && now - s.mtimeMs > 3_600_000) { await rm(path.join(dir, f), { force: true }); gone++; }
    }
    if (!(await readdir(dir).catch(() => ["x"])).length) await rm(dir, { recursive: true, force: true });
  }
  return gone;
}
