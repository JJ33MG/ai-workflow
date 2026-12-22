// The trend scout's network side (Jarne, 22 Dec: trend scouting). Same manners as the demand research
// (integrations/demandSources.ts): read-only, a timeout, a polite User-Agent without anything personal, a pause between
// calls to one host, a day's cache, and a source that fails is reported and skipped while the others run.
// YouTube goes through the official Data API only, with the Brain's existing read access (API key or a linked channel).
import type { YtAuth } from "./youtube.js";
import {
  type TrendItem, type TrendSource, TREND_SUBREDDITS, YT_REGIONS, parseHnHits, parseProductHuntFeed, parseRedditTop, parseYoutubePopular, trendUrls,
} from "../lib/trendScout.js";

const UA = "web:brain-trend-scout:v1.0 (read-only research bot)";

export interface TrendCache { get(key: string): TrendItem[] | null; set(key: string, items: TrendItem[]): void }
export interface TrendStatus { ok: boolean; calls: number; found: number; cached: number; error?: string }

export interface TrendOptions {
  fetch: typeof fetch;
  now: Date;
  cache?: TrendCache;
  /** Sources switched off in the setting `ideas.trendSources`. */
  off?: TrendSource[];
  /** YouTube read access; without it the YouTube source is skipped (reported, not an error). */
  youtube?: YtAuth | null;
  sleep?: (ms: number) => Promise<void>;
}

class Blocked extends Error {}

async function get(fetchImpl: typeof fetch, url: string, what: string, headers: Record<string, string> = {}): Promise<string> {
  const res = await fetchImpl(url, { headers: { "user-agent": UA, ...headers }, signal: AbortSignal.timeout(15_000) });
  if (res.status === 429 || res.status === 403) throw new Blocked(`${what}: geweigerd of te veel aanvragen (HTTP ${res.status})`);
  if (!res.ok) throw new Error(`${what}: HTTP ${res.status}`);
  return res.text();
}
const json = (text: string, what: string) => { try { return JSON.parse(text) as unknown; } catch { throw new Error(`${what}: geen JSON (formaat veranderd?)`); } };

/** Collects trends from every source that is on; never throws for one source. */
export async function collectTrends(o: TrendOptions): Promise<{ items: TrendItem[]; status: Partial<Record<TrendSource, TrendStatus>> }> {
  const sleep = o.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const off = new Set(o.off ?? []);
  const status: Partial<Record<TrendSource, TrendStatus>> = {};
  const items: TrendItem[] = [];

  const run = async (src: TrendSource, jobs: { key: string; url: string; headers?: Record<string, string>; parse: (text: string) => TrendItem[] }[], pauseMs: number) => {
    if (off.has(src) || !jobs.length) return;
    const st: TrendStatus = (status[src] = { ok: true, calls: 0, found: 0, cached: 0 });
    for (const [i, j] of jobs.entries()) {
      const hit = o.cache?.get(j.key);
      if (hit) { items.push(...hit); st.found += hit.length; st.cached++; continue; }
      if (i && st.calls) await sleep(pauseMs);
      try {
        const found = j.parse(await get(o.fetch, j.url, src, j.headers));
        st.calls++;
        st.found += found.length;
        items.push(...found);
        o.cache?.set(j.key, found);
      } catch (err) {
        st.calls++;
        st.ok = false;
        st.error = (err as Error).message.replace(/key=[^&\s]+/g, "key=***").slice(0, 160);
        if (err instanceof Blocked) break;
      }
    }
    if (!st.ok && st.found > 0) st.ok = true; // partly worked
  };

  await run("producthunt", [{ key: "ph:feed", url: trendUrls.producthunt(), headers: { accept: "application/atom+xml,application/xml" }, parse: (t) => parseProductHuntFeed(t, o.now) }], 0);
  await run("hn-front", [{ key: "hn:front", url: trendUrls.hnFront(), parse: (t) => parseHnHits(json(t, "hn-front"), "hn-front", o.now) }], 0);
  await run("show-hn", [{ key: "hn:show", url: trendUrls.showHn(o.now), parse: (t) => parseHnHits(json(t, "show-hn"), "show-hn", o.now) }], 0);
  await run("reddit-top", TREND_SUBREDDITS.map((s) => ({ key: `reddit-top:${s}`, url: trendUrls.reddit(s), headers: { accept: "application/json" }, parse: (t: string) => parseRedditTop(json(t, "reddit-top"), s, o.now) })), 2000);
  if (!off.has("youtube-trending")) {
    if (!o.youtube) status["youtube-trending"] = { ok: false, calls: 0, found: 0, cached: 0, error: "geen YouTube-toegang (geen YOUTUBE_API_KEY en geen gekoppeld kanaal)" };
    else {
      const auth = o.youtube;
      await run("youtube-trending", YT_REGIONS.map((r) => ({
        key: `yt:${r}`,
        url: "key" in auth ? `${trendUrls.youtube(r)}&key=${encodeURIComponent(auth.key)}` : trendUrls.youtube(r),
        headers: ("token" in auth ? { authorization: `Bearer ${auth.token}`, accept: "application/json" } : { accept: "application/json" }) as Record<string, string>,
        parse: (t: string) => parseYoutubePopular(json(t, "youtube-trending"), r, o.now),
      })), 300);
    }
  }
  return { items, status };
}

/** A cache over a plain object (stored as a setting), entries younger than a day, at most `max` keys. */
export function trendCache(store: Record<string, { at: number; items: TrendItem[] }>, now: Date, max = 40): TrendCache {
  return {
    get: (key) => { const e = store[key]; return e && now.getTime() - e.at < 24 * 3600_000 ? e.items : null; },
    set: (key, items) => {
      store[key] = { at: now.getTime(), items };
      const keys = Object.keys(store).sort((a, b) => store[a].at - store[b].at);
      for (const x of keys.slice(0, Math.max(0, keys.length - max))) delete store[x];
    },
  };
}
