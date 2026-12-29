// Free stock footage for the videos (Jarne, 5 Dec): Pixabay clips (Pixabay Content License: free for commercial use, no
// credit needed), searched with the Brain's own key and kept on our storage, so the video kit downloads them from us.
import { access, mkdir, rename, rm, stat, statfs, writeFile } from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";

type Rendition = { url: string; width: number; height: number; size: number };
type Hit = { id: number; duration: number; tags: string; pageURL: string; user: string; videos: Record<string, Rendition> };
export interface StockClip { id: number; url: string; width: number; height: number; duration: number; tags: string; source: string; author: string; license: string }

export const stockDir = () => path.resolve(config.storageDir, "stock");
const MAX_BYTES = 80 * 1024 * 1024;
/** 29 Dec: broad searches filled the volume. Footage never takes the last GBs: uploads, thumbnails and captions need them. */
export const KEEP_FREE_BYTES = 5 * 1024 ** 3;
const freeBytes = async (dir: string) => { const s = await statfs(dir); return s.bavail * s.bsize; };

/** The best size for a 1080p edit: 1920 wide when Pixabay has it, else the largest smaller one. */
export function pickRendition(h: Pick<Hit, "videos">): Rendition | null {
  const all = Object.values(h.videos ?? {}).filter((r) => r?.url && r.width > 0).sort((a, b) => b.width - a.width);
  return all.find((r) => r.width <= 1920) ?? all[all.length - 1] ?? null;
}

export async function fetchStock(query: string, count: number,
  o: { key?: string; dir?: string; publicUrl?: string; fetchImpl?: typeof fetch; save?: boolean; ids?: number[]; free?: (dir: string) => Promise<number> } = {}): Promise<StockClip[]> {
  const key = o.key ?? process.env.PIXABAY_API_KEY ?? "";
  if (!key) throw new Error("PIXABAY_API_KEY staat niet in Railway.");
  const f = o.fetchImpl ?? fetch;
  const dir = o.dir ?? stockDir();
  const base = (o.publicUrl ?? config.publicUrl).replace(/\/$/, "");
  const n = Math.max(1, Math.min(20, Math.floor(count)));
  const q = new URLSearchParams({ key, q: query.slice(0, 100), per_page: String(Math.max(3, n)), safesearch: "true", video_type: "film" });
  const res = await f(`https://pixabay.com/api/videos/?${q}`);
  if (!res.ok) throw new Error(`Pixabay weigerde de zoekopdracht (HTTP ${res.status}).`);
  const hits = ((await res.json()) as { hits?: Hit[] }).hits ?? [];
  await mkdir(dir, { recursive: true });
  const out: StockClip[] = [];
  for (const h of hits.slice(0, n)) {
    if (o.ids && !o.ids.includes(Number(h.id))) continue;
    const r = pickRendition(h);
    if (!r || (r.size && r.size > MAX_BYTES)) continue;
    const name = `pixabay-${Number(h.id)}.mp4`;
    const file = path.join(dir, name);
    // A file cut off by a full disk is smaller than Pixabay says: fetch it again.
    const have = await stat(file).then((s) => s.size > 0 && s.size >= (r.size || 0) * 0.98, () => false);
    if (!have && o.save !== false) {
      if ((await (o.free ?? freeBytes)(dir)) < KEEP_FREE_BYTES) throw new Error("De opslag is bijna vol: er worden geen nieuwe beelden meer bewaard.");
      const v = await f(r.url);
      if (!v.ok) continue;
      const buf = Buffer.from(await v.arrayBuffer());
      if (buf.length > MAX_BYTES) continue;
      const part = `${file}.part`;
      try { await writeFile(part, buf); await rename(part, file); } catch (err) { await rm(part, { force: true }); throw err; }
    }
    out.push({ id: h.id, url: have || o.save !== false ? `${base}/files/stock/${name}` : r.url, width: r.width, height: r.height, duration: h.duration, tags: h.tags,
      source: h.pageURL, author: h.user, license: "Pixabay Content License" });
  }
  return out;
}

// ---------- music (5 Dec): free Mixkit tracks (Mixkit Stock Music Free License), fetched by the Brain ----------
export interface Track { id: string; title: string; mp3: string }

/** Tracks on a Mixkit tag page: every mp3 on assets.mixkit.co, named by the card title just before it. */
export function parseMixkit(html: string): Track[] {
  const titles = [...html.matchAll(/class="item-grid-card__title"[^>]*>\s*([^<]+?)\s*</g)].map((m) => ({ at: m.index ?? 0, t: m[1] }));
  const out: Track[] = [];
  const seen = new Set<string>();
  for (const m of html.matchAll(/https:\/\/assets\.mixkit\.co\/music\/(?:preview\/)?([\w-]+)\/[\w.-]+\.mp3/g)) {
    const id = m[1];
    if (seen.has(id)) continue;
    seen.add(id);
    const title = [...titles].reverse().find((x) => x.at < (m.index ?? 0))?.t ?? id;
    out.push({ id, title: title.replace(/&amp;/g, "&").replace(/&#39;/g, "'"), mp3: m[0] });
  }
  return out;
}

export const musicDir = () => path.resolve(config.storageDir, "music");

/** Up to `count` tracks for a Mixkit tag (e.g. "acoustic", "cinematic", "indie"), kept on our storage. */
export async function fetchMusic(tag: string, count: number, o: { dir?: string; publicUrl?: string; fetchImpl?: typeof fetch } = {}) {
  const f = o.fetchImpl ?? fetch;
  const dir = o.dir ?? musicDir();
  const base = (o.publicUrl ?? config.publicUrl).replace(/\/$/, "");
  const slug = tag.toLowerCase().replace(/[^a-z0-9-]+/g, "-").slice(0, 40);
  const page = await f(`https://mixkit.co/free-stock-music/tag/${slug}/`, { headers: { "user-agent": "Mozilla/5.0 (RoamGem video kit)" } });
  if (!page.ok) throw new Error(`Mixkit gaf HTTP ${page.status} voor "${slug}".`);
  const tracks = parseMixkit(await page.text()).slice(0, Math.max(1, Math.min(15, count)));
  await mkdir(dir, { recursive: true });
  const out: (Track & { url: string; license: string; source: string })[] = [];
  for (const t of tracks) {
    const name = `mixkit-${t.id.replace(/[^\w-]/g, "")}.mp3`;
    const file = path.join(dir, name);
    if (!(await access(file).then(() => true, () => false))) {
      const r = await f(t.mp3);
      if (!r.ok) continue;
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > 30 * 1024 * 1024) continue;
      await writeFile(file, buf);
    }
    out.push({ ...t, url: `${base}/files/music/${name}`, license: "Mixkit Stock Music Free License", source: `https://mixkit.co/free-stock-music/tag/${slug}/` });
  }
  return out;
}
