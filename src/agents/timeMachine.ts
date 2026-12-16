// The time machine on the paper trading (Jarne's video idea, 16 Dec). Every half hour each new paper entry of the
// patterns, Hyperliquid and learning-trader strategies, the learning trader's €100 paper portfolio and the swing test
// gets its odds: the coin's own price history from BEFORE the entry (Hyperliquid's or GeckoTerminal's hourly candles,
// free; the swing test's cached daily candles) is replayed 2,000 times (src/lib/timeMachine.ts) against the trade's
// take-profit and stop, and the stake that would lose a fixed paper budget at the stop is written next to it.
// Observe only: this never changes which trades are taken, their size or their exits, and it calls no order or trading
// endpoint (it reads public candles and writes the `timeMachine` column). Once a week a study asks whether high odds
// really did better; its line goes to the learning trader's post-mortem, the swing retro and the pattern explanation as
// evidence for hypotheses. It never changes live behaviour by itself.
import { Prisma } from "@prisma/client";
import { db, getSetting, setSetting } from "../db.js";
import { tokenCandles } from "../integrations/geckoterminal.js";
import { fetchHlCandles } from "../integrations/hyperliquid.js";
import { COST, HL_COST, SMART, STAKE_EUR, STRATEGIES, pnlEur } from "../lib/copytrade.js";
import { EXITS } from "../lib/exitSim.js";
import { exitParamsOf, limitsOf } from "../lib/levers.js";
import { rng } from "../lib/leverReplay.js";
import type { Candle } from "../lib/marketContext.js";
import { RULE_PARAMS } from "../lib/paperExits.js";
import { COST as SWING_COST, DEFAULT_PARAMS, MAX_SHARE, START_EUR, daysBetween } from "../lib/swing.js";
import { type Bar, type OddsStudy, bracketText, oddsStudy, riskSize, simulateOdds, studyLine, timeMachineLine, tmSettings } from "../lib/timeMachine.js";
import { busy, done } from "./learnerActivity.js";
import { currentLevers } from "./learnerLevers.js";
import { exitPlan } from "./copytradeExits.js";
import { loadSwingPaper } from "./swingPaper.js";
import { STUDY_KEY } from "./timeMachineEvidence.js";

const H = 3600_000;
const DAY = 86_400_000;
export const SETTINGS_KEY = "timemachine.settings";
/** The copy-trade strategies it looks at: the patterns strategy, Hyperliquid paper and the learning trader's own picks. */
export const TM_STRATEGIES = ["patterns", "hl", "brain"];
/** Entries older than this are not backfilled (the free candle sources do not reach further back). */
export const TM_DAYS = 90;
/** History before the entry asked for: 60 days of hourly candles (Hyperliquid), or what GeckoTerminal gives (~41 days). */
const HISTORY_DAYS = 60;
const SWING_HISTORY_DAYS = 730;

export type Interval = "1h" | "1d";
export interface TmRecord {
  v: 1;
  at: string;
  method: string;
  interval: Interval;
  /** Where the take-profit and stop come from */
  basis: string;
  bracket: { tp: number; sl: number; horizon: number; interval: Interval };
  text: string;
  odds: { n: number; pTakeProfit: number; pStop: number; pNeither: number; medianResult: number; medianEnd: number; bars: number; starts: number } | null;
  /** The stake that loses the paper budget at the stop, within the caps of that strategy (the actual stake is unchanged) */
  size: { budgetEur: number; stakeEur: number; lossAtStopEur: number; capEur: number | null; capped: boolean };
  skipped?: string;
}

export interface Bracket { tp: number; sl: number; hours: number; basis: string }

/** The take-profit and stop a copy-trade paper position is measured against. */
export function copyBracket(strategy: string, chain: string, plan: string | null): Bracket {
  if (strategy === "smart" || strategy === "smart_solo") return { tp: SMART.takeProfit, sl: -SMART.stopLoss, hours: 48, basis: "winstdoel en stop-loss van de strategie" };
  if (chain === "hyperliquid") {
    const x = EXITS.tp_sl;
    return { tp: x.tp!, sl: -x.sl!, hours: x.maxH!, basis: strategy === "patterns" && plan === "tp_sl" ? "het verkoopplan van de strategie" : "maatstaf: winstdoel/stop-loss uit de verkoopstudie" };
  }
  const c = RULE_PARAMS.chain;
  return { tp: c.tp, sl: c.trail, hours: 7 * 24, basis: "maatstaf voor on-chain coins: winstdoel +100%, stop 30% eronder" };
}

/** The same for a position of the €100 paper portfolio: its selling parameters now (the trailing distance when no stop-loss). */
export function paperBracket(chain: string, p: ReturnType<typeof exitParamsOf>): Bracket {
  return { tp: p.tp, sl: p.sl || p.trail, hours: Math.min(p.maxHoldH ?? 168, 168), basis: p.sl ? "winstdoel en stop-loss van de papieren portefeuille" : `winstdoel van de papieren portefeuille, de meeschuivende stop (${Math.round(p.trail * 100)}%) als stop` };
}

/** And for a swing position: the exit plan fixed at entry (half at the target, the first stop, the time stop). */
export function swingBracket(t: { entryPx: number; openDay: string; plan: { stop0: number; risk: number; tp: number | null; timeDay: string } }): Bracket {
  const tpPx = t.plan.tp ?? t.entryPx + DEFAULT_PARAMS.tpR * t.plan.risk;
  return { tp: tpPx / t.entryPx - 1, sl: 1 - t.plan.stop0 / t.entryPx, hours: 24 * Math.max(1, Math.min(120, daysBetween(t.openDay, t.plan.timeDay))), basis: "het verkoopplan bij instap (helft op het doel, eerste stop, tijdstop)" };
}

/** A stable seed per position: the same position always gives the same draws. */
const seedOf = (id: string) => { let x = 2166136261; for (const ch of id) x = Math.imul(x ^ ch.charCodeAt(0), 16777619); return x >>> 0; };

/** Odds and size of one entry, from history before `at` only. */
export function recordFor(o: { id: string; at: number; price: number; side: string; history: Bar[]; interval: Interval; bracket: Bracket; cost: number; caps: number[]; budgetEur: number; n: number; now: Date }): TmRecord {
  const horizon = o.interval === "1d" ? Math.max(1, Math.round(o.bracket.hours / 24)) : Math.round(o.bracket.hours);
  const odds = simulateOdds({ history: o.history, entry: { at: o.at, price: o.price, side: o.side }, takeProfit: o.bracket.tp, stopLoss: o.bracket.sl, horizon, n: o.n, rng: rng(seedOf(o.id)) });
  const size = riskSize({ budgetEur: o.budgetEur, side: o.side, stopLoss: o.bracket.sl, cost: o.cost, caps: o.caps });
  const before = o.history.filter((b) => b.t < o.at).length;
  return {
    v: 1, at: o.now.toISOString(), method: "blok-bootstrap op de eigen koersgeschiedenis van vóór de instap", interval: o.interval, basis: o.bracket.basis,
    bracket: { tp: o.bracket.tp, sl: o.bracket.sl, horizon, interval: o.interval }, text: bracketText({ tp: o.bracket.tp, sl: o.bracket.sl, horizon, interval: o.interval }),
    odds: odds ? { n: odds.n, pTakeProfit: odds.pTakeProfit, pStop: odds.pStop, pNeither: odds.pNeither, medianResult: odds.medianResult, medianEnd: odds.medianEnd, bars: odds.bars, starts: odds.starts } : null,
    size: { budgetEur: o.budgetEur, stakeEur: size.stakeEur, lossAtStopEur: size.lossAtStopEur, capEur: size.capped, capped: size.capped != null },
    ...(odds ? {} : { skipped: `te weinig koersgeschiedenis vóór de instap (${before} ${o.interval === "1d" ? "dagen" : "uur"})` }),
  };
}

export type CandleFn = (chain: string, symbol: string, start: Date, end: Date) => Promise<Candle[]>;
const defaultCandles: CandleFn = (chain, sym, s, e) => (chain === "hyperliquid" ? fetchHlCandles(sym, s, e, "1h") : tokenCandles(chain, sym, s, e));

export const loadTmSettings = async () => tmSettings(await getSetting<Record<string, unknown>>(SETTINGS_KEY).catch(() => null));

/**
 * Every half hour: odds and size for the newest paper entries that have none yet. Candles per coin are asked once a run;
 * a coin whose candles cannot be fetched is tried again next run. Safe to re-run.
 */
export async function markTimeMachine(deps: { now?: Date; candles?: CandleFn; limit?: number; maxFetch?: number; pauseMs?: number } = {}) {
  const now = deps.now ?? new Date();
  const since = new Date(now.getTime() - TM_DAYS * DAY);
  const limit = deps.limit ?? 60;
  const s = await loadTmSettings();
  const none = { equals: Prisma.DbNull };
  const copies = await db.copyPosition.findMany({ where: { strategy: { in: TM_STRATEGIES }, openedAt: { gte: since }, timeMachine: none }, orderBy: { openedAt: "desc" }, take: limit });
  const papers = await db.paperTrade.findMany({ where: { openedAt: { gte: since }, timeMachine: none }, orderBy: { openedAt: "desc" }, take: limit });
  const swings = await db.swingTrade.findMany({ where: { timeMachine: none }, orderBy: { openDay: "desc" }, take: limit });

  // Hourly candles per coin, once per run, up to the latest entry that needs them (nothing after it is used anyway).
  const wanted = new Map<string, number>();
  for (const p of copies) wanted.set(`${p.chain}|${p.tokenAddress}`, Math.max(wanted.get(`${p.chain}|${p.tokenAddress}`) ?? 0, p.openedAt.getTime()));
  for (const p of papers) wanted.set(`${p.chain}|${p.symbol}`, Math.max(wanted.get(`${p.chain}|${p.symbol}`) ?? 0, p.openedAt.getTime()));
  const earliest = new Map<string, number>();
  for (const p of copies) earliest.set(`${p.chain}|${p.tokenAddress}`, Math.min(earliest.get(`${p.chain}|${p.tokenAddress}`) ?? Infinity, p.openedAt.getTime()));
  for (const p of papers) earliest.set(`${p.chain}|${p.symbol}`, Math.min(earliest.get(`${p.chain}|${p.symbol}`) ?? Infinity, p.openedAt.getTime()));
  const fetchFn = deps.candles ?? defaultCandles;
  const hist = new Map<string, Bar[]>();
  const errors: string[] = [];
  let fetched = 0;
  for (const [k, end] of wanted) {
    if (fetched >= (deps.maxFetch ?? 25)) break;
    const i = k.indexOf("|");
    try {
      hist.set(k, await fetchFn(k.slice(0, i), k.slice(i + 1), new Date(earliest.get(k)! - HISTORY_DAYS * DAY), new Date(end)));
    } catch (e) {
      errors.push(`${k.slice(i + 1, i + 11)}: ${(e as Error).message.slice(0, 80)}`);
      if (/429/.test((e as Error).message)) break;
    }
    fetched++;
    if (deps.pauseMs) await new Promise((r) => setTimeout(r, deps.pauseMs));
  }

  let marked = 0;
  const plan = (await exitPlan().catch(() => null))?.plan ?? null;
  for (const p of copies) {
    const h = hist.get(`${p.chain}|${p.tokenAddress}`);
    if (!h) continue;
    const rec = recordFor({ id: p.id, at: p.openedAt.getTime(), price: p.entryPrice, side: p.side, history: h, interval: "1h", bracket: copyBracket(p.strategy, p.chain, plan),
      cost: p.chain === "hyperliquid" ? HL_COST : COST, caps: [STAKE_EUR], budgetEur: s.budgetEur, n: s.n, now });
    await db.copyPosition.update({ where: { id: p.id }, data: { timeMachine: rec as unknown as Prisma.InputJsonValue } });
    marked++;
  }
  if (papers.length) {
    const levers = await currentLevers();
    const cap = limitsOf(levers).maxStake;
    for (const p of papers) {
      const h = hist.get(`${p.chain}|${p.symbol}`);
      if (!h) continue;
      const rec = recordFor({ id: p.id, at: p.openedAt.getTime(), price: p.entryPx, side: p.side, history: h, interval: "1h", bracket: paperBracket(p.chain, exitParamsOf(levers, p.chain)),
        cost: p.cost, caps: [cap], budgetEur: s.budgetEur, n: s.n, now });
      await db.paperTrade.update({ where: { id: p.id }, data: { timeMachine: rec as unknown as Prisma.InputJsonValue } });
      marked++;
    }
  }
  if (swings.length) {
    const equity = (await loadSwingPaper().catch(() => null))?.state?.lastEquity ?? START_EUR;
    for (const t of swings) {
      const from = new Date(Date.parse(`${t.openDay}T00:00:00Z`) - SWING_HISTORY_DAYS * DAY).toISOString().slice(0, 10);
      const rows = await db.swingCandle.findMany({ where: { coin: t.coin, day: { gte: from, lt: t.openDay } }, orderBy: { day: "asc" } });
      const h: Bar[] = rows.map((r) => ({ t: Date.parse(`${r.day}T00:00:00Z`), o: r.open, h: r.high, l: r.low, c: r.close }));
      const plan = t.plan as unknown as { stop0: number; risk: number; tp: number | null; timeDay: string };
      // The fill is at the open of the entry day: the candle of the day before has closed by then.
      const rec = recordFor({ id: t.id, at: Date.parse(`${t.openDay}T00:00:00Z`), price: t.entryPx, side: "long", history: h, interval: "1d", bracket: swingBracket({ entryPx: t.entryPx, openDay: t.openDay, plan }),
        cost: SWING_COST, caps: [equity * MAX_SHARE], budgetEur: s.budgetEur, n: s.n, now });
      await db.swingTrade.update({ where: { id: t.id }, data: { timeMachine: rec as unknown as Prisma.InputJsonValue } });
      marked++;
    }
  }
  return { marked, waiting: copies.length + papers.length + swings.length - marked, fetched, errors };
}

// ---------- reading it back ----------

const tmOf = (x: unknown) => (x && typeof x === "object" && (x as TmRecord).v === 1 ? (x as TmRecord) : null);

export interface TmTrade { group: string; label: string; coin: string; openedAt: Date; closed: boolean; ret: number | null; stakeEur: number; tm: TmRecord }

/** Every paper position with a time-machine record (last TM_DAYS days), with its result after costs once closed. */
export async function tmTrades(now = new Date()): Promise<TmTrade[]> {
  const since = new Date(now.getTime() - TM_DAYS * DAY);
  const not = { not: Prisma.DbNull };
  const label = new Map(STRATEGIES.map((s) => [s.id as string, s.label]));
  const out: TmTrade[] = [];
  for (const p of await db.copyPosition.findMany({ where: { strategy: { in: TM_STRATEGIES }, openedAt: { gte: since }, timeMachine: not } })) {
    const tm = tmOf(p.timeMachine);
    if (tm) out.push({ group: p.strategy, label: label.get(p.strategy) ?? p.strategy, coin: p.token, openedAt: p.openedAt, closed: Boolean(p.closedAt && p.exitPrice != null),
      ret: p.closedAt && p.exitPrice != null ? pnlEur(p, p.exitPrice) / p.stakeEur : null, stakeEur: p.stakeEur, tm });
  }
  for (const p of await db.paperTrade.findMany({ where: { openedAt: { gte: since }, timeMachine: not } })) {
    const tm = tmOf(p.timeMachine);
    if (tm) out.push({ group: "papier", label: "Papieren portefeuille €100 (lerende trader)", coin: p.label, openedAt: p.openedAt, closed: p.closedAt != null && p.pnlEur != null,
      ret: p.closedAt && p.pnlEur != null ? p.pnlEur / p.stakeEur : null, stakeEur: p.stakeEur, tm });
  }
  for (const t of await db.swingTrade.findMany({ where: { timeMachine: not } })) {
    const tm = tmOf(t.timeMachine);
    if (tm) out.push({ group: "swing", label: "Swing-test (papier)", coin: t.coin, openedAt: new Date(`${t.openDay}T00:00:00Z`), closed: t.closeDay != null && t.pnlEur != null,
      ret: t.closeDay && t.pnlEur != null ? t.pnlEur / t.stakeEur : null, stakeEur: t.stakeEur, tm });
  }
  return out.sort((a, b) => b.openedAt.getTime() - a.openedAt.getTime());
}

/** Per strategy: the average take-profit odds and what the trades did so far. */
export function summarizeTm(trades: TmTrade[]) {
  const groups = [...new Set(trades.map((t) => t.group))];
  return groups.map((g) => {
    const mine = trades.filter((t) => t.group === g && t.tm.odds);
    const closed = mine.filter((t) => t.closed && t.ret != null);
    const stat = { n: mine.length, avgTp: mine.length ? mine.reduce((a, t) => a + t.tm.odds!.pTakeProfit, 0) / mine.length : null, closed: closed.length,
      wins: closed.filter((t) => t.ret! > 0).length, avgRet: closed.length ? closed.reduce((a, t) => a + t.ret!, 0) / closed.length : null };
    return { group: g, label: trades.find((t) => t.group === g)!.label, ...stat, skipped: trades.filter((t) => t.group === g && !t.tm.odds).length, line: timeMachineLine(stat) };
  });
}

/** What the Copy-trade page shows: one line per strategy and, folded, the odds of each trade. */
export async function timeMachineView(now = new Date()) {
  const trades = await tmTrades(now);
  const study = await getSetting<{ at: string; line: string }>(STUDY_KEY).catch(() => null);
  return {
    settings: await loadTmSettings(),
    strategies: summarizeTm(trades),
    study: study ? { at: study.at, line: study.line } : null,
    trades: trades.slice(0, 60).map((t) => ({
      group: t.group, label: t.label, coin: t.coin, openedAt: t.openedAt, status: t.closed ? "gesloten" : "open", ret: t.ret, stakeEur: t.stakeEur,
      bracket: t.tm.text, basis: t.tm.basis, odds: t.tm.odds && { tp: t.tm.odds.pTakeProfit, stop: t.tm.odds.pStop, neither: t.tm.odds.pNeither, median: t.tm.odds.medianResult },
      riskStakeEur: t.tm.size.stakeEur, lossAtStopEur: t.tm.size.lossAtStopEur, capped: t.tm.size.capped, skipped: t.tm.skipped ?? null,
    })),
  };
}

// ---------- the weekly study ----------

/**
 * Once a week: did trades with high simulated take-profit odds do better than those with low odds (win rate and average
 * result after costs)? Stored, logged, and handed to the learning agents as evidence. It changes nothing by itself.
 */
export async function runTimeMachineStudy(deps: { now?: Date; taskId?: string } = {}) {
  const now = deps.now ?? new Date();
  await busy("tijdmachine-studie: deden trades met een hoge kans op het winstdoel het echt beter?", now);
  const trades = await tmTrades(now);
  const rows = trades.filter((t) => t.closed && t.ret != null && t.tm.odds).map((t) => ({ group: t.group, pTp: t.tm.odds!.pTakeProfit, ret: t.ret!, closedAt: t.openedAt }));
  const study: OddsStudy = oddsStudy(rows);
  const line = studyLine(study);
  await setSetting(STUDY_KEY, { at: now.toISOString(), line, study, lines: Object.fromEntries(study.groups.map((g) => [g.group, studyLine(study, g.group)])) });
  await done("timemachine_study", `${line} Alleen bewijs voor de lessen: verandert niets aan het handelen (papier).`, { groups: study.groups.map((g) => ({ group: g.group, n: g.n, verdict: g.verdict })) }, deps.taskId, now);
  return { n: study.n, line, groups: study.groups.map((g) => ({ group: g.group, n: g.n, verdict: g.verdict })) };
}
