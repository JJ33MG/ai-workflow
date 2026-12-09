// Crypto signals (Jarne, 9 Dec): plain, measurable numbers per coin from its daily closes, and one transparent score.
// Pure functions: no database, no network. Closes are oldest first; the last one is "today" (the newest closed day).
// Nothing here predicts anything: it describes where a coin stands now, so days and weeks can be compared honestly.

export interface CoinSignals {
  product: string;
  close: number;
  days: number; // days of history used
  r1: number | null;
  r7: number | null;
  r30: number | null;
  r90: number | null;
  /** close / MA - 1 */
  vsMa50: number | null;
  vsMa200: number | null;
  aboveMa200: boolean | null;
  ma50AboveMa200: boolean | null;
  /** close / highest close of the last 365 days - 1 (0 = at the top, -0.4 = 40% below it) */
  fromHigh1y: number | null;
  /** standard deviation of daily log returns over 30 days, annualised (x √365: crypto trades every day) */
  vol30: number | null;
  /** (1 + r30) / (1 + BTC r30) - 1: above 0 = did better than bitcoin over 30 days */
  rsBtc30: number | null;
  /** 0-100, null with less than 200 days of history (see scoreOf) */
  score: number | null;
}

const last = <T>(a: T[]) => a[a.length - 1];

export function ret(closes: number[], n: number): number | null {
  if (closes.length <= n) return null;
  const then = closes[closes.length - 1 - n];
  return then > 0 ? last(closes) / then - 1 : null;
}

export function sma(closes: number[], n: number): number | null {
  if (closes.length < n) return null;
  let s = 0;
  for (let i = closes.length - n; i < closes.length; i++) s += closes[i];
  return s / n;
}

export function volatility(closes: number[], n = 30): number | null {
  if (closes.length <= n) return null;
  const r: number[] = [];
  for (let i = closes.length - n; i < closes.length; i++) r.push(Math.log(closes[i] / closes[i - 1]));
  const mean = r.reduce((a, b) => a + b, 0) / r.length;
  const v = r.reduce((a, b) => a + (b - mean) ** 2, 0) / (r.length - 1);
  return Math.sqrt(v) * Math.sqrt(365);
}

export function fromHigh(closes: number[], n = 365): number | null {
  if (!closes.length) return null;
  const w = closes.slice(-n);
  return last(closes) / Math.max(...w) - 1;
}

/** Linear map of x from [lo, hi] onto [0, 1], clamped. */
const lin = (x: number, lo: number, hi: number) => Math.max(0, Math.min(1, (x - lo) / (hi - lo)));

/**
 * The score, 0-100, in three parts that anyone can recompute by hand:
 *  Trend (40):    +20 if the close is above its 200-day average, +10 if the 50-day average is above the 200-day one,
 *                 +10 if the close is above its 50-day average.
 *  Momentum (30): 90-day return mapped linearly from -50% (0) to +100% (15 points), and
 *                 strength against bitcoin over 30 days from -30% (0) to +30% (15 points). Bitcoin itself gets 7.5 here.
 *  Risk (30):     distance from the 1-year high from -80% (0) to 0% (15 points), and
 *                 30-day volatility from 150%/year (0) to 40%/year or calmer (15 points).
 * Without 200 days of history there is no score: a young coin has no trend to judge.
 * A high score means "strong and steady lately", not "will rise". Rounded to whole points.
 */
export function scoreOf(s: Omit<CoinSignals, "score" | "product" | "close" | "days">): number | null {
  if (s.aboveMa200 == null || s.ma50AboveMa200 == null || s.vsMa50 == null || s.r90 == null || s.fromHigh1y == null || s.vol30 == null) return null;
  const trend = (s.aboveMa200 ? 20 : 0) + (s.ma50AboveMa200 ? 10 : 0) + (s.vsMa50 > 0 ? 10 : 0);
  const momentum = 15 * lin(s.r90, -0.5, 1) + 15 * lin(s.rsBtc30 ?? 0, -0.3, 0.3);
  const risk = 15 * lin(s.fromHigh1y, -0.8, 0) + 15 * (1 - lin(s.vol30, 0.4, 1.5));
  return Math.round(trend + momentum + risk);
}

/** Every signal for one coin. btcCloses: bitcoin's closes ending on the same day (for the strength against BTC). */
export function computeSignals(product: string, closes: number[], btcCloses?: number[]): CoinSignals {
  const close = last(closes) ?? 0;
  const ma50 = sma(closes, 50);
  const ma200 = sma(closes, 200);
  const r30 = ret(closes, 30);
  const btc30 = btcCloses ? ret(btcCloses, 30) : null;
  const s = {
    r1: ret(closes, 1),
    r7: ret(closes, 7),
    r30,
    r90: ret(closes, 90),
    vsMa50: ma50 ? close / ma50 - 1 : null,
    vsMa200: ma200 ? close / ma200 - 1 : null,
    aboveMa200: ma200 ? close > ma200 : null,
    ma50AboveMa200: ma50 && ma200 ? ma50 > ma200 : null,
    fromHigh1y: closes.length >= 200 ? fromHigh(closes, 365) : null,
    vol30: volatility(closes, 30),
    rsBtc30: r30 != null && btc30 != null ? (1 + r30) / (1 + btc30) - 1 : null,
  };
  return { product, close, days: closes.length, ...s, score: scoreOf(s) };
}

/** Ranked: scored coins by score (high first), unscored ones after, by 30-day return. */
export function rank(list: CoinSignals[]): CoinSignals[] {
  return [...list].sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || (b.r30 ?? -9) - (a.r30 ?? -9));
}
