// The RoamGem growth strategist (Jarne, 15 Dec: "de marketing agent zou nu eigenlijk al dagen en weken bezig moeten zijn
// met wat de perfecte marketingstrategie is om RoamGem te promoten, als we dan ook echt geld gaan uitgeven aan
// advertenties"). Pure parts: the KPIs read from the numbers the Brain already has, the research lenses, the hard rules,
// the living strategy (shape, cleaning, Markdown export) and its seed. No database, no network.
import { realNumbers } from "../dashboard/js/roamgemReal.js";
import { z } from "zod";
import type { KpiDef, SeedLesson } from "./learningLoop.js";
import { normalizeUrl } from "./ideaLab.js";

export const GROWTH_AGENT = "roamgem-growth";
export const GROWTH_BUSINESS = "roadgem";

export const ABOUT =
  "RoamGem (roamgem.com), a road-trip planner for Europe (car, EV, campervan, caravan): the route in seconds, real costs per day (fuel, tolls, " +
  "vignettes, low-emission zones), places to sleep and checked 'gems' on the way. Free plan, Plus (EUR 9/month or 59/year), Trip pass (EUR 4.99), " +
  "affiliate links. Soft launch mid-December 2026, hard launch late January/February 2027. Solo founder, no paid ads yet; content: YouTube Shorts, " +
  "Instagram/Facebook Reels, Pinterest. International, English-first.";

export const GROWTH_KPIS: KpiDef[] = [
  { key: "users_new_7d", label: "Nieuwe gebruikers (7 dagen)", better: "up" },
  { key: "trips_7d", label: "Trips gepland (7 dagen)", better: "up" },
  { key: "plus_members", label: "Plus-leden", better: "up" },
  { key: "affiliate_clicks_7d", label: "Boekingskliks (7 dagen)", better: "up" },
  { key: "yt_views_day", label: "YouTube-views (laatste dag)", better: "up" },
  { key: "yt_avg_view_pct", label: "YouTube: % bekeken (gewogen)", unit: "%", better: "up" },
  { key: "yt_shorts_feed_pct", label: "YouTube: % views uit de Shorts-feed", unit: "%", better: "up" },
  { key: "yt_subscribers", label: "YouTube-abonnees", better: "up" },
  { key: "ig_views_day", label: "Instagram-views (laatste dag)", better: "up" },
  { key: "social_followers", label: "Volgers Instagram + Facebook", better: "up" },
];

/** One lens a day: competitors, channels and paid benchmarks in turn (all with sources). */
export const GROWTH_LENSES = [
  "How Roadtrippers, Wanderlog, Polarsteps and Komoot acquire users in 2025-2026: channels, content, partnerships, referral loops, user numbers with sources",
  "YouTube Shorts growth for small travel channels in 2026: what hooks, lengths, titles and posting rhythms grow views and subscribers; numbers and case studies",
  "TikTok and Instagram Reels for travel apps 2026: formats that drove app installs or sign-ups, organic reach benchmarks, case studies with numbers",
  "Pinterest for travel planning and road trips 2026: monthly searches, click-through and traffic benchmarks for travel sites, idea pins vs standard pins",
  "Reddit and forum marketing for travel apps without getting banned (r/roadtrip, r/EuropeTravel, r/campervan, r/electricvehicles): case studies and results",
  "SEO for road-trip planners 2026: programmatic route pages, cost-of-driving pages, featured snippets, AI search (ChatGPT, Perplexity) citations; traffic numbers",
  "Partnerships for travel apps: campsite networks, EV charging apps, rental cars, travel creators, newsletters; affiliate and co-marketing deals with numbers",
  "Meta (Facebook/Instagram) ads benchmarks 2026 for travel apps and travel websites: CPM, CPC, CTR, cost per install or sign-up, Europe vs US, with sources",
  "Google Ads and Apple Search Ads benchmarks 2026 for travel and navigation apps: CPC, CPT, CPI, conversion rates, with sources",
  "TikTok ads benchmarks 2026 for travel apps: CPM, CPC, CPI, Spark Ads vs in-feed, minimum budgets, Europe, with sources",
  "Launch playbooks for consumer travel apps 2025-2026: Product Hunt, waitlists, referral programs, press; what moved sign-ups, with numbers",
  "Electric-vehicle and campervan road-trip audiences in Europe 2026: size, where they gather online, what content they share, with sources",
];

/** RoamGem's own hard rules on top of the loop's (no spending, no posting by itself). */
export const GROWTH_HARD_LESSONS: SeedLesson[] = [
  { key: "hard-rg-no-fake", kind: "hard", polarity: "avoid", why: "CLAUDE.md: legaal en eerlijk, geen ban-risico.",
    pattern: "\\b(fake reviews?|nep-?reviews?|buy (followers|views|likes)|(volgers|views|likes) kopen|bot accounts?|sockpuppets?|astroturf\\w*|spam\\w*)\\b",
    rule: "Geen nep-reviews, gekochte volgers of views, nepaccounts of spam (ban-risico)." },
  { key: "hard-rg-no-cold-dm", kind: "hard", polarity: "avoid", why: "Jarne 5 dec: geen saleswerk voor Jarne; ban-risico.",
    pattern: "\\b(mass[- ]?dm|cold[- ]?dm|dm blast|unsolicited (dm|messages?)|cold e-?mail\\w*)\\b",
    rule: "Geen massa-DM's of koude berichten naar mensen; partners alleen via hun officiële zakelijke kanaal, na Jarnes akkoord." },
  { key: "hard-rg-new-platform", kind: "hard", polarity: "prefer", pattern: null, why: "Jarne 22 dec (Autonomy widened): nieuwe accounts mogen als het de beste weg naar geld is.",
    rule: "Een nieuw platform of account (bv. TikTok, Reddit) mag als het de beste weg naar geld is, nooit tegen de regels van dat platform; een stap die Jarnes telefoon, identiteit of betaalkaart vraagt gaat als één lijst naar hem. Advertentieaccounts pas als Jarne een budget geeft." },
  { key: "hard-rg-international", kind: "hard", polarity: "prefer", pattern: null, why: "Jarne 15 dec: breed en internationaal.",
    rule: "Breed en Engelstalig eerst; lokale kanalen (NL/BE-groepen) alleen als extra, nooit als hoofdstrategie." },
];

// ---------- KPIs from the numbers the Brain already reads ----------

export interface RoutifyStatsLike { users?: { total: number; last7d: number }; trips?: { total: number; last7d: number }; plus?: number; affiliateClicks?: { last7d: number } }
interface YtVideo { views: number; day?: number | null; avgPercent?: number; traffic?: { source: string; views: number; share: number }[] }
export interface YoutubeStatsLike { channels?: { business?: string | null; title?: string; subscribers?: number; list?: YtVideo[] }[] }
interface SocialPostLike { views?: number | null; reach?: number | null; day?: number | null }
export interface SocialStatsLike { pages?: { business: string; instagram?: { followers?: number | null; posts?: SocialPostLike[] } | null; facebook?: { followers?: number | null } | null }[] }

const ROAMGEM_KEYS = new Set(["routify", "roadgem"]);
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);

/** Today's KPI values from RoamGem's stats endpoint, YouTube and Meta (null where a source is missing). */
export function growthMetrics(app: RoutifyStatsLike | null, yt: YoutubeStatsLike | null, social: SocialStatsLike | null): Record<string, number | null> {
  const ch = yt?.channels?.find((c) => ROAMGEM_KEYS.has(c.business ?? "") || /roam\s*gem/i.test(c.title ?? ""));
  const vids = ch?.list ?? [];
  const withPct = vids.filter((v) => typeof v.avgPercent === "number" && v.views > 0);
  const pct = withPct.length ? Math.round((sum(withPct.map((v) => v.avgPercent! * v.views)) / sum(withPct.map((v) => v.views))) * 10) / 10 : null;
  const withTraffic = vids.filter((v) => v.traffic?.length);
  const tv = sum(withTraffic.flatMap((v) => v.traffic!.map((t) => t.views)));
  const shorts = sum(withTraffic.flatMap((v) => v.traffic!.filter((t) => t.source === "SHORTS").map((t) => t.views)));
  const dayVals = vids.map((v) => v.day).filter((d): d is number => typeof d === "number");
  const page = social?.pages?.find((p) => ROAMGEM_KEYS.has(p.business));
  const igDays = (page?.instagram?.posts ?? []).map((p) => p.day).filter((d): d is number => typeof d === "number");
  const followers = [page?.instagram?.followers, page?.facebook?.followers].filter((f): f is number => typeof f === "number");
  // 23 Dec (Jarne: "deze cijfers kloppen toch niet?"): real customers only, never team, test or unattributed own trips.
  const real = app?.users && app?.trips ? realNumbers(app) : null;
  return {
    users_new_7d: real ? real.usersNew7d : app?.users?.last7d ?? null,
    trips_7d: real ? real.trips7d : app?.trips?.last7d ?? null,
    plus_members: real ? real.plusReal : app?.plus ?? null,
    affiliate_clicks_7d: app?.affiliateClicks?.last7d ?? null,
    yt_views_day: ch && dayVals.length ? sum(dayVals) : null,
    yt_avg_view_pct: pct,
    yt_shorts_feed_pct: tv > 0 ? Math.round((shorts / tv) * 1000) / 10 : null,
    yt_subscribers: typeof ch?.subscribers === "number" ? ch.subscribers : null,
    ig_views_day: igDays.length ? sum(igDays) : null,
    social_followers: followers.length ? sum(followers) : null,
  };
}

/** The top RoamGem videos by views, as short lines for prompts (title, views, % watched, Shorts-feed share). */
export function topVideos(yt: YoutubeStatsLike | null, n = 8): string[] {
  const ch = yt?.channels?.find((c) => ROAMGEM_KEYS.has(c.business ?? "") || /roam\s*gem/i.test(c.title ?? ""));
  return [...(ch?.list ?? [])].sort((a, b) => b.views - a.views).slice(0, n).map((v) => {
    const t = v as YtVideo & { title?: string };
    const s = t.traffic?.find((x) => x.source === "SHORTS");
    return `${(t.title ?? "?").slice(0, 70)}: ${t.views} views${typeof t.avgPercent === "number" ? `, ${t.avgPercent}% watched` : ""}${s ? `, Shorts feed ${s.share}%` : ""}`;
  });
}

// ---------- the living strategy ----------

export const BUDGETS = [0, 5, 20] as const;

export const StrategySchema = z.object({
  summary: z.string(),
  audiences: z.array(z.object({ name: z.string(), why: z.string(), where: z.string() })),
  positioning: z.string(),
  channels: z.array(z.object({ name: z.string(), role: z.string(), sharePct: z.number(), kpi: z.string(), why: z.string() })),
  budgets: z.array(z.object({ eurPerDay: z.number(), plan: z.string(), expected: z.string(), measure: z.string() })),
  angles: z.array(z.object({ hook: z.string(), why: z.string() })),
  testPlan: z.array(z.object({ days: z.string(), action: z.string(), metric: z.string() })),
  openQuestions: z.array(z.string()),
  sources: z.array(z.string()),
});
export type Strategy = z.infer<typeof StrategySchema>;

/**
 * A strategy as the model wrote it, made safe: sources only from the evidence bank (or the previous version), exactly the
 * three budget scenarios (€0, €5, €20 a day; a missing one is kept from the previous version), lengths capped.
 */
export function cleanStrategy(s: Strategy, o: { bankUrls: Set<string>; prev?: Strategy | null }): Strategy {
  const cut = (x: string, n: number) => x.trim().slice(0, n);
  const allowed = new Set([...o.bankUrls, ...(o.prev?.sources ?? [])]);
  const sources = [...new Set(s.sources.map((u) => normalizeUrl(u)).filter((u): u is string => !!u && allowed.has(u)))].slice(0, 25);
  const budgets = BUDGETS.map((b) => s.budgets.find((x) => x.eurPerDay === b) ?? o.prev?.budgets.find((x) => x.eurPerDay === b) ?? { eurPerDay: b, plan: "nog niet uitgewerkt", expected: "onbekend", measure: "-" })
    .map((b) => ({ eurPerDay: b.eurPerDay, plan: cut(b.plan, 600), expected: cut(b.expected, 400), measure: cut(b.measure, 300) }));
  const total = s.channels.reduce((a, c) => a + Math.max(0, c.sharePct), 0) || 1;
  return {
    summary: cut(s.summary, 800),
    audiences: s.audiences.slice(0, 6).map((a) => ({ name: cut(a.name, 80), why: cut(a.why, 300), where: cut(a.where, 200) })),
    positioning: cut(s.positioning, 500),
    channels: s.channels.slice(0, 10).map((c) => ({ name: cut(c.name, 60), role: cut(c.role, 200), sharePct: Math.round((Math.max(0, c.sharePct) / total) * 100), kpi: cut(c.kpi, 80), why: cut(c.why, 300) })),
    budgets,
    angles: s.angles.slice(0, 10).map((a) => ({ hook: cut(a.hook, 160), why: cut(a.why, 240) })),
    testPlan: s.testPlan.slice(0, 10).map((t) => ({ days: cut(t.days, 20), action: cut(t.action, 300), metric: cut(t.metric, 80) })),
    openQuestions: s.openQuestions.slice(0, 8).map((q) => cut(q, 200)),
    sources,
  };
}

/** The strategy as Markdown (Dutch headings), for docs/roamgem-growth/STRATEGY.md. */
export function strategyMarkdown(s: Strategy, meta: { version: number; at: string; reason: string; evidence?: { url: string; claim: string; numbers: string | null }[] }): string {
  const L: string[] = [
    "# RoamGem: groeistrategie (levend document)", "",
    `Versie ${meta.version}, ${meta.at.slice(0, 10)} (${meta.reason}). Geschreven door de agent \`roamgem-growth\` (src/agents/roamgemGrowth.ts); elke week opnieuw geëxporteerd. ` +
    "De agent geeft nooit zelf geld uit en post niets: betaalde tests zijn voorstellen met exact budget die Jarne goedkeurt en zelf aanzet.", "",
    "## Samenvatting", "", s.summary, "",
    "## Doelgroepen", "", ...s.audiences.map((a) => `- **${a.name}**: ${a.why} Waar: ${a.where}.`), "",
    "## Positionering", "", s.positioning, "",
    "## Kanaalmix", "", "| Kanaal | Rol | Aandeel | KPI | Waarom |", "|---|---|---|---|---|",
    ...s.channels.map((c) => `| ${c.name} | ${c.role} | ${c.sharePct}% | ${c.kpi} | ${c.why} |`), "",
    "## Budgetscenario's", "", "| Per dag | Plan | Verwacht | Hoe gemeten |", "|---|---|---|---|",
    ...s.budgets.map((b) => `| €${b.eurPerDay} | ${b.plan} | ${b.expected} | ${b.measure} |`), "",
    "## Creatieve invalshoeken", "", ...s.angles.map((a) => `- **${a.hook}**: ${a.why}`), "",
    "## Testplan (2 weken)", "", "| Dagen | Actie | Meten |", "|---|---|---|", ...s.testPlan.map((t) => `| ${t.days} | ${t.action} | ${t.metric} |`), "",
    "## Open vragen", "", ...(s.openQuestions.length ? s.openQuestions.map((q) => `- ${q}`) : ["- geen"]), "",
    "## Bronnen", "", ...(s.sources.length ? s.sources.map((u) => `- ${u}`) : ["- (nog geen)"]),
  ];
  if (meta.evidence?.length) L.push("", "## Bewijsbank (laatste)", "", ...meta.evidence.map((e) => `- ${e.claim}${e.numbers ? ` (${e.numbers})` : ""}: ${e.url}`));
  return `${L.join("\n")}\n`;
}

/**
 * Evidence found while building this agent (15 Dec 2026, web search); the bank starts with these. Vendor numbers are
 * marked as such: they are directions, not facts, until our own test measures them.
 */
export const SEED_EVIDENCE = [
  { url: "https://www.superads.ai/facebook-ads-costs/cost-per-app-install/recreation-and-travel", topic: "Meta CPI",
    claim: "Meta cost per app install for Recreation & Travel apps (all countries) swung from about $29 in July 2025 to about $7 in December 2025 (vendor tool, method unclear).", numbers: "$29.22 -> $7.32 CPI, Meta, 2025" },
  { url: "https://www.singular.net/quarterly-report-2026-q1", topic: "CPI global",
    claim: "Across all app categories, global CPI rose 8.4% to $1.12 and CPM 4.6% to $2.88 in Q1 2026 (Singular; not travel-specific).", numbers: "CPI $1.12, CPM $2.88, global, Q1 2026" },
  { url: "https://news.polarsteps.com/news/20-million-travelers-and-counting-tech-success-story-polarsteps-celebrates-its-fast-growing-community", topic: "Polarsteps",
    claim: "Polarsteps passed 20 million travelers and attributes its growth mainly to the product and word of mouth, not paid marketing; each user invites about five friends to follow a trip.", numbers: "20M travelers; ~5 followers invited per user" },
  { url: "https://news.polarsteps.com/news/polarsteps-in-the-news-in-2025", topic: "Polarsteps",
    claim: "Polarsteps reported strong 2025 growth in France (press coverage), driven by sharing trips with friends and family.", numbers: "+290% French travelers year on year (reported)" },
  { url: "https://www.sojern.com/blog/roadtrips-are-taking-off-tips-for-destination-marketers-to-engage-modern-adventure-seeking-travelers", topic: "market",
    claim: "The global drive-vacation market is projected to grow from $90.44 billion in 2025 to over $138 billion by 2034 (Sojern).", numbers: "$90.44B (2025) -> $138B (2034)" },
] as const;

/** The first strategy, from our own numbers (productions/LEARNINGS.md) and the seed evidence; the agent rewrites it daily. */
export const SEED_STRATEGY: Strategy = {
  summary: "Organisch eerst: RoamGem groeit nu via YouTube Shorts (95% van de views komt uit de Shorts-feed, dus de eerste seconde beslist) en Reels. " +
    "De sterkste formats zijn korte vragen waar iedereen een mening over heeft (\"Do you need a vignette in Norway?\", Famous or hidden?). " +
    "Geld voor advertenties pas na 2 weken meten van de organische basis en alleen als kleine test met exact budget; de concurrent die het best groeit (Polarsteps) groeit via het product en delen, niet via ads.",
  audiences: [
    { name: "Europese roadtrippers met de auto", why: "Grootste groep; hun vragen gaan over kosten, tol en vignetten, precies wat RoamGem uitrekent.", where: "YouTube Shorts, Instagram Reels, Pinterest-zoekopdrachten" },
    { name: "Camper- en caravanreizigers", why: "Lange reizen, plannen veel vooruit, zoeken slaapplekken.", where: "Facebook-groepen, fora, Pinterest" },
    { name: "EV-rijders op lange afstand", why: "Laadstops en kosten per land zijn een echte pijn.", where: "EV-fora, r/electricvehicles, YouTube" },
  ],
  positioning: "AI stelt voor, RoamGem controleert: de echte kosten van je roadtrip per dag en gecontroleerde gems onderweg, in seconden.",
  channels: [
    { name: "YouTube Shorts", role: "Bereik en merk; vraag-hooks", sharePct: 40, kpi: "yt_views_day", why: "95% van onze views komt uit de Shorts-feed; ja/nee-vragen halen 200+ views op dag 1." },
    { name: "Instagram/Facebook Reels", role: "Zelfde video's, tweede publiek", sharePct: 20, kpi: "ig_views_day", why: "De kostenvraag (Garda) won op Instagram." },
    { name: "Pinterest", role: "Zoekverkeer naar routepagina's", sharePct: 15, kpi: "affiliate_clicks_7d", why: "Reisplanning wordt op Pinterest gezocht; pins blijven maanden werken." },
    { name: "SEO-pagina's (routes, kosten per land)", role: "Blijvend verkeer, ook uit AI-zoekmachines", sharePct: 15, kpi: "users_new_7d", why: "Elke kostenvraag is ook een zoekopdracht." },
    { name: "Communities en partners", role: "Eerste gebruikers en feedback", sharePct: 10, kpi: "users_new_7d", why: "Polarsteps groeit via delen; fora en groepen alleen met toestemming van beheerders." },
  ],
  budgets: [
    { eurPerDay: 0, plan: "2 Shorts/Reels per dag (minstens 1 vraag-hook), 3 pins per dag, 2 SEO-pagina's per week, launch-posts volgens docs/roamgem-launch.", expected: "Op basis van dec: 150-300 YouTube-views per Short op dag 1; gebruikers vooral uit eigen netwerk tot de harde lancering.", measure: "yt_views_day, ig_views_day, users_new_7d (scoreboard)" },
    { eurPerDay: 5, plan: "Pas na 2 weken organische basis: de beste Short als Meta-advertentie (Reels-plaatsing) naar de site, 14 dagen, €70 totaal.", expected: "Onzeker: benchmarks voor reis-apps lopen van ±$1 tot ±$29 per installatie; verwacht 5-40 aanmeldingen, de test zelf is het doel.", measure: "Kosten per aanmelding (Meta-rapport + users_new_7d tegen de basislijn)" },
    { eurPerDay: 20, plan: "Alleen als €5/dag een kost per aanmelding onder €2 haalt: verdelen over Meta en Google Search op kosten-zoekwoorden, 14 dagen.", expected: "Lineair naar 4x de €5-resultaten als de kost per aanmelding standhoudt; anders stoppen.", measure: "Kosten per aanmelding en per Plus-lid; stoppen bij >€3 per aanmelding" },
  ],
  angles: [
    { hook: "Do you need a vignette in <land>?", why: "Ja/nee-vraag, beste starter in dec (Noorwegen 237, Zwitserland 204 views)." },
    { hook: "Famous or hidden? <beroemde plek> tegen een plek 5 km verder", why: "280 views op dag 1, iedereen heeft een mening." },
    { hook: "What does a drive to <bestemming> really cost?", why: "Won op Instagram (114 views tegen 3-7)." },
  ],
  testPlan: [
    { days: "1-7", action: "Openingstest: helft van de Shorts opent op het bewegende beeld met de vraag erover, helft op de rode kaart.", metric: "yt_views_day en yt_avg_view_pct per opening" },
    { days: "1-14", action: "Elke dag minstens één ja/nee-vraag over kosten of regels per land.", metric: "yt_views_day" },
    { days: "3-14", action: "3 pins per dag naar routepagina's met de kostenvraag in de titel.", metric: "affiliate_clicks_7d, users_new_7d" },
    { days: "8-14", action: "Voorstel (niet gestart): €5/dag Meta-test met de winnende Short, exact €70.", metric: "kosten per aanmelding" },
  ],
  openQuestions: [
    "Hoeveel van de nieuwe gebruikers komen uit YouTube, Instagram of zoeken? (RoamGem meet nog geen bron per aanmelding)",
    "Wat kost een aanmelding (niet een installatie) voor een reis-webapp in Europa in 2026?",
  ],
  sources: SEED_EVIDENCE.map((e) => normalizeUrl(e.url)!).filter(Boolean),
};
