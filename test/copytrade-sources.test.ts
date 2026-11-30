// Copy-trade, more and better sources (30 Nov): Hyperliquid's full leaderboard, Solana wallets read on-chain,
// a backtest from their history, trader quality, RugCheck and the certainty filter. Pure rules only here.
import { describe, expect, it } from "vitest";
import {
  certaintyGroups, copyReturn, isGoodTrader, pairHlFills, pairSwaps, parseHlFills, parseHlLeaderboard, parseRugReport,
  parseSwap, pickHlTraders, quality,
} from "../src/lib/copytradeSources.js";

const day = (d: number, h = 12) => new Date(Date.UTC(2026, 10, d, h));

describe("trader quality, after our own costs", () => {
  it("turns a trader's returns into what copying them would have given", () => {
    expect(copyReturn(0.5)).toBeCloseTo(1.5 * 0.97 / 1.03 - 1, 6);
    expect(copyReturn(0.02, 0.001)).toBeCloseTo(0.02 - 0.002, 3);
  });
  it("counts trades, wins, the median, the worst and trades per day", () => {
    const trades = [0.5, 0.2, -0.1, 0.3, -0.4].map((r, i) => ({ ret: r, openedAt: day(1 + i), closedAt: day(1 + i, 18) }));
    const q = quality(trades);
    expect(q.trades).toBe(5);
    expect(q.winRate).toBeCloseTo(3 / 5);
    expect(q.median).toBeCloseTo(copyReturn(0.2), 6);
    expect(q.worst).toBeCloseTo(copyReturn(-0.4), 6);
    expect(q.perDay).toBeCloseTo(5 / 5, 1);
    expect(q.days).toBe(5);
  });
  it("calls a trader good only with enough trades, a positive average after costs and a pace we can copy", () => {
    const ok = { trades: 30, winRate: 0.55, median: 0.04, mean: 0.08, worst: -0.3, perDay: 3, days: 20 };
    expect(isGoodTrader(ok)).toBe(true);
    expect(isGoodTrader({ ...ok, trades: 5 })).toBe(false); // one lucky week
    expect(isGoodTrader({ ...ok, mean: -0.01 })).toBe(false);
    expect(isGoodTrader({ ...ok, perDay: 60 })).toBe(false); // a bot: gone before we buy
    expect(isGoodTrader({ ...ok, winRate: 0.3 })).toBe(false);
  });
});

describe("Solana swaps read from the chain (Helius, parsed transactions)", () => {
  const owner = "Own1111111111111111111111111111111111111111";
  const tx = (solDelta: number, tokenDelta: number, mint = "MintAAA", t = 1_764_500_000) => ({
    blockTime: t,
    transaction: { signatures: ["sig1"], message: { accountKeys: [{ pubkey: owner }, { pubkey: "Other" }] } },
    meta: {
      err: null, fee: 5000,
      preBalances: [10_000_000_000, 0], postBalances: [10_000_000_000 + solDelta * 1e9, 0],
      preTokenBalances: [{ owner, mint, uiTokenAmount: { uiAmount: 1000, decimals: 6, amount: "1000000000" } }],
      postTokenBalances: [{ owner, mint, uiTokenAmount: { uiAmount: 1000 + tokenDelta, decimals: 6, amount: String((1000 + tokenDelta) * 1e6) } }],
    },
  });
  it("sees a buy (SOL out, token in) and a sell (token out, SOL in)", () => {
    expect(parseSwap(tx(-1, 500), owner)).toEqual({ sig: "sig1", time: new Date(1_764_500_000_000), mint: "MintAAA", side: "buy", tokens: 500, sol: 1 });
    expect(parseSwap(tx(1.5, -500), owner)).toMatchObject({ side: "sell", tokens: 500, sol: 1.5 });
  });
  it("ignores failed transactions and transfers that are no swap", () => {
    const failed = tx(-1, 500); failed.meta.err = { x: 1 } as never;
    expect(parseSwap(failed, owner)).toBeNull();
    expect(parseSwap(tx(-1, 0), owner)).toBeNull();
  });
  it("pairs buys and sells per coin into returns (average cost, partial sells)", () => {
    const s = (side: "buy" | "sell", tokens: number, sol: number, d: number, mint = "M") => ({ sig: `${side}${d}`, time: day(d), mint, side, tokens, sol });
    const trades = pairSwaps([s("buy", 100, 1, 1), s("buy", 100, 3, 2), s("sell", 100, 4, 3), s("sell", 100, 1, 4), s("sell", 50, 1, 5, "X")]);
    expect(trades.map((t) => Number(t.ret.toFixed(3)))).toEqual([1, -0.5]); // avg cost 2 SOL per 100: +100%, then -50%
    expect(trades[0].openedAt).toEqual(day(1));
  });
});

describe("Hyperliquid (free public API, no account)", () => {
  const row = (addr: string, perf: Record<string, [number, number, number]>) => ({
    ethAddress: addr, accountValue: "50000", displayName: null,
    windowPerformances: Object.entries(perf).map(([w, [pnl, roi, vlm]]) => [w, { pnl: String(pnl), roi: String(roi), vlm: String(vlm) }]),
  });
  it("reads the leaderboard and keeps traders who win this week, this month and over all time, with real volume", () => {
    const raw = { leaderboardRows: [
      row("0xa", { day: [1, 0, 1], week: [5000, 0.05, 2e6], month: [40000, 0.4, 9e6], allTime: [90000, 1.2, 5e7] }),
      row("0xb", { day: [1, 0, 1], week: [-100, -0.01, 2e6], month: [80000, 0.8, 9e6], allTime: [90000, 1, 5e7] }), // lost this week
      row("0xc", { day: [1, 0, 1], week: [100, 0.01, 1e4], month: [200, 0.02, 3e4], allTime: [300, 0.1, 1e5] }), // too small
      row("0xd", { day: [1, 0, 1], week: [9000, 0.09, 3e6], month: [60000, 0.9, 2e7], allTime: [200000, 2, 9e7] }),
    ] };
    const rows = parseHlLeaderboard(raw);
    expect(rows).toHaveLength(4);
    expect(rows[0]).toMatchObject({ address: "0xa", week: { pnl: 5000 }, month: { roi: 0.4, vlm: 9e6 } });
    expect(pickHlTraders(rows, 10).map((r) => r.address)).toEqual(["0xd", "0xa"]);
    expect(parseHlLeaderboard({ nope: 1 })).toEqual([]);
  });
  it("reads fills and pairs opens with closes per coin, long and short, without leverage", () => {
    const fills = parseHlFills([
      { coin: "BTC", px: "100", sz: "1", side: "B", time: day(1).getTime(), dir: "Open Long", tid: 1 },
      { coin: "BTC", px: "110", sz: "1", side: "A", time: day(2).getTime(), dir: "Close Long", tid: 2 },
      { coin: "ETH", px: "50", sz: "2", side: "A", time: day(3).getTime(), dir: "Open Short", tid: 3 },
      { coin: "ETH", px: "45", sz: "2", side: "B", time: day(4).getTime(), dir: "Close Short", tid: 4 },
      { coin: "SOL", px: "1", sz: "1", side: "B", time: day(4).getTime(), dir: "Spot Dust Conversion", tid: 5 },
      { bad: true },
    ]);
    expect(fills).toHaveLength(5);
    const trades = pairHlFills(fills);
    expect(trades.map((t) => [t.coin, t.side, Number(t.ret.toFixed(3))])).toEqual([["BTC", "long", 0.1], ["ETH", "short", 0.1]]);
  });
});

describe("RugCheck before the smart formula buys", () => {
  it("refuses a coin with a danger-level risk and says why; warnings alone pass", () => {
    expect(parseRugReport({ score_normalised: 80, risks: [{ name: "Freeze Authority still enabled", level: "danger" }, { name: "Low liquidity", level: "warn" }] }))
      .toEqual({ ok: false, reasons: ["Freeze Authority still enabled"], score: 80 });
    expect(parseRugReport({ score_normalised: 5, risks: [{ name: "Low liquidity", level: "warn" }] })).toEqual({ ok: true, reasons: [], score: 5 });
    expect(parseRugReport(null)).toEqual({ ok: true, reasons: [], score: null, unknown: true });
  });
});

describe("certainty filter: trades like this one", () => {
  it("shows a win rate and median per group only from 100 sold trades; below that it says so", () => {
    const mk = (n: number, ret: number, f: Record<string, unknown>) => Array.from({ length: n }, () => ({ ret, features: f }));
    const closed = [...mk(70, 0.1, { buyers: 2, liquidityUsd: 500_000, source: "fomo" }), ...mk(50, -0.05, { buyers: 1, liquidityUsd: 50_000, source: "fomo" })];
    const g = certaintyGroups(closed);
    expect(g.total).toBe(120);
    expect(g.enough).toBe(true);
    const two = g.groups.find((x) => x.key === "buyers:2+")!;
    expect(two).toMatchObject({ n: 70, winRate: 1 });
    expect(two.median).toBeCloseTo(0.1);
    expect(certaintyGroups(closed.slice(0, 99)).enough).toBe(false);
  });
});
