// The Datawinkel agent (Jarne, 15 Dec: "elke keer dat we uploaden, eerst uitzoeken wat de topverdieners zijn, waarom
// ze goed verkopen, waarom die van mij niet goed zouden verkopen ... de agent slimmer maken"). It studies the whole Apify
// Store every week (public API, read only), keeps a compact snapshot per Actor per week, maps the market per data
// source (crowded, open niche, dying), only proposes a new Actor with Store numbers behind it, and learns from our own
// Actors' numbers and Jarne's votes, like the idea lab and the learning trader.
// Pure: no database. The only network code is `crawlStore`, with its fetch and sleep injected.
import { type LessonLike, similarity } from "./ideaLab.js";

// ---------- the Store API ----------

export const STORE_API = "https://api.apify.com/v2/store";
/** Identifies us to Apify (no personal data): what we are and why we read the Store. */
export const USER_AGENT = "ai-agency-brain-datawinkel/1.0 (weekly market study of the public Apify Store; read only)";

/** One Actor as we keep it: the numbers that matter, no pictures or README. */
export interface StoreActor {
  id: string;
  username: string;
  name: string;
  title: string;
  description: string;
  categories: string[];
  pricingModel: string;
  /** USD per unit of the primary event (FREE-tier list price), or per month for a flat price; null when free. */
  priceUsd: number | null;
  /** result | event | month | null */
  priceUnit: string | null;
  users7d: number;
  users30d: number;
  users90d: number;
  totalUsers: number;
  totalRuns: number;
  rating: number | null;
  reviews: number;
  verified: boolean;
  url: string;
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);

/**
 * The price a new buyer sees: for pay-per-event the primary event (else the first recurring one), FREE-tier price
 * (the list price; higher tiers get a discount); for a price per dataset item its unit price; for a flat monthly
 * price the monthly fee.
 */
export function primaryPrice(info: unknown): { model: string; usd: number | null; unit: string | null } {
  const p = (info && typeof info === "object" ? info : {}) as Record<string, unknown>;
  const model = typeof p.pricingModel === "string" ? p.pricingModel : "FREE";
  if (model === "PAY_PER_EVENT") {
    const events = ((p.pricingPerEvent as Record<string, unknown> | undefined)?.actorChargeEvents ?? {}) as Record<string, Record<string, unknown>>;
    const list = Object.entries(events);
    const pick = list.find(([, e]) => e.isPrimaryEvent === true) ?? list.find(([k, e]) => e.isOneTimeEvent !== true && k !== "apify-actor-start") ?? list[0];
    if (!pick) return { model, usd: null, unit: null };
    const [key, e] = pick;
    const tiers = e.eventTieredPricingUsd as Record<string, { tieredEventPriceUsd?: number }> | undefined;
    const usd = typeof e.eventPriceUsd === "number" ? e.eventPriceUsd : num(tiers?.FREE?.tieredEventPriceUsd ?? Object.values(tiers ?? {})[0]?.tieredEventPriceUsd) || null;
    return { model, usd, unit: /result|item|dataset/i.test(`${key} ${String(e.eventTitle ?? "")}`) ? "result" : "event" };
  }
  if (model === "PRICE_PER_DATASET_ITEM") return { model, usd: num(p.pricePerUnitUsd) || null, unit: "result" };
  if (model === "FLAT_PRICE_PER_MONTH") return { model, usd: num(p.pricePerUnitUsd) || null, unit: "month" };
  return { model, usd: null, unit: null };
}

/** A raw Store item to our compact form; null when it has no id. */
export function parseStoreItem(raw: unknown): StoreActor | null {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  if (typeof r.id !== "string" || !r.id) return null;
  const s = (r.stats ?? {}) as Record<string, unknown>;
  const price = primaryPrice(r.currentPricingInfo);
  const username = String(r.username ?? "");
  const name = String(r.name ?? "");
  return {
    id: r.id, username, name,
    title: String(r.title ?? name).slice(0, 160),
    description: String(r.description ?? "").slice(0, 400),
    categories: Array.isArray(r.categories) ? r.categories.filter((c): c is string => typeof c === "string").slice(0, 20) : [],
    pricingModel: price.model, priceUsd: price.usd, priceUnit: price.unit,
    users7d: num(s.totalUsers7Days), users30d: num(s.totalUsers30Days), users90d: num(s.totalUsers90Days),
    totalUsers: num(s.totalUsers), totalRuns: num(s.totalRuns),
    rating: typeof s.actorReviewRating === "number" ? Math.round(s.actorReviewRating * 100) / 100 : null,
    reviews: num(s.actorReviewCount),
    verified: r.isVerified === true,
    url: typeof r.url === "string" ? r.url : `https://apify.com/${username}/${name}`,
  };
}

export interface CrawlOptions {
  fetchFn?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  /** Items per page (the API allows up to 1,000). */
  limit?: number;
  /** Polite pause between pages. */
  delayMs?: number;
  /** Stop when a whole page (by popularity) has no Actor with this many monthly users: the dead tail. 0 = read to the end. */
  stopBelowUsers30d?: number;
  maxPages?: number;
  /** Tries per page on 429 or a 5xx. */
  maxRetries?: number;
  search?: string;
  category?: string;
  sortBy?: "popularity" | "newest" | "relevance";
}

export interface CrawlResult { actors: StoreActor[]; total: number | null; pages: number; retries: number; stoppedBecause: string }

/** Seconds (or an HTTP date) from Retry-After, as ms, capped at 2 minutes; the fallback when absent. */
export function retryAfterMs(header: string | null | undefined, fallbackMs: number): number {
  if (!header) return fallbackMs;
  const s = Number(header);
  if (Number.isFinite(s)) return Math.min(120_000, Math.max(0, s * 1000));
  const at = Date.parse(header);
  return Number.isFinite(at) ? Math.min(120_000, Math.max(0, at - Date.now())) : fallbackMs;
}

/**
 * Reads the Store page by page, one request at a time (sorted by popularity, so the dead tail can be skipped), with a
 * pause between pages; a 429 or 5xx waits for Retry-After (or a growing pause) and tries the page again.
 */
export async function crawlStore(o: CrawlOptions = {}): Promise<CrawlResult> {
  const fetchFn = o.fetchFn ?? fetch;
  const sleep = o.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const limit = Math.max(1, Math.min(1000, o.limit ?? 1000));
  const delayMs = o.delayMs ?? 1500;
  const stopBelow = o.stopBelowUsers30d ?? 3;
  const maxPages = o.maxPages ?? 60;
  const maxRetries = o.maxRetries ?? 4;
  const actors: StoreActor[] = [];
  let total: number | null = null;
  let pages = 0;
  let retries = 0;
  for (let offset = 0; pages < maxPages; offset += limit) {
    const q = new URLSearchParams({ limit: String(limit), offset: String(offset), sortBy: o.sortBy ?? "popularity" });
    if (o.search) q.set("search", o.search);
    if (o.category) q.set("category", o.category);
    type Page = { data?: { total?: number; items?: unknown[] } };
    let body = null as Page | null;
    for (let attempt = 0; ; attempt++) {
      const res = await fetchFn(`${STORE_API}?${q}`, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" }, signal: AbortSignal.timeout(60_000) });
      if (res.ok) { body = (await res.json()) as Page; break; }
      if ((res.status === 429 || res.status >= 500) && attempt < maxRetries) {
        retries++;
        await sleep(retryAfterMs(res.headers?.get?.("retry-after"), 5_000 * 2 ** attempt));
        continue;
      }
      throw new Error(`Apify Store antwoordde ${res.status} op pagina ${pages + 1}`);
    }
    pages++;
    const items = body?.data?.items ?? [];
    if (typeof body?.data?.total === "number") total = body.data.total;
    const parsed = items.map(parseStoreItem).filter((a): a is StoreActor => !!a);
    actors.push(...parsed);
    if (items.length < limit) return { actors, total, pages, retries, stoppedBecause: "einde van de Store" };
    if (stopBelow > 0 && !parsed.some((a) => a.users30d >= stopBelow)) return { actors, total, pages, retries, stoppedBecause: `staart: geen Actor met ${stopBelow}+ gebruikers per maand op deze pagina` };
    await sleep(delayMs);
  }
  return { actors, total, pages, retries, stoppedBecause: `maximum van ${maxPages} pagina's` };
}

// ---------- revenue estimate ----------

/** Apify keeps 20%; the developer gets the rest (before compute costs on pay-per-event). */
export const DEV_SHARE = 0.8;
/**
 * Billed results or events per active user per month: low and high case. Calibrated on 15 Dec 2026: the Store's 43,883
 * paid third-party Actors (users30d × list price summed = $7,330) match Apify's stated ~$1.4M monthly payout to
 * developers at ~240 results per monthly user. Many users are on free credit and bring nothing.
 */
export const USAGE = { low: 100, high: 500 } as const;
/** What one monthly user spends at most (USD): expensive per-run events cannot make 7 users worth $50k. */
export const SPEND_CAP = { low: 2, high: 10 } as const;
/** For a flat monthly price: the share of monthly users that pays (the rest is on a trial). */
export const FLAT_PAYING = { low: 0.2, high: 0.6 } as const;
export const REVENUE_FORMULA =
  `schatting: gebruikers per maand × min(${USAGE.low}-${USAGE.high} betaalde resultaten × prijs per resultaat, $${SPEND_CAP.low}-${SPEND_CAP.high}) × ${DEV_SHARE} (Apify houdt 20%); ` +
  `vaste maandprijs: gebruikers × ${FLAT_PAYING.low}-${FLAT_PAYING.high} betalend × prijs × ${DEV_SHARE}. Geen echte omzet: Apify publiceert die niet.`;

/** Estimated monthly payout band for the developer in USD (rounded), with the formula; 0 for free Actors. */
export function revenueBand(a: Pick<StoreActor, "users30d" | "priceUsd" | "priceUnit" | "pricingModel">): { low: number; high: number; formula: string } {
  if (!a.priceUsd || a.pricingModel === "FREE") return { low: 0, high: 0, formula: "gratis Actor: geen inkomsten voor de maker" };
  if (a.priceUnit === "month") {
    return { low: Math.round(a.users30d * FLAT_PAYING.low * a.priceUsd * DEV_SHARE), high: Math.round(a.users30d * FLAT_PAYING.high * a.priceUsd * DEV_SHARE),
      formula: `${a.users30d} × ${FLAT_PAYING.low}-${FLAT_PAYING.high} × $${a.priceUsd}/maand × ${DEV_SHARE}` };
  }
  const lo = Math.min(USAGE.low * a.priceUsd, SPEND_CAP.low);
  const hi = Math.min(USAGE.high * a.priceUsd, SPEND_CAP.high);
  return { low: Math.round(a.users30d * lo * DEV_SHARE), high: Math.round(a.users30d * hi * DEV_SHARE),
    formula: `${a.users30d} × min(${USAGE.low}-${USAGE.high} × $${a.priceUsd}, $${SPEND_CAP.low}-${SPEND_CAP.high}) × ${DEV_SHARE}` };
}

/** Price per 1,000 results in USD (null for free or monthly pricing). */
export const per1000 = (a: Pick<StoreActor, "priceUsd" | "priceUnit">) => (a.priceUsd && a.priceUnit !== "month" ? Math.round(a.priceUsd * 1000 * 100) / 100 : null);

// ---------- snapshots ----------

export interface SnapLike { actorId: string; users30d: number; totalUsers: number; totalRuns: number; takenAt: Date }
export interface Delta { users30dDelta: number; newUsers: number; runs: number; days: number; runsPer30d: number }

/** Change since the previous snapshot of the same Actor (null without one, or when it is not older). */
export function snapshotDelta(cur: SnapLike, prev: SnapLike | null | undefined): Delta | null {
  if (!prev) return null;
  const days = (cur.takenAt.getTime() - prev.takenAt.getTime()) / 86_400_000;
  if (days <= 0) return null;
  const runs = Math.max(0, cur.totalRuns - prev.totalRuns);
  return { users30dDelta: cur.users30d - prev.users30d, newUsers: Math.max(0, cur.totalUsers - prev.totalUsers), runs, days: Math.round(days * 10) / 10, runsPer30d: Math.round((runs * 30) / days) };
}

// ---------- clusters ----------

/**
 * Data sources and data types, first match wins (most specific first), on title + name + description. Kept in code so
 * the numbers never depend on a model; the model only writes the labels and the "why they sell".
 */
export const CLUSTERS: { key: string; label: string; re: RegExp; personal?: boolean; tosHostile?: boolean }[] = [
  { key: "mcp-ai-agents", label: "MCP-servers en AI-agent tools", re: /\bmcp\b|model context protocol|\bai agent tools?\b/i },
  { key: "llm-web-content", label: "Websites naar tekst voor LLM's/RAG", re: /website content crawler|\brag\b|\bllms?\b|markdown|web ?page to text|\bcrawl4ai\b|llms\.txt/i },
  { key: "google-maps", label: "Google Maps (plaatsen, reviews)", re: /google ?maps|google places/i, tosHostile: true },
  { key: "google-search", label: "Google Search / SERP", re: /google search|\bserp\b|google trends|google news|google shopping/i, tosHostile: true },
  { key: "contact-leads", label: "Contacten en leads (e-mails, telefoons)", re: /e-?mail (finder|extractor|scraper)|contact (details|info|scraper)|\bleads?\b|phone numbers?|b2b data/i, personal: true },
  { key: "linkedin", label: "LinkedIn", re: /linkedin/i, personal: true, tosHostile: true },
  { key: "instagram", label: "Instagram", re: /instagram/i, personal: true, tosHostile: true },
  { key: "tiktok", label: "TikTok", re: /tik ?tok/i, personal: true, tosHostile: true },
  { key: "facebook", label: "Facebook", re: /facebook|\bmeta ads\b/i, personal: true, tosHostile: true },
  { key: "x-twitter", label: "X / Twitter", re: /twitter|\btweets?\b|\bx\.com\b/i, personal: true, tosHostile: true },
  { key: "youtube", label: "YouTube", re: /youtube/i, tosHostile: true },
  { key: "reddit", label: "Reddit", re: /reddit/i },
  { key: "threads-bluesky", label: "Threads, Bluesky en andere sociale netwerken", re: /threads|bluesky|pinterest|snapchat|telegram|discord|truth social/i },
  { key: "amazon", label: "Amazon", re: /amazon/i, tosHostile: true },
  { key: "ecommerce", label: "Webwinkels en prijzen (Shopify, Walmart, eBay, ...)", re: /shopify|walmart|ebay|aliexpress|temu|shein|etsy|e-?commerce|product (data|prices?)|price (tracker|monitor)|woocommerce|ikea|zalando/i },
  { key: "jobs", label: "Vacatures (Indeed, Glassdoor, ...)", re: /\bjobs?\b|indeed|glassdoor|vacanc|career|hiring/i },
  { key: "real-estate", label: "Vastgoed (Zillow, Idealista, ...)", re: /zillow|realtor|redfin|idealista|rightmove|immo|real estate|property|properties|apartments?|airbnb/i },
  { key: "travel-hospitality", label: "Reizen (hotels, vluchten, TripAdvisor, Booking)", re: /tripadvisor|booking\.com|\bbooking\b|hotels?|flights?|expedia|skyscanner|kayak|travel|tourism|vrbo|hostel/i },
  { key: "local-business-reviews", label: "Lokale bedrijven en reviews (Yelp, Trustpilot, ...)", re: /yelp|trustpilot|yellow ?pages|reviews?|\bg2\b|capterra|\bbbb\b/i },
  { key: "places-geo-open", label: "Plekken en kaarten uit open data (OSM, Wikipedia, geocoding)", re: /openstreetmap|\bosm\b|overpass|geocod|nominatim|points? of interest|\bpoi\b|wikipedia|wikidata|\bsights?\b|tourist attractions|along (a|the) route|ev charg|gas stations?|campsites?/i },
  { key: "news-content", label: "Nieuws, blogs en artikelen", re: /\bnews\b|articles?|blogs?|rss|press releases?|medium\.com|substack/i },
  { key: "finance-crypto", label: "Financiën, aandelen en crypto", re: /stocks?|finance|financial|crypto|bitcoin|sec edgar|\bedgar\b|earnings|yahoo finance|coin(gecko|marketcap)|forex|tradingview/i },
  { key: "apps-software", label: "App stores en software (Play Store, App Store, G2, Product Hunt)", re: /app store|play store|google play|apple app|product ?hunt|chrome web store|github|npm|hugging ?face/i },
  { key: "public-data-gov", label: "Overheid en open data (aanbestedingen, registers, recalls)", re: /tenders?|procurement|registry|register|government|\bgov\b|recalls?|patents?|court|sanctions|open data|companies house/i },
  { key: "ai-generation", label: "AI-generatie (tekst, beeld, video, audio)", re: /\bai\b.*(generat|video|image|voice|transcri)|text to speech|transcri|\bgpt\b|openai|claude|gemini|midjourney|image generat/i },
  { key: "web-crawling-generic", label: "Algemene web-crawlers en scrapers", re: /web scraper|crawler|sitemap|website|url|screenshot|pdf|html/i },
  { key: "seo-marketing", label: "SEO en marketing-tools", re: /\bseo\b|keywords?|backlinks?|ahrefs|semrush|ads? library|ad spy|marketing/i },
];
export const OTHER_CLUSTER = "other";

/** The cluster of one Actor: the first source rule that matches its title/name, else its description, else "other". */
export function clusterOf(a: Pick<StoreActor, "title" | "name" | "description">): string {
  const head = `${a.title} ${a.name.replace(/-/g, " ")}`;
  for (const c of CLUSTERS) if (c.re.test(head)) return c.key;
  for (const c of CLUSTERS) if (c.re.test(a.description)) return c.key;
  return OTHER_CLUSTER;
}
export const clusterLabel = (key: string) => CLUSTERS.find((c) => c.key === key)?.label ?? (key === OTHER_CLUSTER ? "Overig" : key);

const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Monthly users with traction: an Actor counts as a real competitor from this many users a month. */
export const TRACTION = 50;
/** A "good" Actor: traction, rated 4+ by at least 3 reviewers. */
export const isGood = (a: Pick<StoreActor, "users30d" | "rating" | "reviews">) => a.users30d >= TRACTION && (a.rating ?? 0) >= 4 && a.reviews >= 3;
/** Normal ratio of 30-day to 90-day distinct users for a steady Actor (TikTok and Instagram: ~0.58). */
export const MOMENTUM = { dying: 0.4, growing: 0.7 } as const;
export const FLAG_RULES = {
  crowdedGood: 6,
  crowdedActors: 40,
  crowdedTop3: 0.6,
  openMinUsers: 300,
  openMaxGood: 2,
  dyingMinUsers90d: 200,
} as const;

export type Flag = "crowded" | "open" | "dying" | "growing";

export interface ClusterStats {
  key: string;
  label: string;
  actors: number;
  withTraction: number;
  good: number;
  users30d: number;
  users90d: number;
  /** Share of the cluster's monthly users that the top 3 Actors have (0-1) */
  top3Share: number | null;
  medianUsers30d: number | null;
  topUsers30d: number;
  /** users30d / users90d of the whole cluster; ~0.55 is steady */
  momentum: number | null;
  /** users30d now against the same Actors' users30d in the previous snapshot (-1..), null without history */
  growth: number | null;
  medianPricePer1000: number | null;
  pricingModels: Record<string, number>;
  avgRating: number | null;
  revenueLow: number;
  revenueHigh: number;
  flags: Flag[];
  leaders: { id: string; title: string; username: string; name: string; url: string; users30d: number; totalUsers: number; rating: number | null; reviews: number; pricePer1000: number | null; pricingModel: string; revenueLow: number; revenueHigh: number }[];
}

/** Flags from the computed numbers (see FLAG_RULES). */
export function flagsOf(s: Pick<ClusterStats, "actors" | "good" | "top3Share" | "users30d" | "users90d" | "momentum" | "growth">): Flag[] {
  const out: Flag[] = [];
  if (s.good >= FLAG_RULES.crowdedGood || (s.actors >= FLAG_RULES.crowdedActors && (s.top3Share ?? 0) >= FLAG_RULES.crowdedTop3)) out.push("crowded");
  else if (s.users30d >= FLAG_RULES.openMinUsers && s.good <= FLAG_RULES.openMaxGood) out.push("open");
  const shrinking = s.growth != null ? s.growth <= -0.2 : s.momentum != null && s.momentum < MOMENTUM.dying;
  if (s.users90d >= FLAG_RULES.dyingMinUsers90d && shrinking) out.push("dying");
  else if ((s.growth != null && s.growth >= 0.2) || (s.growth == null && s.momentum != null && s.momentum >= MOMENTUM.growing)) out.push("growing");
  return out;
}

/** Numbers for one group of Actors. `prevUsers` maps actorId -> users30d in the previous snapshot. */
export function groupStats(key: string, label: string, list: StoreActor[], prevUsers?: Map<string, number>): ClusterStats {
  const byUsers = [...list].sort((a, b) => b.users30d - a.users30d);
  const users30d = list.reduce((s, a) => s + a.users30d, 0);
  const users90d = list.reduce((s, a) => s + a.users90d, 0);
  const top3 = byUsers.slice(0, 3).reduce((s, a) => s + a.users30d, 0);
  const prices = list.map(per1000).filter((p): p is number => p != null);
  const models: Record<string, number> = {};
  for (const a of list) models[a.pricingModel] = (models[a.pricingModel] ?? 0) + 1;
  const rated = list.filter((a) => a.rating != null && a.reviews > 0);
  let growth: number | null = null;
  if (prevUsers?.size) {
    const both = list.filter((a) => prevUsers.has(a.id));
    const before = both.reduce((s, a) => s + (prevUsers.get(a.id) ?? 0), 0);
    if (both.length && before > 0) growth = Math.round(((both.reduce((s, a) => s + a.users30d, 0) - before) / before) * 1000) / 1000;
  }
  const rev = list.map(revenueBand);
  const base = {
    key, label, actors: list.length,
    withTraction: list.filter((a) => a.users30d >= TRACTION).length,
    good: list.filter(isGood).length,
    users30d, users90d,
    top3Share: users30d ? Math.round((top3 / users30d) * 1000) / 1000 : null,
    medianUsers30d: median(list.map((a) => a.users30d)),
    topUsers30d: byUsers[0]?.users30d ?? 0,
    momentum: users90d ? Math.round((users30d / users90d) * 1000) / 1000 : null,
    growth,
    medianPricePer1000: median(prices),
    pricingModels: models,
    avgRating: rated.length ? Math.round((rated.reduce((s, a) => s + (a.rating ?? 0) * a.reviews, 0) / rated.reduce((s, a) => s + a.reviews, 0)) * 100) / 100 : null,
    revenueLow: rev.reduce((s, r) => s + r.low, 0),
    revenueHigh: rev.reduce((s, r) => s + r.high, 0),
  };
  return {
    ...base, flags: flagsOf(base),
    leaders: byUsers.slice(0, 5).map((a) => {
      const r = revenueBand(a);
      return { id: a.id, title: a.title, username: a.username, name: a.name, url: a.url, users30d: a.users30d, totalUsers: a.totalUsers, rating: a.rating, reviews: a.reviews, pricePer1000: per1000(a), pricingModel: a.pricingModel, revenueLow: r.low, revenueHigh: r.high };
    }),
  };
}

/** Store categories that are tags of the platform, not of the data. */
const NOT_A_CATEGORY = /^(MULTI_TENANT_SERVER|SERVER_ACTOR|RUN|OTHER)$/;
/** Categories we never suggest for our own Actors (personal data). */
const PERSONAL_CATEGORY = /CONTACT|LEAD|PROFILES|PEOPLE|OUTREACH/;

export interface MarketMap {
  at: string;
  total: number | null;
  read: number;
  users30d: number;
  clusters: ClusterStats[];
  categories: ClusterStats[];
  formula: string;
}

/** The whole map: per data source (our clusters) and per Store category, biggest first. */
export function marketMap(actors: StoreActor[], o: { total?: number | null; prevUsers?: Map<string, number>; now?: Date } = {}): MarketMap {
  const by = new Map<string, StoreActor[]>();
  for (const a of actors) {
    const k = clusterOf(a);
    by.set(k, [...(by.get(k) ?? []), a]);
  }
  const cat = new Map<string, StoreActor[]>();
  for (const a of actors) for (const c of a.categories) if (!NOT_A_CATEGORY.test(c)) cat.set(c, [...(cat.get(c) ?? []), a]);
  const sort = (xs: ClusterStats[]) => xs.sort((a, b) => b.users30d - a.users30d);
  return {
    at: (o.now ?? new Date()).toISOString(),
    total: o.total ?? null,
    read: actors.length,
    users30d: actors.reduce((s, a) => s + a.users30d, 0),
    clusters: sort([...by].map(([k, list]) => groupStats(k, clusterLabel(k), list, o.prevUsers))),
    categories: sort([...cat].map(([k, list]) => groupStats(k, k.toLowerCase().replace(/_/g, " "), list, o.prevUsers))),
    formula: REVENUE_FORMULA,
  };
}

// ---------- candidates and hard gates ----------

/** What we have that a random Actor maker does not: every candidate must lean on one of these. */
export const OUR_ADVANTAGES = [
  "RoamGem travel data: 8,685 checked travel gems with photos and coordinates, and the trip planner pipeline",
  "geometry and joining of open sources (OpenStreetMap, Wikipedia/Wikidata pageviews, OSRM routes) that a raw API call cannot do",
  "24/7 agents that keep an Actor tested and fixed when a source changes",
  "open data with permissive licences (ODbL, CC BY-SA, public-domain government data)",
] as const;

export interface DataConcept {
  title: string;
  /** What a buyer gives and gets, one line */
  oneLiner: string;
  /** The cluster key from the market map this competes in */
  cluster: string;
  /** Where the data comes from (official API or open data) */
  source: string;
  /** The licence or terms that allow automated use */
  terms: string;
  buyer: string;
  /** USD per 1,000 results */
  pricePer1000: number;
  /** What we do that the leaders do not */
  edge: string;
  advantage: string;
  /** Build effort in days */
  buildDays: number;
}

const PERSONAL = /\b(e-?mails?|phone numbers?|contacts?|leads?|people|persons?|profiles?|followers?|employees?|home address|resumes?|cvs?|personal data|users? data)\b/i;
const BYPASS = /\b(login|log in|logged[- ]in|sign[- ]in|cookies?|session tokens?|paywall|captcha|bypass|anti[- ]bot|cloudflare|residential prox\w*|stealth)\b/i;
/** Sites whose terms forbid scraping or that ban accounts for it. */
const TOS_HOSTILE = /\b(linkedin|facebook|instagram|tiktok|twitter|x\.com|amazon|google (maps|search)|zillow|glassdoor|indeed|ticketmaster|airbnb|booking\.com|netflix|spotify)\b/i;
/** Sources that need paid keys or prepaid credits to build or test (Jarne, 15 Dec: skip those). */
const PAID_API = /\b(openai|chatgpt|gpt-?\d|perplexity|sonar api|gemini api|anthropic|claude api|serp ?api|dataforseo|scrapingbee|bright ?data|prepaid|api credits?|paid (api|plan|key))\b/i;
export const MIN_DEMAND_USERS30D = 300;

/**
 * The hard gates before any model sees a candidate (Dutch reasons; empty = passed): legal (no personal data, no
 * login/paywall/captcha bypass, no terms-hostile sites), demand evidence from the Store numbers, not crowded unless the
 * edge is real, no repeat of an earlier candidate or one of our own Actors, a kept hard lesson's pattern.
 */
export function dataGates(c: DataConcept, o: { map: Pick<MarketMap, "clusters">; lessons: LessonLike[]; pastTitles: string[] }): string[] {
  const out: string[] = [];
  const text = `${c.title} · ${c.oneLiner} · ${c.source}`;
  const p = text.match(PERSONAL);
  if (p) out.push(`persoonsgegevens: "${p[0]}"`);
  const b = `${text} · ${c.terms}`.match(BYPASS);
  if (b) out.push(`omzeilt een login, betaalmuur of captcha: "${b[0]}"`);
  const t = `${text} · ${c.terms}`.match(TOS_HOSTILE);
  if (t) out.push(`site met voorwaarden tegen scrapen: "${t[0]}"`);
  const paid = `${text} · ${c.terms}`.match(PAID_API);
  if (paid) out.push(`vraagt een betaalde API of tegoed om te bouwen of te testen: "${paid[0]}"`);
  const rule = CLUSTERS.find((x) => x.key === c.cluster);
  if (rule?.personal) out.push(`cluster met persoonsgegevens (${rule.label})`);
  if (rule?.tosHostile) out.push(`cluster met voorwaarden tegen scrapen (${rule.label})`);
  if (!c.terms.trim() || !/(api|open data|licen[cs]e|odbl|cc[- ]?by|public domain|terms|government|official)/i.test(c.terms)) out.push("geen voorwaarden of licentie die automatisch gebruik toestaan");
  const s = o.map.clusters.find((x) => x.key === c.cluster);
  if (!s) out.push(`onbekend cluster "${c.cluster}" (geen cijfers uit de Store)`);
  else {
    if (s.users30d < MIN_DEMAND_USERS30D) out.push(`te weinig vraag: ${s.users30d} gebruikers per maand in het cluster (minimum ${MIN_DEMAND_USERS30D})`);
    if (s.flags.includes("crowded") && c.edge.trim().split(/\s+/).length < 8) out.push(`druk cluster (${s.good} goede Actors, top 3 = ${Math.round((s.top3Share ?? 0) * 100)}%) zonder duidelijke voorsprong`);
    if (s.flags.includes("dying")) out.push("cluster krimpt");
  }
  if (!(c.pricePer1000 > 0)) out.push("geen prijs");
  if (!c.advantage.trim()) out.push("leunt op geen van onze voordelen");
  const twin = o.pastTitles.find((x) => similarity(x, c.title) >= 0.6);
  if (twin) out.push(`herhaling van "${twin}"`);
  for (const l of o.lessons) {
    if (l.kind !== "hard" || l.status !== "kept" || !l.pattern) continue;
    let re: RegExp | null = null;
    try { re = new RegExp(l.pattern, "i"); } catch { re = null; }
    const hit = re && text.match(re);
    if (hit) out.push(`${l.key}: "${hit[0]}"`);
  }
  return out;
}

// ---------- lessons ----------

/** Hard lessons come from code and are restored at every run; taste lessons start as candidates. */
export const DW_SEED_LESSONS: Omit<LessonLike, "status" | "support" | "against" | "origin">[] = [
  { key: "hard-dw-personal", kind: "hard", polarity: "avoid", rule: "Nooit persoonsgegevens (e-mails, telefoons, profielen, volgers, leads).", pattern: "\\b(e-?mails?|phone numbers?|followers?|leads?|profiles?)\\b", why: "Datawinkel-regel (15 dec): alleen open data, geen persoonsgegevens." },
  { key: "hard-dw-bypass", kind: "hard", polarity: "avoid", rule: "Nooit een login, betaalmuur of captcha omzeilen, geen residentiële proxy's.", pattern: "\\b(login|paywall|captcha|bypass|residential prox\\w*)\\b", why: "Datawinkel-regel (15 dec)." },
  { key: "hard-dw-tos", kind: "hard", polarity: "avoid", rule: "Geen sites waarvan de voorwaarden scrapen verbieden (LinkedIn, Facebook, Instagram, TikTok, X, Amazon, Google Maps/Search, Zillow, ...).", pattern: "\\b(linkedin|facebook|instagram|tiktok|twitter|amazon|google maps|zillow)\\b", why: "Kans op een ban of claim; Jarne: niets met ban-risico." },
  { key: "hard-dw-evidence", kind: "hard", polarity: "prefer", rule: "Alleen bouwen waar de Store-cijfers vraag tonen: gebruikers per maand in het cluster, de leiders met hun cijfers.", pattern: null, why: "Jarne 15 dec: \"eerst uitzoeken wat de topverdieners zijn\"." },
  { key: "hard-dw-approval", kind: "hard", polarity: "prefer", rule: "Bouwen en publiceren mag zonder Jarne zodra het Store-onderzoek het draagt; nooit iets dat betaalde sleutels of tegoed vraagt.", pattern: null, why: "Jarne 22 dec (Autonomy widened): een nieuw idee bouwen mag als het echt geld kan opbrengen; Datawinkel-regel 15 dec." },
  { key: "taste-dw-different-question", kind: "taste", polarity: "prefer", rule: "Een andere vraag op open data (rangschikken, langs een lijn, bronnen samenvoegen) in plaats van nog een wrapper van dezelfde API.", pattern: null, why: "Onderzoek 15 dec: elke open bron heeft al 5-20 wrappers met weinig gebruikers." },
  { key: "taste-dw-brand-source", kind: "taste", polarity: "prefer", rule: "Kopers zoeken op een merknaam of bron (\"Google Maps\", \"Tripadvisor\"): zet de bron en de vraag letterlijk in de titel.", pattern: null, why: "Marktstudie 15 dec: de leiders heten naar hun bron." },
];

export interface DwSignal { key: string; dir: "support" | "against"; rule?: string; polarity?: "avoid" | "prefer"; why: string }

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

/** Jarne's reasons in his words mapped to Datawinkel lessons. */
const DW_FEEDBACK: { re: RegExp; key: string; rule: string; polarity: "avoid" | "prefer" }[] = [
  { re: /druk|crowded|concurrent|te veel (andere|actors)|bestaat al/i, key: "taste-dw-avoid-crowded", rule: "Geen clusters waar al veel goede Actors zijn, ook niet met een kleine voorsprong.", polarity: "avoid" },
  { re: /niemand (zoekt|gebruikt)|geen vraag|wie (koopt|gebruikt)|verkoopt niet/i, key: "taste-dw-more-demand", rule: "Alleen clusters met duidelijk meer vraag (honderden gebruikers per maand bij de leiders).", polarity: "prefer" },
  { re: /te duur|prijs (te )?hoog/i, key: "taste-dw-cheaper", rule: "Prijs onder de mediaan van het cluster.", polarity: "prefer" },
  { re: /te veel werk|te lang|te complex|ingewikkeld|onderhoud/i, key: "taste-dw-small-build", rule: "Bouwbaar in hoogstens 3 dagen en weinig onderhoud (officiële API, stabiele bron).", polarity: "prefer" },
  { re: /reis|travel|roamgem/i, key: "taste-dw-travel", rule: "Jarne kiest graag reisdata die bij RoamGem past.", polarity: "prefer" },
];

/** Signals from Jarne's reason on a Datawinkel proposal. */
export function dwFeedbackSignals(text: string | null | undefined): DwSignal[] {
  const t = (text ?? "").trim();
  if (!t) return [];
  return DW_FEEDBACK.filter((r) => r.re.test(t)).map((r) => ({ key: r.key, dir: "support" as const, rule: r.rule, polarity: r.polarity, why: `Jarne: "${t.slice(0, 120)}"` }));
}

/** A vote on a proposal: yes counts for its cluster, no counts for avoiding it. Later teaches nothing. */
export function dwVoteSignals(vote: string, c: Pick<DataConcept, "cluster"> | null): DwSignal[] {
  if (!c || !["build", "done", "no"].includes(vote)) return [];
  const yes = vote !== "no";
  const label = clusterLabel(c.cluster);
  return [
    { key: `taste-dw-prefer-${slug(c.cluster)}`, dir: yes ? "support" : "against", rule: `Jarne kiest Actors in "${label}".`, polarity: "prefer", why: `stem ${vote}` },
    { key: `taste-dw-avoid-${slug(c.cluster)}`, dir: yes ? "against" : "support", rule: `Jarne zei nee tegen Actors in "${label}".`, polarity: "avoid", why: `stem ${vote}` },
  ];
}

/** After this many weeks live an Actor's numbers count as an outcome. */
export const OUTCOME_WEEKS = 4;
/** An Actor "worked" from this many monthly users. */
export const WORKED_USERS30D = 20;

/** An outcome of one of our Actors: worked (users) or flopped, for its cluster and its price band. */
export function outcomeSignals(o: { slug: string; cluster: string; pricePer1000: number | null; users30d: number; weeksLive: number }): DwSignal[] {
  if (o.weeksLive < OUTCOME_WEEKS) return [];
  const worked = o.users30d >= WORKED_USERS30D;
  const why = `${o.slug}: ${o.users30d} gebruikers per maand na ${o.weeksLive} weken`;
  const out: DwSignal[] = [{ key: `taste-dw-prefer-${slug(o.cluster)}`, dir: worked ? "support" : "against", rule: `Jarne kiest Actors in "${clusterLabel(o.cluster)}".`, polarity: "prefer", why }];
  if (o.pricePer1000 != null) {
    const band = o.pricePer1000 <= 2 ? "low" : o.pricePer1000 <= 5 ? "mid" : "high";
    out.push({ key: `taste-dw-price-${band}`, dir: worked ? "support" : "against", rule: `Prijzen ${band === "low" ? "tot $2" : band === "mid" ? "$2-5" : "boven $5"} per 1.000 resultaten werken bij ons.`, polarity: "prefer", why });
  }
  return out;
}

// ---------- post-mortem: ours against the leaders of our cluster ----------

const STOP = new Set(["the", "and", "for", "with", "from", "any", "api", "data", "scraper", "actor", "get", "your", "all", "by", "of", "to", "in", "on", "a", "an", "&", "-", "|", ":"]);
const titleWords = (s: string) => s.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length >= 3 && !STOP.has(w));

export interface OwnActor { slug: string; title: string; description: string; pricePer1000: number | null; readme: string | null; categories: string[]; isPublic: boolean; users30d: number | null; rating: number | null; reviews: number | null }

export interface PostMortem { slug: string; cluster: string; clusterLabel: string; leaders: ClusterStats["leaders"]; fixes: string[] }

/** Concrete fixes for one of our Actors, from the leaders of its cluster (all computed in code). */
export function postMortem(own: OwnActor, map: Pick<MarketMap, "clusters">, leaderActors: StoreActor[]): PostMortem {
  const cluster = clusterOf({ title: own.title, name: own.slug, description: own.description });
  const s = map.clusters.find((c) => c.key === cluster);
  const fixes: string[] = [];
  if (!own.isPublic) fixes.push("Nog niet publiek in de Store: zonder publicatie vindt niemand hem (stappen op de Datawinkel-pagina).");
  const leaders = leaderActors.filter((a) => clusterOf(a) === cluster).sort((a, b) => b.users30d - a.users30d).slice(0, 5);
  // Title / SEO: words at least two of the top 5 use that our title lacks.
  const ours = new Set(titleWords(`${own.title} ${own.slug.replace(/-/g, " ")}`));
  const counts = new Map<string, number>();
  for (const l of leaders) for (const w of new Set(titleWords(l.title))) counts.set(w, (counts.get(w) ?? 0) + 1);
  const missing = [...counts].filter(([w, n]) => n >= 2 && !ours.has(w)).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([w]) => w);
  if (missing.length) fixes.push(`Titel/SEO: de leiders gebruiken ${missing.map((w) => `"${w}"`).join(", ")}; overweeg die woorden in titel of beschrijving.`);
  if (own.title.length > 60) fixes.push(`Titel is ${own.title.length} tekens; de leiders houden het kort (bron + wat het doet), Store-zoeken toont ongeveer 60.`);
  // Price against the cluster.
  const med = s?.medianPricePer1000 ?? null;
  if (own.pricePer1000 != null && med != null) {
    if (own.pricePer1000 > med * 1.5) fixes.push(`Prijs $${own.pricePer1000} per 1.000 ligt boven de mediaan van het cluster ($${med}): verlaag of toon waarom hij meer waard is.`);
    else if (own.pricePer1000 < med * 0.5) fixes.push(`Prijs $${own.pricePer1000} per 1.000 ligt ver onder de mediaan ($${med}): ruimte om later te verhogen (14 dagen vooraf melden).`);
  }
  // Categories the leaders share.
  const catCount = new Map<string, number>();
  for (const l of leaders) for (const c of l.categories) if (!NOT_A_CATEGORY.test(c) && !PERSONAL_CATEGORY.test(c)) catCount.set(c, (catCount.get(c) ?? 0) + 1);
  const cats = [...catCount].filter(([c, n]) => n >= 2 && !own.categories.includes(c)).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c]) => c);
  if (cats.length) fixes.push(`Categorieën: de leiders staan in ${cats.join(", ")}${own.categories.length ? "" : " (onze categorieën zijn nog niet bekend: kijk in Apify Console)"}.`);
  // README checks.
  const r = own.readme ?? "";
  if (!r) fixes.push("Geen README: de Store-pagina is leeg.");
  else {
    if (!/```(json)?[\s\S]*?\{[\s\S]*?\}[\s\S]*?```/.test(r)) fixes.push("README: voeg een voorbeeld van de uitvoer toe (JSON-blok), kopers willen zien wat ze krijgen.");
    if (!/##+ .*(use case|use it for|who is this for|what can)/i.test(r)) fixes.push("README: een kop met use cases (wie gebruikt het, waarvoor) helpt het zoeken.");
    if (!/mcp|ai agent|claude|chatgpt|langchain|llm/i.test(r)) fixes.push("README: zeg dat het als tool werkt voor AI-agents (Apify MCP-server, LangChain); dat is waar de groei zit.");
    if (!/##+ .*(pric|cost)/i.test(r)) fixes.push("README: een prijsparagraaf met een rekenvoorbeeld (\"1.000 resultaten = $x\").");
    if (!/##+ .*(faq|question|limit)/i.test(r)) fixes.push("README: een FAQ of beperkingen-kop vermindert slechte reviews.");
  }
  if (own.isPublic && (own.users30d ?? 0) > 0 && (own.reviews ?? 0) === 0) fixes.push("Nog geen reviews: antwoord snel op vragen in het Issues-tabblad (Apify telt dat mee); nooit nep-reviews.");
  return { slug: own.slug, cluster, clusterLabel: clusterLabel(cluster), leaders: s?.leaders ?? [], fixes };
}

// ---------- settings ----------

export interface DwSettings { capCents: number; proposalsPerWeek: number; candidates: number }
export const DEFAULT_DW: DwSettings = { capCents: 20, proposalsPerWeek: 2, candidates: 10 };

/** Settings within bounds: never more than €0.50 a day, never more than 2 proposals a week. */
export function dwSettings(raw: Partial<Record<keyof DwSettings, unknown>> | null | undefined): DwSettings {
  const n = (v: unknown, d: number, lo: number, hi: number) => { const x = Number(v); return Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : d; };
  const r = raw ?? {};
  return { capCents: n(r.capCents, DEFAULT_DW.capCents, 0, 50), proposalsPerWeek: n(r.proposalsPerWeek, DEFAULT_DW.proposalsPerWeek, 0, 2), candidates: n(r.candidates, DEFAULT_DW.candidates, 3, 15) };
}
