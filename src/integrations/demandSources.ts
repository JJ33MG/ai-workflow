// The demand-gap research's network side (Jarne, 22 Dec: ideas from search demand). Free, read-only sources; each call
// has a timeout, a polite User-Agent without anything personal, a pause between calls to the same host, and a cache
// (a request answered in the last day is not asked again). A source that fails (blocked, 429, a changed format) is
// reported per source and skipped; the others still run. See src/lib/demandGaps.ts for what each source returns.
import { BING_BASE } from "../lib/bingWebmaster.js";
import {
  type DemandGap, type DemandSource, SE_SITES, SUBREDDITS, SUGGEST_SEEDS, demandUrls, gapScore, parseBingKeywords, parseHnAsk,
  parseRedditSearch, parseStackExchange, parseSuggestions, parseWikiSearch, parseWikiViews, slice, topicTerm,
} from "../lib/demandGaps.js";

const UA = "web:brain-demand-research:v1.0 (read-only research bot)";
export const CACHE_TTL_MS = 24 * 3600_000;

export interface DemandCache { get(key: string): DemandGap[] | null; set(key: string, gaps: DemandGap[]): void }
export interface SourceStatus { ok: boolean; calls: number; found: number; cached: number; error?: string }
export interface DemandPlan { seSites: number; subreddits: number; seeds: number; enrich: number }
/** One run's volume: well inside every source's free limit (Stack Exchange 300/day, Reddit ~10/min, Wikimedia 100/s). */
export const DEFAULT_PLAN: DemandPlan = { seSites: 4, subreddits: 4, seeds: 4, enrich: 6 };

export interface CollectOptions {
  fetch: typeof fetch;
  now: Date;
  /** Which slice of the seed lists this run takes (each run a new one). */
  cursor: number;
  cache?: DemandCache;
  bingKey?: string | null;
  /** Sources switched off in the setting (e.g. "google-suggest"). */
  off?: DemandSource[];
  plan?: Partial<DemandPlan>;
  /** Pause between two calls to one host (Reddit asks for no more than ~1 a second without OAuth). */
  sleep?: (ms: number) => Promise<void>;
  /**
   * Targeted per market (23 Dec, `marketDemandTargets`): ask exactly these sites, subreddits and stems instead of the
   * rotating general slice; no Ask HN and no enrichment (the round only needs the market's own questions).
   */
  targets?: { seSites: string[]; subreddits: string[]; seeds: string[] };
}

class Blocked extends Error {}

async function getJson(fetchImpl: typeof fetch, url: string, what: string): Promise<unknown> {
  const res = await fetchImpl(url, { headers: { "user-agent": UA, "api-user-agent": UA, accept: "application/json" }, signal: AbortSignal.timeout(15_000) });
  if (res.status === 429 || res.status === 403) throw new Blocked(`${what}: geweigerd of te veel aanvragen (HTTP ${res.status})`);
  if (!res.ok) throw new Error(`${what}: HTTP ${res.status}`);
  const text = await res.text();
  try { return JSON.parse(text); } catch { throw new Error(`${what}: geen JSON (formaat veranderd?)`); }
}

/** Collects demand gaps from every source that is on; never throws for one source. */
export async function collectDemand(o: CollectOptions): Promise<{ gaps: DemandGap[]; status: Partial<Record<DemandSource, SourceStatus>> }> {
  const plan = { ...DEFAULT_PLAN, ...(o.plan ?? {}), ...(o.targets ? { enrich: 0 } : {}) };
  const sleep = o.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const off = new Set(o.off ?? []);
  const status: Partial<Record<DemandSource, SourceStatus>> = {};
  const gaps: DemandGap[] = [];

  /** One request of one source, through the cache; a 403/429 stops that source for the rest of the run. */
  const run = async (src: DemandSource, jobs: { key: string; url: string; parse: (b: unknown) => DemandGap[] }[], pauseMs: number) => {
    if (off.has(src) || !jobs.length) return;
    const st: SourceStatus = (status[src] = { ok: true, calls: 0, found: 0, cached: 0 });
    for (const [i, j] of jobs.entries()) {
      const hit = o.cache?.get(j.key);
      if (hit) { gaps.push(...hit); st.found += hit.length; st.cached++; continue; }
      if (i && st.calls) await sleep(pauseMs);
      try {
        const found = j.parse(await getJson(o.fetch, j.url, src));
        st.calls++;
        st.found += found.length;
        gaps.push(...found);
        o.cache?.set(j.key, found);
      } catch (err) {
        st.calls++;
        st.ok = false;
        st.error = (err as Error).message.slice(0, 160);
        if (err instanceof Blocked) break;
      }
    }
    if (st.ok === false && st.found > 0) st.ok = true; // partly worked
  };

  const sites = o.targets?.seSites ?? slice(SE_SITES, o.cursor, plan.seSites);
  await run("stackexchange", sites.map((s) => ({ key: `se:${s}`, url: demandUrls.stackexchange(s, o.now), parse: (b) => parseStackExchange(b, s) })), 300);
  const subs = o.targets?.subreddits ?? slice(SUBREDDITS, o.cursor, plan.subreddits);
  await run("reddit", subs.map((s) => ({ key: `reddit:${s}`, url: demandUrls.reddit(s), parse: (b) => parseRedditSearch(b, s) })), 2000);
  if (!o.targets) await run("hn", [{ key: "hn:ask", url: demandUrls.hn(o.now), parse: parseHnAsk }], 0);
  const seeds = o.targets?.seeds ?? slice(SUGGEST_SEEDS, o.cursor, plan.seeds);
  await run("google-suggest", seeds.map((s) => ({ key: `google:${s}`, url: demandUrls.googleSuggest(s), parse: (b) => parseSuggestions(b, s, "google") })), 1500);
  await run("bing-suggest", seeds.map((s) => ({ key: `bing:${s}`, url: demandUrls.bingSuggest(s), parse: (b) => parseSuggestions(b, s, "bing") })), 1500);

  // Enrichment of the best few: Bing search impressions for suggestions (with the key), Wikipedia interest for the topic.
  const top = [...gaps].sort((a, b) => gapScore(b) - gapScore(a)).slice(0, plan.enrich);
  if (o.bingKey && !off.has("bing-keywords")) {
    const st: SourceStatus = (status["bing-keywords"] = { ok: true, calls: 0, found: 0, cached: 0 });
    const end = o.now.toISOString().slice(0, 10);
    const start = new Date(o.now.getTime() - 30 * 86_400_000).toISOString().slice(0, 10);
    for (const g of top.filter((x) => x.source === "google-suggest" || x.source === "bing-suggest")) {
      try {
        const url = `${BING_BASE}/GetRelatedKeywords?q=${encodeURIComponent(g.query)}&country=us&language=en-US&startDate=${start}&endDate=${end}&apikey=${encodeURIComponent(o.bingKey)}`;
        const map = parseBingKeywords(await getJson(o.fetch, url, "bing-keywords"));
        st.calls++;
        const v = map.get(g.query.toLowerCase());
        if (v != null) { g.searches = v; st.found++; }
      } catch (err) {
        st.calls++; st.ok = st.found > 0; st.error = (err as Error).message.replace(o.bingKey, "***").slice(0, 160);
        if (err instanceof Blocked) break;
      }
    }
  }
  if (!off.has("wikipedia")) {
    const st: SourceStatus = (status.wikipedia = { ok: true, calls: 0, found: 0, cached: 0 });
    for (const g of top) {
      const term = topicTerm(g.query);
      if (term.split(" ").length < 1 || term.length < 4) continue;
      try {
        const title = parseWikiSearch(await getJson(o.fetch, demandUrls.wikiSearch(term), "wikipedia"));
        st.calls++;
        if (!title) continue;
        const views = parseWikiViews(await getJson(o.fetch, demandUrls.wikiViews(title, o.now), "wikipedia"));
        st.calls++;
        if (views != null) { g.pageviews = views; st.found++; }
      } catch (err) {
        st.calls++; st.ok = st.found > 0; st.error = (err as Error).message.slice(0, 160);
        if (err instanceof Blocked) break;
      }
    }
  }
  return { gaps, status };
}

/** A cache over a plain object (stored as a setting), entries younger than the TTL, at most `max` keys. */
export function objectCache(store: Record<string, { at: number; gaps: DemandGap[] }>, now: Date, max = 80): DemandCache {
  return {
    get: (key) => { const e = store[key]; return e && now.getTime() - e.at < CACHE_TTL_MS ? e.gaps : null; },
    set: (key, gaps) => {
      store[key] = { at: now.getTime(), gaps };
      const keys = Object.keys(store).sort((a, b) => store[a].at - store[b].at);
      for (const k of keys.slice(0, Math.max(0, keys.length - max))) delete store[k];
    },
  };
}
