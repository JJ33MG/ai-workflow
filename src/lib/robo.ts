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
  /** A second listing for the price check (another exchange, also in euro). */
  checkSymbol: string;
  isin: string;
  name: string;
  /** Yearly running cost in percent (TER), as assumed in the backtest. */
  terPct: number;
  /** Assumed cost per trade (half spread + slippage), percent of the amount. */
  tradeCostPct: number;
}

export const UNIVERSE: Record<Exclude<Asset, "crypto">, Instrument> = {
  equity: { asset: "equity", symbol: "VWCE.DE", checkSymbol: "VWCE.MI", isin: "IE00BK5BQT80", name: "Vanguard FTSE All-World UCITS ETF (USD) Accumulating", terPct: 0.22, tradeCostPct: 0.1 },
  bonds: { asset: "bonds", symbol: "X03G.DE", checkSymbol: "XGLE.MI", isin: "LU0290355717", name: "Xtrackers II Eurozone Government Bond UCITS ETF 1C", terPct: 0.15, tradeCostPct: 0.1 },
  gold: { asset: "gold", symbol: "4GLD.DE", checkSymbol: "4GLD.F", isin: "DE000A0S9GB0", name: "Xetra-Gold (fysiek goud, euro)", terPct: 0.25, tradeCostPct: 0.15 },
  cash: { asset: "cash", symbol: "XEON.DE", checkSymbol: "XEON.MI", isin: "LU0290358497", name: "Xtrackers II EUR Overnight Rate Swap UCITS ETF 1C", terPct: 0.1, tradeCostPct: 0.03 },
};
/** Optional, apart, at most 5%: only bitcoin and ether, never anything else. Off by default (no long history to test). */
export const CRYPTO_ALLOWED = ["BTC", "ETH"] as const;
export const CRYPTO_MAX = 0.05;

export type ProfileId = "rustig" | "gebalanceerd" | "groei";
export interface Profile { id: ProfileId; label: string; mix: Weights; line: string }
export const PROFILES: Record<ProfileId, Profile> = {
  rustig: { id: "rustig", label: "Rustig", mix: { equity: 0.4, bonds: 0.5, gold: 0.05, cash: 0.05, crypto: 0 }, line: "40% aandelen, 50% obligaties, 5% goud, 5% geldmarkt" },
  gebalanceerd: { id: "gebalanceerd", label: "Gebalanceerd", mix: { equity: 0.6, bonds: 0.3, gold: 0.05, cash: 0.05, crypto: 0 }, line: "60% aandelen, 30% obligaties, 5% goud, 5% geldmarkt" },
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
  if (gap * 100 > rules.maxGapPct) return { ok: false, why: `${symbol}: ${a.source} ${a.price.toFixed(2)} en ${b.source} ${b.price.toFixed(2)} verschillen ${pct(gap)} (grens ${rules.maxGapPct}%)` };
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

const THREE_YEARS_MS = 3 * 365.25 * 86_400_000;

/**
 * Which lots to sell for `qty` units: first lots older than 3 years (oldest first: past the Czech time test), then the
 * younger lots with the highest purchase price first (smallest gain). Returns [lot id, qty] pairs.
 */
export function pickLots(lots: Lot[], qty: number, now: Date): { id: string; qty: number; exempt: boolean }[] {
  const old = lots.filter((l) => now.getTime() - new Date(l.boughtAt).getTime() >= THREE_YEARS_MS).sort((a, b) => a.boughtAt.localeCompare(b.boughtAt));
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
