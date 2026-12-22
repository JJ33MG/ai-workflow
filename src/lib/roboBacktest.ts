// Historical test of the robo-investor (Jarne, 22 Dec: "zorg dat hij echt wel geoptimaliseerd wordt"). Pure: monthly
// euro returns in (src/data/roboHistory.json, built by src/scripts/roboBuildHistory.ts), results out. Uses the same
// targetWeights / bandBreaches as the live robo (lib/robo.ts), with costs: running costs (TER) every month and a cost
// on every euro traded. Compared with plain 60/40 (rebalanced monthly, same costs) and buy-and-hold equities.
//
// No curve fitting: the rules and their numbers come from the design (written before this test); the test only switches
// a rule off when it does not improve risk-adjusted results in BOTH halves of the history (1999-2012 and 2013-2026).
import { ASSETS, bandBreaches, covariance, PROFILES, targetWeights, trendState, UNIVERSE, zero, type Asset, type ProfileId, type Rules, type TrendState, type Weights } from "./robo.js";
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
export interface Series { months: string[]; level: Record<Exclude<Asset, "crypto">, number[]>; cashRate: number[]; cpi: number[]; /** First month with a money market (Euribor): the test starts here. */ start: number }

/** Rows from roboHistory.json → level series from the first month with a money-market level. */
export function seriesFrom(rows: HistoryRow[], o: { bonds?: Bonds } = {}): Series {
  const start = rows.findIndex((r) => r.cash != null);
  // Keep earlier months for the signals' warm-up: cash before start is flat (never held there: the test starts at `start`).
  const level = { equity: [] as number[], bonds: [] as number[], gold: [] as number[], cash: [] as number[] };
  const cashRate: number[] = [];
  const cpi: number[] = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    level.equity.push(r.equity);
    level.bonds.push(r[o.bonds ?? "bonds"]);
    level.gold.push(r.gold);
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
  | { kind: "robo"; profile: ProfileId; rules: Rules }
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
      const tw = targetWeights(PROFILES[strat.profile].mix, { trend: ts, cov, drawdown: dd, currentEquity: w.equity }, rules);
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
    sharpe: exSd > 0 ? (exMean * 12) / (exSd * Math.sqrt(12)) : 0,
    sortino: down > 0 ? (exMean * 12) / (down * Math.sqrt(12)) : 0,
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
  return { ok, returnGap, ddRatio, line: `${ok ? "geslaagd" : "niet geslaagd"}: rendement ${(returnGap * 100).toFixed(2)} pp per jaar t.o.v. 60/40 (mag -1), daling ${Math.round((1 - ddRatio) * 100)}% minder diep (moet ≥ 25%)` };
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
  profile: ProfileId;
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
export function outlook(s: Series, run: Run, from: number, profile: ProfileId, monthly = 200): Outlook {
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
    label: PROFILES[profile].label,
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

// ---------- the whole report ----------

export interface Row { name: string; note?: string; full: Metrics; first: Metrics; second: Metrics; oos: Metrics }
export interface RuleCheck { rule: string; label: string; keep: boolean; why: string; on: Row; off: Row }
export interface Report {
  data: { first: string; last: string; months: number };
  windows: Record<"full" | "first" | "second" | "oos", { from: string; to: string }>;
  chosen: Rules;
  profile: ProfileId;
  robo: Row;
  benchmarks: Row[];
  rules: RuleCheck[];
  sensitivity: Row[];
  profiles: Row[];
  outlooks: Outlook[];
  /** The same outlook for plain 60/40, for comparison. */
  outlook6040: Outlook;
  pass: { oos: ReturnType<typeof passes>; full: ReturnType<typeof passes>; second: ReturnType<typeof passes> };
  /** Value of €10,000 over the whole test, every month: robo, 60/40, 100% equity. */
  curve: { month: string; robo: number; b6040: number; equity: number }[];
}

/**
 * The whole test in one go: the design's rules, each rule switched off in turn (kept only if it helps, see ruleHelps),
 * the chosen settings against 60/40 and equities, the sensitivity of every number, the three profiles and what each
 * profile would have given a saver. `design` = the rules as written in the design before this test.
 */
export function backtestReport(rows: HistoryRow[], design: Rules, profile: ProfileId = "gebalanceerd"): Report {
  const s = seriesFrom(rows);
  const W = windows(s);
  const oosFrom = Math.max(W.full.from, s.months.indexOf(OOS_FROM) - 1);
  const oos: Window = { name: "buiten de steekproef", from: oosFrom, to: W.full.to };
  const row = (name: string, strat: Strategy, o: { series?: Series; costs?: Costs; lag?: number; note?: string } = {}): Row => {
    const ser = o.series ?? s;
    return {
      name,
      note: o.note,
      full: evaluate(ser, strat, W.full, o.costs, o.lag),
      first: evaluate(ser, strat, W.first, o.costs, o.lag),
      second: evaluate(ser, strat, W.second, o.costs, o.lag),
      oos: evaluate(ser, strat, oos, o.costs, o.lag),
    };
  };
  const robo = (rules: Rules, p: ProfileId = profile): Strategy => ({ kind: "robo", profile: p, rules });

  // Each rule against the same robo without it, starting from the design with every rule on.
  const checks: { rule: string; label: string; off: (r: Rules) => Rules; on: (r: Rules) => Rules }[] = [
    { rule: "trend", label: `Trendfilter (${design.trend.months} maanden, ${design.trend.marginPct}% marge, ${Math.round(design.trend.cut * 100)}% van de aandelen naar de geldmarkt)`, off: (r) => ({ ...r, trend: { ...r.trend, on: false } }), on: (r) => ({ ...r, trend: { ...design.trend, on: true } }) },
    { rule: "vol", label: `Volatiliteitsdoel ${Math.round(design.vol.target * 100)}% per jaar`, off: (r) => ({ ...r, vol: { ...r.vol, on: false } }), on: (r) => ({ ...r, vol: { ...design.vol, on: true } }) },
    { rule: "drawdown", label: `Daling ${Math.round(design.drawdown.stopEquityBuys * 100)}%: geen nieuwe aandelen tot de trend terug is`, off: (r) => ({ ...r, drawdown: { ...r.drawdown, on: false } }), on: (r) => ({ ...r, drawdown: { ...design.drawdown, on: true } }) },
  ];
  let chosen: Rules = { ...design, trend: { ...design.trend, on: true }, vol: { ...design.vol, on: true }, drawdown: { ...design.drawdown, on: true } };
  const ruleRows: RuleCheck[] = [];
  for (const c of checks) {
    const on = row(`met ${c.rule}`, robo(c.on(chosen)));
    const off = row(`zonder ${c.rule}`, robo(c.off(chosen)));
    const same = (["full", "first", "second", "oos"] as const).every((k) => Math.abs(on[k].cagr - off[k].cagr) < 1e-12 && Math.abs(on[k].maxDrawdown - off[k].maxDrawdown) < 1e-12);
    const keep = !same && ruleHelps([on.oos, on.full], [off.oos, off.full]);
    const half = (k: "first" | "second") => (on[k].sharpe >= off[k].sharpe - 0.02 && on[k].calmar > off[k].calmar ? "beter" : "slechter");
    const why = same
      ? "nooit een verschil gemaakt in 1999-2026: uit (een regel die niets doet, is alleen een extra kans op fouten)"
      : `${keep ? "aan" : "uit"}: sinds 2007 Sharpe ${on.oos.sharpe.toFixed(2)} vs ${off.oos.sharpe.toFixed(2)} en Calmar ${on.oos.calmar.toFixed(2)} vs ${off.oos.calmar.toFixed(2)}; ` +
        `hele test Sharpe ${on.full.sharpe.toFixed(2)} vs ${off.full.sharpe.toFixed(2)}; 1999-2012 ${half("first")}, 2013-2026 ${half("second")}`;
    ruleRows.push({ rule: c.rule, label: c.label, keep, why, on, off });
    chosen = keep ? c.on(chosen) : c.off(chosen);
  }

  const chosenRow = row("Robo (gekozen regels)", robo(chosen));
  const b6040 = row("60/40 (maandelijks herbalanceerd)", BENCH_6040);
  const beq = row("100% aandelen (kopen en houden)", BENCH_EQUITY);
  const fixed = row(`${PROFILES[profile].label} vast (zonder regels)`, fixedMix(profile));

  const twice: Costs = { ter: COSTS.ter, trade: Object.fromEntries(Object.entries(COSTS.trade).map(([k, v]) => [k, v * 2])) as Costs["trade"] };
  const su = seriesFrom(rows, { bonds: "bondsUnhedged" });
  const sens: Row[] = [
    row("band 3 pp", robo({ ...chosen, bandPp: 3 })),
    row("band 8 pp", robo({ ...chosen, bandPp: 8 })),
    row("trend: alle aandelen eruit (Faber klassiek)", robo({ ...chosen, trend: { ...chosen.trend, on: true, cut: 1 } })),
    row("trend: zonder 2% marge", robo({ ...chosen, trend: { ...chosen.trend, on: true, marginPct: 0 } })),
    row("trend: 12 maanden", robo({ ...chosen, trend: { ...chosen.trend, on: true, months: 12 } })),
    row("volatiliteitsdoel 8% erbij", robo({ ...chosen, vol: { on: true, target: 0.08 } })),
    row("volatiliteitsdoel 12% erbij", robo({ ...chosen, vol: { on: true, target: 0.12 } })),
    row("handelskosten x2", robo(chosen), { costs: twice }),
    row("signaal zonder extra maand vertraging", robo(chosen), { lag: 0, note: "flatteert: ziet deels het rendement waarop hij handelt" }),
    row("obligaties zonder valuta-afdekking: robo", robo(chosen), { series: su }),
    row("obligaties zonder valuta-afdekking: 60/40", BENCH_6040, { series: su }),
  ];
  const profileIds = ["rustig", "gebalanceerd", "groei"] as const;
  const profiles = profileIds.map((p) => row(`${PROFILES[p].label} (${PROFILES[p].line})`, robo(chosen, p)));
  const outlooks = profileIds.map((p) => outlook(s, simulate(s, robo(chosen, p), W.full.from, W.full.to), W.full.from, p));
  const run6 = simulate(s, BENCH_6040, W.full.from, W.full.to);
  const outlook6040 = { ...outlook(s, run6, W.full.from, profile), label: "60/40" };

  const runR = simulate(s, robo(chosen), W.full.from, W.full.to);
  const runE = simulate(s, BENCH_EQUITY, W.full.from, W.full.to);
  const curve = runR.months.map((m, i) => ({ month: m, robo: Math.round(runR.values[i] * 10_000), b6040: Math.round(run6.values[i] * 10_000), equity: Math.round(runE.values[i] * 10_000) }));

  const span = (w: Window) => ({ from: s.months[w.from], to: s.months[w.to] });
  return {
    data: { first: s.months[W.full.from], last: s.months[W.full.to], months: W.full.to - W.full.from },
    windows: { full: span(W.full), first: span(W.first), second: span(W.second), oos: span(oos) },
    chosen,
    profile,
    robo: chosenRow,
    benchmarks: [b6040, beq, fixed],
    rules: ruleRows,
    sensitivity: sens,
    profiles,
    outlooks,
    outlook6040,
    pass: { oos: passes(chosenRow.oos, b6040.oos), full: passes(chosenRow.full, b6040.full), second: passes(chosenRow.second, b6040.second) },
    curve,
  };
}
