// Crypto backtest (Jarne, 9 Dec): would simple rules have done better than just holding bitcoin? Pure functions on
// the stored daily closes. Honest by construction:
//  - no look-ahead: a decision uses closes up to day t and trades at the close of day t+1;
//  - 0.6% fee on every euro bought or sold (Coinbase Advanced's taker fee for small accounts is in that range);
//  - the coins are today's biggest, so the past looks better than it was for them (survivorship): said in the report;
//  - the last 12 months are also run on their own, starting with cash, so one lucky early year cannot hide a bad recent one.
import { computeSignals, sma } from "./cryptoSignals.js";

export const FEE = 0.006;
export const BTC = "BTC-EUR";

export type Series = Map<string, { day: string; close: number }[]>;
type Weights = Map<string, number>;

/** Closes on one shared calendar (bitcoin's days). Before a coin existed: null. A missing day repeats the last close. */
export interface Panel { days: string[]; products: string[]; px: Map<string, (number | null)[]> }

export function buildPanel(series: Series): Panel {
  const days = (series.get(BTC) ?? []).map((c) => c.day);
  const px = new Map<string, (number | null)[]>();
  for (const [p, rows] of series) {
    const byDay = new Map(rows.map((r) => [r.day, r.close]));
    let lastClose: number | null = null;
    px.set(p, days.map((d) => (lastClose = byDay.get(d) ?? lastClose)));
  }
  return { days, products: [...series.keys()], px };
}

/** The closes of one coin up to and including day i (without the days before it existed). */
export function closesUpTo(panel: Panel, product: string, i: number): number[] {
  const out: number[] = [];
  const a = panel.px.get(product) ?? [];
  for (let k = 0; k <= i; k++) if (a[k] != null) out.push(a[k]!);
  return out;
}

export interface Strategy {
  id: string;
  name: string;
  /** Target weights decided at the close of day i (traded at the close of i+1), or null to keep what is held. */
  decide(panel: Panel, i: number, start: number): Weights | null;
}

const sameWeights = (a: Weights, b: Weights) => a.size === b.size && [...a].every(([k, v]) => Math.abs((b.get(k) ?? -1) - v) < 1e-9);
const monthOf = (d: string) => d.slice(0, 7);
const isMonthEnd = (p: Panel, i: number) => i + 1 < p.days.length && monthOf(p.days[i + 1]) !== monthOf(p.days[i]);
const available = (p: Panel, i: number) => p.products.filter((x) => p.px.get(x)?.[i] != null);

export const strategies = {
  btcHold: (): Strategy => ({ id: "btc_hold", name: "BTC kopen en houden", decide: (_p, i, start) => (i === start ? new Map([[BTC, 1]]) : null) }),
  /** Equal parts of every coin that exists, set again at each month end (a coin that is added joins then). */
  equalWeight: (): Strategy => ({
    id: "equal_weight",
    name: "Alle munten gelijk verdeeld (maandelijks herverdeeld)",
    decide: (p, i, start) => {
      if (i !== start && !isMonthEnd(p, i)) return null;
      const a = available(p, i);
      return new Map(a.map((x) => [x, 1 / a.length]));
    },
  }),
  /** (a) Bitcoin only while its close is above the 200-day average, else cash. */
  btcMa200: (): Strategy => ({
    id: "btc_ma200",
    name: "BTC alleen boven 200-daags gemiddelde",
    decide: (p, i) => {
      const c = closesUpTo(p, BTC, i);
      const ma = sma(c, 200);
      if (ma == null) return new Map();
      return c[c.length - 1] > ma ? new Map([[BTC, 1]]) : new Map();
    },
  }),
  /** (b) At each month end: the 3 best scores, in equal parts (fewer if fewer coins have a score; none = cash). */
  top3Score: (): Strategy => ({
    id: "top3_score",
    name: "Maandelijks de top-3 op score",
    decide: (p, i, start) => {
      if (i !== start && !isMonthEnd(p, i)) return null;
      const btc = closesUpTo(p, BTC, i);
      const scored = available(p, i)
        .map((x) => computeSignals(x, closesUpTo(p, x, i), btc))
        .filter((s) => s.score != null)
        .sort((a, b) => b.score! - a.score!)
        .slice(0, 3);
      return new Map(scored.map((s) => [s.product, 1 / scored.length]));
    },
  }),
};

export interface Metrics { strategy: string; name: string; startDay: string; endDay: string; endValue: number; cagr: number | null; maxDrawdown: number; trades: number; monthsBeatBtc: number | null }

/** Max fall from a peak, as a negative fraction. */
export function maxDrawdown(values: number[]): number {
  let peak = -Infinity, dd = 0;
  for (const v of values) { peak = Math.max(peak, v); if (peak > 0) dd = Math.min(dd, v / peak - 1); }
  return dd;
}

export function cagr(start: number, end: number, days: number): number | null {
  if (days < 30 || start <= 0) return null;
  return (end / start) ** (365 / days) - 1;
}

/** Month-end values (and the first value) by month, for comparing month by month. */
function monthlyReturns(days: string[], values: number[]): Map<string, number> {
  const out = new Map<string, number>();
  let prev = values[0];
  for (let k = 0; k < days.length; k++) {
    const end = k === days.length - 1 || monthOf(days[k + 1]) !== monthOf(days[k]);
    if (end) { out.set(monthOf(days[k]), values[k] / prev - 1); prev = values[k]; }
  }
  return out;
}

export interface RunResult { values: number[]; trades: number; days: string[] }

/** Runs one strategy over panel days [start, end], from 1.0 in cash. */
export function run(panel: Panel, s: Strategy, start: number, end: number, fee = FEE): RunResult {
  const units = new Map<string, number>();
  let cash = 1;
  let pending: Weights | null = null;
  let current: Weights = new Map();
  let trades = 0;
  const values: number[] = [];
  const price = (p: string, i: number) => panel.px.get(p)?.[i] ?? null;
  const valueAt = (i: number) => cash + [...units].reduce((a, [p, u]) => a + u * (price(p, i) ?? 0), 0);
  for (let i = start; i <= end; i++) {
    if (pending && !sameWeights(pending, current)) {
      const v = valueAt(i);
      // Only coins with a price today can be bought; the rest of the target stays in cash.
      const target = new Map([...pending].filter(([p]) => price(p, i) != null));
      let turnover = 0;
      for (const p of new Set([...units.keys(), ...target.keys()])) {
        const now = (units.get(p) ?? 0) * (price(p, i) ?? 0);
        const want = (target.get(p) ?? 0) * v;
        if (Math.abs(want - now) > v * 1e-3) { turnover += Math.abs(want - now); trades++; }
      }
      const after = v - turnover * fee;
      units.clear();
      let invested = 0;
      for (const [p, w] of target) { units.set(p, (w * after) / price(p, i)!); invested += w; }
      cash = after * (1 - invested);
      current = pending;
    }
    pending = null;
    values.push(valueAt(i));
    if (i < end) pending = s.decide(panel, i, start);
  }
  return { values, trades, days: panel.days.slice(start, end + 1) };
}

/**
 * (a') The same rule per coin: every coin gets an equal slice of the money at the start (1/number of coins), and each
 * slice holds its coin only while that coin closes above its 200-day average, else it waits in cash. A coin that did not
 * exist yet keeps its slice in cash. Checked daily, traded at the next close.
 */
export function runMa200Sleeves(panel: Panel, start: number, end: number, fee = FEE): RunResult {
  const n = panel.products.length || 1;
  const total = new Array<number>(end - start + 1).fill(0);
  let trades = 0;
  for (const p of panel.products) {
    const a = panel.px.get(p) ?? [];
    // Rolling 200-day average over the coin's own closes (carried-forward days included).
    const ma: (number | null)[] = [];
    let sum = 0, count = 0;
    const win: number[] = [];
    for (let i = 0; i <= end; i++) {
      const c = a[i];
      if (c == null) { ma.push(null); continue; }
      win.push(c); sum += c; count++;
      if (win.length > 200) sum -= win.shift()!;
      ma.push(count >= 200 ? sum / 200 : null);
    }
    let cash = 1 / n, units = 0, want = false;
    for (let i = start; i <= end; i++) {
      const c = a[i] ?? null;
      if (c != null) {
        if (want && units === 0 && cash > 0) { units = (cash * (1 - fee)) / c; cash = 0; trades++; }
        else if (!want && units > 0) { cash = units * c * (1 - fee); units = 0; trades++; }
      }
      total[i - start] += cash + units * (c ?? 0);
      want = c != null && ma[i] != null && c > ma[i]!; // decided at this close, traded at the next
    }
  }
  return { values: total, trades, days: panel.days.slice(start, end + 1) };
}

/** (c) DCA: the same euro amount into bitcoin every 7 days, from cash, over the whole window. */
export function runDca(panel: Panel, start: number, end: number, fee = FEE): RunResult {
  const n = Math.floor((end - start) / 7) + 1;
  let cash = 1, btc = 0, trades = 0;
  const values: number[] = [];
  for (let i = start; i <= end; i++) {
    const px = panel.px.get(BTC)?.[i] ?? null;
    if ((i - start) % 7 === 0 && px && cash > 1e-12) {
      const amt = Math.min(cash, 1 / n);
      btc += (amt * (1 - fee)) / px;
      cash -= amt;
      trades++;
    }
    values.push(cash + btc * (px ?? 0));
  }
  return { values, trades, days: panel.days.slice(start, end + 1) };
}

export interface BacktestReport {
  at: string;
  coins: string[];
  full: Metrics[];
  last12m: Metrics[];
  notes: string[];
}

function metrics(id: string, name: string, r: RunResult, btc: Map<string, number> | null): Metrics {
  const m = monthlyReturns(r.days, r.values);
  let beat = 0, total = 0;
  if (btc) for (const [k, v] of m) { const b = btc.get(k); if (b != null) { total++; if (v > b + 1e-12) beat++; } }
  return {
    strategy: id, name, startDay: r.days[0], endDay: r.days[r.days.length - 1],
    endValue: r.values[r.values.length - 1],
    cagr: cagr(r.values[0], r.values[r.values.length - 1], r.days.length - 1),
    maxDrawdown: maxDrawdown(r.values),
    trades: r.trades,
    monthsBeatBtc: btc && id !== "btc_hold" && total ? beat / total : null,
  };
}

function window(panel: Panel, start: number, end: number): Metrics[] {
  const list = [strategies.btcHold(), strategies.equalWeight(), strategies.btcMa200()];
  const btcRun = run(panel, list[0], start, end);
  const btcMonths = monthlyReturns(btcRun.days, btcRun.values);
  const out = [metrics("btc_hold", list[0].name, btcRun, null)];
  for (const s of list.slice(1)) out.push(metrics(s.id, s.name, run(panel, s, start, end), btcMonths));
  out.push(metrics("basket_ma200", "Elke munt alleen boven zijn 200-daags gemiddelde", runMa200Sleeves(panel, start, end), btcMonths));
  const top3 = strategies.top3Score();
  out.push(metrics(top3.id, top3.name, run(panel, top3, start, end), btcMonths));
  out.push(metrics("btc_dca", "Elke week een vast bedrag in BTC", runDca(panel, start, end), btcMonths));
  return out;
}

/**
 * The whole test: from the first day bitcoin has 200 days of history (the rules need that) to the newest day, and the
 * last 365 days on their own. Needs at least 260 days of bitcoin.
 */
export function backtest(series: Series, now = new Date()): BacktestReport | null {
  const panel = buildPanel(series);
  const n = panel.days.length;
  if (n < 260) return null;
  const end = n - 1;
  const start = 199;
  const oos = Math.max(start, n - 366);
  return {
    at: now.toISOString(),
    coins: panel.products,
    full: window(panel, start, end),
    last12m: window(panel, oos, end),
    notes: [
      "0,6% kosten per aankoop en verkoop; beslissing op slotkoers van dag t, uitgevoerd op slotkoers van dag t+1.",
      "De munten zijn de grootste van vandaag: munten die verdwenen of instortten zitten er niet in, dus het verleden oogt beter dan het was.",
      "Resultaten uit het verleden zeggen weinig over de toekomst; crypto kan op een jaar 70-80% dalen.",
    ],
  };
}
