// The paper portfolio of €100 (Jarne, 12 Dec): from deploy on it follows only the learning trader's own "instappen"
// with €100 on paper, under the rules a real €100 would get (src/lib/paperPortfolio.ts): stake by confidence, at most 5
// open, a daily loss stop, real costs (Jupiter's quote for Solana coins), and the way of selling the exit study chose per
// source (the trader's sell as fallback). Every buy and sell is recorded with its reason, the value once an hour, one
// short line in the evening digest (21:05). Paper only: this file never calls a live-trading path and never moves money.
// 21 Dec (Jarne, after BROK: bought 5× in one second, not sold after a scam call on X, 5 dead positions blocking every
// slot for 5 days): the final entry check runs under a database lock (one position per coin, also across two servers),
// every entry is double-checked for scam evidence, credible scam evidence sells at the next mark, dead positions (−80%)
// free their slot, and paperRestart() closed the dead BROK positions once and wrote the post-mortem and its lessons.
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { fetchPrices, type Price } from "../integrations/fomo.js";
import { fetchHlMids } from "../integrations/hyperliquid.js";
import { type RoundTrip, quoteRoundTrip } from "../integrations/jupiter.js";
import { dayOf } from "../lib/calendar.js";
import { dexChain } from "../lib/copytrade.js";
import { warningMatches } from "../lib/outside.js";
import { agentLogger } from "../lib/logger.js";
import { type PaperRuleId, paramsFor, planPaperExit, ruleLabel } from "../lib/paperExits.js";
import { DEAD_RET, PAPER, type PaperPos, SCAM_RE, type ScamEvidence, dailyMessage, digestLine, limitsText, paperGate, posReturn, scamExit, sellPart, sideCost, stakeFor, takesSlot, valuation } from "../lib/paperPortfolio.js";
import { RESEARCH_CONFIRMED } from "../lib/traderResearch.js";
import { RISK_LABEL, RISK_LESSON } from "../lib/portfolioReview.js";
import { proposeLessons } from "./learnerLessons.js";
import { exitParamsOf, exitRuleOf, limitsOf } from "../lib/levers.js";
import { currentLevers } from "./learnerLevers.js";
import { pragueMidnight } from "../lib/scoreboard.js";
import { toDigest } from "../lib/notify.js";
import { type SafetyReport, safetyFeatures } from "../lib/tokenSafety.js";
import { loadContext } from "./copytradeContext.js";
import { LEARNER_ID, done } from "./learnerActivity.js";
import { GROUP_LABEL, loadPaperExits } from "./paperExitStudy.js";

const START_KEY = "paper.start";
export interface PaperStart { at: string; startEur: number; btcUsd: number | null }

type PriceFn = (dexChainId: string, addresses: string[]) => Promise<Map<string, Price>>;
type QuoteFn = (mint: string, usd: number) => Promise<RoundTrip | null>;

/** BTC's last hourly close from the market context (refreshed every hour), or null. */
async function btcNow(): Promise<number | null> {
  const ctx = await loadContext().catch(() => null);
  return ctx?.btc?.at(-1)?.c ?? null;
}

/** The start of the portfolio: made the first time anything asks for it (at deploy, by the first mark). */
export async function paperStart(now = new Date(), btc?: () => Promise<number | null>): Promise<PaperStart> {
  const s = await getSetting<PaperStart>(START_KEY);
  if (s) {
    if (s.btcUsd == null) {
      const b = await (btc ?? btcNow)().catch(() => null);
      if (b != null) { const next = { ...s, btcUsd: b }; await setSetting(START_KEY, next); return next; }
    }
    return s;
  }
  const start: PaperStart = { at: now.toISOString(), startEur: PAPER.startEur, btcUsd: await (btc ?? btcNow)().catch(() => null) };
  await setSetting(START_KEY, start);
  await agentLogger(LEARNER_ID).info(`Papieren portefeuille gestart met €${PAPER.startEur} (alleen op papier): volgt vanaf nu alleen de eigen "instappen"-beslissingen.`);
  return start;
}

type Row = Awaited<ReturnType<typeof db.paperTrade.findMany>>[number];
const asPos = (r: Row): PaperPos => ({ side: r.side, stakeEur: r.stakeEur, entryPx: r.entryPx, cost: r.cost, soldShare: r.soldShare, realizedEur: r.realizedEur, lastPx: r.lastPx, closedAt: r.closedAt, pnlEur: r.pnlEur, openedAt: r.openedAt });

/** Value of the portfolio now (open positions at their last price). */
export async function paperValue() {
  const start = await getSetting<PaperStart>(START_KEY);
  const rows = await db.paperTrade.findMany();
  return { start, rows, ...valuation(rows.map(asPos), start?.startEur ?? PAPER.startEur) };
}

/** The value and BTC price at the start of a Prague day: the last hourly point before midnight, else the start. */
async function dayStart(day: string, start: PaperStart | null) {
  const p = await db.paperEquity.findFirst({ where: { at: { lt: pragueMidnight(day) } }, orderBy: { at: "desc" } });
  return { equityEur: p?.equityEur ?? start?.startEur ?? PAPER.startEur, btcUsd: p?.btcUsd ?? start?.btcUsd ?? null };
}

export interface PaperSignal {
  journalId: string; label: string; symbol: string; chain: string; source: string; side: string; priceUsd: number; at: Date;
  score: number; reason: string; features: Record<string, string>; safety?: unknown;
}

/** The reason of the newest warning on X about this coin known in the 24 hours up to `now`, or null. */
export async function xWarningFor(coin: { symbol: string; label: string; chain: string }, now: Date): Promise<string | null> {
  const rows = await db.marketSignal.findMany({ where: { kind: "x_warning", knownAt: { gte: new Date(now.getTime() - 86_400_000), lte: now } }, orderBy: { knownAt: "desc" }, select: { value: true }, take: 500 });
  const hit = rows.map((r) => (r.value ?? {}) as { ticker?: string; contract?: string; reason?: string }).find((w) => warningMatches(w, coin));
  return hit ? String(hit.reason ?? "waarschuwing").slice(0, 160) : null;
}

const DAY_MS = 86_400_000;
const cents = (x: number) => Math.round(x * 100) / 100;
/** The keys a coin is stored under in MarketSignal.coins (lower-case address, upper-case ticker). */
const coinKeys = (c: { symbol: string; label: string }) => [...new Set([c.symbol, c.symbol.toLowerCase(), c.label.toUpperCase().replace(/^\$/, "")])];
/** A position's return at its last known price (null without one). */
const retNow = (r: Row) => (r.lastPx != null ? posReturn(asPos(r), r.lastPx) : null);
/** Open positions that still take a slot: a dead one (−80% or worse) does not (21 Dec). */
const slotsTaken = (rows: Row[]) => rows.filter((r) => !r.closedAt && takesSlot(retNow(r))).length;

/**
 * The double-check at entry (Jarne, 21 Dec: "alles altijd dubbel checken"): everything we know about scams for this coin
 * up to now, read fresh at the moment of the entry. A warning on X in the last 24 hours (any), a scam or rug call on X in
 * the last 7 days, a warning our own research confirmed with two sites in the last 7 days, or a sale of this coin on
 * scam evidence before. Returns why not, or null. Free (database only); the coin is on Grok's watch list once open.
 */
export async function entryScamCheck(coin: { symbol: string; label: string; chain: string }, now: Date): Promise<string | null> {
  const x24 = await xWarningFor(coin, now);
  if (x24) return `waarschuwing op X in de laatste 24 uur: ${x24}`;
  const week = new Date(now.getTime() - 7 * DAY_MS);
  const xs = await db.marketSignal.findMany({ where: { kind: "x_warning", knownAt: { gte: week, lte: now } }, orderBy: { knownAt: "desc" }, select: { value: true }, take: 1000 });
  const scam = xs.map((r) => (r.value ?? {}) as { ticker?: string; contract?: string; reason?: string }).find((w) => warningMatches(w, coin) && SCAM_RE.test(String(w.reason ?? "")));
  if (scam) return `scam-/rugmelding op X in de laatste 7 dagen: ${String(scam.reason).slice(0, 140)}`;
  const research = await db.marketSignal.findMany({ where: { kind: RESEARCH_CONFIRMED, knownAt: { gte: week, lte: now }, coins: { hasSome: coinKeys(coin) } }, orderBy: { knownAt: "desc" }, select: { value: true }, take: 50 });
  const warned = research.map((r) => (r.value ?? {}) as { type?: string; claim?: string }).find((v) => v.type === "warning");
  if (warned) return `bevestigde waarschuwing uit eigen onderzoek: ${String(warned.claim ?? "").slice(0, 140)}`;
  const before = await db.paperTrade.findFirst({ where: { symbol: coin.symbol, exitReason: { startsWith: "scam" } }, orderBy: { closedAt: "desc" }, select: { closedAt: true } });
  if (before) return `eerder verkocht op scambewijs (${dayOf(before.closedAt ?? now)})`;
  return null;
}

export interface XWarningNote { ticker: string | null; contract: string | null; reason: string; url: string | null; postedAt: Date }

/**
 * New warnings on X about coins the paper portfolio holds: noted on the open position (shown in the dashboard). Since
 * 21 Dec the next mark sells when the evidence is credible (scamExit: confirmed by a second source or by the price).
 * Returns how many positions got a new note.
 */
export async function noteXWarnings(warnings: XWarningNote[], now: Date): Promise<number> {
  if (!warnings.length) return 0;
  const open = await db.paperTrade.findMany({ where: { closedAt: null } });
  let noted = 0;
  for (const p of open) {
    const mine = warnings.filter((w) => warningMatches(w, { symbol: p.symbol, label: p.label, chain: p.chain }));
    if (!mine.length) continue;
    const prev = Array.isArray(p.xWarnings) ? (p.xWarnings as { at: string; reason: string; url: string | null }[]) : [];
    const seen = new Set(prev.map((w) => `${w.at}|${w.url ?? w.reason}`));
    const add = mine.map((w) => ({ at: w.postedAt.toISOString(), knownAt: now.toISOString(), reason: w.reason, url: w.url })).filter((w) => !seen.has(`${w.at}|${w.url ?? w.reason}`));
    if (!add.length) continue;
    await db.paperTrade.update({ where: { id: p.id }, data: { xWarnings: [...prev, ...add] as object } });
    await agentLogger(LEARNER_ID).info(`Papieren portefeuille: waarschuwing op X over open positie ${p.label}: ${add[0].reason} (${SCAM_RE.test(add[0].reason) ? "scammelding: verkocht bij de volgende ronde als een tweede bron of de koers het bevestigt" : "genoteerd"}).`);
    noted++;
  }
  return noted;
}

/** One "instappen" of the learning trader into the paper portfolio, within the limits. Returns a short note. */
// Entries are handled one at a time (16 Dec): three traders bought the same coin in the same second, and parallel
// entries all passed the checks (one per coin, 5 open at most) before any of them was stored.
// 21 Dec: that queue only holds within one process (a deploy runs the old and new server side by side for a moment), so
// the final check and the insert also run under one database lock (paperEnterUnqueued is that path on its own).
let entryQueue: Promise<unknown> = Promise.resolve();
export function paperEnter(s: PaperSignal, deps: { quote?: QuoteFn; now?: Date } = {}): Promise<string> {
  const run = entryQueue.then(() => paperEnterNow(s, deps));
  entryQueue = run.catch(() => undefined);
  return run;
}
/** The entry without the in-process queue: what a second server would do. Safe by the database lock alone. */
export const paperEnterUnqueued = (s: PaperSignal, deps: { quote?: QuoteFn; now?: Date } = {}) => paperEnterNow(s, deps);

/** One fixed key for pg_advisory_xact_lock: every paper entry's final check and insert, one at a time. */
const PAPER_ENTRY_LOCK = 72_122_021;

async function paperEnterNow(s: PaperSignal, deps: { quote?: QuoteFn; now?: Date } = {}): Promise<string> {
  const now = deps.now ?? s.at;
  const start = await paperStart(now);
  if (s.at.getTime() < Date.parse(start.at)) return "papier: van vóór de start";
  if (await db.paperTrade.findUnique({ where: { journalId: s.journalId } })) return "papier: al verwerkt";
  const v = await paperValue();
  const today = await dayStart(dayOf(now), start);
  // The limits and the way of selling as the self-improvement loop has them now (14 Dec; paper only).
  const levers = await currentLevers();
  const limits = limitsOf(levers);
  let stake = stakeFor(s.score, v.equityEur, limits);
  // 21 Dec: an on-chain coin whose safety check could not run gets half the stake (never a blind full bet, never a skip
  // on principle). Hyperliquid has no token check.
  const unchecked = s.chain !== "hyperliquid" && s.safety == null;
  if (unchecked) { const half = cents(stake / 2); stake = half >= PAPER.minTicket ? half : 0; }
  const openedToday = await db.paperTrade.count({ where: { openedAt: { gte: pragueMidnight(dayOf(now)) } } });
  // One position per coin, whatever the side (21 Dec).
  const already = Boolean(await db.paperTrade.findFirst({ where: { symbol: s.symbol, closedAt: null } }));
  const scam = already ? null : await entryScamCheck({ symbol: s.symbol, label: s.label, chain: s.chain }, now);
  const no = paperGate({ open: slotsTaken(v.rows), dayResultEur: v.equityEur - today.equityEur, cashEur: v.cashEur, stakeEur: stake, already, scam, openedToday }, limits);
  if (no) {
    if (no !== "zit er al in") await agentLogger(LEARNER_ID).info(`Papieren portefeuille: ${s.label} niet gekocht (${no}).`);
    return `papier: niet (${no})`;
  }
  if (unchecked) await agentLogger(LEARNER_ID).info(`Papieren portefeuille: ${s.label}: veiligheidscheck kon niet lopen, halve inzet (€${stake.toFixed(2).replace(".", ",")}).`);
  const slip = s.chain === "solana" ? await (deps.quote ?? ((m, usd) => quoteRoundTrip(m, usd)))(s.symbol, stake / config.budget.usdToEur).catch(() => null) : null;
  const c = sideCost(s.chain, slip);
  const exitRule = exitRuleOf(levers, s.source);
  // The final check and the insert under one database lock (21 Dec): what is open now, as stored, not as read above.
  const refused = await db.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(`SELECT pg_advisory_xact_lock(${PAPER_ENTRY_LOCK})`);
    if (await tx.paperTrade.findUnique({ where: { journalId: s.journalId }, select: { id: true } })) return "al verwerkt";
    const rows = await tx.paperTrade.findMany();
    if (rows.some((r) => !r.closedAt && r.symbol === s.symbol)) return "zit er al in";
    if (slotsTaken(rows) >= limits.maxOpen) return `al ${limits.maxOpen} posities open`;
    if (valuation(rows.map(asPos), start.startEur).cashEur < stake) return "niet genoeg cash op papier";
    await tx.paperTrade.create({
      data: {
        journalId: s.journalId, label: s.label.slice(0, 40), symbol: s.symbol, chain: s.chain, source: s.source, side: s.side, stakeEur: stake,
        entryPx: s.priceUsd, cost: c.cost, costBasis: c.basis, slippage: slip ? (slip as object) : undefined, score: s.score, reason: s.reason.slice(0, 300),
        features: { ...s.features, ...(s.safety ? { safety: s.safety } : {}) } as object, exitRule, openedAt: s.at, best: s.priceUsd, lastPx: s.priceUsd, lastPxAt: s.at,
      },
    });
    return null;
  }, { maxWait: 30_000, timeout: 30_000 });
  if (refused === "al verwerkt") return "papier: al verwerkt";
  if (refused) {
    if (refused !== "zit er al in") await agentLogger(LEARNER_ID).info(`Papieren portefeuille: ${s.label} niet gekocht (${refused}).`);
    return `papier: niet (${refused})`;
  }
  const costText = c.basis === "jupiter" ? `kosten ${(c.cost * 100).toFixed(1)}% per kant volgens Jupiter (${slip!.route.join(" → ") || "route onbekend"})` : `kosten ${(c.cost * 100).toFixed(1)}% per kant`;
  await agentLogger(LEARNER_ID).info(`Papieren portefeuille: ${s.label} (${s.chain}${s.side === "short" ? ", short" : ""}) gekocht voor €${stake.toFixed(2).replace(".", ",")}, ${costText}; verkoopt: ${ruleLabel(exitRule as PaperRuleId, exitParamsOf(levers, s.chain))}. ${s.reason}`);
  return `papier: gekocht €${stake.toFixed(2)}`;
}

/**
 * Every 15 minutes: the open paper positions priced, the chosen way of selling applied (the trader's sell as fallback,
 * at the price he sold), and the value of the hour stored. Safe to re-run.
 */
export async function paperMark(deps: { prices?: PriceFn; hlMids?: () => Promise<Map<string, number>>; btc?: () => Promise<number | null>; now?: Date } = {}) {
  const now = deps.now ?? new Date();
  const start = await paperStart(now, deps.btc);
  // The one-time restart of 21 Dec (idempotent): the dead BROK positions closed once, after the review.
  if (now.getTime() >= RESTART_FROM) await paperRestart(now).catch((e: Error) => agentLogger(LEARNER_ID).warn(`Papieren portefeuille: herstart mislukt: ${e.message.slice(0, 160)}`));
  const open = await db.paperTrade.findMany({ where: { closedAt: null } });
  const known = new Map<string, number>();
  const liquidity = new Map<string, number>();
  const byChain = new Map<string, Set<string>>();
  for (const p of open.filter((x) => x.chain !== "hyperliquid")) {
    const c = dexChain(p.chain);
    if (c) byChain.set(c, (byChain.get(c) ?? new Set()).add(p.symbol));
  }
  for (const [c, set] of byChain) {
    try {
      for (const [k, v] of await (deps.prices ?? fetchPrices)(c, [...set].slice(0, 30))) {
        known.set(`chain|${k}`, v.priceUsd);
        if (Number.isFinite(v.liquidityUsd)) liquidity.set(k, v.liquidityUsd);
      }
    } catch { /* stays unpriced */ }
  }
  if (open.some((p) => p.chain === "hyperliquid")) {
    for (const [k, v] of await (deps.hlMids ?? (() => fetchHlMids()))().catch(() => new Map<string, number>())) known.set(`hl|${k}`, v);
  }
  const journal = new Map((await db.journalEntry.findMany({ where: { id: { in: open.map((p) => p.journalId) } }, select: { id: true, closedAt: true, exitPrice: true, exitReason: true } })).map((e) => [e.id, e]));
  const levers = await currentLevers();
  // Scam evidence per open position (21 Dec): the warnings on X noted on it, and warnings our own research confirmed.
  const research = open.length ? await db.marketSignal.findMany({
    where: { kind: RESEARCH_CONFIRMED, knownAt: { gte: new Date(now.getTime() - 7 * DAY_MS), lte: now }, coins: { hasSome: open.flatMap(coinKeys) } }, select: { coins: true, value: true },
  }) : [];
  let sold = 0, closed = 0;
  for (const p of open) {
    const market = known.get(p.chain === "hyperliquid" ? `hl|${p.symbol}` : `chain|${p.symbol.toLowerCase()}`);
    const evidence: ScamEvidence[] = [
      ...(Array.isArray(p.xWarnings) ? (p.xWarnings as { reason?: string; url?: string | null }[]) : []).map((w) => ({ reason: String(w.reason ?? ""), url: w.url ?? null, source: "x" as const })),
      ...research.filter((r) => r.coins.some((k) => coinKeys(p).includes(k)) && (r.value as { type?: string })?.type === "warning")
        .map((r) => ({ reason: String((r.value as { claim?: string }).claim ?? "waarschuwing"), url: null, source: "onderzoek" as const })),
    ];
    const pxNow = market ?? p.lastPx;
    const scam = pxNow != null ? scamExit({ warnings: evidence, ret: posReturn(asPos(p), pxNow), liquidityUsd: p.chain === "hyperliquid" ? null : liquidity.get(p.symbol.toLowerCase()) ?? null, chain: p.chain }) : null;
    if (scam && pxNow != null) {
      // Sold at the market (the last price when none came in), with the same paper costs as every sale.
      await closeAt(p, pxNow, now, scam);
      closed++;
      continue;
    }
    const j = journal.get(p.journalId);
    const traderClosed = Boolean(j?.closedAt && j.exitPrice != null);
    const params = exitParamsOf(levers, p.chain);
    const rule = p.exitRule as PaperRuleId;
    // The trader's sell counts at his price; without any price nothing can be decided (after 7 days: the last price).
    const usesTrader = rule === "follow" || rule === "ladder" || rule === "time24";
    const px = traderClosed && usesTrader ? j!.exitPrice! : market ?? (traderClosed ? j!.exitPrice! : null);
    const age = now.getTime() - p.openedAt.getTime();
    if (px == null) {
      if (age >= (params.maxHoldH ?? 168) * 3600_000 && p.lastPx != null) { await closeAt(p, p.lastPx, now, `${(params.maxHoldH ?? 168) === 168 ? "max 7 dagen" : "houdtijd voorbij"} (geen nieuwe prijs)`); closed++; }
      continue;
    }
    const step = planPaperExit(rule, params, { side: p.side, entry: p.entryPx, openedAt: p.openedAt, best: p.best, soldShare: p.soldShare }, px, now, traderClosed);
    if (step.action === "close") {
      await closeAt({ ...p, best: step.best }, px, now, step.reason === "trader verkocht" ? j?.exitReason ?? step.reason : step.reason);
      closed++;
      continue;
    }
    const sales = Array.isArray(p.sales) ? (p.sales as object[]) : [];
    if (step.action === "half") {
      const part = sellPart(asPos(p), 0.5, px);
      await db.paperTrade.update({ where: { id: p.id }, data: {
        soldShare: p.soldShare + part.share, realizedEur: p.realizedEur + part.pnlEur, best: step.best, lastPx: px, lastPxAt: now,
        sales: [...sales, { at: now.toISOString(), share: part.share, px, pnlEur: part.pnlEur, reason: step.reason }] as object,
      } });
      await agentLogger(LEARNER_ID).info(`Papieren portefeuille: ${p.label} ${step.reason} (${part.pnlEur >= 0 ? "+" : "−"}€${Math.abs(part.pnlEur).toFixed(2).replace(".", ",")}).`);
      sold++;
      continue;
    }
    await db.paperTrade.update({ where: { id: p.id }, data: { best: step.best, lastPx: px, lastPxAt: now } });
  }
  const v = await paperValue();
  const btc = await (deps.btc ?? btcNow)().catch(() => null);
  const hour = now.toISOString().slice(0, 13);
  await db.paperEquity.upsert({
    where: { hour },
    create: { hour, at: now, equityEur: v.equityEur, cashEur: v.cashEur, openEur: v.openEur, open: v.openCount, btcUsd: btc },
    update: { at: now, equityEur: v.equityEur, cashEur: v.cashEur, openEur: v.openEur, open: v.openCount, btcUsd: btc },
  });
  return { open: v.openCount, sold, closed, equityEur: v.equityEur, started: start.at };
}

async function closeAt(p: Row, px: number, now: Date, reason: string) {
  const part = sellPart(asPos(p), 1, px);
  const pnl = p.realizedEur + part.pnlEur;
  const sales = Array.isArray(p.sales) ? (p.sales as object[]) : [];
  await db.paperTrade.update({ where: { id: p.id }, data: {
    closedAt: now, exitPx: px, exitReason: reason, pnlEur: pnl, soldShare: 1, realizedEur: pnl, lastPx: px, lastPxAt: now, best: p.best,
    sales: [...sales, { at: now.toISOString(), share: part.share, px, pnlEur: part.pnlEur, reason }] as object,
  } });
  await agentLogger(LEARNER_ID).info(`Papieren portefeuille: ${p.label} verkocht (${reason}): ${pnl >= 0 ? "+" : "−"}€${Math.abs(pnl).toFixed(2).replace(".", ",")} op €${p.stakeEur.toFixed(2).replace(".", ",")}.`);
}

const label = (r: Row) => r.label;

// ---------- The restart of 21 Dec (Jarne: "begin terug met de €80 die we nog hebben") ----------

export const RESTART_KEY = "paper.restart";
/** The restart runs from this moment on, once. */
export const RESTART_FROM = Date.parse("2026-12-21T00:00:00Z");
const MONTHS = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
const dayNl = (d: Date) => { const [, m, dd] = dayOf(d).split("-"); return `${Number(dd)} ${MONTHS[Number(m) - 1]}`; };
const euro = (x: number) => `€${x.toFixed(2).replace(".", ",")}`;

export interface RestartMistake { title: string; facts: string[]; why: string; fix: string; lesson: string }
export interface PaperRestart {
  at: string; day: string; equityEur: number; cashEur: number; closed: number; freedEur: number;
  positions: { label: string; stakeEur: number; pnlEur: number; exitPx: number; reason: string }[];
  mistakes: RestartMistake[];
}

/**
 * Once (from 21 Dec): the open positions that are dead (−80% or worse) and carry a scam call on X are closed at their own
 * last price with the paper costs, so what they are still worth goes back to cash; nothing is reset (the €100 start, the
 * history and the value series stay). The post-mortem of both mistakes is stored for the dashboard and its lessons go
 * into the lesson store, to be tested like every other lesson. Safe to re-run: the second call returns the first result.
 */
export async function paperRestart(now = new Date()): Promise<PaperRestart> {
  const prev = await getSetting<PaperRestart>(RESTART_KEY);
  if (prev) return prev;
  const open = await db.paperTrade.findMany({ where: { closedAt: null }, orderBy: { openedAt: "asc" } });
  const warnsOf = (r: Row) => (Array.isArray(r.xWarnings) ? (r.xWarnings as { at: string; knownAt?: string; reason: string; url: string | null }[]) : []).filter((w) => SCAM_RE.test(w.reason));
  const dead = open.filter((r) => r.lastPx != null && !takesSlot(retNow(r)) && warnsOf(r).length);
  const positions: PaperRestart["positions"] = [];
  const blockedSince = dead.length ? dead[0].openedAt : now;
  const refusedFull = await db.log.count({ where: { agentId: LEARNER_ID, message: { contains: "niet gekocht (al " }, createdAt: { gte: blockedSince, lte: now } } });
  for (const r of dead) {
    const w = warnsOf(r)[0];
    const reason = `scamwaarschuwing op X (${dayNl(new Date(w.knownAt ?? w.at))}), gesloten op ${dayNl(now)} na review`;
    const pnl = r.realizedEur + sellPart(asPos(r), 1, r.lastPx!).pnlEur;
    await closeAt(r, r.lastPx!, now, reason);
    positions.push({ label: r.label, stakeEur: r.stakeEur, pnlEur: cents(pnl), exitPx: r.lastPx!, reason });
  }
  const v = await paperValue();
  const mistakes: RestartMistake[] = [];
  const byCoin = new Map<string, Row[]>();
  for (const r of dead) byCoin.set(r.symbol, [...(byCoin.get(r.symbol) ?? []), r]);
  const rises = new Set<string>();
  for (const rows of byCoin.values()) {
    const first = rows[0], last = rows.at(-1)!;
    const stake = rows.reduce((a, r) => a + r.stakeEur, 0);
    const loss = positions.filter((p) => p.label === first.label).reduce((a, p) => a + p.pnlEur, 0);
    const w = warnsOf(first)[0];
    const f = (first.features ?? {}) as Record<string, unknown>;
    if (f.voorloop6u === "200%+") rises.add(first.label);
    const ms = last.openedAt.getTime() - first.openedAt.getTime();
    const days = Math.max(1, Math.round((now.getTime() - first.openedAt.getTime()) / DAY_MS));
    mistakes.push({
      title: `${first.label} ${rows.length}× gekocht binnen ${(ms / 1000).toFixed(1).replace(".", ",")} s (${dayNl(first.openedAt)}), samen ${euro(stake)}`,
      facts: [`${rows.length} verschillende signalen (bron ${first.source}, score ${Math.round(first.score)}) kwamen in dezelfde seconde binnen`, `samen ${euro(stake)} = ${Math.round(stake)}% van de portefeuille in één munt`, `resultaat ${euro(loss)} (${Math.round((loss / stake) * 100)}%)`,
        ...(f.voorloop6u ? [`al ${f.voorloop6u} gestegen in de 6 uur voor de instap`] : [])],
      why: "Elke instap werd los getoetst terwijl de vorige nog niet bewaard was: de regels \"één positie per munt\" en \"hoogstens 5 open\" zagen elkaar niet (een race). Daarbovenop kocht hij op de piek na een enorme stijging, met de hoogste score, zonder tweede controle.",
      fix: "16 dec: instappen één voor één in het proces. 21 dec: de laatste controle en de aankoop onder één databaseslot (ook over twee servers heen), één positie per munt ongeacht de richting, en elke instap opnieuw nagekeken op scammeldingen (X 7 dagen, eigen onderzoek, eerdere scamverkoop); zonder veiligheidscheck halve inzet.",
      lesson: `${RISK_LABEL[RISK_LESSON.guard]}${rises.has(first.label) ? "; en een les in de test: instappen na 200%+ stijging in 6 uur doet het slechter" : ""}`,
    });
    mistakes.push({
      title: `${first.label} niet verkocht na een scammelding op X (${dayNl(new Date(w.knownAt ?? w.at))})`,
      facts: [`melding: "${w.reason.slice(0, 100)}"${w.url ? ` (${w.url})` : ""}`, `de posities stonden op ${Math.round((retNow(first) ?? 0) * 100)}% en vulden alle ${rows.length >= 5 ? 5 : rows.length} plaatsen`,
        `${days} dagen geen enkele nieuwe trade; ${refusedFull} instap(pen) geweigerd omdat alles vol zat`],
      why: "Een waarschuwing over een open positie werd alleen genoteerd (\"nooit gedwongen verkocht\"), en een positie op −90% telde nog als volle plaats. De koers was al ingestort, dus verkopen had weinig geld gered, maar de dode posities blokkeerden het hele handelen: stilstaan is ook verlies.",
      fix: "21 dec: verkopen bij de volgende ronde op geloofwaardig scambewijs (een scammelding die een tweede bron of de koers bevestigt, of een lege pool), met dezelfde kosten; een positie op −80% of slechter telt niet meer als open plaats; een munt die we op scambewijs verkochten, nooit opnieuw.",
      lesson: SCAM_LESSON_LABEL,
    });
  }
  // The lessons, tested like every other: the guard and the scam exit on the paper trades from now on, the run-up on the journal.
  if (dead.length) {
    await proposeLessons("portfolio", [{ key: RISK_LESSON.guard, label: RISK_LABEL[RISK_LESSON.guard], direction: "win", testFrom: now, why: `Uit de review van ${dayNl(now)}: ${mistakes[0]?.title}.` }], "post-mortem");
    await proposeLessons("portfolio", [{ key: RISK_LESSON.scamExit, label: SCAM_LESSON_LABEL, direction: "win", testFrom: now, why: `Uit de review van ${dayNl(now)}: ${mistakes[1]?.title}; ${dead.length} dode posities blokkeerden alle plaatsen.` }], "post-mortem");
    if (rises.size) await proposeLessons("trade", [{ key: "voorloop6u=200%+", direction: "lose", testFrom: now, why: `${[...rises].join(", ")}: gekocht na 200%+ stijging in 6 uur en ${Math.round(DEAD_RET * -100)}%+ verloren (review ${dayNl(now)}).` }], "post-mortem");
  }
  const out: PaperRestart = {
    at: now.toISOString(), day: dayOf(now), equityEur: v.equityEur, cashEur: v.cashEur, closed: positions.length, freedEur: cents(positions.reduce((a, p) => a + p.stakeEur + p.pnlEur, 0)), positions, mistakes,
  };
  await setSetting(RESTART_KEY, out);
  if (positions.length) {
    await agentLogger(LEARNER_ID).info(`Papieren portefeuille herstart op ${dayNl(now)} met ${euro(v.equityEur)}: ${positions.length} dode posities (${[...byCoin.values()].map((r) => r[0].label).join(", ")}) gesloten na de review, ${euro(out.freedEur)} terug naar cash. Post-mortem: ${mistakes.map((m) => m.title).join("; ")}.`);
    await toDigest("trader", `Papier herstart ${dayNl(now)} met ${euro(v.equityEur)}: ${positions.length} dode posities gesloten, plaatsen weer vrij; fouten en lessen op het dashboard`, { kind: "paper_restart", key: "paper-restart", now });
  }
  return out;
}
const SCAM_LESSON_LABEL = RISK_LABEL[RISK_LESSON.scamExit];

/** The day's facts for the message and the dashboard. */
async function dayFacts(now: Date) {
  const day = dayOf(now);
  const v = await paperValue();
  const start = v.start ?? (await paperStart(now));
  const ds = await dayStart(day, start);
  const btc = await btcNow().catch(() => null);
  const midnight = pragueMidnight(day);
  const closedToday = v.rows.filter((r) => r.closedAt && r.closedAt >= midnight);
  return {
    v, start,
    facts: {
      day, startDay: dayOf(start.at), equityEur: v.equityEur, dayResultEur: v.equityEur - ds.equityEur,
      btcSinceStart: btc != null && start.btcUsd ? btc / start.btcUsd - 1 : null,
      btcToday: btc != null && ds.btcUsd ? btc / ds.btcUsd - 1 : null,
      opened: v.rows.filter((r) => r.openedAt >= midnight).length,
      closed: closedToday.map((r) => ({ label: label(r), pnlEur: r.pnlEur ?? 0, exitReason: r.exitReason })),
      open: v.rows.filter((r) => !r.closedAt).sort((a, b) => a.openedAt.getTime() - b.openedAt.getTime()).map((r) => ({ label: label(r), stakeEur: r.stakeEur, pct: r.lastPx != null ? posReturn(asPos(r), r.lastPx) : null })),
      stoppedToday: v.equityEur - ds.equityEur <= -PAPER.dayLossEur,
    },
  };
}

/** 20:58 Prague: the day stored for the dashboard, and one line for the evening digest (21:05). Once per day. */
export async function paperDaily(deps: { now?: Date; send?: (text: string) => Promise<void>; taskId?: string } = {}) {
  const now = deps.now ?? new Date();
  const { facts } = await dayFacts(now);
  const text = dailyMessage(facts);
  const seen = await db.paperDay.findUnique({ where: { day: facts.day } });
  await db.paperDay.upsert({
    where: { day: facts.day },
    create: { day: facts.day, equityEur: facts.equityEur, resultEur: facts.dayResultEur, btcPct: facts.btcToday, text },
    update: { equityEur: facts.equityEur, resultEur: facts.dayResultEur, btcPct: facts.btcToday, text },
  });
  // 12 Dec: one line in the evening digest (21:05); the full text is stored for the dashboard.
  if (!seen) await (deps.send ?? ((t: string) => toDigest("trader", t, { kind: "paper_daily", key: "paper-daily", now })))(digestLine(facts));
  await done("paper_daily", `Papieren portefeuille: ${text.split("\n")[1]}; ${text.split("\n")[2]}`, undefined, deps.taskId, now);
  return { sent: !seen, equityEur: facts.equityEur, dayResultEur: facts.dayResultEur };
}

const SAFETY_SKIP = "overslaan: veiligheid";

/** The safety check's verdict at entry: the feature when it was stored, else worked out from the stored report. */
function safetyOf(r: Row): string | null {
  const f = (r.features ?? {}) as { veilig?: string; safety?: SafetyReport };
  return f.veilig ?? (f.safety ? safetyFeatures(f.safety, r.chain).veilig ?? null : null);
}

/** Everything the dashboard shows of the paper portfolio. */
export async function paperView(now = new Date()) {
  const { v, start, facts } = await dayFacts(now);
  const equity = await db.paperEquity.findMany({ orderBy: { at: "asc" }, select: { at: true, equityEur: true, btcUsd: true } });
  const study = await loadPaperExits();
  const blocked = await db.journalEntry.findMany({ where: { reason: { startsWith: SAFETY_SKIP } }, orderBy: { at: "desc" }, take: 10, select: { at: true, label: true, symbol: true, market: true, reason: true } });
  const days = await db.paperDay.findMany({ orderBy: { day: "desc" }, take: 14, select: { day: true, equityEur: true, resultEur: true, btcPct: true } });
  const b0 = start.btcUsd ?? equity.find((x) => x.btcUsd != null)?.btcUsd ?? null;
  const rows = [...v.rows].sort((a, b) => b.openedAt.getTime() - a.openedAt.getTime());
  const trade = (r: Row) => ({
    id: r.id, label: r.label, chain: r.chain, source: r.source, side: r.side, stakeEur: r.stakeEur, score: r.score, reason: r.reason, openedAt: r.openedAt, entryPx: r.entryPx,
    cost: r.cost, costBasis: r.costBasis, slippage: r.slippage, exitRule: ruleLabel(r.exitRule as PaperRuleId, paramsFor(r.chain)), closedAt: r.closedAt, exitPx: r.exitPx, exitReason: r.exitReason,
    pnlEur: r.closedAt ? r.pnlEur : r.realizedEur + (r.lastPx != null ? r.stakeEur * (1 - r.soldShare) * posReturn(asPos(r), r.lastPx) : 0),
    pct: r.closedAt ? (r.pnlEur ?? 0) / r.stakeEur : r.lastPx != null ? posReturn(asPos(r), r.lastPx) : null, soldShare: r.soldShare, sales: r.sales,
    safety: safetyOf(r),
    xWarnings: Array.isArray(r.xWarnings) ? (r.xWarnings as { at: string; knownAt: string; reason: string; url: string | null }[]) : [],
  });
  return {
    start, startEur: start.startEur, equityEur: v.equityEur, cashEur: v.cashEur, openEur: v.openEur,
    sinceStart: v.equityEur / start.startEur - 1, btcSinceStart: facts.btcSinceStart, today: { resultEur: facts.dayResultEur, btc: facts.btcToday, stopped: facts.stoppedToday },
    // The curve: the portfolio's value and BTC since the start, both in % (BTC from the first hour that had a price).
    series: equity.map((e) => ({ at: e.at, equityEur: e.equityEur, pct: e.equityEur / start.startEur - 1, btc: e.btcUsd != null && b0 ? e.btcUsd / b0 - 1 : null })),
    open: rows.filter((r) => !r.closedAt).map(trade),
    trades: rows.slice(0, 100).map(trade),
    limits: limitsText(limitsOf(await currentLevers())),
    exits: study ? {
      at: study.at, trades: study.trades, available: study.available ?? null, fetched: study.fetched ?? null, coins: study.coins, errors: study.errors,
      plan: Object.fromEntries(Object.entries(study.plan).map(([k, x]) => [k, { rule: x.rule, label: ruleLabel(x.rule, paramsFor(k === "hyperliquid" ? "hyperliquid" : "solana")), basis: GROUP_LABEL[x.basis] }])),
      groups: Object.entries(study.groups).map(([g, c]) => ({ group: g, label: GROUP_LABEL[g as keyof typeof GROUP_LABEL], plan: c!.plan, picked: c!.picked, confirmed: c!.confirmed, note: c!.note, n: c!.n,
        rules: Object.entries(c!.stats).map(([id, s]) => ({ id, label: c!.labels[id as PaperRuleId], ...s })) })),
    } : null,
    blocked: blocked.map((b) => ({ at: b.at, label: b.label ?? b.symbol, market: b.market, reason: b.reason })),
    days,
    // 21 Dec: the restart with what was left, and the post-mortem of the BROK mistakes.
    restart: await getSetting<PaperRestart>(RESTART_KEY),
  };
}

export { SAFETY_SKIP };
