// The market around a copy trade (Jarne, 1 Dec), from free public data: Hyperliquid's hourly candles and funding
// history, and alternative.me's Fear & Greed index. No account, no key, no money. Only data from before the
// moment of the trade is used, so the backtest never peeks ahead.

export interface Candle { t: number; o: number; h: number; l: number; c: number }
export interface Point { t: number; v: number }
export interface FundingPoint { t: number; r: number }
export interface MarketContext { btc: Candle[]; fng?: Point[]; funding?: Record<string, FundingPoint[]> }

const num = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : NaN);
const H = 3600_000;

/** Hyperliquid candleSnapshot: [{ t, T, o, h, l, c, v }] with prices as strings. */
export function parseCandles(raw: unknown): Candle[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((x) => {
    const o = x as Record<string, unknown>;
    const c = { t: num(o.t), o: num(o.o), h: num(o.h), l: num(o.l), c: num(o.c) };
    return Object.values(c).every(Number.isFinite) && c.c > 0 ? [c] : [];
  }).sort((a, b) => a.t - b.t);
}

/** Hyperliquid fundingHistory: [{ coin, fundingRate, premium, time }]. */
export function parseFunding(raw: unknown): FundingPoint[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((x) => {
    const o = x as Record<string, unknown>;
    const p = { t: num(o.time), r: num(o.fundingRate) };
    return Number.isFinite(p.t) && Number.isFinite(p.r) ? [p] : [];
  }).sort((a, b) => a.t - b.t);
}

/** alternative.me/fng: { data: [{ value, timestamp (seconds) }] }, newest first. */
export function parseFng(raw: unknown): Point[] {
  const data = (raw as { data?: unknown })?.data;
  if (!Array.isArray(data)) return [];
  return data.flatMap((x) => {
    const o = x as Record<string, unknown>;
    const p = { t: num(o.timestamp) * 1000, v: num(o.value) };
    return Number.isFinite(p.t) && Number.isFinite(p.v) ? [p] : [];
  }).sort((a, b) => a.t - b.t);
}

/** The last item at or before t (lists sorted by t). */
function lastBefore<T extends { t: number }>(xs: T[], t: number): T | undefined {
  let lo = 0, hi = xs.length - 1, found: T | undefined;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (xs[mid].t <= t) { found = xs[mid]; lo = mid + 1; } else hi = mid - 1;
  }
  return found;
}

export const fngBucket = (v: number) => (v < 35 ? "angst" : v > 65 ? "hebzucht" : "neutraal");

/** Who pays funding: a long pays when the rate is positive, a short when it is negative. Tiny rates count as none. */
export function fundingSide(side: string, rate: number): "betaalt" | "ontvangt" | "nul" {
  if (Math.abs(rate) < 0.00001) return "nul";
  return (side === "short") === rate < 0 ? "betaalt" : "ontvangt";
}

export const TREND = 0.02;
export const VOL = { calm: 0.004, wild: 0.01 };

/** The market features of a trade opened at `at`: BTC's last 24 hours, the mood of the day, and funding for its coin. */
export function contextFeatures(ctx: MarketContext, at: Date, trade?: { coin?: string; side?: string }): Record<string, string> {
  const t = at.getTime();
  const out: Record<string, string> = {};
  // Only candles that had closed before the trade.
  const closed = ctx.btc.filter((c) => c.t + H <= t);
  if (closed.length >= 25) {
    const last = closed.slice(-25);
    const move = last[24].c / last[0].c - 1;
    out.btc = move > TREND ? "op" : move < -TREND ? "af" : "vlak";
    const rets = last.slice(1).map((c, i) => Math.log(c.c / last[i].c));
    const m = rets.reduce((a, b) => a + b, 0) / rets.length;
    const sd = Math.sqrt(rets.reduce((a, b) => a + (b - m) ** 2, 0) / rets.length);
    out.vol = sd < VOL.calm ? "rustig" : sd < VOL.wild ? "normaal" : "wild";
  }
  const fng = ctx.fng ? lastBefore(ctx.fng, t) : undefined;
  if (fng && t - fng.t < 3 * 86_400_000) out.stemming = fngBucket(fng.v);
  const fund = trade?.coin && trade.side ? ctx.funding?.[trade.coin] : undefined;
  const f = fund ? lastBefore(fund, t) : undefined;
  if (f && trade?.side && t - f.t < 3 * H) out.funding = fundingSide(trade.side, f.r);
  return out;
}
