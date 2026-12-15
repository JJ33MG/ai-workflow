// Crash Explainer case files (Jarne, 15 Dec: "dat dat beschermd is en dat we dat mogen krijgen").
// Files stay in the firm's own share link. Only when we must work on them does the Brain copy them into a per-order
// folder under storage/crash-explainer/orders/<id>/, encrypted at rest with AES-256-GCM and a key from CRASH_FILES_KEY
// (without that key nothing is fetched or written, and the dashboard says why). The folder is never served publicly,
// never in git (storage/ is ignored), and nothing here sends file contents to any model or outside service: only the
// facts Jarne types into the job leave this module. Every access is logged (CrashFileAccess: who, when, what), and the
// purge job deletes an order's files and work folder 30 days after delivery or cancellation, or at once on "delete now".
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";
import { db } from "../db.js";

export const FILES_KEY_ENV = "CRASH_FILES_KEY";
export const PURGE_AFTER_DAYS = 30;
export const PURGED_SUMMARY = "[deleted after delivery]";
const MAGIC = Buffer.from("CEF1");
const IV_LEN = 12, TAG_LEN = 16;
const MAX_BYTES = 250 * 1024 * 1024;

// ------------------------------------------------------------------ the key
/** 32 bytes as base64 (44 characters) or hex (64 characters); anything else is no key. */
export function parseFilesKey(raw: string | undefined | null): Buffer | null {
  const v = (raw ?? "").trim();
  if (!v) return null;
  const buf = /^[0-9a-f]{64}$/i.test(v) ? Buffer.from(v, "hex") : /^[A-Za-z0-9+/]{43}=$/.test(v) ? Buffer.from(v, "base64") : null;
  return buf && buf.length === 32 ? buf : null;
}

/** Why the key cannot be used, for the dashboard (Dutch); never repeats the value. null = fine. */
export function keyProblem(raw: string | undefined | null): string | null {
  if (!(raw ?? "").trim()) return `${FILES_KEY_ENV} ontbreekt op de server: zonder die sleutel downloadt of bewaart de Brain geen dossierbestanden (zie STEPS-JARNE.md).`;
  if (!parseFilesKey(raw)) return `${FILES_KEY_ENV} is geen geldige sleutel: het moeten 32 bytes zijn (base64 van 44 tekens of hex van 64 tekens).`;
  return null;
}

const currentKey = () => parseFilesKey(process.env[FILES_KEY_ENV]);
export const filesKeyStatus = () => { const p = keyProblem(process.env[FILES_KEY_ENV]); return p ? { ok: false as const, reason: p } : { ok: true as const }; };

// ------------------------------------------------------------------ encryption
/** "CEF1" | 12-byte IV | ciphertext | 16-byte tag. The AAD binds the blob to its order and file name. */
export function encryptBuffer(plain: Buffer, key: Buffer, aad: string): Buffer {
  if (key.length !== 32) throw new Error("key must be 32 bytes");
  const iv = randomBytes(IV_LEN);
  const c = createCipheriv("aes-256-gcm", key, iv);
  c.setAAD(Buffer.from(aad));
  const body = Buffer.concat([c.update(plain), c.final()]);
  return Buffer.concat([MAGIC, iv, body, c.getAuthTag()]);
}

export function decryptBuffer(blob: Buffer, key: Buffer, aad: string): Buffer {
  if (key.length !== 32) throw new Error("key must be 32 bytes");
  if (blob.length < MAGIC.length + IV_LEN + TAG_LEN || !blob.subarray(0, 4).equals(MAGIC)) throw new Error("not an encrypted case file");
  const iv = blob.subarray(4, 4 + IV_LEN);
  const tag = blob.subarray(blob.length - TAG_LEN);
  const d = createDecipheriv("aes-256-gcm", key, iv);
  d.setAAD(Buffer.from(aad));
  d.setAuthTag(tag);
  return Buffer.concat([d.update(blob.subarray(4 + IV_LEN, blob.length - TAG_LEN)), d.final()]);
}

// ------------------------------------------------------------------ rules
export function purgeDueAt(closedAt: Date | null | undefined): Date | null {
  return closedAt ? new Date(closedAt.getTime() + PURGE_AFTER_DAYS * 24 * 3600_000) : null;
}

export function safeName(name: string): string {
  const base = path.basename(String(name ?? "").replace(/\\/g, "/"));
  const clean = base.replace(/[^A-Za-z0-9._-]+/g, "_").replace(/_+/g, "_").replace(/^[._]+/, "").slice(0, 120);
  return clean && !/^\.+$/.test(clean) ? clean : "file";
}

/** A direct download for a Dropbox or Google Drive file link; null for folders and other hosts (upload by hand). */
export function downloadUrl(link: string): string | null {
  let u: URL;
  try { u = new URL(link); } catch { return null; }
  if (u.protocol !== "https:") return null;
  const host = u.hostname.toLowerCase();
  if (host === "www.dropbox.com" || host === "dropbox.com") {
    u.searchParams.set("dl", "1");
    return u.toString();
  }
  if (host === "drive.google.com") {
    const m = u.pathname.match(/^\/file\/d\/([A-Za-z0-9_-]+)/);
    return m ? `https://drive.google.com/uc?export=download&id=${m[1]}` : null;
  }
  return null;
}

/** The order's own folder; refuses anything that is not a plain id. */
export function orderDir(orderId: string): string {
  if (!/^[A-Za-z0-9_-]{8,64}$/.test(orderId)) throw new Error("bad order id");
  return path.resolve(config.storageDir, "crash-explainer", "orders", orderId);
}
const filesDir = (orderId: string) => path.join(orderDir(orderId), "files");

// ------------------------------------------------------------------ access log
export async function logAccess(orderId: string, who: string, action: string, detail = ""): Promise<void> {
  await db.crashFileAccess.create({ data: { orderId, who: who.slice(0, 100), action, detail: detail.slice(0, 300) } });
}

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

// ------------------------------------------------------------------ store / read / list
export async function storeOrderFile(o: { orderId: string; name: string; data: Buffer; who: string }): Promise<Result<{ name: string }>> {
  const order = await db.crashOrder.findUnique({ where: { id: o.orderId } }).catch(() => null);
  if (!order) return { ok: false, error: "Order not found." };
  const key = currentKey();
  if (!key) {
    await logAccess(o.orderId, o.who, "refused", "no valid CRASH_FILES_KEY");
    return { ok: false, error: keyProblem(process.env[FILES_KEY_ENV]) ?? "CRASH_FILES_KEY missing" };
  }
  if (order.filesStatus === "purged") return { ok: false, error: "The files of this order were already purged." };
  if (o.data.length > MAX_BYTES) return { ok: false, error: "File too large (max 250 MB)." };
  const name = safeName(o.name);
  await mkdir(filesDir(o.orderId), { recursive: true, mode: 0o700 });
  await mkdir(path.join(orderDir(o.orderId), "work"), { recursive: true, mode: 0o700 });
  await writeFile(path.join(filesDir(o.orderId), `${name}.enc`), encryptBuffer(o.data, key, `${o.orderId}/${name}`), { mode: 0o600 });
  await db.crashOrder.update({ where: { id: o.orderId }, data: { filesStatus: "encrypted", filesStoredAt: new Date() } });
  await logAccess(o.orderId, o.who, "stored", name);
  return { ok: true, name };
}

export async function readOrderFile(o: { orderId: string; name: string; who: string }): Promise<Result<{ data: Buffer; name: string }>> {
  const key = currentKey();
  if (!key) return { ok: false, error: keyProblem(process.env[FILES_KEY_ENV]) ?? "CRASH_FILES_KEY missing" };
  const name = safeName(o.name);
  let blob: Buffer;
  try { blob = await readFile(path.join(filesDir(o.orderId), `${name}.enc`)); } catch { return { ok: false, error: "File not found (or already purged)." }; }
  const data = decryptBuffer(blob, key, `${o.orderId}/${name}`);
  await logAccess(o.orderId, o.who, "read", name);
  return { ok: true, data, name };
}

export async function listOrderFiles(orderId: string): Promise<string[]> {
  try {
    return (await readdir(filesDir(orderId))).filter((f) => f.endsWith(".enc")).map((f) => f.slice(0, -4)).sort();
  } catch { return []; }
}

// ------------------------------------------------------------------ fetch from the firm's link
export interface BinResponse { ok: boolean; status: number; contentType: string; fileName: string; data: Buffer }
export type FetchBin = (url: string) => Promise<BinResponse>;
export const realFetchBin: FetchBin = async (url) => {
  const r = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(120_000) });
  const len = Number(r.headers.get("content-length") ?? 0);
  if (len > MAX_BYTES) return { ok: false, status: 413, contentType: "", fileName: "", data: Buffer.alloc(0) };
  const cd = r.headers.get("content-disposition") ?? "";
  const fileName = decodeURIComponent(cd.match(/filename\*=UTF-8''([^;]+)/i)?.[1] ?? cd.match(/filename="?([^";]+)"?/i)?.[1] ?? "");
  return { ok: r.ok, status: r.status, contentType: r.headers.get("content-type") ?? "", fileName, data: Buffer.from(await r.arrayBuffer()) };
};

/** Copies the file behind the firm's link into encrypted storage. Refuses without the key before fetching anything. */
export async function fetchOrderFiles(orderId: string, o: { who: string; fetchBin?: FetchBin }): Promise<Result<{ name: string }>> {
  const order = await db.crashOrder.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "Order not found." };
  if (!currentKey()) {
    await logAccess(orderId, o.who, "refused", "no valid CRASH_FILES_KEY");
    return { ok: false, error: keyProblem(process.env[FILES_KEY_ENV]) ?? "CRASH_FILES_KEY missing" };
  }
  const url = downloadUrl(order.filesLink);
  if (!url) return { ok: false, error: "Deze link kan de Brain niet zelf downloaden (map, OneDrive of ShareFile). Open hem in je browser en laad het bestand op via 'Bestand opladen'." };
  const r = await (o.fetchBin ?? realFetchBin)(url);
  if (!r.ok) return { ok: false, error: `Downloaden mislukt (HTTP ${r.status}).` };
  if (/text\/html/i.test(r.contentType)) return { ok: false, error: "De link geeft een webpagina, geen bestand (login of map?). Open hem in je browser en laad het bestand op." };
  const fallback = path.basename(new URL(url).pathname) || "case-file";
  return storeOrderFile({ orderId, name: r.fileName || fallback, data: r.data, who: o.who });
}

// ------------------------------------------------------------------ purge
/** Deletes the order's whole folder (files and work), marks it purged and wipes the case facts; the business record stays. */
export async function purgeOrderFiles(orderId: string, who: string, reason: string): Promise<void> {
  const files = await listOrderFiles(orderId);
  await rm(orderDir(orderId), { recursive: true, force: true });
  await db.crashOrder.update({ where: { id: orderId }, data: { filesStatus: "purged", filesPurgedAt: new Date(), filesLink: "", caseSummary: PURGED_SUMMARY } });
  await logAccess(orderId, who, "purged", `${reason}; ${files.length} file(s)`);
}

/** The daily job: every delivered or cancelled order 30 days on that is not purged yet. Safe to re-run. */
export async function purgeDueOrders(now = new Date()): Promise<{ purged: number }> {
  const cutoff = new Date(now.getTime() - PURGE_AFTER_DAYS * 24 * 3600_000);
  const due = await db.crashOrder.findMany({ where: { closedAt: { lte: cutoff }, filesStatus: { not: "purged" } }, select: { id: true } });
  for (const o of due) await purgeOrderFiles(o.id, "purge job", `${PURGE_AFTER_DAYS} days after delivery`);
  return { purged: due.length };
}
