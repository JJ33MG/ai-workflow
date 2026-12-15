// The swing test on paper (Jarne, 15 Dec, after a clip of a swing trader who holds two weeks to a year, has an exit plan
// for every position and rotates profits into Bitcoin): a second paper strategy next to the learning trader, built the
// same way (same coins and data, same costs, the same self-improvement loop), but on daily candles. Pure: no database,
// no network, and nothing here can trade or move money.
//
// Why these rules (what the data supports): the learning trader's on-chain memecoins have no months of daily candles and
// most of them do not live that long, so the swing test trades the learner's Hyperliquid coins (the liquid ones plus the
// coins its journal traded there), whose daily candles go back to their listing (free, no key). On daily candles the
// classic, well-documented swing entries are trend following: price above a slow moving average with the fast one above
// it, then either a breakout above the highest close of the last weeks after a quiet range (consolidation), or a pullback
// to the fast average that bounces; only coins stronger than BTC over 60 days (relative strength) and only while BTC is
// above its 200-day average (market regime). Every position gets its whole exit plan at entry: an initial stop a few
// ATRs below, half sold at a multiple of the risk, a trailing stop under the best close (or a close under the fast
// average), and a time stop. Size by risk: a stop-out loses about the chosen share of the portfolio. Realised profits
// partly rotate into a BTC holding that is never sold and is part of the result.
//
// Against look-ahead: a decision on day d reads only bars up to and including d's close and fills at d+1's open (crypto
// trades around the clock, so that is the close); stops and take-profits are checked on the bar's low and high of the
// days after the fill (stop first when both are hit), the trailing stop moves only at a close and counts from the next
// day; a replay window starts flat and ignores every bar from its end on.
import { netReturn } from "./paperExits.js";
import { sideCost } from "./paperPortfolio.js";

export interface Bar { day: string; o: number; h: number; l: number; c: number }
/** Daily bars per coin, oldest first (UTC days). */
export type Series = Map<string, Bar[]>;

export const BTC = "BTC";
export const START_EUR = 100;
/** The learner's cost for a Hyperliquid trade, per side (0.1%): the same fee and slippage model. */
export const COST = sideCost("hyperliquid").cost;
/** Funding a long perp pays: Hyperliquid's baseline 0.01% per 8 hours, so 0.03% a day (about 11% a year). */
export const FUNDING_DAY = 0.0003;
/** One position never takes more than this share of the portfolio (a wide stop would otherwise make it huge). */
export const MAX_SHARE = 0.35;
/** "After consolidation": the lookback's highest close at most this much above its lowest close. */
export const CONSOLIDATION = 0.5;
export const ATR_N = 14;
export const RS_DAYS = 60;
export const REGIME_MA = 200;
export const MIN_STAKE = 1;
/** A coin needs this many daily bars before it can be traded (the slow average and some). */
export const warmup = (p: SwingParams) => Math.max(p.maSlow, REGIME_MA, RS_DAYS) + 5;

export type TrailRule = "atr3" | "atr4" | "atr5" | "ma_snel";
export interface SwingParams {
  maFast: number;
  maSlow: number;
  /** Breakout: above the highest close of this many days */
  lookback: number;
  /** Initial stop this many ATR(14) below the fill */
  stopAtr: number;
  trail: TrailRule;
  /** Half sold at this many times the risk above the fill (0 = no partial take-profit) */
  tpR: number;
  /** Time stop: sold at the close this many days after the entry */
  timeDays: number;
  /** A stop-out loses about this share of the portfolio */
  riskPct: number;
  maxPos: number;
  /** Share of every realised profit that goes into the BTC holding */
  rotate: number;
  setups: "beide" | "uitbraak" | "terugval";
  rs: "aan" | "uit";
  regime: "aan" | "uit";
}

export const DEFAULT_PARAMS: SwingParams = {
  maFast: 50, maSlow: 200, lookback: 20, stopAtr: 3, trail: "atr4", tpR: 3, timeDays: 120, riskPct: 0.01, maxPos: 5, rotate: 0.5, setups: "beide", rs: "aan", regime: "aan",
};

export interface Plan {
  /** Initial stop (market price) and the risk per unit at entry */
  stop0: number;
  risk: number;
  /** Price where half is sold, or null */
  tp: number | null;
  /** The UTC day from which the position is sold at the close */
  timeDay: string;
  trail: TrailRule;
  /** The plan in words, as fixed at entry */
  text: string[];
}

export interface Sale { day: string; share: number; px: number; pnlEur: number; reason: string }

export interface Position {
  id: string;
  coin: string;
  setup: "uitbraak" | "terugval";
  signalDay: string;
  openDay: string;
  entry: number;
  stakeEur: number;
  cost: number;
  plan: Plan;
  /** The stop in force now (never lower than the one before) */
  stop: number;
  best: number;
  tpDone: boolean;
  soldShare: number;
  realizedEur: number;
  fundingEur: number;
  feesEur: number;
  rotatedEur: number;
  lastPx: number;
  /** Best and worst price seen since the entry (for the post-mortem) */
  hi: number;
  lo: number;
  features: Record<string, string>;
  reason: string;
  sales: Sale[];
}

export interface ClosedTrade extends Position { closeDay: string; exitPx: number; exitReason: string; pnlEur: number; ret: number; holdDays: number }

export interface Order { coin: string; setup: "uitbraak" | "terugval"; signalDay: string; atr: number; rs: number; reason: string; features: Record<string, string> }

export interface SwingState {
  cash: number;
  btcUnits: number;
  /** What went into the BTC holding, in € */
  rotatedEur: number;
  feesEur: number;
  /** Equity at the last close (for sizing the next fills) */
  lastEquity: number;
  positions: Position[];
  pending: Order[];
  closed: ClosedTrade[];
}

export const emptyState = (startEur = START_EUR): SwingState => ({ cash: startEur, btcUnits: 0, rotatedEur: 0, feesEur: 0, lastEquity: startEur, positions: [], pending: [], closed: [] });

const DAY = 86_400_000;
export const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY);
const cents = (x: number) => Math.round(x * 100) / 100;

/**
 * The market with its indicators, computed once per coin and length and shared by every replay. Every value at index i
 * reads only bars 0..i (the highest close reads 0..i-1), so a decision at a close never sees a later bar.
 */
export class Market {
  readonly days: string[];
  private readonly idx = new Map<string, Map<string, number>>();
  private readonly cache = new Map<string, Float64Array>();
  constructor(readonly series: Series) {
    const all = new Set<string>();
    for (const [coin, bars] of series) {
      const m = new Map<string, number>();
      bars.forEach((b, i) => { m.set(b.day, i); all.add(b.day); });
      this.idx.set(coin, m);
    }
    this.days = [...all].sort();
  }
  coins() { return [...this.series.keys()]; }
  index(coin: string, day: string): number { return this.idx.get(coin)?.get(day) ?? -1; }
  bar(coin: string, day: string): Bar | null { const i = this.index(coin, day); return i >= 0 ? this.series.get(coin)![i] : null; }
  /** The last bar of a coin on or before `day`. */
  lastBar(coin: string, day: string): Bar | null {
    const bars = this.series.get(coin);
    if (!bars?.length) return null;
    let lo = 0, hi = bars.length - 1, found = -1;
    while (lo <= hi) { const mid = (lo + hi) >> 1; if (bars[mid].day <= day) { found = mid; lo = mid + 1; } else hi = mid - 1; }
    return found >= 0 ? bars[found] : null;
  }
  private memo(key: string, make: () => Float64Array) { let v = this.cache.get(key); if (!v) { v = make(); this.cache.set(key, v); } return v; }
  /** Simple moving average of the close over n days ending at i (NaN before). */
  sma(coin: string, n: number, i: number): number {
    return this.memo(`sma|${coin}|${n}`, () => {
      const b = this.series.get(coin)!;
      const out = new Float64Array(b.length).fill(NaN);
      let s = 0;
      for (let k = 0; k < b.length; k++) { s += b[k].c; if (k >= n) s -= b[k - n].c; if (k >= n - 1) out[k] = s / n; }
      return out;
    })[i];
  }
  /** Average true range over 14 days ending at i (NaN before). */
  atr(coin: string, i: number): number {
    return this.memo(`atr|${coin}`, () => {
      const b = this.series.get(coin)!;
      const tr = b.map((x, k) => (k ? Math.max(x.h - x.l, Math.abs(x.h - b[k - 1].c), Math.abs(x.l - b[k - 1].c)) : x.h - x.l));
      const out = new Float64Array(b.length).fill(NaN);
      let s = 0;
      for (let k = 0; k < b.length; k++) { s += tr[k]; if (k >= ATR_N) s -= tr[k - ATR_N]; if (k >= ATR_N) out[k] = s / ATR_N; }
      return out;
    })[i];
  }
  /** Highest (or lowest) close of the n days before i, i itself not included. */
  extreme(coin: string, n: number, i: number, kind: "max" | "min"): number {
    return this.memo(`${kind}|${coin}|${n}`, () => {
      const b = this.series.get(coin)!;
      const out = new Float64Array(b.length).fill(NaN);
      for (let k = n; k < b.length; k++) {
        let v = b[k - n].c;
        for (let j = k - n + 1; j < k; j++) v = kind === "max" ? Math.max(v, b[j].c) : Math.min(v, b[j].c);
        out[k] = v;
      }
      return out;
    })[i];
  }
  /** Return over n days ending at i. */
  ret(coin: string, n: number, i: number): number {
    const b = this.series.get(coin)!;
    return i >= n ? b[i].c / b[i - n].c - 1 : NaN;
  }
}

/** The exit plan in words, as fixed at entry. */
export function planText(p: Pick<SwingParams, "stopAtr" | "trail" | "tpR" | "timeDays" | "maFast">, plan: Pick<Plan, "stop0" | "tp" | "timeDay">, entry: number): string[] {
  const pc = (x: number) => `${(x * 100).toFixed(1).replace(".", ",")}%`;
  return [
    `stop-loss ${p.stopAtr}× ATR: ${fmtPx(plan.stop0)} (−${pc(1 - plan.stop0 / entry)})`,
    plan.tp ? `helft verkopen op +${p.tpR}R: ${fmtPx(plan.tp)} (+${pc(plan.tp / entry - 1)}), daarna stop naar de instapprijs` : "geen gedeeltelijke winstname",
    p.trail === "ma_snel" ? `verkopen bij een slot onder het ${p.maFast}-daags gemiddelde` : `meeschuivende stop ${p.trail.slice(3)}× ATR onder de hoogste slotkoers`,
    `tijdstop: verkopen op ${plan.timeDay} (${p.timeDays} dagen)`,
  ];
}
export const fmtPx = (x: number) => (x >= 100 ? x.toFixed(0) : x >= 1 ? x.toFixed(3) : x.toPrecision(4));

const bucket = (x: number, cuts: [number, string][], last: string) => cuts.find(([c]) => x < c)?.[1] ?? last;

/** Entry signals at the close of `day` (bars up to and including that close only), strongest first. */
export function signalsAt(m: Market, day: string, p: SwingParams, skipCoins: Set<string>): Order[] {
  const bi = m.index(BTC, day);
  const btcUp = bi >= 0 && m.series.get(BTC)![bi].c > m.sma(BTC, REGIME_MA, bi);
  if (p.regime === "aan" && !btcUp) return [];
  const btcRs = bi >= 0 ? m.ret(BTC, RS_DAYS, bi) : NaN;
  const out: Order[] = [];
  for (const coin of m.coins()) {
    if (coin === BTC || skipCoins.has(coin)) continue;
    const i = m.index(coin, day);
    if (i < warmup(p)) continue;
    const b = m.series.get(coin)!;
    const c = b[i].c;
    const fast = m.sma(coin, p.maFast, i), slow = m.sma(coin, p.maSlow, i), atr = m.atr(coin, i);
    if (!(c > slow && fast > slow && atr > 0)) continue;
    const rs = m.ret(coin, RS_DAYS, i) - (Number.isFinite(btcRs) ? btcRs : 0);
    if (p.rs === "aan" && !(rs > 0)) continue;
    const hi = m.extreme(coin, p.lookback, i, "max"), lo = m.extreme(coin, p.lookback, i, "min");
    const breakout = p.setups !== "terugval" && c > hi && hi / lo - 1 <= CONSOLIDATION;
    const touched = [0, 1, 2].some((k) => i - k >= 0 && b[i - k].l <= m.sma(coin, p.maFast, i - k) * 1.02);
    const pullback = p.setups !== "uitbraak" && !breakout && touched && c > fast && c > b[i - 1].c;
    if (!breakout && !pullback) continue;
    const setup = breakout ? "uitbraak" : "terugval";
    const features = {
      market: "swing",
      opzet: setup,
      rs: bucket(rs, [[0, "zwakker_dan_btc"], [0.3, "sterker"]], "veel_sterker"),
      btc_trend: btcUp ? "boven_200d" : "onder_200d",
      beweeglijk: bucket(atr / c, [[0.04, "rustig"], [0.07, "normaal"]], "wild"),
      afstand: bucket(c / fast - 1, [[0.05, "dicht"], [0.15, "midden"]], "ver"),
    };
    const reason = setup === "uitbraak"
      ? `slot ${fmtPx(c)} boven het hoogste slot van ${p.lookback} dagen (${fmtPx(hi)}) na een rustige periode, trend omhoog (${p.maFast}d > ${p.maSlow}d), ${rs >= 0 ? "sterker" : "zwakker"} dan BTC (${(rs * 100).toFixed(0)}% over ${RS_DAYS} dagen)`
      : `terug naar het ${p.maFast}-daags gemiddelde en weer omhoog (slot ${fmtPx(c)}), trend omhoog (${p.maFast}d > ${p.maSlow}d), ${rs >= 0 ? "sterker" : "zwakker"} dan BTC (${(rs * 100).toFixed(0)}% over ${RS_DAYS} dagen)`;
    out.push({ coin, setup, signalDay: day, atr, rs, reason, features });
  }
  return out.sort((a, b) => b.rs - a.rs || a.coin.localeCompare(b.coin));
}

export interface StepEvents { filled: Position[]; sales: (Sale & { coin: string })[]; closed: ClosedTrade[]; orders: Order[]; skipped: { coin: string; why: string }[]; equity: number }

/** Value of an open position at a price (after the exit cost, like the learner's paper portfolio). */
export const openValue = (p: Position, px: number) => p.stakeEur * (1 - p.soldShare) * (1 + netReturn("long", p.entry, px, p.cost));

/** Cash, the open positions at their last price and the BTC holding at `btcPx` (after its sale cost). */
export function equityOf(st: SwingState, btcPx: number | null) {
  const open = st.positions.reduce((a, p) => a + openValue(p, p.lastPx), 0);
  const btc = btcPx ? st.btcUnits * btcPx * (1 - COST) : 0;
  return { cashEur: cents(st.cash), openEur: cents(open), btcEur: cents(btc), equityEur: cents(st.cash + open + btc) };
}

/**
 * One UTC day, in this order: funding for positions held overnight; yesterday's orders filled at today's open with
 * their whole exit plan; every position checked against its plan on today's bar (stop first, then the take-profit, at
 * the close the time stop and the trailing rule); realised profits partly into BTC at today's close; new signals at
 * today's close (filled tomorrow); the day's value. Mutates `st`. `skip` can refuse an order (e.g. a kept lesson).
 */
export function stepDay(m: Market, st: SwingState, day: string, p: SwingParams, o: { skip?: (o: Order) => string | null } = {}): StepEvents {
  const ev: StepEvents = { filled: [], sales: [], closed: [], orders: [], skipped: [], equity: 0 };
  const btcBar = m.bar(BTC, day);

  // 0. Funding: a long perp pays every day it is held.
  for (const pos of st.positions) {
    if (pos.openDay >= day) continue;
    const f = pos.stakeEur * (1 - pos.soldShare) * (pos.lastPx / pos.entry) * FUNDING_DAY;
    st.cash -= f; st.feesEur += f; pos.fundingEur += f; pos.realizedEur -= f;
  }

  const rotate = (pos: Position, pnl: number) => {
    if (!(pnl > 0) || !(p.rotate > 0) || !btcBar) return;
    const amt = Math.min(pnl * p.rotate, Math.max(0, st.cash));
    if (amt <= 0) return;
    st.cash -= amt; st.btcUnits += (amt * (1 - COST)) / btcBar.c; st.feesEur += amt * COST; st.rotatedEur += amt; pos.rotatedEur += amt;
  };
  const sell = (pos: Position, share: number, px: number, reason: string) => {
    const s = Math.min(share, 1 - pos.soldShare);
    const pnl = pos.stakeEur * s * netReturn("long", pos.entry, px, pos.cost);
    st.cash += pos.stakeEur * s + pnl;
    pos.soldShare += s; pos.realizedEur += pnl;
    const fee = pos.stakeEur * s * (px / pos.entry) * pos.cost;
    st.feesEur += fee; pos.feesEur += fee;
    const sale = { day, share: s, px, pnlEur: cents(pnl), reason };
    pos.sales.push(sale); ev.sales.push({ ...sale, coin: pos.coin });
    rotate(pos, pnl);
  };
  const close = (pos: Position, px: number, reason: string) => {
    sell(pos, 1, px, reason);
    st.positions = st.positions.filter((x) => x !== pos);
    const sold = pos.sales.reduce((a, x) => a + x.share * x.px, 0);
    const t: ClosedTrade = { ...pos, lastPx: px, closeDay: day, exitPx: sold, exitReason: reason, pnlEur: cents(pos.realizedEur), ret: pos.realizedEur / pos.stakeEur, holdDays: daysBetween(pos.openDay, day) };
    st.closed.push(t); ev.closed.push(t);
  };

  // 1. Fills at the open, sized by risk on yesterday's value.
  const pending = st.pending;
  st.pending = [];
  for (const ord of pending) {
    const bar = m.bar(ord.coin, day);
    if (!bar) { ev.skipped.push({ coin: ord.coin, why: "geen koers bij de opening" }); continue; }
    if (st.positions.length >= p.maxPos) { ev.skipped.push({ coin: ord.coin, why: `al ${p.maxPos} posities open` }); continue; }
    if (st.positions.some((x) => x.coin === ord.coin)) continue;
    const entry = bar.o;
    const stop0 = entry - p.stopAtr * ord.atr;
    if (!(stop0 > 0) || !(entry > stop0)) { ev.skipped.push({ coin: ord.coin, why: "stop zou onder nul liggen" }); continue; }
    const risk = entry - stop0;
    const equity = st.lastEquity;
    const byRisk = (equity * p.riskPct) / (risk / entry + 2 * COST);
    const stake = cents(Math.min(byRisk, equity * MAX_SHARE, st.cash));
    if (!(stake >= MIN_STAKE)) { ev.skipped.push({ coin: ord.coin, why: "niet genoeg cash op papier" }); continue; }
    const tp = p.tpR > 0 ? entry + p.tpR * risk : null;
    const plan: Plan = { stop0, risk, tp, timeDay: addDays(day, p.timeDays), trail: p.trail, text: [] };
    plan.text = planText(p, plan, entry);
    st.cash -= stake;
    const fee = stake * COST;
    st.feesEur += fee;
    const pos: Position = {
      id: `${ord.coin}-${day}`, coin: ord.coin, setup: ord.setup, signalDay: ord.signalDay, openDay: day, entry, stakeEur: stake, cost: COST, plan, stop: stop0, best: entry,
      tpDone: false, soldShare: 0, realizedEur: 0, fundingEur: 0, feesEur: fee, rotatedEur: 0, lastPx: entry, hi: entry, lo: entry, features: ord.features, reason: ord.reason, sales: [],
    };
    st.positions.push(pos); ev.filled.push(pos);
  }

  // 2. Every position against its plan on today's bar.
  for (const pos of [...st.positions]) {
    const i = m.index(pos.coin, day);
    if (i < 0) continue;
    const bar = m.series.get(pos.coin)![i];
    if (bar.l <= pos.stop) {
      const why = pos.tpDone && pos.stop <= pos.entry * 1.0001 && pos.stop >= pos.entry * 0.9999 ? "stop op de instapprijs (na de winstname)" : pos.stop > pos.plan.stop0 ? "meeschuivende stop geraakt" : "stop-loss geraakt";
      pos.lo = Math.min(pos.lo, bar.l);
      close(pos, Math.min(bar.o, pos.stop), why);
      continue;
    }
    pos.hi = Math.max(pos.hi, bar.h); pos.lo = Math.min(pos.lo, bar.l);
    if (!pos.tpDone && pos.plan.tp != null && bar.h >= pos.plan.tp) {
      sell(pos, 0.5, Math.max(bar.o, pos.plan.tp), `winst nemen: helft op +${p.tpR}R`);
      pos.tpDone = true;
      pos.stop = Math.max(pos.stop, pos.entry);
    }
    pos.lastPx = bar.c;
    if (day >= pos.plan.timeDay) { close(pos, bar.c, `tijdstop (${daysBetween(pos.openDay, day)} dagen)`); continue; }
    if (pos.plan.trail === "ma_snel") {
      if (day > pos.openDay && bar.c < m.sma(pos.coin, p.maFast, i)) { close(pos, bar.c, `slot onder het ${p.maFast}-daags gemiddelde`); continue; }
    } else {
      pos.best = Math.max(pos.best, bar.c);
      const k = Number(pos.plan.trail.slice(3));
      const atr = m.atr(pos.coin, i);
      if (Number.isFinite(atr)) pos.stop = Math.max(pos.stop, pos.best - k * atr);
    }
  }

  // 3. New signals at the close, filled at tomorrow's open.
  const held = new Set(st.positions.map((x) => x.coin));
  const slots = p.maxPos - st.positions.length;
  if (slots > 0) {
    for (const ord of signalsAt(m, day, p, held)) {
      if (st.pending.length >= slots) break;
      const why = o.skip?.(ord) ?? null;
      if (why) { ev.skipped.push({ coin: ord.coin, why }); continue; }
      st.pending.push(ord); ev.orders.push(ord);
    }
  }

  // 4. The day's value.
  const btcPx = (btcBar ?? m.lastBar(BTC, day))?.c ?? null;
  for (const pos of st.positions) { const b = m.lastBar(pos.coin, day); if (b) pos.lastPx = b.c; }
  ev.equity = equityOf(st, btcPx).equityEur;
  st.lastEquity = ev.equity;
  return ev;
}

export interface SwingMetrics {
  /** Trades opened in the window */
  n: number;
  netEur: number;
  winRate: number | null;
  /** Deepest fall of the daily value from its top: € and share */
  maxDdEur: number;
  maxDdPct: number;
  approx: number;
  /** Change of the value per UTC day (for the luck check) */
  byDay: Record<string, number>;
  retPct: number;
  avgHoldDays: number | null;
  feesEur: number;
  btcEur: number;
  rotatedEur: number;
}

export interface SwingRun { metrics: SwingMetrics; state: SwingState; curve: { day: string; equity: number }[]; trades: ClosedTrade[] }

function curveMetrics(curve: { day: string; equity: number }[], startEur: number) {
  let peak = startEur, dd = 0, ddPct = 0, prev = startEur;
  const byDay: Record<string, number> = {};
  for (const x of curve) {
    peak = Math.max(peak, x.equity);
    dd = Math.max(dd, peak - x.equity);
    ddPct = Math.max(ddPct, peak > 0 ? 1 - x.equity / peak : 0);
    byDay[x.day] = cents(x.equity - prev);
    prev = x.equity;
  }
  return { maxDdEur: cents(dd), maxDdPct: ddPct, byDay };
}

/**
 * The rules replayed on the days in [from, to) with €100 from flat: bars before `from` only warm the indicators up,
 * bars from `to` on are never read. Positions still open at the end are valued at the last close.
 */
export function runSwing(m: Market, p: SwingParams, w: { from: string; to: string; startEur?: number; skip?: (o: Order) => string | null }): SwingRun {
  const startEur = w.startEur ?? START_EUR;
  const st = emptyState(startEur);
  const curve: { day: string; equity: number }[] = [];
  for (const day of m.days) {
    if (day < w.from) continue;
    if (day >= w.to) break;
    curve.push({ day, equity: stepDay(m, st, day, p, { skip: w.skip }).equity });
  }
  const end = curve.at(-1)?.equity ?? startEur;
  const lastDay = curve.at(-1)?.day ?? w.from;
  const openNow: ClosedTrade[] = st.positions.map((x) => ({ ...x, closeDay: lastDay, exitPx: x.lastPx, exitReason: "nog open", pnlEur: cents(x.realizedEur + openValue(x, x.lastPx) - x.stakeEur * (1 - x.soldShare)), ret: 0, holdDays: daysBetween(x.openDay, lastDay) }))
    .map((x) => ({ ...x, ret: x.pnlEur / x.stakeEur }));
  const all = [...st.closed, ...openNow];
  const c = curveMetrics(curve, startEur);
  const btcPx = m.lastBar(BTC, lastDay)?.c ?? null;
  return {
    state: st, curve, trades: st.closed,
    metrics: {
      n: all.length, netEur: cents(end - startEur), winRate: all.length ? all.filter((t) => t.pnlEur > 0).length / all.length : null, maxDdEur: c.maxDdEur, maxDdPct: c.maxDdPct, approx: 0, byDay: c.byDay,
      retPct: end / startEur - 1, avgHoldDays: all.length ? all.reduce((a, t) => a + t.holdDays, 0) / all.length : null, feesEur: cents(st.feesEur),
      btcEur: equityOf(st, btcPx).btcEur, rotatedEur: cents(st.rotatedEur),
    },
  };
}

/** Plain holding of BTC over the same days: bought at the first open (with the cost), valued at each close after the sale cost. */
export function holdBtc(m: Market, w: { from: string; to: string; startEur?: number }) {
  const startEur = w.startEur ?? START_EUR;
  const days = m.days.filter((d) => d >= w.from && d < w.to);
  const first = days.map((d) => m.bar(BTC, d)).find(Boolean);
  if (!first) return null;
  const units = (startEur * (1 - COST)) / first.o;
  const curve = days.map((d) => ({ day: d, equity: cents(units * (m.lastBar(BTC, d)?.c ?? first.o) * (1 - COST)) }));
  const end = curve.at(-1)?.equity ?? startEur;
  const c = curveMetrics(curve, startEur);
  return { curve, retPct: end / startEur - 1, netEur: cents(end - startEur), maxDdPct: c.maxDdPct, maxDdEur: c.maxDdEur, feesEur: cents(startEur * COST + end * COST / (1 - COST)), n: 1 };
}

/** The closed trades as samples for the lesson store (src/agents/learnerLessons.ts), features as known at the signal. */
export const toSwingSamples = (trades: ClosedTrade[]) =>
  trades.map((t) => ({ ret: t.ret, openedAt: new Date(`${t.openDay}T00:00:00Z`), closedAt: new Date(`${t.closeDay}T23:59:59Z`), trader: t.coin, symbol: t.coin, label: t.coin, f: t.features }));

/** The post-mortem numbers of a closed trade: R reached, best and worst R on the way, and what it gave back. */
export function tradeReview(t: ClosedTrade) {
  const r = (px: number) => (px - t.entry) / t.plan.risk;
  const resultR = (t.ret * t.entry) / t.plan.risk;
  return { resultR, bestR: r(t.hi), worstR: r(t.lo), gaveBackR: Math.max(0, r(t.hi) - resultR), honoured: t.stop >= t.plan.stop0 && t.closeDay <= t.plan.timeDay };
}
