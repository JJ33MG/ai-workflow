// Trend scouting (Jarne, 22 Dec: "dat jij ook scrollt om ideeën te krijgen, op Instagram, whatever, waar je kunt;
// websites afgaan voor ideeën voor nieuwe bedrijven"). Every day the idea lab looks at what is taking off on public
// sources whose terms allow an automated read, without logging in anywhere:
//   Product Hunt      the public Atom feed of today's launches (a feed is published for feed readers)
//   Hacker News       the front page and fast-rising Show HN posts (official Algolia API)
//   Reddit            top posts of the day in founder subreddits (public JSON, like the demand research)
//   YouTube           most popular videos in the US and GB (official Data API v3, videos.list chart=mostPopular, read-only)
// Skipped on purpose (see SKIPPED_TREND_SOURCES): TikTok Creative Center, Exploding Topics, Indie Hackers, Acquire.com,
// Flippa and Instagram, whose terms forbid automated collection or which need a login.
// Each trend becomes evidence of kind "trend" in the bank (IdeaEvidence). Pure: URLs, parsing, scoring, the rows.
import { normalizeUrl, similarity } from "./ideaLab.js";
import { decodeEntities } from "./demandGaps.js";

export const TREND_SOURCES = ["producthunt", "hn-front", "show-hn", "reddit-top", "youtube-trending"] as const;
export type TrendSource = (typeof TREND_SOURCES)[number];

export const TREND_NL: Record<TrendSource, string> = {
  producthunt: "Product Hunt", "hn-front": "Hacker News voorpagina", "show-hn": "Show HN", "reddit-top": "Reddit (top van de dag)",
  "youtube-trending": "YouTube populair",
};

/** Sources the brief named that we do not read, and why (shown on the dashboard so nobody turns them on by mistake). */
export const SKIPPED_TREND_SOURCES: { name: string; why: string }[] = [
  { name: "TikTok Creative Center", why: "TikTok's voorwaarden verbieden geautomatiseerd verzamelen (scripts, scrapers); geen open API zonder account" },
  { name: "Instagram", why: "alleen met inloggen; nooit ingelogd scrapen. Stuur een video zelf door naar het lab" },
  { name: "Exploding Topics", why: "betaald dataproduct; de voorwaarden verbieden scrapen" },
  { name: "Indie Hackers", why: "geen openbare feed of API; scrapen van de pagina's is niet toegestaan" },
  { name: "Acquire.com", why: "advertenties alleen na inloggen" },
  { name: "Flippa", why: "robots.txt laat advertenties toe, maar de gebruiksvoorwaarden verbieden geautomatiseerd verzamelen" },
];

/** Founder subreddits: what makes money or gets launched now. */
export const TREND_SUBREDDITS = ["Entrepreneur", "SideProject", "smallbusiness", "startups", "SaaS"] as const;
export const YT_REGIONS = ["US", "GB"] as const;

/** One thing that is taking off. */
export interface TrendItem {
  source: TrendSource;
  title: string;
  /** Where a person sees it (the launch, the post, the video). */
  url: string;
  /** A short line of what it is (tagline, channel, linked site). */
  detail: string;
  /** Upvotes / points; views for YouTube; null when the source has none. */
  points: number | null;
  comments: number | null;
  views: number | null;
  /** Position in the source's list (1 = top). */
  rank: number;
  /** Hours since it was posted, at scan time; null when unknown. */
  ageHours: number | null;
  /** Subreddit, region, "front page". */
  topic: string;
  postedAt: string | null;
  /** YouTube only: the video's category id (snippet.categoryId), e.g. "10" music, "20" gaming, "28" science & tech. */
  category?: string | null;
}

// ---------- a business trend, not entertainment (25 Dec) ----------
// The Trends panel's top items were a Brawl Stars animation, a Travis Scott track and film trailers, all score 100:
// YouTube's chart is views, and views of entertainment say nothing about a business we could start.

/** YouTube categories where a format or a need can be read off: the rest (music, gaming, film, sports, comedy, news, shows) is entertainment. */
export const YT_BUSINESS_CATEGORIES: Record<string, string> = {
  "2": "Auto's", "15": "Huisdieren", "19": "Reizen", "22": "Mensen en blogs", "26": "Howto en stijl", "27": "Onderwijs", "28": "Wetenschap en techniek", "29": "Non-profit",
};
/** A title that is entertainment whatever its category says. */
export const ENTERTAINMENT_RE = /\b(official (music )?video|music video|lyric(al|s)?( video)?|trailer|teaser|\bm\/?v\b|album|feat\.?|ft\.|gameplay|speedrun\w*|walkthrough|highlights?|full (match|game|episode)|episode \d+|season \d+|live stream|reaction|vs\.?)\b/i;

/** Could a business be read off this trend? Launches, HN and founder subreddits: yes. YouTube: only a non-entertainment category and title. */
export function isBusinessTrend(t: Pick<TrendItem, "source" | "title" | "category">): boolean {
  if (t.source !== "youtube-trending") return true;
  if (!t.category || !YT_BUSINESS_CATEGORIES[String(t.category)]) return false;
  return !ENTERTAINMENT_RE.test(t.title);
}

/** The same for a row already in the bank: a YouTube row says its category in `answers` since 25 Dec; older ones never did, so they are left out. */
export function isNoiseTrend(e: { source?: string | null; what?: string | null; answers?: string | null }): boolean {
  if ((e.source ?? "") !== "trend:youtube-trending") return false;
  if (!/^YouTube-categorie: /.test(e.answers ?? "")) return true;
  return ENTERTAINMENT_RE.test(e.what ?? "");
}

/** YouTube's chart never outranks a launch or a founder thread: its score stops here. */
export const YT_MAX_SCORE = 50;

const enc = encodeURIComponent;
const DAY = 86_400_000;
export const trendUrls = {
  producthunt: () => "https://www.producthunt.com/feed",
  hnFront: () => "https://hn.algolia.com/api/v1/search?tags=front_page&hitsPerPage=30",
  showHn: (now: Date) => `https://hn.algolia.com/api/v1/search?tags=show_hn&hitsPerPage=30&numericFilters=${enc(`created_at_i>${Math.floor((now.getTime() - 3 * DAY) / 1000)},points>20`)}`,
  reddit: (sub: string) => `https://www.reddit.com/r/${enc(sub)}/top.json?t=day&limit=15&raw_json=1`,
  /** Official YouTube Data API v3; the key or token is added by the caller. */
  youtube: (region: string) => `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&chart=mostPopular&maxResults=25&regionCode=${enc(region)}`,
};

// ---------- parsers (defensive: a changed format gives [] instead of an error) ----------

const num = (v: unknown) => (v != null && v !== "" && Number.isFinite(Number(v)) ? Number(v) : null);
const hoursSince = (iso: string | null, now: Date) => {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(t) ? Math.max(0, (now.getTime() - t) / 3_600_000) : null;
};
const isoOf = (secs: unknown) => (num(secs) && Number(secs) > 0 ? new Date(Number(secs) * 1000).toISOString() : null);
const stripTags = (s: string) => decodeEntities(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

/** Product Hunt's Atom feed: <entry> with <title>, <link href>, <content> (the tagline, HTML-escaped) and <published>. */
export function parseProductHuntFeed(xml: string, now: Date): TrendItem[] {
  if (typeof xml !== "string") return [];
  const entries = xml.match(/<entry[\s>][\s\S]*?<\/entry>/g) ?? [];
  return entries.flatMap((e, i) => {
    const title = stripTags(decodeEntities(e.match(/<title[^>]*>([\s\S]*?)<\/title>/)?.[1] ?? ""));
    const href = e.match(/<link[^>]*rel="alternate"[^>]*href="([^"]+)"/)?.[1] ?? e.match(/<link[^>]*href="([^"]+)"/)?.[1] ?? "";
    if (!title || !/^https?:\/\//.test(href)) return [];
    const tagline = stripTags(decodeEntities(e.match(/<content[^>]*>([\s\S]*?)<\/content>/)?.[1] ?? "")).replace(/\s*Discussion\s*\|\s*Link\s*$/i, "").slice(0, 200);
    const postedAt = e.match(/<published>([^<]+)<\/published>/)?.[1] ?? null;
    return [{ source: "producthunt" as const, title, url: decodeEntities(href), detail: tagline, points: null, comments: null, views: null, rank: i + 1, ageHours: hoursSince(postedAt, now), topic: "lanceringen van vandaag", postedAt }];
  });
}

/** HN Algolia search hits (front page or Show HN). */
export function parseHnHits(body: unknown, source: "hn-front" | "show-hn", now: Date): TrendItem[] {
  const hits = (body as { hits?: unknown })?.hits;
  if (!Array.isArray(hits)) return [];
  return hits.flatMap((h: Record<string, unknown>, i) => {
    const title = typeof h.title === "string" ? h.title.trim() : "";
    if (!title || !h.objectID) return [];
    const postedAt = isoOf(h.created_at_i);
    const site = typeof h.url === "string" && /^https?:\/\//.test(h.url) ? h.url : "";
    let host = "";
    try { host = site ? new URL(site).hostname.replace(/^www\./, "") : ""; } catch { /* no link */ }
    return [{ source, title, url: `https://news.ycombinator.com/item?id=${h.objectID}`, detail: host ? `link: ${host}` : "", points: num(h.points), comments: num(h.num_comments), views: null,
      rank: i + 1, ageHours: hoursSince(postedAt, now), topic: source === "show-hn" ? "Show HN" : "voorpagina", postedAt }];
  });
}

/** Reddit listing JSON (top of the day). Stickied, NSFW and mod posts are left out. */
export function parseRedditTop(body: unknown, sub: string, now: Date): TrendItem[] {
  const children = (body as { data?: { children?: unknown } })?.data?.children;
  if (!Array.isArray(children)) return [];
  return children.flatMap((c: { data?: Record<string, unknown> }, i) => {
    const d = c?.data ?? {};
    const title = typeof d.title === "string" ? d.title.trim() : "";
    if (!title || d.over_18 === true || d.stickied === true || d.distinguished === "moderator") return [];
    const link = typeof d.permalink === "string" ? `https://www.reddit.com${d.permalink}` : "";
    if (!link) return [];
    const postedAt = isoOf(d.created_utc);
    const text = typeof d.selftext === "string" ? d.selftext.replace(/\s+/g, " ").trim().slice(0, 200) : "";
    return [{ source: "reddit-top" as const, title, url: link, detail: text, points: num(d.score), comments: num(d.num_comments), views: null, rank: i + 1, ageHours: hoursSince(postedAt, now), topic: `r/${sub}`, postedAt }];
  });
}

/** YouTube videos.list (chart=mostPopular): title, channel, views and when it went up. */
export function parseYoutubePopular(body: unknown, region: string, now: Date): TrendItem[] {
  const items = (body as { items?: unknown })?.items;
  if (!Array.isArray(items)) return [];
  return items.flatMap((it: { id?: unknown; snippet?: Record<string, unknown>; statistics?: Record<string, unknown> }, i) => {
    const id = typeof it.id === "string" ? it.id : "";
    const title = typeof it.snippet?.title === "string" ? it.snippet.title.trim() : "";
    if (!id || !title) return [];
    const postedAt = typeof it.snippet?.publishedAt === "string" ? it.snippet.publishedAt : null;
    return [{ source: "youtube-trending" as const, title, url: `https://www.youtube.com/watch?v=${id}`, detail: typeof it.snippet?.channelTitle === "string" ? `kanaal: ${it.snippet.channelTitle}` : "",
      points: num(it.statistics?.likeCount), comments: num(it.statistics?.commentCount), views: num(it.statistics?.viewCount), rank: i + 1, ageHours: hoursSince(postedAt, now), topic: region, postedAt,
      category: it.snippet?.categoryId != null ? String(it.snippet.categoryId) : null }];
  });
}

// ---------- scoring ----------

const log10 = (x: number | null) => (x && x > 0 ? Math.log10(x + 1) : 0);

/**
 * How fast it takes off, 0-100. Volume (points, views) on a log scale plus speed (per hour since posted), because a
 * post with 300 points in 3 hours rises faster than one with 500 in two days. Product Hunt's feed has no votes: its
 * position counts instead.
 */
export function trendScore(t: TrendItem): number {
  const age = Math.max(1, t.ageHours ?? 24);
  let s = 0;
  if (t.source === "producthunt") s = 60 - 2 * (t.rank - 1);
  else if (t.source === "youtube-trending") s = isBusinessTrend(t) ? Math.min(YT_MAX_SCORE, 6 * log10(t.views) + 12 * log10((t.views ?? 0) / age) - (t.rank - 1) * 0.3) : 0;
  else s = 14 * log10(t.points) + 6 * log10(t.comments) + 12 * log10((t.points ?? 0) / age);
  return Math.round(Math.max(0, Math.min(100, s)));
}

const k = (x: number) => (x >= 1_000_000 ? `${(x / 1_000_000).toFixed(1).replace(".0", "")}M` : x >= 10_000 ? `${Math.round(x / 1000)}k` : x >= 1000 ? `${(x / 1000).toFixed(1).replace(".0", "")}k` : String(Math.round(x)));

/** The signal in words (Dutch, short), always with a number, e.g. "Hacker News voorpagina #3 · 412 punten · 180 reacties · 38 punten/uur". */
export function signalText(t: TrendItem): string {
  const parts = [`${TREND_NL[t.source]}${t.source === "reddit-top" || t.source === "youtube-trending" ? ` ${t.topic}` : ""} #${t.rank}`];
  if (t.views != null) parts.push(`${k(t.views)} weergaven`);
  if (t.points != null && t.source !== "youtube-trending") parts.push(`${k(t.points)} ${t.source === "reddit-top" ? "upvotes" : "punten"}`);
  if (t.comments != null) parts.push(`${k(t.comments)} reacties`);
  const age = t.ageHours;
  if (age != null && age >= 0.5) {
    const per = t.source === "youtube-trending" ? t.views : t.points;
    if (per != null) parts.push(`${k(per / Math.max(1, age))} ${t.source === "youtube-trending" ? "weergaven" : t.source === "reddit-top" ? "upvotes" : "punten"}/uur`);
    parts.push(age < 48 ? `${Math.round(age)} u oud` : `${Math.round(age / 24)} d oud`);
  }
  return parts.join(" · ");
}

/** The row for the evidence bank (IdeaEvidence, kind "trend"). `demand` holds the signal; `demandScore` the trend score. */
export interface TrendEvidence {
  url: string; kind: "trend"; what: string; payer: string; amount: string; amountUsd: null; dated: string | null; sector: string;
  /** `answers`: for a YouTube row its category ("YouTube-categorie: Onderwijs"), else null. */
  demand: string; answers: string | null; demandScore: number; source: string;
}

export function toTrendEvidence(t: TrendItem): TrendEvidence | null {
  const url = normalizeUrl(t.url);
  if (!url || !t.title.trim()) return null;
  const score = trendScore(t);
  const signal = signalText(t);
  const what = `${t.title}${t.detail ? ` — ${t.detail}` : ""}`;
  return {
    url, kind: "trend", what: what.slice(0, 400), payer: `trend op ${TREND_NL[t.source]} (${t.topic})`.slice(0, 200),
    amount: `trendscore ${score}/100 · ${signal}`.slice(0, 120), amountUsd: null, dated: t.postedAt?.slice(0, 10) ?? null, sector: t.topic.slice(0, 60),
    demand: signal.slice(0, 400), answers: t.source === "youtube-trending" && t.category && YT_BUSINESS_CATEGORIES[t.category] ? `YouTube-categorie: ${YT_BUSINESS_CATEGORIES[t.category]}` : null,
    demandScore: score, source: `trend:${t.source}`,
  };
}

/**
 * The trends of one scan worth keeping: new URLs, no near-duplicate titles, a minimum score, best first, at most
 * `perSource` from one source (YouTube's chart is mostly music and sport; it must not fill the bank).
 */
export function pickTrends(items: TrendItem[], o: { known?: Set<string>; min?: number; max?: number; perSource?: number } = {}): TrendItem[] {
  const known = o.known ?? new Set<string>();
  const out: TrendItem[] = [];
  const per = new Map<string, number>();
  const seen = new Set<string>();
  for (const t of [...items].sort((a, b) => trendScore(b) - trendScore(a))) {
    const url = normalizeUrl(t.url);
    if (!url || known.has(url) || seen.has(url)) continue;
    if (!isBusinessTrend(t) || trendScore(t) < (o.min ?? 20)) continue;
    if (out.some((x) => similarity(x.title, t.title) >= 0.6)) continue;
    if ((per.get(t.source) ?? 0) >= (o.perSource ?? 6)) continue;
    seen.add(url);
    per.set(t.source, (per.get(t.source) ?? 0) + 1);
    out.push(t);
    if (out.length >= (o.max ?? 24)) break;
  }
  return out;
}

/** One trend as the generator sees it. */
export const trendLine = (e: { what: string; demand: string | null; demandScore: number | null; url: string }) =>
  `- TRENDING: "${e.what}" | signal: ${e.demand ?? "?"} | score ${e.demandScore ?? "?"}/100 | ${e.url}`;
