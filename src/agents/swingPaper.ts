// The swing test's €100 paper portfolio (Jarne, 15 Dec), next to the learning trader's: once a day (03:21 Prague, after
// the UTC daily close) the daily candles of the learner's Hyperliquid coins are brought up to date (free, no key, cached
// in SwingCandle), every new closed day goes through the same engine the replay uses (src/lib/swing.ts: fills at the
// open, every position against the exit plan it got at entry, realised profits partly into BTC, new signals at the
// close), the value of the day is stored, the whole rule set is replayed on the history we have, and one line goes into
// the morning digest with both paper results. Paper only: this file reads public candles and never calls any order or
// trading endpoint.
import { db, getSetting, setSetting } from "../db.js";
import { fetchHlCandles } from "../integrations/hyperliquid.js";
import { fits } from "../lib/lessons.js";
import { agentLogger } from "../lib/logger.js";
import { toDigest } from "../lib/notify.js";
import type { Candle } from "../lib/marketContext.js";
import { BTC, type Bar, type ClosedTrade, Market, type Order, type Position, START_EUR, type SwingState, addDays, emptyState, equityOf, holdBtc, runSwing, stepDay, warmup } from "../lib/swing.js";
import { paramsOf } from "../lib/swingLevers.js";
import { currentSwingLevers } from "./swingLearn.js";
import { SWING_ID, swingBusy, swingDone } from "./swingActivity.js";

const STATE_KEY = "swing.paper";
const REPLAY_KEY = "swing.replay";
const DAY = 86_400_000;
/** Liquid Hyperliquid coins with long daily histories; the learner's own Hyperliquid coins are added to these. */
export const CORE = ["BTC", "ETH", "SOL", "XRP", "DOGE", "AVAX", "LINK", "LTC", "BCH", "ADA", "DOT", "ATOM", "NEAR", "APT", "ARB", "OP", "SUI", "INJ", "TIA", "AAVE", "UNI", "BNB", "TRX", "TON", "SEI", "WLD", "LDO", "HYPE"];
export const MAX_COINS = 40;
/** History asked for a coin the first time (Hyperliquid gives every daily candle since the listing). */
export const HISTORY_FROM = "2022-06-01";
/** The replay shown on the dashboard: at most this many days back. */
export const REPLAY_DAYS = 730;

export interface SwingPaper { start: { at: string; day: string; startEur: number; btcUsd: number | null }; lastDay: string; state: SwingState; universe: string[] }
export const loadSwingPaper = () => getSetting<SwingPaper>(STATE_KEY);

const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** The coins: the core list plus the coins the learning trader's journal traded on Hyperliquid in the last 60 days. */
export async function swingUniverse(now = new Date()): Promise<string[]> {
  const rows = await db.journalEntry.groupBy({ by: ["symbol"], where: { domain: "trade", market: "hyperliquid", at: { gte: new Date(now.getTime() - 60 * DAY) } }, _count: true }).catch(() => []);
  const fromJournal = rows.sort((a, b) => b._count - a._count).map((r) => r.symbol).filter((s) => /^[A-Za-z0-9]{2,12}$/.test(s));
  return [...new Set([...CORE, ...fromJournal])].slice(0, MAX_COINS);
}

export type CandleFn = (coin: string, from: Date, to: Date) => Promise<Candle[]>;
const hlDaily: CandleFn = (coin, from, to) => fetchHlCandles(coin, from, to, "1d");

/** Brings every coin's daily candles up to the last closed UTC day (the last 3 stored days are asked again). */
export async function updateSwingCandles(coins: string[], o: { now?: Date; candles?: CandleFn; pauseMs?: number } = {}) {
  const now = o.now ?? new Date();
  const errors: string[] = [];
  let added = 0;
  for (const coin of coins) {
    try {
      const last = await db.swingCandle.findFirst({ where: { coin }, orderBy: { day: "desc" }, select: { day: true } });
      const fromDay = last ? addDays(last.day, -3) : HISTORY_FROM;
      if (last && last.day >= utcDay(now.getTime() - DAY)) continue;
      const raw = await (o.candles ?? hlDaily)(coin, new Date(`${fromDay}T00:00:00Z`), now);
      const bars = raw.filter((c) => c.t + DAY <= now.getTime() && c.t >= Date.parse(`${fromDay}T00:00:00Z`) && [c.o, c.h, c.l, c.c].every((x) => Number.isFinite(x) && x > 0));
      if (!bars.length) continue;
      await db.$transaction([
        db.swingCandle.deleteMany({ where: { coin, day: { gte: fromDay } } }),
        db.swingCandle.createMany({ data: bars.map((c) => ({ coin, day: utcDay(c.t), open: c.o, high: c.h, low: c.l, close: c.c })), skipDuplicates: true }),
      ]);
      added += bars.length;
    } catch (e) {
      errors.push(`${coin}: ${(e as Error).message.slice(0, 80)}`);
    }
    if (o.pauseMs) await new Promise((r) => setTimeout(r, o.pauseMs));
  }
  return { added, errors };
}

/** The cached daily candles as a market. */
export async function loadSwingMarket(coins: string[]): Promise<Market> {
  const rows = await db.swingCandle.findMany({ where: { coin: { in: coins } }, orderBy: [{ coin: "asc" }, { day: "asc" }] });
  const series = new Map<string, Bar[]>();
  for (const r of rows) (series.get(r.coin) ?? series.set(r.coin, []).get(r.coin)!).push({ day: r.day, o: r.open, h: r.high, l: r.low, c: r.close });
  return new Market(series);
}

/** Kept "losing" lessons of the swing test refuse an order whose features match them (out-of-sample lessons only). */
async function lessonSkip(): Promise<(o: Order) => string | null> {
  const lose = await db.lesson.findMany({ where: { domain: "swing", status: "kept", direction: "lose" }, select: { key: true, label: true } }).catch(() => []);
  return (o) => {
    const hit = lose.find((l) => fits(o.features, l.key));
    return hit ? `les: ${hit.label}` : null;
  };
}

const posData = (p: Position | ClosedTrade) => ({
  coin: p.coin, setup: p.setup, signalDay: p.signalDay, openDay: p.openDay, entryPx: p.entry, stakeEur: p.stakeEur, plan: p.plan as object, stop: p.stop, tpDone: p.tpDone,
  soldShare: p.soldShare, realizedEur: p.realizedEur, feesEur: p.feesEur, fundingEur: p.fundingEur, rotatedEur: p.rotatedEur, lastPx: p.lastPx, features: p.features, reason: p.reason.slice(0, 400),
  sales: p.sales as object[],
  ...("closeDay" in p ? { closeDay: p.closeDay, exitPx: p.exitPx, exitReason: p.exitReason, pnlEur: p.pnlEur } : {}),
});
async function mirror(list: (Position | ClosedTrade)[]) {
  for (const p of list) await db.swingTrade.upsert({ where: { id: p.id }, create: { id: p.id, ...posData(p) }, update: posData(p) });
}

const eur = (x: number) => `€${x.toFixed(2).replace(".", ",")}`;
const pc = (x: number | null | undefined) => (x == null ? "–" : `${x >= 0 ? "+" : "−"}${Math.abs(x * 100).toFixed(1).replace(".", ",")}%`);

/** The learning trader's paper value at the end of a UTC day (its last hourly point before the next midnight). */
async function learnerAt(day: string): Promise<number | null> {
  const p = await db.paperEquity.findFirst({ where: { at: { lt: new Date(`${addDays(day, 1)}T00:00:00Z`) } }, orderBy: { at: "desc" }, select: { equityEur: true } });
  return p?.equityEur ?? null;
}

/**
 * The daily run (03:21 Prague): candles, every new closed UTC day through the engine, the value stored, the replay, one
 * digest line. Safe to re-run: a day already processed is never processed again.
 */
export async function swingDaily(deps: { now?: Date; candles?: CandleFn; pauseMs?: number; send?: (line: string) => Promise<void>; taskId?: string } = {}) {
  const now = deps.now ?? new Date();
  await swingBusy("swing: dagkaarsen bijwerken en de nieuwe dag beslissen (papier)", now);
  const prev = await loadSwingPaper();
  const universe = prev?.universe?.length ? [...new Set([...prev.universe, ...(await swingUniverse(now))])].slice(0, MAX_COINS) : await swingUniverse(now);
  const upd = await updateSwingCandles(universe, { now, candles: deps.candles, pauseMs: deps.pauseMs ?? 400 });
  const m = await loadSwingMarket(universe);
  const yesterday = utcDay(now.getTime() - DAY);
  const upTo = m.lastBar(BTC, yesterday)?.day;
  if (!upTo) {
    await swingDone("swing_daily", `Swing: nog geen dagkaarsen van BTC (${upd.errors.slice(0, 2).join("; ") || "geen antwoord"})`, deps.taskId, now);
    return { processed: 0, errors: upd.errors };
  }
  const values = await currentSwingLevers();
  const p = paramsOf(values);
  const btcAt = (d: string) => m.lastBar(BTC, d)?.c ?? null;
  const paper: SwingPaper = prev ?? { start: { at: now.toISOString(), day: upTo, startEur: START_EUR, btcUsd: btcAt(upTo) }, lastDay: addDays(upTo, -1), state: emptyState(), universe };
  paper.universe = universe;
  const days = m.days.filter((d) => d > paper.lastDay && d <= upTo).slice(-30);
  const skip = await lessonSkip();
  const log = agentLogger(SWING_ID);
  const st = paper.state;
  for (const day of days) {
    const ev = stepDay(m, st, day, p, { skip });
    const v = equityOf(st, btcAt(day));
    await db.swingEquity.upsert({ where: { day }, create: { day, ...v, btcUnits: st.btcUnits, open: st.positions.length, btcUsd: btcAt(day) }, update: { ...v, btcUnits: st.btcUnits, open: st.positions.length, btcUsd: btcAt(day) } });
    await mirror([...st.positions, ...ev.closed]);
    for (const f of ev.filled) await log.info(`Swing (papier): ${f.coin} gekocht op ${day} voor ${eur(f.stakeEur)} (${f.setup}): ${f.reason}. Verkoopplan: ${f.plan.text.join("; ")}.`, undefined, deps.taskId);
    for (const s of ev.sales.filter((x) => x.reason.startsWith("winst nemen"))) await log.info(`Swing (papier): ${s.coin} ${s.reason} (${eur(s.pnlEur)}).`, undefined, deps.taskId);
    for (const c of ev.closed) await log.info(`Swing (papier): ${c.coin} verkocht op ${day} (${c.exitReason}) na ${c.holdDays} dagen: ${c.pnlEur >= 0 ? "+" : "−"}${eur(Math.abs(c.pnlEur))}.`, undefined, deps.taskId);
    for (const o of ev.orders) await log.info(`Swing (papier): signaal ${o.coin} op het slot van ${day} (${o.setup}), koopt bij de volgende opening.`, undefined, deps.taskId);
    paper.lastDay = day;
  }
  st.closed = [];
  await setSetting(STATE_KEY, paper);

  // The replay on the history we have (no look-ahead: every day only sees its own past).
  const first = m.series.get(BTC)?.[0]?.day ?? upTo;
  const from = [addDays(first, warmup(p)), addDays(upTo, -REPLAY_DAYS)].sort().at(-1)!;
  const to = addDays(upTo, 1);
  const run = runSwing(m, p, { from, to });
  const hold = holdBtc(m, { from, to });
  const learnerStart = await getSetting<{ at: string }>("paper.start").catch(() => null);
  const lsDay = learnerStart ? utcDay(Date.parse(learnerStart.at)) : null;
  const since = lsDay && lsDay < upTo ? { from: lsDay, swing: runSwing(m, p, { from: lsDay, to }).metrics, btc: holdBtc(m, { from: lsDay, to }), learnerStart: await learnerAt(addDays(lsDay, -1)), learnerNow: await learnerAt(upTo) } : null;
  const reasons: Record<string, { n: number; pnlEur: number }> = {};
  for (const t of run.trades) { const k = t.exitReason.replace(/\(.*\)/, "").trim(); reasons[k] = { n: (reasons[k]?.n ?? 0) + 1, pnlEur: (reasons[k]?.pnlEur ?? 0) + t.pnlEur }; }
  const { byDay: _b, ...metrics } = run.metrics;
  await setSetting(REPLAY_KEY, {
    at: now.toISOString(), from, to: upTo, coins: m.coins().length, values, metrics, btc: hold ? { retPct: hold.retPct, netEur: hold.netEur, maxDdPct: hold.maxDdPct, feesEur: hold.feesEur } : null,
    curve: run.curve.filter((_, i, a) => i % 7 === 0 || i === a.length - 1).map((x) => ({ day: x.day, equity: x.equity, btc: hold?.curve.find((y) => y.day === x.day)?.equity ?? null })),
    reasons, trades: run.trades.slice(-30).reverse().map((t) => ({ coin: t.coin, setup: t.setup, openDay: t.openDay, closeDay: t.closeDay, holdDays: t.holdDays, pnlEur: t.pnlEur, ret: t.ret, exitReason: t.exitReason })),
    since: since ? { from: since.from, swing: { retPct: since.swing.retPct, n: since.swing.n, maxDdPct: since.swing.maxDdPct, feesEur: since.swing.feesEur }, btc: since.btc ? { retPct: since.btc.retPct, maxDdPct: since.btc.maxDdPct } : null, learner: since.learnerNow != null ? { retPct: since.learnerNow / (since.learnerStart ?? START_EUR) - 1 } : null } : null,
  });

  const v = equityOf(st, btcAt(upTo));
  const btcSince = paper.start.btcUsd && btcAt(upTo) ? btcAt(upTo)! / paper.start.btcUsd - 1 : null;
  const lNow = await learnerAt(upTo), lStart = await learnerAt(paper.start.day);
  const line = `Swing (papier) ${eur(v.equityEur)} (${pc(v.equityEur / paper.start.startEur - 1)}, ${st.positions.length} open) · lerende trader ${lNow != null ? `${eur(lNow)} (${pc(lStart ? lNow / lStart - 1 : null)})` : "–"} · BTC ${pc(btcSince)}, sinds ${paper.start.day}`;
  if (days.length) await (deps.send ?? ((l: string) => toDigest("trader", l, { kind: "swing_daily", key: `swing-daily-${upTo}`, now })))(line);
  await swingDone("swing_daily", `${line}. ${days.length} nieuwe dag(en); ${upd.added} kaarsen bijgewerkt${upd.errors.length ? `, ${upd.errors.length} munten zonder antwoord` : ""}. Terugblik ${from} – ${upTo}: ${pc(run.metrics.retPct)} tegen BTC ${pc(hold?.retPct)} over ${run.metrics.n} trades.`, deps.taskId, now);
  return { processed: days.length, upTo, equityEur: v.equityEur, errors: upd.errors, line };
}

export type SwingReplay = {
  at: string; from: string; to: string; coins: number; metrics: Omit<ReturnType<typeof runSwing>["metrics"], "byDay">; btc: { retPct: number; netEur: number; maxDdPct: number; feesEur: number } | null;
  curve: { day: string; equity: number; btc: number | null }[]; reasons: Record<string, { n: number; pnlEur: number }>;
  trades: { coin: string; setup: string; openDay: string; closeDay: string; holdDays: number; pnlEur: number; ret: number; exitReason: string }[];
  since: { from: string; swing: { retPct: number; n: number; maxDdPct: number; feesEur: number }; btc: { retPct: number; maxDdPct: number } | null; learner: { retPct: number } | null } | null;
};
export const loadSwingReplay = () => getSetting<SwingReplay>(REPLAY_KEY);
