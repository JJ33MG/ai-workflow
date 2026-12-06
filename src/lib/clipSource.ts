// Clipping (Jarne, 6 Dec): campaign footage lives on Google Drive or Dropbox, and the speech model on Hugging Face. The
// Brain fetches only from these hosts (never an address the request makes up), keeps the file on its storage and serves it.
import { createHash } from "node:crypto";
import { createWriteStream } from "node:fs";
import { mkdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { config } from "../config.js";

const HOSTS = ["drive.google.com", "drive.usercontent.google.com", "docs.google.com", "www.dropbox.com", "dl.dropboxusercontent.com", "huggingface.co"];
export const clipsDir = () => path.resolve(config.storageDir, "clips");
const MAX_BYTES = 4 * 1024 ** 3;

export function allowedSource(url: string): boolean {
  try { const u = new URL(url); return u.protocol === "https:" && HOSTS.includes(u.hostname); } catch { return false; }
}

/** A share link as a direct download. */
export function directUrl(url: string): string {
  const u = new URL(url);
  if (u.hostname === "drive.google.com") {
    const id = /\/file\/d\/([\w-]+)/.exec(u.pathname)?.[1] ?? u.searchParams.get("id");
    if (id) return `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`;
  }
  if (u.hostname === "www.dropbox.com") { u.searchParams.set("dl", "1"); return u.toString(); }
  return url;
}

/** The files and subfolders of a shared Drive folder, from its embedded view. */
export function parseDriveFolder(html: string): { id: string; name: string; folder?: true }[] {
  const out: { id: string; name: string; folder?: true }[] = [];
  const re = /href="https:\/\/drive\.google\.com\/(file\/d|drive\/folders)\/([\w-]+)[^"]*"[\s\S]*?flip-entry-title">([^<]*)</g;
  for (let m; (m = re.exec(html)); ) {
    if (out.some((x) => x.id === m![2])) continue;
    out.push(m[1] === "file/d" ? { id: m[2], name: m[3].trim() } : { id: m[2], name: m[3].trim(), folder: true });
  }
  return out;
}

export async function listDriveFolder(url: string, f: typeof fetch = fetch) {
  if (!allowedSource(url)) throw new Error("Alleen Google Drive-mappen.");
  const id = /\/folders\/([\w-]+)/.exec(new URL(url).pathname)?.[1];
  if (!id) throw new Error("Geen Drive-map.");
  const res = await f(`https://drive.google.com/embeddedfolderview?id=${id}#list`);
  if (!res.ok) throw new Error(`Drive weigerde de map (HTTP ${res.status}).`);
  return parseDriveFolder(await res.text());
}

const names = new Map<string, Promise<void>>();
/** Starts the download in the background and returns where the file will be; a second call for the same link waits for nothing. */
export async function fetchSource(url: string, name: string | undefined, f: typeof fetch = fetch): Promise<{ file: string; url: string; status: "ready" | "downloading" }> {
  if (!allowedSource(url)) throw new Error("Deze site staat niet op de lijst (Google Drive, Dropbox, Hugging Face).");
  const safe = (name ?? "").replace(/[^\w.-]/g, "").slice(0, 80) || createHash("sha1").update(url).digest("hex").slice(0, 16);
  const dir = clipsDir();
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, safe);
  const pub = `${config.publicUrl.replace(/\/$/, "")}/files/clips/${safe}`;
  if (await stat(file).then(() => true, () => false)) return { file, url: pub, status: "ready" };
  if (!names.has(safe)) {
    const job = (async () => {
      const res = await f(directUrl(url), { redirect: "follow" });
      const type = res.headers.get("content-type") ?? "";
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
      if (type.includes("text/html")) throw new Error("Drive gaf een webpagina in plaats van het bestand (is de link openbaar?).");
      const len = Number(res.headers.get("content-length") ?? 0);
      if (len > MAX_BYTES) throw new Error("Bestand te groot.");
      const part = `${file}.part`;
      await pipeline(Readable.fromWeb(res.body as never), createWriteStream(part));
      await rename(part, file);
    })().catch(async (err) => { await rm(`${file}.part`, { force: true }); console.warn(`[clips] ${safe}: ${(err as Error).message}`); throw err; })
      .finally(() => names.delete(safe));
    names.set(safe, job);
    job.catch(() => undefined);
  }
  return { file, url: pub, status: "downloading" };
}
