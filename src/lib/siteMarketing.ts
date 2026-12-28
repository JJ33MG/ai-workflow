// Marketing and SEO per business (Jarne, 15 Dec: "alle bedrijvenwebsites moeten gepusht worden op ieder zijn eigen manier
// ... een marketing agent die voor elk bedrijf een marketingstrategie uitschrijft ... en altijd blijft de SEO upgraden").
// Pure parts of the marketing & SEO strategist: one per business with a site or store listing (`site` in
// src/businesses.ts, plus a game once games.json names a public page), its KPIs, research lenses and hard rules, the
// living strategy (shape and cleaning), proposal gates and shaping, the autonomy rule, Jarne's to-do item and the night
// schedule. No database, no network. The agents themselves live in src/agents/siteMarketing.ts.
import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { BUSINESSES, type BusinessDefinition, type SiteDef, isActiveBusiness } from "../businesses.js";
import type { ScheduleEntry } from "../scheduler.js";
import { CRASH_KPIS } from "./crashLearning.js";
import { type LessonLike, normalizeUrl, similarity } from "./ideaLab.js";
import type { KpiDef, SeedLesson } from "./learningLoop.js";
import { GROWTH_KPIS } from "./roamgemGrowth.js";
import { BING_ENV, bingKey } from "./bingWebmaster.js";
import { sameSite } from "./siteAudit.js";

export const MKT_PREFIX = "mkt-";
export const MKT_APPROVAL_KIND = "site_marketing_batch";

export interface SiteBusiness {
  businessId: string; agentId: string; name: string; kind: string; description: string; channels: string[]; site: SiteDef; active: boolean;
}

export interface GameEntry { slug?: string; status?: string; publicUrl?: string }

/** games.json (productions/games), read once at start; a game's public page (e.g. on CrazyGames) is its `publicUrl`. */
export function readGames(root = path.resolve(".")): GameEntry[] {
  try { return JSON.parse(readFileSync(path.join(root, "productions/games/games.json"), "utf8")) as GameEntry[]; } catch { return []; }
}

/**
 * Every business with a site or store listing, in the order of src/businesses.ts. Stopped or parked ones stay in the list
 * (their history stays visible) but are marked inactive; lib/businessGate.ts pauses their agents and skips their jobs.
 */
export function siteBusinesses(list: BusinessDefinition[] = BUSINESSES, games: GameEntry[] = readGames()): SiteBusiness[] {
  const out: SiteBusiness[] = [];
  for (const b of list) {
    let site = b.site;
    if (!site && b.id === "games") {
      const pages = games.map((g) => g.publicUrl ?? "").filter((u) => /^https:\/\//.test(u) && sameSite(u, new URL(u).hostname));
      if (pages.length) site = { kind: "website", url: pages[0], pages };
    }
    if (!site) continue;
    out.push({ businessId: b.id, agentId: `${MKT_PREFIX}${b.id}`, name: b.name, kind: b.kind, description: b.description, channels: b.channels, site, active: (b.status ?? "active") === "active" && isActiveBusiness(b.id) });
  }
  return out;
}

export const hostOf = (s: SiteDef) => { try { return new URL(s.pages?.[0] ?? s.url).hostname; } catch { return ""; } };

// ---------- KPIs ----------

const WEBSITE_KPIS: KpiDef[] = [
  { key: "seo_score", label: "SEO-score (gemiddeld per pagina, 0-100)", better: "up", max: 100 },
  { key: "seo_basics_ok_pct", label: "Pagina's met alle basis in orde", unit: "%", better: "up", max: 100 },
  { key: "seo_broken_links", label: "Kapotte interne links", better: "down" },
  { key: "seo_sitemap_pages", label: "Pagina's in de sitemap", better: "up" },
  { key: "seo_money_link_pct", label: "Pagina's met een link naar de planner/bestelling", unit: "%", better: "up", max: 100 },
  { key: "seo_site_issues", label: "Problemen voor de hele site (robots, sitemap, links)", better: "down" },
  // Real search data (22 Dec): Bing Webmaster Tools, when its key is set (lib/bingWebmaster.ts); no key, no points.
  { key: "bing_clicks_7d", label: "Bing: klikken (7 dagen)", better: "up" },
  { key: "bing_impressions_7d", label: "Bing: vertoningen (7 dagen)", better: "up" },
  { key: "bing_ctr_28d_pct", label: "Bing: klikratio (28 dagen)", unit: "%", better: "up" },
  { key: "bing_avg_position", label: "Bing: gemiddelde positie (lager is beter)", better: "down" },
];
const LISTING_KPIS: KpiDef[] = [
  { key: "seo_score", label: "Listing-score (gemiddeld, 0-100)", better: "up" },
  { key: "seo_basics_ok_pct", label: "Listings met alle basis in orde", unit: "%", better: "up" },
  { key: "seo_keyword_pct", label: "Zoekwoorden van de strategie in titel/README", unit: "%", better: "up" },
  { key: "listings_public", label: "Publieke listings", better: "up" },
  { key: "users_30d", label: "Gebruikers (30 dagen, alle listings)", better: "up" },
  { key: "runs_total", label: "Runs (totaal, alle listings)", better: "up" },
];

/** The business's own numbers, copied from the agent that already measures them (no second source of truth). */
export const NUMBERS_FROM: Record<string, { agentId: string; kpis: KpiDef[] }> = {
  roadgem: { agentId: "roamgem-growth", kpis: GROWTH_KPIS.filter((k) => ["users_new_7d", "trips_7d", "plus_members"].includes(k.key)) },
  "crash-explainer": { agentId: "crash-explainer", kpis: CRASH_KPIS.filter((k) => ["reply_pct_14d", "orders_30d"].includes(k.key)) },
};

/**
 * Visitors and trips per source from RoamGem's own /api/stats `channels` (first touch, last 7 days; the Brain stores the
 * whole answer hourly as setting routify.stats). 22 Dec: the SEO numbers sat at their ceiling (100%, 0 broken links), so
 * the marketer had nothing a test could move; these are the numbers its tests move (search pages, the planner text, the
 * reel captions). Social includes Meta's paid traffic while the ads test runs (utm_medium=paid, same sources).
 */
export const CHANNEL_KPIS: KpiDef[] = [
  { key: "search_visits_7d", label: "Bezoekers via zoekmachines en AI-assistenten (7 dagen, eerste bron)", better: "up" },
  { key: "search_trips_7d", label: "Trips van bezoekers via zoekmachines (7 dagen, eerste bron)", better: "up" },
  { key: "social_visits_7d", label: "Bezoekers via YouTube, Instagram, Facebook, TikTok, Pinterest (7 dagen, eerste bron; incl. reclame)", better: "up" },
  { key: "social_trips_7d", label: "Trips van bezoekers via sociale media (7 dagen, eerste bron)", better: "up" },
  { key: "visit_trip_pct_7d", label: "Bezoek → trip (trips per 100 nieuwe bezoekers, 7 dagen)", unit: "%", better: "up" },
];
const CHANNEL_KPIS_FOR: Record<string, KpiDef[]> = { roadgem: CHANNEL_KPIS };
export const SEARCH_SOURCES = new Set(["google", "bing", "duckduckgo", "ecosia", "yahoo", "ai-assistant", "chatgpt", "perplexity"]);
export const SOCIAL_SOURCES = new Set(["youtube", "instagram", "facebook", "tiktok", "pinterest", "x", "reddit", "linkedin"]);
/** The setting the routify agent stores RoamGem's /api/stats answer in (agents/routify.ts ROUTIFY_STATS_KEY). */
export const ROUTIFY_STATS_SETTING = "routify.stats";

interface ChannelCountsLike { visits?: number; trips?: number }
export interface ChannelStatsLike { generatedAt?: string; channels?: { last7d?: Record<string, ChannelCountsLike> } | null }

/** The channel KPIs from a stored /api/stats answer; all null when it is missing, has no channels or is older than 3 days. */
export function channelMetrics(stats: ChannelStatsLike | null | undefined, now: Date): Record<string, number | null> {
  const none = Object.fromEntries(CHANNEL_KPIS.map((k) => [k.key, null])) as Record<string, number | null>;
  const rows = stats?.channels?.last7d;
  const at = Date.parse(stats?.generatedAt ?? "");
  if (!rows || typeof rows !== "object" || !Number.isFinite(at) || now.getTime() - at > 3 * 86_400_000) return none;
  const sum = (pick: (src: string) => boolean, f: keyof ChannelCountsLike) =>
    Object.entries(rows).filter(([src]) => pick(src)).reduce((a, [, r]) => a + (Number.isFinite(r?.[f]) ? Number(r[f]) : 0), 0);
  const visits = sum(() => true, "visits");
  const trips = sum(() => true, "trips");
  return {
    search_visits_7d: sum((x) => SEARCH_SOURCES.has(x), "visits"),
    search_trips_7d: sum((x) => SEARCH_SOURCES.has(x), "trips"),
    social_visits_7d: sum((x) => SOCIAL_SOURCES.has(x), "visits"),
    social_trips_7d: sum((x) => SOCIAL_SOURCES.has(x), "trips"),
    visit_trip_pct_7d: visits > 0 ? Math.round((trips / visits) * 1000) / 10 : null,
  };
}

/**
 * PlotFlight (site live 25 Dec): no other agent measures it yet, so its numbers come straight from what exists today, the
 * order form's own list (setting plotflight.orders, src/plotflightHost.ts). Nothing here is estimated.
 */
export const PLOTFLIGHT_KPIS: KpiDef[] = [
  { key: "orders_30d", label: "PlotFlight: bestellingen via het formulier (30 dagen, zonder gratis voorproefjes, eigen tests en geweigerde aanvragen)", better: "up" },
  { key: "paid_orders_30d", label: "PlotFlight: betaalde of geleverde bestellingen (30 dagen)", better: "up" },
  { key: "previews_30d", label: "PlotFlight: gratis voorproefjes gevraagd (30 dagen, zonder eigen tests)", better: "up" },
];
/** KPIs a business's marketer measures itself (agents/siteMarketing.ts ownNumbers), next to the ones copied via NUMBERS_FROM. */
export const OWN_KPIS: Record<string, KpiDef[]> = { plotflight: PLOTFLIGHT_KPIS };

/** The setting the order form stores into (src/plotflightHost.ts ORDERS_KEY; a test keeps the two equal). */
export const PLOTFLIGHT_ORDERS_SETTING = "plotflight.orders";
interface PlotOrderLike { package?: unknown; email?: unknown; status?: unknown; at?: unknown }
const OWN_TEST_MAIL = /@example\.com$/i;

/**
 * PlotFlight's numbers from its stored orders: real requests of the last 30 days. Our own end-to-end checks (an example.com
 * address) never count, nor does a request we refused; a free preview is counted apart, never as an order. A missing
 * setting is "no orders yet" (0); anything that is not a list gives no numbers.
 */
export function plotflightNumbers(orders: unknown, now: Date): Record<string, number | null> {
  if (orders != null && !Array.isArray(orders)) return { orders_30d: null, paid_orders_30d: null, previews_30d: null };
  const real = ((orders ?? []) as PlotOrderLike[]).filter((o) => {
    const at = Date.parse(String(o?.at ?? ""));
    return o && Number.isFinite(at) && at <= now.getTime() && now.getTime() - at <= 30 * 86_400_000 && typeof o.email === "string" && !OWN_TEST_MAIL.test(o.email.trim());
  });
  const bought = real.filter((o) => o.package !== "preview" && o.status !== "refused" && o.status !== "test");
  return {
    orders_30d: bought.length,
    paid_orders_30d: bought.filter((o) => o.status === "paid" || o.status === "delivered").length,
    previews_30d: real.filter((o) => o.package === "preview" && o.status !== "test").length,
  };
}

export function kpisFor(s: SiteBusiness): KpiDef[] {
  return s.site.kind === "store-listing" ? LISTING_KPIS
    : [...WEBSITE_KPIS, ...(NUMBERS_FROM[s.businessId]?.kpis ?? []), ...(OWN_KPIS[s.businessId] ?? []), ...(CHANNEL_KPIS_FOR[s.businessId] ?? [])];
}

/** How many measured tests a marketer keeps running at once (Jarne, 22 Dec: "constant zelf aan het experimenteren"). */
export const MKT_KEEP_RUNNING = 3;

/** Where a business's marketer should look for its tests (each on its own metric; the design picks the exact texts). */
export const EXPERIMENT_HINTS: Record<string, string> = {
  roadgem: "Test ideas that fit our numbers (one variable each, each on its own metric): the text right above the planner on https://roamgem.com/plan " +
    "(page_text, metric visit_trip_pct_7d); the wording of the link from the cost pages (https://roamgem.com/costs/...) to /plan (page_text, metric " +
    "search_trips_7d); the first line of the reel captions on Instagram/Facebook/YouTube (caption, metric social_visits_7d). Never a paid test: the paid " +
    "Meta test is run by the separate ads manager within Jarne's €168.",
  plotflight: "Test ideas that fit our numbers (one variable each): the title and first screen of a search page such as https://plotflight.com/land-listing-video " +
    "(title or page_text, metric bing_impressions_7d or bing_clicks_7d once Bing has data); the wording of the link or button from a search page to " +
    "https://plotflight.com/order (page_text, metric orders_30d); the text around the free preview still (page_text, metric previews_30d). Never a paid test, " +
    "never a claim the map data does not prove.",
};

/** RoamGem's marketing strategy is kept by its growth strategist (roamgem-growth); this agent adds the site and SEO work. */
export const SHARED_STRATEGY: Record<string, string> = { roadgem: "roamgem-growth" };

// ---------- what it works on, and what it researches ----------

const ABOUT_EN: Record<string, string> = {
  roadgem: "RoamGem (roamgem.com), a road-trip planner for Europe (car, EV, campervan): route, real costs per day (fuel, tolls, vignettes, low-emission zones), " +
    "places to sleep and checked gems on the way; free plan, Plus and a trip pass, affiliate links. A React site with prerendered SEO pages (route cost pages, " +
    "country pages) in 6 languages. Money pages: /plan (the planner) and /pricing.",
  "crash-explainer": "Crash Explainer (crashexplainer.com): illustrative 2D/3D crash animations for English-speaking personal-injury law firms (US first; UK, " +
    "Ireland, Canada), USD 390 per video in 72 hours, always labelled 'Illustrative animation'. One-page offer site with demos and an order form (#order); " +
    "found through cold e-mail to firms and, this agent's job, through search (accident animation, demonstrative evidence) and legal directories.",
  plotflight: "PlotFlight (plotflight.com, live since 25 Dec 2026): a 3D flyover video of a land parcel or home made without a drone, from official open map data " +
    "(cadastre, lidar elevation, aerial photos), delivered by e-mail within 24 hours together with a one-page fact sheet that names the source of every fact " +
    "(flood zone, buildable part, road frontage, soil, value and tax where public). Buyers: land investors, land and estate agents, private sellers; Texas first, " +
    "other US states and Europe after a check. Prices: land USD 99, home USD 49, listing kit +USD 29, bundles 10 for USD 390 and 25 for USD 790, agency plan USD 149 " +
    "a month; one free watermarked preview still. A static site; money page: /order (the order form, pay only after we confirm we can make it). Honest claims only: " +
    "never drone footage, never a survey, never more than the data proves; no invented reviews.",
  "apify-store": "The Datawinkel: our data robots (Actors) on the Apify Store under waypoint-data, paid per result, built on open data (Wikipedia/Wikidata, " +
    "OpenStreetMap). Buyers (AI builders, travel apps) find them through Store search, Google and AI agents (Apify MCP). This agent's job: each public " +
    "listing's title, description and README (keywords, use cases, example output, pricing) and pages that bring searchers to the listings.",
};

export function aboutFor(s: SiteBusiness): string {
  return `${ABOUT_EN[s.businessId] ?? `${s.name} (${s.site.url}), ${s.kind}: ${s.description}`} International, English-first; never only one small country.`;
}

const WEBSITE_LENSES = [
  "Technical SEO checklist 2026 for small sites: titles, meta descriptions, canonicals, hreflang, structured data, Core Web Vitals; what still moves rankings, with sources",
  "Client-side rendered (React/SPA) sites and SEO in 2026: how Google, Bing and AI crawlers (GPTBot, PerplexityBot) handle JavaScript, prerendering and server rendering, with data",
  "Getting cited by AI search in 2026 (ChatGPT search, Perplexity, Google AI Overviews): what pages get quoted, structured data, llms.txt, with studies and numbers",
  "Internal linking for conversions and rankings 2026: links from content pages to money pages, anchor text, case studies with numbers",
  "Title tag and meta description studies 2025-2026: length, query first, numbers and years in titles, click-through effects with data",
];
const LISTING_LENSES = [
  "Apify Store search ranking 2026: what decides the order (title, description, README, users, ratings, categories), official Apify docs and top publishers' advice",
  "Best-selling Apify Actors 2026: their titles, descriptions and README structure (use cases, example output, pricing table, FAQ), with user numbers",
  "Apify Actors as tools for AI agents 2026 (Apify MCP server, LangChain, OpenAI agents): how buyers find them and what the listings say",
  "Use-case pages and tutorials that bring searchers to data APIs 2026 (blog posts, GitHub examples, dev.to, Medium): traffic and conversion numbers",
  "Pay-per-result pricing on API marketplaces 2026 (Apify, RapidAPI): how price shown on the listing affects trials and users, with data",
];

const BUSINESS_LENSES: Record<string, string[]> = {
  roadgem: [
    "Programmatic SEO for travel 2026: route pages ('X to Y by car'), cost-of-driving pages, country toll and vignette pages; traffic numbers and what Google rewards",
    "Road-trip planner sites and their SEO 2026 (Roadtrippers, Wanderlog, ViaMichelin, Rome2Rio): which page types rank, keywords, traffic estimates with sources",
    "Search demand for road-trip costs in Europe 2026: tolls, vignettes, low-emission zones, fuel cost per route; keyword volumes by country with sources",
    "Pinterest and YouTube as search engines for road trips 2026: pins and videos that send traffic to planners, with numbers",
    "Multilingual SEO 2026: hreflang, ?lang= parameters vs subfolders, translated route pages; what works for small sites, with sources",
  ],
  "crash-explainer": [
    "SEO for 'accident reconstruction animation' and 'demonstrative evidence animation' 2026: who ranks (forensic studios, legal-tech), keyword volumes, with sources",
    "How personal-injury lawyers in the US find vendors online 2026: Google, legal directories (Avvo, Justia, FindLaw, Expert Institute), bar association vendor lists, with sources",
    "Legal vendor directories and expert marketplaces 2026 for demonstrative evidence: listing costs, free listings, what converts, with numbers",
    "Landing pages that convert law firms 2026: demos, prices shown, turnaround, trust signals (confidentiality, labels); B2B conversion benchmarks with sources",
    "Case-type pages for crash animations 2026 (rear-end, intersection, pedestrian, truck crashes): search demand and how competitors structure them",
  ],
  plotflight: [
    "Search demand 2026 for 'land listing video', 'drone video for land', 'vacant land marketing video', 'real estate flyover video': keyword volumes by US state, who ranks, with sources",
    "How land investors and land agents market vacant land online in 2026 (Land.com, LandWatch, Lands of America, Facebook Marketplace, Zillow): what listings with video achieve, with numbers",
    "Drone videography pricing and turnaround for real estate and land in 2026 (per state, FAA Part 107 operators): what sellers pay and wait, with sources",
    "Programmatic SEO for local services 2026: per-state and per-county landing pages that rank without being doorway pages; what Google rewards and penalises, with sources",
    "Landing pages that convert a USD 49-99 one-off service order in 2026: free preview or sample, price shown, money-back promise, order form length; benchmarks with sources",
  ],
  "apify-store": [
    "Search demand 2026 for travel and places data APIs (tourist attractions API, points of interest API, things to do API): keyword volumes and who ranks",
    "README SEO on marketplaces 2026: keyword placement, headings, example JSON, how Apify listings appear in Google, with examples and numbers",
  ],
};

/** 8 to 12 lenses: the kind's own, then the business's (or two built from its definition for a new business). */
export function lensesFor(s: SiteBusiness): string[] {
  const own = BUSINESS_LENSES[s.businessId] ?? [
    `How ${s.kind} businesses like ${s.name} get found through search in 2026: page types that rank, keywords, competitors, with sources`,
    `Where buyers of ${s.kind} look online in 2026 (search, directories, marketplaces, communities) and what converts them, with numbers`,
    `Structured data and rich results 2026 that fit a ${s.kind} site: which schema types show up in Google, with examples`,
  ];
  const base = s.site.kind === "store-listing" ? [...LISTING_LENSES, ...WEBSITE_LENSES.slice(2, 5)] : WEBSITE_LENSES;
  return [...base, ...own].slice(0, 12);
}

// ---------- hard rules ----------

export const MKT_HARD_LESSONS: SeedLesson[] = [
  { key: "hard-mkt-no-link-schemes", kind: "hard", polarity: "avoid", why: "Google spam policies (link schemes); ban-risico.",
    pattern: "\\b(buy(ing)? (back)?links?|(back)?links? kopen|paid links?|pbns?|private blog networks?|link (farms?|exchanges?|schemes?)|comment spam|forum spam|spam\\w*)\\b",
    rule: "Geen gekochte links, linknetwerken (PBN), linkruil of spam in reacties en fora." },
  { key: "hard-mkt-no-tricks", kind: "hard", polarity: "avoid", why: "Google spam policies: cloaking, keyword stuffing, hidden text, doorway pages.",
    pattern: "\\b(cloak\\w*|keyword[- ]stuff\\w*|hidden text|verborgen tekst|doorway pages?|scraped content|auto-?generated spam)\\b",
    rule: "Geen trucs: geen cloaking, keyword stuffing, verborgen tekst of doorway-pagina's; elke pagina helpt de bezoeker echt." },
  { key: "hard-mkt-no-fake", kind: "hard", polarity: "avoid", why: "CLAUDE.md: eerlijk en legaal; ban-risico.",
    pattern: "\\b(fake reviews?|nep-?reviews?|fake (ratings?|testimonials?)|astroturf\\w*|sockpuppets?)\\b",
    rule: "Geen nep-reviews, verzonnen getuigenissen of nepaccounts." },
  { key: "hard-mkt-proposes", kind: "hard", polarity: "prefer", pattern: null, why: "Jarne 15 dec: de agent stelt voor, de werkblokken voeren uit.",
    rule: "De agent stelt voor en een werkblok voert uit; sinds 22 dec mag elke zichtbare wijziging zonder Jarne, als alles perfect werkt (tests, screenshots vóór/na, live-check, meteen terugdraaien bij een fout)." },
  { key: "hard-mkt-new-platform", kind: "hard", polarity: "prefer", pattern: null, why: "Jarne 22 dec: nieuwe accounts mogen als het de beste weg naar geld is.",
    rule: "Een nieuw platform of account mag als het de beste weg naar geld is; een stap die Jarnes telefoon, identiteit of betaalkaart vraagt gaat als één lijst naar hem. Advertentieaccounts pas als Jarne een budget geeft." },
  { key: "hard-mkt-international", kind: "hard", polarity: "prefer", pattern: null, why: "Jarne 15 dec: breed en internationaal.",
    rule: "Breed en Engelstalig eerst; nooit een strategie voor één klein land." },
];

const BUSINESS_HARD: Record<string, SeedLesson[]> = {
  "crash-explainer": [{ key: "hard-mkt-crash-illustrative", kind: "hard", polarity: "avoid", why: "Crash Explainer: altijd 'Illustrative animation', nooit forensisch bewijs.",
    pattern: "\\b(forensic(ally)? accurate|exact reconstruction|expert (witness|testimony)|court[- ]certified|guaranteed? (to win|admissib\\w*|settlement))\\b",
    rule: "Nooit beloven dat een animatie forensisch exact, bewijs of gegarandeerd toelaatbaar is: altijd illustratief, gebouwd uit de feiten van het kantoor." }],
  roadgem: [{ key: "hard-mkt-rg-facts", kind: "hard", polarity: "prefer", pattern: null, why: "RoamGem: prijzen en regels veranderen per jaar.",
    rule: "Prijzen, tolls, vignetten en milieuzones op een pagina altijd met een officiële bron van dit jaar; nooit een cijfer gokken voor een betere titel." },
  // RoamGem traction test (Jarne, 22 Dec: "ik zou €8 per dag nemen"): the paid Meta test runs, but never through this agent.
  { key: "hard-loop-no-spend", kind: "hard", polarity: "avoid", pattern: null, why: "CLAUDE.md, Every agent learns (15 Dec) en RoamGem traction test (Jarne, 22 Dec).",
    rule: "Deze marketingagent geeft nooit zelf geld uit en start, wijzigt of verhoogt nooit een betaalde test of advertentie. De betaalde RoamGem-test (Meta, €8/dag, 21 dagen, €168 totaal, door Jarne goedgekeurd) draait apart via de reclame-agent binnen dat budget; deze agent leest die cijfers en test ernaast alleen organisch (€0)." }],
  // CLAUDE.md, PlotFlight (Jarne, 24 Dec): "never a claim the data does not prove"; the video is made without a drone.
  plotflight: [{ key: "hard-mkt-pf-honest", kind: "hard", polarity: "avoid", why: "PlotFlight: gemaakt uit open kaartdata, zonder drone; nooit meer beloven dan de data bewijst.",
    pattern: "\\b((real|actual|genuine|authentic) drone (footage|video|shots?)|(filmed|shot|flown|captured) (by|with|from) (a |our )?drones?|survey[- ]grade|(licensed|official|legal) (land )?survey|guaranteed? (buildable|sale|to sell|approval|zoning|value))\\b",
    rule: "Nooit beweren dat het echte dronebeelden zijn, een landmeting of opmeting vervangt, of dat een perceel gegarandeerd bebouwbaar is of verkoopt: de video en de fiche zeggen alleen wat de officiële kaartdata bewijst, met de bron per feit." }],
  "apify-store": [{ key: "hard-mkt-dw-honest-data", kind: "hard", polarity: "avoid", why: "Datawinkel: alleen open data, geen persoonsgegevens.",
    pattern: "\\b(personal data|e-?mail addresses|phone numbers|persoonsgegevens|scrape (google|linkedin|instagram))\\b",
    rule: "Een listing belooft alleen wat de Actor echt levert uit open data; nooit persoonsgegevens of gesloten bronnen." }],
};
export const hardLessonsFor = (s: SiteBusiness): SeedLesson[] => [...MKT_HARD_LESSONS, ...(BUSINESS_HARD[s.businessId] ?? [])];

// ---------- the living strategy ----------

export const StrategySchema = z.object({
  summary: z.string(),
  buyers: z.array(z.object({ who: z.string(), need: z.string(), where: z.string() })),
  positioning: z.string(),
  channels: z.array(z.object({ name: z.string(), rank: z.number(), why: z.string(), kpi: z.string() })),
  seo: z.object({ targetQueries: z.array(z.string()), pageIdeas: z.array(z.string()), technical: z.array(z.string()) }),
  nextSteps: z.array(z.string()),
  openQuestions: z.array(z.string()),
  sources: z.array(z.string()),
});
export type MarketingStrategy = z.infer<typeof StrategySchema>;

const cut = (s: string, n: number) => String(s ?? "").trim().slice(0, n);
const list = (xs: string[], n: number, len: number) => xs.map((x) => cut(x, len)).filter(Boolean).slice(0, n);

/** Sane lengths, channels in rank order, KPIs it knows, sources only from the evidence bank. */
export function cleanStrategy(s: MarketingStrategy, o: { bankUrls: Set<string>; kpis: KpiDef[] }): MarketingStrategy {
  const keys = new Set(o.kpis.map((k) => k.key));
  return {
    summary: cut(s.summary, 1200),
    buyers: s.buyers.slice(0, 6).map((b) => ({ who: cut(b.who, 120), need: cut(b.need, 300), where: cut(b.where, 300) })),
    positioning: cut(s.positioning, 600),
    channels: [...s.channels].sort((a, b) => a.rank - b.rank).slice(0, 8).map((c, i) => ({ name: cut(c.name, 80), rank: i + 1, why: cut(c.why, 400), kpi: keys.has(c.kpi) ? c.kpi : "" })),
    seo: { targetQueries: list(s.seo.targetQueries, 15, 100), pageIdeas: list(s.seo.pageIdeas, 12, 200), technical: list(s.seo.technical, 10, 200) },
    nextSteps: list(s.nextSteps, 8, 300),
    openQuestions: list(s.openQuestions, 6, 300),
    sources: [...new Set(s.sources.map((u) => normalizeUrl(u)).filter((u): u is string => !!u && o.bankUrls.has(u)))].slice(0, 20),
  };
}

export const StrategyCriticSchema = z.object({ attack: z.string(), score: z.number(), verdict: z.enum(["pass", "fail"]) });

// ---------- proposals ----------

export const WEBSITE_KINDS = ["title", "meta-description", "h1", "internal-link", "structured-data", "new-page", "content", "technical"] as const;
export const LISTING_KINDS = ["listing-title", "listing-description", "readme", "new-page"] as const;
export const KIND_NL: Record<string, string> = {
  title: "titel", "meta-description": "meta description", h1: "h1", "internal-link": "interne link", "structured-data": "gestructureerde data",
  "new-page": "nieuwe pagina", content: "tekst", technical: "techniek", "listing-title": "listingtitel", "listing-description": "listingbeschrijving", readme: "README",
};

export const CandidateSchema = z.object({ proposals: z.array(z.object({
  kind: z.string(), page: z.string(), current: z.string(), proposed: z.string(), targetQuery: z.string(), why: z.string(), metric: z.string(),
  size: z.enum(["small", "big"]), evidenceUrls: z.array(z.string()), lessonKey: z.string(), lessonRule: z.string(),
})) });
export type Candidate = z.infer<typeof CandidateSchema>["proposals"][number];
export const ProposalCriticSchema = z.object({ reviews: z.array(z.object({ index: z.number(), attack: z.string(), score: z.number(), verdict: z.enum(["pass", "fail"]) })) });
export const CRITIC_MIN = 6;
/** At most this many new proposals per run (twice a week). */
export const PER_RUN = 3;

export type ProposalStatus = "proposed" | "approved" | "rejected" | "done" | "kept" | "dropped";
export interface SiteProposal {
  id: string; agentId: string; businessId: string; kind: string; page: string | null; current: string | null; proposed: string; targetQuery: string | null;
  why: string; metric: string; size: "small" | "big"; evidenceUrls: string[]; lessonKey: string; lessonRule: string; critic: string; score: number;
  autonomy: "after-check" | "jarne"; status: ProposalStatus; createdAt: string; approvalId: string | null; approvedAt: string | null; approvedBy: string | null;
  doneAt: string | null; doneNote: string | null; measuredAt: string | null; baseline: number | null; result: number | null; liftPct: number | null; verdict: string | null;
  /** A proposal made for a running experiment (22 Dec): the experiment measures it, not the retro; done = applied. */
  experimentId?: string | null;
}

const LENGTHS: Record<string, [number, number, string]> = {
  title: [20, 65, "titel moet 20 tot 65 tekens zijn"],
  "listing-title": [20, 70, "listingtitel moet 20 tot 70 tekens zijn"],
  "meta-description": [70, 160, "meta description moet 70 tot 160 tekens zijn"],
  "listing-description": [70, 300, "listingbeschrijving moet 70 tot 300 tekens zijn"],
};

/** Hard gates in code before the critic sees a proposal. */
export function proposalGates(c: Candidate, o: { sb: SiteBusiness; kpis: KpiDef[]; open: { kind: string; page: string | null; proposed: string }[]; lessons: LessonLike[] }): string[] {
  const g: string[] = [];
  const listing = o.sb.site.kind === "store-listing";
  const all = [...WEBSITE_KINDS, ...LISTING_KINDS] as string[];
  if (!all.includes(c.kind)) g.push("onbekende soort voorstel");
  else if (listing && !(LISTING_KINDS as readonly string[]).includes(c.kind)) g.push("past niet bij een store-listing");
  else if (!listing && !(WEBSITE_KINDS as readonly string[]).includes(c.kind)) g.push("past niet bij een website");
  const proposed = c.proposed.trim();
  if (!proposed) g.push("leeg voorstel");
  if (proposed.length > 4000) g.push("voorstel te lang");
  const page = c.page.trim();
  const host = listing ? "apify.com" : hostOf(o.sb.site);
  if (page && !sameSite(page, host)) g.push("pagina niet op de eigen site");
  if (!page && c.kind !== "new-page") g.push("geen pagina");
  if (c.kind === "new-page" && !c.targetQuery.trim()) g.push("nieuwe pagina zonder zoekvraag");
  const len = LENGTHS[c.kind];
  if (len && (proposed.length < len[0] || proposed.length > len[1])) g.push(len[2]);
  if (c.current.trim() && proposed === c.current.trim()) g.push("verandert niets");
  if (!o.kpis.some((k) => k.key === c.metric)) g.push(`onbekende KPI "${c.metric}"`);
  if (o.open.some((p) => p.kind === c.kind && (p.page ?? "") === page && (["title", "meta-description", "h1", "listing-title", "listing-description"].includes(c.kind) || similarity(p.proposed, proposed) >= 0.6))) g.push("lijkt op een open voorstel");
  for (const l of o.lessons) {
    if (l.kind !== "hard" || l.polarity !== "avoid" || !l.pattern || l.status !== "kept") continue;
    let re: RegExp | null = null;
    try { re = new RegExp(l.pattern, "i"); } catch { re = null; }
    if (re?.test(`${c.kind} ${proposed} ${c.why}`)) g.push(`botst met ${l.key}`);
  }
  return g;
}

/**
 * CLAUDE.md, Autonomy widened (Jarne, 22 Dec: visible changes to RoamGem and the other sites may go without him, "perfect,
 * tot in de puntjes"): every proposal on every site and Store listing goes to the work-block queue, where it is executed
 * with full tests, before/after screenshots checked by Claude, a live check and an immediate rollback on any break.
 * "jarne" stays in the type only for proposals stored before 22 Dec that still wait for his tap.
 */
export function autonomyOf(_businessId: string, _c: Pick<Candidate, "kind" | "size">): "after-check" | "jarne" {
  return "after-check";
}

/** A candidate that passed the gates and the critic, as stored. */
export function shapeProposal(c: Candidate, m: { id: string; agentId: string; businessId: string; critic: string; score: number; now: Date; bankUrls: Set<string> }): SiteProposal {
  const autonomy = autonomyOf(m.businessId, c);
  const key = (c.lessonKey.startsWith("taste-") ? c.lessonKey : `taste-${c.lessonKey}`).replace(/[^a-z0-9-]/gi, "-").toLowerCase().slice(0, 60);
  return {
    id: m.id, agentId: m.agentId, businessId: m.businessId, kind: c.kind, page: c.page.trim() || null, current: c.current.trim().slice(0, 2000) || null,
    proposed: c.proposed.trim().slice(0, 4000), targetQuery: c.targetQuery.trim().slice(0, 120) || null, why: c.why.trim().slice(0, 600), metric: c.metric, size: c.size,
    evidenceUrls: [...new Set(c.evidenceUrls.map((u) => normalizeUrl(u)).filter((u): u is string => !!u && m.bankUrls.has(u)))].slice(0, 6),
    lessonKey: key, lessonRule: c.lessonRule.trim().slice(0, 300), critic: m.critic.slice(0, 400), score: m.score, autonomy,
    status: autonomy === "after-check" ? "approved" : "proposed", createdAt: m.now.toISOString(), approvalId: null,
    approvedAt: autonomy === "after-check" ? m.now.toISOString() : null, approvedBy: autonomy === "after-check" ? "autonomie (na controle)" : null,
    doneAt: null, doneNote: null, measuredAt: null, baseline: null, result: null, liftPct: null, verdict: null,
  };
}

// ---------- Jarne's to-do ----------

/** Google Search Console's key (OAuth or a service account: not built) and Bing Webmaster Tools' key (lib/bingWebmaster.ts). */
export const RANKING_ENV = ["GOOGLE_SEARCH_CONSOLE_KEY", ...BING_ENV] as const;
export interface TodoItem { id: string; title: string; detail?: string; section?: string; doc?: string; link?: string; priority?: "dringend" | "deze-week" | "later"; impact?: number }

/** What the Brain last heard from Bing for this site (the stored snapshot, lib/bingWebmaster.ts); null = not asked yet. */
export interface BingState { ok: boolean; error: string | null }
const NOT_IN_BING = /staat niet in Bing Webmaster Tools/;
const BING_HOME = "https://www.bing.com/webmasters";

/**
 * Real ranking data (which searches show the site, clicks, position), one item per website, worded as the step itself
 * (Plain to-do wording, Jarne 22 Dec) and with a level (To-do priority). Derived, so it changes by itself:
 *   no Bing key on Railway          -> set the key (any of BING_ENV; later);
 *   key, but Bing answers that the site is not in that account -> add and verify the site in Bing (deze week: without it
 *     the strategist has no search numbers at all; flow checked 25 Dec on bing.com/webmasters/help/add-and-verify-site);
 *   key and numbers (or not asked yet) -> only Google Search Console is left (OAuth or a service account, not built).
 * The item goes once GOOGLE_SEARCH_CONSOLE_KEY exists.
 */
export async function jarneTodo(businessId: string, env: Record<string, string | undefined> = process.env, list = siteBusinesses(), bingState: BingState | null = null): Promise<TodoItem[]> {
  const s = list.find((x) => x.businessId === businessId);
  if (!s || s.site.kind !== "website" || (env.GOOGLE_SEARCH_CONSOLE_KEY ?? "").trim()) return [];
  const bing = bingKey(env);
  const host = hostOf(s.site);
  const id = `seo-ranking-${businessId}`;
  if (!bing) return [{
    id, section: "marketing", link: BING_HOME,
    title: `Zet de API-sleutel van Bing Webmaster Tools in Railway (service ai-workflow → Variables → ${BING_ENV[0]}), zodat de Brain de zoekposities van ${host} ziet`,
    detail: "De marketing- en SEO-strateeg ziet nu de techniek van de site (titels, links, sitemap), maar niet op welke zoekopdrachten hij verschijnt, " +
      "hoeveel klikken en op welke plaats. Bing Webmaster Tools geeft dat gratis. " +
      `De sleutel maak je op ${BING_HOME} → tandwiel rechtsboven → API access → API Key. Zet hem niet in de chat maar in Railway als ${BING_ENV[0]} ` +
      `(ook ${BING_ENV.slice(1).join(" of ")} wordt gelezen); dan haalt de Brain de cijfers zelf op en verandert deze regel.`,
    // RoamGem's Search Console is its own step (routifyLaunch j-w-gsc); this API key is for later.
    priority: "later", impact: 0,
  }];
  if (bingState && !bingState.ok && NOT_IN_BING.test(bingState.error ?? "")) return [{
    id, section: "marketing", link: BING_HOME,
    title: `Voeg ${host} toe in Bing Webmaster Tools (bing.com/webmasters → Add a site) en stuur Claude het bestand BingSiteAuth.xml (5 min)`,
    detail: `De Bing-sleutel staat al in Railway (${bing.name}), maar ${host} staat nog niet in dat Bing-account; daardoor heeft de marketing- en SEO-strateeg van deze site geen enkel zoekcijfer. ` +
      `Stappen: 1) open ${BING_HOME} en log in met hetzelfde account als de andere sites; 2) klik linksboven op de sitenaam → Add a site, typ https://${host} en klik Add; ` +
      "3) Bing vraagt te bewijzen dat de site van jou is: kies 'XML file', download BingSiteAuth.xml en stuur dat bestand naar Claude (niets geheims); Claude zet het op de site en zegt wanneer je op Verify mag klikken. " +
      "Toont Bing in plaats daarvan 'DNS auto verification' met een login bij je domeinbeheerder, dan mag dat ook: dan is het meteen klaar. " +
      "Bing heeft daarna ongeveer 48 uur nodig voor de eerste cijfers; deze regel verandert vanzelf zodra ze binnenkomen.",
    priority: "deze-week", impact: 1,
  }];
  return [{
    id, section: "marketing", link: "https://search.google.com/search-console/welcome",
    title: `Google Search Console voor ${host} aan de Brain koppelen: zeg ja tegen Claude, dan zoekt hij de stappen uit (Bing loopt al)`,
    detail: `Bing Webmaster Tools: sleutel gevonden als ${bing.name}; de Brain haalt de zoekopdrachten, klikken, vertoningen en posities 3 keer per dag op (Marketing & SEO). ` +
      "Google Search Console vraagt een OAuth-koppeling of een serviceaccount; dat is nog niet gebouwd. Zeg ja, dan zoekt Claude de stappen uit.",
    priority: "later", impact: 0,
  }];
}

// ---------- the night schedule ----------

interface Slot { daily: string; propose: string; retro: string; check?: string }
/**
 * The night slot ("minute hour", Prague) a strategist already has, so a new business never moves the others' hours: the
 * first three since 15 Dec, PlotFlight since 25 Dec. The other jobs fill most of the night (every-5-minute jobs take four
 * of every five minutes), so PlotFlight's are the free ones after RoamGem's. A business not listed here gets the first
 * free minutes by itself (freeSlot); add it here once it has run, so it keeps them.
 */
export const MKT_HOME: Record<string, Slot> = {
  "apify-store": { daily: "3 2", propose: "33 2", retro: "18 3" },
  "crash-explainer": { daily: "8 2", propose: "38 2", retro: "23 3" },
  roadgem: { daily: "13 2", propose: "43 2", retro: "28 3" },
  plotflight: { daily: "48 2", propose: "58 2", retro: "8 3" },
};

function cronField(field: string, lo: number, hi: number): Set<number> {
  const out = new Set<number>();
  for (const part of field.split(",")) {
    const [range, stepS] = part.split("/");
    const step = Math.max(1, Number(stepS) || 1);
    const [a, b] = range === "*" ? [lo, hi] : range.includes("-") ? range.split("-").map(Number) : [Number(range), stepS ? hi : Number(range)];
    for (let x = a; x <= b; x += step) out.add(x === 7 && hi === 6 ? 0 : x);
  }
  return out;
}
const overlap = (a: Set<number>, b: Set<number>) => [...a].some((x) => b.has(x));
/** Would two cron lines ever start in the same minute? (minute, hour and weekday; day of month and month count as "any") */
export function cronClash(a: string, b: string): boolean {
  const [am, ah, , , ad = "*"] = a.trim().split(/\s+/);
  const [bm, bh, , , bd = "*"] = b.trim().split(/\s+/);
  return overlap(cronField(am, 0, 59), cronField(bm, 0, 59)) && overlap(cronField(ah, 0, 23), cronField(bh, 0, 23)) && overlap(cronField(ad, 0, 6), cronField(bd, 0, 6));
}

const minuteOf = (t: string) => t.split(" ")[0];
const checkCron = (t: Slot) => `${t.check ?? minuteOf(t.daily)} 11,17 * * *`;
const slotCrons = (t: Slot) => [`${t.daily} * * *`, `${t.propose} * * 3,6`, `${t.retro} * * 0`, checkCron(t)];
/** Every minute of the night window the strategists may use (02:01-05:29 Prague), in order. */
const NIGHT = [2, 3, 4, 5].flatMap((h) => Array.from({ length: h === 5 ? 29 : 59 }, (_, i) => `${i + 1} ${h}`));

/**
 * A slot for one strategist that starts in no minute another job starts in (`taken`: every other scheduled job plus the
 * strategists placed before it): its home slot while that is still free, else the first free minutes of the night for
 * each of its jobs (the day check at the daily minute when 11:xx and 17:xx are free there, else the first free minute).
 * null only when the night is full.
 */
function freeSlot(taken: string[], home: Slot | undefined, homeOnly = false): Slot | null {
  const free = (cron: string, mine: string[] = []) => [...taken, ...mine].every((o) => !cronClash(cron, o));
  if (home && slotCrons(home).every((c) => free(c))) return home;
  if (homeOnly) return null;
  const minutes = Array.from({ length: 60 }, (_, i) => String(i));
  const dailies = NIGHT.filter((t) => free(`${t} * * *`));
  const daily = dailies.find((t) => free(`${minuteOf(t)} 11,17 * * *`)) ?? dailies[0];
  if (!daily) return null;
  const check = free(`${minuteOf(daily)} 11,17 * * *`) ? undefined : minutes.find((m) => free(`${m} 11,17 * * *`));
  const mine = [`${daily} * * *`];
  const propose = NIGHT.find((t) => free(`${t} * * 3,6`, mine));
  if (propose) mine.push(`${propose} * * 3,6`);
  const retro = NIGHT.find((t) => free(`${t} * * 0`, mine));
  if (!propose || !retro || (check === undefined && !free(`${minuteOf(daily)} 11,17 * * *`))) return null;
  return { daily, propose, retro, ...(check !== undefined ? { check } : {}) };
}

const hm = (s: string) => { const [m, h] = s.split(" "); return `${h.padStart(2, "0")}:${m.padStart(2, "0")}`; };

/**
 * The strategists' jobs, in the order of src/businesses.ts. `others` is every other scheduled job (the scheduler passes
 * them): no strategist's job starts in the same minute as one of those or as another strategist's, however many sites
 * there are. Strategists with a home slot are placed first, so a new business never takes or moves their hours.
 */
export function marketingSchedule(sites: SiteBusiness[] = siteBusinesses(), others: ScheduleEntry[] = []): ScheduleEntry[] {
  const taken = others.map((o) => o.cron);
  const slots = new Map<string, Slot>();
  const place = (s: SiteBusiness, t: Slot | null) => { if (t) { slots.set(s.agentId, t); taken.push(...slotCrons(t)); } };
  // First every home slot that is still free, then the strategists without one (or whose home another job took).
  for (const s of sites) if (MKT_HOME[s.businessId]) place(s, freeSlot(taken, MKT_HOME[s.businessId], true));
  for (const s of sites) if (!slots.has(s.agentId)) place(s, freeSlot(taken, undefined));
  return sites.flatMap((s) => {
    const t = slots.get(s.agentId);
    if (!t) return [];
    return [
      { cron: `${t.daily} * * *`, agentId: s.agentId, type: "mkt_daily", label: `Elke nacht om ${hm(t.daily)}: SEO-check van ${hostOf(s.site)}, KPI's, voorstellen bijwerken, onderzoek met bronnen`, staleAfterMin: 26 * 60 },
      { cron: `${t.propose} * * 3,6`, agentId: s.agentId, type: "mkt_propose", label: `Woensdag en zaterdag om ${hm(t.propose)}: hoogstens ${PER_RUN} verbeteringen voor ${s.name} (criticus eerst), één goedkeuring`, staleAfterMin: 5 * 24 * 60 },
      { cron: `${t.retro} * * 0`, agentId: s.agentId, type: "mkt_retro", label: `Elke zondag om ${hm(t.retro)}: retro van marketing & SEO ${s.name} (meten, lessen, strategie)`, staleAfterMin: 8 * 24 * 60 },
      // Fresh numbers (Jarne, 21 Dec: "minstens 2-3 keer per dag"): the free SEO check and KPIs again by day, no model.
      { cron: checkCron(t), agentId: s.agentId, type: "mkt_check", label: `Dagelijks om ${hm(`${t.check ?? minuteOf(t.daily)} 11`)} en ${hm(`${t.check ?? minuteOf(t.daily)} 17`)}: gratis SEO-check van ${hostOf(s.site)} en de KPI's opnieuw`, staleAfterMin: 13 * 60 },
    ];
  });
}
