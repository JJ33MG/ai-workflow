// Price series per coin (17 Dec): the exit study kept only the newest 400 price paths per trade while ~4,300 closed
// paper trades were in its 45-day window, so it asked the same 60 coins every morning and studied a small, newest-only
// sample. Candles are now kept per coin with the time range they cover, only the missing part is asked, and every
// trade's path is cut from that. Pure functions; no network, no database. Paper only.
import { describe, expect, it } from "vitest";
import type { Candle } from "../src/lib/marketContext.js";
import { FETCH_LIMIT, type Series, covers, mergeFetch, planFetch, pruneSeries, tradePath } from "../src/lib/priceSeries.js";

const H = 3600_000;
const DAY = 86_400_000;
const NOW = Date.parse("2026-12-17T05:47:00Z");
const T = Date.parse("2026-12-01T10:00:00Z");

const hours = (from: number, to: number, px = (t: number) => 1 + ((t / H) % 7) / 100): Candle[] => {
  const out: Candle[] = [];
  for (let t = from; t <= to; t += H) out.push({ t, o: px(t), h: px(t) * 1.01, l: px(t) * 0.99, c: px(t) });
  return out;
};

/** The path exactly as src/agents/exitPaths.ts stored it before 17 Dec (storePaths after the study), for comparison. */
const r6 = (x: number) => Number(x.toPrecision(6));
function legacyPath(e: { at: number; closedAt: number; side: string; ret: number; entryPrice: number | null; exitPrice: number | null }, fetched: Candle[], cost: number) {
  const short = e.side === "short";
  const firstPx = fetched.find((x) => x.t >= e.at)?.o;
  const entry = e.entryPrice != null ? (short ? e.entryPrice / (1 - cost) : e.entryPrice / (1 + cost)) : firstPx!;
  const traderPx = e.exitPrice ?? (short ? ((1 - e.ret) * entry * (1 - cost)) / (1 + cost) : ((1 + e.ret) * entry * (1 + cost)) / (1 - cost));
  return { at: e.at, side: e.side, entry: r6(entry), traderAt: e.closedAt, traderPx: r6(traderPx), cost,
    candles: fetched.filter((c) => c.t >= e.at - H && c.t < e.at + 7 * DAY).map((c) => ({ t: c.t, o: r6(c.o), h: r6(c.h), l: r6(c.l), c: r6(c.c) })) };
}

describe("what to ask for a coin", () => {
  const trades = [{ at: T, traderAt: T + 5 * H }, { at: T + 2 * DAY, traderAt: T + 2 * DAY + 30 * H }];

  it("a coin without candles: its whole range, from the first entry to 7 days after the last (or now)", () => {
    expect(planFetch(null, trades, NOW)).toEqual([{ start: T - H, end: T + 9 * DAY }]);
    expect(planFetch(null, trades, T + 3 * DAY)).toEqual([{ start: T - H, end: T + 3 * DAY }]);
  });

  it("nothing when every trade is covered up to its sale", () => {
    const s: Series = { from: T - H, to: T + 4 * DAY, candles: hours(T - H, T + 4 * DAY) };
    expect(covers(s, trades[0], NOW)).toBe(true);
    expect(planFetch(s, trades, NOW)).toEqual([]);
  });

  it("only the missing end, from two hours before what is covered (the last hour may have been unfinished)", () => {
    const s: Series = { from: T - H, to: T + 2 * DAY, candles: hours(T - H, T + 2 * DAY) };
    expect(covers(s, trades[1], NOW)).toBe(false);
    expect(planFetch(s, trades, NOW)).toEqual([{ start: T + 2 * DAY - 2 * H, end: T + 9 * DAY }]);
  });

  it("only the missing start when an older trade came in", () => {
    const s: Series = { from: T + 2 * DAY - H, to: T + 4 * DAY, candles: hours(T + 2 * DAY - H, T + 4 * DAY) };
    expect(planFetch(s, trades, NOW)).toEqual([{ start: T - H, end: T + 2 * DAY - H }]);
  });
});

describe("adding what came back", () => {
  it("a new coin: covered from what was asked (no trading before the first candle is no gap)", () => {
    const got = hours(T + 3 * H, T + 2 * DAY);
    const s = mergeFetch(null, { start: T - H, end: T + 2 * DAY }, got, FETCH_LIMIT.geckoterminal)!;
    expect(s.from).toBe(T - H);
    expect(s.to).toBe(T + 2 * DAY);
    expect(s.candles).toHaveLength(got.length);
  });

  it("nothing at all for a new coin: no series (the coin goes on the no-data list)", () => {
    expect(mergeFetch(null, { start: T, end: T + DAY }, [], 1000)).toBeNull();
  });

  it("a full answer (GeckoTerminal's 1000 candles) may be cut off at the start: covered only from its first candle", () => {
    const got = hours(T + 100 * H, T + 1099 * H);
    expect(got).toHaveLength(1000);
    const s = mergeFetch(null, { start: T, end: T + 1099 * H }, got, 1000)!;
    expect(s.from).toBe(T + 100 * H);
    // The next morning asks only the start, and when nothing is there the gap is closed.
    expect(planFetch(s, [{ at: T + H, traderAt: T + 2 * H }], NOW)).toEqual([{ start: T, end: T + 100 * H }]);
    const s2 = mergeFetch(s, { start: T, end: T + 100 * H }, [], 1000)!;
    expect(s2.from).toBe(T);
    expect(s2.candles).toHaveLength(1000);
  });

  it("appends the end and replaces the unfinished last hour", () => {
    const s: Series = { from: T, to: T + 10 * H, candles: hours(T, T + 10 * H) };
    const got = hours(T + 8 * H, T + 20 * H, () => 2);
    const m = mergeFetch(s, { start: T + 8 * H, end: T + 20 * H }, got, 1000)!;
    expect(m.from).toBe(T);
    expect(m.to).toBe(T + 20 * H);
    expect(m.candles).toHaveLength(21);
    expect(m.candles.find((c) => c.t === T + 10 * H)!.c).toBe(2);
    expect(new Set(m.candles.map((c) => c.t)).size).toBe(21);
  });

  it("an end that left a hole (cut-off answer after a long pause) starts over from the new candles", () => {
    const s: Series = { from: T, to: T + 10 * H, candles: hours(T, T + 10 * H) };
    const got = hours(T + 2000 * H, T + 2999 * H);
    const m = mergeFetch(s, { start: T + 8 * H, end: T + 2999 * H }, got, 1000)!;
    expect(m.from).toBe(T + 2000 * H);
    expect(m.candles[0].t).toBe(T + 2000 * H);
  });

  it("prunes candles older than the window, and drops a coin that has nothing left", () => {
    const s: Series = { from: T - 60 * DAY, to: T, candles: hours(T - 60 * DAY, T) };
    const p = pruneSeries(s, T - 10 * DAY)!;
    expect(p.from).toBe(T - 10 * DAY);
    expect(p.candles[0].t).toBeGreaterThanOrEqual(T - 10 * DAY);
    expect(pruneSeries(s, T + DAY)).toBeNull();
  });
});

describe("a trade's path from the coin's candles", () => {
  const cost = 0.03;
  // GeckoTerminal-like prices with many digits.
  const fetched = hours(T - 5 * H, T + 9 * DAY, (t) => 0.000123456789 * (1 + Math.sin(t / H) / 10));
  const series = mergeFetch(null, { start: T - 5 * H, end: T + 9 * DAY }, fetched, 5000)!;

  it("is the same path the old per-trade cache stored (journal prices known)", () => {
    const e = { at: T, closedAt: T + 30 * H, side: "long", ret: 0.12, entryPrice: 0.000127, exitPrice: 0.000141 };
    const old = legacyPath(e, fetched, cost);
    const now = tradePath(series, { at: e.at, traderAt: e.closedAt, side: e.side, ret: e.ret, entryPrice: e.entryPrice, exitPrice: e.exitPrice, cost }, NOW);
    expect(now).toEqual(old);
  });

  it("is the same for a short without journal prices (entry from the first candle, exit from the return)", () => {
    const e = { at: T + 3 * H + 1, closedAt: T + 50 * H, side: "short", ret: -0.08, entryPrice: null, exitPrice: null };
    const old = legacyPath(e, fetched, cost);
    const now = tradePath(series, { at: e.at, traderAt: e.closedAt, side: e.side, ret: e.ret, entryPrice: null, exitPrice: null, cost }, NOW)!;
    expect({ ...now, traderPx: 0 }).toEqual({ ...old, traderPx: 0 });
    // The entry is rounded to 6 digits before the exit is derived from it: at most one step in the 6th digit.
    expect(Math.abs(now.traderPx / old.traderPx - 1)).toBeLessThan(1e-5);
  });

  it("none when the coin's candles do not cover the trade", () => {
    expect(tradePath(series, { at: T - 2 * DAY, traderAt: T, side: "long", ret: 0, entryPrice: 1, exitPrice: 1, cost }, NOW)).toBeNull();
    expect(tradePath(null, { at: T, traderAt: T + H, side: "long", ret: 0, entryPrice: 1, exitPrice: 1, cost }, NOW)).toBeNull();
  });
});
