import { describe, expect, it } from "vitest";
import {
  COST,
  STRATEGIES,
  buyPrice,
  dexChain,
  followedBy,
  pnlEur,
  sellPrice,
  summarize,
  timeExit,
  type BoardRow,
  type PaperPosition,
} from "../src/lib/copytrade.js";

const row = (window: "30d" | "7d", rank: number, userId: string, pnlUsd: number): BoardRow => ({ window, rank, userId, handle: userId, pnlUsd, trades: 20 });

describe("copy-trade paper strategies", () => {
  const board: BoardRow[] = [
    ...Array.from({ length: 30 }, (_, i) => row("30d", i + 1, `u${i + 1}`, 100_000 - i * 1000)),
    row("7d", 1, "u5", 20_000),
    row("7d", 2, "u1", 10_000),
    row("7d", 3, "u40", 50_000), // not on the 30-day board
    row("7d", 4, "u2", -3_000), // lost money this week
  ];

  it("top10 follows the ten best of the 30-day board", () => {
    const f = followedBy(board);
    expect([...f.top10].sort()).toEqual(["u1", "u10", "u2", "u3", "u4", "u5", "u6", "u7", "u8", "u9"]);
  });

  it("top50 follows the fifty best of the 30-day board (here all 30)", () => {
    expect(followedBy(board).top50).toHaveLength(30);
  });

  it("steady follows only traders with profit on both boards, best 30-day first", () => {
    const f = followedBy(board);
    expect([...f.steady]).toEqual(["u1", "u5"]);
    expect(f.steady_safe).toEqual(f.steady);
  });

  it("charges 3 % on the way in and on the way out", () => {
    expect(COST).toBe(0.03);
    expect(buyPrice(1)).toBeCloseTo(1.03);
    expect(sellPrice(2)).toBeCloseTo(1.94);
    // €10 in at 1.03, out at 1.94: 10 * (1.94/1.03 - 1)
    expect(pnlEur({ stakeEur: 10, entryPrice: buyPrice(1) }, sellPrice(2))).toBeCloseTo(8.835, 2);
  });

  it("steady_safe needs liquidity and closes after 4 hours; every strategy closes after 7 days", () => {
    const safe = STRATEGIES.find((s) => s.id === "steady_safe")!;
    expect(safe.minLiquidityUsd).toBe(250_000);
    const opened = new Date("2026-11-28T10:00:00Z");
    expect(timeExit("steady_safe", opened, new Date("2026-11-28T13:59:00Z"))).toBeNull();
    expect(timeExit("steady_safe", opened, new Date("2026-11-28T14:00:00Z"))).toBe("na 4 uur");
    expect(timeExit("top10", opened, new Date("2026-12-04T10:00:00Z"))).toBeNull();
    expect(timeExit("top10", opened, new Date("2026-12-05T10:00:00Z"))).toBe("max 7 dagen");
  });

  it("maps FOMO chains to DexScreener and skips the ones it cannot price", () => {
    expect(dexChain("solana")).toBe("solana");
    expect(dexChain("eth")).toBe("ethereum");
    expect(dexChain("bsc")).toBe("bsc");
    expect(dexChain("base")).toBe("base");
    expect(dexChain("hyperliquid")).toBeNull();
  });

  it("summarizes a strategy: today, total, open, win rate, best and worst", () => {
    const now = new Date("2026-11-29T19:00:00Z");
    const p = (o: Partial<PaperPosition>): PaperPosition => ({
      strategy: "top10", handle: "u1", token: "AAA", stakeEur: 10, entryPrice: 1, openedAt: new Date("2026-11-29T08:00:00Z"),
      lastPrice: null, exitPrice: null, closedAt: null, exitReason: null, ...o,
    });
    const s = summarize(
      [
        p({ token: "WIN", exitPrice: 1.5, closedAt: new Date("2026-11-29T12:00:00Z") }), // +5
        p({ token: "LOSS", exitPrice: 0.8, closedAt: new Date("2026-11-28T12:00:00Z"), openedAt: new Date("2026-11-28T08:00:00Z") }), // -2
        p({ token: "OPEN", lastPrice: 1.1 }), // +1 unrealized
        p({ strategy: "steady", token: "X", exitPrice: 2, closedAt: now }),
      ],
      "top10",
      now,
    );
    expect(s.openedToday).toBe(2);
    expect(s.closedToday).toBe(1);
    expect(s.open).toBe(1);
    expect(s.realizedEur).toBeCloseTo(3);
    expect(s.unrealizedEur).toBeCloseTo(0.67); // valued at what selling now would bring: 10 * (1.1 * 0.97 - 1)
    expect(s.todayEur).toBeCloseTo(5);
    expect(s.winRate).toBeCloseTo(0.5);
    expect(s.best?.token).toBe("WIN");
    expect(s.worst?.token).toBe("LOSS");
  });
});

describe("what if we had copied every trade", () => {
  it("pairs each buy with the same trader's next sell of that coin, after costs, and keeps the rest open", async () => {
    const { whatIfAll } = await import("../src/lib/copytrade.js");
    const at = (m: number) => new Date(Date.UTC(2026, 10, 29, 10, m));
    const a = (o: Record<string, unknown>) => ({ userId: "u1", handle: "heat", token: "PONS", tokenAddress: "P", chain: "solana", priceUsd: 1, receivedAt: at(0), side: "buy", ...o });
    const r = whatIfAll([
      a({}),
      a({ side: "buy", priceUsd: 1.5, receivedAt: at(1) }), // second buy of an open coin: ignored
      a({ side: "sell", priceUsd: 2, receivedAt: at(5) }),
      a({ userId: "u2", handle: "end", token: "WIF", tokenAddress: "W", priceUsd: 4, receivedAt: at(2) }),
      a({ userId: "u2", handle: "end", token: "WIF", tokenAddress: "W", side: "sell", priceUsd: 2, receivedAt: at(9) }),
      a({ userId: "u3", handle: "pain", token: "BONK", tokenAddress: "B", priceUsd: 1, receivedAt: at(3) }), // still open
      a({ userId: "u4", side: "sell", receivedAt: at(4) }), // sell without a buy we saw: ignored
      a({ userId: "u5", priceUsd: null, receivedAt: at(4) }), // no price: skipped
    ]);
    expect(r.opened).toBe(3);
    expect(r.closed.map((c) => c.token)).toEqual(["PONS", "WIF"]); // in order of the sells
    expect(r.closed[0].eur).toBeCloseTo(10 * (1.94 / 1.03 - 1), 4);
    expect(r.closed[1].eur).toBeCloseTo(10 * (0.97 * 2 / (4 * 1.03) - 1), 4);
    expect(r.open.map((o) => o.token)).toEqual(["BONK"]);
    expect(r.winRate).toBeCloseTo(0.5);
  });
});

// 22 Dec (audit): the what-if numbers charged 3% per side on Hyperliquid too, and one mispriced memecoin showed €380,375
// unrealized on €52,760 staked.
describe("what if: real venue costs and no mispriced outliers", () => {
  const at = (m: number) => new Date(Date.UTC(2026, 11, 22, 10, m));
  it("charges Hyperliquid its own small costs, not the on-chain 3%", async () => {
    const { whatIfAll, HL_COST } = await import("../src/lib/copytrade.js");
    const a = (o: Record<string, unknown>) => ({ userId: "u1", handle: "hl", token: "BTC", tokenAddress: "BTC", chain: "hyperliquid", priceUsd: 100, receivedAt: at(0), side: "buy", ...o });
    const r = whatIfAll([a({}), a({ side: "sell", priceUsd: 110, receivedAt: at(5) })]);
    expect(r.closed[0].eur).toBeCloseTo(10 * ((110 * (1 - HL_COST)) / (100 * (1 + HL_COST)) - 1), 6);
  });
  it("drops a result above 100x and names the token", async () => {
    const { whatIfAll, whatIfValue, MAX_WHATIF_X } = await import("../src/lib/copytrade.js");
    expect(MAX_WHATIF_X).toBe(100);
    const a = (o: Record<string, unknown>) => ({ userId: "u1", handle: "x", token: "MOON", tokenAddress: "M", chain: "solana", priceUsd: 0.000001, receivedAt: at(0), side: "buy", ...o });
    const r = whatIfAll([a({}), a({ side: "sell", priceUsd: 1, receivedAt: at(5) }), a({ userId: "u2", token: "OK", tokenAddress: "O", priceUsd: 1, receivedAt: at(1) }), a({ userId: "u2", token: "OK", tokenAddress: "O", side: "sell", priceUsd: 2, receivedAt: at(6) })]);
    expect(r.closed.map((c) => c.token)).toEqual(["OK"]);
    expect(r.outliers).toEqual([expect.objectContaining({ token: "MOON" })]);
    expect(whatIfValue({ chain: "solana", entryPrice: 1 }, 500)).toBeNull();
    expect(whatIfValue({ chain: "solana", entryPrice: 1 }, 2)).toBeCloseTo(10 * (2 * 0.97 - 1), 6);
  });
});

describe("smart formula: confluence of good traders on a safe coin", () => {
  it("counts as good: profit on both boards and at least 20 trades in 30 days", async () => {
    const { followedBy } = await import("../src/lib/copytrade.js");
    const b = [
      { window: "30d" as const, rank: 1, userId: "a", handle: "a", pnlUsd: 9000, trades: 40 },
      { window: "30d" as const, rank: 2, userId: "b", handle: "b", pnlUsd: 8000, trades: 5 },
      { window: "30d" as const, rank: 3, userId: "c", handle: "c", pnlUsd: 7000, trades: 25 },
      { window: "7d" as const, rank: 1, userId: "a", handle: "a", pnlUsd: 100, trades: 9 },
      { window: "7d" as const, rank: 2, userId: "b", handle: "b", pnlUsd: 100, trades: 2 },
      { window: "7d" as const, rank: 3, userId: "c", handle: "c", pnlUsd: -10, trades: 3 },
    ];
    expect(followedBy(b).smart).toEqual(["a"]);
  });

  it("buys only when 2+ good traders bought it within 6 hours, the coin is a day old with liquidity, and it has not run up 30%", async () => {
    const { smartSignal } = await import("../src/lib/copytrade.js");
    const now = new Date("2026-11-29T12:00:00Z");
    const ago = (h: number) => new Date(now.getTime() - h * 3600_000);
    const base = { good: ["a", "b", "c"], now, priceUsd: 1.1, liquidityUsd: 300_000, ageHours: 48 };
    const buys = [{ userId: "a", priceUsd: 1.0, receivedAt: ago(2) }, { userId: "b", priceUsd: 1.05, receivedAt: ago(1) }];
    expect(smartSignal({ ...base, buys })).toEqual({ ok: true, confluence: 2, reason: "2 goede traders binnen 6 uur" });
    expect(smartSignal({ ...base, buys: [buys[0]] }).ok).toBe(false);
    expect(smartSignal({ ...base, buys: [buys[0], { ...buys[1], receivedAt: ago(7) }] }).ok).toBe(false);
    expect(smartSignal({ ...base, buys: [buys[0], { ...buys[1], userId: "x" }] }).ok).toBe(false);
    expect(smartSignal({ ...base, buys, ageHours: 5 }).reason).toMatch(/jonger dan een dag/);
    expect(smartSignal({ ...base, buys, liquidityUsd: 40_000 }).reason).toMatch(/liquiditeit/);
    expect(smartSignal({ ...base, buys, priceUsd: 1.4 }).reason).toMatch(/al \+40% gestegen/);
  });

  it("takes profit at +40% and cuts the loss at -20% (on the price, before costs)", async () => {
    const { priceExit } = await import("../src/lib/copytrade.js");
    const entry = 1.03; // bought at 1.00 plus 3% costs
    expect(priceExit("smart", entry, 1.39)).toBeNull();
    expect(priceExit("smart", entry, 1.41)).toBe("winst genomen (+40%)");
    expect(priceExit("smart", entry, 0.79)).toBe("stop-loss (-20%)");
    expect(priceExit("top10", entry, 5)).toBeNull();
  });
});

describe("the decision rule for going live (fixed in advance, 29 Nov)", () => {
  it("passes only with 100+ closed trades, profit even at 5% costs, and beating SOL", async () => {
    const { decide, buyPrice, sellPrice } = await import("../src/lib/copytrade.js");
    const pos = (raw: number, n: number) => Array.from({ length: n }, () => ({ stakeEur: 10, entryPrice: buyPrice(1), exitPrice: sellPrice(raw) }));
    expect(decide(pos(1.2, 120), 0.05)).toMatchObject({ pass: true, closed: 120 });
    const few = decide(pos(1.2, 40), 0.05);
    expect(few.pass).toBe(false);
    expect(few.reasons).toContain("pas 40 van 100 trades gesloten");
    // +8% raw: profit at 3% costs, loss at 5% costs (1.08 * 0.95 / 1.05 < 1)
    expect(decide(pos(1.08, 120), 0).reasons).toContain("verlies als de kosten 5% zijn");
    expect(decide(pos(1.2, 120), 0.5).reasons[0]).toMatch(/SOL/);
  });
});

describe("live trading gate (hard limits, 29 Nov)", () => {
  it("allows a €2 buy only when live is on, on Solana, under every limit", async () => {
    const { liveGate, LIVE } = await import("../src/lib/copytrade.js");
    expect(LIVE).toMatchObject({ stakeEur: 2, maxOpen: 4, dayLossEur: 4, floorEur: 5, stakeShare: 0.2, dayLossShare: 0.18 });
    const ok = { on: true, chain: "solana", open: 1, dayLossEur: 0, equityEur: 9 };
    expect(liveGate(ok)).toBeNull();
    expect(liveGate({ ...ok, on: false })).toBe("live staat uit");
    expect(liveGate({ ...ok, chain: "base" })).toBe("alleen Solana");
    expect(liveGate({ ...ok, open: 4 })).toBe("al 4 open trades");
    expect(liveGate({ ...ok, dayLossEur: 4 })).toBe("daglimiet van €4 verlies bereikt");
    expect(liveGate({ ...ok, equityEur: 6.5 })).toBe("wallet onder €7 (minimum €5 plus deze trade)");
  });
});


describe("live stakes grow with the wallet", () => {
  it("bets 20% of the wallet up to €50 and 10% of what is above (30 Nov; at least €2, at most €50), and stops for the day after losing 18% of the day's start (Jarne, 30 Nov)", async () => {
    const { liveStake, dayLossLimit } = await import("../src/lib/copytrade.js");
    expect(liveStake(12)).toBe(2.4);
    expect(liveStake(8)).toBe(2);
    expect(liveStake(50)).toBe(10);
    expect(liveStake(100)).toBe(15); // €10 on the first €50, €5 on the next €50
    expect(liveStake(1000)).toBe(50);
    expect(dayLossLimit(5)).toBe(4); // never below the original €4
    expect(dayLossLimit(100)).toBe(18);
    expect(dayLossLimit(50)).toBe(9);
  });
});

describe("new sources and strategies (30 Nov)", () => {
  it("adds the wallets, Hyperliquid and smart_solo strategies, each following nobody until their sources fill them", async () => {
    const { STRATEGIES, followedBy } = await import("../src/lib/copytrade.js");
    expect(STRATEGIES.map((s) => s.id)).toEqual(["top10", "top50", "steady", "steady_safe", "smart", "smart_solo", "wallets", "hl", "patterns", "brain"]);
    const f = followedBy([]);
    expect(f.smart_solo).toEqual([]);
    expect(f.wallets).toEqual([]);
    expect(f.hl).toEqual([]);
    expect(f.patterns).toEqual([]); // the pattern strategy follows no one: it judges every trade by its patterns
    expect(f.brain).toEqual([]); // the learning trader follows no one either: it judges every signal itself (12 Dec)
  });
  it("counts a short as a profit when the price falls", async () => {
    const { pnlEur } = await import("../src/lib/copytrade.js");
    expect(pnlEur({ stakeEur: 10, entryPrice: 100, side: "short" }, 90)).toBeCloseTo(1);
    expect(pnlEur({ stakeEur: 10, entryPrice: 100, side: "long" }, 90)).toBeCloseTo(-1);
    expect(pnlEur({ stakeEur: 10, entryPrice: 100 }, 110)).toBeCloseTo(1);
  });
  it("prices a Hyperliquid position with its own small costs, other coins with the usual 3%", async () => {
    const { exitAt, HL_COST, COST } = await import("../src/lib/copytrade.js");
    expect(exitAt({ chain: "hyperliquid", side: "long" }, 100)).toBeCloseTo(100 * (1 - HL_COST));
    expect(exitAt({ chain: "hyperliquid", side: "short" }, 100)).toBeCloseTo(100 * (1 + HL_COST));
    expect(exitAt({ chain: "solana" }, 100)).toBeCloseTo(100 * (1 - COST));
  });
  it("takes profit and stops losses for smart_solo too", async () => {
    const { priceExit, buyPrice } = await import("../src/lib/copytrade.js");
    expect(priceExit("smart_solo", buyPrice(1), 1.4)).toMatch(/winst/);
    expect(priceExit("smart_solo", buyPrice(1), 0.8)).toMatch(/stop-loss/);
    expect(priceExit("wallets", buyPrice(1), 0.5)).toBeNull();
  });
  it("stress-tests shorts too: 2% extra cost each way", async () => {
    const { decide } = await import("../src/lib/copytrade.js");
    const d = decide([{ stakeEur: 10, entryPrice: 100, exitPrice: 99, side: "short" }], null);
    expect(d.pnl5).toBeCloseTo(10 * ((1 + 0.01) * 0.98 / 1.02 - 1), 6);
  });
});
