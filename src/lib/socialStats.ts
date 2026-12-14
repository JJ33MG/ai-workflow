// Instagram and Facebook numbers for the dashboard (Jarne, 6 Dec), next to YouTube's: every business with its own Page.
// Every 6 hours, read-only. Growth per day and week from one snapshot a day, as for YouTube.
import { getSetting, setSetting } from "../db.js";
import type { TaskContext } from "../agents/types.js";
import { metaConnectionFor, pageNameFor, type MetaConnection } from "../integrations/meta.js";
import { clipsInstagram } from "../integrations/instagramClips.js";
import { facebookStats, instagramStats, type SocialAccount } from "../integrations/metaStats.js";
import { growth, remember, type History } from "./youtubeStats.js";

export const SOCIAL_KEY = "social.stats";
const HISTORY = "social.stats.history";
const BUSINESSES = ["routify", "etsy-pod", "clipping"];
const CLIPS = "clipping";

export interface SocialDeps { instagram: (c: MetaConnection) => Promise<SocialAccount>; facebook: (c: MetaConnection) => Promise<SocialAccount> }
const real: SocialDeps = { instagram: (c) => instagramStats(c), facebook: (c) => facebookStats(c) };

export async function socialStatsTask(_p: Record<string, unknown>, { log, taskId }: TaskContext, deps: SocialDeps = real, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  let history = (await getSetting<History>(HISTORY)) ?? {};
  const pages = [];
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
        const g = growth(history, today, counts);
        history = remember(history, today, counts);
        return { ...a, posts: a.posts.map((p) => ({ ...p, day: g[p.id].day, week: g[p.id].week })) };
      } catch (err) {
        return { error: (err as Error).message, followers: null, posts: [], insights: false };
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
  await setSetting(SOCIAL_KEY, { at: now.toISOString(), pages });
  await log.info(`Instagram- en Facebook-cijfers bijgewerkt: ${pages.map((p) => p.page).join(", ") || "geen pagina gekoppeld"}`, undefined, taskId);
  return { pages: pages.length };
}
