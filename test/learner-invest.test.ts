// Investing the learning way (Jarne, 12 Dec): every daily crypto and stock call in the journal, reviewed after 1 and 4
// weeks against BTC or a world ETF, with lessons per domain in the same store.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { adviceRight, adviceScorecard, benchFor, closeAtOrAfter, coinFeatures, cryptoAdvice, stockAdvice, stockFeatures } from "../src/lib/advice.js";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const coin = (o: Partial<Parameters<typeof cryptoAdvice>[0]> = {}) => ({ product: "ETH-EUR", base: "ETH", close: 100, score: 70, aboveMa200: true, r90: 0.3, rsBtc30: 0.1, fromHigh1y: -0.05, vol30: 0.6, ...o });
const stock = (score: number) => ({ symbol: "ABC", name: "ABC Corp", region: "VS" as const, score, risks: [], f: { growth: 0.3 }, m: { aboveMa200: true, r3m: 0.15, price: 50 } });

describe("advice (pure)", () => {
  it("calls buy gradually only when strong and above the 200-day trend, not when weak or below it", () => {
    expect(cryptoAdvice(coin())).toBe("kopen");
    expect(cryptoAdvice(coin({ aboveMa200: false }))).toBe("niet");
    expect(cryptoAdvice(coin({ score: 30 }))).toBe("niet");
    expect(cryptoAdvice(coin({ score: 50 }))).toBe("wachten");
    expect(cryptoAdvice(coin({ score: null }))).toBeNull();
    expect(stockAdvice(stock(60))).toBe("kopen");
    expect(stockAdvice(stock(40))).toBe("wachten");
    expect(stockAdvice(stock(20))).toBe("niet");
  });

  it("describes a call by features the lessons can use", () => {
    expect(coinFeatures(coin(), "kopen", { stemming: "angst" })).toEqual({ market: "crypto", advies: "kopen", score: "hoog", trend: "boven", mom: "sterk", rs: "sterker", top: "dichtbij", schommel: "normaal", stemming: "angst" });
    expect(stockFeatures(stock(60), "kopen")).toEqual({ market: "VS", regio: "VS", advies: "kopen", score: "hoog", trend: "boven", mom: "sterk", risico: "geen", groei: "snel" });
    expect(benchFor("Europa")).toBe("VWCE.DE");
  });

  it("finds the first close at or after a moment, and judges calls against the benchmark", () => {
    const s = { t: [0, 86_400_000, 2 * 86_400_000], close: [1, 2, 3] };
    expect(closeAtOrAfter(s, 1)).toBe(2);
    expect(closeAtOrAfter(s, 3 * 86_400_000)).toBeNull();
    expect(adviceRight("kopen", 0.02)).toBe(true);
    expect(adviceRight("niet", 0.02)).toBe(false);
    expect(adviceRight("wachten", 0.02)).toBeNull();
    const card = adviceScorecard([{ decision: "kopen", outcome: { ret1w: 0.1, bench1w: 0.05 } }, { decision: "kopen", outcome: { ret1w: -0.1, bench1w: 0 } }, { decision: "niet", outcome: { ret1w: -0.1, bench1w: 0 } }]);
    expect(card.find((c) => c.advice === "kopen" && c.horizon === "1w")).toMatchObject({ n: 2, right: 0.5 });
    expect(card.find((c) => c.advice === "niet" && c.horizon === "1w")).toMatchObject({ n: 1, right: 1 });
    expect(card.find((c) => c.advice === "kopen" && c.horizon === "4w")).toMatchObject({ n: 0, right: null });
  });
});

describe.skipIf(!url)("advice journal and review", async () => {
  const { db } = await import("../src/db.js");
  const { syncAgents } = await import("../src/agents/index.js");
  const { logCryptoAdvice, logStockAdvice, reviewAdvice, adviceOverview } = await import("../src/agents/learnerInvest.js");
  const reset = async () => {
    await db.journalEntry.deleteMany();
    await db.lesson.deleteMany();
    await db.cryptoCandle.deleteMany({ where: { product: { in: ["ETH-EUR", "BTC-EUR"] }, day: { gte: "2026-11-01", lte: "2026-12-31" } } });
    await db.setting.deleteMany({ where: { key: { in: ["learner.activity", "copytrade.context"] } } });
  };
  beforeEach(async () => { await syncAgents(); await reset(); });
  afterAll(reset);

  it("logs every coin's call once a day (not BTC itself) and reviews it after 1 and 4 weeks against BTC", async () => {
    const at = new Date("2026-11-02T07:13:00Z");
    const snap = { day: "2026-11-02", candleDay: "2026-11-01", at: at.toISOString(), top5: [], portfolio: null,
      coins: [{ ...coin(), r1: 0, r7: 0, r30: 0, vsMa50: 0, vsMa200: 0, ma50AboveMa200: true }, { ...coin({ product: "BTC-EUR", base: "BTC", close: 1000 }), r1: 0, r7: 0, r30: 0, vsMa50: 0, vsMa200: 0, ma50AboveMa200: true }] };
    expect(await logCryptoAdvice(snap as never, at)).toEqual({ logged: 1 });
    expect(await logCryptoAdvice(snap as never, at)).toEqual({ logged: 0 });
    const e = await db.journalEntry.findFirstOrThrow({ where: { domain: "crypto" } });
    expect(e).toMatchObject({ kind: "advice", symbol: "ETH-EUR", decision: "kopen", entryPrice: 100 });
    // A week later ETH +10%, BTC +4%; four weeks later ETH −5%, BTC +2%.
    const candle = (product: string, day: string, close: number) => db.cryptoCandle.create({ data: { product, day, open: close, high: close, low: close, close, volume: 1 } });
    await candle("ETH-EUR", "2026-11-08", 110); await candle("BTC-EUR", "2026-11-08", 1040);
    await candle("ETH-EUR", "2026-11-29", 95); await candle("BTC-EUR", "2026-11-29", 1020);
    const r1 = await reviewAdvice({ now: new Date("2026-11-10T08:41:00Z") });
    expect(r1).toMatchObject({ reviewed1w: 1, reviewed4w: 0 });
    const w = await db.journalEntry.findFirstOrThrow({ where: { domain: "crypto" } });
    expect(w.ret).toBeCloseTo(0.1 - 0.04, 6);
    expect(w.closedAt).not.toBeNull();
    const r4 = await reviewAdvice({ now: new Date("2026-12-01T08:41:00Z") });
    expect(r4).toMatchObject({ reviewed1w: 0, reviewed4w: 1 });
    const m = await db.journalEntry.findFirstOrThrow({ where: { domain: "crypto" } });
    expect(m.outcome).toMatchObject({ ret4w: expect.closeTo(-0.05, 6), bench4w: expect.closeTo(0.02, 6) });
    expect(m.ret).toBeCloseTo(0.06, 6); // the lessons keep learning from the 1-week result
    const [c] = await adviceOverview();
    expect(c.card.find((x) => x.advice === "kopen" && x.horizon === "4w")).toMatchObject({ n: 1, right: 0 });
  });

  it("logs the radar's companies with the world ETF of that day and reviews them with later prices", async () => {
    const at = new Date("2026-11-02T17:07:00Z");
    const day = 86_400_000;
    const chart = async (sym: string) => sym === "URTH"
      ? { t: [at.getTime() - day, at.getTime() + 8 * day], close: [100, 101], currency: "USD" }
      : { t: [at.getTime() - day, at.getTime() + 8 * day], close: [50, 45], currency: "USD" };
    expect(await logStockAdvice([stock(60), { ...stock(20), symbol: "XYZ" }], at, chart)).toEqual({ logged: 2 });
    const e = await db.journalEntry.findUniqueOrThrow({ where: { key: "adv:stock:2026-11-02:ABC" } });
    expect(e).toMatchObject({ domain: "stock", market: "VS", decision: "kopen", entryPrice: 50 });
    expect(e.info).toMatchObject({ bench: "URTH", benchEntry: 101 });
    await reviewAdvice({ now: new Date(at.getTime() + 9 * day), chart });
    const r = await db.journalEntry.findUniqueOrThrow({ where: { key: "adv:stock:2026-11-02:XYZ" } });
    expect(r.ret).toBeCloseTo(45 / 50 - 1 - (101 / 101 - 1), 6);
    const log = await db.log.findFirstOrThrow({ where: { agentId: "learner" }, orderBy: { createdAt: "desc" } });
    expect(log.message).toMatch(/Adviezen nagekeken: 2 na 1 week/);
  });
});
