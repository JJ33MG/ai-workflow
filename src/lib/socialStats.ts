// Instagram and Facebook numbers for the dashboard (Jarne, 6 Dec), next to YouTube's: every business with its own Page.
// Every 6 hours, read-only. Growth per day and week from one snapshot a day, as for YouTube.
import { getSetting, setSetting } from "../db.js";
import type { TaskContext } from "../agents/types.js";
import { metaConnectionFor, type MetaConnection } from "../integrations/meta.js";
import { facebookStats, instagramStats, type SocialAccount } from "../integrations/metaStats.js";
import { growth, remember, type History } from "./youtubeStats.js";

export const SOCIAL_KEY = "social.stats";
const HISTORY = "social.stats.history";
const BUSINESSES = ["routify", "etsy-pod"];

export interface SocialDeps { instagram: (c: MetaConnection) => Promise<SocialAccount>; facebook: (c: MetaConnection) => Promise<SocialAccount> }
const real: SocialDeps = { instagram: (c) => instagramStats(c), facebook: (c) => facebookStats(c) };

export async function socialStatsTask(_p: Record<string, unknown>, { log, taskId }: TaskContext, deps: SocialDeps = real, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  let history = (await getSetting<History>(HISTORY)) ?? {};
  const pages = [];
  for (const business of BUSINESSES) {
    const c = await metaConnectionFor(business);
    if (!c) continue;
    const one = async (kind: "instagram" | "facebook") => {
      try {
        const a = await deps[kind](c);
        const counts = Object.fromEntries(a.posts.map((p) => [p.id, p.views ?? p.reach ?? 0]));
        const g = growth(history, today, counts);
        history = remember(history, today, counts);
        return { ...a, posts: a.posts.map((p) => ({ ...p, day: g[p.id].day, week: g[p.id].week })) };
      } catch (err) {
        return { error: (err as Error).message, followers: null, posts: [], insights: false };
      }
    };
    pages.push({
      business, page: c.pageName,
      facebook: await one("facebook"),
      instagram: c.instagramId ? { username: c.instagramUsername ?? "", ...(await one("instagram")) } : null,
    });
  }
  await setSetting(HISTORY, history);
  await setSetting(SOCIAL_KEY, { at: now.toISOString(), pages });
  await log.info(`Instagram- en Facebook-cijfers bijgewerkt: ${pages.map((p) => p.page).join(", ") || "geen pagina gekoppeld"}`, undefined, taskId);
  return { pages: pages.length };
}
