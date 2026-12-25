// Ideas broad, not lawyers (Jarne, 23 Dec, after a lab run of 20 mostly legal candidates: "ik heb nooit gevraagd om iets
// met advocaten te doen; het mag zo breed mogelijk zijn; dingen waar we goed mee kunnen verdienen; goede, originele,
// creatieve ideeën die niet alledaags zijn"; "blijf nadenken totdat ze mij op zijn minst 5 ideeën geven die erdoor
// geraken"). Why they clustered: the lab's main source, the demand gaps, was seeded with lawyer subreddits and stems
// ("how do lawyers", "how to explain to a jury"), two of the research lenses and the Crash Explainer taste named law
// firms first, and most passing calibration examples are legal or insurance. This module spreads every round over
// clearly different markets, lets at most one legal candidate through a round, refuses near-duplicates, keeps legal
// demand gaps to a small share, and holds the pure parts of the keep-going mode (scout:idea_until).
// Pure: no database, no network.
import { gateNl, similarity } from "./ideaLab.js";
import { MARKET_SOURCES, topicMarkets } from "./demandGaps.js";

export interface Market { key: string; /** For the generator prompt (English). */ en: string; /** Dutch, for the dashboard. */ nl: string; re: RegExp }

export const LEGAL_MARKET = "legal";

/** Clearly different buyer markets; the order is the rotation order of the plan. Legal is one of them and never planned. */
export const MARKETS: Market[] = [
  { key: "consumers", en: "everyday consumers (personal admin, shopping, money, life events)", nl: "consumenten", re: /\b(consumers?|households?|shoppers?|personal finance|budget\w*|savers?)\b/i },
  { key: "creators", en: "creators (YouTubers, TikTokers, podcasters, streamers, newsletter writers)", nl: "makers en creators", re: /\b(creators?|youtubers?|tiktok\w*|podcast\w*|streamers?|influencers?|newsletters?|channels?)\b/i },
  { key: "small-business", en: "small businesses and shops (salons, cafés, local services, online sellers)", nl: "kleine bedrijven", re: /\b(small business\w*|smbs?|shops?|salons?|caf[eé]s?|restaurants?|e-?commerce|shopify|sellers?|retailers?)\b/i },
  { key: "hobbies", en: "hobbies and fan communities (collectors, bakers, gardeners, makers, fans)", nl: "hobby's en communities", re: /\b(hobb\w*|collectors?|bak(er|ers|ing)|sourdough|cook\w*|garden\w*|knit\w*|makers?|fans?|fandoms?|anglers?|fishing|birdwatch\w*)\b/i },
  { key: "education", en: "education and learning (students, teachers, tutors, language learners, homeschoolers)", nl: "onderwijs en leren", re: /\b(students?|teachers?|tutors?|schools?|learners?|homeschool\w*|courses?|exam\w*|classrooms?)\b/i },
  { key: "travel", en: "travel and the outdoors (road trips, campers, hikers, expats)", nl: "reizen en buitenleven", re: /\b(travel\w*|trips?|tourists?|campers?|camping|hik(e|ers|ing)|expats?|road ?trip\w*|rv)\b/i },
  { key: "health", en: "health, fitness and wellbeing (no medical advice)", nl: "gezondheid en fitness", re: /\b(fitness|gyms?|athletes?|runners?|wellbeing|wellness|sleep|diet\w*|nutrition|yoga|physio\w*)\b/i },
  { key: "home", en: "home, DIY, renting and moving (homeowners, renters, landlords)", nl: "wonen en klussen", re: /\b(home ?owners?|homes?|diy|renters?|landlords?|tenants?|moving|interior\w*|renovat\w*)\b/i },
  { key: "games", en: "games and entertainment (players, puzzle fans, streamers' audiences)", nl: "games en entertainment", re: /\b(games?|gamers?|players?|puzzles?|entertainment|trivia)\b/i },
  { key: "pets", en: "pets and animals (owners, breeders, shelters)", nl: "huisdieren", re: /\b(pets?|dogs?|cats?|puppy|puppies|breeders?|shelters?|vets?|horses?)\b/i },
  { key: "family", en: "parents, kids and family moments (weddings, birthdays, memorials)", nl: "gezin en familiemomenten", re: /\b(parents?|kids?|children|famil\w*|weddings?|birthdays?|memorials?|babies|baby)\b/i },
  { key: "trades", en: "trades and field services (contractors, HVAC, cleaners, landscapers, plumbers)", nl: "vakmensen en buitendienst", re: /\b(contractors?|hvac|plumbers?|electricians?|roof\w*|cleaners?|landscap\w*|trades(people|men)?|field service)\b/i },
  { key: "b2b-niche", en: "B2B niches (logistics, manufacturing, agriculture, hospitality, events)", nl: "B2B-niches", re: /\b(logistics|truck\w*|fleets?|manufactur\w*|factor(y|ies)|farm\w*|agricultur\w*|hotels?|hospitality|event planners?|warehouses?)\b/i },
  { key: "real-estate", en: "real estate (agents, property managers, short-term rental hosts)", nl: "vastgoed", re: /\b(real estate|realtors?|property managers?|airbnb hosts?|short-term rentals?|brokers?)\b/i },
  { key: "builders", en: "developers, AI builders and no-code makers", nl: "ontwikkelaars en AI-bouwers", re: /\b(developers?|devs?|ai builders?|no-?code|apis?|saas|startups?|engineers?)\b/i },
  { key: "sports", en: "sports clubs, coaches and amateur leagues", nl: "sportclubs en coaches", re: /\b(sports?|coach(es)?|leagues?|clubs?|teams?|referees?|golf\w*|tennis|soccer|football)\b/i },
  { key: "arts", en: "music, art, photography and design", nl: "muziek, kunst en design", re: /\b(music\w*|bands?|artists?|photograph\w*|designers?|illustrat\w*|painters?)\b/i },
  { key: "finance-pro", en: "accountants, bookkeepers and finance teams", nl: "boekhouders en finance", re: /\b(accountants?|bookkeep\w*|cpas?|tax preparers?|finance teams?|payroll)\b/i },
  { key: "nonprofit", en: "nonprofits, churches, schools and local governments", nl: "non-profit en overheid", re: /\b(nonprofits?|non-profits?|charit\w*|churches?|municipal\w*|local governments?|ngos?)\b/i },
  { key: "insurance", en: "insurance agencies, brokers and claims", nl: "verzekeringen", re: /\b(insur\w*|claims?|adjusters?|underwrit\w*|brokers? of insurance)\b/i },
  { key: LEGAL_MARKET, en: "lawyers and the legal sector", nl: "advocaten en juridisch", re: /$^/ },
];

/** Legal from any field (title, one-liner, sector, buyer), whatever market the model claims. */
const LEGAL_RE = /\b(law|laws|legal\w*|lawyers?|attorneys?|litigat\w*|paralegals?|courts? (filings?|records?|cases?|dates?|hearings?)|courtrooms?|court-ready|jur(y|ies|ors?)|depositions?|plaintiffs?|defendants?|expert witness\w*|personal[- ]injury|mediat(ion|ors?)|probate|estate planning|notar\w*|settlement demands?|trial exhibits?|case files?)\b/i;

type Concept = { title: string; oneLiner: string; sector: string; buyer: string; market?: string | null };
const allText = (c: Concept) => `${c.title} · ${c.oneLiner} · ${c.sector} · ${c.buyer}`;

export const isLegal = (c: Concept) => LEGAL_RE.test(allText(c)) || c.market === LEGAL_MARKET || /^legal$/i.test(c.sector.trim());

/** The market of a candidate: legal first (whatever it claims), then the market it names, then the first market whose words match. */
export function marketOf(c: Concept): string {
  if (isLegal(c)) return LEGAL_MARKET;
  const named = (c.market ?? "").trim().toLowerCase();
  if (named && MARKETS.some((m) => m.key === named)) return named;
  const sectorFirst = MARKETS.find((m) => m.re.test(`${c.sector} ${c.buyer}`));
  if (sectorFirst) return sectorFirst.key;
  return MARKETS.find((m) => m.re.test(allText(c)))?.key ?? "other";
}

/** At most this many legal candidates survive one round (Jarne: "nooit gevraagd om iets met advocaten te doen"). */
export const MAX_LEGAL_PER_ROUND = 1;
/** At most this many candidates from one market per round. */
export const MAX_PER_MARKET = 3;
/** Title + one-liner overlap at or above this is a near-duplicate. */
export const NEAR_DUPLICATE = 0.5;
/** Legal demand gaps get at most this share of what the generator sees. */
export const MAX_LEGAL_GAP_SHARE = 0.15;

/** The market of each slot this round: every non-legal market once before any repeats, rotated per round. */
export function marketPlan(count: number, round: number): string[] {
  const keys = MARKETS.filter((m) => m.key !== LEGAL_MARKET).map((m) => m.key);
  const out: string[] = [];
  for (let i = 0; i < count; i++) out.push(keys[(((round * 7 + i) % keys.length) + keys.length) % keys.length]);
  return out;
}

/** The plan as prompt lines: one market per slot. */
export function planText(plan: string[]): string {
  const counts = new Map<string, number>();
  for (const k of plan) counts.set(k, (counts.get(k) ?? 0) + 1);
  return [...counts].map(([k, n]) => `- ${n}x ${MARKETS.find((m) => m.key === k)?.en ?? k}`).join("\n");
}

const sig = (c: { title: string; oneLiner: string }) => `${c.title} ${c.oneLiner}`;

/**
 * The diversity gates of one round, per candidate in order (Dutch reasons, empty = passed): the second legal candidate
 * and every one after it, a market's fourth and later, a near-twin of an earlier candidate in the round, and one too
 * close to an earlier proposal (title and one-liner, not only the title). `failed[i]` = it already fell on another gate
 * (it then does not count towards the legal or market limits).
 */
export function diversityGates(rows: Concept[], past: { title: string; oneLiner: string }[], failed: boolean[] = []): string[][] {
  const perMarket = new Map<string, number>();
  let legal = 0;
  return rows.map((c, i) => {
    const out: string[] = [];
    const m = marketOf(c);
    // A candidate that already fell on a hard gate does not use up its market's room.
    if (failed[i]) { /* counted nowhere */ } else if (m === LEGAL_MARKET) { legal++; if (legal > MAX_LEGAL_PER_ROUND) out.push(`te veel juridisch in één ronde (max ${MAX_LEGAL_PER_ROUND})`); }
    else if (m !== "other") {
      const n = (perMarket.get(m) ?? 0) + 1;
      perMarket.set(m, n);
      if (n > MAX_PER_MARKET) out.push(`te veel in markt ${MARKETS.find((x) => x.key === m)?.nl ?? m} deze ronde (max ${MAX_PER_MARKET})`);
    }
    const twin = rows.slice(0, i).find((o) => similarity(sig(o), sig(c)) >= NEAR_DUPLICATE);
    if (twin) out.push(`bijna-dubbel van "${twin.title}"`);
    const old = past.find((p) => similarity(sig(p), sig(c)) >= NEAR_DUPLICATE);
    if (old) out.push(`lijkt op eerder voorstel "${old.title}"`);
    return out;
  });
}

/** The first `take` gaps in their order, with legal ones capped at MAX_LEGAL_GAP_SHARE of `take`. */
export function balanceGaps<T extends { what: string; sector?: string | null; url: string }>(gaps: T[], take: number): T[] {
  const maxLegal = Math.ceil(take * MAX_LEGAL_GAP_SHARE);
  let legal = 0;
  const out: T[] = [];
  for (const g of gaps) {
    if (out.length >= take) break;
    if (isLegal({ title: g.what, oneLiner: g.url, sector: g.sector ?? "", buyer: "" })) { if (legal >= maxLegal) continue; legal++; }
    out.push(g);
  }
  return out;
}

/**
 * The markets a demand gap belongs to (23 Dec: a candidate may only cite gaps of its own market): the market a targeted
 * search stored it under (sector = a market key), the market of the site, subreddit or stem it was asked on, and every
 * market whose words the question itself uses. Empty = unknown.
 */
export function gapMarkets(e: { what: string; sector?: string | null }): string[] {
  const sector = (e.sector ?? "").trim();
  if (MARKET_SOURCES[sector] || MARKETS.some((m) => m.key === sector)) return [sector];
  const out = new Set(topicMarkets(sector));
  if (LEGAL_RE.test(e.what)) out.add(LEGAL_MARKET);
  for (const m of MARKETS) if (m.key !== LEGAL_MARKET && m.re.test(e.what)) out.add(m.key);
  return [...out];
}

/**
 * The demand gaps the generator sees, per planned market (23 Dec): for each market of the plan (in plan order) up to
 * `perMarket` gaps of that market, in the given order (least used, strongest first), each gap once. Gaps of no planned
 * market are left out: an unrelated question cannot prove a buyer, and offering it made the generator cite noise.
 */
export function gapsForPlan<T extends { what: string; sector?: string | null; url: string }>(gaps: T[], plan: string[], perMarket = 2): { market: string; gaps: T[] }[] {
  const used = new Set<string>();
  const marketsOf = new Map(gaps.map((g) => [g.url, gapMarkets(g)]));
  return [...new Set(plan)].map((market) => {
    const mine: T[] = [];
    for (const g of gaps) {
      if (mine.length >= perMarket) break;
      if (used.has(g.url) || !marketsOf.get(g.url)!.includes(market)) continue;
      used.add(g.url);
      mine.push(g);
    }
    return { market, gaps: mine };
  });
}

/** The generic content-service shape ("reels for gyms", "podcast clips for coaches") the critic keeps calling basic. */
export const GENERIC_SERVICE_RE = /\b(reels?|clips?|shorts|short[- ]form|videos?|video recaps?|recaps?|thumbnails?|captions?|posts?|content|carousels?|explainers?|briefs?|reports?|guides?|diagrams?|cards?)\b[^.·]{0,40}\bfor\b/i;

/** A title that names a content deliverable (a title rarely says "for whom"). */
const GENERIC_TITLE_RE = /\b(reels?|clips?|videos?|recaps?|thumbnails?|explainers?|shorts|carousels?)\b/i;

/** Why the last round's candidates fell, for the next round's generator ("learn from why they failed"). */
export function avoidBlock(rows: { title: string; gates: string[]; critic?: string | null }[], max = 14): string {
  const failed = rows.filter((r) => r.gates.length);
  if (!failed.length) return "";
  const count = new Map<string, number>();
  for (const r of failed) for (const g of r.gates) { const k = g.split(/[:(]/)[0].trim(); count.set(k, (count.get(k) ?? 0) + 1); }
  const top = [...count].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}x`).join(", ");
  // Reasons first: the critic's words on the "te basic" ones are what the generator must not repeat (23 Dec).
  const ordered = [...failed].sort((a, b) => Number(b.gates.includes("te basic")) - Number(a.gates.includes("te basic")));
  const lines = ordered.slice(0, max).map((r) => `- "${r.title}": ${r.gates.join("; ")}${r.critic ? ` — critic: ${r.critic.slice(0, 160)}` : ""}`);
  const basic = failed.filter((r) => r.gates.includes("te basic"));
  const generic = basic.filter((r) => GENERIC_SERVICE_RE.test(r.title) || GENERIC_TITLE_RE.test(r.title));
  const notes: string[] = [];
  if (basic.length >= 3) notes.push(`${basic.length} were judged BASIC (generic first ideas): ${basic.slice(0, 8).map((r) => `"${r.title}"`).join(", ")}. Do not propose that kind again.`);
  if (generic.length >= 2) notes.push(`${generic.length} of them were the generic content-service shape ("X videos/reels/clips/reports for Y businesses"): never that shape again unless it has a specific, non-obvious mechanism, data asset or channel nobody else has.`);
  const unproven = count.get("onbewezen vraag") ?? 0;
  if (unproven >= 3) notes.push(`${unproven} failed "onbewezen vraag": their evidence was about something else. Cite only proof about the same buyer and result; leave demandUrls empty rather than citing an unrelated question.`);
  return `AVOID (the previous rounds' candidates failed for these reasons; do not repeat these mistakes, these markets' tired angles or these titles; most common: ${top}):\n` +
    `${notes.length ? `${notes.map((n) => `! ${n}`).join("\n")}\n` : ""}${lines.join("\n")}`;
}

// ---------- keep going until N pass (scout:idea_until) ----------

export interface UntilSettings { target: number; maxRounds: number; /** Extra lab budget for the run today, EUR cents, on top of the daily lab cap. */ capCents: number }
export const DEFAULT_UNTIL: UntilSettings = { target: 5, maxRounds: 12, capCents: 200 };

/** Bounded settings (a typo never makes it run 100 rounds or spend more than €3 extra). */
export function untilSettings(raw: Partial<Record<keyof UntilSettings, unknown>> | null | undefined): UntilSettings {
  const n = (v: unknown, d: number, lo: number, hi: number) => { const x = Number(v); return v != null && v !== "" && Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : d; };
  const r = raw ?? {};
  return { target: n(r.target, DEFAULT_UNTIL.target, 1, 10), maxRounds: n(r.maxRounds, DEFAULT_UNTIL.maxRounds, 1, 20), capCents: n(r.capCents, DEFAULT_UNTIL.capCents, 0, 300) };
}

/** One round of the keep-going mode, for the dashboard (23 Dec: show why candidates fail, per gate). */
export interface UntilRound {
  round: number; candidates: number; pitched: number;
  /** How many candidates fell on each gate (one candidate can fall on several). */
  gates: Record<string, number>;
  /** The targeted payment-proof search of the round: looked up, found proof for, passed afterwards. */
  proof?: { searched: number; found: number; rescued: number };
  /** Paid pain first (23 Dec): lookups made, items found, items the generator got, and whether it built from them. */
  paidPain?: { lookups: number; found: number; offered: number; evidenceFirst: boolean };
  /** The lab's Claude spend today after the round, EUR cents. */
  spentCents?: number;
  /** Candidates the budget stopped before a verdict: kept, and judged first in the next run (25 Dec). */
  unjudged?: number;
  /** Candidates of an earlier run that this round judged first instead of generating new ones. */
  carried?: number;
}

export interface UntilState {
  id: string; status: "bezig" | "klaar" | "gestopt"; target: number; maxRounds: number; round: number; passed: number;
  titles?: string[]; reason?: string | null; startedAt?: string; updatedAt?: string;
  rounds?: UntilRound[];
  /** A run Jarne started himself (25 Dec, lab paused): its own budget on top of what was spent when it started. */
  manual?: boolean; budgetCents?: number; spentAtStart?: number;
}

/** One round in one Dutch line, e.g. "Ronde 5: 8 kandidaten, 0 door · onbewezen vraag 6×, te basic 5× · betaalde pijn: 3 gezocht, 7 gevonden, 9 als basis · gericht bewijs: 3 gezocht, 2 gevonden, 1 gered". */
export function untilRoundLine(r: UntilRound): string {
  const gates = Object.entries(r.gates).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => `${gateNl(k)} ${n}×`).join(", ");
  const kept = r.unjudged ? ` · ${r.unjudged} nog niet beoordeeld (budget op): bewaard, de volgende run beoordeelt ze eerst` : "";
  const carried = r.carried ? ` (${r.carried} bewaard uit de vorige run, geen nieuwe bedacht)` : "";
  const proof = r.proof && r.proof.searched ? ` · gericht bewijs: ${r.proof.searched} gezocht, ${r.proof.found} gevonden, ${r.proof.rescued} gered` : "";
  const pain = r.paidPain && (r.paidPain.lookups || r.paidPain.offered)
    ? ` · betaalde pijn: ${r.paidPain.lookups} gezocht, ${r.paidPain.found} gevonden${r.paidPain.evidenceFirst ? `, ${r.paidPain.offered} als basis` : ", te weinig als basis"}` : "";
  return `Ronde ${r.round}: ${r.candidates} kandidaten${carried}, ${r.pitched} door${gates ? ` · ${gates}` : ""}${kept}${pain}${proof}`;
}

/** The progress line on the Ideeën page. */
export function untilLine(s: Pick<UntilState, "status" | "passed" | "target" | "round" | "maxRounds" | "reason">): string {
  if (s.status === "klaar") return `Klaar: ${s.passed} van ${s.target} ideeën door na ${s.round} rondes`;
  if (s.status === "gestopt") return `Gestopt na ${s.round} rondes: ${s.passed} van ${s.target} ideeën door${s.reason ? ` (${s.reason})` : ""}`;
  return `Bezig: ${s.passed} van ${s.target} ideeën door, ronde ${s.round} van ${s.maxRounds}`;
}

/** Who writes the candidates (23 Dec): in keep-going mode the cheap model gave 20 of 20 "te basic" ideas round after
 * round, so that mode uses the mid model with fewer, deeper candidates; the critic stays the same calibrated one. */
export function generatorPlan(origin: string, count: number): { tier: "cheap" | "mid"; count: number; effort: "medium" | "high" } {
  return origin === "until" ? { tier: "mid", count: Math.min(8, count), effort: "high" } : { tier: "cheap", count, effort: "medium" };
}

// ---------- a round only starts when its whole cost fits (25 Dec) ----------
// On 24 and 25 Dec the keep-going run stopped "vóór de criticus": the round had already paid its paid-pain research and
// the mid model's 8 candidates (about €0.47 on 25 Dec), and those candidates were thrown away unjudged.

/** A round's cost when nothing was measured yet today (the dearest round of 25 Dec was €0.51). */
export const ROUND_FALLBACK_CENTS = 50;
/** A round that only judges kept candidates (critic, taste, debate, pitch; no research, no generation). */
export const JUDGE_ONLY_CENTS = 15;

/** What the next round will cost: the dearest of the last 3 rounds measured today (`spentCents` is the day's running total). */
export function roundEstimate(rounds: Pick<UntilRound, "spentCents">[], startCents = 0, fallback = ROUND_FALLBACK_CENTS): number {
  const costs: number[] = [];
  let prev = startCents;
  for (const r of rounds) {
    if (r.spentCents == null) continue;
    const d = r.spentCents - prev;
    if (d > 0) costs.push(d);
    prev = r.spentCents;
  }
  return costs.length ? Math.round(Math.max(...costs.slice(-3)) * 100) / 100 : fallback;
}

const eurNl = (c: number) => `€${(c / 100).toFixed(2).replace(".", ",")}`;

/** Null when a whole round still fits under the cap; else the Dutch reason to stop BEFORE the round spends anything. */
export function roundStop(o: { spentCents: number; capCents: number; estimateCents: number }): string | null {
  const left = o.capCents - o.spentCents;
  if (left >= o.estimateCents) return null;
  return `te weinig labbudget over voor een hele ronde (nog ${eurNl(Math.max(0, left))}, een ronde kost ongeveer ${eurNl(o.estimateCents)}); er is niets half betaald`;
}

/** A run Jarne starts himself from the Ideeën page: bounded target, rounds and budget (never more than €3). */
export interface ManualRun { target: number; maxRounds: number; budgetCents: number }
export const DEFAULT_MANUAL: ManualRun = { target: 1, maxRounds: 3, budgetCents: 100 };
export function manualRun(raw: Partial<Record<keyof ManualRun, unknown>> | null | undefined): ManualRun {
  const n = (v: unknown, d: number, lo: number, hi: number) => { const x = Number(v); return v != null && v !== "" && Number.isFinite(x) ? Math.max(lo, Math.min(hi, Math.round(x))) : d; };
  const r = raw ?? {};
  return { target: n(r.target, DEFAULT_MANUAL.target, 1, 5), maxRounds: n(r.maxRounds, DEFAULT_MANUAL.maxRounds, 1, 6), budgetCents: n(r.budgetCents, DEFAULT_MANUAL.budgetCents, 20, 300) };
}

/**
 * A candidate that was generated (paid for) but never judged: stored as "unjudged" since 25 Dec, or, for the runs of
 * 24 and 25 Dec, stored as rejected without any gate, critic or score.
 */
export function isUnjudged(c: { verdict: string; gates: unknown; critic?: string | null; total?: number | null }): boolean {
  if (c.verdict === "unjudged") return true;
  return c.verdict === "rejected" && Array.isArray(c.gates) && c.gates.length === 0 && !c.critic && !(c.total ?? 0);
}
