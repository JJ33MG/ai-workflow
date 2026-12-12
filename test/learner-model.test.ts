// The learning trader's own judgment (Jarne, 12 Dec): an explainable model trained walk-forward on the journal, a score
// 0-100 per signal with a one-line reason, and a paper strategy "brain" that follows only its "enter".
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { ENTER_AT, MIN_TRAIN, auc, buildModel, judge, predict, trainLogistic } from "../src/lib/learnerModel.js";
import { makeSamples } from "./learnerSamples.js";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe("model (pure)", () => {
  it("learns that a feature value wins more often and ranks unseen trades better than chance", () => {
    const m = buildModel(makeSamples(800, 11));
    expect(m.ready).toBe(true);
    expect(m.w["vorm=goed"]).toBeGreaterThan(m.w["vorm=gemiddeld"] ?? 0);
    expect(m.test!.n).toBe(160);
    expect(m.test!.auc!).toBeGreaterThan(0.6);
    expect(m.test!.enterMean!).toBeGreaterThan(m.test!.baseMean);
    expect(predict(m, { market: "hyperliquid", vorm: "goed" })).toBeGreaterThan(predict(m, { market: "hyperliquid", vorm: "gemiddeld" }));
  });

  it("never uses what is only known afterwards", () => {
    const s = makeSamples(300, 2).map((x) => ({ ...x, f: { ...x.f, hold: x.ret > 0 ? "1-24u" : "<10m" } }));
    expect(Object.keys(trainLogistic(s).w).some((k) => k.startsWith("hold="))).toBe(false);
  });

  it("does not judge before it has enough trades", () => {
    const m = buildModel(makeSamples(MIN_TRAIN - 1));
    expect(m.ready).toBe(false);
    expect(judge(m, [], { market: "hyperliquid" })).toMatchObject({ decision: "doubt", score: 50 });
    expect(judge(null, [], {}).reason).toMatch(/te weinig/);
  });

  it("scores 0-100 with a one-line reason, and lessons that hold add or subtract points", () => {
    const m = buildModel(makeSamples(800, 11));
    const good = judge(m, [], { market: "hyperliquid", vorm: "goed" });
    const bad = judge(m, [], { market: "hyperliquid", vorm: "gemiddeld" });
    expect(good.score).toBeGreaterThan(bad.score);
    expect(good.reason).toMatch(/trader in goede vorm/);
    const withLesson = judge(m, [{ key: "market=hyperliquid&vorm=goed", direction: "win", winRate: 0.75, baseWinRate: 0.5 }], { market: "hyperliquid", vorm: "goed" });
    expect(withLesson.score).toBe(Math.min(100, good.score + 10));
    expect(withLesson.lessons).toEqual(["market=hyperliquid&vorm=goed"]);
    expect(withLesson.reason).toMatch(/les: /);
    expect(withLesson.decision).toBe(withLesson.score >= ENTER_AT ? "enter" : withLesson.score < 45 ? "skip" : "doubt");
  });

  it("measures the area under the curve", () => {
    expect(auc([0.1, 0.2, 0.8, 0.9], [0, 0, 1, 1])).toBe(1);
    expect(auc([0.9, 0.8, 0.2, 0.1], [0, 0, 1, 1])).toBe(0);
    expect(auc([0.5, 0.5], [0, 1])).toBe(0.5);
    expect(auc([0.5], [1])).toBeNull();
  });
});

describe.skipIf(!url)("own decisions on paper", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const { syncAgents } = await import("../src/agents/index.js");
  const { onTrade } = await import("../src/agents/copytrade.js");
  const { retrain, loadModel } = await import("../src/agents/learnerBrain.js");
  const { resetJournalCache } = await import("../src/agents/learnerJournal.js");
  const TOK = "BrnTok";
  const reset = async () => {
    await db.journalEntry.deleteMany();
    await db.lesson.deleteMany();
    await db.copyPosition.deleteMany({ where: { tokenAddress: TOK } });
    await db.copyAlert.deleteMany({ where: { tokenAddress: TOK } });
    await db.setting.deleteMany({ where: { key: { startsWith: "learner." } } });
    resetJournalCache();
  };
  beforeEach(async () => { await syncAgents(); await reset(); });
  afterAll(reset);

  const prices = (p: number, liq = 2_000_000) => async (_c: string, a: string[]) => new Map(a.map((x) => [x.toLowerCase(), { priceUsd: p, liquidityUsd: liq, ageHours: 500 }]));
  const trade = (id: string, side: "buy" | "sell") => ({ eventId: id, userId: "b1", handle: "h", side, token: "BRN", tokenAddress: TOK, chain: "solana", ts: new Date() });
  const ok = async () => ({ ok: true, reasons: [], score: 1 });

  it("trains walk-forward on the journal and keeps its numbers", async () => {
    const at = new Date("2026-12-12T12:00:00Z");
    await db.journalEntry.createMany({ data: makeSamples(400, 4).map((s, i) => ({
      key: `hist:t${i}`, domain: "trade", kind: "history", market: "hyperliquid", symbol: "BTC", trader: s.trader, at: s.openedAt, closedAt: s.closedAt, ret: s.ret, features: s.f,
    })) });
    const r = await retrain({ now: at, backfill: false });
    expect(r).toMatchObject({ n: 400, ready: true });
    const m = (await loadModel())!;
    expect(m.test!.n).toBe(80);
    expect(r.lessons.holding).toBeGreaterThanOrEqual(0);
    const log = await db.log.findFirstOrThrow({ where: { agentId: "learner" }, orderBy: { createdAt: "desc" } });
    expect(log.message).toMatch(/Model opnieuw getraind op 400 gesloten trades/);
  });

  it("buys on paper only what it judges 'enter', and sells with the trader", async () => {
    const at = new Date("2026-12-12T12:00:00Z");
    // A model that likes big liquid Solana coins and dislikes the rest.
    await setSetting("learner.model", { at: at.toISOString(), n: 500, ready: true, bias: -1, w: { "liq=>1M": 3 }, test: null, from: null, to: null });
    const note = await onTrade(trade("bb1", "buy"), { prices: prices(1), now: at, live: null, rug: ok });
    expect(note).toMatch(/brein: gekocht/);
    const e = await db.journalEntry.findUniqueOrThrow({ where: { key: "sig:bb1" } });
    expect(e).toMatchObject({ decision: "enter" });
    expect(e.score).toBeGreaterThanOrEqual(ENTER_AT);
    expect(e.reason).toMatch(/instappen \(\d+\): liquiditeit boven \$1M \+\d+/);
    const p = await db.copyPosition.findFirstOrThrow({ where: { strategy: "brain", tokenAddress: TOK } });
    expect(p.entryPrice).toBeCloseTo(1.03, 6);
    // A small coin: skipped, nothing bought.
    await onTrade({ ...trade("bb2", "buy"), userId: "b2" }, { prices: prices(1, 10_000), now: at, live: null, rug: ok });
    expect((await db.journalEntry.findUniqueOrThrow({ where: { key: "sig:bb2" } })).decision).toBe("skip");
    expect(await db.copyPosition.count({ where: { strategy: "brain" } })).toBe(1);
    // The trader sells: the brain's position closes with him, the journal gets the result.
    await onTrade(trade("bb3", "sell"), { prices: prices(1.2), now: new Date(at.getTime() + 3600_000), live: null });
    expect((await db.copyPosition.findFirstOrThrow({ where: { strategy: "brain" } })).exitReason).toBe("trader verkocht");
    expect((await db.journalEntry.findUniqueOrThrow({ where: { key: "sig:bb1" } })).ret).toBeCloseTo((1.2 * 0.97) / 1.03 - 1, 6);
  });

  it("does not buy a Solana coin RugCheck warns about", async () => {
    await setSetting("learner.model", { at: "x", n: 500, ready: true, bias: 2, w: {}, test: null, from: null, to: null });
    const note = await onTrade(trade("bb4", "buy"), { prices: prices(1), now: new Date(), live: null, rug: async () => ({ ok: false, reasons: ["mint niet vergrendeld"], score: 9000 }) });
    expect(note).toMatch(/brein: niet, RugCheck/);
    expect(await db.copyPosition.count({ where: { strategy: "brain" } })).toBe(0);
    expect((await db.journalEntry.findUniqueOrThrow({ where: { key: "sig:bb4" } })).decision).toBe("skip");
  });
});
