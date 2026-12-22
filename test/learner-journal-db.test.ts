// The learning trader's journal (Jarne, 12 Dec) against a real PostgreSQL (skipped without TEST_DATABASE_URL): every
// priced signal goes in with what was known at entry, and gets its outcome after costs once the trader sells.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { signalReturn, toSamples, historyKey } from "../src/lib/journal.js";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe("journal returns (pure)", () => {
  it("charges 3% each way on-chain and 0.1% each way on Hyperliquid, both directions", () => {
    expect(signalReturn({ chain: "solana", side: "long", entryPrice: 1.03 }, 1.2)).toBeCloseTo((1.2 * 0.97) / 1.03 - 1, 6);
    expect(signalReturn({ chain: "hyperliquid", side: "short", entryPrice: 50 * 0.999 }, 45)).toBeCloseTo(1 - (45 * 1.001) / (50 * 0.999), 6);
  });
  it("turns closed rows into samples, oldest first, and keeps string features only", () => {
    const s = toSamples([
      { at: new Date(2), closedAt: new Date(3), ret: 0.1, trader: "a", symbol: "X", features: { market: "solana", n: 3 } },
      { at: new Date(1), closedAt: null, ret: null, trader: "a", symbol: "X", features: {} },
      { at: new Date(0), closedAt: new Date(1), ret: -0.1, trader: null, symbol: "Y", features: { market: "evm" } },
    ]);
    expect(s.map((x) => x.trader)).toEqual(["Y", "a"]);
    expect(s[1].f).toEqual({ market: "solana" });
  });
  it("gives one key per backfilled trade", () => {
    const k = historyKey({ trader: "t", openedAt: new Date("2026-11-01T00:00:00Z"), f: { market: "hyperliquid", coin: "groot", side: "short" } });
    expect(k).toBe("hist:t|2026-11-01T00:00:00.000Z|hyperliquid|groot|short");
  });
});

describe.skipIf(!url)("learning trader journal", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const { onTrade } = await import("../src/agents/copytrade.js");
  const { backfillJournal, resetJournalCache, sweepJournal } = await import("../src/agents/learnerJournal.js");
  const TOK = "JrnTok";
  const reset = async () => {
    await db.journalEntry.deleteMany();
    await db.copyPosition.deleteMany({ where: { tokenAddress: TOK } });
    await db.copyAlert.deleteMany({ where: { tokenAddress: TOK } });
    await db.setting.deleteMany({ where: { key: { in: ["learner.journalStart", "copytrade.patterns", "copytrade.context"] } } });
    resetJournalCache();
  };
  beforeEach(reset);
  afterAll(reset);

  const prices = (p: number) => async (_c: string, a: string[]) => new Map(a.map((x) => [x.toLowerCase(), { priceUsd: p, liquidityUsd: 300_000, ageHours: 30 }]));
  const trade = (id: string, side: "buy" | "sell", userId = "u1") => ({ eventId: id, userId, handle: "h", side, token: "JRN", tokenAddress: TOK, chain: "solana", ts: new Date() });

  it("journals every priced buy with its entry features, followed or not, and closes it when the trader sells", async () => {
    const at = new Date("2026-12-12T10:00:00Z");
    await onTrade(trade("j1", "buy", "other"), { prices: prices(1), now: new Date(at.getTime() - 3600_000), live: null });
    await onTrade(trade("j2", "buy"), { prices: prices(1), now: at, live: null });
    const e = await db.journalEntry.findUniqueOrThrow({ where: { key: "sig:j2" } });
    expect(e).toMatchObject({ domain: "trade", kind: "signal", market: "solana", symbol: TOK, trader: "u1", source: "fomo", closedAt: null });
    expect(e.entryPrice).toBeCloseTo(1.03, 6);
    expect(e.features).toMatchObject({ market: "solana", liq: "100k-1M", age: "1-7d", crowd: "2", runup: "eerste", hour: "ochtend", day: "weekend", trader: "nieuw", src: "fomo" });
    expect(e.info).toMatchObject({ liquidityUsd: 300_000, ageHours: 30, buyers: 2 });
    // The same event again changes nothing.
    await onTrade(trade("j2", "buy"), { prices: prices(1), now: at, live: null });
    expect(await db.journalEntry.count({ where: { symbol: TOK } })).toBe(2);
    const sold = new Date(at.getTime() + 90 * 60_000);
    await onTrade(trade("j3", "sell"), { prices: prices(1.5), now: sold, live: null });
    const c = await db.journalEntry.findUniqueOrThrow({ where: { key: "sig:j2" } });
    expect(c.ret).toBeCloseTo((1.5 * 0.97) / 1.03 - 1, 6);
    expect(c).toMatchObject({ exitReason: "trader verkocht", durationMin: 90 });
    // The other trader's buy stays open.
    expect((await db.journalEntry.findUniqueOrThrow({ where: { key: "sig:j1" } })).closedAt).toBeNull();
  });

  it("closes signals nobody sold after 7 days at the price of then", async () => {
    const at = new Date("2026-12-01T10:00:00Z");
    await onTrade(trade("s1", "buy"), { prices: prices(2), now: at, live: null });
    const r = await sweepJournal({ prices: prices(1), now: new Date(at.getTime() + 8 * 86_400_000) });
    expect(r).toEqual({ closed: 1, unpriced: 0 });
    const e = await db.journalEntry.findUniqueOrThrow({ where: { key: "sig:s1" } });
    expect(e.ret).toBeCloseTo((1 * 0.97) / 2.06 - 1, 6);
    expect(e.exitReason).toMatch(/7 dagen/);
  });

  it("backfills the trades from before the journal once, with their features and results", async () => {
    await setSetting("learner.journalStart", "2026-12-01T00:00:00.000Z");
    const sample = (d: number, ret: number) => ({ ret, openedAt: new Date(Date.UTC(2026, 10, d)), closedAt: new Date(Date.UTC(2026, 10, d, 3)), trader: "hl x", f: { market: "hyperliquid", side: "long", coin: "groot", hold: "1-24u" } });
    const samples = { samples: [sample(1, 0.05), sample(2, -0.02), { ...sample(1, 0.1), openedAt: new Date("2026-12-05T00:00:00Z") }], backtest: 3, feed: 0 };
    expect(await backfillJournal({ samples })).toEqual({ samples: 2, added: 2, named: 0 });
    expect(await backfillJournal({ samples })).toEqual({ samples: 2, added: 0, named: 0 });
    const rows = await db.journalEntry.findMany({ where: { kind: "history" }, orderBy: { at: "asc" } });
    expect(rows.map((r) => r.ret)).toEqual([0.05, -0.02]);
    expect(rows[0]).toMatchObject({ market: "hyperliquid", side: "long", durationMin: 180, source: "hyperliquid" });
  });

  it("carries the coin into backfilled trades, and names older rows that were saved without it on the next run", async () => {
    await db.journalEntry.deleteMany();
    await setSetting("learner.journalStart", "2026-12-01T00:00:00.000Z");
    const base = (d: number, f: Record<string, string>) => ({ ret: 0.1, openedAt: new Date(Date.UTC(2026, 10, d)), closedAt: new Date(Date.UTC(2026, 10, d, 3)), trader: `t${d}`, f });
    const hl = { ...base(1, { market: "hyperliquid", side: "long", coin: "ander" }), symbol: "WIF", label: "WIF" };
    const feed = { ...base(2, { market: "solana" }), symbol: "MintAddr1111111111111111111111111111111", label: "BONK" };
    const mint = { ...base(3, { market: "solana" }), symbol: "MintAddr2222222222222222222222222222222" };
    const none = base(4, { market: "evm" });
    // As the old backfill saved them: the chain or the kind of coin as symbol, no name.
    const { symbol: _a, label: _b, ...hlOld } = hl;
    const { symbol: _c, label: _d, ...feedOld } = feed;
    await backfillJournal({ samples: { samples: [hlOld, feedOld], backtest: 1, feed: 1 } });
    const before = await db.journalEntry.findMany({ where: { kind: "history" }, orderBy: { at: "asc" } });
    expect(before.map((r) => [r.symbol, r.label])).toEqual([["ander", null], ["solana", null]]);

    const r = await backfillJournal({ samples: { samples: [hl, feed, mint, none], backtest: 2, feed: 2 } });
    expect(r).toEqual({ samples: 4, added: 2, named: 2 });
    const rows = await db.journalEntry.findMany({ where: { kind: "history" }, orderBy: { at: "asc" } });
    expect(rows.map((x) => [x.symbol, x.label])).toEqual([
      ["WIF", "WIF"], ["MintAddr1111111111111111111111111111111", "BONK"], ["MintAddr2222222222222222222222222222222", null], ["evm", null],
    ]);
    // Nothing left to name: a third run touches nothing.
    expect((await backfillJournal({ samples: { samples: [hl, feed, mint, none], backtest: 2, feed: 2 } })).named).toBe(0);
  });
  it("journals the opens of the good Hyperliquid traders and closes them with the trader, after Hyperliquid's costs", async () => {
    const { refreshSources, pollHl } = await import("../src/agents/copytradeSources.js");
    await db.setting.deleteMany({ where: { key: { startsWith: "copytrade." } } });
    const now = new Date("2026-11-30T10:00:00Z");
    const day = (d: number) => new Date(Date.UTC(2026, 9, d, 12));
    const fills = Array.from({ length: 12 }, (_, i) => [
      { coin: "BTC", px: "100", sz: "1", side: "B", time: day(1 + i * 2).getTime(), dir: "Open Long", tid: `jw${i}a` },
      { coin: "BTC", px: "108", sz: "1", side: "A", time: day(2 + i * 2).getTime(), dir: "Close Long", tid: `jw${i}b` },
    ]).flat();
    const row = { ethAddress: "0xjwin", accountValue: "1", displayName: null,
      windowPerformances: [["day", { pnl: "1", roi: "0", vlm: "1" }], ["week", { pnl: "10", roi: "0.1", vlm: "2000000" }], ["month", { pnl: "100", roi: "0.9", vlm: "5000000" }], ["allTime", { pnl: "1000", roi: "1", vlm: "9000000" }]] };
    const hl = (f: Record<string, unknown[]>) => (async (input: string | URL, init?: RequestInit) => {
      if (String(input).includes("stats-data")) return new Response(JSON.stringify({ leaderboardRows: [row] }));
      const body = JSON.parse(String(init?.body ?? "{}"));
      if (body.type === "allMids") return new Response(JSON.stringify({ ETH: "46" }));
      return new Response(JSON.stringify(f[body.user] ?? []));
    }) as typeof fetch;
    await refreshSources({ wallet: { signatures: async () => [], parsed: async () => [] }, fetchImpl: hl({ "0xjwin": fills }), now });
    await pollHl({ fetchImpl: hl({}), now, hl: null });
    const live = { "0xjwin": [
      { coin: "ETH", px: "50", sz: "2", side: "A", time: now.getTime() + 60_000, dir: "Open Short", tid: "jn1" },
      { coin: "ETH", px: "45", sz: "2", side: "B", time: now.getTime() + 120_000, dir: "Close Short", tid: "jn2" },
    ] };
    await pollHl({ fetchImpl: hl(live), now: new Date(now.getTime() + 600_000), hl: null });
    const e = await db.journalEntry.findUniqueOrThrow({ where: { key: "sig:hl:jn1" } });
    expect(e).toMatchObject({ market: "hyperliquid", side: "short", symbol: "ETH", trader: "hl:0xjwin", exitReason: "trader sloot" });
    expect(e.features).toMatchObject({ market: "hyperliquid", side: "short", coin: "groot", src: "hyperliquid", vorm: "goed" });
    expect(e.ret).toBeCloseTo(1 - (45 * 1.001) / (50 * 0.999), 6);
    // 22 Dec (audit): one order fills in pieces (20 MORPHO fills in one second on 20 Dec, 10 BTC fills on 22 Dec). Only the
    // first open of a trader in a coin and side is a signal; the other fills, and adds while it is open, are not new ones.
    const split = { "0xjwin": [
      { coin: "SOL", px: "100", sz: "1", side: "B", time: now.getTime() + 700_000, dir: "Open Long", tid: "js1" },
      { coin: "SOL", px: "100", sz: "1", side: "B", time: now.getTime() + 700_000, dir: "Open Long", tid: "js2" },
      { coin: "SOL", px: "100.1", sz: "1", side: "B", time: now.getTime() + 700_001, dir: "Open Long", tid: "js3" },
    ] };
    await pollHl({ fetchImpl: hl(split), now: new Date(now.getTime() + 900_000), hl: null });
    expect(await db.journalEntry.count({ where: { kind: "signal", symbol: "SOL" } })).toBe(1);
    const add = { "0xjwin": [{ coin: "SOL", px: "101", sz: "1", side: "B", time: now.getTime() + 1_000_000, dir: "Open Long", tid: "js4" }] };
    await pollHl({ fetchImpl: hl(add), now: new Date(now.getTime() + 1_200_000), hl: null });
    expect(await db.journalEntry.count({ where: { kind: "signal", symbol: "SOL" } })).toBe(1);
    await db.copyPosition.deleteMany({ where: { chain: "hyperliquid" } });
    await db.copyAlert.deleteMany({ where: { chain: "hyperliquid" } });
    await db.setting.deleteMany({ where: { key: { startsWith: "copytrade." } } });
  });
});
