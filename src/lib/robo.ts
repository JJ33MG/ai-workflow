// The calm robo-investor (Jarne, 22 Dec: "dat ik met de copytrader een bepaald bedrag kan geven en hij belegt in ETF's,
// alles voor mij doet, zo steady mogelijk, en alles zelf berekent, zelf bepaalt waarom hij koopt, waarom hij verkoopt";
// approved the same day: "Ja, bouw deze belegger, maar zorg wel dat hij echt wel geoptimaliseerd wordt").
// Design: docs/robo-belegger-ontwerp-dec-2026.md; which rules survived the test and why:
// docs/robo-belegger-backtest-dec-2026.md.
//
// Pure: no database, no network. The backtest (roboBacktest.ts) and the daily agent (agents/robo.ts) use the same
// functions, so what was tested is what runs. Every decision, including "do nothing", comes with a plain Dutch reason.
// Not investment or tax advice. Real money stays Jarne's decision (CLAUDE.md "Autonomy widened").
import { createHash } from "node:crypto";

export type Asset = "equity" | "bonds" | "gold" | "cash" | "crypto";
export const ASSETS: Asset[] = ["equity", "bonds", "gold", "cash", "crypto"];
export const ASSET_LABEL: Record<Asset, string> = { equity: "aandelen", bonds: "obligaties", gold: "goud", cash: "geldmarkt", crypto: "crypto" };

export type Weights = Record<Asset, number>;
export const zero = (): Weights => ({ equity: 0, bonds: 0, gold: 0, cash: 0, crypto: 0 });

/** One ETF (or ETC) per block: euro UCITS lines on Xetra, accumulating where possible. Check at the broker first. */
export interface Instrument {
  asset: Asset;
  /** Our own id and the Yahoo symbol of the Xetra line. */
  symbol: string;
  /** Other Yahoo spellings of the same Xetra line, tried in order when `symbol` gives no quote. */
  aliases: string[];
  /** Other listings of the SAME ISIN for the price check (other exchanges, also in euro), tried in order after Stooq.
   * Every symbol here must be in LISTINGS under this ISIN (test/robo-listings.test.ts): on 23 Dec the check compared
   * X03G.DE (a different fund) with XGLE.MI and the Basis stayed in cash. */
  checkSymbols: string[];
  /** Only for a gold claim (Xetra-Gold): grams of gold per unit, so the gram price of gold is an independent check
   * source when no other listing answers (`checkGoldPrice`). */
  gramsPerUnit?: number;
  isin: string;
  name: string;
  /** Yearly running cost in percent (TER), as assumed in the backtest. */
  terPct: number;
  /** Assumed cost per trade (half spread + slippage), percent of the amount. */
  tradeCostPct: number;
}

export const UNIVERSE: Record<Exclude<Asset, "crypto">, Instrument> = {
  equity: { asset: "equity", symbol: "VWCE.DE", aliases: [], checkSymbols: ["VWCE.MI"], isin: "IE00BK5BQT80", name: "Vanguard FTSE All-World UCITS ETF (USD) Accumulating", terPct: 0.22, tradeCostPct: 0.1 },
  bonds: { asset: "bonds", symbol: "XGLE.DE", aliases: ["DBXN.DE"], checkSymbols: ["XGLE.MI", "DBXN.SG"], isin: "LU0290355717", name: "Xtrackers II Eurozone Government Bond UCITS ETF 1C", terPct: 0.15, tradeCostPct: 0.1 },
  gold: { asset: "gold", symbol: "4GLD.DE", aliases: [], checkSymbols: ["4GLD.SG", "4GLD.F", "4GLD.BE"], gramsPerUnit: 1, isin: "DE000A0S9GB0", name: "Xetra-Gold (fysiek goud, euro)", terPct: 0.25, tradeCostPct: 0.15 },
  cash: { asset: "cash", symbol: "XEON.DE", aliases: [], checkSymbols: ["XEON.MI"], isin: "LU0290358497", name: "Xtrackers II EUR Overnight Rate Swap UCITS ETF 1C", terPct: 0.1, tradeCostPct: 0.03 },
};

/**
 * Known euro listings per ISIN as Yahoo symbols (suffix .DE Xetra, .MI Borsa Italiana, .SG Stuttgart, .F Frankfurt,
 * .BE Berlin), each with where it was checked. The price check may only compare listings of the same ISIN.
 * 23 Dec: X03G.DE is NOT our bond fund but Xtrackers II Germany Government Bond 1C (LU0643975161; justETF, stockanalysis
 * ETR:X03G, Borsa Italiana LU0643975161), which is why it was 25,6% away from XGLE.MI.
 */
export const LISTINGS: Record<string, { symbol: string; venue: string; source: string }[]> = {
  IE00BK5BQT80: [
    { symbol: "VWCE.DE", venue: "Xetra", source: "Vanguard ticker VWCE; live run 23 Dec: within 1% of VWCE.MI" },
    { symbol: "VWCE.MI", venue: "Borsa Italiana", source: "live run 23 Dec: within 1% of VWCE.DE" },
  ],
  LU0290355717: [
    { symbol: "XGLE.DE", venue: "Xetra", source: "justETF LU0290355717 (XETRA: XGLE); Deutsche Börse live page (XGLE); etfatlas" },
    { symbol: "DBXN.DE", venue: "Xetra (older mnemonic)", source: "Lightyear DBXN:XETRA; MarketScreener Xetra DBXN; cbonds DBXN" },
    { symbol: "XGLE.MI", venue: "Borsa Italiana", source: "justETF LU0290355717; Investing.com XGLE; TradingView MIL-XGLE" },
    { symbol: "DBXN.SG", venue: "Stuttgart", source: "justETF LU0290355717 (Stuttgart: DBXN); Börse Stuttgart" },
  ],
  DE000A0S9GB0: [
    { symbol: "4GLD.DE", venue: "Xetra", source: "xetra-gold.com master data (symbol 4GLD, Bloomberg 4GLD GR)" },
    { symbol: "4GLD.SG", venue: "Stuttgart", source: "justETF DE000A0S9GB0 (Stuttgart: 4GLD); TradingView SWB-4GLD" },
    { symbol: "4GLD.F", venue: "Frankfurt", source: "boerse-frankfurt.de/etf/xetra-gold" },
    { symbol: "4GLD.BE", venue: "Berlin", source: "TradingView BER-4GLD" },
    // Not a listing: the gram price of gold (metalQuotes: Yahoo GC=F + EURUSD=X, Stooq XAUUSD + EURUSD) × 1, used when
    // no other listing answers (23 Dec, Railway: Stooq and 4GLD.SG/.F/.BE all empty). See GOLD_GRAM_GAP_PCT.
    { symbol: "gram", venue: "goudprijs per gram (spot)", source: "Xetra-Gold: each bond entitles to delivery of 1 gram of gold (Deutsche Börse/boerse-frankfurt Xetra-Gold dossier; xetra-gold.com FAQ); custody fee 0.025%/month billed by the depot bank, not taken from the claim (xetra-gold.com costs; test.de/broker pages), checked 23 Dec 2026" },
  ],
  LU0290358497: [
    { symbol: "XEON.DE", venue: "Xetra", source: "Xtrackers ticker XEON; live run 23 Dec: within 1% of XEON.MI" },
    { symbol: "XEON.MI", venue: "Borsa Italiana", source: "live run 23 Dec: within 1% of XEON.DE" },
  ],
};
/** Symbols that look close but are other funds: never a price source for the universe. */
export const NOT_OUR_FUNDS: Record<string, string> = {
  "X03G.DE": "LU0643975161 Xtrackers II Germany Government Bond UCITS ETF 1C (not the eurozone fund)",
};

/** Optional, apart, at most 5%: only bitcoin and ether, never anything else. Off by default (no long history to test). */
export const CRYPTO_ALLOWED = ["BTC", "ETH"] as const;
export const CRYPTO_MAX = 0.05;

export type ProfileId = "rustig" | "gebalanceerd" | "groei";
export interface Profile { id: ProfileId; label: string; mix: Weights; line: string }
/**
 * The CORE (Basis, 85%) per profile (Jarne, 22 Dec: "een optimaal portfolio waar 85% van mijn geld zo goed als vast
 * staat, dingen op lange termijn"): world equity + euro government bonds + a little gold, bought and held. No money
 * market in the core: the Speelpot (satellite) holds cash when it has nothing better.
 */
export const PROFILES: Record<ProfileId, Profile> = {
  rustig: { id: "rustig", label: "Rustig", mix: { equity: 0.4, bonds: 0.55, gold: 0.05, cash: 0, crypto: 0 }, line: "40% aandelen, 55% obligaties, 5% goud" },
  gebalanceerd: { id: "gebalanceerd", label: "Gebalanceerd", mix: { equity: 0.6, bonds: 0.35, gold: 0.05, cash: 0, crypto: 0 }, line: "60% aandelen, 35% obligaties, 5% goud" },
  groei: { id: "groei", label: "Groei", mix: { equity: 0.8, bonds: 0.15, gold: 0.05, cash: 0, crypto: 0 }, line: "80% aandelen, 15% obligaties, 5% goud" },
};
export const DEFAULT_PROFILE: ProfileId = "gebalanceerd";

/** Adds an optional crypto share (BTC/ETH, at most 5%) taken pro rata from the other blocks. */
export function withCrypto(mix: Weights, share: number): Weights {
  const c = Math.max(0, Math.min(CRYPTO_MAX, share));
  const rest = 1 - mix.crypto;
  const out = zero();
  for (const a of ASSETS) out[a] = a === "crypto" ? c : (mix[a] / rest) * (1 - c);
  return out;
}

export interface Rules {
  /** Rebalance when a block is more than this many percentage points off its target … */
  bandPp: number;
  /** … or more than this share of its own target (5/25 rule). */
  bandRel: number;
  trend: { on: boolean; months: number; marginPct: number; cut: number };
  vol: { on: boolean; target: number };
  drawdown: { warn: number; stopEquityBuys: number; on: boolean };
  caps: { maxOrdersMonth: number; minOrderEur: number; minDaysBetweenRebalances: number; maxOrderShare: number };
  price: { maxGapPct: number; maxAgeDays: number };
}

/** The rules exactly as the design wrote them before any test (docs/robo-belegger-ontwerp-dec-2026.md): every rule on. */
export const DESIGN_RULES: Rules = {
  bandPp: 5,
  bandRel: 0.25,
  trend: { on: true, months: 10, marginPct: 2, cut: 0.5 },
  vol: { on: true, target: 0.1 },
  drawdown: { warn: -0.1, stopEquityBuys: -0.15, on: true },
  caps: { maxOrdersMonth: 10, minOrderEur: 25, minDaysBetweenRebalances: 7, maxOrderShare: 0.5 },
  price: { maxGapPct: 1, maxAgeDays: 4 },
};

/**
 * The settings that run. Chosen by docs/robo-belegger-backtest-dec-2026.md (1999-2026, both halves): every rule here
 * improved risk-adjusted results out of sample (since 2007) and over the whole test, or it is off:
 * - trend filter ON: since 2007 Sharpe 1.05 vs 0.96, Calmar 0.71 vs 0.38; costs ~0.5 pp a year in 2013-2026 (no deep fall then).
 * - volatility target OFF: lowered Sharpe and Calmar since 2007 (1.05/0.71 with, 1.07/0.75 without).
 * - drawdown stop OFF: never made a difference in 1999-2026 (the trend filter acts first). The -10% message stays.
 * A test (test/robo-backtest.test.ts) re-runs the backtest and fails if it would choose differently.
 */
export const DEFAULT_RULES: Rules = {
  bandPp: 5,
  bandRel: 0.25,
  trend: { on: true, months: 10, marginPct: 2, cut: 0.5 },
  vol: { on: false, target: 0.1 },
  drawdown: { warn: -0.1, stopEquityBuys: -0.15, on: false },
  caps: { maxOrdersMonth: 10, minOrderEur: 25, minDaysBetweenRebalances: 7, maxOrderShare: 0.5 },
  price: { maxGapPct: 1, maxAgeDays: 4 },
};

export const pct = (x: number, d = 1) => `${(x * 100).toFixed(d).replace(".", ",")}%`;
export const pp = (x: number, d = 1) => `${x >= 0 ? "+" : ""}${(x * 100).toFixed(d).replace(".", ",")} pp`;
export const eur = (x: number) => `€${x.toLocaleString("nl-NL", { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;

// ---------- signals ----------

export interface TrendState { on: boolean; price: number; sma: number; line: string }

/**
 * Faber's 10-month rule on month-end closes (oldest first, at least `months` of them): equities are "in trend" above
 * their 10-month average. Switching off needs the price `marginPct` below the average (no flip-flopping on a hair);
 * back on as soon as it closes above the average. `prevOn` null = no earlier state (then plain above/below).
 */
export function trendState(closes: number[], prevOn: boolean | null, rules: Rules["trend"]): TrendState | null {
  if (closes.length < rules.months) return null;
  const last = closes.slice(-rules.months);
  const sma = last.reduce((s, x) => s + x, 0) / last.length;
  const price = closes[closes.length - 1];
  const floor = sma * (1 - rules.marginPct / 100);
  const on = prevOn === false ? price > sma : price >= floor;
  const where = price >= sma ? "boven" : "onder";
  return { on, price, sma, line: `wereldaandelen ${price.toFixed(2)} ${where} hun ${rules.months}-maandsgemiddelde ${sma.toFixed(2)} (${price >= sma ? "+" : ""}${pct(price / sma - 1)})` };
}

/** Sample covariance matrix of per-period returns (rows = periods, columns = assets), annualised. */
export function covariance(returns: number[][], periodsPerYear: number): number[][] {
  const n = returns.length;
  const k = returns[0]?.length ?? 0;
  const mean = Array.from({ length: k }, (_, j) => returns.reduce((s, r) => s + r[j], 0) / n);
  return Array.from({ length: k }, (_, i) =>
    Array.from({ length: k }, (_, j) => (returns.reduce((s, r) => s + (r[i] - mean[i]) * (r[j] - mean[j]), 0) / Math.max(1, n - 1)) * periodsPerYear),
  );
}

export function portfolioVol(w: number[], cov: number[][]): number {
  let v = 0;
  for (let i = 0; i < w.length; i++) for (let j = 0; j < w.length; j++) v += w[i] * w[j] * cov[i][j];
  return Math.sqrt(Math.max(0, v));
}

/**
 * Volatility targeting without leverage: the largest equity weight (never above `w.equity`) for which the expected
 * portfolio volatility stays at or under `target`; what equity gives up goes to the money market. `cov` is over
 * ASSETS order. Returns the new equity weight and the volatility before and after.
 */
export function volCappedEquity(w: Weights, cov: number[][], target: number): { equity: number; before: number; after: number } {
  const vec = (e: number) => ASSETS.map((a) => (a === "equity" ? e : a === "cash" ? w.cash + (w.equity - e) : w[a]));
  const before = portfolioVol(vec(w.equity), cov);
  if (before <= target) return { equity: w.equity, before, after: before };
  let lo = 0, hi = w.equity;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    if (portfolioVol(vec(mid), cov) <= target) lo = mid;
    else hi = mid;
  }
  return { equity: lo, before, after: portfolioVol(vec(lo), cov) };
}

// ---------- targets ----------

export interface Signals {
  trend: TrendState | null;
  /** Annualised covariance over ASSETS order (null = not enough data: no vol rule). */
  cov: number[][] | null;
  /** Portfolio drawdown from its peak (≤ 0). */
  drawdown: number;
  /** Current equity weight, for the drawdown rule (no new equity buys). */
  currentEquity: number;
}

export interface Targets { weights: Weights; reasons: string[]; rulesHit: string[] }

/** The target mix for today: the profile's mix, then the trend filter, volatility cap and drawdown rule. */
export function targetWeights(mix: Weights, s: Signals, rules: Rules): Targets {
  const w = { ...mix };
  const reasons: string[] = [];
  const rulesHit: string[] = [];
  if (rules.trend.on && s.trend && !s.trend.on && w.equity > 0) {
    const moved = w.equity * rules.trend.cut;
    w.equity -= moved;
    w.cash += moved;
    reasons.push(`Trendfilter uit: ${s.trend.line}; ${pct(moved, 0)} van aandelen naar de geldmarkt tot de trend terug is.`);
    rulesHit.push("trend");
  } else if (rules.trend.on && s.trend) {
    reasons.push(`Trend positief: ${s.trend.line}.`);
  }
  if (rules.vol.on && s.cov && w.equity > 0) {
    const v = volCappedEquity(w, s.cov, rules.vol.target);
    if (v.equity < w.equity - 1e-9) {
      reasons.push(`Schommeling te hoog: verwacht ${pct(v.before)} per jaar (doel ${pct(rules.vol.target, 0)}); aandelen ${pct(w.equity, 0)} → ${pct(v.equity, 0)}, het verschil naar de geldmarkt.`);
      w.cash += w.equity - v.equity;
      w.equity = v.equity;
      rulesHit.push("vol");
    }
  }
  if (rules.drawdown.on && s.drawdown <= rules.drawdown.stopEquityBuys && !(s.trend?.on ?? true) && w.equity > s.currentEquity) {
    reasons.push(`Portefeuille ${pct(s.drawdown)} onder de top (grens ${pct(rules.drawdown.stopEquityBuys, 0)}) en trend negatief: geen nieuwe aandelen tot de trend terug is.`);
    w.cash += w.equity - s.currentEquity;
    w.equity = s.currentEquity;
    rulesHit.push("drawdown");
  }
  return { weights: w, reasons, rulesHit };
}

// ---------- rebalancing ----------

export interface Breach { asset: Asset; current: number; target: number; diff: number }

/** Blocks outside their band (5 pp or 25% of their own target, whichever trips first). */
export function bandBreaches(current: Weights, target: Weights, rules: Pick<Rules, "bandPp" | "bandRel">): Breach[] {
  const out: Breach[] = [];
  for (const a of ASSETS) {
    const diff = current[a] - target[a];
    const abs = Math.abs(diff);
    const relTrip = target[a] > 0 ? abs > target[a] * rules.bandRel : abs > rules.bandPp / 100;
    if (abs > rules.bandPp / 100 + 1e-12 || (relTrip && abs > 0.005)) out.push({ asset: a, current: current[a], target: target[a], diff });
  }
  return out.sort((x, y) => Math.abs(y.diff) - Math.abs(x.diff));
}

export function weightsOf(values: Partial<Record<Asset, number>>): { weights: Weights; total: number } {
  const total = ASSETS.reduce((s, a) => s + (values[a] ?? 0), 0);
  const weights = zero();
  if (total > 0) for (const a of ASSETS) weights[a] = (values[a] ?? 0) / total;
  return { weights, total };
}

export function largestGap(current: Weights, target: Weights): Breach {
  return ASSETS.map((a) => ({ asset: a, current: current[a], target: target[a], diff: current[a] - target[a] })).sort((x, y) => Math.abs(y.diff) - Math.abs(x.diff))[0];
}

/** Euro amounts per block to reach `target` from `values` (positive = buy), with `cashIn` new money (negative = withdrawal). */
export function tradesToTarget(values: Record<Asset, number>, target: Weights, cashIn = 0): Record<Asset, number> {
  const total = ASSETS.reduce((s, a) => s + values[a], 0) + cashIn;
  const out = zero();
  for (const a of ASSETS) out[a] = target[a] * total - values[a];
  return out;
}

/**
 * New money buys what is under its target first (so selling is rarely needed: cheaper, and better for tax): it fills
 * the gaps in proportion to their size; whatever is left is spread by the target. A withdrawal sells what is over its
 * target first. Returns euro amounts per block (positive = buy).
 */
export function cashFlowTrades(values: Record<Asset, number>, target: Weights, cashIn: number): Record<Asset, number> {
  const out = zero();
  if (cashIn === 0) return out;
  const total = ASSETS.reduce((s, a) => s + values[a], 0) + cashIn;
  const gap = (a: Asset) => target[a] * total - values[a]; // > 0 under target after the flow
  const sign = cashIn > 0 ? 1 : -1;
  const gaps = ASSETS.map((a) => ({ a, g: Math.max(0, sign * gap(a)) }));
  const sum = gaps.reduce((s, x) => s + x.g, 0);
  const amount = Math.abs(cashIn);
  if (sum >= amount) {
    for (const { a, g } of gaps) out[a] = sign * amount * (g / sum);
  } else {
    for (const { a, g } of gaps) out[a] = sign * g;
    const rest = amount - sum;
    for (const a of ASSETS) out[a] += sign * rest * target[a];
  }
  if (sign < 0) for (const a of ASSETS) out[a] = Math.max(out[a], -values[a]); // never sell more than we hold
  return out;
}

// ---------- orders ----------

export interface Order { asset: Asset; symbol: string; side: "buy" | "sell"; eur: number; qty: number; price: number; key: string }

/** Deterministic idempotency key: the same decision on the same day for the same ETF and side is the same order. */
export function orderKey(day: string, decisionKey: string, symbol: string, side: "buy" | "sell"): string {
  const h = createHash("sha1").update(`${day}|${decisionKey}|${symbol}|${side}`).digest("hex").slice(0, 10);
  return `robo-${day}-${symbol.replace(/[^A-Za-z0-9]/g, "")}-${side}-${h}`;
}

/** Fractional shares, rounded down to 4 decimals so we never buy more than the money or sell more than we hold. */
export const floorQty = (q: number) => Math.floor(q * 1e4 + 1e-9) / 1e4;

export interface CapState { ordersThisMonth: number; lastRebalanceDay: string | null }

/**
 * Turns euro amounts into orders: sells before buys (the buys are paid from them), nothing under the minimum order,
 * at most the monthly order cap (largest first), no single order above `maxOrderShare` of the portfolio unless it is a
 * deliberate rule (a trend switch). Returns the orders and why any were left out.
 */
export function buildOrders(
  amounts: Record<Asset, number>,
  prices: Partial<Record<Asset, number>>,
  o: { day: string; decisionKey: string; rules: Rules; state: CapState; portfolioEur: number; symbols?: Partial<Record<Asset, string>>; holdingsQty?: Partial<Record<Asset, number>> },
): { orders: Order[]; dropped: string[] } {
  const dropped: string[] = [];
  const candidates: Order[] = [];
  for (const a of ASSETS) {
    const amt = amounts[a];
    if (Math.abs(amt) < 1e-9) continue;
    const label = ASSET_LABEL[a];
    if (Math.abs(amt) < o.rules.caps.minOrderEur) {
      dropped.push(`${label} ${eur(Math.abs(amt))} (onder het minimum van ${eur(o.rules.caps.minOrderEur)})`);
      continue;
    }
    const price = prices[a];
    const symbol = o.symbols?.[a] ?? (a === "crypto" ? "BTC-EUR" : UNIVERSE[a as Exclude<Asset, "crypto">].symbol);
    if (!price || !(price > 0)) {
      dropped.push(`${label}: geen betrouwbare koers`);
      continue;
    }
    const side = amt > 0 ? "buy" : "sell";
    let qty = floorQty(Math.abs(amt) / price);
    const held = o.holdingsQty?.[a];
    if (side === "sell" && held != null) qty = Math.min(qty, floorQty(held));
    if (qty <= 0) continue;
    candidates.push({ asset: a, symbol, side, eur: qty * price, qty, price, key: orderKey(o.day, o.decisionKey, symbol, side) });
  }
  const room = Math.max(0, o.rules.caps.maxOrdersMonth - o.state.ordersThisMonth);
  candidates.sort((x, y) => y.eur - x.eur);
  const kept = candidates.slice(0, room);
  for (const c of candidates.slice(room)) dropped.push(`${ASSET_LABEL[c.asset]} ${eur(c.eur)} (maximum ${o.rules.caps.maxOrdersMonth} orders per maand bereikt)`);
  kept.sort((x, y) => (x.side === y.side ? y.eur - x.eur : x.side === "sell" ? -1 : 1));
  return { orders: kept, dropped };
}

// ---------- safety ----------

export interface Quote { price: number; at: string; source: string }

/** Two sources must agree within maxGapPct and be fresh; otherwise no order today (Jarne: "alles dubbel checken"). */
export function checkPrice(symbol: string, a: Quote | null, b: Quote | null, now: Date, rules: Rules["price"]): { ok: true; price: number } | { ok: false; why: string } {
  if (!a || !b) return { ok: false, why: `${symbol}: maar ${a || b ? "één" : "geen"} koersbron bereikbaar (twee nodig)` };
  const age = (q: Quote) => (now.getTime() - new Date(q.at).getTime()) / 86_400_000;
  const stale = [a, b].find((q) => age(q) > rules.maxAgeDays);
  if (stale) return { ok: false, why: `${symbol}: koers van ${stale.source} is ${age(stale).toFixed(1)} dagen oud` };
  const gap = Math.abs(a.price - b.price) / Math.min(a.price, b.price);
  if (gap * 100 > rules.maxGapPct) return { ok: false, why: `${symbol}: ${a.source} ${a.price.toFixed(2)} en ${b.source} ${b.price.toFixed(2)} verschillen ${pct(gap)} (grens ${String(rules.maxGapPct).replace(".", ",")}%)` };
  return { ok: true, price: a.price };
}

/** What we think we hold vs what the broker says. Any difference above `tol` units halts all trading. */
export function reconcile(ours: Record<string, number>, broker: Record<string, number>, tol = 1e-4): { ok: boolean; diffs: string[] } {
  const diffs: string[] = [];
  for (const k of new Set([...Object.keys(ours), ...Object.keys(broker)])) {
    const a = ours[k] ?? 0, b = broker[k] ?? 0;
    if (Math.abs(a - b) > tol) diffs.push(`${k}: wij ${a.toFixed(4)}, broker ${b.toFixed(4)}`);
  }
  return { ok: diffs.length === 0, diffs };
}

// ---------- lots and tax ----------

export interface Lot { id: string; symbol: string; qty: number; priceEur: number; boughtAt: string }

export const TAX_NOTE =
  "Geen belastingadvies. Als Tsjechisch fiscaal inwoner is winst op effecten vrijgesteld na 3 jaar bezit per aankoop (time test) of onder CZK 100.000 bruto verkoopopbrengst per jaar; als Belgisch inwoner gelden de meerwaardebelasting sinds 2026 en de beurstaks. Laat je fiscale woonplaats en aangifte nakijken door een belastingadviseur. Daarom bewaart de robo per aankoop de datum, verkoopt hij zo weinig mogelijk en eerst wat ouder is dan 3 jaar.";

/**
 * The first day a lot passes the Czech time test: the holding must EXCEED 3 years, so the calendar date 3 years after the
 * purchase plus one day (Prague date). Calendar-based on purpose: 3 × 365.25 days could call a lot exempt a day early.
 */
export function exemptFrom(boughtAt: Date | string): Date {
  const d = new Date(boughtAt);
  const [y, m, day] = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Prague", year: "numeric", month: "2-digit", day: "2-digit" }).format(d).split("-").map(Number);
  // midnight Prague of (purchase date + 3 years + 1 day), as UTC (Prague is UTC+1/+2: 22:00 or 23:00 the day before)
  const t = new Date(Date.UTC(y + 3, m - 1, day + 1));
  const offsetH = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Prague", hour: "2-digit", hourCycle: "h23" }).format(t));
  return new Date(t.getTime() - offsetH * 3_600_000);
}

/**
 * Which lots to sell for `qty` units: first lots older than 3 years (oldest first: past the Czech time test), then the
 * younger lots with the highest purchase price first (smallest gain). Returns [lot id, qty] pairs.
 */
export function pickLots(lots: Lot[], qty: number, now: Date): { id: string; qty: number; exempt: boolean }[] {
  const old = lots.filter((l) => now.getTime() >= exemptFrom(l.boughtAt).getTime()).sort((a, b) => a.boughtAt.localeCompare(b.boughtAt));
  const young = lots.filter((l) => !old.includes(l)).sort((a, b) => b.priceEur - a.priceEur || a.boughtAt.localeCompare(b.boughtAt));
  const out: { id: string; qty: number; exempt: boolean }[] = [];
  let left = qty;
  for (const l of [...old, ...young]) {
    if (left <= 1e-9) break;
    const take = Math.min(l.qty, left);
    if (take > 0) out.push({ id: l.id, qty: take, exempt: old.includes(l) });
    left -= take;
  }
  return out;
}

// ---------- drawdown ----------

export function drawdown(value: number, peak: number): number {
  return peak > 0 ? Math.min(0, value / peak - 1) : 0;
}

/** Monthly first business day (Mon-Fri) check: is `day` (YYYY-MM-DD) in a later month than `lastMonthly` (YYYY-MM-DD)? */
export function isNewMonth(day: string, lastMonthly: string | null): boolean {
  return !lastMonthly || day.slice(0, 7) > lastMonthly.slice(0, 7);
}

// ---------- core + satellite (Jarne, 22 Dec) ----------
//
// Jarne (22 Dec): "dat hij voor mij een optimaal portfolio creëert, waar 85% van mijn geld zo goed als vast staat,
// dingen op lange termijn; en zo'n 15% zou ik echt aan de belegger laten om mee te spelen: korte termijn beleggingen,
// obligaties, whatever; een basis met die 85% en met die 15% eens uitschieten; we hebben het langs beide kanten;
// hopelijk de minkant zo veel mogelijk minimaliseren."
//
// Basis (core, 85%): the profile's mix, bought and held, looked at once a year (first run in January), rebalanced only
// when a block is outside a WIDE band. Speelpot (satellite, 15%): one explainable momentum/trend rule over the same four
// ETFs, checked monthly, with a hard stop on its own peak. Money only flows from a winning Speelpot to the Basis, never
// from the Basis into the Speelpot ("de basis jaagt de speelpot nooit na"); new deposits refill a shrunken Speelpot.
// Which rules were kept and why: docs/robo-belegger-backtest-dec-2026.md (part 2).

export type SatAsset = "equity" | "bonds" | "gold" | "cash";
export const SAT_ASSETS: SatAsset[] = ["equity", "bonds", "gold", "cash"];
export type SatStrategyId = "aandelen" | "geldmarkt" | "aandelen-trend" | "trend-per-blok" | "dubbel-momentum" | "rotatie-top1" | "rotatie-top2";

export interface SatStrategy { id: SatStrategyId; label: string; line: string; source: string; benchmark: boolean }
/** The candidates, all published rules with their standard numbers (12-month momentum, 10-month average); none tuned here. */
export const SAT_STRATEGIES: Record<SatStrategyId, SatStrategy> = {
  aandelen: { id: "aandelen", label: "15% extra aandelen", line: "altijd 100% wereldaandelen (maatstaf)", source: "maatstaf", benchmark: true },
  geldmarkt: { id: "geldmarkt", label: "15% geldmarkt", line: "altijd 100% geldmarkt (maatstaf)", source: "maatstaf", benchmark: true },
  "aandelen-trend": { id: "aandelen-trend", label: "Aandelen met trendfilter", line: "wereldaandelen boven hun 10-maandsgemiddelde, anders geldmarkt", source: "Faber (2007)", benchmark: false },
  "trend-per-blok": { id: "trend-per-blok", label: "Trend per blok", line: "⅓ aandelen, ⅓ obligaties, ⅓ goud; elk blok alleen boven zijn 10-maandsgemiddelde, anders dat deel naar de geldmarkt", source: "Faber (2007), tactische spreiding", benchmark: false },
  "dubbel-momentum": { id: "dubbel-momentum", label: "Dubbel momentum (aandelen/obligaties)", line: "aandelen als die over 12 maanden meer opbrachten dan de geldmarkt, anders obligaties", source: "Antonacci (2014), Global Equity Momentum", benchmark: false },
  "rotatie-top1": { id: "rotatie-top1", label: "Rotatie: de sterkste van drie", line: "het blok (aandelen, obligaties of goud) met het beste 12-maandsrendement, als dat beter is dan de geldmarkt; anders geldmarkt", source: "relatief + absoluut momentum (Antonacci 2014; Faber 2010)", benchmark: false },
  "rotatie-top2": { id: "rotatie-top2", label: "Rotatie: de sterkste twee van drie", line: "de twee blokken met het beste 12-maandsrendement, elk de helft, elk alleen als het beter is dan de geldmarkt; anders dat deel geldmarkt", source: "relatief + absoluut momentum (Faber 2010, top-N)", benchmark: false },
};

export interface CoreSatRules {
  /** Share of the Basis (core); the rest is the Speelpot (satellite). */
  coreShare: number;
  /** Basis: checked once a year; rebalanced only outside the wide band. `trend` = Faber filter in the Basis (monthly). */
  core: { trend: boolean; bandPp: number; bandRel: number };
  /** Speelpot: the rule, its own stop (fall from its own peak, null = none), and the band between monthly signals. */
  satellite: { strategy: SatStrategyId; stopPct: number | null; momMonths: number; smaMonths: number; bandPp: number; bandRel: number };
  /** Between Basis and Speelpot: yearly back to the split, one-way = only profit from the Speelpot to the Basis. */
  split: { mode: "one-way" | "two-way" | "never"; high: number; low: number };
}

/** As designed before the test (written 22 Dec, before any number was computed). */
export const DESIGN_CS: CoreSatRules = {
  coreShare: 0.85,
  core: { trend: false, bandPp: 10, bandRel: 0.5 },
  satellite: { strategy: "rotatie-top1", stopPct: 0.2, momMonths: 12, smaMonths: 10, bandPp: 5, bandRel: 0.25 },
  split: { mode: "one-way", high: 0.2, low: 0.1 },
};

/**
 * What runs, chosen by the test (docs/robo-belegger-backtest-dec-2026.md, part 2; test/robo-backtest.test.ts fails if
 * the test would choose differently):
 * - Basis without trend filter: the filter made it calmer but cost 0.7 pp a year since 2007 and raised the Sharpe by
 *   only 0.04 there (bar: > 0.05), and it would trade half the equities every few years ("zo goed als vast").
 * - Speelpot "rotatie-top2": the only rules beating both maatstaven (15% extra aandelen, 15% geldmarkt) on Sharpe and
 *   Calmar since 2007 and over the whole test were trend-per-blok, rotatie-top1 and rotatie-top2; top2 had the highest
 *   Sharpe since 2007 (whole portfolio 1.12 vs 1.04 for 100% Basis; deepest fall since 2007 -12.8% vs -18.9%).
 * - Stop -20% on the Speelpot's own peak: never fired in 1999-2026 (its worst fall was -10.5%), kept as insurance.
 * - One-way split: costs 0.003 Sharpe against two-way; the Basis never refills the Speelpot.
 */
export const DEFAULT_CS: CoreSatRules = {
  coreShare: 0.85,
  core: { trend: false, bandPp: 10, bandRel: 0.5 },
  satellite: { strategy: "rotatie-top2", stopPct: 0.2, momMonths: 12, smaMonths: 10, bandPp: 5, bandRel: 0.25 },
  split: { mode: "one-way", high: 0.2, low: 0.1 },
};

export interface SatSignal {
  strategy: SatStrategyId;
  /** Target inside the Speelpot (sums to 1). */
  weights: Weights;
  /** Which blocks it holds, e.g. "equity" or "bonds+gold" or "cash": a stop waits until this changes. */
  key: string;
  line: string;
  /** 12-month returns (momentum) and position vs the 10-month average, per block, for the dashboard. */
  momentum: Partial<Record<SatAsset, number>>;
  aboveSma: Partial<Record<SatAsset, boolean>>;
}

const keyOf = (w: Weights) => SAT_ASSETS.filter((a) => w[a] > 1e-9).join("+") || "cash";
const NAME: Record<SatAsset, string> = { equity: "aandelen", bonds: "obligaties", gold: "goud", cash: "geldmarkt" };
const signed = (x: number) => `${x >= 0 ? "+" : ""}${(x * 100).toFixed(1).replace(".", ",")}%`;

/**
 * The Speelpot's target from month-end closes (oldest first) of the four ETFs (cash = the money-market level). Needs
 * momMonths + 1 closes (smaMonths for the trend rules). Null = not enough history (then the Speelpot stays in cash).
 */
export function satelliteSignal(id: SatStrategyId, closes: Record<SatAsset, number[]>, o: Pick<CoreSatRules["satellite"], "momMonths" | "smaMonths"> = DEFAULT_CS.satellite): SatSignal | null {
  const need = Math.max(o.momMonths + 1, o.smaMonths);
  const w = zero();
  const momentum: Partial<Record<SatAsset, number>> = {};
  const aboveSma: Partial<Record<SatAsset, boolean>> = {};
  if (id === "aandelen") { w.equity = 1; return { strategy: id, weights: w, key: keyOf(w), line: "Maatstaf: altijd aandelen.", momentum, aboveSma }; }
  if (id === "geldmarkt") { w.cash = 1; return { strategy: id, weights: w, key: keyOf(w), line: "Maatstaf: altijd geldmarkt.", momentum, aboveSma }; }
  for (const a of SAT_ASSETS) if ((closes[a]?.length ?? 0) < need) return null;
  for (const a of SAT_ASSETS) {
    const c = closes[a];
    momentum[a] = c[c.length - 1] / c[c.length - 1 - o.momMonths] - 1;
    const last = c.slice(-o.smaMonths);
    aboveSma[a] = c[c.length - 1] > last.reduce((s, x) => s + x, 0) / last.length;
  }
  const m = (a: SatAsset) => momentum[a]!;
  const mo = (a: SatAsset) => `${NAME[a]} ${signed(m(a))}`;
  const risky: SatAsset[] = ["equity", "bonds", "gold"];
  let line = "";
  if (id === "aandelen-trend") {
    if (aboveSma.equity) w.equity = 1; else w.cash = 1;
    line = aboveSma.equity ? "Aandelen boven hun 10-maandsgemiddelde: aandelen." : "Aandelen onder hun 10-maandsgemiddelde: geldmarkt.";
  } else if (id === "trend-per-blok") {
    for (const a of risky) if (aboveSma[a]) w[a] += 1 / 3; else w.cash += 1 / 3;
    line = `Boven het 10-maandsgemiddelde: ${risky.map((a) => `${NAME[a]} ${aboveSma[a] ? "ja" : "nee"}`).join(", ")}; wat eronder zit, staat in de geldmarkt.`;
  } else if (id === "dubbel-momentum") {
    if (m("equity") > m("cash")) { w.equity = 1; line = `Aandelen deden het over 12 maanden beter dan de geldmarkt (${mo("equity")} vs ${mo("cash")}): aandelen.`; }
    else { w.bonds = 1; line = `Aandelen deden het over 12 maanden niet beter dan de geldmarkt (${mo("equity")} vs ${mo("cash")}): obligaties.`; }
  } else {
    const n = id === "rotatie-top1" ? 1 : 2;
    const ranked = [...risky].sort((a, b) => m(b) - m(a));
    const picks = ranked.slice(0, n);
    for (const a of picks) if (m(a) > m("cash")) w[a] += 1 / n; else w.cash += 1 / n;
    const held = picks.filter((a) => m(a) > m("cash"));
    line = `12-maandsrendement: ${ranked.map(mo).join(", ")} (geldmarkt ${signed(m("cash"))}). ` +
      (held.length ? `Gekozen: ${held.map((a) => NAME[a]).join(" en ")}` : "Geen blok beter dan de geldmarkt") +
      (held.length < n ? `${held.length ? "; de rest" : ":"} geldmarkt.` : ".");
  }
  return { strategy: id, weights: w, key: keyOf(w), line, momentum, aboveSma };
}

export interface SatStop { at: string; key: string; drawdown: number }

/**
 * The Speelpot's hard downside rule: once it is `stopPct` under its own peak, everything goes to the money market and
 * stays there until the rule's signal has changed from what it held at the stop (its signal turned). The caller resets
 * the peak when the stop ends, so a new stop needs a new fall.
 */
export function satelliteTarget(signal: SatSignal | null, drawdownFromPeak: number, stopped: SatStop | null, stopPct: number | null, at: string): { weights: Weights; stopped: SatStop | null; event: "stop" | "resume" | null; reason: string } {
  const cash = { ...zero(), cash: 1 };
  if (!signal) return { weights: cash, stopped, event: null, reason: "Speelpot: nog niet genoeg koershistorie voor het signaal; in de geldmarkt." };
  if (stopped) {
    if (signal.key !== stopped.key) return { weights: signal.weights, stopped: null, event: "resume", reason: `Speelpot weer aan: het signaal is gedraaid (was ${stopped.key}, nu ${signal.key}). ${signal.line}` };
    return { weights: cash, stopped, event: null, reason: `Speelpot staat in de geldmarkt sinds de stop van ${stopped.at} (${pct(stopped.drawdown)} onder zijn top); wacht tot het signaal draait (nu nog ${signal.key}).` };
  }
  if (stopPct != null && drawdownFromPeak <= -stopPct) {
    return { weights: cash, stopped: { at, key: signal.key, drawdown: drawdownFromPeak }, event: "stop", reason: `Speelpot-stop: ${pct(drawdownFromPeak)} onder zijn eigen top (grens −${Math.round(stopPct * 100)}%): alles naar de geldmarkt tot het signaal draait.` };
  }
  return { weights: signal.weights, stopped: null, event: null, reason: `Speelpot: ${signal.line}` };
}

/**
 * Money between Basis and Speelpot. Returns the euro amount to move from the Speelpot to the Basis (positive) or the
 * other way (negative; only in "two-way"). Yearly: back to the split. Any month: past `high` (or under `low` in two-way).
 * One-way never takes money from the Basis: a shrunken Speelpot is only refilled with new deposits.
 */
export function splitTransfer(coreEur: number, satEur: number, rules: CoreSatRules, yearly: boolean): { move: number; reason: string } {
  const total = coreEur + satEur;
  if (total <= 0 || rules.split.mode === "never") return { move: 0, reason: "" };
  const satTarget = 1 - rules.coreShare;
  const share = satEur / total;
  const over = share > satTarget + 1e-9 && (yearly || share > rules.split.high);
  const under = rules.split.mode === "two-way" && share < satTarget - 1e-9 && (yearly || share < rules.split.low);
  if (over) {
    const move = satEur - satTarget * total;
    return { move, reason: `Speelpot is ${pct(share)} van het geheel (doel ${pct(satTarget, 0)}${yearly ? ", jaarlijkse afroming" : `, boven ${pct(rules.split.high, 0)}`}): ${eur(move)} winst naar de Basis.` };
  }
  if (under) {
    const move = satEur - satTarget * total;
    return { move, reason: `Speelpot is ${pct(share)} van het geheel: ${eur(-move)} uit de Basis bijgevuld.` };
  }
  return { move: 0, reason: share < satTarget - 1e-9 ? `Speelpot is ${pct(share)} van het geheel (doel ${pct(satTarget, 0)}): de Basis vult hem niet bij; nieuwe stortingen wel.` : "" };
}

/** A deposit split so both pots move toward the split: the pot under its share first (nothing is ever sold for it). */
export function splitDeposit(coreEur: number, satEur: number, amount: number, coreShare: number): { core: number; sat: number } {
  const total = coreEur + satEur + amount;
  const satGap = Math.max(0, (1 - coreShare) * total - satEur);
  const coreGap = Math.max(0, coreShare * total - coreEur);
  const sum = satGap + coreGap;
  if (sum <= 0) return { core: amount * coreShare, sat: amount * (1 - coreShare) };
  const sat = Math.min(amount, (amount * satGap) / sum);
  return { core: amount - sat, sat };
}

// ---------- physical gold and silver (Jarne, 22 Dec) ----------
//
// Jarne (22 Dec): "goud en misschien ook zilver; maar dat dan wel gewoon in het echt kopen in de plaats van op stocks,
// dat zou mij een veiliger gevoel geven." He enters what he holds; the robo values it at the spot price (two sources),
// counts it in the Basis' precious-metals block, and lowers its own gold ETF so the mix stays on target. It never
// trades physical metal: when it is over or under target it only gives a plain hint.

export const GRAMS_PER_OZ = 31.1034768;
export type Metal = "gold" | "silver";
export const METAL_LABEL: Record<Metal, string> = { gold: "goud", silver: "zilver" };
/** Spot prices may differ a bit more between a futures price and a spot quote than between two ETF listings. */
export const METAL_PRICE_RULES: Rules["price"] = { maxGapPct: 2, maxAgeDays: 4 };
export const GOLD_MIN = 0, GOLD_MAX = 0.15;

/**
 * Xetra-Gold (DE000A0S9GB0) against the gram price of gold (23 Dec: from Railway no second listing of the bond answered).
 * Evidence (checked 23 Dec 2026): every unit is a bond with a claim to delivery of exactly 1 gram of gold (issuer
 * Deutsche Börse Commodities; Deutsche Börse's Xetra-Gold dossier and the issuer's FAQ); the custody fee (0.025% a month,
 * 0.3% a year plus VAT) is billed to the holder by the depot bank and is NOT deducted from the 1-gram claim, so there is
 * no fee drift to allow for: market makers keep the price at the gold price per gram (Xetra spread a few hundredths of
 * a percent). What remains is timing and the source: Yahoo GC=F is the front COMEX future (a carry premium over spot of
 * up to ~1% at today's rates), the run is at 16:47 Prague on 15-minute-delayed data, and EURUSD comes from the same
 * feed. Hence 1.5%: tight enough to catch a wrong line (another fund, a stale price, a unit error of 31x or 1000x),
 * wide enough for a future's premium on a calm day. The Stooq spot is preferred over the future when it answers.
 */
export const GOLD_GRAM_GAP_PCT = 1.5;

/**
 * The gram price of gold as a check quote per unit, from metalQuotes' [Yahoo future, Stooq spot]: if both answer they
 * must agree (METAL_PRICE_RULES), then the spot one is used; one alone is used as is (its age is checked later).
 */
export function gramCheckQuote(spot: [Quote | null, Quote | null], gramsPerUnit: number, now: Date): { quote: Quote | null; why?: string } {
  const [fut, sp] = spot;
  if (fut && sp) {
    const c = checkPrice("goud per gram", fut, sp, now, METAL_PRICE_RULES);
    if (!c.ok) return { quote: null, why: c.why };
  }
  const pick = sp ?? fut;
  if (!pick) return { quote: null };
  return { quote: { price: pick.price * gramsPerUnit, at: pick.at, source: `goud per gram (${pick.source})` } };
}

/**
 * Two-source check for a gold claim: a fresh other listing of the same bond first (1%, as every ETF); else the gram
 * price of gold (GOLD_GRAM_GAP_PCT). Fixed order by availability, never by which one agrees. Without either it is
 * still "maar één koersbron": the rule of two never drops.
 */
export function checkGoldPrice(
  symbol: string, main: Quote | null, listing: Quote | null, spot: [Quote | null, Quote | null], gramsPerUnit: number, now: Date, rules: Rules["price"],
): { ok: true; price: number; via: string } | { ok: false; why: string } {
  const age = (q: Quote) => (now.getTime() - Date.parse(q.at)) / 86_400_000;
  if (listing && age(listing) <= rules.maxAgeDays) {
    const c = checkPrice(symbol, main, listing, now, rules);
    return c.ok ? { ...c, via: listing.source } : c;
  }
  const g = gramCheckQuote(spot, gramsPerUnit, now);
  if (g.quote) {
    const c = checkPrice(symbol, main, g.quote, now, { ...rules, maxGapPct: GOLD_GRAM_GAP_PCT });
    return c.ok ? { ...c, via: g.quote.source } : c;
  }
  if (g.why && main) return { ok: false, why: `${symbol}: geen andere notering bereikbaar en de goudprijs per gram is onzeker (${g.why})` };
  const c = checkPrice(symbol, main, listing, now, rules); // only fails here: no listing, or a stale one (says how old)
  return c.ok ? { ...c, via: listing?.source ?? "" } : c;
}

/** The profile's Basis with `goldShare` gold (0-15%), taken from or given to equity and bonds pro rata. */
export function coreMixFor(profile: ProfileId, goldShare: number): Weights {
  const m = { ...PROFILES[profile].mix };
  const g = Math.max(GOLD_MIN, Math.min(GOLD_MAX, goldShare));
  const delta = g - m.gold;
  const eb = m.equity + m.bonds;
  return { ...m, equity: m.equity - (delta * m.equity) / eb, bonds: m.bonds - (delta * m.bonds) / eb, gold: g };
}

export interface CoreTarget {
  /** Target weights over what the robo can trade (the Basis minus the physical metal). */
  weights: Weights;
  /** Precious metals (gold ETF + physical gold + silver) wanted and held, as a share of the whole Basis. */
  metalsTarget: number;
  physicalShare: number;
  /** Plain hint for the physical metal: never an order. */
  hint: string;
}

/**
 * Target of the tradable Basis when Jarne holds `physicalEur` of gold/silver himself: the gold ETF fills only what the
 * physical metal does not; if the metal alone is over target, the ETF is 0 and equity and bonds share what is left.
 */
export function coreTargetWithPhysical(mix: Weights, coreTotalEur: number, physicalEur: number, goldEurPerGram: number | null): CoreTarget {
  const tradable = Math.max(0, coreTotalEur - physicalEur);
  const want = mix.gold * coreTotalEur;
  const etfGold = Math.max(0, want - physicalEur);
  const rest = tradable - etfGold;
  const eb = mix.equity + mix.bonds + mix.cash;
  const w = zero();
  if (tradable > 0) {
    w.gold = etfGold / tradable;
    w.equity = (rest * (mix.equity / eb)) / tradable;
    w.bonds = (rest * (mix.bonds / eb)) / tradable;
    w.cash = (rest * (mix.cash / eb)) / tradable;
  }
  const physicalShare = coreTotalEur > 0 ? physicalEur / coreTotalEur : 0;
  let hint = "";
  if (physicalEur > 0) {
    const gap = want - physicalEur;
    const grams = goldEurPerGram ? Math.abs(gap) / goldEurPerGram : null;
    if (gap > 0.02 * coreTotalEur && grams) {
      hint = `Fysiek edelmetaal is ${pct(physicalShare)} van de Basis (doel ${pct(mix.gold)}). Wil je het fysiek aanvullen: koop ongeveer ${Math.round(grams)} gram goud bij (≈ ${eur(gap)} tegen de spotprijs, plus de premie van de handelaar). Tot dan houdt de robo het verschil aan als goud-ETF.`;
    } else if (gap < -0.02 * coreTotalEur) {
      hint = `Fysiek edelmetaal is ${pct(physicalShare)} van de Basis, boven het doel van ${pct(mix.gold)}: niets bijkopen. De robo houdt daarom geen goud-ETF en verdeelt de rest over aandelen en obligaties. Verkopen hoeft niet: dat kost bij fysiek metaal veel (spread).`;
    } else {
      hint = `Fysiek edelmetaal is ${pct(physicalShare)} van de Basis (doel ${pct(mix.gold)}): niets doen.`;
    }
  }
  return { weights: w, metalsTarget: mix.gold, physicalShare, hint };
}
