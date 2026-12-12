// The learning trader's lessons (Jarne, 12 Dec): kept only when they hold on later trades they were not found on.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { Sample } from "../src/lib/copytradePatterns.js";
import { condKey, fits, knownValues, lessonLabel, patternCandidates, testLesson, validConditions } from "../src/lib/lessons.js";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

/** Deterministic noise. */
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
}
const T0 = Date.UTC(2026, 9, 1);
/** Hyperliquid trades every 2 hours: in good form a trader wins 75% (+4%), else 40% (−1%). `flipAt`: after it, good form loses. */
export function makeSamples(n: number, seed = 1, flipAt = Infinity): Sample[] {
  const r = rng(seed);
  return Array.from({ length: n }, (_, i) => {
    const openedAt = new Date(T0 + i * 2 * 3600_000);
    const good = r() < 0.4;
    const flipped = i >= flipAt;
    const win = r() < (good && !flipped ? 0.75 : good ? 0.2 : 0.4);
    const ret = win ? 0.04 + r() * 0.02 : -0.03 - r() * 0.02;
    return { ret, openedAt, closedAt: new Date(openedAt.getTime() + 3600_000), trader: `t${i % 7}`, f: { market: "hyperliquid", vorm: good ? "goed" : "gemiddeld", hour: r() < 0.5 ? "nacht" : "middag", side: r() < 0.5 ? "long" : "short" } };
  });
}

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
