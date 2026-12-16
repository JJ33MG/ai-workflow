// The time machine (Jarne's video idea, 16 Dec): before trusting a paper entry, replay what the coin's own past says
// could happen next. The next `horizon` candles are drawn many times from the coin's own history before the entry (block
// bootstrap: runs of consecutive candles, starting at the same time of day, so a quiet night and a busy US open are not
// mixed up), and each path is checked against the trade's take-profit and stop. The stop counts first when one candle
// touches both (the careful assumption the exit studies use). Also: the stake that loses a fixed paper budget at the stop,
// within the existing caps, and the weekly study of whether high odds really did better. Pure: no database, no network.
// Observe only: nothing here decides, sizes or places a trade; it is written next to paper positions for the learning.
import { netReturn } from "./paperExits.js";

export interface Bar { t: number; o: number; h: number; l: number; c: number }
export type Side = "long" | "short";

export interface OddsInput {
  /** The coin's candles (one interval, any order); only candles closed at the entry are used */
  history: Bar[];
  entry: { at: number; price: number; side: Side | string };
  /** Fractions of the entry price, in the trade's favour and against it: 0.03 = +3%, 0.015 = −1.5% */
  takeProfit: number;
  stopLoss: number;
  /** Candles to look ahead */
  horizon: number;
  /** Paths (default 2,000) */
  n?: number;
  rng?: () => number;
  /** Candles per drawn run (default: a day of candles, or 5 for daily candles) */
  block?: number;
  /** Candles per day for the same-time-of-day rule (default from the interval; 1 = no alignment) */
  cycle?: number;
}

export interface Odds {
  n: number;
  pTakeProfit: number;
  pStop: number;
  pNeither: number;
  /** Median result of the trade under the bracket (before costs): +tp, −sl or the move at the horizon */
  medianResult: number;
  /** Median move in the trade's direction at the horizon, exits ignored */
  medianEnd: number;
  /** Candles of history used, runs it could start from, and the interval in ms */
  bars: number;
  starts: number;
  stepMs: number;
  block: number;
  cycle: number;
}

const DAY = 86_400_000;
const EPS = 1e-9;
export const DEFAULT_PATHS = 2000;

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** The candle interval: the most common gap between consecutive candles. */
function stepOf(bars: Bar[]): number {
  const count = new Map<number, number>();
  for (let i = 1; i < bars.length; i++) { const d = bars[i].t - bars[i - 1].t; if (d > 0) count.set(d, (count.get(d) ?? 0) + 1); }
  return [...count.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]?.[0] ?? 0;
}

/**
 * The odds of a trade, replayed from the coin's own past. Null when the history before the entry is too short (or too
 * full of gaps) for an honest answer, or the bracket makes no sense.
 */
export function simulateOdds(o: OddsInput): Odds | null {
  const { takeProfit: tp, stopLoss: sl, horizon } = o;
  if (!(tp > 0) || !(sl > 0) || !(sl < 1) || !(horizon >= 1) || !(o.entry.price > 0)) return null;
  const short = o.entry.side === "short";
  if (short && !(tp < 1)) return null;
  const sorted = [...o.history].filter((b) => [b.o, b.h, b.l, b.c].every((x) => Number.isFinite(x) && x > 0)).sort((a, b) => a.t - b.t);
  const step = stepOf(sorted);
  if (!step) return null;
  // No look-ahead: only candles that had closed at the moment of the entry.
  const bars = sorted.filter((b) => b.t + step <= o.entry.at);
  const cycle = Math.max(1, Math.round(o.cycle ?? (step < DAY && DAY % step === 0 ? DAY / step : 1)));
  const block = Math.max(1, Math.round(o.block ?? (cycle > 1 ? cycle : 5)));
  if (bars.length < 3 * block) return null;
  // Per candle the move from the previous close to its high, low and close (log); a candle after a gap has none.
  const rh: number[] = [], rl: number[] = [], rc: number[] = [], ok: boolean[] = [];
  for (let i = 0; i < bars.length; i++) {
    const prev = bars[i - 1];
    const valid = Boolean(prev) && bars[i].t - prev.t === step;
    ok.push(valid);
    rh.push(valid ? Math.log(bars[i].h / prev.c) : 0);
    rl.push(valid ? Math.log(bars[i].l / prev.c) : 0);
    rc.push(valid ? Math.log(bars[i].c / prev.c) : 0);
  }
  const phaseOf = (t: number) => (((Math.floor(t / step) % cycle) + cycle) % cycle);
  // Runs of `block` valid candles, grouped by the time of day they start at.
  const byPhase = new Map<number, number[]>();
  let run = 0;
  const runLen: number[] = [];
  for (let i = 0; i < bars.length; i++) { run = ok[i] ? run + 1 : 0; runLen.push(run); }
  for (let j = 0; j + block <= bars.length; j++) {
    if (runLen[j + block - 1] < block) continue;
    const p = phaseOf(bars[j].t);
    (byPhase.get(p) ?? byPhase.set(p, []).get(p)!).push(j);
  }
  const first = phaseOf(Math.ceil(o.entry.at / step) * step);
  const phasesNeeded = new Set<number>();
  for (let k = 0; k * block < horizon; k++) phasesNeeded.add((first + k * block) % cycle);
  const starts = Math.min(...[...phasesNeeded].map((p) => byPhase.get(p)?.length ?? 0));
  if (starts < 5) return null;

  const n = Math.max(1, Math.round(o.n ?? DEFAULT_PATHS));
  const rand = o.rng ?? Math.random;
  const up = short ? Math.log(1 + sl) : Math.log(1 + tp);
  const down = short ? Math.log(1 - tp) : Math.log(1 - sl);
  let hitTp = 0, hitSl = 0;
  const results: number[] = [], ends: number[] = [];
  const signed = (x: number) => (short ? 1 - Math.exp(x) : Math.exp(x) - 1);
  for (let k = 0; k < n; k++) {
    let x = 0, done: "tp" | "sl" | null = null, filled = 0;
    while (filled < horizon) {
      const list = byPhase.get((first + filled) % cycle)!;
      const j = list[Math.min(list.length - 1, Math.floor(rand() * list.length))];
      for (let i = j; i < j + block && filled < horizon; i++, filled++) {
        if (!done) {
          const hi = x + rh[i], lo = x + rl[i];
          // Within one candle the order is unknown: the stop first.
          if (short ? hi >= up - EPS : lo <= down + EPS) done = "sl";
          else if (short ? lo <= down + EPS : hi >= up - EPS) done = "tp";
        }
        x += rc[i];
      }
    }
    if (done === "tp") hitTp++;
    if (done === "sl") hitSl++;
    results.push(done === "tp" ? tp : done === "sl" ? -sl : signed(x));
    ends.push(signed(x));
  }
  return {
    n, pTakeProfit: hitTp / n, pStop: hitSl / n, pNeither: (n - hitTp - hitSl) / n,
    medianResult: median(results), medianEnd: median(ends), bars: bars.length, starts, stepMs: step, block, cycle,
  };
}

// ---------- sizing: lose a fixed paper budget at the stop ----------

export interface TmSettings { budgetEur: number; n: number }
export const DEFAULT_TM: TmSettings = { budgetEur: 5, n: DEFAULT_PATHS };
/** The setting `timemachine.settings`, within bounds: a budget of €0.50–€50 of the paper bankroll, 200–10,000 paths. */
export function tmSettings(raw: Partial<Record<keyof TmSettings, unknown>> | null | undefined): TmSettings {
  const num = (v: unknown, d: number, lo: number, hi: number) => { const x = Number(v); return v != null && v !== "" && Number.isFinite(x) ? Math.max(lo, Math.min(hi, x)) : d; };
  return { budgetEur: num(raw?.budgetEur, DEFAULT_TM.budgetEur, 0.5, 50), n: Math.round(num(raw?.n, DEFAULT_TM.n, 200, 10_000)) };
}

const cents = (x: number) => Math.round(x * 100) / 100;

/**
 * The stake whose paper loss at the stop (costs on both sides included) equals the budget, never above the smallest
 * existing cap. `capped` is that cap when it was the limit.
 */
export function riskSize(o: { budgetEur: number; side: string; stopLoss: number; cost: number; caps: number[] }) {
  const stopPx = o.side === "short" ? 1 + o.stopLoss : 1 - o.stopLoss;
  const lossFrac = -netReturn(o.side, 1, stopPx, o.cost);
  const caps = o.caps.filter((c) => Number.isFinite(c) && c > 0);
  const cap = caps.length ? Math.min(...caps) : Infinity;
  const byRisk = lossFrac > 0 ? o.budgetEur / lossFrac : Infinity;
  const stake = Math.min(byRisk, cap);
  const stakeEur = Number.isFinite(stake) ? cents(stake) : 0;
  return { stakeEur, lossAtStopEur: cents(stakeEur * Math.max(0, lossFrac)), capped: byRisk > cap ? cap : null, lossFrac };
}

// ---------- the weekly study ----------

export interface StudyRow { group: string; pTp: number; ret: number; closedAt: Date }
export interface Third { n: number; avgTp: number; winRate: number; avgRet: number }
export interface StudyGroup { group: string; n: number; high: Third; low: Third; verdict: "beter" | "slechter" | "gemengd" | "te weinig" }
export interface OddsStudy { n: number; groups: StudyGroup[] }
export const MIN_STUDY = 30;

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const third = (rows: StudyRow[]): Third => ({ n: rows.length, avgTp: mean(rows.map((r) => r.pTp)), winRate: rows.length ? rows.filter((r) => r.ret > 0).length / rows.length : 0, avgRet: mean(rows.map((r) => r.ret)) });

function judgeGroup(group: string, rows: StudyRow[]): StudyGroup {
  const s = [...rows].sort((a, b) => a.pTp - b.pTp || a.closedAt.getTime() - b.closedAt.getTime());
  const k = Math.floor(s.length / 3);
  const low = third(s.slice(0, k)), high = third(s.slice(s.length - k));
  const verdict = s.length < MIN_STUDY ? "te weinig"
    : high.avgRet > low.avgRet && high.winRate >= low.winRate ? "beter"
    : high.avgRet < low.avgRet && high.winRate <= low.winRate ? "slechter" : "gemengd";
  return { group, n: s.length, high, low, verdict };
}

/**
 * Did trades with high simulated take-profit odds do better (win rate and average result after costs) than those with
 * low odds? The highest third against the lowest third, over all closed trades and per group. Evidence only.
 */
export function oddsStudy(rows: StudyRow[]): OddsStudy {
  const ok = rows.filter((r) => Number.isFinite(r.pTp) && Number.isFinite(r.ret));
  const groups = [...new Set(ok.map((r) => r.group))].sort();
  return { n: ok.length, groups: [judgeGroup("alle", ok), ...groups.map((g) => judgeGroup(g, ok.filter((r) => r.group === g)))] };
}

const pct0 = (x: number) => `${Math.round(x * 100)}%`;
const num1 = (x: number) => (Math.round(x * 10) / 10).toFixed(1).replace(".", ",").replace(/,0$/, "");
const sgnPct = (x: number) => `${x >= 0 ? "+" : "−"}${num1(Math.abs(x * 100))}%`;

/** One line for the learning agents and the dashboard: what the study says (or that it cannot say anything yet). */
export function studyLine(s: OddsStudy, group = "alle"): string {
  const g = s.groups.find((x) => x.group === group);
  if (!g || g.verdict === "te weinig") return `Tijdmachine-studie: nog te weinig gesloten trades met een berekende kans (${g?.n ?? 0}, minstens ${MIN_STUDY}).`;
  const nums = `winst in ${pct0(g.high.winRate)} tegen ${pct0(g.low.winRate)}, gemiddeld ${sgnPct(g.high.avgRet)} tegen ${sgnPct(g.low.avgRet)} na kosten (${g.n} gesloten trades, hoogste en laagste derde)`;
  const head = `Tijdmachine-studie: trades met een hoge kans op het winstdoel (gem. ${pct0(g.high.avgTp)}) tegen een lage kans (gem. ${pct0(g.low.avgTp)})`;
  return g.verdict === "beter" ? `${head} deden het beter: ${nums}.`
    : g.verdict === "slechter" ? `${head} deden het niet beter, zelfs slechter: ${nums}.`
    : `${head}: geen duidelijk verschil, ${nums}.`;
}

// ---------- text ----------

/** The short line per strategy on the Copy-trade page. */
export function timeMachineLine(s: { n: number; avgTp: number | null; closed: number; wins: number; avgRet: number | null }): string {
  if (!s.n || s.avgTp == null) return "Tijdmachine: nog geen trade doorgerekend";
  const outcome = s.closed ? `${s.wins} van ${s.closed} gesloten met winst${s.avgRet != null ? `, gemiddeld ${sgnPct(s.avgRet)}` : ""}` : "nog geen trade gesloten";
  return `Tijdmachine: gemiddelde kans op winstdoel ${pct0(s.avgTp)} · uitkomst tot nu toe ${outcome}`;
}

/** The bracket in words: "winstdoel +3% / stop −1,5% binnen 72 uur". */
export function bracketText(b: { tp: number; sl: number; horizon: number; interval: "1h" | "1d" }): string {
  const unit = b.interval === "1d" ? (b.horizon === 1 ? "dag" : "dagen") : "uur";
  return `winstdoel +${num1(b.tp * 100)}% / stop −${num1(b.sl * 100)}% binnen ${b.horizon} ${unit}`;
}
