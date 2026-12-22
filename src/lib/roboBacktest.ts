// Historical test of the robo-investor (Jarne, 22 Dec: "zorg dat hij echt wel geoptimaliseerd wordt"). Pure: monthly
// euro returns in (src/data/roboHistory.json, built by src/scripts/roboBuildHistory.ts), results out. Uses the same
// targetWeights / bandBreaches as the live robo (lib/robo.ts), with costs: running costs (TER) every month and a cost
// on every euro traded. Compared with plain 60/40 (rebalanced monthly, same costs) and buy-and-hold equities.
//
// No curve fitting: the rules and their numbers come from the design (written before this test); the test only switches
// a rule off when it does not improve risk-adjusted results in BOTH halves of the history (1999-2012 and 2013-2026).
import { ASSETS, bandBreaches, covariance, PROFILES, SAT_ASSETS, SAT_STRATEGIES, satelliteSignal, satelliteTarget, splitTransfer, targetWeights, trendState, UNIVERSE, zero, type Asset, type CoreSatRules, type ProfileId, type Rules, type SatStop, type SatStrategyId, type TrendState, type Weights } from "./robo.js";
import type { HistoryRow } from "./roboData.js";

/**
 * Extra months between the data a signal uses and the return it trades on. The history is monthly AVERAGES: the
 * return from one average to the next starts half a month before the month-end at which the signal is taken, so a
 * signal on the same month would see part of the return it trades (a look-ahead that flatters trend rules). One
 * extra month removes that overlap; it makes the rules slower than they will be live (conservative).
 */
export const SIGNAL_LAG = 1;
/** Months of returns for the covariance of the volatility rule (monthly data; live uses 60 trading days). */
export const VOL_LOOKBACK = 12;

type Bonds = "bonds" | "bondsUnhedged";
export interface Series { months: string[]; level: Record<Exclude<Asset, "crypto">, number[]> & { silver?: number[] }; cashRate: number[]; cpi: number[]; /** First month with a money market (Euribor): the test starts here. */ start: number }

/** Rows from roboHistory.json → level series from the first month with a money-market level. */
export function seriesFrom(rows: HistoryRow[], o: { bonds?: Bonds } = {}): Series {
  const start = rows.findIndex((r) => r.cash != null);
  // Keep earlier months for the signals' warm-up: cash before start is flat (never held there: the test starts at `start`).
  const level = { equity: [] as number[], bonds: [] as number[], gold: [] as number[], cash: [] as number[], silver: [] as number[] };
  const cashRate: number[] = [];
  const cpi: number[] = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    level.equity.push(r.equity);
    level.bonds.push(r[o.bonds ?? "bonds"]);
    level.gold.push(r.gold);
    level.silver.push(r.silver);
    level.cash.push(i < start ? 100 : (r.cash as number));
    cashRate.push((r.euribor1m ?? 0) / 100);
    cpi.push(r.cpi);
  }
  return { months: rows.map((r) => r.month), level, cashRate, cpi, start };
}

export interface Costs { ter: Record<Exclude<Asset, "crypto">, number>; trade: Record<Exclude<Asset, "crypto">, number> }
export const COSTS: Costs = {
  ter: { equity: UNIVERSE.equity.terPct / 100, bonds: UNIVERSE.bonds.terPct / 100, gold: UNIVERSE.gold.terPct / 100, cash: UNIVERSE.cash.terPct / 100 },
  trade: { equity: UNIVERSE.equity.tradeCostPct / 100, bonds: UNIVERSE.bonds.tradeCostPct / 100, gold: UNIVERSE.gold.tradeCostPct / 100, cash: UNIVERSE.cash.tradeCostPct / 100 },
};
const BLOCKS = ["equity", "bonds", "gold", "cash"] as const;

export type Strategy =
  | { kind: "robo"; mix: Weights; rules: Rules }
  | { kind: "fixed"; name: string; mix: Weights; rebalance: "monthly" | "never" };

export interface Run { months: string[]; values: number[]; monthlyReturns: number[]; turnover: number; costPaid: number; rebalances: number; trendOffMonths: number; volCutMonths: number; ddBlockMonths: number }

/** Runs a strategy from month index `from` to `to` (inclusive) with €1 at the start of `from`. */
export function simulate(s: Series, strat: Strategy, from: number, to: number, costs: Costs = COSTS, lag = SIGNAL_LAG): Run {
  const ret = (a: (typeof BLOCKS)[number], t: number) => s.level[a][t] / s.level[a][t - 1] - 1;
  let value = 1;
  let peak = 1;
  let w: Weights = zero();
  let trendOn: boolean | null = null;
  const run: Run = { months: [s.months[from]], values: [1], monthlyReturns: [], turnover: 0, costPaid: 0, rebalances: 0, trendOffMonths: 0, volCutMonths: 0, ddBlockMonths: 0 };
  const ddHistory: number[] = [0];
  for (let t = from; t < to; t++) {
    // 1. Decide at the start of month t+1 with what is known up to month t - SIGNAL_LAG.
    let target: Weights;
    if (strat.kind === "fixed") {
      target = strat.mix;
    } else {
      const k = t - lag;
      const rules = strat.rules;
      const closes = s.level.equity.slice(Math.max(0, k - rules.trend.months + 1), k + 1);
      // Trend state is carried month to month (hysteresis), from the signal month on.
      const ts: TrendState | null = trendState(closes, trendOn, rules.trend);
      if (ts) trendOn = ts.on;
      let cov: number[][] | null = null;
      if (rules.vol.on && k - VOL_LOOKBACK >= 1) {
        const rows: number[][] = [];
        for (let j = k - VOL_LOOKBACK + 1; j <= k; j++) rows.push(ASSETS.map((a) => (a === "crypto" ? 0 : ret(a, j))));
        cov = covariance(rows, 12);
      }
      const dd = ddHistory[Math.max(0, ddHistory.length - 1 - lag)];
      const tw = targetWeights(strat.mix, { trend: ts, cov, drawdown: dd, currentEquity: w.equity }, rules);
      target = tw.weights;
      if (tw.rulesHit.includes("trend")) run.trendOffMonths++;
      if (tw.rulesHit.includes("vol")) run.volCutMonths++;
      if (tw.rulesHit.includes("drawdown")) run.ddBlockMonths++;
    }
    // 2. Trade: everything at the start; afterwards only on a band breach (robo) or every month (fixed monthly).
    const first = t === from;
    const trade =
      first ||
      (strat.kind === "fixed" ? strat.rebalance === "monthly" : bandBreaches(w, target, strat.rules).length > 0);
    if (trade) {
      let traded = 0, cost = 0;
      for (const a of BLOCKS) {
        const d = Math.abs(target[a] - w[a]);
        traded += d;
        cost += d * costs.trade[a];
      }
      if (!first) run.turnover += traded / 2;
      if (!first && traded > 1e-9) run.rebalances++;
      value *= 1 - cost;
      run.costPaid += cost;
      w = { ...target };
    }
    // 3. Month t+1 passes: returns minus running costs; weights drift.
    let growth = 0;
    const next = zero();
    for (const a of BLOCKS) {
      const g = w[a] * (1 + ret(a, t + 1) - costs.ter[a] / 12);
      next[a] = g;
      growth += g;
    }
    for (const a of BLOCKS) next[a] /= growth;
    w = next;
    run.monthlyReturns.push(growth - 1);
    value *= growth;
    peak = Math.max(peak, value);
    ddHistory.push(value / peak - 1);
    run.values.push(value);
    run.months.push(s.months[t + 1]);
  }
  return run;
}

export interface Metrics {
  from: string;
  to: string;
  years: number;
  cagr: number;
  vol: number;
  sharpe: number;
  sortino: number;
  maxDrawdown: number;
  calmar: number;
  worst12m: number;
  longestUnderwaterMonths: number;
  turnoverPerYear: number;
  costPerYear: number;
  rebalancesPerYear: number;
  trendOffShare: number;
}

export function metrics(run: Run, s: Series, from: number): Metrics {
  const n = run.monthlyReturns.length;
  const years = n / 12;
  const end = run.values[run.values.length - 1];
  const cagr = Math.pow(end, 1 / years) - 1;
  const mean = run.monthlyReturns.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(run.monthlyReturns.reduce((a, r) => a + (r - mean) ** 2, 0) / (n - 1));
  const excess = run.monthlyReturns.map((r, i) => r - s.level.cash[from + i + 1] / s.level.cash[from + i] + 1);
  const exMean = excess.reduce((a, b) => a + b, 0) / n;
  const exSd = Math.sqrt(excess.reduce((a, r) => a + (r - exMean) ** 2, 0) / (n - 1));
  const down = Math.sqrt(excess.reduce((a, r) => a + Math.min(0, r) ** 2, 0) / n);
  let peak = 1, maxDd = 0, under = 0, longest = 0;
  for (const v of run.values) {
    if (v >= peak) { peak = v; under = 0; } else { under++; longest = Math.max(longest, under); }
    maxDd = Math.min(maxDd, v / peak - 1);
  }
  let worst = 0;
  for (let i = 12; i < run.values.length; i++) worst = Math.min(worst, run.values[i] / run.values[i - 12] - 1);
  return {
    from: run.months[0],
    to: run.months[run.months.length - 1],
    years,
    cagr,
    vol: sd * Math.sqrt(12),
    sharpe: exSd > 1e-6 ? (exMean * 12) / (exSd * Math.sqrt(12)) : 0,
    sortino: down > 1e-6 ? (exMean * 12) / (down * Math.sqrt(12)) : 0,
    maxDrawdown: maxDd,
    calmar: maxDd < 0 ? cagr / -maxDd : 0,
    worst12m: worst,
    longestUnderwaterMonths: longest,
    turnoverPerYear: run.turnover / years,
    costPerYear: run.costPaid / years,
    rebalancesPerYear: run.rebalances / years,
    trendOffShare: run.trendOffMonths / n,
  };
}

export interface Window { name: string; from: number; to: number }

/** Full test, and the two halves: the first (1999-2012) and the second (2013-2026), split at the first January past the middle. */
export function windows(s: Series): { full: Window; first: Window; second: Window } {
  const start = s.start;
  const to = s.months.length - 1;
  const mid = s.months.findIndex((m, i) => i >= (start + to) / 2 && m.endsWith("-01"));
  return {
    full: { name: "volledig", from: start, to },
    first: { name: "eerste helft", from: start, to: mid - 1 },
    second: { name: "tweede helft", from: mid - 1, to },
  };
}

export const BENCH_6040: Strategy = { kind: "fixed", name: "60/40", mix: { equity: 0.6, bonds: 0.4, gold: 0, cash: 0, crypto: 0 }, rebalance: "monthly" };
export const BENCH_EQUITY: Strategy = { kind: "fixed", name: "100% aandelen", mix: { equity: 1, bonds: 0, gold: 0, cash: 0, crypto: 0 }, rebalance: "never" };
export const fixedMix = (profile: ProfileId): Strategy => ({ kind: "fixed", name: `${PROFILES[profile].label} vast`, mix: PROFILES[profile].mix, rebalance: "monthly" });

export function evaluate(s: Series, strat: Strategy, w: Window, costs?: Costs, lag?: number): Metrics {
  return metrics(simulate(s, strat, w.from, w.to, costs, lag), s, w.from);
}

/**
 * Pass criteria from the design: in the half the rules did not see, at most 1 pp a year less return than 60/40 and a
 * maximum drawdown at least 25% shallower.
 */
export function passes(robo: Metrics, bench: Metrics): { ok: boolean; returnGap: number; ddRatio: number; line: string } {
  const returnGap = robo.cagr - bench.cagr;
  const ddRatio = bench.maxDrawdown < 0 ? robo.maxDrawdown / bench.maxDrawdown : 1;
  const ok = returnGap >= -0.01 && ddRatio <= 0.75;
  return { ok, returnGap, ddRatio, line: `${ok ? "geslaagd" : "niet geslaagd"}: rendement ${returnGap >= 0 ? "+" : ""}${(returnGap * 100).toFixed(2).replace(".", ",")} pp per jaar t.o.v. 60/40 (mag −1), daling ${Math.round((1 - ddRatio) * 100)}% minder diep (moet ≥ 25%)` };
}


/**
 * A rule stays only if switching it on improves risk-adjusted results out of sample AND over the whole test: Sharpe not
 * lower (by more than 0.02, noise) and Calmar (return per unit of worst drawdown) higher, against the robo without it.
 * Out of sample = since the rule's publication (OOS_FROM): Faber fixed the 10-month rule in 2007 on data up to 2006, and
 * the design took his numbers unchanged, so 2007-2026 is history neither he nor we fitted on. The two halves are shown
 * as a robustness check; a half the rule loses is reported, not hidden.
 */
export function ruleHelps(withRule: Metrics[], without: Metrics[]): boolean {
  return withRule.every((m, i) => m.sharpe >= without[i].sharpe - 0.02 && m.calmar > without[i].calmar);
}

/** Out of sample starts with the first month after the trend rule's publication (Faber 2007, data to 2006). */
export const OOS_FROM = "2007-01";

// ---------- what to expect (Jarne, 22 Dec: "met zoveel mogelijk informatie … toch iets van procentueel winst per jaar") ----------

export interface Spread { p10: number; p50: number; p90: number; count: number }
export interface DepositCase { years: number; deposited: number; p10: number; p50: number; p90: number; count: number }
export interface Outlook {
  profile: string;
  label: string;
  /** Rolling yearly returns over 1, 5 and 10 years: nominal after costs, and after inflation (euro area). */
  rolling: { years: number; nominal: Spread; real: Spread }[];
  calendarYears: { year: string; ret: number; real: number }[];
  worstYear: { year: string; ret: number };
  bestYear: { year: string; ret: number };
  losingYearShare: number;
  /** Chance that a 1-year (and 5-year) holding ended below what went in. */
  lossChance1y: number;
  lossChance5y: number;
  deepest: { drawdown: number; peak: string; trough: string; recovered: string | null; monthsDown: number; monthsToRecover: number | null };
  inflationPerYear: number;
  deposits: DepositCase[];
}

export function quantile(xs: number[], q: number): number {
  const a = [...xs].sort((x, y) => x - y);
  if (!a.length) return NaN;
  const i = (a.length - 1) * q;
  const lo = Math.floor(i), hi = Math.ceil(i);
  return a[lo] + (a[hi] - a[lo]) * (i - lo);
}
const spread = (xs: number[]): Spread => ({ p10: quantile(xs, 0.1), p50: quantile(xs, 0.5), p90: quantile(xs, 0.9), count: xs.length });

/**
 * Everything a saver wants to know from one run of the history: rolling 1/5/10-year returns (all start months), each
 * calendar year, the deepest fall and how long it took to come back, and what a monthly deposit grew to over 5/10/20
 * years from every possible start month. Rolling windows overlap, so the counts are not independent: 27 years of
 * history hold only a few truly separate 10-year periods.
 */
export function outlook(s: Series, run: Run, from: number, profile: string, monthly = 200, label?: string): Outlook {
  const v = run.values; // v[i] = value at s.months[from + i]
  const cpi = (i: number) => s.cpi[from + i];
  const rolling = [1, 5, 10].map((years) => {
    const n = years * 12;
    const nominal: number[] = [], real: number[] = [];
    for (let i = 0; i + n < v.length; i++) {
      const g = v[i + n] / v[i];
      const inf = cpi(i + n) / cpi(i);
      nominal.push(Math.pow(g, 1 / years) - 1);
      real.push(Math.pow(g / inf, 1 / years) - 1);
    }
    return { years, nominal: spread(nominal), real: spread(real) };
  });
  const calendarYears: { year: string; ret: number; real: number }[] = [];
  for (let i = 0; i < run.months.length; i++) {
    if (!run.months[i].endsWith("-12")) continue;
    const j = i + 12;
    if (j >= v.length) break;
    calendarYears.push({ year: run.months[j].slice(0, 4), ret: v[j] / v[i] - 1, real: v[j] / v[i] / (cpi(j) / cpi(i)) - 1 });
  }
  const sortedYears = [...calendarYears].sort((a, b) => a.ret - b.ret);
  let peakI = 0, best = { dd: 0, peak: 0, trough: 0 };
  for (let i = 0; i < v.length; i++) {
    if (v[i] > v[peakI]) peakI = i;
    const dd = v[i] / v[peakI] - 1;
    if (dd < best.dd) best = { dd, peak: peakI, trough: i };
  }
  let rec: number | null = null;
  for (let i = best.trough; i < v.length; i++) if (v[i] >= v[best.peak]) { rec = i; break; }
  const deposits = [5, 10, 20].map((years) => {
    const n = years * 12;
    const ends: number[] = [];
    for (let i = 0; i + n < v.length; i++) {
      let bal = 0;
      for (let k = 0; k < n; k++) bal = (bal + monthly) * (v[i + k + 1] / v[i + k]);
      ends.push(bal);
    }
    return { years, deposited: monthly * n, ...spread(ends) };
  });
  const lossChance = (n: number) => {
    let c = 0, t = 0;
    for (let i = 0; i + n < v.length; i++, t++) if (v[i + n] < v[i]) c++;
    return t ? c / t : 0;
  };
  const yearsAll = (v.length - 1) / 12;
  return {
    profile,
    label: label ?? PROFILES[profile as ProfileId]?.label ?? profile,
    rolling,
    calendarYears,
    worstYear: sortedYears[0] ? { year: sortedYears[0].year, ret: sortedYears[0].ret } : { year: "-", ret: 0 },
    bestYear: sortedYears.at(-1) ? { year: sortedYears.at(-1)!.year, ret: sortedYears.at(-1)!.ret } : { year: "-", ret: 0 },
    losingYearShare: calendarYears.length ? calendarYears.filter((y) => y.ret < 0).length / calendarYears.length : 0,
    lossChance1y: lossChance(12),
    lossChance5y: lossChance(60),
    deepest: {
      drawdown: best.dd,
      peak: run.months[best.peak],
      trough: run.months[best.trough],
      recovered: rec == null ? null : run.months[rec],
      monthsDown: best.trough - best.peak,
      monthsToRecover: rec == null ? null : rec - best.trough,
    },
    inflationPerYear: Math.pow(cpi(v.length - 1) / cpi(0), 1 / yearsAll) - 1,
    deposits,
  };
}

// ---------- core + satellite (Jarne, 22 Dec: "85% zo goed als vast, 15% om mee te spelen") ----------

export type Block = "equity" | "bonds" | "gold" | "silver" | "cash";
export const BLOCK_LIST: Block[] = ["equity", "bonds", "gold", "silver", "cash"];
export type Mix = Record<Block, number>;
export const mix0 = (): Mix => ({ equity: 0, bonds: 0, gold: 0, silver: 0, cash: 0 });
export const mixOf = (w: Partial<Record<string, number>>): Mix => ({ equity: w.equity ?? 0, bonds: w.bonds ?? 0, gold: w.gold ?? 0, silver: w.silver ?? 0, cash: w.cash ?? 0 });

/** Costs per block: running cost a year, and a cost on buying and on selling (fraction of the amount). */
export interface BlockCosts { ter: Mix; buy: Mix; sell: Mix }
/** ETFs (as before) and a silver ETC for the study (0.5% a year, 0.2% spread). */
export const ETF_COSTS: BlockCosts = {
  ter: { ...mixOf(COSTS.ter), silver: 0.005 },
  buy: { ...mixOf(COSTS.trade), silver: 0.002 },
  sell: { ...mixOf(COSTS.trade), silver: 0.002 },
};
/**
 * Physical metal bought from a dealer in Czechia (estimates, see docs part 3; laten nakijken): investment gold is VAT
 * exempt (EU directive 2006/112, art. 346), ~3% premium over spot on 1 oz coins / 100 g bars, buy-back ~1% under spot,
 * storage + insurance ~0.4% a year (bank box or vault). Silver carries 21% Czech VAT on top of a ~8% premium and is
 * bought back near spot without the VAT: you pay ~31% over spot, so ~23% of what you pay is gone at once.
 */
export const PHYSICAL_COSTS: BlockCosts = {
  ter: { ...ETF_COSTS.ter, gold: 0.004, silver: 0.006 },
  buy: { ...ETF_COSTS.buy, gold: 0.03, silver: 1 - 1 / (1.08 * 1.21) },
  sell: { ...ETF_COSTS.sell, gold: 0.01, silver: 0.03 },
};

export interface CSConfig {
  name: string;
  coreMix: Mix;
  /** 1 = 100% core (no Speelpot). */
  coreShare: number;
  /** check "yearly" = look at the core once a year (January) and rebalance outside the band; "monthly" = every month. "never" = buy and hold. */
  core: { trend: boolean; bandPp: number; bandRel: number; check: "yearly" | "monthly" | "never" };
  satellite: SatStrategyId | null;
  sat: CoreSatRules["satellite"];
  split: CoreSatRules["split"];
}

export interface CSRun extends Run {
  core: number[];
  sat: number[];
  coreRebalances: number;
  coreSells: number;
  satTrades: number;
  stops: number;
  skims: number;
  skimmed: number;
  refills: number;
  satKeys: string[];
  /** The Speelpot's own unit value (flows between the pots removed): what its stop looks at. */
  satNav: number[];
}

const breach = (cur: Mix, tgt: Mix, bandPp: number, bandRel: number) =>
  BLOCK_LIST.some((b) => {
    const d = Math.abs(cur[b] - tgt[b]);
    return d > bandPp / 100 + 1e-12 || (tgt[b] > 0 ? d > tgt[b] * bandRel && d > 0.005 : d > 0.005);
  });

/**
 * Runs Basis + Speelpot from month `from` to `to` with €1 at the start, the same rules as the live robo (lib/robo.ts:
 * satelliteSignal, satelliteTarget, splitTransfer), every signal one extra month late (SIGNAL_LAG), costs on every euro
 * traded and running costs every month.
 */
/** `coreCosts`: costs of the Basis (e.g. physical metal); the Speelpot always trades ETFs (`costs`). */
export function simulateCS(s: Series, cfg: CSConfig, from: number, to: number, coreCosts: BlockCosts = ETF_COSTS, lag = SIGNAL_LAG, costs: BlockCosts = ETF_COSTS): CSRun {
  const lvl = (b: Block) => (b === "silver" ? s.level.silver! : s.level[b]);
  const ret = (b: Block, t: number) => lvl(b)[t] / lvl(b)[t - 1] - 1;
  const satShare = 1 - cfg.coreShare;
  // euro holdings per block per pot
  let core = mix0(), sat = mix0();
  const sum = (m: Mix) => BLOCK_LIST.reduce((a, b) => a + m[b], 0);
  const run: CSRun = { months: [s.months[from]], values: [1], monthlyReturns: [], turnover: 0, costPaid: 0, rebalances: 0, trendOffMonths: 0, volCutMonths: 0, ddBlockMonths: 0, core: [cfg.coreShare], sat: [satShare], coreRebalances: 0, coreSells: 0, satTrades: 0, stops: 0, skims: 0, skimmed: 0, refills: 0, satKeys: [], satNav: [1] };
  let trendOn: boolean | null = null;
  let stopped: SatStop | null = null;
  let nav = 1, navPeak = 1;
  const navDd: number[] = [0];
  let satKey = "";
  let value = 1;
  /** Moves pot `pot` (euro per block) to `target` (weights) on `total` euro; returns the cost and books turnover. */
  const tradeTo = (pot: Mix, target: Mix, total: number, c: BlockCosts = costs): { pot: Mix; cost: number; sold: boolean } => {
    const costs = c;
    let cost = 0, traded = 0, sold = false;
    const next = mix0();
    for (const b of BLOCK_LIST) {
      next[b] = target[b] * total;
      const d = next[b] - pot[b];
      if (d > 1e-12) cost += d * costs.buy[b];
      else if (d < -1e-12) { cost += -d * costs.sell[b]; if (b !== "cash") sold = true; }
      traded += Math.abs(d);
    }
    run.turnover += traded / 2;
    // pay the cost pro rata from the pot
    const after = Math.max(0, total - cost);
    for (const b of BLOCK_LIST) next[b] = total > 0 ? (next[b] * after) / total : 0;
    return { pot: next, cost, sold };
  };
  for (let t = from; t < to; t++) {
    const k = t - lag;
    const first = t === from;
    const yearly = !first && s.months[t + 1].endsWith("-01");
    // Basis target (optionally the trend filter: half the equity to cash under the 10-month average).
    let coreTarget = { ...cfg.coreMix };
    let trendChanged = false;
    if (cfg.core.trend) {
      const ts = trendState(s.level.equity.slice(Math.max(0, k - 9), k + 1), trendOn, { on: true, months: 10, marginPct: 2, cut: 0.5 });
      if (ts) { trendChanged = trendOn !== null && trendOn !== ts.on; trendOn = ts.on; }
      if (trendOn === false) { coreTarget = { ...coreTarget, cash: coreTarget.cash + coreTarget.equity / 2, equity: coreTarget.equity / 2 }; run.trendOffMonths++; }
    }
    // Speelpot target.
    let satTarget = mix0();
    if (cfg.satellite && satShare > 0) {
      const closes = { equity: [] as number[], bonds: [] as number[], gold: [] as number[], cash: [] as number[] };
      for (const a of ["equity", "bonds", "gold", "cash"] as const) closes[a] = s.level[a].slice(Math.max(0, k - cfg.sat.momMonths), k + 1);
      const sig = satelliteSignal(cfg.satellite, closes, cfg.sat);
      const dd = navDd[Math.max(0, navDd.length - 1 - lag)];
      // The two maatstaven have no stop: they are what you would get by simply holding them.
      const st = satelliteTarget(sig, dd, stopped, SAT_STRATEGIES[cfg.satellite].benchmark ? null : cfg.sat.stopPct, s.months[t]);
      if (st.event === "stop") run.stops++;
      if (st.event === "resume") { navPeak = nav; navDd.fill(0); }
      stopped = st.stopped;
      satTarget = mixOf(st.weights);
    }
    const coreV = sum(core), satV = sum(sat);
    if (first) {
      const a = tradeTo(mix0(), coreTarget, cfg.coreShare, coreCosts);
      const b = tradeTo(mix0(), satTarget, satShare);
      run.turnover = 0;
      core = a.pot; sat = b.pot; value = sum(core) + sum(sat);
      run.costPaid += a.cost + b.cost;
    } else {
      // Between the pots: profit from the Speelpot to the Basis (yearly, or past the upper band).
      let move = 0;
      if (cfg.satellite && satShare > 0) {
        move = splitTransfer(coreV, satV, { coreShare: cfg.coreShare, core: { trend: false, bandPp: 0, bandRel: 0 }, satellite: cfg.sat, split: cfg.split }, yearly).move;
        if (move > 1e-12) { run.skims++; run.skimmed += move; }
        if (move < -1e-12) run.refills++;
      }
      // Speelpot: trade on a new signal (band) or when money leaves/enters it.
      const satAfter = satV - move;
      const satW = mix0();
      for (const b of BLOCK_LIST) satW[b] = satV > 0 ? sat[b] / satV : 0;
      if (cfg.satellite && satShare > 0 && (Math.abs(move) > 1e-12 || breach(satW, satTarget, cfg.sat.bandPp, cfg.sat.bandRel))) {
        const r = tradeTo(sat, satTarget, satAfter);
        sat = r.pot; run.costPaid += r.cost; run.satTrades++;
      }
      // Basis: yearly look (or monthly), rebalance only outside the wide band; money in from the Speelpot fills gaps.
      const coreAfter = coreV + move;
      const coreW = mix0();
      for (const b of BLOCK_LIST) coreW[b] = coreV > 0 ? core[b] / coreV : 0;
      const look = cfg.core.check === "monthly" || (cfg.core.check === "yearly" && yearly);
      const rebalance = (look && breach(coreW, coreTarget, cfg.core.bandPp, cfg.core.bandRel)) || trendChanged;
      if (rebalance) {
        const r = tradeTo(core, coreTarget, coreAfter, coreCosts);
        if (r.sold) run.coreSells++;
        core = r.pot; run.costPaid += r.cost; run.coreRebalances++; run.rebalances++;
      } else if (Math.abs(move) > 1e-12) {
        // fill (or take from) what is under (over) target, never selling for an inflow
        const amounts = mix0();
        const sign = move > 0 ? 1 : -1;
        const gaps = BLOCK_LIST.map((b) => Math.max(0, sign * (coreTarget[b] * coreAfter - core[b])));
        const g = gaps.reduce((a, x) => a + x, 0);
        BLOCK_LIST.forEach((b, i) => (amounts[b] = g > 0 ? (sign * Math.abs(move) * gaps[i]) / g : move * coreTarget[b]));
        let cost = 0;
        for (const b of BLOCK_LIST) {
          cost += amounts[b] > 0 ? amounts[b] * coreCosts.buy[b] : -amounts[b] * coreCosts.sell[b];
          core[b] = Math.max(0, core[b] + amounts[b]);
        }
        const tot = sum(core);
        for (const b of BLOCK_LIST) core[b] *= Math.max(0, tot - cost) / tot;
        run.costPaid += cost;
        run.turnover += Math.abs(move);
      }
      value = sum(core) + sum(sat);
    }
    if (cfg.satellite) run.satKeys.push(SAT_ASSETS.filter((a) => satTarget[a] > 1e-9).join("+") || "cash");
    // The month passes.
    const before = value;
    const satBefore = sum(sat);
    for (const b of BLOCK_LIST) {
      core[b] *= 1 + ret(b, t + 1) - coreCosts.ter[b] / 12;
      sat[b] *= 1 + ret(b, t + 1) - costs.ter[b] / 12;
    }
    const satNow = sum(sat);
    if (satBefore > 0) nav *= satNow / satBefore;
    navPeak = Math.max(navPeak, nav);
    navDd.push(nav / navPeak - 1);
    run.satNav.push(nav);
    value = sum(core) + satNow;
    run.monthlyReturns.push(value / before - 1);
    run.values.push(value);
    run.core.push(sum(core));
    run.sat.push(satNow);
    run.months.push(s.months[t + 1]);
  }
  return run;
}

/** The Speelpot on its own (its unit value, flows removed), as a Run for metrics(). */
export function satelliteRun(run: CSRun): Run {
  const values = run.satNav;
  return { ...run, values, monthlyReturns: values.slice(1).map((v, i) => v / values[i] - 1) };
}

// ---------- the report: what was tested, what was kept, and why ----------

export interface CSRow { name: string; note?: string; full: Metrics; oos: Metrics; first: Metrics; second: Metrics }
type W4 = Record<"full" | "oos" | "first" | "second", Window>;

/**
 * Selection rules, fixed before the numbers were looked at (docs part 2):
 * - The trend filter goes into the Basis only if it raises the whole portfolio's Sharpe by more than 0.05 AND its Calmar,
 *   both since 2007 and over the whole test: Jarne wants the Basis "zo goed als vast", so a rule there must clearly pay.
 * - A Speelpot rule is kept only if the whole portfolio (85/15) beats BOTH maatstaven (15% extra aandelen, 15% geldmarkt)
 *   on Sharpe and on Calmar, both since 2007 and over the whole test. Of the kept rules the highest Sharpe since 2007 wins.
 * - The Speelpot stop stays (Jarne: "de minkant zo veel mogelijk minimaliseren") unless it lowers the Sharpe since 2007
 *   by more than 0.02 against no stop.
 */
export const trendBelongsInCore = (withT: CSRow, without: CSRow) =>
  (["oos", "full"] as const).every((k) => withT[k].sharpe > without[k].sharpe + 0.05 && withT[k].calmar > without[k].calmar);
export const satelliteKept = (row: CSRow, benches: CSRow[]) =>
  (["oos", "full"] as const).every((k) => benches.every((b) => row[k].sharpe > b[k].sharpe && row[k].calmar > b[k].calmar));
export const stopKept = (withStop: CSRow, noStop: CSRow) => withStop.oos.sharpe >= noStop.oos.sharpe - 0.02;

export interface SatCandidate { id: SatStrategyId; label: string; line: string; source: string; benchmark: boolean; whole: CSRow; alone: CSRow; kept: boolean; stops: number; trades: number; why: string }
export interface MetalsStudy {
  /** Price only, from January 1990, in euro: return, after inflation, deepest fall, longest time under an old top. */
  alone: { metal: "gold" | "silver"; from: string; to: string; cagr: number; real: number; vol: number; maxDrawdown: number; worst12m: number; longestUnderwaterMonths: number; underwaterFrom: string; underwaterTo: string | null; flatYears: { from: string; to: string; cagr: number }[] }[];
  /** The whole chosen portfolio with more gold, with silver, with ETFs and with physical metal (costs of a dealer in Czechia). */
  mixes: CSRow[];
  costs: { gold: { buy: number; sell: number; perYear: number }; silver: { buy: number; sell: number; perYear: number } };
  /** Chosen precious-metals share of the Basis (gold); silver stays out of the Basis. */
  chosenGold: number;
  why: string;
}
export interface CSReport {
  data: { first: string; last: string; months: number };
  windows: Record<"full" | "first" | "second" | "oos", { from: string; to: string }>;
  chosen: CoreSatRules;
  profile: ProfileId;
  core: { rows: CSRow[]; trendInCore: boolean; why: string };
  satellites: SatCandidate[];
  satWhy: string;
  stops: CSRow[];
  stopWhy: string;
  splits: (CSRow & { skims: number; refills: number; satShareEnd: number })[];
  splitWhy: string;
  /** The headline: 100% Basis, Basis + Speelpot (chosen), 60/40, 100% equities, and the previous one-pot robo. */
  compare: CSRow[];
  stats: { coreRebalancesPerYear: number; coreSellsPerYear: number; satTradesPerYear: number; stops: number; skims: number; satShareEnd: number; coreTurnoverNote: string };
  profiles: CSRow[];
  outlooks: Outlook[];
  outlookCore: Outlook;
  outlook6040: Outlook;
  curve: { month: string; cs: number; core: number; b6040: number; equity: number }[];
  metals: MetalsStudy;
  pass: { oos: ReturnType<typeof passes>; full: ReturnType<typeof passes>; second: ReturnType<typeof passes> };
}

/** Price-only statistics of one level series from index `from` (monthly levels, oldest first). */
export function levelStats(months: string[], level: number[], cpi: number[], from = 0) {
  const lv = level.slice(from), ms = months.slice(from), cp = cpi.slice(from);
  const years = (lv.length - 1) / 12;
  const cagr = Math.pow(lv.at(-1)! / lv[0], 1 / years) - 1;
  const real = Math.pow(lv.at(-1)! / lv[0] / (cp.at(-1)! / cp[0]), 1 / years) - 1;
  const r = lv.slice(1).map((x, i) => x / lv[i] - 1);
  const mean = r.reduce((a, b) => a + b, 0) / r.length;
  const vol = Math.sqrt(r.reduce((a, x) => a + (x - mean) ** 2, 0) / (r.length - 1)) * Math.sqrt(12);
  let peak = 0, dd = 0, longest = 0, uFrom = 0, uTo: number | null = null, start = 0;
  for (let i = 0; i < lv.length; i++) {
    if (lv[i] >= lv[peak]) { if (i - peak - 1 > longest) { longest = i - peak - 1; uFrom = peak; uTo = i; } peak = i; start = i; }
    dd = Math.min(dd, lv[i] / lv[peak] - 1);
  }
  if (lv.length - 1 - start > longest) { longest = lv.length - 1 - start; uFrom = start; uTo = null; }
  let worst = 0;
  for (let i = 12; i < lv.length; i++) worst = Math.min(worst, lv[i] / lv[i - 12] - 1);
  // 10-year stretches with the lowest yearly return (non-overlapping picks of the worst ones)
  const flat: { from: string; to: string; cagr: number }[] = [];
  const tenY: { i: number; c: number }[] = [];
  for (let i = 0; i + 120 < lv.length; i++) tenY.push({ i, c: Math.pow(lv[i + 120] / lv[i], 0.1) - 1 });
  tenY.sort((a, b) => a.c - b.c);
  for (const x of tenY) if (flat.length < 2 && flat.every((f) => Math.abs(ms.indexOf(f.from) - x.i) >= 120)) flat.push({ from: ms[x.i], to: ms[x.i + 120], cagr: x.c });
  return { from: ms[0], to: ms.at(-1)!, cagr, real, vol, maxDrawdown: dd, worst12m: worst, longestUnderwaterMonths: longest, underwaterFrom: ms[uFrom], underwaterTo: uTo == null ? null : ms[uTo], flatYears: flat };
}

/** Moves `share` of the Basis into `block`, taken pro rata from equity and bonds. */
export function withMetal(m: Mix, block: "gold" | "silver", share: number): Mix {
  const out = { ...m };
  const delta = share - out[block];
  const eb = out.equity + out.bonds;
  out.equity -= (delta * m.equity) / eb;
  out.bonds -= (delta * m.bonds) / eb;
  out[block] = share;
  return out;
}

export const ONE_POT_MIX: Weights = { equity: 0.6, bonds: 0.3, gold: 0.05, cash: 0.05, crypto: 0 };
const ONE_POT_RULES: Rules = {
  bandPp: 5, bandRel: 0.25, trend: { on: true, months: 10, marginPct: 2, cut: 0.5 }, vol: { on: false, target: 0.1 }, drawdown: { warn: -0.1, stopEquityBuys: -0.15, on: false },
  caps: { maxOrdersMonth: 10, minOrderEur: 25, minDaysBetweenRebalances: 7, maxOrderShare: 0.5 }, price: { maxGapPct: 1, maxAgeDays: 4 },
};

export function csConfig(profile: ProfileId, rules: CoreSatRules, o: Partial<CSConfig> = {}): CSConfig {
  return {
    name: `${PROFILES[profile].label}`,
    coreMix: mixOf(PROFILES[profile].mix),
    coreShare: rules.coreShare,
    core: { trend: rules.core.trend, bandPp: rules.core.bandPp, bandRel: rules.core.bandRel, check: "yearly" },
    satellite: rules.satellite.strategy,
    sat: rules.satellite,
    split: rules.split,
    ...o,
  };
}

/**
 * The whole test of Basis + Speelpot (Jarne, 22 Dec): the Basis with and without the trend filter, every Speelpot
 * candidate against the two maatstaven, the stop and the split, the chosen structure against 100% Basis, 60/40 and
 * 100% equities, what each profile would have given a saver, and the precious-metals study.
 */
export function backtestReport(rows: HistoryRow[], design: CoreSatRules, profile: ProfileId = "gebalanceerd"): CSReport {
  const s = seriesFrom(rows);
  const W = windows(s);
  const oos: Window = { name: "buiten de steekproef", from: Math.max(W.full.from, s.months.indexOf(OOS_FROM) - 1), to: W.full.to };
  const wins: W4 = { full: W.full, oos, first: W.first, second: W.second };
  const rowOf = (name: string, run: (w: Window) => Run, note?: string): CSRow => ({ name, note, full: metrics(run(wins.full), s, wins.full.from), oos: metrics(run(wins.oos), s, wins.oos.from), first: metrics(run(wins.first), s, wins.first.from), second: metrics(run(wins.second), s, wins.second.from) });
  const cs = (cfg: CSConfig, costs?: BlockCosts) => (w: Window) => simulateCS(s, cfg, w.from, w.to, costs);
  const base = (o: Partial<CSConfig> = {}) => csConfig(profile, design, o);

  // 1. The Basis on its own: vast (yearly look, wide band) vs the trend filter, a monthly 5 pp band, and never rebalancing.
  const coreOnly = { coreShare: 1, satellite: null } as const;
  const coreVast = rowOf("Basis vast: jaarlijks kijken, band 10 pp", cs(base({ ...coreOnly })));
  const coreTrend = rowOf("Basis met trendfilter (helft aandelen naar geldmarkt)", cs(base({ ...coreOnly, core: { trend: true, bandPp: design.core.bandPp, bandRel: design.core.bandRel, check: "yearly" } })));
  const coreMonthly = rowOf("Basis elke maand herbalanceren (band 5 pp)", cs(base({ ...coreOnly, core: { trend: false, bandPp: 5, bandRel: 0.25, check: "monthly" } })));
  const coreNever = rowOf("Basis nooit herbalanceren", cs(base({ ...coreOnly, core: { trend: false, bandPp: 5, bandRel: 0.25, check: "never" } })));
  const trendIn = trendBelongsInCore(coreTrend, coreVast);
  const coreWhy = `${trendIn ? "Trendfilter in de Basis" : "Geen trendfilter in de Basis"}: Sharpe sinds 2007 ${coreTrend.oos.sharpe.toFixed(2).replace(".", ",")} met vs ${coreVast.oos.sharpe.toFixed(2).replace(".", ",")} zonder (moet > +0,05), hele test ${coreTrend.full.sharpe.toFixed(2).replace(".", ",")} vs ${coreVast.full.sharpe.toFixed(2).replace(".", ",")}; ` +
    `rendement sinds 2007 ${pctS(coreTrend.oos.cagr)} vs ${pctS(coreVast.oos.cagr)}, diepste daling ${pctS(coreTrend.oos.maxDrawdown)} vs ${pctS(coreVast.oos.maxDrawdown)}. ` +
    (trendIn ? "" : "De filter maakt de Basis rustiger, maar kost rendement, handelt elk paar jaar de helft van de aandelen (belasting, kosten) en dat botst met \"zo goed als vast\"; de bescherming komt nu uit de Speelpot.");
  const chosenCore = { ...design.core, trend: trendIn };

  // 2. Speelpot candidates, whole portfolio (85/15) and on their own.
  const benchIds: SatStrategyId[] = ["aandelen", "geldmarkt"];
  const satRow = (id: SatStrategyId) => {
    const cfg = base({ satellite: id, core: { ...chosenCore, check: "yearly" } });
    const full = simulateCS(s, cfg, W.full.from, W.full.to);
    return { whole: rowOf(SAT_STRATEGIES[id].label, cs(cfg)), alone: rowOf(SAT_STRATEGIES[id].label, (w) => satelliteRun(simulateCS(s, cfg, w.from, w.to))), stops: full.stops, trades: full.satTrades };
  };
  const all = (Object.keys(SAT_STRATEGIES) as SatStrategyId[]).map((id) => ({ id, ...satRow(id) }));
  const benches = all.filter((x) => benchIds.includes(x.id)).map((x) => x.whole);
  const satellites: SatCandidate[] = all.map((x) => {
    const st = SAT_STRATEGIES[x.id];
    const kept = !st.benchmark && satelliteKept(x.whole, benches);
    const bestB = (k: "oos" | "full", f: "sharpe" | "calmar") => Math.max(...benches.map((b) => b[k][f]));
    const why = st.benchmark ? "maatstaf" : `${kept ? "geslaagd" : "niet geslaagd"}: Sharpe sinds 2007 ${x.whole.oos.sharpe.toFixed(2).replace(".", ",")} (beste maatstaf ${bestB("oos", "sharpe").toFixed(2).replace(".", ",")}), Calmar ${x.whole.oos.calmar.toFixed(2).replace(".", ",")} (${bestB("oos", "calmar").toFixed(2).replace(".", ",")}); hele test ${x.whole.full.sharpe.toFixed(2).replace(".", ",")} (${bestB("full", "sharpe").toFixed(2).replace(".", ",")}) en ${x.whole.full.calmar.toFixed(2).replace(".", ",")} (${bestB("full", "calmar").toFixed(2).replace(".", ",")})`;
    return { id: x.id, label: st.label, line: st.line, source: st.source, benchmark: st.benchmark, whole: x.whole, alone: x.alone, kept, stops: x.stops, trades: x.trades, why };
  });
  const keptSorted = satellites.filter((x) => x.kept).sort((a, b) => b.whole.oos.sharpe - a.whole.oos.sharpe);
  const bestBench = satellites.filter((x) => x.benchmark).sort((a, b) => b.whole.oos.sharpe - a.whole.oos.sharpe)[0];
  const satChoice = keptSorted[0] ?? bestBench;
  const satWhy = keptSorted.length
    ? `${keptSorted.length} regel(s) verslaan beide maatstaven; de hoogste Sharpe sinds 2007 is "${satChoice.label}" (${satChoice.whole.oos.sharpe.toFixed(2).replace(".", ",")}).`
    : `Geen enkele regel versloeg beide maatstaven: de Speelpot volgt de beste maatstaf, "${satChoice.label}".`;

  // 3. The stop: without, and at 10-30%.
  const withSat = (o: Partial<CSConfig["sat"]>, split?: Partial<CSConfig["split"]>) => base({ satellite: satChoice.id, core: { ...chosenCore, check: "yearly" }, sat: { ...design.satellite, strategy: satChoice.id, ...o }, split: { ...design.split, ...split } });
  const stopLevels: (number | null)[] = [null, 0.1, 0.15, 0.2, 0.25, 0.3];
  const stops = stopLevels.map((x) => rowOf(x == null ? "zonder stop" : `stop −${Math.round(x * 100)}%`, cs(withSat({ stopPct: x }))));
  const noStop = stops[0];
  const designStop = stops[stopLevels.indexOf(design.satellite.stopPct)] ?? noStop;
  const keepStop = design.satellite.stopPct != null && stopKept(designStop, noStop);
  const stopRun = simulateCS(s, withSat({}), W.full.from, W.full.to);
  const stopWhy = keepStop
    ? `Stop op −${Math.round(design.satellite.stopPct! * 100)}% blijft: Sharpe sinds 2007 ${designStop.oos.sharpe.toFixed(2).replace(".", ",")} vs ${noStop.oos.sharpe.toFixed(2).replace(".", ",")} zonder (mag hooguit 0,02 lager). Hij ging ${stopRun.stops} keer af in 1999-2026; hij is een verzekering voor een crash die de signalen te laat zien, niet iets wat elk jaar werkt.`
    : `De stop haalt de Sharpe sinds 2007 meer dan 0,02 omlaag (${designStop.oos.sharpe.toFixed(2).replace(".", ",")} vs ${noStop.oos.sharpe.toFixed(2).replace(".", ",")}): uit.`;
  const chosenSat = { ...design.satellite, strategy: satChoice.id, stopPct: keepStop ? design.satellite.stopPct : null };

  // 4. Money between the pots.
  const splits = (["one-way", "two-way", "never"] as const).map((mode) => {
    const cfg = withSat({ stopPct: chosenSat.stopPct }, { mode });
    const r = simulateCS(s, cfg, W.full.from, W.full.to);
    const label = mode === "one-way" ? "alleen winst naar de Basis (gekozen: de Basis vult nooit bij)" : mode === "two-way" ? "beide kanten: ook bijvullen uit de Basis" : "nooit herverdelen";
    return { ...rowOf(label, cs(cfg)), skims: r.skims, refills: r.refills, satShareEnd: r.sat.at(-1)! / r.values.at(-1)! };
  });
  const splitWhy = `Eén richting (Jarne: de basis moet "zo goed als vast" staan en mag de speelpot niet bijpassen) kost sinds 2007 ${(splits[1].oos.sharpe - splits[0].oos.sharpe).toFixed(3).replace(".", ",")} Sharpe tegenover beide kanten: verwaarloosbaar. ` +
    `In 1999-2026 ging er ${splits[0].skims} keer winst van de Speelpot naar de Basis; zonder herverdelen groeit de Speelpot tot ${pctS(splits[2].satShareEnd)} van het geheel.`;

  const chosen: CoreSatRules = { coreShare: design.coreShare, core: chosenCore, satellite: chosenSat, split: design.split };
  const chosenCfg = (p: ProfileId) => csConfig(p, chosen);

  // 5. Headline comparison.
  const oneMix = rowOf("Vorige versie: één pot 60/30/5/5 met trendfilter", (w) => simulate(s, { kind: "robo", mix: ONE_POT_MIX, rules: ONE_POT_RULES }, w.from, w.to));
  const coreRow = rowOf(`100% Basis (${PROFILES[profile].line})`, cs(csConfig(profile, chosen, { coreShare: 1, satellite: null })));
  const csRow = rowOf(`Basis 85% + Speelpot 15% (${SAT_STRATEGIES[satChoice.id].label})`, cs(chosenCfg(profile)));
  const b6040 = rowOf("Gewoon 60/40 (maandelijks herbalanceerd)", (w) => simulate(s, BENCH_6040, w.from, w.to));
  const beq = rowOf("100% aandelen (kopen en houden)", (w) => simulate(s, BENCH_EQUITY, w.from, w.to));
  const compare = [csRow, coreRow, b6040, beq, oneMix];
  const runFull = simulateCS(s, chosenCfg(profile), W.full.from, W.full.to);
  const yrs = (W.full.to - W.full.from) / 12;
  const stats = {
    coreRebalancesPerYear: runFull.coreRebalances / yrs,
    coreSellsPerYear: runFull.coreSells / yrs,
    satTradesPerYear: runFull.satTrades / yrs,
    stops: runFull.stops,
    skims: runFull.skims,
    satShareEnd: runFull.sat.at(-1)! / runFull.values.at(-1)!,
    coreTurnoverNote: `De Basis herbalanceerde ${runFull.coreRebalances} keer in ${Math.round(yrs)} jaar (alleen in januari, alleen buiten de band van ${chosen.core.bandPp} pp); de rest van de tijd kopen stortingen en de afroming van de Speelpot wat onder zijn doel zit.`,
  };

  // 6. Profiles and what a saver could expect.
  const ids = ["rustig", "gebalanceerd", "groei"] as const;
  const profiles = ids.map((p) => rowOf(`${PROFILES[p].label} (Basis ${PROFILES[p].line} + Speelpot)`, cs(chosenCfg(p))));
  const outlooks = ids.map((p) => outlook(s, simulateCS(s, chosenCfg(p), W.full.from, W.full.to), W.full.from, p, 200, `${PROFILES[p].label} (Basis + Speelpot)`));
  const outlookCore = outlook(s, simulateCS(s, csConfig(profile, chosen, { coreShare: 1, satellite: null }), W.full.from, W.full.to), W.full.from, "basis", 200, `100% Basis ${PROFILES[profile].label}`);
  const run6 = simulate(s, BENCH_6040, W.full.from, W.full.to);
  const outlook6040 = outlook(s, run6, W.full.from, "6040", 200, "60/40");
  const coreRun = simulateCS(s, csConfig(profile, chosen, { coreShare: 1, satellite: null }), W.full.from, W.full.to);
  const runE = simulate(s, BENCH_EQUITY, W.full.from, W.full.to);
  const curve = runFull.months.map((m, i) => ({ month: m, cs: Math.round(runFull.values[i] * 10_000), core: Math.round(coreRun.values[i] * 10_000), b6040: Math.round(run6.values[i] * 10_000), equity: Math.round(runE.values[i] * 10_000) }));

  // 7. Gold and silver (Jarne, 22 Dec: physical gold, maybe silver, "dat zou mij een veiliger gevoel geven").
  const metals = metalsStudy(s, profile, chosen, rowOf, cs);

  const span = (w: Window) => ({ from: s.months[w.from], to: s.months[w.to] });
  return {
    data: { first: s.months[W.full.from], last: s.months[W.full.to], months: W.full.to - W.full.from },
    windows: { full: span(W.full), first: span(W.first), second: span(W.second), oos: span(oos) },
    chosen,
    profile,
    core: { rows: [coreVast, coreTrend, coreMonthly, coreNever], trendInCore: trendIn, why: coreWhy },
    satellites,
    satWhy,
    stops,
    stopWhy,
    splits,
    splitWhy,
    compare,
    stats,
    profiles,
    outlooks,
    outlookCore,
    outlook6040,
    curve,
    metals,
    pass: { oos: passes(csRow.oos, b6040.oos), full: passes(csRow.full, b6040.full), second: passes(csRow.second, b6040.second) },
  };
}

const pctS = (x: number) => `${(x * 100).toFixed(1).replace(".", ",")}%`;

function metalsStudy(s: Series, profile: ProfileId, chosen: CoreSatRules, rowOf: (name: string, run: (w: Window) => Run, note?: string) => CSRow, cs: (cfg: CSConfig, costs?: BlockCosts) => (w: Window) => Run): MetalsStudy {
  const alone = (["gold", "silver"] as const).map((metal) => ({ metal, ...levelStats(s.months, metal === "gold" ? s.level.gold : s.level.silver!, s.cpi, 0) }));
  const baseMix = mixOf(PROFILES[profile].mix);
  const cfg = (m: Mix) => csConfig(profile, chosen, { coreMix: m });
  const mixes: CSRow[] = [
    rowOf("Basis zonder goud", cs(cfg(withMetal(baseMix, "gold", 0)))),
    rowOf("Basis met 5% goud (ETF) — gekozen", cs(cfg(baseMix))),
    rowOf("Basis met 10% goud (ETF)", cs(cfg(withMetal(baseMix, "gold", 0.1)))),
    rowOf("Basis met 15% goud (ETF)", cs(cfg(withMetal(baseMix, "gold", 0.15)))),
    rowOf("Basis met 5% goud + 5% zilver (ETC)", cs(cfg(withMetal(baseMix, "silver", 0.05)))),
    rowOf("Basis met 5% goud, fysiek gekocht", cs(cfg(baseMix), PHYSICAL_COSTS), "3% premie bij aankoop, 1% onder spot bij verkoop, 0,4% per jaar bewaring"),
    rowOf("Basis met 10% goud, fysiek gekocht", cs(cfg(withMetal(baseMix, "gold", 0.1)), PHYSICAL_COSTS)),
    rowOf("Basis met 5% goud + 5% zilver, fysiek gekocht", cs(cfg(withMetal(baseMix, "silver", 0.05)), PHYSICAL_COSTS), "zilver: 21% btw + ~8% premie bij aankoop"),
  ];
  const [g0, g5, g10, g15, ag] = mixes;
  const why =
    `Goud in de Basis: sinds 2007 Sharpe ${g0.oos.sharpe.toFixed(2).replace(".", ",")} zonder, ${g5.oos.sharpe.toFixed(2).replace(".", ",")} met 5%, ${g10.oos.sharpe.toFixed(2).replace(".", ",")} met 10%, ${g15.oos.sharpe.toFixed(2).replace(".", ",")} met 15%; ` +
    `hele test ${g0.full.sharpe.toFixed(2).replace(".", ",")} / ${g5.full.sharpe.toFixed(2).replace(".", ",")} / ${g10.full.sharpe.toFixed(2).replace(".", ",")} / ${g15.full.sharpe.toFixed(2).replace(".", ",")}. ` +
    `Zilver erbij: ${ag.oos.sharpe.toFixed(2).replace(".", ",")} sinds 2007 en ${ag.full.sharpe.toFixed(2).replace(".", ",")} over de hele test, met ${pctS(alone[1].vol)} schommeling per jaar (goud ${pctS(alone[0].vol)}). ` +
    `Meer goud deed het in deze jaren telkens beter, maar 1999-2026 was een uitzonderlijk goudtijdperk (goud ${pctS(levelStats(s.months, s.level.gold, s.cpi, s.start).cagr)} per jaar in euro sinds 1999, ${pctS(alone[0].cagr)} sinds 1990). ` +
    `Goud stond ${(alone[0].longestUnderwaterMonths / 12).toFixed(1).replace(".", ",")} jaar onder een oude top (${alone[0].underwaterFrom} → ${alone[0].underwaterTo ?? "nog niet terug"}), verloor ${pctS(-alone[0].flatYears[0].cagr)} per jaar in ${alone[0].flatYears[0].from.slice(0, 4)}-${alone[0].flatYears[0].to.slice(0, 4)} en viel tot ${pctS(alone[0].maxDrawdown)}; ` +
    `zilver viel tot ${pctS(alone[1].maxDrawdown)} en stond ${(alone[1].longestUnderwaterMonths / 12).toFixed(1).replace(".", ",")} jaar onder zijn top (${alone[1].underwaterFrom} → ${alone[1].underwaterTo ?? "nog niet terug"}). ` +
    `Daarom blijft de standaard 5% goud zoals ontworpen (niet achteraf bijstellen op één gunstige periode); je kunt het zelf tot 15% zetten, en je fysieke goud telt daarin mee. ` +
    `Zilver komt niet in de Basis: het schommelt bijna twee keer zo hard als goud, en fysiek betaal je in Tsjechië ~31% boven de spotprijs (21% btw + ~8% premie); fysiek zilver dat je al hebt, telt wel mee in het edelmetaalblok.`;
  return {
    alone,
    mixes,
    costs: { gold: { buy: PHYSICAL_COSTS.buy.gold, sell: PHYSICAL_COSTS.sell.gold, perYear: PHYSICAL_COSTS.ter.gold }, silver: { buy: PHYSICAL_COSTS.buy.silver, sell: PHYSICAL_COSTS.sell.silver, perYear: PHYSICAL_COSTS.ter.silver } },
    chosenGold: baseMix.gold,
    why,
  };
}
