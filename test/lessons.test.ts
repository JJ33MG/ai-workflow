// The learning trader's lessons (Jarne, 12 Dec): kept only when they hold on later trades they were not found on.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { makeSamples } from "./learnerSamples.js";
import { condKey, fits, knownValues, lessonLabel, patternCandidates, testLesson, validConditions } from "../src/lib/lessons.js";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe("lessons (pure)", () => {
  it("keys and matches conditions", () => {
    expect(condKey([{ dim: "vorm", value: "goed" }, { dim: "market", value: "hyperliquid" }])).toBe("market=hyperliquid&vorm=goed");
    expect(fits({ market: "hyperliquid", vorm: "goed" }, "market=hyperliquid&vorm=goed")).toBe(true);
    expect(fits({ market: "hyperliquid" }, "market=hyperliquid&vorm=goed")).toBe(false);
    expect(lessonLabel("market=hyperliquid&src=wallet")).toBe("Hyperliquid + goede wallet");
  });

  it("keeps a real effect on unseen trades and not noise", () => {
    const s = makeSamples(700);
    const from = s[400].openedAt;
    const real = testLesson(s, "market=hyperliquid&vorm=goed", "win", from, 2.5);
    expect(real.enough).toBe(true);
    expect(real.holds).toBe(true);
    expect(real.verdict).toMatch(/houdt stand/);
    expect(real.trainN).toBeGreaterThan(50);
    const noise = testLesson(s, "hour=nacht&market=hyperliquid", "win", from, 2.5);
    expect(noise.holds).toBe(false);
  });

  it("never keeps a lesson that adds entries which lose money after costs or fall deeper than the market", () => {
    const T = Date.UTC(2026, 10, 1);
    const at = (i: number) => new Date(T + i * 3600_000);
    const mk = (i: number, ret: number, src: string) => ({ ret, openedAt: at(i), closedAt: at(i + 1), trader: "t", f: { market: "solana", src } });
    // Base: most trades lose big. The wallet trades win often but small, and lose big: better than the market, still a loss.
    const a = Array.from({ length: 200 }, (_, i) => (i % 5 === 0 ? mk(i, i % 25 === 0 ? -0.3 : 0.01, "wallet") : mk(i, i % 3 ? -0.2 : 0.05, "fomo")));
    const t = testLesson(a, "market=solana&src=wallet", "win", at(0), 2.5);
    expect(t.enough).toBe(true);
    expect(t.mean).toBeLessThan(0);
    expect(t.mean).toBeGreaterThan(t.baseMean);
    expect(t.holds).toBe(false);
    expect(t.verdict).toMatch(/na kosten/);
    // Wins often and earns, but all its losses come at once while the rest of the market rises: alone it falls deeper.
    const b = Array.from({ length: 200 }, (_, i) => {
      if (i % 5) return mk(i, i > 80 && i < 120 ? 0.02 : -0.001, "fomo");
      const k = i / 5;
      return mk(i, k >= 16 && k < 24 ? -0.15 : 0.05, "wallet");
    });
    const u = testLesson(b, "market=solana&src=wallet", "win", at(0), 2.5);
    expect(u.mean).toBeGreaterThan(0);
    expect(u.drawdown).toBeGreaterThan(u.baseDrawdown);
    expect(u.holds).toBe(false);
    expect(u.verdict).toMatch(/daling/);
    // A losing lesson only takes entries away: it is not held to this.
    const real = testLesson(makeSamples(700), "market=hyperliquid&vorm=goed", "win", makeSamples(700)[400].openedAt, 2.5);
    expect(real.holds).toBe(true);
  });

  it("waits while there are too few unseen trades", () => {
    const s = makeSamples(400);
    const t = testLesson(s, "market=hyperliquid&vorm=goed", "win", s[390].openedAt, 2.5);
    expect(t).toMatchObject({ enough: false, holds: false });
    expect(t.verdict).toMatch(/wacht op nieuwe trades/);
  });

  it("stops holding when the effect is gone in the newer trades", () => {
    const s = makeSamples(500, 3, 300);
    expect(testLesson(s, "market=hyperliquid&vorm=goed", "win", s[300].openedAt, 2.5).holds).toBe(false);
  });

  it("finds candidates on the older two thirds only", () => {
    const s = makeSamples(400);
    const c = patternCandidates(s);
    expect(c.some((x) => x.key.includes("vorm=goed") && x.direction === "win")).toBe(true);
    expect(c.every((x) => x.testFrom.getTime() === s[Math.floor(400 * 2 / 3)].openedAt.getTime())).toBe(true);
    expect(patternCandidates(s.slice(0, 50))).toEqual([]);
  });

  it("accepts proposed conditions only on known features and values", () => {
    const known = knownValues(makeSamples(50));
    expect(validConditions([{ dim: "vorm", value: "goed" }], known)).toEqual([{ dim: "vorm", value: "goed" }]);
    expect(validConditions([{ dim: "vorm", value: "super" }], known)).toBeNull();
    expect(validConditions([{ dim: "hold", value: "<10m" }], new Map([["hold", new Set(["<10m"])]]))).toBeNull();
    expect(validConditions([{ dim: "vorm", value: "goed" }, { dim: "vorm", value: "goed" }], known)).toBeNull();
  });
});

describe.skipIf(!url)("lesson store", async () => {
  const { db } = await import("../src/db.js");
  const { learnLessons, proposeLessons, testLessons } = await import("../src/agents/learnerLessons.js");
  const reset = () => db.lesson.deleteMany();
  beforeEach(reset);
  afterAll(reset);

  it("proposes candidates from the pattern search, keeps what holds on later trades, and drops it when it stops", async () => {
    const first = await learnLessons("trade", { samples: makeSamples(900, 5) });
    expect(first.proposed).toBeGreaterThan(0);
    expect(first.kept).toContain("market=hyperliquid&vorm=goed");
    const l = await db.lesson.findUniqueOrThrow({ where: { domain_key: { domain: "trade", key: "market=hyperliquid&vorm=goed" } } });
    expect(l).toMatchObject({ status: "kept", origin: "patroon", direction: "win", runs: 1, heldRuns: 1 });
    expect(l.n).toBeGreaterThanOrEqual(20);
    expect(l.keptAt).not.toBeNull();
    // Later the effect is gone: 900 more trades in which good form loses.
    const later = makeSamples(1800, 5, 900);
    const second = await testLessons("trade", later);
    expect(second.dropped).toContain("market=hyperliquid&vorm=goed");
    expect((await db.lesson.findUniqueOrThrow({ where: { id: l.id } })).status).toBe("dropped");
  });

  it("keeps a post-mortem candidate only once later trades confirm it", async () => {
    const s = makeSamples(400, 7);
    await proposeLessons("trade", [{ key: "market=hyperliquid&vorm=goed", direction: "win", testFrom: s[399].openedAt, why: "goede vorm wint" }], "post-mortem");
    const r = await testLessons("trade", s);
    expect(r.kept).toEqual([]);
    expect((await db.lesson.findFirstOrThrow()).status).toBe("candidate");
    // The same key proposed again keeps its own test start.
    await proposeLessons("trade", [{ key: "market=hyperliquid&vorm=goed", direction: "win", testFrom: new Date() }], "post-mortem");
    expect((await db.lesson.findFirstOrThrow()).testFrom.getTime()).toBe(s[399].openedAt.getTime());
  });
});
