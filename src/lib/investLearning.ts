// Beleggingsradar (crypto, Jarne's own analysis) on the shared learning loop (Every agent learns, Jarne 15 Dec;
// docs/learning-agents/ROLLOUT.md step 4). Pure parts: the crypto score split into its seven parts and recomputed with other
// weights ("paper weights"); its daily top 5 against bitcoin 7 and 30 days later (the existing signalCheck) as KPIs; which
// signals predicted a coin beating bitcoin (paper study on our own daily reports); weight variants tested on the price
// history in two halves (first half to choose, second half to check); the hard rules. Everything here is on paper: it
// never buys or sells, never changes the live score or the report, and never presents a result as certain.
import { BTC, type Series, buildPanel, closesUpTo } from "./cryptoBacktest.js";
import { type Snapshot, signalCheck } from "./cryptoReport.js";
import { computeSignals } from "./cryptoSignals.js";
import type { KpiDef, SeedLesson } from "./learningLoop.js";
import { type GroupTable, type PaperStudy, type SplitDef, runSplits } from "./paperStudy.js";

export const INVEST_AGENT = "invest";

export const INVEST_ABOUT =
  "Beleggingsradar, Jarne's own crypto analysis: every morning public Coinbase daily prices for the top coins by euro volume, transparent signals per " +
  "coin (trend vs 50/200-day averages, 90-day momentum, strength vs bitcoin, distance from the 1-year high, volatility) and one 0-100 score; the day's " +
  "top 5 is compared with simply holding bitcoin 7 and 30 days later. It never buys or sells and gives no advice: a high score means 'strong and steady " +
  "lately', not 'will rise'. The learning only studies which signals predicted a coin beating bitcoin and tests other score weights on paper.";

export const INVEST_KPIS: KpiDef[] = [
  { key: "checks_7d", label: "Rapporten met uitkomst na 7 dagen (30 dagen)", better: "up" },
  { key: "top5_hit_7d", label: "Top 5 beter dan BTC na 7 dagen (% van de dagen)", unit: "%", better: "up" },
  { key: "top5_edge_7d", label: "Top 5 min BTC na 7 dagen (gem. %-punt)", unit: " pp", better: "up" },
  { key: "top5_hit_30d", label: "Top 5 beter dan BTC na 30 dagen (% van de dagen)", unit: "%", better: "up" },
  { key: "top5_edge_30d", label: "Top 5 min BTC na 30 dagen (gem. %-punt)", unit: " pp", better: "up" },
  { key: "score_spread_7d", label: "Hoogste vs laagste vijfde van de score na 7 dagen (%-punt)", unit: " pp", better: "up" },
  { key: "paper_vs_live_7d", label: "Papiergewichten min live score: top 5 na 7 dagen (%-punt)", unit: " pp", better: "up" },
];

export const INVEST_LENSES = [
  "Time-series momentum and trend following in cryptocurrencies: academic studies 2019-2026 (e.g. Liu and Tsyvinski, 'Risks and Returns of Cryptocurrency'), lookback windows and effect sizes with sources",
  "Cross-sectional momentum in crypto: do past 1-12 week winners keep beating bitcoin? Studies with numbers, how long the effect lasts, reversal at short horizons",
  "Moving average rules (50/200-day, golden cross) on bitcoin and altcoins: out-of-sample studies with costs, with sources",
  "Low volatility anomaly in crypto: do calmer coins have better risk-adjusted returns? Studies 2020-2026 with numbers",
  "Distance from the 52-week high as a predictor (George and Hwang) applied to crypto: evidence with numbers",
  "Overfitting in backtests: how to test trading rules out of sample, walk-forward testing, deflated Sharpe ratio, minimum sample sizes, with sources",
  "Relative strength against bitcoin (altcoin vs BTC ratio trends): does it predict altcoin returns? Studies or data with numbers",
  "Crypto market regimes 2022-2026: how momentum and trend signals behaved in bear, sideways and bull markets, with sources",
  "Survivorship bias in crypto backtests (delisted coins, top-by-volume universes): size of the bias, with sources",
  "Factor models for cryptocurrencies 2024-2026 (market, size, momentum): which factors hold up, with sources",
];

/** On top of the loop's own (no spending, no posting, sources). Hard rules come from code; the retro can never loosen one. */
export const INVEST_HARD_LESSONS: SeedLesson[] = [
  { key: "hard-invest-no-trade", kind: "hard", polarity: "avoid", why: "CLAUDE.md: trading/kopen nooit door Claude; geen geld beweegt.",
    pattern: "\\b(buy\\w*|sell\\w*|orders?|trade with|trading bot|leverage\\w*|margin|futures|shorting|koop\\w*|verkoop\\w*|instappen|uitstappen|hefboom\\w*)\\b",
    rule: "Leren koopt en verkoopt nooit, plaatst geen orders en raadt dat ook niet aan: het verandert alleen de score-gewichten op papier." },
  { key: "hard-invest-honest", kind: "hard", polarity: "avoid", why: "Geen advies en geen zekerheid (Jarne, 9 dec: cijfers, geen hype).",
    pattern: "\\b(guarantee\\w*|garantie|gegarandeerd|risk-?free|risicoloos|sure (profit|win)|zeker winst|will (rise|go up|moon)|gaat stijgen|can'?t lose)\\b",
    rule: "Nooit doen alsof iets zeker is: een uitkomst op papier is geen voorspelling en geen advies." },
  { key: "hard-invest-live-score", kind: "hard", polarity: "prefer", pattern: null, why: "De live score, het dagrapport en de backtest blijven zoals Jarne ze kent.",
    rule: "Een goedgekeurde test verandert alleen de papierscore op het dashboard; de live score en het rapport veranderen alleen als Jarne dat zelf beslist." },
  { key: "hard-invest-out-of-sample", kind: "hard", polarity: "prefer", pattern: null, why: "Tegen overfitting: kiezen op de ene helft, controleren op de andere.",
    rule: "Gewichten alleen voorstellen als ze in beide helften van de koersgeschiedenis winnen, en daarna live op papier meten." },
];

// ---------- the score in parts ----------

export const PARTS = [
  { key: "trend200", label: "Boven 200-daags gemiddelde" },
  { key: "golden", label: "50-daags boven 200-daags" },
  { key: "trend50", label: "Boven 50-daags gemiddelde" },
  { key: "mom90", label: "Momentum 90 dagen" },
  { key: "rsBtc", label: "Sterker dan BTC (30 d)" },
  { key: "nearHigh", label: "Dicht bij de jaartop" },
  { key: "calm", label: "Rustig (lage volatiliteit)" },
] as const;
export type Part = (typeof PARTS)[number]["key"];
export type Weights = Record<Part, number>;

/** The weights of the live score (lib/cryptoSignals.ts scoreOf). */
export const LIVE_WEIGHTS: Weights = { trend200: 20, golden: 10, trend50: 10, mom90: 15, rsBtc: 15, nearHigh: 15, calm: 15 };

export interface SignalLike {
  aboveMa200: boolean | null; ma50AboveMa200: boolean | null; vsMa50: number | null; r90: number | null; rsBtc30: number | null; fromHigh1y: number | null; vol30: number | null;
}
const lin = (x: number, lo: number, hi: number) => Math.max(0, Math.min(1, (x - lo) / (hi - lo)));

/** Each part between 0 and 1, exactly as scoreOf uses it; null where the live score is null. */
export function partsOf(s: SignalLike): Weights | null {
  if (s.aboveMa200 == null || s.ma50AboveMa200 == null || s.vsMa50 == null || s.r90 == null || s.fromHigh1y == null || s.vol30 == null) return null;
  return {
    trend200: s.aboveMa200 ? 1 : 0, golden: s.ma50AboveMa200 ? 1 : 0, trend50: s.vsMa50 > 0 ? 1 : 0,
    mom90: lin(s.r90, -0.5, 1), rsBtc: lin(s.rsBtc30 ?? 0, -0.3, 0.3), nearHigh: lin(s.fromHigh1y, -0.8, 0), calm: 1 - lin(s.vol30, 0.4, 1.5),
  };
}

const total = (w: Weights) => PARTS.reduce((a, p) => a + w[p.key], 0);

/** The score (0-100) with other weights; with LIVE_WEIGHTS it equals the live score. */
export function scoreWith(s: SignalLike, w: Weights): number | null {
  const parts = partsOf(s);
  const t = total(w);
  if (!parts || t <= 0) return null;
  const raw = PARTS.reduce((a, p) => a + w[p.key] * parts[p.key], 0);
  return Math.round(t === 100 ? raw : (raw * 100) / t);
}

/** Whole numbers that add up to 100 (largest remainder). */
export function normalize(w: Weights): Weights {
  const t = total(w);
  if (t <= 0) return { ...LIVE_WEIGHTS };
  const exact = PARTS.map((p) => ({ key: p.key, x: (Math.max(0, w[p.key]) * 100) / t }));
  const out = Object.fromEntries(exact.map((e) => [e.key, Math.floor(e.x)])) as Weights;
  let left = 100 - total(out);
  for (const e of [...exact].sort((a, b) => (b.x % 1) - (a.x % 1))) { if (left <= 0) break; out[e.key as Part]++; left--; }
  return out;
}

export const sameWeights = (a: Weights, b: Weights) => PARTS.every((p) => a[p.key] === b[p.key]);
export const weightsText = (w: Weights) => PARTS.map((p) => `${p.label.toLowerCase()} ${w[p.key]}`).join(", ");

// ---------- outcomes of the daily reports ----------

type CoinLike = SignalLike & { product: string; close: number; score: number | null; r30: number | null };
type SnapLike = Pick<Snapshot, "day" | "top5"> & { coins: CoinLike[] };

const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
/** The first report at least h days later (as signalCheck). */
const laterOf = (history: SnapLike[], day: string, h: number) => history.find((x) => x.day >= addDays(day, h)) ?? null;

export interface OutcomeRow { day: string; product: string; coin: CoinLike; excess: number; beat: 0 | 1 }

/** Every coin of every report (bitcoin itself left out) with its move against bitcoin h days later. history oldest first. */
export function outcomeRows(history: SnapLike[], h = 7): OutcomeRow[] {
  const out: OutcomeRow[] = [];
  for (const s of history) {
    const later = laterOf(history, s.day, h);
    if (!later) continue;
    const move = (p: string) => {
      const a = s.coins.find((c) => c.product === p)?.close, b = later.coins.find((c) => c.product === p)?.close;
      return a && b ? b / a - 1 : null;
    };
    const btc = move(BTC);
    if (btc == null) continue;
    for (const c of s.coins) {
      if (c.product === BTC) continue;
      const r = move(c.product);
      if (r == null) continue;
      out.push({ day: s.day, product: c.product, coin: c, excess: r - btc, beat: r > btc ? 1 : 0 });
    }
  }
  return out;
}

/** The top 5 by these weights (ties as the live ranking: 30-day return). */
export function topWith(coins: CoinLike[], w: Weights, n = 5): string[] {
  return coins.map((c) => ({ c, s: scoreWith(c, w) })).filter((x) => x.s != null)
    .sort((a, b) => b.s! - a.s! || (b.c.r30 ?? -9) - (a.c.r30 ?? -9)).slice(0, n).map((x) => x.c.product);
}

/** The top 5 by these weights against bitcoin h days later, over reports from sinceDay on: checks, hits, average edge in %-points. */
export function edgeWith(history: SnapLike[], w: Weights, h = 7, sinceDay = "0000-00-00") {
  let checks = 0, hits = 0, sum = 0;
  for (const s of history) {
    if (s.day < sinceDay) continue;
    const later = laterOf(history, s.day, h);
    if (!later) continue;
    const move = (p: string) => {
      const a = s.coins.find((c) => c.product === p)?.close, b = later.coins.find((c) => c.product === p)?.close;
      return a && b ? b / a - 1 : null;
    };
    const btc = move(BTC);
    const rets = topWith(s.coins, w).map(move).filter((r): r is number => r != null);
    if (btc == null || !rets.length) continue;
    const top = rets.reduce((a, b) => a + b, 0) / rets.length;
    checks++; if (top > btc) hits++; sum += top - btc;
  }
  return { checks, hits, edge: checks ? (sum / checks) * 100 : null };
}

const r2 = (x: number | null) => (x == null ? null : Math.round(x * 100) / 100);
const pct = (n: number, d: number) => (d ? Math.round((n / d) * 1000) / 10 : null);

export interface PaperWeights { weights: Weights; since: string | null; label?: string; fromExperiment?: string }

/** Today's KPI values (Prague day `today`); null where there is nothing to measure yet. */
export function investMetrics(history: SnapLike[], paper: PaperWeights, today: string): Record<string, number | null> {
  const c7 = signalCheck(history as Snapshot[], 7).checks.filter((c) => c.day >= addDays(today, -30));
  const c30 = signalCheck(history as Snapshot[], 30).checks.filter((c) => c.day >= addDays(today, -60));
  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  // Score spread: per report, the top fifth of the scored coins against the bottom fifth, 7 days later.
  const rows = outcomeRows(history, 7).filter((r) => r.day >= addDays(today, -30) && r.coin.score != null);
  const spreads: number[] = [];
  for (const d of new Set(rows.map((r) => r.day))) {
    const xs = rows.filter((r) => r.day === d).sort((a, b) => b.coin.score! - a.coin.score!);
    const k = Math.floor(xs.length / 5);
    if (k < 1) continue;
    spreads.push((mean(xs.slice(0, k).map((x) => x.excess))! - mean(xs.slice(-k).map((x) => x.excess))!) * 100);
  }
  const since = paper.since && paper.since > addDays(today, -28) ? paper.since : addDays(today, -28);
  const p = edgeWith(history, paper.weights, 7, since), l = edgeWith(history, LIVE_WEIGHTS, 7, since);
  return {
    checks_7d: c7.length,
    top5_hit_7d: pct(c7.filter((c) => c.beat).length, c7.length),
    top5_edge_7d: r2(mean(c7.map((c) => (c.top5Ret - c.btcRet) * 100))),
    top5_hit_30d: pct(c30.filter((c) => c.beat).length, c30.length),
    top5_edge_30d: r2(mean(c30.map((c) => (c.top5Ret - c.btcRet) * 100))),
    score_spread_7d: r2(mean(spreads)),
    paper_vs_live_7d: p.edge != null && l.edge != null ? r2(p.edge - l.edge) : null,
  };
}

/** Report days whose 7-day outcome came in during the last 7 days: new data for the Sunday retro. */
export function freshOutcomes(history: SnapLike[], today: string): number {
  return history.filter((s) => { const l = laterOf(history, s.day, 7); return l != null && l.day > addDays(today, -7); }).length;
}

// ---------- the paper study ----------

/** At least 30 coin-days per side, 20% more often beating bitcoin, and 5 wins on the winning side. */
export const INVEST_STUDY = { agg: "mean" as const, minN: 30, minLiftPct: 20, minEvents: 5 };
const NB = " (7 dagen later, op papier; geen zekerheid, geen advies).";

export const INVEST_SPLITS: SplitDef<OutcomeRow>[] = [
  { key: "ma200", question: "Boven het 200-daags gemiddelde?", a: "boven", b: "onder", side: (r) => (r.coin.aboveMa200 == null ? null : r.coin.aboveMa200 ? "a" : "b"),
    ruleA: `Munten boven hun 200-daags gemiddelde versloegen BTC vaker${NB}`, ruleB: `Munten onder hun 200-daags gemiddelde versloegen BTC vaker${NB}` },
  { key: "golden", question: "50-daags boven 200-daags gemiddelde?", a: "ja", b: "nee", side: (r) => (r.coin.ma50AboveMa200 == null ? null : r.coin.ma50AboveMa200 ? "a" : "b"),
    ruleA: `Munten met het 50-daags boven het 200-daags gemiddelde versloegen BTC vaker${NB}`, ruleB: `Munten met het 50-daags onder het 200-daags gemiddelde versloegen BTC vaker${NB}` },
  { key: "ma50", question: "Boven het 50-daags gemiddelde?", a: "boven", b: "onder", side: (r) => (r.coin.vsMa50 == null ? null : r.coin.vsMa50 > 0 ? "a" : "b"),
    ruleA: `Munten boven hun 50-daags gemiddelde versloegen BTC vaker${NB}`, ruleB: `Munten onder hun 50-daags gemiddelde versloegen BTC vaker${NB}` },
  { key: "mom90", question: "Gestegen over 90 dagen?", a: "gestegen", b: "gedaald", side: (r) => (r.coin.r90 == null ? null : r.coin.r90 > 0 ? "a" : "b"),
    ruleA: `Munten die over 90 dagen stegen versloegen BTC vaker${NB}`, ruleB: `Munten die over 90 dagen daalden versloegen BTC vaker (omkeer)${NB}` },
  { key: "rsbtc", question: "Sterker dan BTC over 30 dagen?", a: "sterker", b: "zwakker", side: (r) => (r.coin.rsBtc30 == null ? null : r.coin.rsBtc30 > 0 ? "a" : "b"),
    ruleA: `Munten die de laatste 30 dagen sterker waren dan BTC bleven dat vaker${NB}`, ruleB: `Munten die de laatste 30 dagen zwakker waren dan BTC haalden vaker in${NB}` },
  { key: "nearhigh", question: "Minder dan 30% onder de jaartop?", a: "dichtbij", b: "ver eronder", side: (r) => (r.coin.fromHigh1y == null ? null : r.coin.fromHigh1y > -0.3 ? "a" : "b"),
    ruleA: `Munten dicht bij hun jaartop versloegen BTC vaker${NB}`, ruleB: `Munten ver onder hun jaartop versloegen BTC vaker${NB}` },
  { key: "calm", question: "Rustig (volatiliteit onder 60%/jaar)?", a: "rustig", b: "wild", side: (r) => (r.coin.vol30 == null ? null : r.coin.vol30 < 0.6 ? "a" : "b"),
    ruleA: `Rustige munten versloegen BTC vaker${NB}`, ruleB: `Wilde munten versloegen BTC vaker${NB}` },
  { key: "score60", question: "Score 60 of hoger?", a: "≥60", b: "<60", side: (r) => (r.coin.score == null ? null : r.coin.score >= 60 ? "a" : "b"),
    ruleA: `Munten met een score van 60 of meer versloegen BTC vaker${NB}`, ruleB: `Munten met een score onder 60 versloegen BTC vaker: de score wees de verkeerde kant op${NB}` },
];

// ---------- weights on the price history ----------

export interface Candidate { key: string; label: string; weights: Weights }
export interface WeightRow extends Candidate { is7: number | null; oos7: number | null; oosHit: number | null; oos30: number | null }
export interface WeightTest { steps: number; half: number; from: string; to: string; rows: WeightRow[] }

/** The paper weights now, and each part left out or counted twice (normalised to 100). */
export function weightCandidates(paper: Weights): Candidate[] {
  const out: Candidate[] = [{ key: "paper", label: "Papier nu", weights: paper }];
  const seen = [paper];
  const add = (key: string, label: string, w: Weights) => {
    if (total(w) <= 0) return;
    const n = normalize(w);
    if (seen.some((s) => sameWeights(s, n))) return;
    seen.push(n); out.push({ key, label, weights: n });
  };
  for (const p of PARTS) add(`zonder-${p.key}`, `zonder ${p.label.toLowerCase()}`, { ...paper, [p.key]: 0 });
  for (const p of PARTS) add(`${p.key}-dubbel`, `${p.label.toLowerCase()} dubbel zo zwaar`, { ...paper, [p.key]: paper[p.key] > 0 ? paper[p.key] * 2 : 10 });
  if (!seen.some((s) => sameWeights(s, LIVE_WEIGHTS))) out.push({ key: "live", label: "Live score", weights: LIVE_WEIGHTS });
  return out;
}

/**
 * Every `step` days over the last `days` days of the history: each coin's signals from its closes up to that day only (no
 * look-ahead), the top 5 per candidate against bitcoin 7 and 30 days later. The first half of the steps is where a
 * variant is chosen, the second half where it must hold up. Null with fewer than 8 steps.
 */
export function weightTest(series: Series, cands: Candidate[], o: { days?: number; step?: number } = {}): WeightTest | null {
  const panel = buildPanel(series);
  const btc = panel.px.get(BTC);
  if (!btc) return null;
  const last = panel.days.length - 1;
  const step = o.step ?? 7;
  const start = Math.max(200, last - (o.days ?? 730));
  const idx: number[] = [];
  for (let i = start; i + 7 <= last; i += step) idx.push(i);
  if (idx.length < 8) return null;
  const at = (a: (number | null)[], i: number) => a[i] ?? null;
  const data = idx.map((i) => {
    const btcCloses = closesUpTo(panel, BTC, i);
    const b7 = at(btc, i + 7)! / at(btc, i)! - 1;
    const b30 = i + 30 <= last ? at(btc, i + 30)! / at(btc, i)! - 1 : null;
    const coins = [];
    for (const p of panel.products) {
      if (p === BTC) continue;
      const a = panel.px.get(p)!;
      const now = at(a, i), in7 = at(a, i + 7);
      if (now == null || in7 == null) continue;
      const closes = closesUpTo(panel, p, i);
      if (closes.length < 200) continue;
      const s = computeSignals(p, closes, btcCloses);
      const in30 = i + 30 <= last ? at(a, i + 30) : null;
      coins.push({ s, x7: in7 / now - 1 - b7, x30: in30 != null && b30 != null ? in30 / now - 1 - b30 : null });
    }
    return coins;
  });
  const half = Math.floor(idx.length / 2);
  const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
  const rows = cands.map((c) => {
    const perStep = data.map((coins) => {
      const top = coins.map((x) => ({ x, sc: scoreWith(x.s, c.weights) })).filter((y) => y.sc != null)
        .sort((a, b) => b.sc! - a.sc! || (b.x.s.r30 ?? -9) - (a.x.s.r30 ?? -9)).slice(0, 5).map((y) => y.x);
      return top.length ? { e7: mean(top.map((t) => t.x7))!, e30: mean(top.filter((t) => t.x30 != null).map((t) => t.x30!)) } : null;
    });
    const first = perStep.slice(0, half).filter((x): x is NonNullable<typeof x> => !!x), second = perStep.slice(half).filter((x): x is NonNullable<typeof x> => !!x);
    return { ...c, is7: r2(mean(first.map((x) => x.e7 * 100))), oos7: r2(mean(second.map((x) => x.e7 * 100))),
      oosHit: pct(second.filter((x) => x.e7 > 0).length, second.length), oos30: r2(mean(second.filter((x) => x.e30 != null).map((x) => x.e30! * 100))) };
  });
  return { steps: idx.length, half, from: panel.days[idx[0]], to: panel.days[idx.at(-1)!], rows };
}

/**
 * A variant worth proposing: better than the paper weights in the first half, at least `minGainPp` %-points a week better in
 * the second half and not less often ahead of bitcoin there, with 20+ weeks per half; never weights tried before.
 */
export function pickCandidate(t: WeightTest | null, tried: string[] = [], minGainPp = 0.5): WeightRow | null {
  if (!t || t.half < 20) return null;
  const paper = t.rows.find((r) => r.key === "paper");
  if (!paper || paper.is7 == null || paper.oos7 == null) return null;
  const ok = t.rows.filter((r) => r.key !== "paper" && !tried.includes(JSON.stringify(r.weights)) && r.is7 != null && r.oos7 != null &&
    r.is7 > paper.is7! && r.oos7 >= paper.oos7! + minGainPp && (r.oosHit ?? 0) >= (paper.oosHit ?? 0));
  return ok.sort((a, b) => b.oos7! - a.oos7!)[0] ?? null;
}

// ---------- the study document ----------

const fmt = (x: number | null, unit = "") => (x == null ? "–" : `${x > 0 ? "+" : ""}${x}${unit}`);

export function investStudy(history: SnapLike[], today: string, test: WeightTest | null, paper: Weights): PaperStudy {
  const rows = outcomeRows(history, 7).filter((r) => r.day >= addDays(today, -120));
  const days = new Set(rows.map((r) => r.day)).size;
  const bucket = (s: number) => (s >= 80 ? "80-100" : s >= 60 ? "60-79" : s >= 40 ? "40-59" : "0-39");
  const groups: GroupTable[] = [
    { title: "Per score-groep (7 dagen later)", columns: ["Score", "Munt-dagen", "Versloeg BTC", "Gem. verschil met BTC"],
      rows: ["80-100", "60-79", "40-59", "0-39"].map((b) => {
        const xs = rows.filter((r) => r.coin.score != null && bucket(r.coin.score) === b);
        return [b, String(xs.length), `${pct(xs.filter((x) => x.beat).length, xs.length) ?? 0}%`, xs.length ? `${fmt(r2((xs.reduce((a, x) => a + x.excess, 0) / xs.length) * 100))} pp` : "–"];
      }) },
    { title: "Score-gewichten: live en op papier", columns: ["Onderdeel", "Live", "Papier"], rows: PARTS.map((p) => [p.label, String(LIVE_WEIGHTS[p.key]), String(paper[p.key])]) },
  ];
  if (test) groups.push({
    title: `Gewichten getest op de koersgeschiedenis (${test.steps} weken, ${test.from} tot ${test.to}; top 5 min BTC per week)`,
    columns: ["Variant", "Eerste helft", "Tweede helft", "Tweede helft beter dan BTC", "Tweede helft, 30 dagen"],
    rows: test.rows.map((r) => [r.label, `${fmt(r.is7)} pp`, `${fmt(r.oos7)} pp`, `${r.oosHit ?? "–"}%`, `${fmt(r.oos30)} pp`]),
  });
  return {
    at: `${today}T00:00:00.000Z`, sample: `${rows.length} munt-dagen uit ${days} dagrapporten met een uitkomst na 7 dagen`, metric: "versloeg BTC over 7 dagen (aandeel)",
    findings: runSplits(rows, INVEST_SPLITS, (r) => r.beat, INVEST_STUDY), groups,
  };
}
