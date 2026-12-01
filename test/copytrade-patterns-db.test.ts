// The pattern study against a real PostgreSQL (skipped without TEST_DATABASE_URL): closed trades in, confirmed
// patterns out, and the "patterns" strategy buys only a trade in a confirmed winning pattern.
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("copy-trade patterns", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const { onTrade } = await import("../src/agents/copytrade.js");
  const { runPatterns, storedPatterns } = await import("../src/agents/copytradePatterns.js");
  const TOK = "PatTok";

  // 240 backtest trades on Hyperliquid: shorts win steadily, longs on small coins lose.
  const backtest = Array.from({ length: 240 }, (_, i) => {
    const opened = new Date(Date.UTC(2026, 9, 1) + i * 5 * 3600_000);
    const short = i % 2 === 0;
    return { ret: short ? (i % 10 === 0 ? -0.02 : 0.04) : -0.05, openedAt: opened.toISOString(), closedAt: new Date(opened.getTime() + 3 * 3600_000).toISOString(),
             trader: `hl ${i % 4}`, source: "hyperliquid", coin: short ? "BTC" : "PEPE", side: short ? "short" : "long" };
  });
  const reset = async () => {
    await db.setting.deleteMany({ where: { key: { in: ["copytrade.patterns", "copytrade.backtest", "copytrade.ruleHistory"] } } });
    await db.copyPosition.deleteMany({ where: { tokenAddress: TOK } });
    await db.copyAlert.deleteMany({ where: { tokenAddress: TOK } });
  };
  beforeEach(reset);
  afterAll(reset);

  it("finds the winning and losing patterns in the closed trades and explains them", async () => {
    await setSetting("copytrade.backtest", { at: new Date().toISOString(), trades: backtest });
    const r = await runPatterns({ explain: async () => "Shorts op grote coins werken." });
    expect(r.enough).toBe(true);
    expect(r.take).toBeGreaterThan(0);
    const s = (await storedPatterns())!;
    expect(s.summary).toBe("Shorts op grote coins werken.");
    expect(s.report.rules.take).toContain("market=hyperliquid&side=short");
    expect(s.report.rules.avoid).toContain("market=hyperliquid&side=long");
    expect(s.sources.backtest).toBe(240);
  });

  it("remembers every rule and re-checks it on the next run, with the paper trades taken under it (Jarne, 1 Dec)", async () => {
    await setSetting("copytrade.backtest", { at: new Date().toISOString(), trades: backtest });
    const first = await runPatterns({ explain: async () => "x" });
    expect(first.changes.new).toContain("market=hyperliquid&side=short");
    await db.copyPosition.create({ data: { strategy: "patterns", userId: "u", handle: "h", token: "BTC", tokenAddress: TOK, chain: "hyperliquid", entryPrice: 100,
      exitPrice: 110, closedAt: new Date(), side: "long", features: { matched: ["market=hyperliquid&side=short"] } } });
    const second = await runPatterns({ explain: async () => "x" });
    expect(second.changes.new).not.toContain("market=hyperliquid&side=short");
    const h = (await storedPatterns())!.history!["market=hyperliquid&side=short"];
    expect(h).toMatchObject({ active: true, runs: 2, heldRuns: 2 });
    expect(h.paper?.n).toBe(1);
  });

  it("the patterns strategy buys only in a confirmed winning pattern and never in a losing one", async () => {
    await setSetting("copytrade.patterns", { at: "x", summary: "", traders: {}, sources: { backtest: 0, feed: 0 },
      report: { rules: { take: ["liq=>1M"], avoid: ["age=<1u"] } } });
    const prices = (age: number) => async (_c: string, a: string[]) => new Map(a.map((x) => [x.toLowerCase(), { priceUsd: 1, liquidityUsd: 2_000_000, ageHours: age }]));
    const ok = async () => ({ ok: true, reasons: [], score: 1 });
    const t = (id: string) => ({ eventId: id, userId: "nobody", handle: "x", side: "buy" as const, token: "PAT", tokenAddress: TOK, chain: "solana", ts: new Date() });
    const young = await onTrade(t("p1"), { prices: prices(0.2), now: new Date(), live: null, rug: ok });
    expect(young).toMatch(/verliespatroon/);
    expect(await db.copyPosition.count({ where: { strategy: "patterns", tokenAddress: TOK } })).toBe(0);
    const old = await onTrade(t("p2"), { prices: prices(100), now: new Date(), live: null, rug: ok });
    expect(old).toMatch(/patronen: gekocht/);
    const p = await db.copyPosition.findFirst({ where: { strategy: "patterns", tokenAddress: TOK } });
    expect((p?.features as { matched: string[] }).matched).toEqual(["liq=>1M"]);
    expect((await db.copyAlert.findUnique({ where: { eventId: "p2" } }))?.ageHours).toBe(100);
  });

  it("spends no real money until the pattern strategy has proven itself on paper", async () => {
    await setSetting("copytrade.patterns", { at: "x", summary: "", traders: {}, sources: { backtest: 0, feed: 0 },
      report: { rules: { take: ["liq=>1M"], avoid: [] } } });
    let bought = 0;
    const exec = { buy: async () => { bought++; throw new Error("mag niet"); } } as never;
    const prices = async (_c: string, a: string[]) => new Map(a.map((x) => [x.toLowerCase(), { priceUsd: 1, liquidityUsd: 2_000_000, ageHours: 100 }]));
    const r = await onTrade({ eventId: "p3", userId: "nobody", handle: "x", side: "buy", token: "PAT", tokenAddress: TOK, chain: "solana", ts: new Date() },
      { prices, now: new Date(), live: exec, rug: async () => ({ ok: true, reasons: [], score: 1 }) });
    expect(r).toMatch(/live: wacht tot de patronen-strategie zich op papier bewezen heeft/);
    expect(bought).toBe(0);
  });
});
