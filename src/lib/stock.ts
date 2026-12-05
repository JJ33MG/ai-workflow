// Free stock footage for the videos (Jarne, 5 Dec): Pixabay clips (Pixabay Content License: free for commercial use, no
// credit needed), searched with the Brain's own key and kept on our storage, so the video kit downloads them from us.
import { access, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";

type Rendition = { url: string; width: number; height: number; size: number };
type Hit = { id: number; duration: number; tags: string; pageURL: string; user: string; videos: Record<string, Rendition> };
export interface StockClip { id: number; url: string; width: number; height: number; duration: number; tags: string; source: string; author: string; license: string }

export const stockDir = () => path.resolve(config.storageDir, "stock");
const MAX_BYTES = 80 * 1024 * 1024;

/** The best size for a 1080p edit: 1920 wide when Pixabay has it, else the largest smaller one. */
export function pickRendition(h: Pick<Hit, "videos">): Rendition | null {
  const all = Object.values(h.videos ?? {}).filter((r) => r?.url && r.width > 0).sort((a, b) => b.width - a.width);
  return all.find((r) => r.width <= 1920) ?? all[all.length - 1] ?? null;
}

export async function fetchStock(query: string, count: number,
  o: { key?: string; dir?: string; publicUrl?: string; fetchImpl?: typeof fetch } = {}): Promise<StockClip[]> {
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
    const r = pickRendition(h);
    if (!r || (r.size && r.size > MAX_BYTES)) continue;
    const name = `pixabay-${Number(h.id)}.mp4`;
    const file = path.join(dir, name);
    const have = await access(file).then(() => true, () => false);
    if (!have) {
      const v = await f(r.url);
      if (!v.ok) continue;
      const buf = Buffer.from(await v.arrayBuffer());
      if (buf.length > MAX_BYTES) continue;
      await writeFile(file, buf);
    }
    out.push({ id: h.id, url: `${base}/files/stock/${name}`, width: r.width, height: r.height, duration: h.duration, tags: h.tags,
      source: h.pageURL, author: h.user, license: "Pixabay Content License" });
  }
  return out;
}
