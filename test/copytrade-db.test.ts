// Copy-trade paper test against a real PostgreSQL (skipped without TEST_DATABASE_URL).
import { beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("copy-trade paper test", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const { onTrade, refreshBoard, markOpen, buildReport, copyTradeReport, sendReport, listReports } = await import("../src/agents/copytrade.js");
  type Price = { priceUsd: number; liquidityUsd: number };

  const trade = (o: Record<string, unknown> = {}) => ({
    eventId: `e${Math.random()}`, userId: "u1", handle: "heat", side: "buy" as const, token: "PONS", tokenAddress: "Pons1", chain: "solana",
    ts: new Date("2026-11-29T10:00:00Z"), ...o,
  });
  const priced = (price: number, liq = 1_000_000) => async (_c: string, addrs: string[]) =>
    new Map<string, Price>(addrs.map((a) => [a.toLowerCase(), { priceUsd: price, liquidityUsd: liq }]));
  const now = new Date("2026-11-29T10:00:05Z");

  beforeEach(async () => {
    await db.copyPosition.deleteMany();
    await db.copyAlert.deleteMany();
    await db.copyTrader.deleteMany();
    await db.copyReport.deleteMany();
    await db.setting.deleteMany({ where: { key: "copytrade.start" } });
    // These tests check how each strategy copies; since 12 Dec the memecoin ones are stopped by default.
    await setSetting("copytrade.stopped", []);
    // u1 is in the top 10 and steady; u2 only in the top 10.
    await refreshBoard({
      board: async (w) =>
        w === "30d"
          ? [{ window: "30d", rank: 1, userId: "u1", handle: "heat", pnlUsd: 300_000, trades: 50 }, { window: "30d", rank: 2, userId: "u2", handle: "end", pnlUsd: 200_000, trades: 40 }]
          : [{ window: "7d", rank: 1, userId: "u1", handle: "heat", pnlUsd: 40_000, trades: 9 }],
      solPrice: async () => 200,
      now,
    });
  });

  it("copies a buy into every strategy that follows the trader, at the price plus costs", async () => {
    await onTrade(trade(), { prices: priced(1), now });
    const open = await db.copyPosition.findMany({ orderBy: { strategy: "asc" } });
    expect(open.map((p) => p.strategy)).toEqual(["steady", "steady_safe", "top10", "top50"]);
    expect(open[0].entryPrice).toBeCloseTo(1.03);
    const alert = await db.copyAlert.findFirst();
    expect(alert?.note).toContain("4 strategie");
  });

  it("opens nothing new in the stopped memecoin strategies (Jarne, 12 Dec), but still closes what is open and keeps the history", async () => {
    await onTrade(trade(), { prices: priced(1), now });
    expect(await db.copyPosition.count({ where: { closedAt: null } })).toBe(4);
    await db.setting.deleteMany({ where: { key: "copytrade.stopped" } }); // the default: memecoin strategies stopped
    await onTrade(trade({ eventId: "e-new", tokenAddress: "Other", token: "OTH" }), { prices: priced(1), now });
    expect(await db.copyPosition.count({ where: { tokenAddress: "Other" } })).toBe(0);
    expect((await db.copyAlert.findFirstOrThrow({ where: { eventId: "e-new" } })).note).toMatch(/^niet gevolgd/);
    await onTrade(trade({ eventId: "e-sell", side: "sell" }), { prices: priced(1.1), now });
    expect(await db.copyPosition.count({ where: { closedAt: { not: null } } })).toBe(4);
    const r = (await copyTradeReport({ now, prices: priced(1) })) as { strategies: { id: string; stopped: string | null; trades: number }[] };
    expect(r.strategies.find((x) => x.id === "top10")).toMatchObject({ trades: 1, stopped: expect.stringMatching(/gestopt op 12 dec/) });
    expect(r.strategies.find((x) => x.id === "hl")?.stopped).toBeNull();
    expect(r.strategies.find((x) => x.id === "patterns")?.stopped).toBeNull();
  });

  it("skips small coins for the safe strategy, a trader nobody follows, and a second buy of the same coin", async () => {
    await onTrade(trade(), { prices: priced(1, 20_000), now });
    expect((await db.copyPosition.findMany()).map((p) => p.strategy).sort()).toEqual(["steady", "top10", "top50"]);
    await onTrade(trade(), { prices: priced(1.2, 20_000), now });
    expect(await db.copyPosition.count()).toBe(3);
    await onTrade(trade({ userId: "nobody" }), { prices: priced(1), now });
    expect(await db.copyPosition.count()).toBe(3);
  });

  it("handles each feed event once", async () => {
    const t = trade({ eventId: "same" });
    await onTrade(t, { prices: priced(1), now });
    await onTrade(t, { prices: priced(1), now });
    expect(await db.copyAlert.count()).toBe(1);
    expect(await db.copyPosition.count()).toBe(4);
  });

  it("notes a chain it cannot price instead of guessing", async () => {
    await onTrade(trade({ chain: "hyperliquid" }), { prices: priced(1), now });
    expect(await db.copyPosition.count()).toBe(0);
    expect((await db.copyAlert.findFirst())?.note).toMatch(/hyperliquid/);
  });

  it("sells when the trader sells, after costs", async () => {
    await onTrade(trade(), { prices: priced(1), now });
    await onTrade(trade({ side: "sell" }), { prices: priced(2), now: new Date("2026-11-29T12:00:00Z") });
    const closed = await db.copyPosition.findMany({ where: { closedAt: { not: null } } });
    expect(closed).toHaveLength(4);
    expect(closed[0].exitPrice).toBeCloseTo(1.94);
    expect(closed[0].exitReason).toBe("trader verkocht");
  });

  it("marks open positions every half hour and closes the safe one after 4 hours", async () => {
    await onTrade(trade(), { prices: priced(1), now });
    const r = await markOpen({ prices: priced(1.5), now: new Date("2026-11-29T14:30:00Z") });
    expect(r).toEqual({ marked: 4, closed: 1, unpriced: 0 });
    const safe = await db.copyPosition.findFirst({ where: { strategy: "steady_safe" } });
    expect(safe?.exitReason).toBe("na 4 uur");
    expect(safe?.exitPrice).toBeCloseTo(1.455);
    expect((await db.copyPosition.findFirst({ where: { strategy: "top10" } }))?.lastPrice).toBe(1.5);
  });

  it("reports the day: trades, results per strategy, SOL, health and the assessment", async () => {
    await onTrade(trade(), { prices: priced(1), now });
    await onTrade(trade({ side: "sell" }), { prices: priced(2), now: new Date("2026-11-29T12:00:00Z") });
    await onTrade(trade({ chain: "hyperliquid", eventId: "hl" }), { prices: priced(1), now });
    const text = await buildReport({ now: new Date("2026-11-29T19:00:00Z"), solPrice: async () => 210, assess: async () => "Goed begin, nog te weinig trades." });
    expect(text).toContain("dag 1 van 21");
    expect(text).toContain("Top 10 van de maand");
    expect(text).toContain("heat kocht PONS");
    expect(text).toContain("+€8,83");
    expect(text).toContain("SOL vasthouden: +5,0%");
    expect(text).toContain("niet te prijzen: 1");
    expect(text).toContain("Goed begin, nog te weinig trades.");
  });

  it("asks Jarne to decide on day 21", async () => {
    const text = await buildReport({ now: new Date("2026-12-19T19:00:00Z"), solPrice: async () => 200, assess: async () => "" });
    expect(text).toContain("dag 21 van 21");
    expect(text).toContain("De 3 weken zijn om");
  });

  it("gives the dashboard each strategy, the latest trades and the what-if over every feed trade", async () => {
    await onTrade(trade(), { prices: priced(1), now });
    await onTrade(trade({ side: "sell" }), { prices: priced(2), now: new Date("2026-11-29T12:00:00Z") });
    await onTrade(trade({ userId: "nobody", handle: "x", token: "BONK", tokenAddress: "Bonk1" }), { prices: priced(1), now });
    const r = (await copyTradeReport({ prices: priced(3), now: new Date("2026-11-29T19:00:00Z") })) as any;
    expect(r.day).toBe(1);
    expect(r.strategies.find((s: any) => s.id === "top10")).toMatchObject({ trades: 1, open: 0 });
    expect(r.strategies[0].totalEur).toBeCloseTo(8.835, 2);
    expect(r.recent).toHaveLength(4);
    expect(r.whatIfAll).toMatchObject({ trades: 2, closed: 1, open: 1, stakedEur: 20 });
    expect(r.whatIfAll.unrealizedEur).toBeCloseTo(10 * (3 * 0.97 / 1.03 - 1), 2); // the open BONK valued at today's price
    // Every what-if trade on its own line, newest first, so the dashboard can show each one.
    // (both were bought at the same moment here, so their order is not fixed)
    const byToken = Object.fromEntries(r.whatIfAll.list.map((t: any) => [t.token, t]));
    expect(Object.keys(byToken).sort()).toEqual(["BONK", "PONS"]);
    expect(byToken.BONK).toMatchObject({ status: "open", closedAt: null });
    expect(byToken.PONS).toMatchObject({ status: "verkocht", handle: "heat", chain: "solana" });
    expect(byToken.PONS.pct).toBeCloseTo(byToken.PONS.eur / 10, 5);
    expect(byToken.PONS.closedAt).toBeTruthy();
  });

  it("smart formula: buys when a second good trader buys the same safe coin, and takes profit at +40%", async () => {
    await refreshBoard({
      board: async (w) => [
        { window: w, rank: 1, userId: "u1", handle: "heat", pnlUsd: 300_000, trades: 50 },
        { window: w, rank: 3, userId: "u3", handle: "pain", pnlUsd: 90_000, trades: 30 },
      ],
      solPrice: async () => 200,
      now,
    });
    const safe = async (_c: string, addrs: string[]) => new Map(addrs.map((a) => [a.toLowerCase(), { priceUsd: 1, liquidityUsd: 500_000, ageHours: 72 }]));
    await onTrade(trade(), { prices: safe, now });
    expect(await db.copyPosition.count({ where: { strategy: "smart" } })).toBe(0);
    await onTrade(trade({ userId: "u3", handle: "pain" }), { prices: safe, now: new Date(now.getTime() + 3600_000) });
    expect(await db.copyPosition.count({ where: { strategy: "smart" } })).toBe(1);
    await markOpen({ prices: async (_c, addrs) => new Map(addrs.map((a) => [a.toLowerCase(), { priceUsd: 1.5, liquidityUsd: 500_000 }])), now: new Date(now.getTime() + 2 * 3600_000) });
    expect((await db.copyPosition.findFirst({ where: { strategy: "smart" } }))?.exitReason).toBe("winst genomen (+40%)");
  });

  it("keeps every evening report so the dashboard can list and download it", async () => {
    await sendReport({ now: new Date("2026-11-29T19:00:00Z"), solPrice: async () => 200, assess: async () => "Nog te vroeg." });
    const list = await listReports();
    expect(list).toHaveLength(1);
    expect(list[0].day).toBe("2026-11-29");
    const row = await db.copyReport.findUnique({ where: { id: list[0].id } });
    expect(row?.text).toContain("Copy-trade op papier");
    expect(row?.text).toContain("Nog te vroeg.");
  });
});
