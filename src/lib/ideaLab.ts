// The idea lab (Jarne, 15 Dec): the idea agent thinks like the learning trader. It searches the web for proof of unusual
// things that made money (evidence bank), generates many raw candidates from that proof and our unfair advantages,
// lets a critic and a "Jarne taste" judge attack them, and pitches only the 1-2 that survive. It learns lessons from
// Jarne's votes, his reasons and outcomes (candidate -> kept -> dropped), never loosening the hard rules.
// Pure: no database, no network.
import { isoWeek } from "./economics.js";

/** What we can do that a random founder cannot: every candidate must lean on at least one of these. */
export const UNFAIR_ADVANTAGES = [
  "24/7 Claude agents that build, run and fix web apps without Jarne",
  "a video pipeline (The Sticks cartoons, What If, The Black Box Files) that makes finished YouTube videos and Shorts daily",
  "browser games built and shipped in days (Plank to Paradise)",
  "a paper-trading learner that tests ideas out of sample before trusting them",
  "8,685 checked travel gems with photos and coordinates (RoamGem data)",
  "Stripe live: we can take payments, one-off or subscription, today",
  "Telegram bots and mini apps (we already run one)",
  "cheap image and video generation at scale",
  "programmatic SEO: thousands of useful pages generated and kept correct by agents",
] as const;

export type Polarity = "avoid" | "prefer";
export type LessonKind = "hard" | "taste";
export type LessonStatus = "candidate" | "kept" | "dropped";

export interface LessonLike {
  key: string;
  rule: string;
  kind: LessonKind | string;
  polarity: Polarity | string;
  pattern: string | null;
  status: LessonStatus | string;
  origin: string;
  support: number;
  against: number;
  why: string | null;
  keptAt?: Date | null;
  droppedAt?: Date | null;
}

/**
 * Seeded as kept (Jarne's explicit rules and the 15 Dec rejections, docs/pitches-2026-12-1*.json). Hard lessons are
 * never dropped or changed by learning; a `pattern` hit on a candidate's title or pitch line fails it before any debate.
 */
export const SEED_LESSONS: Omit<LessonLike, "status" | "support" | "against" | "origin">[] = [
  { key: "hard-local", kind: "hard", polarity: "avoid", rule: "Altijd breed, internationaal en Engelstalig voor een groot publiek; nooit voor België/Vlaanderen, één klein land of één niet-Engelse taal (België, Vlaanderen, Nederland, Tsjechië, ...). Beginnen in één grote Engelstalige markt (VS, VK) mag: Crash Explainer begint bij Amerikaanse kantoren.",
    pattern: "\\b(belgi\\w*|vlaander\\w*|vlaams\\w*|flemish|flanders|wallon\\w*|nederland\\w*|the netherlands|dutch[- ]speaking|czech\\w*|tsjech\\w*|praag|prague)\\b", why: "Jarne 15 dec: \"Waarom geef je mij ideeën over België?\"" },
  { key: "hard-templates", kind: "hard", polarity: "avoid", rule: "Geen sjablonen of templates (Notion, Google Sheets, Excel, Canva, Framer).",
    pattern: "\\b(templates?|sjablo\\w*|notion|canva|framer|spreadsheets?)\\b", why: "Afgewezen 15 dec als basic (SheetSmith, Framer-sjablonen)." },
  { key: "hard-pod", kind: "hard", polarity: "avoid", rule: "Geen print-on-demand, posters, prints, shirts of mokken.",
    pattern: "\\b(print[- ]on[- ]demand|pod|posters?|art prints?|gelato|printful|printify|t-?shirts?|hoodies?|mugs?|mokken)\\b", why: "Etsy POD gestopt (15 dec); Finish Line Prints afgewezen als basic." },
  { key: "hard-printables", kind: "hard", polarity: "avoid", rule: "Geen quizpakketten, printables, printbare escape rooms, spelletjes- of kleurboeken.",
    pattern: "\\b(quiz\\w*|printables?|printba\\w*|escape[- ]rooms?|kleurplat\\w*|colou?ring[- ]?(book|pages?)|kleurboek\\w*|activity book)\\b", why: "Quizpakket en printbare escape room afgewezen 15 dec." },
  { key: "hard-stopped", kind: "hard", polarity: "avoid", rule: "Niets op Etsy, eBay, dropshipping of Amazon KDP (gestopt of geparkeerd sinds 15 dec).",
    pattern: "\\b(etsy|ebay|dropship\\w*|kdp)\\b", why: "Jarne 15 dec: Etsy, eBay, dropshipping gestopt; kleurboeken geparkeerd." },
  { key: "hard-no-sales-work", kind: "hard", polarity: "avoid", rule: "Geen dienst waarbij Jarne zelf klanten moet zoeken of bedienen (Fiverr/Upwork-diensten, vertalen, zelf bellen of zelf mailen). Verkoop die het Brain zelf doet (gerichte e-mail uit openbare registers, zoals Crash Explainer) mag wel.",
    pattern: "\\b(fiverr|upwork|cold[- ]?call\\w*|vertaaldienst|translation service)\\b", why: "Jarne 5 dec: geen saleswerk; Fiverr-vertaaldienst afgewezen 15 dec. Jarne 17 dec: de lat is Crash Explainer, dat het Brain zelf per e-mail verkoopt." },
  { key: "hard-commodity", kind: "hard", polarity: "avoid", rule: "Geen commodity-tool die al honderd keer bestaat (PDF-converters, bankafschrift naar Excel, toegankelijkheidsscans, dunne AI-wrappers).",
    pattern: "\\b(pdf[- ]?(to|naar)[- ]?(excel|csv)|bank ?statements?|bankafschrift\\w*|accessibility (scan\\w*|checker)|toegankelijkheid\\w*|ai[- ]wrapper)\\b", why: "StatementSheet en toegankelijkheidsscan afgewezen 15 dec." },
  { key: "hard-rejected-15dec", kind: "hard", polarity: "avoid", rule: "Al afgewezen als basic op 15 dec: bladmuziek-arrangementen, 3D-printontwerpen, levensverhaal-boeken, GPX-posters.",
    pattern: "\\b(sheet music|bladmuziek|arrangeme|3d[- ]print\\w*|makerworld|cults3d|levensboek|life ?story book|storyworth|gpx)\\b", why: "Jarne 15 dec: \"super basic ideeën waar ik al aan heb gedacht\"." },
  { key: "hard-legal", kind: "hard", polarity: "avoid", rule: "Legaal en eerlijk: geen nep-reviews, nepgebruikers, spam, merkkopie of iets met kans op een account-ban.", pattern: null, why: "CLAUDE.md, vaste regel." },
  { key: "hard-sells", kind: "hard", polarity: "prefer", rule: "Het verkoopt iets: wie betaalt, hoeveel, en hoe de eerste 10 kopers het vinden zonder Jarne.", pattern: null, why: "Jarne 15 dec: \"alsjeblieft iets te verkopen\"." },
  { key: "hard-evidence", kind: "hard", polarity: "prefer", rule: "Elk idee steunt op bewijs: een bestaand voorbeeld dat geld verdiende, met bedrag en bron.", pattern: null, why: "Zoals de handelsagent: niets op een uitleg alleen." },
  { key: "taste-not-basic", kind: "taste", polarity: "avoid", rule: "Nooit het eerste idee dat iedereen heeft: als Jarne het in 5 minuten zelf had kunnen bedenken, is het te basic.", pattern: null,
    why: "Jarne 15 dec: twee batches afgewezen als \"super basic\", \"heel out of the box\" gevraagd." },
  { key: "taste-like-crash-explainer", kind: "taste", polarity: "prefer", pattern: null,
    rule: "De lat is Crash Explainer, in elke markt (niet de advocaten zelf: het gaat om verdienvermogen, originaliteit, lage startkosten en een eigen kanaal): liefst een koper met geld en een terugkerend, duur probleem (een kleine zaak, een maker, een vakman, een school, een club...) die $300-1.500 per opdracht betaalt voor iets dat alleen onze eigen productie (animatie, video, data, AI) snel en goedkoop maakt (2 verkopen van €1.500 zijn makkelijker dan 100 van €50). Een consumentenapp of een product met een eigen community mag ook, als het nieuw is, bewezen (iemand betaalt al voor iets gelijkaardigs) en zonder ban-risico; een dun abonnementje dat al honderd keer bestaat blijft te basic.",
    why: "Jarne 17 dec over de 10 beste ideeën: \"oké, maar het kan beter; niet zo goed als de Crash Explainer\". Verruimd 22 dec: \"niet altijd professionele kopers; het zou nice zijn om een app te creëren met een hele community\"." },
  { key: "taste-broad-markets", kind: "taste", polarity: "prefer", pattern: null,
    rule: "Zo breed mogelijk: elke ronde ideeën uit heel verschillende markten (consumenten, makers, kleine bedrijven, hobby's en communities, onderwijs, reizen, gezondheid, wonen, games, B2B-niches...), origineel en niet alledaags; hoogstens één juridisch idee per ronde, nooit de standaard.",
    why: "Jarne 23 dec na een ronde van 20 vooral juridische kandidaten: \"ik heb nooit gevraagd om iets met advocaten te doen; het mag zo breed mogelijk zijn\"." },
  { key: "taste-own-channel", kind: "taste", polarity: "prefer", pattern: null,
    rule: "Een eigen weg naar de eerste klanten (zoekverkeer, een marktplaats, een community, een app store, partners) telt meer dan een idee dat alleen werkt via onze ene cold-mailbox (20 per dag, gedeeld met Crash Explainer en Failure Exhibits).",
    why: "Jarne 22 dec over Trial Consent Animations: \"we kunnen daar niet full aan werken: wachten op de e-mails, nog maar 20 per dag\"." },
];

// ---------- evidence ----------

/** One URL in one spelling: no scheme case, no www, no tracking parameters, no fragment, no trailing slash. */
export function normalizeUrl(raw: string): string | null {
  let u: URL;
  try { u = new URL(raw.trim()); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  u.hash = "";
  for (const k of [...u.searchParams.keys()]) if (/^(utm_|ref$|ref_|fbclid$|gclid$|s$|t$|si$)/i.test(k)) u.searchParams.delete(k);
  const host = u.hostname.toLowerCase().replace(/^www\./, "").replace(/^mobile\.|^m\./, "").replace(/^twitter\.com$/, "x.com");
  const path = u.pathname.replace(/\/+$/, "");
  const q = u.searchParams.toString();
  return `https://${host}${path}${q ? `?${q}` : ""}`;
}

export interface EvidenceIn { url: string; what: string; payer: string; amount: string; dated?: string | null; sector?: string | null }

/** Parses "$12k MRR", "$1.2M", "€40,000" to USD-ish dollars (EUR taken 1:1); null without a number. */
export function parseAmountUsd(s: string): number | null {
  const m = s.replace(/,/g, "").match(/[$€£]\s?(\d+(?:\.\d+)?)\s?(k|m|million|thousand)?\b/i) ?? s.replace(/,/g, "").match(/(\d+(?:\.\d+)?)\s?(k|m)?\s?(usd|dollars?|eur|euros?)/i);
  if (!m) return null;
  const n = Number(m[1]);
  const mult = /^(m|million)$/i.test(m[2] ?? "") ? 1e6 : /^(k|thousand)$/i.test(m[2] ?? "") ? 1e3 : 1;
  return Number.isFinite(n) ? n * mult : null;
}

/**
 * New evidence only: a valid URL not already in the bank (normalised), with what was sold, who paid and a money figure.
 * The first of two items with the same URL wins.
 */
export function dedupeEvidence(items: EvidenceIn[], known: Set<string>): (EvidenceIn & { url: string; amountUsd: number | null })[] {
  const seen = new Set(known);
  const out: (EvidenceIn & { url: string; amountUsd: number | null })[] = [];
  for (const it of items) {
    const url = normalizeUrl(it.url ?? "");
    if (!url || seen.has(url)) continue;
    if (!it.what?.trim() || !it.payer?.trim() || !/\d/.test(it.amount ?? "")) continue;
    seen.add(url);
    out.push({ ...it, url, amountUsd: parseAmountUsd(it.amount) });
  }
  return out;
}

// ---------- candidates, scores and gates ----------

export interface Concept {
  title: string;
  /** One line: what it is */
  oneLiner: string;
  /** Exactly what the customer buys */
  sells: string;
  buyer: string;
  price: string;
  /** How the first 10 buyers find it without Jarne */
  firstBuyers: string;
  /** Which unfair advantage it leans on */
  advantage: string;
  /** Why Jarne would not have thought of it himself */
  whyNotObvious: string;
  sector: string;
  evidenceUrls: string[];
  /** Ideas from search demand (22 Dec): the demand gaps (bank URLs of kind "demand-gap") it starts from. */
  demandUrls?: string[];
  /** What it costs before the first sale (22 Dec: "de kosten redelijk hoog"). */
  startCost?: StartCost;
  /** How the first customers are reached and whether that needs our one cold-mail mailbox (Idea bar widened, 22 Dec). */
  firstChannel?: FirstChannel;
  /** The market slot it was made for (23 Dec: ideas broad, not lawyers; src/lib/ideaDiversity.ts). */
  market?: string;
  /** What makes it more than a generic service: a specific mechanism, data asset or channel (23 Dec, src/lib/ideaProof.ts). */
  mechanism?: string;
  /** One line on why a cited demand gap from another market still fits this buyer (23 Dec). */
  gapFit?: string;
}

// ---------- the first-customer channel (Jarne, 22 Dec: "nog maar 20 [e-mails] per dag") ----------

/** Where the first customers come from. "own-mailbox" = cold e-mail from our one Google mailbox. */
export const CHANNEL_KINDS = ["own-mailbox", "search", "marketplace", "community", "app-store", "partners", "other"] as const;
export type ChannelKind = (typeof CHANNEL_KINDS)[number];
export interface FirstChannel { kind: ChannelKind; usesMailbox: boolean; note: string }
/** Our one cold-mail mailbox sends about this many a day, shared by Crash Explainer and Failure Exhibits. */
export const MAILBOX_PER_DAY = 20;
/** An idea whose first customers only come through that mailbox gets at most this on timeToSale (capacity, not quality). */
export const MAILBOX_ONLY_MAX_TIME_TO_SALE = 5;

const CHANNEL_NL: Record<ChannelKind, string> = {
  "own-mailbox": `onze ene mailbox (cold e-mail, ${MAILBOX_PER_DAY} per dag, gedeeld met Crash Explainer en Failure Exhibits)`,
  search: "zoekverkeer (Google, Bing)",
  marketplace: "een marktplaats",
  community: "communities (Reddit, Discord, forums)",
  "app-store": "app stores",
  partners: "partners en doorverwijzers",
  other: "een ander kanaal",
};

/** The channel read from free text, for concepts made before the field existed. */
function inferChannel(text: string): ChannelKind {
  const t = text.toLowerCase();
  if (/\be-?mail|\bmailbox|\bcold (e-?)?mail|outreach|\bmails\b/.test(t)) return "own-mailbox";
  if (/app store|play store|google play|\bios\b|android/.test(t)) return "app-store";
  if (/store|marketplace|marktplaats|rapidapi|zapier|gumroad|steam|itch\.io|apify/.test(t)) return "marketplace";
  if (/reddit|\br\/|discord|forum|communit|subreddit/.test(t)) return "community";
  if (/\bseo\b|search|google|bing|zoek|pages?\b/.test(t)) return "search";
  if (/partner|referr|affiliat|reseller|integration/.test(t)) return "partners";
  return "other";
}

/** The concept's first-customer channel, normalised (an unknown kind is "other"; the mailbox kind always uses the mailbox). */
export function firstChannelOf(c: Pick<Concept, "firstBuyers"> & { firstChannel?: Partial<FirstChannel> | null }): FirstChannel {
  const f = c.firstChannel;
  if (f && f.kind) {
    const kind: ChannelKind = (CHANNEL_KINDS as readonly string[]).includes(f.kind) ? f.kind : "other";
    return { kind, usesMailbox: kind === "own-mailbox" || f.usesMailbox === true, note: String(f.note ?? "").slice(0, 160) };
  }
  const kind = inferChannel(c.firstBuyers ?? "");
  return { kind, usesMailbox: kind === "own-mailbox", note: "" };
}

/** The first customers come only through our mailbox (its capacity is the bottleneck). */
export const mailboxOnly = (ch: FirstChannel | null | undefined) => ch?.kind === "own-mailbox";

/** Scores after the channel rule: mailbox-only ideas get at most MAILBOX_ONLY_MAX_TIME_TO_SALE on timeToSale. */
export function channelScores<S extends Scores>(s: S, ch: FirstChannel | null | undefined): S {
  return mailboxOnly(ch) && s.timeToSale > MAILBOX_ONLY_MAX_TIME_TO_SALE ? { ...s, timeToSale: MAILBOX_ONLY_MAX_TIME_TO_SALE } : s;
}

/** The channel in one Dutch line (pitch and dashboard). */
export function channelText(ch: FirstChannel | null | undefined): string {
  if (!ch) return "niet opgegeven";
  const how = ch.kind === "own-mailbox" ? "telt mee in onze mailboxcapaciteit" : ch.usesMailbox ? "eigen kanaal, deels via onze mailbox" : "eigen kanaal, niet via onze mailbox";
  return `${CHANNEL_NL[ch.kind] ?? ch.kind}; ${how}${ch.note ? ` (${ch.note})` : ""}`;
}

/** Start cost in euros: one-off and fixed per month before the first sale (Jarne, 22 Dec: "de kosten redelijk hoog"). */
export interface StartCost { oneOffEur: number; monthlyEur: number; note: string }
/** "High" start cost: above this fixed cost per month before the first sale an idea is "te duur om te starten". */
export const MAX_MONTHLY_START_EUR = 100;
/** A one-off start cost above this counts as high too (paid data licences, hardware, stock, ads before the first sale). */
export const MAX_ONE_OFF_START_EUR = 300;

export const SCORE_DIMS = ["novelty", "evidence", "timeToSale", "cost", "risk", "fit"] as const;
export type ScoreDim = (typeof SCORE_DIMS)[number];
/** 0-10 each; `risk` is safety (10 = no legal or ban risk), `cost` is cheapness, `timeToSale` is speed to the first euro. */
export type Scores = Record<ScoreDim, number> & { taste?: number };
export interface Flags { basic: boolean; local: boolean; unproven: boolean; needsAudience: boolean; banRisk: boolean }

export const WEIGHTS: Record<ScoreDim, number> = { novelty: 0.25, evidence: 0.2, timeToSale: 0.2, cost: 0.1, risk: 0.1, fit: 0.15 };
/** Below these a candidate fails whatever its total. */
export const MIN = { novelty: 6, evidence: 5, risk: 4, cost: 3, total: 6.5 };

const clamp = (x: number) => Math.max(0, Math.min(10, Number.isFinite(x) ? x : 0));

/** Weighted total 0-10; Jarne's taste (when judged) counts for a fifth. */
export function totalScore(s: Scores): number {
  const base = SCORE_DIMS.reduce((a, d) => a + WEIGHTS[d] * clamp(s[d]), 0);
  const t = s.taste == null ? base : 0.8 * base + 0.2 * clamp(s.taste);
  return Math.round(t * 100) / 100;
}

const words = (s: string) => new Set(s.toLowerCase().replace(/[^a-z0-9à-ÿ ]+/g, " ").split(/\s+/).filter((w) => w.length >= 4));
/** Word overlap of two titles (Jaccard on words of 4+ letters). */
export function similarity(a: string, b: string): number {
  const A = words(a), B = words(b);
  if (!A.size || !B.size) return 0;
  let both = 0;
  for (const w of A) if (B.has(w)) both++;
  return both / (A.size + B.size - both);
}

const safeRegex = (p: string) => { try { return new RegExp(p, "i"); } catch { return null; } };

/** The text the hard patterns look at: what it is and what it sells (not the critic's words or the evidence). */
const gateText = (c: Pick<Concept, "title" | "oneLiner" | "sells" | "buyer">) => `${c.title} · ${c.oneLiner} · ${c.sells} · ${c.buyer}`;

/**
 * The hard gates before any debate (no model needed): a kept hard lesson's pattern, no proof from the bank, nothing to
 * buy, a repeat of an earlier idea. Returns the Dutch reasons; empty = passed.
 */
export function preGates(c: Concept, o: { lessons: LessonLike[]; bankUrls: Set<string>; pastTitles: string[]; demandUrls?: Set<string> }): string[] {
  const out: string[] = [];
  const text = gateText(c);
  for (const l of o.lessons) {
    if (l.kind !== "hard" || l.status !== "kept" || !l.pattern) continue;
    const re = safeRegex(l.pattern);
    const hit = re && text.match(re);
    if (hit) out.push(`${l.key}: "${hit[0]}"`);
  }
  if (!c.evidenceUrls.some((u) => { const n = normalizeUrl(u); return n != null && o.bankUrls.has(n); })) out.push("geen bewijs uit de bank");
  // Jarne 22 Dec: ideas start from search demand. Only when the run offered demand gaps (a day the sources were down
  // must not block every idea).
  if (o.demandUrls && o.demandUrls.size >= 3) {
    const cited = [...(c.demandUrls ?? []), ...c.evidenceUrls].some((u) => { const n = normalizeUrl(u); return n != null && o.demandUrls!.has(n); });
    if (!cited) out.push("geen zoekvraag geciteerd (vraag zonder goede antwoorden)");
  }
  const tooDear = startCostTooHigh(c.startCost);
  if (tooDear) out.push(tooDear);
  if (!c.price.trim() || !/\d/.test(c.price) || !c.buyer.trim()) out.push("verkoopt niets concreets (geen koper of prijs)");
  if (!c.firstBuyers.trim()) out.push("geen weg naar de eerste 10 kopers");
  const twin = o.pastTitles.find((t) => similarity(t, c.title) >= 0.6);
  if (twin) out.push(`herhaling van "${twin}"`);
  return out;
}

/** "te duur om te starten" when the stated start cost is high; null when it is fine or not stated. */
export function startCostTooHigh(c: StartCost | null | undefined): string | null {
  if (!c) return null;
  if (Number(c.monthlyEur) > MAX_MONTHLY_START_EUR) return `te duur om te starten (€${Math.round(c.monthlyEur)}/maand vóór de eerste verkoop, max €${MAX_MONTHLY_START_EUR})`;
  if (Number(c.oneOffEur) > MAX_ONE_OFF_START_EUR) return `te duur om te starten (€${Math.round(c.oneOffEur)} eenmalig, max €${MAX_ONE_OFF_START_EUR})`;
  return null;
}

/** Plain Dutch for each hard rule's key, so a round line never shows an internal id like "hard-printables" (25 Dec). */
const HARD_NL: Record<string, string> = {
  "hard-local": "harde regel: alleen voor één klein land of taal",
  "hard-templates": "harde regel: geen sjablonen of templates",
  "hard-pod": "harde regel: geen print-on-demand, posters of shirts",
  "hard-printables": "harde regel: geen quiz of printable",
  "hard-stopped": "harde regel: niets op Etsy, eBay, dropshipping of KDP",
  "hard-no-sales-work": "harde regel: geen saleswerk voor Jarne zelf",
  "hard-commodity": "harde regel: geen commodity-tool",
  "hard-rejected-15dec": "harde regel: al afgewezen op 15 dec",
};

/**
 * A gate as Jarne reads it: `hard-printables: "quiz"` becomes `harde regel: geen quiz of printable ("quiz")`, a bare
 * key its Dutch name, an unknown hard key "harde regel (…)"; every other gate is already Dutch and stays as it is.
 */
export function gateNl(g: string): string {
  const m = g.match(/^(hard-[a-z0-9-]+)(?::\s*(.*))?$/i);
  if (!m) return g;
  const name = HARD_NL[m[1].toLowerCase()] ?? `harde regel (${m[1].slice(5)})`;
  return m[2] ? `${name} (${m[2]})` : name;
}

/** The gates after the critic: its flags and the minimum scores. */
export function criticGates(s: Scores, f: Flags): string[] {
  const out: string[] = [];
  if (f.basic || s.novelty < MIN.novelty) out.push("te basic");
  if (f.local) out.push("te lokaal");
  if (f.unproven || s.evidence < MIN.evidence) out.push("onbewezen vraag");
  // Jarne 17 Dec: "rustiger over het eigen publiek": needing an audience weighs in the critic's scores, it no longer blocks.
  if (f.banRisk || s.risk < MIN.risk) out.push("juridisch of ban-risico");
  // Jarne 22 Dec: "een paar interessant maar de kosten redelijk hoog": high start or fixed costs block.
  if (s.cost < MIN.cost) out.push("te duur om te starten");
  return out;
}

export interface Ranked { id: string; total: number; gates: string[] }
/** Those that passed every gate, best first. */
export const ranked = <T extends Ranked>(xs: T[]) => xs.filter((x) => !x.gates.length).sort((a, b) => b.total - a.total);
/** The pitches of the day: passed the debate too, above the minimum total, at most `max`. */
export const pickWinners = <T extends Ranked>(xs: T[], max: number) => ranked(xs).filter((x) => x.total >= MIN.total).slice(0, Math.max(0, max));

// ---------- the critic's prompt (shared by the daily lab and its calibration) ----------

export const LAB_ABOUT =
  "Jarne is a solo founder in Prague running an 'AI Agency Brain': Claude agents that build and run online businesses. Small budget, little time, " +
  "no sales work by Jarne himself (outreach the Brain runs on its own, like Crash Explainer's cold e-mail to firms from public registers, is fine, but our one cold-mail mailbox sends only about " +
  `${MAILBOX_PER_DAY} a day, shared with Crash Explainer and Failure Exhibits), no face on camera, no personal identity on the shops. Goal now: something that SELLS, to the whole English-speaking world.`;

/**
 * How the critic scores (18 Dec): the 15-17 Dec critic was told "be harsh: most raw ideas deserve novelty below 6" with
 * the bar at 6, read "competitors exist" as basic, "US only" as local and "our exact product has no revenue" as
 * unproven, so every candidate failed for 3 days and Crash Explainer itself would have. These definitions follow how
 * Jarne decided (CLAUDE.md "Idea bar", 17 Dec); src/lib/ideaCalibration.ts checks them every week.
 */
export const CRITIC_RUBRIC = [
  "How to score (0-10 each). Be strict but calibrated: score like the anchors below, not harsher by default.",
  "- novelty: is it NEW TO THE BUYER'S MARKET or a new way to deliver it (much cheaper or faster through our own production: animation, video, data, AI agents)? " +
    "Incumbents who charge far more do NOT make it basic: they are the proof. Basic (novelty 0-4) is the generic first idea anyone has in 5 minutes: " +
    "templates, print-on-demand, quiz packs or printables, a thin AI wrapper or chatbot, a directory with paid listings, a me-too app or subscription with nothing new " +
    "(the hundredth AI planner, tracker or generator), a freelance service on Fiverr or Upwork, or a near-copy of something Jarne already rejected. " +
    "A consumer app or a product with its own community is NOT basic for that alone (Jarne, 22 Dec): judge it on what is new, the proof that people pay, and ban risk. " +
    // 25 Dec (calibration: Construction Defect Animations scored novelty 4 and Hidden Gem Guessr 5, both must pass):
    "Two shapes are NOT basic and score novelty 6-7: (a) a production pipeline we already run, offered to a NEW kind of buyer or case that does not have it at that price or speed " +
    "(it is new to that buyer's market; being a sibling of something we sell is not a reason to score it low: score it like the original, " +
    "7 when the cited evidence shows incumbents charging that buyer several times our price, never under 6); " +
    "(b) a known genre (a game, an app, a report) built on content or data nobody else has (our own curated set), where the genre's success is the proof that people pay. " +
    "Keep 0-4 for the generic first ideas listed above.",
  "- evidence: does someone ALREADY PAY for a similar result? Adjacent proof counts (competitor or agency prices, case studies, marketplace payouts), with amount and source. " +
    "7-9 = professional buyers demonstrably pay at least our price for a similar result; 5-6 = payers exist but the link is indirect; " +
    "0-4 = nobody is shown paying for anything similar, or the cited evidence is about something else. Our exact product having no revenue yet is normal, not 'unproven'.",
  "  A DEMAND GAP counts strongly (Jarne, 22 Dec: ideas must come from search demand): when the candidate cites questions or searches that many people make " +
    "(high views, votes, a top search suggestion, many similar questions) with few or bad answers, and a professional buyer can be shown to pay for the fix, score evidence 7-9; " +
    "a demand gap with a clear business buyer but no price proof yet is 6; a gap only hobbyists or students ask about adds little.",
  `- cost = cheapness to start and run, before the first sale. HIGH start cost (Jarne, 22 Dec: the interesting ideas were too expensive to start) means more than about €${MAX_MONTHLY_START_EUR}/month in fixed costs ` +
    `or more than about €${MAX_ONE_OFF_START_EUR} one-off before the first sale (paid data or API licences, paid tools, hardware, stock, staff, ads or sponsorships before anyone buys): score cost 0-2. ` +
    `€20-${MAX_MONTHLY_START_EUR}/month = 4-6; under €20/month with our own pipeline = 8-10. The candidate's startCost field is its own estimate: check it against what the product really needs before the first sale.`,
  "- timeToSale = speed to the first euro, judged on the candidate's firstChannel (how the first customers are reached). " +
    `Our one cold-mail mailbox sends about ${MAILBOX_PER_DAY} a day and is shared with Crash Explainer and Failure Exhibits, so an idea whose first customers come ONLY through it ` +
    `(kind own-mailbox) gets timeToSale at most ${MAILBOX_ONLY_MAX_TIME_TO_SALE}: capacity is the bottleneck. An own channel (search demand, a marketplace, a community, an app store, partners) that ` +
    "already brings buyers scores higher (7-9 when it is shown to work for similar products). " +
    // 25 Dec (calibration: Hidden Gem Guessr got timeToSale 5 with a community channel, total 6.15):
    "A named place where the buyers of the comparable paid product already gather (that product's own subreddit or Discord, its marketplace category, its app-store genre) " +
    "IS shown to work for similar products: score timeToSale 7. A vague 'social media' or 'SEO later' is not an own channel and stays at 5 or lower.",
  "- risk = SAFETY (10 = no legal, platform or ban risk); fit = how much our advantages make it cheap or unique.",
  "Flags: basic = true only for the generic first-idea kinds above, never just because competitors exist. " +
    "local = true for one city or region, one small country, or a non-English language; one large English-speaking market (the US, the UK, Canada or Australia) is NOT local: Crash Explainer sells to US firms first. " +
    "unproven = true only when evidence is below 5. needsAudience weighs in the scores but never blocks (Jarne, 17 Dec). banRisk = real legal or account-ban risk.",
  "The bar is Crash Explainer, and professional buyers stay the PREFERRED shape: a business buyer with money and a recurring, costly problem pays $300-1,500 per job for something our production makes fast " +
    "(2 sales of €1,500 a month are easier than 100 of €50): score such ideas higher on fit and timeToSale. First buyers reached by e-mail the Brain sends itself to firms from public registers are a real path, within the mailbox's capacity. " +
    "A consumer app or a product with its own community can pass too (Jarne, 22 Dec), when it is new, proven (people already pay for something similar) and without ban risk.",
  "The bar is about earning power, originality, a low start cost and an own channel, NOT about lawyers or any one sector (Jarne, 23 Dec: \"ik heb nooit gevraagd om iets met advocaten te doen\"): " +
    "judge a candidate from any market by the same rubric; resembling Crash Explainer's buyers earns no extra points and costs none, and between two candidates that pass, a fresh angle in a market we have not touched ranks above another variant for the same buyers.",
  `A candidate passes with novelty >= ${MIN.novelty}, evidence >= ${MIN.evidence}, risk >= ${MIN.risk}, cost >= ${MIN.cost} and none of basic, local, unproven or banRisk.`,
].join("\n");

/** The critic's system prompt: the rubric, the calibration anchors and the lessons (hard rules and taste). */
export function criticSystem(guideCritic: string, anchors: string): string {
  return `You are the devil's advocate of an idea lab. ${LAB_ABOUT} Attack every candidate: is it basic (a generic first idea)? local? unproven (nobody pays for anything similar)? ` +
    "does it need our own audience? legal, platform or ban risk? is the first-10-buyers path real, and does it only work through our one mailbox?\n\n" +
    `${CRITIC_RUBRIC}\n\nAnchors (how Jarne decided; score like this):\n${anchors}\n\n${guideCritic}`;
}

export const CRITIC_TASK = "For each, by index: scores, the five flags, and attack = the strongest objection in one Dutch sentence.";

export interface EvidenceLine {
  url: string; what: string; payer: string; amount: string;
  /** "money" (default), "demand-gap" (22 Dec, with the demand in words and what answers exist now) or "payment" (23 Dec, paid
   * pain: demand = the volume as stated, answers = what is bad about the current offer). */
  kind?: string | null; demand?: string | null; answers?: string | null; demandScore?: number | null;
}

/**
 * One evidence item as a prompt line: a payment, a demand gap (what people ask, how often, what answers exist), or paid
 * pain (23 Dec, kind "payment": professional buyers paying a lot today, the volume, and what is bad about that offer).
 */
export const evidenceText = (e: EvidenceLine) => e.kind === "demand-gap"
  ? `DEMAND GAP: "${e.what}" | demand: ${e.demand ?? e.amount} | answers now: ${e.answers ?? "?"} | ${e.url}`
  : e.kind === "payment"
    ? `PAID PAIN: ${e.what} | payer: ${e.payer} | ${e.amount}${e.demand ? ` | volume: ${e.demand}` : ""} | bad today: ${e.answers || "?"} | ${e.url}`
    : `${e.what} | payer: ${e.payer} | ${e.amount} | ${e.url}`;

/** The candidates as the critic sees them: the concept plus what its cited evidence says (not only a bare URL). */
export function criticCandidateList(rows: { id: string; concept: Concept; evidence: EvidenceLine[] }[]): string {
  return rows.map((r) => {
    const ev = r.evidence.length
      ? r.evidence.map((e) => `  - ${evidenceText(e)}`).join("\n")
      : "  - (none of the cited URLs is in the evidence bank)";
    return `#${r.id} ${JSON.stringify(r.concept)}\n Evidence it cites:\n${ev}`;
  }).join("\n");
}

// ---------- learning ----------

export interface Signal { key: string; dir: "support" | "against"; rule?: string; polarity?: Polarity; why: string }

/** Jarne's reasons in his own words (Dutch or English) mapped to lessons. */
const FEEDBACK_RULES: { re: RegExp; key: string; rule: string; polarity: Polarity }[] = [
  { re: /basic|al aan gedacht|voor de hand|generiek|obvious|saai|cliché|standaard/i, key: "taste-not-basic", rule: SEED_LESSONS.find((l) => l.key === "taste-not-basic")!.rule, polarity: "avoid" },
  { re: /lokaal|local|belgi|vlaander|nederland|tsjech|czech|één land|1 land/i, key: "hard-local", rule: "", polarity: "avoid" },
  { re: /template|sjabloon/i, key: "hard-templates", rule: "", polarity: "avoid" },
  { re: /te duur|kost te veel|budget|investering te groot/i, key: "taste-cheap-start", rule: "Start goedkoop: eerste versie onder €50 en zonder vaste kosten.", polarity: "prefer" },
  { re: /te veel werk|te lang|te traag|duurt te lang|te complex|ingewikkeld/i, key: "taste-fast-build", rule: "Bouwbaar door de agents in dagen, niet maanden; eerste euro binnen 30 dagen.", polarity: "prefer" },
  { re: /verkoopt (niet|niks)|geen (geld|kopers|vraag)|verdient niet|wie betaalt|niemand betaalt/i, key: "taste-proven-payers", rule: "Alleen waar al aantoonbaar betaald wordt voor iets gelijkaardigs (bedrag en bron).", polarity: "prefer" },
  { re: /publiek|volgers|audience|followers/i, key: "taste-no-audience-needed", rule: "Werkt zonder eigen publiek: kopers vinden het via zoeken, marktplaatsen of het product zelf.", polarity: "prefer" },
  { re: /zelf (verkopen|bellen|mailen)|klanten benaderen|acquisitie/i, key: "hard-no-sales-work", rule: "", polarity: "avoid" },
  { re: /saai|niet leuk|geen zin|boring/i, key: "taste-fun", rule: "Iets waar Jarne zelf enthousiast van wordt: speels, verrassend of opvallend.", polarity: "prefer" },
];

/** Signals from one reason Jarne gave (feedback on a "no" or "later"; on a "build" they confirm a preference). */
export function feedbackSignals(text: string | null | undefined): Signal[] {
  const t = (text ?? "").trim();
  if (!t) return [];
  return FEEDBACK_RULES.filter((r) => r.re.test(t)).map((r) => ({ key: r.key, dir: "support" as const, ...(r.rule ? { rule: r.rule, polarity: r.polarity } : {}), why: `Jarne: "${t.slice(0, 120)}"` }));
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);

/**
 * Signals from a vote on an idea the lab pitched: a build counts for its advantage and against avoiding its sector;
 * a no counts against its advantage and for avoiding its sector. Later teaches nothing.
 */
export function voteSignals(vote: string, c: Pick<Concept, "advantage" | "sector"> | null): Signal[] {
  if (!c || !["build", "done", "no"].includes(vote)) return [];
  const yes = vote !== "no";
  const out: Signal[] = [];
  const adv = UNFAIR_ADVANTAGES.find((a) => c.advantage && a.toLowerCase().includes(c.advantage.toLowerCase().slice(0, 25))) ?? (c.advantage || "").slice(0, 80);
  if (adv) out.push({ key: `prefer-adv-${slug(adv)}`, dir: yes ? "support" : "against", rule: `Jarne kiest ideeën die steunen op: ${adv}.`, polarity: "prefer", why: `stem ${vote}` });
  if (c.sector?.trim()) out.push({ key: `avoid-sector-${slug(c.sector)}`, dir: yes ? "against" : "support", rule: `Jarne zei nee tegen ideeën in de sector "${c.sector.trim().slice(0, 40)}".`, polarity: "avoid", why: `stem ${vote}` });
  return out;
}

/** Kept after this much support (more than against); a kept taste lesson drops when contradicted this much more. */
export const KEEP_AT = 2;
export const DROP_MARGIN = 2;

/** A taste lesson's status from its counts; hard lessons are always kept. */
export function lessonStatus(l: Pick<LessonLike, "kind" | "status" | "support" | "against">): LessonStatus {
  if (l.kind === "hard") return "kept";
  if (l.status === "kept") return l.against >= l.support + DROP_MARGIN ? "dropped" : "kept";
  if (l.support >= KEEP_AT && l.support > l.against + (l.status === "dropped" ? 1 : 0)) return "kept";
  if (l.status === "candidate" && l.against >= KEEP_AT && l.against >= l.support) return "dropped";
  return l.status as LessonStatus;
}

export interface LessonChange { key: string; from: string | null; to: string }

/**
 * Applies signals to the lessons (copies; nothing is mutated). An unknown key with a rule becomes a candidate on its
 * first support; an against without a lesson is ignored. Hard lessons only count; they never change status.
 */
export function applySignals(lessons: LessonLike[], signals: Signal[], origin: string, now = new Date()): { lessons: LessonLike[]; changes: LessonChange[] } {
  const by = new Map(lessons.map((l) => [l.key, { ...l }]));
  const before = new Map(lessons.map((l) => [l.key, l.status]));
  for (const s of signals) {
    let l = by.get(s.key);
    if (!l) {
      if (s.dir !== "support" || !s.rule) continue;
      l = { key: s.key, rule: s.rule, kind: "taste", polarity: s.polarity ?? "avoid", pattern: null, status: "candidate", origin, support: 0, against: 0, why: s.why };
      by.set(s.key, l);
    }
    if (s.dir === "support") l.support++; else l.against++;
    const next = lessonStatus(l);
    if (next !== l.status) {
      if (next === "kept") l.keptAt = now;
      if (next === "dropped") l.droppedAt = now;
      l.status = next;
    }
  }
  const changes: LessonChange[] = [];
  for (const l of by.values()) if (before.get(l.key) !== l.status) changes.push({ key: l.key, from: before.get(l.key) ?? null, to: l.status });
  return { lessons: [...by.values()], changes };
}

/**
 * A lesson the weekly retro proposes may only add taste: never a hard lesson, never a key of one, and never a
 * "prefer" that a hard pattern forbids (e.g. "prefer Belgian templates").
 */
export function guardRetroLesson(p: { key: string; rule: string; polarity: string }, lessons: LessonLike[]): string | null {
  if (p.key.startsWith("hard-")) return "een harde regel kan alleen Jarne veranderen";
  if (lessons.some((l) => l.key === p.key && l.kind === "hard")) return "een harde regel kan alleen Jarne veranderen";
  if (/\b(ignore|negeer|loosen|versoepel|allow|toestaan|(mag|mogen) (wel|toch)|except|behalve)\b/i.test(p.rule)) return "versoepelt een regel";
  if (p.polarity === "prefer") {
    for (const l of lessons) {
      if (l.kind !== "hard" || !l.pattern) continue;
      const re = safeRegex(l.pattern);
      if (re?.test(p.rule)) return `botst met ${l.key}`;
    }
  }
  return null;
}

export interface Guidance { version: number; at: string; reason: string; generator: string; critic: string }

/** The rules every prompt gets: hard ones from the lessons (never from a model), the kept taste, the coach notes. */
export function buildGuidance(lessons: LessonLike[], notes: { generator?: string; critic?: string } = {}): { generator: string; critic: string } {
  const hard = lessons.filter((l) => l.kind === "hard" && l.status === "kept");
  const taste = lessons.filter((l) => l.kind !== "hard" && l.status === "kept");
  const list = (xs: LessonLike[]) => xs.map((l) => `- ${l.polarity === "prefer" ? "WEL" : "NIET"}: ${l.rule}`).join("\n");
  const rules = `Hard rules (never break, never loosen):\n${list(hard) || "- none"}\n\nJarne's taste (learned, kept):\n${list(taste) || "- nothing learned yet"}`;
  const cut = (s?: string) => (s ?? "").trim().slice(0, 800);
  return {
    generator: `${rules}${cut(notes.generator) ? `\n\nCoach notes from the last retro:\n${cut(notes.generator)}` : ""}`,
    critic: `${rules}${cut(notes.critic) ? `\n\nWhat the critic missed before (retro):\n${cut(notes.critic)}` : ""}`,
  };
}

// ---------- scoreboard ----------

export interface IdeaRow { createdAt: Date; decidedAt: Date | null; status: string; feedback: string | null; lab: boolean; businessId: string | null; title: string }
export interface WeekScore { week: string; pitched: number; build: number; later: number; no: number; open: number; acceptance: number | null; basicComplaints: number }
export interface Scoreboard { weeks: WeekScore[]; built: number; firstEuro: { title: string; businessId: string; cents: number } | null; acceptanceAll: number | null }

const BASIC_RE = FEEDBACK_RULES[0].re;

/** Per week (of the pitch): pitched, how Jarne voted, acceptance (build or done of the decided), "te basic" complaints. */
export function scoreboard(ideas: IdeaRow[], salesCentsByBusiness: Map<string, number>, now = new Date(), weeks = 8): Scoreboard {
  const lab = ideas.filter((i) => i.lab);
  const by = new Map<string, WeekScore>();
  for (const i of lab) {
    const w = isoWeek(i.createdAt);
    const s = by.get(w) ?? { week: w, pitched: 0, build: 0, later: 0, no: 0, open: 0, acceptance: null, basicComplaints: 0 };
    s.pitched++;
    if (i.status === "build" || i.status === "done") s.build++;
    else if (i.status === "later") s.later++;
    else if (i.status === "no") s.no++;
    else s.open++;
    if (i.feedback && BASIC_RE.test(i.feedback)) s.basicComplaints++;
    by.set(w, s);
  }
  for (const s of by.values()) s.acceptance = s.build + s.no + s.later ? s.build / (s.build + s.no + s.later) : null;
  const decided = lab.filter((i) => ["build", "done", "no", "later"].includes(i.status));
  const accepted = decided.filter((i) => i.status === "build" || i.status === "done").length;
  const earned = lab.filter((i) => i.status === "done" && i.businessId && (salesCentsByBusiness.get(i.businessId) ?? 0) > 0)
    .sort((a, b) => (a.decidedAt?.getTime() ?? 0) - (b.decidedAt?.getTime() ?? 0));
  const cutoff = isoWeek(new Date(now.getTime() - (weeks - 1) * 7 * 86_400_000));
  return {
    weeks: [...by.values()].filter((w) => w.week >= cutoff).sort((a, b) => b.week.localeCompare(a.week)),
    built: lab.filter((i) => i.status === "done").length,
    firstEuro: earned[0] ? { title: earned[0].title, businessId: earned[0].businessId!, cents: salesCentsByBusiness.get(earned[0].businessId!) ?? 0 } : null,
    acceptanceAll: decided.length ? accepted / decided.length : null,
  };
}

// ---------- cost ----------

export interface LabSettings { capCents: number; pitchesPerDay: number; candidates: number; finalists: number }
export const DEFAULT_LAB: LabSettings = { capCents: 40, pitchesPerDay: 2, candidates: 20, finalists: 5 };

/** Settings from the stored value, each within sane bounds (a typo can never make it spend more than €1 a day). */
export function labSettings(raw: Partial<Record<keyof LabSettings, unknown>> | null | undefined): LabSettings {
  const n = (v: unknown, d: number, lo: number, hi: number) => { const x = Number(v); return Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : d; };
  const r = raw ?? {};
  return {
    capCents: n(r.capCents, DEFAULT_LAB.capCents, 0, 100),
    pitchesPerDay: n(r.pitchesPerDay, DEFAULT_LAB.pitchesPerDay, 0, 2),
    candidates: n(r.candidates, DEFAULT_LAB.candidates, 4, 30),
    finalists: n(r.finalists, DEFAULT_LAB.finalists, 1, 8),
  };
}

// ---------- paused (Jarne, 25 Dec: "we moeten echt stoppen met geld te versmijten bij het ideeënlab") ----------

/** The lab stands still: nothing scheduled spends; only a run Jarne starts himself, within the budget he taps. */
export interface LabPause { paused: boolean; /** Prague day (YYYY-MM-DD) it was paused. */ since: string | null; by: string | null }
/** The day Jarne stopped it (the live setting was put on capCents 0 that day, before the pause fields existed). */
export const LAB_PAUSED_DEFAULT_SINCE = "2026-12-25";
export const LAB_PAUSED_MSG = "Het ideeënlab staat stil (Jarne, 25 dec: geen automatische betaalde runs). Start zelf één run met de knop op de Ideeën-pagina.";

/** Paused = the explicit flag, or a daily cap of 0 (how it was stopped on 25 Dec). */
export function labPause(raw: object | null | undefined): LabPause {
  const r = (raw ?? {}) as Record<string, unknown>;
  const cap = Number(r.capCents);
  const paused = r.paused === true || (r.capCents != null && r.capCents !== "" && Number.isFinite(cap) && cap <= 0);
  if (!paused) return { paused: false, since: null, by: null };
  const since = typeof r.pausedAt === "string" && /^\d{4}-\d{2}-\d{2}/.test(r.pausedAt) ? r.pausedAt.slice(0, 10) : LAB_PAUSED_DEFAULT_SINCE;
  return { paused: true, since, by: typeof r.pausedBy === "string" && r.pausedBy.trim() ? r.pausedBy.trim().slice(0, 40) : "Jarne" };
}

/**
 * The stored settings after a change from the dashboard: `paused: true` or a cap of 0 pauses (cap 0, the day kept from
 * an earlier pause); `paused: false` or a cap above 0 switches the daily lab back on; anything else keeps the pause as it was.
 */
export function nextLabSettings(prev: object | null | undefined, body: object | null | undefined, today: string): LabSettings & { paused: boolean; pausedAt?: string; pausedBy?: string } {
  const p = (prev ?? {}) as Record<string, unknown>, b = (body ?? {}) as Record<string, unknown>;
  const was = labPause(p);
  const s = labSettings({ ...p, ...b });
  const capGiven = b.capCents != null && b.capCents !== "" && Number.isFinite(Number(b.capCents));
  const pause = b.paused === true || (b.paused !== false && capGiven && Number(b.capCents) <= 0);
  const resume = !pause && (b.paused === false || (capGiven && Number(b.capCents) > 0));
  if (pause || (!resume && was.paused)) return { ...s, capCents: 0, paused: true, pausedAt: was.paused ? was.since! : today, pausedBy: was.by ?? "Jarne" };
  return { ...s, capCents: s.capCents > 0 ? s.capCents : DEFAULT_LAB.capCents, paused: false };
}

const MONTHS_NL = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
/** "2026-12-25" -> "25 dec". */
export const nlDay = (day: string) => { const m = day.match(/^\d{4}-(\d{2})-(\d{2})/); return m ? `${Number(m[2])} ${MONTHS_NL[Number(m[1]) - 1] ?? m[1]}` : day; };

/** The line on top of the Ideeën page while the lab stands still. */
export function pausedLine(p: LabPause, open: number): string {
  if (!p.paused) return "";
  const wait = open === 1 ? "1 voorstel wacht op jouw antwoord." : `${open} voorstellen wachten op jouw antwoord.`;
  return `Ideeënlab staat stil sinds ${nlDay(p.since ?? LAB_PAUSED_DEFAULT_SINCE)} (${p.by ?? "Jarne"}): kost nu €0. ${wait}`;
}

// ---------- what the lab really cost (Jarne, 25 Dec: "ik krijg er eigenlijk geen enkele, maar het kost wel geld") ----------

export interface SpendDay { day: string; claudeCents: number; grokCents: number; totalCents: number }
export interface LabSpend {
  /** The last `days` Prague days, newest first, zeros included. */
  days: SpendDay[];
  /** Everything since `since` (Prague day), EUR cents. */
  since: string; sinceCents: number;
  /** Lab pitches that reached Jarne since then, by his answer. */
  pitches: { total: number; build: number; later: number; no: number; open: number };
  /** EUR cents per pitch that reached him, and per idea he chose to build; null without any. */
  perPitchCents: number | null; perBuildCents: number | null;
}

const r2 = (x: number) => Math.round(x * 100) / 100;

/** Cost rows (already in EUR cents, fractional) per Prague day, with the pitches of the same period. */
export function labSpend(rows: { day: string; cents: number; grok: boolean }[], pitches: { day: string; status: string }[], o: { today: string; since: string; days?: number }): LabSpend {
  const n = o.days ?? 14;
  const by = new Map<string, SpendDay>();
  const end = Date.parse(`${o.today}T12:00:00Z`);
  for (let i = 0; i < n; i++) { const day = new Date(end - i * 86_400_000).toISOString().slice(0, 10); by.set(day, { day, claudeCents: 0, grokCents: 0, totalCents: 0 }); }
  let sinceCents = 0;
  for (const r of rows) {
    if (r.day >= o.since) sinceCents += r.cents;
    const d = by.get(r.day);
    if (!d) continue;
    if (r.grok) d.grokCents += r.cents; else d.claudeCents += r.cents;
    d.totalCents += r.cents;
  }
  const mine = pitches.filter((p) => p.day >= o.since);
  const count = (f: (s: string) => boolean) => mine.filter((p) => f(p.status)).length;
  const p = { total: mine.length, build: count((s) => s === "build" || s === "done"), later: count((s) => s === "later"), no: count((s) => s === "no"), open: count((s) => !["build", "done", "later", "no"].includes(s)) };
  return {
    days: [...by.values()].map((d) => ({ day: d.day, claudeCents: r2(d.claudeCents), grokCents: r2(d.grokCents), totalCents: r2(d.totalCents) })),
    since: o.since, sinceCents: r2(sinceCents), pitches: p,
    perPitchCents: p.total ? r2(sinceCents / p.total) : null, perBuildCents: p.build ? r2(sinceCents / p.build) : null,
  };
}
