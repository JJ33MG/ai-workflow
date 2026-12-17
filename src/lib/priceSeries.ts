// Hourly candles per coin with the time range they cover (17 Dec). Until then the exit study kept a price path per
// trade, only the newest 400, while ~4,300 closed paper trades were in its 45-day window: every morning it asked the
// same 60 coins again and studied a small, newest-only sample. Now a coin's candles are kept once, only the missing
// start or end is asked, and every trade's path is cut from them (the same path the old cache stored). Pure; the
// database side is src/agents/priceStore.ts. Paper only.
import type { TradePath } from "./leverReplay.js";
import type { Candle } from "./marketContext.js";

const H = 3600_000;
const DAY = 86_400_000;
/** The longest a paper position is held (the study's and the levers' MAX_HOLD_H): a path ends 7 days after the entry. */
export const HOLD_MS = 7 * DAY;
/** The most candles one call answers: GeckoTerminal's `limit=1000`, Hyperliquid's 5000. A full answer may be cut off at its start. */
export const FETCH_LIMIT = { geckoterminal: 1000, hyperliquid: 5000 } as const;
export type PriceSource = keyof typeof FETCH_LIMIT;
export const sourceOf = (chain: string): PriceSource => (chain === "hyperliquid" ? "hyperliquid" : "geckoterminal");

/** Candles of one coin, oldest first, and the range [from, to] (ms) that was asked and answered (no candle = no trading). */
export interface Series { from: number; to: number; candles: Candle[] }
export interface CoinTrade { at: number; traderAt: number }
export interface Range { start: number; end: number }

const r6 = (x: number) => Number(x.toPrecision(6));
const round = (c: Candle): Candle => ({ t: c.t, o: r6(c.o), h: r6(c.h), l: r6(c.l), c: r6(c.c) });

/** Until when a trade's path is needed: the trader's sale or 7 days after the entry (as the old cache's pathComplete). */
const until = (t: CoinTrade, now: number) => Math.min(t.traderAt, t.at + HOLD_MS, now);

/** The coin's candles cover this trade: from its entry up to its sale (the last two hours may be missing). */
export function covers(s: Series | null | undefined, t: CoinTrade, now: number): boolean {
  return !!s && s.from <= t.at && s.to >= until(t, now) - 2 * H;
}

/**
 * What to ask for a coin: nothing when every trade is covered; else its whole range for a new coin (first entry - 1 h
 * to 7 days after the last entry or now), the missing start, and/or the missing end from two hours before what is
 * covered (the last hour may have been unfinished).
 */
export function planFetch(s: Series | null | undefined, trades: CoinTrade[], now: number): Range[] {
  const open = trades.filter((t) => !covers(s, t, now));
  if (!open.length) return [];
  const start = Math.min(...open.map((t) => t.at)) - H;
  const end = Math.min(now, Math.max(...trades.map((t) => t.at)) + HOLD_MS);
  if (!s) return [{ start, end }];
  const out: Range[] = [];
  if (open.some((t) => t.at < s.from)) out.push({ start, end: s.from });
  if (open.some((t) => until(t, now) - 2 * H > s.to)) out.push({ start: s.to - 2 * H, end: Math.max(end, s.to) });
  return out;
}

/**
 * What came back for `req`, added to what the coin had (a new candle replaces one of the same hour). A full answer
 * (`limit` candles) may be cut off at its start, so it covers only from its first candle; otherwise the whole request
 * is covered. A full answer that leaves a hole after the old end starts over. Null for a new coin without candles.
 */
export function mergeFetch(prev: Series | null | undefined, req: Range, got: Candle[], limit: number): Series | null {
  if (!prev && !got.length) return null;
  const fresh = [...got].sort((a, b) => a.t - b.t);
  const cut = fresh.length >= limit;
  const byT = new Map<number, Candle>();
  let from: number;
  let to: number;
  if (prev && cut && fresh[0].t > prev.to) {
    from = fresh[0].t;
    to = req.end;
  } else {
    for (const c of prev?.candles ?? []) byT.set(c.t, c);
    const pFrom = prev?.from ?? Infinity;
    from = req.start < pFrom ? (cut ? Math.min(pFrom, fresh[0].t) : req.start) : pFrom;
    to = Math.max(prev?.to ?? -Infinity, req.end);
  }
  for (const c of fresh) byT.set(c.t, round(c));
  return { from, to, candles: [...byT.values()].sort((a, b) => a.t - b.t) };
}

/** Without the candles before `cutoff`; null when nothing of the coin's range is left. */
export function pruneSeries(s: Series, cutoff: number): Series | null {
  if (s.to < cutoff) return null;
  if (s.from >= cutoff) return s;
  return { from: cutoff, to: s.to, candles: s.candles.filter((c) => c.t >= cutoff) };
}

export interface JournalTrade extends CoinTrade { side: string; ret: number; entryPrice: number | null; exitPrice: number | null; cost: number }
export type StoredPath = TradePath & { at: number };

/**
 * A journal trade's price path from its coin's candles, or null when they do not cover it. Entry: the journal's price
 * before costs, else the first candle's open after the entry; the trader's exit: the journal's, else the price that
 * gives the journal's return after costs. Candles from an hour before the entry up to 7 days after.
 */
export function tradePath(s: Series | null | undefined, j: JournalTrade, now: number): StoredPath | null {
  if (!covers(s, j, now)) return null;
  const candles = s!.candles.filter((c) => c.t >= j.at - H && c.t < j.at + HOLD_MS);
  if (!candles.length) return null;
  const short = j.side === "short";
  const cost = j.cost;
  const entry = j.entryPrice != null ? (short ? j.entryPrice / (1 - cost) : j.entryPrice / (1 + cost)) : candles.find((c) => c.t >= j.at)?.o;
  if (!entry) return null;
  const traderPx = j.exitPrice ?? (short ? ((1 - j.ret) * entry * (1 - cost)) / (1 + cost) : ((1 + j.ret) * entry * (1 + cost)) / (1 - cost));
  return { at: j.at, side: j.side, entry: r6(entry), traderAt: j.traderAt, traderPx: r6(traderPx), cost, candles };
}
