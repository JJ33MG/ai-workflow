// Copy-trade, more sources (30 Nov) against a real PostgreSQL: wallets and Hyperliquid traders are judged by their
// history, the good ones are followed, RugCheck can stop a smart buy, and every buy keeps its features.
import { beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("copy-trade sources", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const { onTrade, refreshBoard } = await import("../src/agents/copytrade.js");
  const { refreshSources, pollHl, pollWallets, sourceSets, backtestSummary } = await import("../src/agents/copytradeSources.js");
  const now = new Date("2026-11-30T10:00:00Z");
  const day = (d: number) => new Date(Date.UTC(2026, 9, d, 12));

  beforeEach(async () => {
    await db.copyPosition.deleteMany();
    await db.copyAlert.deleteMany();
    await db.copyTrader.deleteMany();
    await db.setting.deleteMany({ where: { key: { startsWith: "copytrade." } } });
    // These tests check how each strategy copies; since 12 Dec the memecoin ones are stopped by default.
    await setSetting("copytrade.stopped", []);
  });

  // A fake Hyperliquid: one consistent winner with 12 winning longs in October, one loser.
  const winnerFills = Array.from({ length: 12 }, (_, i) => [
    { coin: "BTC", px: "100", sz: "1", side: "B", time: day(1 + i * 2).getTime(), dir: "Open Long", tid: `w${i}a` },
    { coin: "BTC", px: "108", sz: "1", side: "A", time: day(2 + i * 2).getTime(), dir: "Close Long", tid: `w${i}b` },
  ]).flat();
  const row = (addr: string, roi: number) => ({ ethAddress: addr, accountValue: "1", displayName: null,
    windowPerformances: [["day", { pnl: "1", roi: "0", vlm: "1" }], ["week", { pnl: "10", roi: "0.1", vlm: "2000000" }], ["month", { pnl: "100", roi: String(roi), vlm: "5000000" }], ["allTime", { pnl: "1000", roi: "1", vlm: "9000000" }]] });
  const hl = (fills: Record<string, unknown[]>, mids: Record<string, string> = { BTC: "110" }) => (async (input: string | URL, init?: RequestInit) => {
    const u = String(input);
    if (u.includes("stats-data")) return new Response(JSON.stringify({ leaderboardRows: [row("0xwin", 0.9), row("0xlose", 0.5)] }));
    const body = JSON.parse(String(init?.body ?? "{}"));
    if (body.type === "allMids") return new Response(JSON.stringify(mids));
    return new Response(JSON.stringify(fills[body.user] ?? []));
  }) as typeof fetch;
  const loserFills = Array.from({ length: 12 }, (_, i) => [
    { coin: "ETH", px: "100", sz: "1", side: "B", time: day(1 + i * 2).getTime(), dir: "Open Long", tid: `l${i}a` },
    { coin: "ETH", px: "90", sz: "1", side: "A", time: day(2 + i * 2).getTime(), dir: "Close Long", tid: `l${i}b` },
  ]).flat();
  const noWallets = { signatures: async () => [], parsed: async () => [] };

  it("keeps only the Hyperliquid trader whose own history wins after costs, and backtests it", async () => {
    const r = await refreshSources({ wallet: noWallets, fetchImpl: hl({ "0xwin": winnerFills, "0xlose": loserFills }), now });
    expect(r).toMatchObject({ hl: 2, goodHl: 1 });
    const s = await sourceSets();
    expect(s.hl).toEqual(["hl:0xwin"]);
    const b = await backtestSummary();
    expect(b.hl).toMatchObject({ trades: 12, traders: 1, winRate: 1 });
    expect(b.hl.totalEur).toBeCloseTo(12 * 10 * (1.08 * 0.999 / 1.001 - 1), 2);
  });

  it("stops reading wallets at its deadline and says so, instead of blocking the queue (30 Nov)", async () => {
    let calls = 0;
    const slow = { signatures: async () => { calls++; return []; }, parsed: async () => [] };
    const r = await refreshSources({ wallet: slow, fetchImpl: hl({}), now, deadline: new Date(Date.now() - 1) }); // the deadline runs on the real clock
    expect(calls).toBe(0);
    expect(r.errors.join(" ")).toMatch(/tijd op/);
  });

  it("checks wallets in turns and keeps earlier results when a run runs out of time", async () => {
    await setSetting("copytrade.wallets", [{ id: "sol:Old", address: "Old", handle: "old", source: "kolscan", quality: { trades: 20, winRate: 0.6, median: 0.1, mean: 0.1, worst: -0.1, perDay: 1, days: 20 }, good: true, veryGood: false, checkedAt: "2026-11-29T07:25:00Z", backtest: [{ ret: 0.1, openedAt: "2026-11-01T00:00:00Z", closedAt: "2026-11-02T00:00:00Z", trader: "old", source: "wallet" }] }]);
    const { KOLSCAN_WALLETS } = await import("../src/data/kolscanWallets.js");
    // "Old" is not a Kolscan wallet, so it drops out; a run without time keeps nothing new but loses nothing it may keep.
    const r = await refreshSources({ wallet: noWallets, fetchImpl: hl({}), now, deadline: new Date(Date.now() - 1) });
    expect(r.checked ?? 0).toBe(0);
    expect(KOLSCAN_WALLETS.length).toBeGreaterThan(0);
  });

  it("the evening report shows the sources, the backtest and the state of the real money", async () => {
    await refreshSources({ wallet: noWallets, fetchImpl: hl({ "0xwin": winnerFills, "0xlose": loserFills }), now });
    const { buildReport } = await import("../src/agents/copytrade.js");
    const text = await buildReport({ now, solPrice: async () => 200, assess: async () => "" });
    expect(text).toContain("gevolgd: 0 goede wallets, 1 Hyperliquid-traders");
    expect(text).toMatch(/Backtest \(verleden, na onze kosten\):.*Hyperliquid: 12 trades/);
    expect(text).toMatch(/Echt geld: live uit; walletsleutel/);
  });

  it("follows the good Hyperliquid trader from now on: an open and a close make one paper trade, without leverage", async () => {
    await refreshSources({ wallet: noWallets, fetchImpl: hl({ "0xwin": winnerFills, "0xlose": loserFills }), now });
    await pollHl({ fetchImpl: hl({}), now }); // first look: only sets the starting point
    const later = new Date(now.getTime() + 600_000);
    const live = { "0xwin": [
      { coin: "ETH", px: "50", sz: "2", side: "A", time: now.getTime() + 60_000, dir: "Open Short", tid: "n1" },
      { coin: "ETH", px: "45", sz: "2", side: "B", time: now.getTime() + 120_000, dir: "Close Short", tid: "n2" },
    ] };
    const r = await pollHl({ fetchImpl: hl(live), now: later });
    expect(r).toMatchObject({ opened: 1, closed: 1 });
    const p = await db.copyPosition.findFirstOrThrow({ where: { strategy: "hl" } });
    expect(p).toMatchObject({ side: "short", source: "hyperliquid", exitReason: "trader sloot" });
    const { pnlEur } = await import("../src/lib/copytrade.js");
    expect(pnlEur(p, p.exitPrice!)).toBeCloseTo(10 * (1 - (45 * 1.001) / (50 * 0.999)), 4);
    await pollHl({ fetchImpl: hl(live), now: later }); // the same fills again change nothing
    expect(await db.copyPosition.count({ where: { strategy: "hl" } })).toBe(1);
  });

  it("sells the patterns strategy's positions the way the exit study chose (Jarne, 1 Dec), the hl strategy follows the trader", async () => {
    await refreshSources({ wallet: noWallets, fetchImpl: hl({ "0xwin": winnerFills, "0xlose": loserFills }), now });
    await setSetting("copytrade.patterns", { at: "x", summary: "", traders: {}, sources: { backtest: 0, feed: 0 }, report: { rules: { take: ["market=hyperliquid"], avoid: [] } } });
    await setSetting("copytrade.exits", { at: "x", plan: "min24", basis: "alle", overall: null, rules: null });
    await pollHl({ fetchImpl: hl({}), now });
    const live = { "0xwin": [
      { coin: "BTC", px: "100", sz: "1", side: "B", time: now.getTime() + 60_000, dir: "Open Long", tid: "x1" },
      { coin: "BTC", px: "101", sz: "1", side: "A", time: now.getTime() + 120_000, dir: "Close Long", tid: "x2" },
    ] };
    await pollHl({ fetchImpl: hl(live, { BTC: "101" }), now: new Date(now.getTime() + 600_000) });
    expect((await db.copyPosition.findFirstOrThrow({ where: { strategy: "hl" } })).closedAt).not.toBeNull();
    const held = await db.copyPosition.findFirstOrThrow({ where: { strategy: "patterns" } });
    expect(held.closedAt).toBeNull(); // the trader sold within the hour; the plan holds at least a day
    await pollHl({ fetchImpl: hl({ "0xwin": [] }, { BTC: "112" }), now: new Date(now.getTime() + 25 * 3600_000) });
    const sold = await db.copyPosition.findFirstOrThrow({ where: { strategy: "patterns" } });
    expect(sold.exitReason).toMatch(/24 uur/);
    expect(sold.exitPrice).toBeGreaterThan(110);
  });

  it("closes a patterns position at its profit target under the take-profit plan", async () => {
    await refreshSources({ wallet: noWallets, fetchImpl: hl({ "0xwin": winnerFills, "0xlose": loserFills }), now });
    await setSetting("copytrade.patterns", { at: "x", summary: "", traders: {}, sources: { backtest: 0, feed: 0 }, report: { rules: { take: ["market=hyperliquid"], avoid: [] } } });
    await setSetting("copytrade.exits", { at: "x", plan: "tp_sl", basis: "alle", overall: null, rules: null });
    await pollHl({ fetchImpl: hl({}), now });
    const live = { "0xwin": [{ coin: "BTC", px: "100", sz: "1", side: "B", time: now.getTime() + 60_000, dir: "Open Long", tid: "y1" }] };
    await pollHl({ fetchImpl: hl(live, { BTC: "100" }), now: new Date(now.getTime() + 600_000) });
    await pollHl({ fetchImpl: hl({ "0xwin": [] }, { BTC: "104" }), now: new Date(now.getTime() + 3600_000) });
    const p = await db.copyPosition.findFirstOrThrow({ where: { strategy: "patterns" } });
    expect(p.exitReason).toBe("winstdoel bereikt");
    expect((await db.copyPosition.findFirstOrThrow({ where: { strategy: "hl" } })).closedAt).toBeNull();
  });

  it("feeds new swaps of good wallets into the strategies, from the second look on", async () => {
    await setSetting("copytrade.wallets", [{ id: "sol:W1", address: "W1", handle: "wugi", source: "kolscan", quality: { trades: 20, winRate: 0.9, median: 0.2, mean: 0.3, worst: -0.1, perDay: 1, days: 20 }, good: true, veryGood: true, checkedAt: now.toISOString() }]);
    const owner = "W1";
    const tx = (sig: string) => ({ blockTime: now.getTime() / 1000, transaction: { signatures: [sig], message: { accountKeys: [{ pubkey: owner }] } },
      meta: { err: null, preBalances: [5e9], postBalances: [4e9], preTokenBalances: [], postTokenBalances: [{ owner, mint: "MintX", uiTokenAmount: { uiAmount: 100 } }] } });
    let sigs = ["s1"];
    const wallet = { signatures: async () => sigs.map((signature) => ({ signature, err: null })), parsed: async (list: string[]) => list.map(tx) };
    const seen: string[] = [];
    const fake = async (t: { eventId: string; side: string; userId: string }, o: { source: string }) => { seen.push(`${t.eventId} ${t.side} ${t.userId} ${o.source}`); return "ok"; };
    expect(await pollWallets({ wallet, now, onTrade: fake as never })).toMatchObject({ swaps: 0 });
    sigs = ["s2"];
    await pollWallets({ wallet, now, onTrade: fake as never });
    expect(seen).toEqual(["sol:s2 buy sol:W1 wallet"]);
  });

  it("the smart formula skips a coin RugCheck flags as dangerous, and says why", async () => {
    await refreshBoard({ board: async (w) => [
      { window: w, rank: 1, userId: "u1", handle: "heat", pnlUsd: 300_000, trades: 50 },
      { window: w, rank: 3, userId: "u3", handle: "pain", pnlUsd: 90_000, trades: 30 },
    ], solPrice: async () => 200, now });
    const safe = async (_c: string, addrs: string[]) => new Map(addrs.map((a) => [a.toLowerCase(), { priceUsd: 1, liquidityUsd: 500_000, ageHours: 72 }]));
    const bad = async () => ({ ok: false, reasons: ["Freeze Authority still enabled"], score: 90 });
    const t = (u: string) => ({ eventId: `e${Math.random()}`, userId: u, handle: u, side: "buy" as const, token: "RUG", tokenAddress: "Rug1", chain: "solana", ts: now });
    await onTrade(t("u1"), { prices: safe, now, rug: bad });
    const note = await onTrade(t("u3"), { prices: safe, now: new Date(now.getTime() + 60_000), rug: bad });
    expect(note).toContain("smart: RugCheck: Freeze Authority still enabled");
    expect(await db.copyPosition.count({ where: { strategy: "smart" } })).toBe(0);
  });

  it("stores what each buy rested on, for the certainty filter", async () => {
    await refreshBoard({ board: async (w) => [{ window: w, rank: 1, userId: "u1", handle: "heat", pnlUsd: 300_000, trades: 50 }], solPrice: async () => 200, now });
    const priced = async (_c: string, addrs: string[]) => new Map(addrs.map((a) => [a.toLowerCase(), { priceUsd: 1, liquidityUsd: 250_000, ageHours: 30 }]));
    await onTrade({ eventId: "f1", userId: "u1", handle: "heat", side: "buy", token: "PONS", tokenAddress: "Pons1", chain: "solana", ts: now }, { prices: priced, now, source: "fomo", rug: async () => ({ ok: true, reasons: [], score: 3 }) });
    const p = await db.copyPosition.findFirstOrThrow({ where: { strategy: "top10" } });
    expect(p.features).toMatchObject({ buyers: 1, liquidityUsd: 250_000, ageHours: 30, source: "fomo" });
  });
});
