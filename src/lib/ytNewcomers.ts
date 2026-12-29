// Young channels that take off (Jarne, 29 Dec: "onderzoek doen naar nieuwe kanalen die de laatste 14 dagen zoveel
// duizenden views hebben gehaald … wat doen zij anders dan ons"). Pure parts: which channels count, and their numbers.
import type { ChannelProfile, PublicVideo } from "../integrations/youtube.js";
import { formatOf, MAX_CHANNELS_PER_NICHE, type Niche, type RefChannel } from "./ytOutliers.js";

export const NEWCOMERS_KEY = "youtube.newcomers";
export const MAX_QUERIES = 20;       // 100 quota units each, of a project's 10,000 a day
export const MAX_READ = 120;         // channels whose uploads we read (2 units each)
export const MAX_AGE_DAYS = 120;
export const MIN_VIEWS = 20_000;     // the channel's total: below that nothing took off
const DAY = 86_400_000;

export interface Newcomer {
  id: string; title: string; about: string; country: string | null; createdAt: string; ageDays: number; subscribers: number | null; views: number; videos: number;
  /** Views so far on what was uploaded in the last 14 days (public data has no views per day of others). */
  views14: number; uploads14: number; perWeek: number; format: "short" | "long"; medianSeconds: number; medianViews: number; topShare: number;
  recent: { id: string; title: string; publishedAt: string; seconds: number; views: number }[];
  foundBy: string[]; readAt: string;
}

const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : 0; };

/** Young, and already seen: the ones worth reading, most views per day of life first. */
export function youngOnes(list: ChannelProfile[], now: Date, maxAgeDays = MAX_AGE_DAYS): ChannelProfile[] {
  const age = (c: ChannelProfile) => Math.max(1, (now.getTime() - Date.parse(c.createdAt)) / DAY);
  return list.filter((c) => age(c) <= maxAgeDays && c.views >= MIN_VIEWS && (c.videos ?? 0) >= 2).sort((a, b) => b.views / age(b) - a.views / age(a));
}

export function newcomer(c: ChannelProfile, videos: PublicVideo[], foundBy: string[], now: Date): Newcomer | null {
  if (!videos.length) return null;
  const vs = [...videos].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
  const last14 = vs.filter((v) => now.getTime() - Date.parse(v.publishedAt) <= 14 * DAY);
  const total = vs.reduce((s, v) => s + v.views, 0);
  const span = Math.max(7, (now.getTime() - Date.parse(vs[vs.length - 1].publishedAt)) / DAY);
  return {
    id: c.id, title: c.title, about: c.about, country: c.country, createdAt: c.createdAt, ageDays: Math.round((now.getTime() - Date.parse(c.createdAt)) / DAY), subscribers: c.subscribers, views: c.views, videos: c.videos ?? vs.length,
    views14: last14.reduce((s, v) => s + v.views, 0), uploads14: last14.length, perWeek: Math.round((vs.length / span) * 70) / 10,
    format: vs.filter((v) => formatOf(v.seconds) === "short").length * 2 > vs.length ? "short" : "long", medianSeconds: median(vs.map((v) => v.seconds)), medianViews: median(vs.map((v) => v.views)),
    topShare: total ? Math.round((Math.max(...vs.map((v) => v.views)) / total) * 100) : 0,
    recent: vs.map(({ id, title, publishedAt, seconds, views }) => ({ id, title, publishedAt, seconds, views })), foundBy, readAt: now.toISOString(),
  };
}

/** A new run adds to the earlier ones; a channel found again is replaced; older than 45 days goes. */
export function mergeNewcomers(old: Newcomer[], fresh: Newcomer[], now: Date): Newcomer[] {
  const by = new Map(old.filter((o) => now.getTime() - Date.parse(o.readAt) < 45 * DAY).map((o) => [o.id, o]));
  for (const f of fresh) by.set(f.id, { ...f, foundBy: [...new Set([...(by.get(f.id)?.foundBy ?? []), ...f.foundBy])] });
  // Per format: a Short gets far more views, and one list of 250 threw the long-form channels out (29 Dec: 17 of 250 left).
  const all = [...by.values()].sort((a, b) => b.views14 - a.views14);
  return (["long", "short"] as const).flatMap((f) => all.filter((c) => c.format === f).slice(0, 200));
}

// ---------- every night (29 Dec, Jarne: "dat de YouTube agent constant kan blijven leren over succesvolle kanalen") ----------

/** What we search per channel of ours, two a night in turn; Black Box looks for long documentaries (its new direction). */
export const NICHE_QUERIES: Record<Niche, { format: "short" | "medium" | "long"; queries: string[] }> = {
  whatif: { format: "short", queries: ["what if", "science explained", "simulation", "what would happen if", "how it works animation", "space facts", "physics explained", "earth facts"] },
  "the-sticks": { format: "short", queries: ["animated story", "stick figure animation", "cartoon family story", "story time animation", "funny animation kids", "relatable childhood animation"] },
  "black-box-files": { format: "long", queries: ["how every died history", "most evil in history", "history documentary animated", "worst kings in history", "dark history", "how they died history", "most insane stories in history", "downfall of history", "what happened to history", "pirates history explained"] },
  routify: { format: "short", queries: ["road trip europe", "hidden places europe", "travel tips cheap", "van life europe", "places to visit europe", "travel mistakes europe"] },
};
export const PER_NICHE = 2;
export const AUTO_REFS = 8;
export const MIN_MEDIAN = 5000;

export const nightQueries = (n: Niche, now: Date): string[] => {
  const q = NICHE_QUERIES[n].queries;
  const day = Math.floor(now.getTime() / DAY);
  return Array.from({ length: PER_NICHE }, (_, i) => q[(day * PER_NICHE + i) % q.length]);
};

/** Examples worth learning from: found for this niche, several videos, steadily watched (not one lucky hit), still active. */
export function examplesFor(n: Niche, list: Newcomer[]): Newcomer[] {
  const qs = NICHE_QUERIES[n].queries;
  const kind = NICHE_QUERIES[n].format === "short" ? "short" : "long";
  return list.filter((c) => c.format === kind && c.recent.length >= 4 && c.uploads14 > 0 && c.medianViews >= MIN_MEDIAN && c.topShare <= 70 && c.foundBy.some((f) => qs.includes(f)))
    .sort((a, b) => b.medianViews - a.medianViews);
}

/** Jarne's own channels stay first; the automatic ones are renewed, at most 8 and never above the niche's maximum. */
export function withAutoRefs(cur: RefChannel[], picks: Newcomer[], now: Date): RefChannel[] {
  const own = cur.filter((r) => !r.auto);
  const known = new Map(cur.map((r) => [r.id ?? r.input, r]));
  const room = Math.min(AUTO_REFS, MAX_CHANNELS_PER_NICHE - own.length);
  const auto = picks.filter((p) => !own.some((r) => r.id === p.id || r.input === p.id)).slice(0, Math.max(0, room))
    .map((p) => known.get(p.id) ?? { input: p.id, title: p.title, auto: now.toISOString() });
  return [...own, ...auto];
}
