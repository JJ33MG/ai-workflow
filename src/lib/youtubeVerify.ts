// Jarne's to-do for YouTube channels (22 Dec): a channel that is not phone-verified may not set custom thumbnails, so
// YouTube answers the thumbnail call with HTTP 403 ("Thumbnail weigerde"). Derived from the upload log lines
// (agents/youtubeUpload.ts: "Op YouTube (<channel>): … (thumbnail lukte niet: Thumbnail weigerde (HTTP 403) …"): the
// item is open while a channel's latest thumbnail attempt of the last 7 days was a 403 within the last 48 hours, and it
// disappears once a later upload of that channel set its thumbnail (", met thumbnail") or no 403 came for 48 hours.
import { db } from "../db.js";
import type { TodoPriority } from "../dashboard/js/todoPriority.js";
import { businessForChannel } from "./youtube.js";

export interface TodoItem { id: string; title: string; detail?: string; section?: string; doc?: string; link?: string; priority?: TodoPriority; impact?: number }

/** lib/youtube.ts names two businesses differently from src/businesses.ts. */
const BUSINESS_OF_CHANNEL: Record<string, string> = { routify: "roadgem", "the-sticks": "cartoon-content" };
/** The businesses with a YouTube channel (one registry entry each in lib/jarneTodo.ts). */
export const YOUTUBE_BUSINESSES = ["roadgem", "whatif", "black-box-files", "cartoon-content", "clipping"];

export interface ThumbBlock { business: string; channel: string; last403: string; count: number }

const UPLOAD_LINE = /^Op YouTube \(([^)]+)\):/;
const THUMB_403 = /thumbnail lukte niet:[^)]*HTTP 403/i;
const THUMB_OK = /, met thumbnail/;

/** Per channel whose thumbnails YouTube refuses with 403 right now (pure; logs newest or oldest first, any order). */
export function thumbnailBlocks(logs: { message: string; at: string }[], now: Date): ThumbBlock[] {
  const by = new Map<string, { channel: string; lastOk: number; last403: number; count: number }>();
  for (const l of logs) {
    const m = UPLOAD_LINE.exec(l.message);
    if (!m) continue;
    const t = Date.parse(l.at);
    if (!Number.isFinite(t) || now.getTime() - t > 7 * 24 * 3600_000) continue;
    const g = by.get(m[1]) ?? { channel: m[1], lastOk: 0, last403: 0, count: 0 };
    if (THUMB_403.test(l.message)) { g.last403 = Math.max(g.last403, t); g.count++; }
    else if (THUMB_OK.test(l.message)) g.lastOk = Math.max(g.lastOk, t);
    by.set(m[1], g);
  }
  const out: ThumbBlock[] = [];
  for (const g of by.values()) {
    if (!g.last403 || g.lastOk > g.last403 || now.getTime() - g.last403 > 48 * 3600_000) continue;
    const biz = businessForChannel(g.channel);
    if (!biz) continue;
    out.push({ business: BUSINESS_OF_CHANNEL[biz] ?? biz, channel: g.channel, last403: new Date(g.last403).toISOString(), count: g.count });
  }
  return out;
}

export function verifyTodo(blocks: ThumbBlock[], businessId: string): TodoItem[] {
  return blocks.filter((b) => b.business === businessId).map((b) => ({
    id: `yt-verify-${businessId}`,
    title: `YouTube-kanaal ${b.channel} verifiëren met je telefoon, zodat eigen thumbnails werken (2 min)`,
    detail: `YouTube weigerde ${b.count}x in 7 dagen de thumbnail (HTTP 403 "Thumbnail weigerde"), laatst op ${b.last403.slice(0, 16).replace("T", " ")} UTC. ` +
      "Open youtube.com/verify terwijl je in het juiste kanaal zit (kanaal wisselen: youtube.com/channel_switcher), kies sms of oproep en typ de code. " +
      "Verdwijnt vanzelf zodra een upload van dit kanaal zijn thumbnail kreeg of 48 uur geen 403 meer kwam.",
    link: "https://www.youtube.com/verify",
    section: "videos",
    // 29 Dec: ranked by revenue; our channels run on Shorts, where a custom thumbnail hardly shows.
    priority: "deze-week" as const,
    impact: 1,
  }));
}

let cache: { at: number; blocks: Promise<ThumbBlock[]> } | null = null;
/** Read the upload log lines of the last 7 days once a minute at most (one query for every channel's entry). */
async function currentBlocks(now = new Date()): Promise<ThumbBlock[]> {
  if (cache && now.getTime() - cache.at < 60_000) return cache.blocks;
  const blocks = db.log
    .findMany({ where: { createdAt: { gte: new Date(now.getTime() - 7 * 24 * 3600_000) }, message: { startsWith: "Op YouTube (" } }, select: { message: true, createdAt: true }, take: 2000, orderBy: { createdAt: "desc" } })
    .then((rows) => thumbnailBlocks(rows.map((r) => ({ message: r.message, at: r.createdAt.toISOString() })), now));
  cache = { at: now.getTime(), blocks };
  blocks.catch(() => { cache = null; });
  return blocks;
}

export async function jarneTodo(businessId: string): Promise<TodoItem[]> {
  return verifyTodo(await currentBlocks(), businessId);
}
