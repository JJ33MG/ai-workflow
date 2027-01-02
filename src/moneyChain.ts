// Reads the numbers behind lib/moneyChain.ts (visitor to euro, one chain per active business) and lib/topicSignals.ts
// (one topic list for YouTube and SEO). Only stored numbers, no model and no paid call; the sitemap of roamgem.com is
// read once a day. Used by the CEO's briefing and context, GET /api/money-chain and the coaches' prompts.
import { isActiveBusiness } from "./businesses.js";
import { config } from "./config.js";
import { db, getSetting, setSetting, updateSetting } from "./db.js";
import { type BingSnapshot, bingKeyOf } from "./lib/bingWebmaster.js";
import { localDay } from "./lib/experiments.js";
import { readGames } from "./lib/siteMarketing.js";
import { type Chain, type ChainHistory, type ChainInput, HISTORY_KEY, agentLines, buildChain, chainLine, closerOf, compareDay, headline, remember, valuesOf } from "./lib/moneyChain.js";
import { type TopicSignal, topicLines, topicSignals } from "./lib/topicSignals.js";
import { todayFigures } from "./lib/today.js";
import { STATS_KEY } from "./lib/youtubeStats.js";

type Counts = Record<string, number>;
interface Stats {
  channels?: { last7d?: Record<string, { visits?: number; trips?: number }> };
  funnel?: { last7d?: { steps?: Counts } };
}
interface Yt { channels?: { business: string | null; title: string; subscribers?: number; list?: { title: string; views?: number | null; week?: number | null; url?: string; privacy?: string; publishedAt?: string }[] }[] }
const SEARCH = ["google", "bing", "duckduckgo", "ecosia", "yahoo", "chatgpt", "perplexity", "ai-assistant"];
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** The chains of every active business, from what the Brain already stores. */
export async function readChains(now = new Date()): Promise<Chain[]> {
  const week = new Date(now.getTime() - 7 * 86_400_000);
  const [stats, yt, fig, visits, orders, pfMails, pfReplies, sales] = await Promise.all([
    getSetting<Stats>("routify.stats"), getSetting<Yt>(STATS_KEY), todayFigures(now),
    getSetting<unknown>("plotflight.visits"), getSetting<unknown>("plotflight.orders"),
    db.plotMail.count({ where: { sentAt: { gte: week } } }), db.plotProspect.count({ where: { status: "replied" } }),
    db.sale.findMany({ where: { occurredAt: { gte: week } }, select: { agentId: true, amountCents: true } }),
  ]);
  const { visitSummary } = await import("./lib/plotflightVisits.js");
  const { plotflightNumbers } = await import("./lib/siteMarketing.js");
  const pv = visitSummary(visits as never);
  const po = plotflightNumbers(orders, now);
  const { agents } = await import("./agents/index.js");
  const sold = (biz: string) => sales.filter((s) => agents.get(s.agentId)?.businessId === biz).length;
  const ch = stats?.channels?.last7d ?? null;
  const vis = (keys: string[]) => (ch ? keys.reduce((a, k) => a + (ch[k]?.visits ?? 0), 0) : null);
  const f = stats?.funnel?.last7d?.steps ?? {};
  const channel = (biz: string[]) => yt?.channels?.find((c) => c.business && biz.includes(c.business));
  const views = (biz: string[]) => { const c = channel(biz); return c ? (c.list ?? []).reduce((a, v) => a + (v.week ?? 0), 0) : null; };
  const ytChain = (businessId: string, name: string, keys: string[]): ChainInput => ({
    businessId, name, source: "YouTube Shorts-feed", landing: "het kanaal zelf", next: "abonneren en blijven kijken", euro: "advertentiegeld via het YouTube-partnerprogramma (vanaf 1.000 abonnees en 10 miljoen Shorts-weergaven in 90 dagen of 4.000 kijkuren)",
    steps: [{ key: "views", label: "weergaven in 7 dagen", value: views(keys) }, { key: "subs", label: "abonnees", value: channel(keys)?.subscribers ?? null },
      { key: "partner", label: "toegelaten tot het partnerprogramma", value: 0 }],
    fix: { "*": "meer kijktijd en abonnees; los van RoamGem, geen link naar roamgem.com" },
  });
  const games = readGames();
  const inputs: ChainInput[] = [
    { businessId: "roadgem", name: "RoamGem", source: "Meta-reclame, YouTube, Facebook en Instagram, zoekmachines", landing: "een kant-en-klare trip of een kostenpagina op roamgem.com", next: "zelf een trip plannen, betaalmuur, aanbod openen",
      euro: "Trip pass €4,99, Plus €9 per maand, commissie van boekingen",
      steps: [
        { key: "visits", label: "bezoeken", value: ch ? Object.entries(ch).filter(([k]) => k !== "unknown").reduce((a, [, c]) => a + (c.visits ?? 0), 0) : null },
        { key: "trip_view", label: "trippagina geopend", value: num(f.trip_view) }, { key: "stay_10s", label: "bleef 10 seconden", value: num(f.stay_10s) },
        { key: "paywall", label: "betaalmuur gezien", value: num(f.paywall_seen) }, { key: "offer", label: "aanbod geopend", value: num(f.offer_open) },
        { key: "checkout", label: "naar Stripe", value: num(f.checkout_start) }, { key: "paid", label: "betaald", value: num(f.checkout_done) },
      ],
      feeds: [
        { key: "ads", label: "bezoeken via Meta (vooral reclame)", value: vis(["facebook", "instagram"]) }, { key: "youtube", label: "bezoeken via YouTube", value: vis(["youtube"]) },
        { key: "search", label: "bezoeken via zoekmachines en AI", value: vis(SEARCH) },
        { key: "trips", label: "trips van echte bezoekers", value: ch ? Object.entries(ch).filter(([k]) => k !== "unknown").reduce((a, [, c]) => a + (c.trips ?? 0), 0) : null },
      ],
      fix: { checkout: "eerst een eigen trip laten plannen, pas daarna het aanbod; de nieuwe advertentievideo en de planknop staan klaar", "*": "bezoek dat blijft en zelf een trip plant" } },
    { businessId: "plotflight", name: "PlotFlight", source: "Google-reclame, mails aan makelaars, Fiverr en YouTube", landing: "plotflight.com of een voorbeeldpagina van hun eigen perceel", next: "gratis voorbeeld of bestelling aanvragen", euro: "$99 per perceel, $49 per huis",
      steps: [{ key: "visits", label: "bezoeken op de site (geteld sinds 29 dec)", value: pv.ads.visit + pv.other.visit }, { key: "orders", label: "aanvragen (30 dagen)", value: (po.orders_30d ?? 0) + (po.previews_30d ?? 0) }, { key: "paid", label: "betaald (30 dagen)", value: po.paid_orders_30d ?? 0 }],
      feeds: [{ key: "mails", label: "mails aan makelaars (7 dagen)", value: pfMails }, { key: "replies", label: "antwoorden", value: pfReplies }, { key: "youtube", label: "weergaven op YouTube (7 dagen)", value: views(["plotflight"]) }],
      fix: { visits: "meer gerichte bezoekers: 5 nieuwe makelaars per dag met een beeld van hun eigen perceel, Google-reclame, Fiverr", orders: "elke makelaar krijgt meteen een beeld van zijn eigen perceel; zoekwoorden zonder aanvraag stoppen", "*": "aanvragen omzetten in een bestelling" } },
    { businessId: "crash-explainer", name: "Crash Explainer", source: "koude mails aan advocatenkantoren", landing: "crashexplainer.com", next: "antwoorden op de mail", euro: "$390 per video",
      steps: [{ key: "sent", label: "mails verstuurd (7 dagen)", value: fig.crash.sent7d }, { key: "replies", label: "antwoorden (totaal)", value: fig.crash.replies }, { key: "orders", label: "bestellingen (totaal)", value: fig.crash.orders }, { key: "paid", label: "betaald (totaal)", value: fig.crash.paidOrders }],
      fix: { sent: "wacht op het einde van de verzendpauze", replies: "andere openingszin en een voorbeeld van een echt ongeval in de eerste mail; stoppen als 200 mails geen antwoord geven" } },
    { businessId: "apify-store", name: "Datawinkel", source: "zoeken in de Apify Store", landing: "de pagina van de data-robot", next: "de robot starten", euro: "prijs per resultaat (80% voor ons)",
      steps: [{ key: "live", label: "robots live", value: fig.datawinkel?.live ?? null }, { key: "users", label: "gebruikers (30 dagen)", value: fig.datawinkel?.users30d ?? null }, { key: "paid", label: "verkopen (7 dagen)", value: sold("apify-store") }],
      fix: { users: "de tweede robot live (wacht op de lege GitHub-repo) en een titel met de woorden waarop kopers zoeken" } },
    { businessId: "clipping", name: "clipzss", source: "YouTube en Instagram", landing: "de clip zelf", next: "indienen bij Content Rewards binnen 30 minuten", euro: "betaling per 1.000 goedgekeurde weergaven",
      steps: [{ key: "views", label: "weergaven in 7 dagen", value: views(["clipping"]) }, { key: "paid", label: "uitbetalingen (7 dagen)", value: sold("clipping") }],
      fix: { "*": "nieuwe campagnes kiezen: het materiaal is op" } },
    { businessId: "games", name: "Browsergames", source: "CrazyGames", landing: "de spelpagina", next: "spelen", euro: "deel van de advertentie-inkomsten",
      steps: [{ key: "live", label: "spellen live", value: games.filter((g) => g.status === "live").length }, { key: "paid", label: "uitbetalingen (7 dagen)", value: sold("games") }],
      fix: { live: "Nordlight Rally indienen op CrazyGames zodra covers en video's klaar zijn", "*": "wachten op spelers" } },
    ytChain("whatif", "What If", ["whatif"]), ytChain("cartoon-content", "The Sticks", ["cartoon-content", "the-sticks"]), ytChain("black-box-files", "History's Bad Endings", ["black-box-files", "black-box"]),
    // 31 Dec: no figures by API; episodes and listeners are read by hand until a monthly look on Spotify
    { businessId: "slow-lamplighter", name: "The Slow Lamplighter", source: "zoeken op Spotify", landing: "de podcastpagina", next: "blijven luisteren", euro: "betaalde abonnementen op Spotify (vanaf 3 afleveringen, 100 luisteraars en 100 uur in 30 dagen)",
      steps: [{ key: "paid", label: "betaalde abonnementen (7 dagen)", value: sold("slow-lamplighter") }],
      fix: { "*": "aflevering 2 en 3 online; op 28 februari 2027 beslissen of ze blijft" } },
    { businessId: "beleggen", name: "Beleggen", source: "", landing: "", next: "", euro: "", steps: [], fix: {}, noEuro: "verdient zelf niets: zoekt uit, rekent na en adviseert; jij beslist over echt geld" },
  ];
  return inputs.filter((i) => isActiveBusiness(i.businessId)).map(buildChain);
}

/** The shared scoreboard: chains, one answer per business and per agent, the day it is compared with. Stores today's numbers. */
export async function moneyChain(now = new Date()) {
  const chains = await readChains(now);
  const today = localDay(now, config.timezone);
  const h = await updateSetting<ChainHistory>(HISTORY_KEY, (cur) => remember(cur, today, valuesOf(chains)));
  const { agents } = await import("./agents/index.js");
  const list = [...agents.values()].filter((a) => a.businessId && isActiveBusiness(a.businessId)).map((a) => ({ id: a.id, name: a.name, businessId: a.businessId }));
  return {
    at: now.toISOString(), comparedWith: compareDay(h, today), headline: headline(chains, h, today),
    chains: chains.map((c) => ({ ...c, ...closerOf(c, h, today), line: chainLine(c, h, today) })),
    agents: agentLines(chains, list, h, today),
  };
}

// ---------- one topic list for YouTube and SEO ----------

const SLUGS_KEY = "roamgem.costSlugs";
const SITEMAP = "https://roamgem.com/sitemap.xml";

/** The cost pages in roamgem.com's own sitemap, read at most once a day; the last good list when it cannot be read. */
export async function costSlugs(now = new Date(), fetchFn: typeof fetch = fetch): Promise<string[]> {
  const kept = await getSetting<{ at: string; slugs: string[] }>(SLUGS_KEY);
  if (kept && now.getTime() - Date.parse(kept.at) < 20 * 3600_000) return kept.slugs;
  try {
    const r = await fetchFn(SITEMAP, { headers: { "x-rg-internal": "1" }, signal: AbortSignal.timeout(10_000) });
    const slugs = [...new Set([...(await r.text()).matchAll(/\/costs\/([a-z0-9-]+-to-[a-z0-9-]+)</g)].map((m) => m[1]))];
    if (!r.ok || !slugs.length) return kept?.slugs ?? [];
    await setSetting(SLUGS_KEY, { at: now.toISOString(), slugs });
    return slugs;
  } catch { return kept?.slugs ?? []; }
}

export async function readTopics(now = new Date(), fetchFn?: typeof fetch): Promise<TopicSignal[]> {
  const [yt, bing, slugs] = await Promise.all([getSetting<Yt>(STATS_KEY), getSetting<BingSnapshot>(bingKeyOf("roamgem.com")), costSlugs(now, fetchFn)]);
  if (!slugs.length) return []; // without the page list every route would look like a missing page
  const videos = (yt?.channels ?? []).filter((c) => c.business === "roadgem" || c.business === "routify").flatMap((c) => c.list ?? []);
  return topicSignals({ videos: videos.map((v) => ({ title: v.title, views: v.views ?? null, url: v.url, privacy: v.privacy, publishedAt: v.publishedAt })), costSlugs: slugs, queries: bing?.topQueries ?? [] });
}
/** The prompt block; "" for another business or when nothing is open. Never breaks a prompt. */
export const topicBlock = async (businessId: string, now = new Date()): Promise<string> =>
  businessId === "roadgem" ? topicLines(await readTopics(now).catch(() => [])) : "";
