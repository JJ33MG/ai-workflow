// Demand gaps (Jarne, 22 Dec: "de ideeën moeten komen uit zoekfuncties: je ziet dat er altijd veel gezocht wordt naar
// bepaalde onderwerpen maar dat er weinig antwoorden of weinig hulp komen, en daaruit een product maken"). Before the
// idea lab generates, it collects what many people search or ask with few or bad answers, from free sources only:
//   Stack Exchange API      questions with no answers, by votes and views (official API, no key below 300 calls a day)
//   Reddit public JSON      recent "is there a tool / how do you" posts in professional subreddits, by upvotes and replies
//   Hacker News (Algolia)   recent Ask HN posts, by points and comments (official public API)
//   Search suggestions      Google and Bing autocomplete for question stems: what people type most (rank of the suggestion)
//   Bing Webmaster          monthly Bing impressions of a suggestion (official API, the key the Brain already has; optional)
//   Wikipedia pageviews     30-day views of the topic's article: how much interest the subject has (official REST API)
// Each gap becomes evidence of kind "demand-gap" in the bank (IdeaEvidence). Pure: parsing, scoring, the prompt lines.
import { type FirstChannel, MAX_MONTHLY_START_EUR, type StartCost, channelText, normalizeUrl, similarity } from "./ideaLab.js";

export { MAX_MONTHLY_START_EUR, type StartCost };

export const DEMAND_SOURCES = ["stackexchange", "reddit", "hn", "google-suggest", "bing-suggest", "bing-keywords", "wikipedia"] as const;
export type DemandSource = (typeof DEMAND_SOURCES)[number];

export const SOURCE_NL: Record<DemandSource, string> = {
  stackexchange: "Stack Exchange", reddit: "Reddit", hn: "Hacker News", "google-suggest": "Google-suggesties",
  "bing-suggest": "Bing-suggesties", "bing-keywords": "Bing-zoekvolume", wikipedia: "Wikipedia-paginaweergaven",
};

/** One thing many people search or ask, with what answers exist now. */
export interface DemandGap {
  source: DemandSource;
  /** The query as typed, or the question's title. */
  query: string;
  /** Where to see it (the question, the post, or the suggestion endpoint's public search page). */
  url: string;
  /** Raw numbers; null when the source does not have them. */
  views: number | null;
  votes: number | null;
  answers: number | null;
  /** Rank of a search suggestion (1 = first) and how many the stem returned. */
  rank: number | null;
  of: number | null;
  /** Monthly search impressions (Bing Webmaster) or 30-day Wikipedia views of the topic, when looked up. */
  searches: number | null;
  pageviews: number | null;
  /** How many other collected questions ask nearly the same (filled by `clusterGaps`). */
  similar: number;
  /** Where it was asked or the stem it came from (site, subreddit, seed). */
  topic: string;
  askedAt: string | null;
}

// ---------- seeds: where buyers ask, in as many different markets as possible ----------
// Jarne, 23 Dec: "ik heb nooit gevraagd om iets met advocaten te doen; het mag zo breed mogelijk zijn". Until then these
// lists held Lawyertalk, legaladvice, "how do lawyers", "how to explain to a jury" and "how to prove damage", and since
// every candidate must start from a gap, most candidates became legal. Legal keeps one entry per list at most.

/** Stack Exchange sites where people ask for things that do not exist yet or that nobody answers well. */
export const SE_SITES = [
  "softwarerecs", "opendata", "money", "workplace", "diy", "webapps", "travel", "cooking", "gardening", "pets", "fitness", "parenting",
  "photo", "music", "boardgames", "outdoors", "academia", "expatriates", "freelancing", "law",
] as const;
/** Subreddits where buyers (businesses, creators, hobbyists, families) ask for tools and help. */
export const SUBREDDITS = [
  "smallbusiness", "Entrepreneur", "NewTubers", "podcasting", "Teachers", "homeschool", "HomeImprovement", "Landlord", "gardening",
  "Parenting", "weddingplanning", "dogs", "fitness", "boardgames", "solotravel", "personalfinance", "realtors", "ecommerce",
  "restaurantowners", "photography", "WeAreTheMusicMakers", "HVAC", "logistics", "Construction", "Insurance", "Accounting", "Lawyertalk",
] as const;
/** Stems typed into a search box: the suggestions show what many people search after them. */
export const SUGGEST_SEEDS = [
  "is there a tool that", "is there an app that", "is there software that", "how do youtubers", "how do teachers", "how do small businesses",
  "how do landlords", "how do wedding planners", "how do dog owners", "how do contractors prove", "how do realtors", "how do coaches",
  "how to visualize", "where can i find data on", "api for", "how to show a client", "how to calculate", "animation of how",
  "how do i track my", "generator for",
] as const;
/**
 * Where each buyer market asks (23 Dec, after 80+ candidates in one night cited random unanswered questions from one generic
 * bank: a landscaper idea citing a gas-line question, a pet-sitter idea citing an HN hiring thread). Per market: Stack
 * Exchange sites, subreddits and search stems where THAT market's buyers ask, so the demand research can be targeted per
 * planned market and a gap's market is known. Keys are the market keys of src/lib/ideaDiversity.ts. The general lists
 * above are mapped here too (a test checks every one has a market).
 */
export const MARKET_SOURCES: Record<string, { se: string[]; subs: string[]; seeds: string[] }> = {
  consumers: { se: ["money", "lifehacks", "softwarerecs"], subs: ["personalfinance", "Frugal", "BuyItForLife", "povertyfinance"], seeds: ["is there an app that", "how do i track my", "how to calculate"] },
  creators: { se: ["avp", "video", "writing"], subs: ["NewTubers", "podcasting", "youtubers", "Twitch", "NewsletterWriters"], seeds: ["how do youtubers", "how do podcasters", "how do streamers"] },
  "small-business": { se: ["freelancing", "webapps", "softwarerecs"], subs: ["smallbusiness", "Entrepreneur", "ecommerce", "restaurantowners", "shopify", "EtsySellers"], seeds: ["how do small businesses", "is there software that", "is there a tool that", "how to show a client"] },
  hobbies: { se: ["crafts", "woodworking", "homebrew", "cooking", "gardening"], subs: ["woodworking", "Sourdough", "knitting", "gardening", "Fishing", "modelmakers"], seeds: ["how do hobbyists", "generator for"] },
  education: { se: ["academia", "matheducators", "cseducators", "languagelearning"], subs: ["Teachers", "homeschool", "Professors", "languagelearning", "GradSchool"], seeds: ["how do teachers", "how to visualize", "animation of how"] },
  travel: { se: ["travel", "expatriates", "outdoors"], subs: ["solotravel", "roadtrip", "GoRVing", "expats", "travel"], seeds: ["is there a map of", "how do travelers"] },
  health: { se: ["fitness", "health"], subs: ["fitness", "running", "nutrition", "physicaltherapy"], seeds: ["how do runners", "how do personal trainers"] },
  home: { se: ["diy", "sustainability"], subs: ["HomeImprovement", "Landlord", "DIY", "homeowners", "Renters"], seeds: ["how do landlords", "how do homeowners"] },
  games: { se: ["boardgames", "rpg", "gamedev"], subs: ["boardgames", "DnD", "tabletopgamedesign", "gamedev"], seeds: ["how do game masters", "is there a game that"] },
  pets: { se: ["pets"], subs: ["dogs", "cats", "Dogtraining", "Horses", "Aquariums"], seeds: ["how do dog owners", "how do breeders"] },
  family: { se: ["parenting", "genealogy"], subs: ["Parenting", "weddingplanning", "Genealogy", "beyondthebump"], seeds: ["how do wedding planners", "how do parents"] },
  trades: { se: ["diy", "mechanics", "engineering"], subs: ["HVAC", "Construction", "electricians", "Plumbing", "landscaping", "sweatystartup"], seeds: ["how do contractors prove", "how do plumbers"] },
  "b2b-niche": { se: ["pm", "engineering", "opendata"], subs: ["logistics", "manufacturing", "farming", "EventProduction", "hospitality"], seeds: ["how do event planners", "how do farmers", "where can i find data on"] },
  "real-estate": { se: ["money"], subs: ["realtors", "RealEstate", "PropertyManagement", "AirBnBHosts", "realestateinvesting"], seeds: ["how do realtors", "how do airbnb hosts"] },
  builders: { se: ["softwarerecs", "webapps", "opendata", "datascience"], subs: ["SaaS", "nocode", "webdev", "AI_Agents"], seeds: ["api for", "is there an api for"] },
  sports: { se: ["sports", "bicycles", "chess"], subs: ["bootroom", "Referees", "golf", "tennis", "Coaching"], seeds: ["how do coaches", "how do sports clubs"] },
  arts: { se: ["photo", "music", "graphicdesign"], subs: ["photography", "WeAreTheMusicMakers", "graphic_design", "ArtistLounge"], seeds: ["how do photographers", "how do musicians"] },
  "finance-pro": { se: ["money", "quant"], subs: ["Accounting", "Bookkeeping", "taxpros", "FinancialCareers"], seeds: ["how do accountants", "how do bookkeepers"] },
  nonprofit: { se: ["workplace"], subs: ["nonprofit", "fundraising", "k12sysadmin", "govtech"], seeds: ["how do nonprofits", "how do churches"] },
  insurance: { se: ["money"], subs: ["Insurance", "InsuranceProfessional", "InsuranceAgent"], seeds: ["how do insurance agents", "how do adjusters"] },
  legal: { se: ["law"], subs: ["Lawyertalk"], seeds: [] },
};

/** The markets a topic (a Stack Exchange site, "r/sub", a search stem, "Ask HN") belongs to, from MARKET_SOURCES. */
export function topicMarkets(topic: string | null | undefined): string[] {
  const t = (topic ?? "").trim().toLowerCase().replace(/^r\//, "");
  if (!t) return [];
  if (t === "ask hn") return ["builders"];
  return Object.entries(MARKET_SOURCES).filter(([, s]) => s.se.includes(t) || s.subs.some((x) => x.toLowerCase() === t) || s.seeds.includes(t)).map(([k]) => k);
}

/**
 * What a round's targeted demand research asks (free sources): for the planned markets with the fewest gaps in the bank
 * first, one Stack Exchange site and one subreddit each (rotated by round), at most `maxSe` and `maxSubs` calls a round,
 * so 12 rounds stay well inside Stack Exchange's 300 calls a day without a key.
 */
export function marketDemandTargets(plan: string[], round: number, inBank: Map<string, number>, o: { maxSe?: number; maxSubs?: number; maxSeeds?: number } = {}) {
  const markets = [...new Set(plan)].filter((m) => MARKET_SOURCES[m]).sort((a, b) => (inBank.get(a) ?? 0) - (inBank.get(b) ?? 0));
  const pick = <T>(xs: T[]) => (xs.length ? xs[((round % xs.length) + xs.length) % xs.length] : undefined);
  const se = new Set<string>(), subs = new Set<string>(), seeds = new Set<string>();
  for (const m of markets) {
    const s = MARKET_SOURCES[m];
    const a = pick(s.se), b = pick(s.subs), c = pick(s.seeds);
    if (a && se.size < (o.maxSe ?? 10)) se.add(a);
    if (b && subs.size < (o.maxSubs ?? 10)) subs.add(b);
    if (c && seeds.size < (o.maxSeeds ?? 6)) seeds.add(c);
  }
  return { markets, seSites: [...se], subreddits: [...subs], seeds: [...seeds] };
}

/** Words that make a post a request for help or a tool (Reddit, HN). */
export const ASK_RE = /\?|^(is there|are there|how (do|can|to|would)|what('s| is) the best|looking for|need (a|an|help)|any (tool|software|app|service)|recommend)/i;

/** The next `n` items of a list, rotating by a cursor (each run looks at a new slice). */
export function slice<T>(xs: readonly T[], cursor: number, n: number): T[] {
  if (!xs.length) return [];
  const out: T[] = [];
  for (let i = 0; i < Math.min(n, xs.length); i++) out.push(xs[(((cursor * n + i) % xs.length) + xs.length) % xs.length]);
  return out;
}

// ---------- request URLs ----------

const enc = encodeURIComponent;
const DAY = 86_400_000;
export const demandUrls = {
  stackexchange: (site: string, now: Date) =>
    `https://api.stackexchange.com/2.3/questions/no-answers?order=desc&sort=votes&site=${enc(site)}&pagesize=30&fromdate=${Math.floor((now.getTime() - 365 * DAY) / 1000)}`,
  reddit: (sub: string) =>
    `https://www.reddit.com/r/${enc(sub)}/search.json?q=${enc('"is there a" OR "any tool" OR "how do you" OR "looking for software" OR "how do I"')}&restrict_sr=1&sort=top&t=month&limit=50&raw_json=1`,
  hn: (now: Date) => `https://hn.algolia.com/api/v1/search?tags=ask_hn&hitsPerPage=50&numericFilters=${enc(`created_at_i>${Math.floor((now.getTime() - 60 * DAY) / 1000)},points>4`)}`,
  googleSuggest: (q: string) => `https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&q=${enc(q)}`,
  bingSuggest: (q: string) => `https://api.bing.com/osjson.aspx?market=en-US&query=${enc(q)}`,
  wikiSearch: (term: string) => `https://en.wikipedia.org/w/api.php?action=opensearch&format=json&limit=1&namespace=0&search=${enc(term)}`,
  wikiViews: (title: string, now: Date) => {
    const d = (x: Date) => x.toISOString().slice(0, 10).replace(/-/g, "");
    return `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/${enc(title.replace(/ /g, "_"))}/daily/${d(new Date(now.getTime() - 31 * DAY))}/${d(new Date(now.getTime() - DAY))}`;
  },
  /** The public page a person opens to see a suggestion (the evidence link; never the API endpoint). */
  searchPage: (q: string, engine: "google" | "bing") => engine === "google" ? `https://www.google.com/search?q=${enc(q)}` : `https://www.bing.com/search?q=${enc(q)}`,
};

// ---------- parsers (defensive: a changed format gives [] instead of an error) ----------

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
/** Stack Exchange titles come HTML-escaped. */
export const decodeEntities = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENT[e.toLowerCase()] ?? m);
const n = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : null);
const iso = (secs: unknown) => (Number.isFinite(Number(secs)) && Number(secs) > 0 ? new Date(Number(secs) * 1000).toISOString().slice(0, 10) : null);
const base = (g: Omit<DemandGap, "views" | "votes" | "answers" | "rank" | "of" | "searches" | "pageviews" | "similar"> & Partial<DemandGap>): DemandGap =>
  ({ views: null, votes: null, answers: null, rank: null, of: null, searches: null, pageviews: null, similar: 0, ...g });

export function parseStackExchange(body: unknown, site: string): DemandGap[] {
  const items = (body as { items?: unknown })?.items;
  if (!Array.isArray(items)) return [];
  return items.flatMap((q: Record<string, unknown>) => {
    const title = typeof q.title === "string" ? decodeEntities(q.title).trim() : "";
    const url = typeof q.link === "string" ? q.link : "";
    if (!title || !url || q.is_answered === true) return [];
    return [base({ source: "stackexchange", query: title, url, views: n(q.view_count), votes: n(q.score), answers: n(q.answer_count) ?? 0, topic: site, askedAt: iso(q.creation_date) })];
  });
}

export function parseRedditSearch(body: unknown, sub: string): DemandGap[] {
  const children = (body as { data?: { children?: unknown } })?.data?.children;
  if (!Array.isArray(children)) return [];
  return children.flatMap((c: { data?: Record<string, unknown> }) => {
    const d = c?.data ?? {};
    const title = typeof d.title === "string" ? d.title.trim() : "";
    if (!title || !ASK_RE.test(title) || d.over_18 === true || d.stickied === true) return [];
    const link = typeof d.permalink === "string" ? `https://www.reddit.com${d.permalink}` : "";
    if (!link) return [];
    return [base({ source: "reddit", query: title, url: link, votes: n(d.score), answers: n(d.num_comments), topic: `r/${sub}`, askedAt: iso(d.created_utc) })];
  });
}

export function parseHnAsk(body: unknown): DemandGap[] {
  const hits = (body as { hits?: unknown })?.hits;
  if (!Array.isArray(hits)) return [];
  return hits.flatMap((h: Record<string, unknown>) => {
    const title = typeof h.title === "string" ? h.title.replace(/^ask hn:\s*/i, "").trim() : "";
    if (!title || !ASK_RE.test(title) || !h.objectID) return [];
    return [base({ source: "hn", query: title, url: `https://news.ycombinator.com/item?id=${h.objectID}`, votes: n(h.points), answers: n(h.num_comments), topic: "Ask HN", askedAt: iso(h.created_at_i) })];
  });
}

/** Google (client=firefox) and Bing (osjson) both answer ["stem", ["suggestion", ...], ...]. */
export function parseSuggestions(body: unknown, stem: string, engine: "google" | "bing"): DemandGap[] {
  const list = Array.isArray(body) && Array.isArray(body[1]) ? (body[1] as unknown[]).filter((x): x is string => typeof x === "string" && !!x.trim()) : [];
  const stemLc = stem.trim().toLowerCase();
  const out = list.map((q) => q.trim()).filter((q) => q.toLowerCase() !== stemLc && q.split(/\s+/).length >= 3);
  return out.map((q, i) => base({
    source: engine === "google" ? "google-suggest" : "bing-suggest", query: q, url: demandUrls.searchPage(q, engine),
    rank: i + 1, of: out.length, topic: stem, askedAt: null,
  }));
}

/** Bing Webmaster GetRelatedKeywords: { d: [{ Query, Impressions, BroadImpressions }] } -> query -> impressions. */
export function parseBingKeywords(body: unknown): Map<string, number> {
  const d = (body as { d?: unknown })?.d;
  const out = new Map<string, number>();
  if (!Array.isArray(d)) return out;
  for (const r of d as Record<string, unknown>[]) {
    const q = String(r.Query ?? "").trim().toLowerCase();
    const imp = Math.max(n(r.Impressions) ?? 0, n(r.BroadImpressions) ?? 0);
    if (q) out.set(q, Math.max(out.get(q) ?? 0, imp));
  }
  return out;
}

/** Wikipedia opensearch: ["term", ["Title"], [""], ["https://en.wikipedia.org/wiki/Title"]] -> the title. */
export const parseWikiSearch = (body: unknown): string | null =>
  Array.isArray(body) && Array.isArray(body[1]) && typeof body[1][0] === "string" ? body[1][0] : null;

/** Wikimedia pageviews: { items: [{ views }] } -> the sum. */
export function parseWikiViews(body: unknown): number | null {
  const items = (body as { items?: unknown })?.items;
  if (!Array.isArray(items) || !items.length) return null;
  return items.reduce((a: number, it: { views?: unknown }) => a + (n(it?.views) ?? 0), 0);
}

/** The topic words of a question, for a Wikipedia lookup: drop the "how do I / is there a" part. */
export function topicTerm(q: string): string {
  return q.toLowerCase().replace(/[?!.,:;"()]/g, " ")
    .replace(/\b(is there|are there|an?|the|any|tool|tools|software|app|apps|that|which|how|do|does|can|i|you|we|to|for|of|on|in|with|what|best|way|ways|looking|need|help|recommend\w*|automatically|someone|anyone)\b/g, " ")
    .replace(/\s+/g, " ").trim().split(" ").slice(0, 4).join(" ");
}

// ---------- scoring ----------

const log10 = (x: number | null) => (x && x > 0 ? Math.log10(x + 1) : 0);

/**
 * Demand 0-100: how many people want it. Views and search impressions count most (log scale), then votes, the rank of
 * a suggestion (the first suggestion is typed most), questions asking nearly the same, and topic interest.
 */
export function demandScore(g: DemandGap): number {
  let s = 0;
  s += 12 * log10(g.views);                    // 1,000 views -> 36
  s += 12 * log10(g.searches);                 // 1,000 searches a month -> 36
  s += 10 * log10(g.votes != null && g.votes > 0 ? g.votes : 0); // 100 votes -> 20
  if (g.rank != null && g.of) s += 30 * (1 - (g.rank - 1) / Math.max(g.of, 1)); // first of 8 -> 30
  s += Math.min(20, 6 * g.similar);
  s += 3 * log10(g.pageviews);                 // 100k views -> 15
  return Math.round(Math.max(0, Math.min(100, s)));
}

/**
 * How well it is answered now, 0 (nothing) to 1 (well served). No answers is the best gap; a reply thread counts as
 * partly answered; search suggestions have unknown answers (0.5).
 */
export function answeredness(g: DemandGap): number {
  if (g.answers == null) return 0.5;
  if (g.source === "stackexchange") return g.answers === 0 ? 0 : Math.min(1, 0.3 * g.answers);
  return Math.min(1, g.answers / 25); // Reddit and HN: comments are not answers; 25+ replies = well discussed
}

// ---------- business demand, not pastime questions (25 Dec) ----------
// The Zoekvraag panel's top gaps were puzzling.stackexchange "Raid Shadow Legends" and "Cryptic chess puzzle from video
// game", a gaming achievement and "How safe is rice horchata?": many views, no answer, and nothing anyone would pay for.

/** Stack Exchange sites where a question is a pastime (a riddle, a game walkthrough, fan lore), never a need for a product. */
export const NOISE_SE_SITES = ["puzzling", "gaming", "anime", "scifi", "movies", "literature", "codegolf", "worldbuilding", "mythology", "christianity", "hermeneutics", "judaism", "islam", "buddhism", "philosophy", "politics", "skeptics", "history", "english", "ell", "math", "physics", "chemistry", "biology", "astronomy"] as const;
/** Sites where every question already is a request for a tool or data. */
const TOOL_SE_SITES = ["softwarerecs", "opendata", "webapps", "hardwarerecs"];

/** The Stack Exchange site of a topic or URL ("puzzling", "https://puzzling.stackexchange.com/..."); null otherwise. */
export function seSite(topicOrUrl: string | null | undefined): string | null {
  const t = (topicOrUrl ?? "").trim().toLowerCase();
  const m = t.match(/^https?:\/\/([a-z0-9-]+)\.stackexchange\.com\b/);
  if (m) return m[1];
  return /^[a-z0-9-]+$/.test(t) && !t.startsWith("r/") ? t : null;
}

/** A question from a pastime site: never a demand gap (by where it was asked, or by its URL for rows already in the bank). */
export function isNoiseGap(g: { topic?: string | null; sector?: string | null; url?: string | null; source?: string | null }): boolean {
  const viaUrl = seSite(g.url);
  if (viaUrl && /stackexchange/.test(g.url ?? "")) return (NOISE_SE_SITES as readonly string[]).includes(viaUrl);
  const src = (g.source ?? "").replace(/^demand:/, "");
  if (src && src !== "stackexchange") return false;
  const site = seSite(g.topic ?? g.sector);
  return !!site && (NOISE_SE_SITES as readonly string[]).includes(site);
}

/**
 * The form of a question that asks for help a product could give: a how-to ("how do I", "how to", "how can"), a request
 * ("is there", "where can I find", "looking for", "recommend", "best way to") or a named kind of product (tool, software,
 * app, service, API, data set, calculator, generator). "How safe is rice horchata?" and "Refusal of entry stamp with code b"
 * have none: curiosity questions, which count for half.
 */
export const HELP_RE = /\b(how (to|do|does one|can|should|would) |is there|are there|where (can|do|to) |looking for|recommend\w*|best way|easiest way|any way to|tools?|software|apps?|services?|plugins?|apis?|data ?sets?|database|calculators?|generators?|templates?|automat\w*|alternatives?)\b/i;

/** Does the question ask for help a product could give? Suggestions, Reddit and HN are collected by such stems already. */
export function helpSignal(g: Pick<DemandGap, "source" | "query" | "topic">): boolean {
  if (g.source !== "stackexchange") return true;
  if (TOOL_SE_SITES.includes(g.topic.toLowerCase())) return true;
  return HELP_RE.test(g.query);
}

/** The gap: demand times what is missing; nothing for a pastime site, half for a question without any ask for help. */
export function gapScore(g: DemandGap): number {
  if (isNoiseGap(g)) return 0;
  return Math.round(demandScore(g) * (1 - 0.7 * answeredness(g)) * (helpSignal(g) ? 1 : 0.5));
}

/** How many collected questions ask nearly the same (word overlap), so a repeated question counts as more demand. */
export function clusterGaps(gaps: DemandGap[], at = 0.34): DemandGap[] {
  return gaps.map((g, i) => ({ ...g, similar: gaps.filter((o, j) => j !== i && similarity(o.query, g.query) >= at).length }));
}

const k = (x: number) => (x >= 10_000 ? `${Math.round(x / 1000)}k` : x >= 1000 ? `${(x / 1000).toFixed(1).replace(".0", "")}k` : String(Math.round(x)));

/** The demand signal in words (Dutch, short), e.g. "2,3k weergaven · 14 stemmen · 3 vergelijkbare vragen". */
export function demandText(g: DemandGap): string {
  const parts: string[] = [];
  if (g.rank != null) parts.push(`${SOURCE_NL[g.source]}: #${g.rank} van ${g.of} na "${g.topic}"`);
  if (g.searches != null) parts.push(`${k(g.searches)} Bing-zoekopdrachten/maand`);
  if (g.views != null) parts.push(`${k(g.views)} weergaven`);
  if (g.votes != null && g.source !== "google-suggest" && g.source !== "bing-suggest") parts.push(`${k(g.votes)} ${g.source === "hn" ? "punten" : "stemmen"}`);
  if (g.similar) parts.push(`${g.similar} vergelijkbare vraag${g.similar === 1 ? "" : "en"}`);
  if (g.pageviews != null) parts.push(`onderwerp ${k(g.pageviews)} Wikipedia-weergaven/30 d`);
  return parts.join(" · ") || SOURCE_NL[g.source];
}

/** What answers exist now, in words. */
export function answersText(g: DemandGap): string {
  if (g.answers == null) return "antwoorden onbekend (zoeksuggestie)";
  if (g.source === "stackexchange") return g.answers === 0 ? "nog geen enkel antwoord" : `${g.answers} antwoord(en), geen aanvaard`;
  return g.answers === 0 ? "geen reacties" : `${g.answers} reactie(s), geen kant-en-klare oplossing`;
}

/** The row for the evidence bank (IdeaEvidence, kind "demand-gap"). `amount` holds the demand signal (always a number). */
export interface DemandEvidence {
  url: string; kind: "demand-gap"; what: string; payer: string; amount: string; amountUsd: null; dated: string | null; sector: string;
  demand: string; answers: string; demandScore: number; source: string;
}

export function toEvidence(g: DemandGap): DemandEvidence | null {
  const url = normalizeUrl(g.url);
  if (!url || !g.query.trim()) return null;
  const score = gapScore(g);
  const demand = demandText(g);
  return {
    url, kind: "demand-gap", what: g.query.slice(0, 400), payer: `vraag op ${SOURCE_NL[g.source]} (${g.topic})`.slice(0, 200),
    amount: `vraagscore ${score}/100 · ${demand}`.slice(0, 120), amountUsd: null, dated: g.askedAt, sector: g.topic.slice(0, 60),
    demand: demand.slice(0, 400), answers: answersText(g).slice(0, 200), demandScore: score, source: `demand:${g.source}`,
  };
}

/**
 * The best gaps of one run: unique URLs and questions, a minimum gap score, best first, at most `max`, and at most
 * `perSource` from one source so one noisy source cannot fill the bank.
 */
export function pickGaps(gaps: DemandGap[], o: { known?: Set<string>; min?: number; max?: number; perSource?: number } = {}): DemandGap[] {
  const known = o.known ?? new Set<string>();
  const seenUrl = new Set<string>();
  const seenQ = new Set<string>();
  const per = new Map<string, number>();
  const out: DemandGap[] = [];
  for (const g of [...clusterGaps(gaps)].sort((a, b) => gapScore(b) - gapScore(a))) {
    const url = normalizeUrl(g.url);
    const q = g.query.toLowerCase().replace(/\W+/g, " ").trim();
    if (!url || known.has(url) || seenUrl.has(url) || seenQ.has(q)) continue;
    if (isNoiseGap(g) || gapScore(g) < (o.min ?? 10)) continue;
    if ((per.get(g.source) ?? 0) >= (o.perSource ?? 8)) continue;
    seenUrl.add(url); seenQ.add(q); per.set(g.source, (per.get(g.source) ?? 0) + 1);
    out.push(g);
    if (out.length >= (o.max ?? 30)) break;
  }
  return out;
}

// ---------- prompt lines and pitch blocks ----------

export interface DemandLine { url: string; what: string; demand: string | null; answers: string | null; demandScore: number | null; dated?: string | null; payer?: string }

/** One gap as the generator and the critic see it. */
export const demandLine = (e: DemandLine) =>
  `- ASKED: "${e.what}" | demand: ${e.demand ?? "?"} | answers now: ${e.answers ?? "?"} | score ${e.demandScore ?? "?"}/100 | ${e.url}`;

/** The start cost in one Dutch line. */
export const startCostText = (c: StartCost | null | undefined) =>
  c ? `€${Math.round(c.oneOffEur)} eenmalig + €${Math.round(c.monthlyEur)}/maand vóór de eerste verkoop${c.note ? ` (${c.note})` : ""}` : "onbekend";

/** What an idea stores for the dashboard card: the gaps it starts from and its start cost. */
export interface IdeaDemand {
  gaps: { query: string; demand: string; answers: string; url: string; source: string; score: number | null }[];
  startCost: StartCost | null;
  /** How the first customers are reached and whether that needs our one mailbox (Idea bar widened, 22 Dec). */
  firstChannel?: FirstChannel | null;
}

export function ideaDemand(evidence: (DemandLine & { source?: string })[], startCost: StartCost | null, firstChannel: FirstChannel | null = null): IdeaDemand {
  return {
    gaps: evidence.slice(0, 5).map((e) => ({ query: e.what, demand: e.demand ?? "", answers: e.answers ?? "", url: e.url, source: e.source ?? "", score: e.demandScore ?? null })),
    startCost,
    firstChannel,
  };
}

/** The pitch's first-customer line (Jarne, 22 Dec: our one mailbox, 20 a day, is the bottleneck). */
export const channelSection = (ch: FirstChannel | null | undefined) => `📣 Eerste klanten: ${channelText(ch)}`;

/** The pitch's "Zoekvraag" section (Dutch, plain text), added when the model's body lacks it. */
export function demandSection(d: IdeaDemand): string {
  const lines = d.gaps.map((g) => `• "${g.query}": ${g.demand}; nu: ${g.answers} (${g.url})`);
  return `🔎 Zoekvraag (waar mensen naar zoeken of vragen)\n${lines.join("\n") || "• (geen zoekvraag gevonden)"}\n\n💶 Startkosten: ${startCostText(d.startCost)}\n\n${channelSection(d.firstChannel)}`;
}
