// The weekly scoreboard and Jarne's readiness rule (12 Dec): own decisions vs copy-everything vs BTC per ISO week in
// Prague time; ready after 3 completed weeks in a row better than BTC, told to Jarne once.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { MIN_WEEK_TRADES, btcReturn, isoWeek, pragueMidnight, readiness, weeklyScores } from "../src/lib/scoreboard.js";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe("scoreboard (pure)", () => {
  it("knows the ISO week in Prague time, from Monday midnight Prague", () => {
    const w = isoWeek(new Date("2026-12-12T10:00:00Z"));
    expect(w.key).toBe("2026-W50");
    expect(w.start.toISOString()).toBe("2026-12-06T23:00:00.000Z");
    expect(w.end.toISOString()).toBe("2026-12-13T23:00:00.000Z");
    // Sunday 23:30 UTC is already Monday in Prague.
    expect(isoWeek(new Date("2026-12-13T23:30:00Z")).key).toBe("2026-W51");
    expect(isoWeek(new Date("2027-01-01T12:00:00Z")).key).toBe("2026-W53");
    expect(pragueMidnight("2026-07-01").toISOString()).toBe("2026-06-30T22:00:00.000Z");
  });

  it("takes BTC's move over the week from the closes", () => {
    const p = [{ t: 0, c: 100 }, { t: 10, c: 110 }, { t: 20, c: 99 }];
    expect(btcReturn(p, new Date(5), new Date(25))).toBeCloseTo(-0.01, 6);
    expect(btcReturn(p, new Date(-5), new Date(25))).toBeNull();
  });

  const week = (n: number, day = 2) => new Date(Date.UTC(2026, 10, 2 + 7 * n + day, 12)); // weeks from Mon 2 Nov
  const trades = (n: number, ret: number, k = MIN_WEEK_TRADES) => Array.from({ length: k }, () => ({ closedAt: week(n), ret }));
  const btc = [0, 1, 2, 3, 4].map((n) => ({ t: week(n, 0).getTime() - 24 * 3600_000, c: 100 + n })); // BTC +1/week (Sunday noon)

  it("leaves out a mispriced result above 100x (22 Dec: one memecoin made copy-everything +808% for the week)", () => {
    const now = week(1, 3);
    const rows = weeklyScores([...trades(0, 0.02), { closedAt: week(0), ret: 4890 }], [...trades(0, -0.01, 9), { closedAt: week(0), ret: 4890 }], btc, now);
    expect(rows[0].copyAll).toMatchObject({ n: 9 });
    expect(rows[0].copyAll.ret).toBeCloseTo(-0.01, 6);
    expect(rows[0].brain).toMatchObject({ n: MIN_WEEK_TRADES });
    expect(rows[0].brain.ret).toBeCloseTo(0.02, 6);
  });

  it("is ready only after three completed weeks in a row better than BTC, with enough trades each", () => {
    const now = week(3, 3);
    const rows = weeklyScores([...trades(0, 0.05), ...trades(1, 0.03), ...trades(2, 0.02), ...trades(3, 0.5)], trades(0, -0.1, 20), btc, now);
    expect(rows.map((r) => r.key)).toEqual(["2026-W45", "2026-W46", "2026-W47", "2026-W48"]);
    expect(rows[0]).toMatchObject({ complete: true, beat: true, brain: { n: 5, wins: 5 }, copyAll: { n: 20 } });
    expect(rows[0].btc).toBeCloseTo(0.01, 6);
    expect(rows[3]).toMatchObject({ complete: false, beat: null });
    expect(readiness(rows)).toMatchObject({ streak: 3, ready: true });
    // A week with too few trades of its own breaks the streak, even if it "beat" BTC.
    const thin = weeklyScores([...trades(0, 0.05), ...trades(1, 0.03, MIN_WEEK_TRADES - 1), ...trades(2, 0.02)], [], btc, now);
    expect(readiness(thin)).toMatchObject({ streak: 1, ready: false });
    // Worse than BTC in the middle week.
    const lost = weeklyScores([...trades(0, 0.05), ...trades(1, 0.001), ...trades(2, 0.02)], [], btc, now);
    expect(readiness(lost)).toMatchObject({ streak: 1, ready: false });
  });
});

describe.skipIf(!url)("scoreboard run", async () => {
  const { db } = await import("../src/db.js");
  const { syncAgents } = await import("../src/agents/index.js");
  const { runScoreboard, loadScoreboard } = await import("../src/agents/learnerScoreboard.js");
  const reset = async () => {
    await db.copyPosition.deleteMany({ where: { strategy: "brain" } });
    await db.journalEntry.deleteMany();
    await db.cryptoCandle.deleteMany({ where: { product: "BTC-EUR", day: { gte: "2026-10-25", lte: "2026-12-31" } } });
    await db.setting.deleteMany({ where: { key: { in: ["learner.scoreboard", "learner.readyNotified", "learner.activity", "copytrade.context"] } } });
  };
  beforeEach(async () => { await syncAgents(); await reset(); });
  afterAll(reset);

  it("tells Jarne once, with the numbers, when the own decisions beat BTC three weeks in a row", async () => {
    // BTC flat: 100 every day.
    for (let d = 0; d < 40; d++) {
      const day = new Date(Date.UTC(2026, 9, 30) + d * 86_400_000).toISOString().slice(0, 10);
      await db.cryptoCandle.create({ data: { product: "BTC-EUR", day, open: 100, high: 100, low: 100, close: 100 + d * 0.01, volume: 1 } });
    }
    for (let w = 0; w < 3; w++) for (let i = 0; i < 6; i++) {
      const closedAt = new Date(Date.UTC(2026, 10, 3 + 7 * w, 12));
      await db.copyPosition.create({ data: { strategy: "brain", userId: "u", handle: "h", token: "T", tokenAddress: "T", chain: "hyperliquid", entryPrice: 100, exitPrice: 104, openedAt: closedAt, closedAt, side: "long" } });
    }
    const sent: string[] = [];
    const now = new Date("2026-11-24T12:00:00Z");
    const r = await runScoreboard({ now, send: async (t) => { sent.push(t); } });
    expect(r).toMatchObject({ ready: true, streak: 3, notified: true });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatch(/3 weken op rij beter dan BTC/);
    expect(sent[0]).toMatch(/klaar voor de €100 — jij beslist/i);
    await runScoreboard({ now: new Date(now.getTime() + 86_400_000), send: async (t) => { sent.push(t); } });
    expect(sent).toHaveLength(1);
    const s = (await loadScoreboard())!;
    expect(s.weeks.filter((w) => w.beat)).toHaveLength(3);
    expect(s.notifiedAt).not.toBeNull();
  });
});
