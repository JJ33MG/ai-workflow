// Instagram and Facebook numbers for the dashboard (Jarne, 6 Dec), next to YouTube's: every business with its own Page.
// Every 2 hours, read-only. Growth per day and week from timed snapshots, as for YouTube.
import { getSetting, setSetting } from "../db.js";
import type { TaskContext } from "../agents/types.js";
import { metaConnectionFor, pageNameFor, type MetaConnection } from "../integrations/meta.js";
import { clipsInstagram } from "../integrations/instagramClips.js";
import { facebookStats, instagramStats, type SocialAccount } from "../integrations/metaStats.js";
import { keepLastGood } from "./freshPolicy.js";
import { gainOver, remember, rememberSnapshot, type History, type Snapshot } from "./youtubeStats.js";

export const SOCIAL_KEY = "social.stats";
const HISTORY = "social.stats.history";
const SNAPS = "social.stats.snapshots";
const BUSINESSES = ["routify", "etsy-pod", "clipping"];
const CLIPS = "clipping";

export interface SocialDeps { instagram: (c: MetaConnection) => Promise<SocialAccount>; facebook: (c: MetaConnection) => Promise<SocialAccount> }
const real: SocialDeps = { instagram: (c) => instagramStats(c), facebook: (c) => facebookStats(c) };

export async function socialStatsTask(_p: Record<string, unknown>, { log, taskId }: TaskContext, deps: SocialDeps = real, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  let history = (await getSetting<History>(HISTORY)) ?? {};
  // 21 Dec: growth against the timed snapshot of exactly 24 h / 7 days ago, and a post from inside the window counts
  // all its views (lib/youtubeStats.ts gainOver), as for YouTube.
  const snaps = (await getSetting<Snapshot[]>(SNAPS)) ?? [];
  const daily = history;
  const at = now.toISOString();
  const seen: Record<string, number> = {};
  const pages = [];
  // Jarne, 23 Dec ("ook geen fouten maken"): an account whose fetch fails keeps its last good numbers, marked with the error.
  const before = (await getSetting<{ at?: string; pages?: { business: string; facebook?: object | null; instagram?: object | null }[] }>(SOCIAL_KEY)) ?? {};
  for (const business of BUSINESSES) {
    const c = await metaConnectionFor(business);
    // 14 Dec: clipzss's Instagram (clipssz83) has its own login (instagram.clips, 9 Dec), the one its reels are posted with;
    // its Facebook Page comes only from its own Page connection. Neither is ever borrowed from another business.
    const clips = business === CLIPS ? await clipsInstagram() : null;
    const ig: MetaConnection | null = clips?.igId
      ? { pageId: "", pageName: "", pageToken: clips.token, instagramId: clips.igId, instagramUsername: clips.username }
      : c?.instagramId ? c : null;
    if (!c && !ig) continue;
    const one = async (kind: "instagram" | "facebook", conn: MetaConnection) => {
      try {
        const a = await deps[kind](conn);
        const counts = Object.fromEntries(a.posts.map((p) => [p.id, p.views ?? p.reach ?? 0]));
        Object.assign(seen, counts);
        history = remember(history, today, counts);
        const gain = (p: { id: string; at?: string | null }, hours: number) => gainOver({ snaps, daily, at, hours, id: p.id, views: counts[p.id], publishedAt: p.at });
        return { ...a, at, posts: a.posts.map((p) => ({ ...p, day: gain(p, 24), week: gain(p, 24 * 7) })) };
      } catch (err) {
        const msg = (err as Error).message;
        const prev = before.pages?.find((p) => p.business === business)?.[kind] as ({ at?: string } & object) | null | undefined;
        return keepLastGood(prev ? { ...prev, at: prev.at ?? before.at } : null, msg.slice(0, 300), at) ?? { error: msg, followers: null, posts: [], insights: false };
      }
    };
    pages.push({
      business, page: c?.pageName ?? pageNameFor(business),
      facebook: c ? await one("facebook", c) : null,
      ...(c ? {} : { facebookMissing: `Nog geen Facebook-pagina van ${pageNameFor(business)} gekoppeld` }),
      instagram: ig ? { username: ig.instagramUsername ?? "", ...(await one("instagram", ig)) } : null,
    });
  }
  await setSetting(HISTORY, history);
  await setSetting(SNAPS, rememberSnapshot(snaps, at, seen));
  await setSetting(SOCIAL_KEY, { at: now.toISOString(), pages });
  await log.info(`Instagram- en Facebook-cijfers bijgewerkt: ${pages.map((p) => p.page).join(", ") || "geen pagina gekoppeld"}`, undefined, taskId);
  return { pages: pages.length };
}
