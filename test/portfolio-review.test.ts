// The paper portfolio's own review (Jarne, 16 Dec): after BROK was bought five times in one second, the learning trader
// looks at its portfolio's decisions, not only single trades. It learns from mistakes without learning to take less
// risk (Jarne: "a big bet when it is very sure is fine; calculated risks"): a concentration is judged by whether it was a
// calculated bet, an accident (a system fault) or careless, and too-small bets on strong signals that came true count
// as mistakes too. Pure functions only (the nightly run is in portfolio-review-db.test.ts). Paper only.
import { describe, expect, it } from "vitest";
import { DEFAULT_VALUES, LEVER, limitsOf } from "../src/lib/levers.js";
import { CONVICTION_SCORE, DEFAULT_LIMITS, stakeFor } from "../src/lib/paperPortfolio.js";
import { type RvTrade, RISK_LESSON, reviewPortfolio, testRiskLesson } from "../src/lib/portfolioReview.js";
import { replay } from "../src/lib/leverReplay.js";

const NOW = new Date("2026-12-16T22:00:00Z");
const AT = new Date("2026-12-16T13:15:00.100Z");
let n = 0;
const tr = (o: Partial<RvTrade> & { symbol: string }): RvTrade => ({
  id: `p${++n}`, journalId: `j${n}`, label: o.symbol, side: "long", source: "fomo", stakeEur: 5, entryPx: 1, cost: 0.03, soldShare: 0, realizedEur: 0,
  lastPx: 1, closedAt: null, pnlEur: null, openedAt: AT, score: 70, features: {}, ...o,
});

/** Today's case: four positions open since the morning, then BROK five times within half a second (score 100), BROK falls. */
function todayCase() {
  const morning = new Date("2026-12-16T08:00:00Z");
  const before = [
    tr({ symbol: "AAA", openedAt: morning, stakeEur: 4, lastPx: 0.8 }),
    tr({ symbol: "BBB", openedAt: new Date(morning.getTime() + 60_000 * 30), stakeEur: 4, lastPx: 0.85 }),
    tr({ symbol: "CCC", openedAt: new Date(morning.getTime() + 60_000 * 90), stakeEur: 3, lastPx: 1.02 }),
    tr({ symbol: "DDD", openedAt: new Date(morning.getTime() + 60_000 * 150), stakeEur: 3, lastPx: 0.97 }),
  ];
  const brok = [0, 80, 150, 300, 420].map((ms, i) => tr({ symbol: "BROKmint", label: "BROK", openedAt: new Date(AT.getTime() + ms), journalId: `jb${i}`, stakeEur: 5, score: 100, entryPx: 1, lastPx: 0.705, features: { runup: "eerste" } }));
  const trades = [...before, ...brok];
  const equity = [{ at: new Date("2026-12-15T22:30:00Z"), equityEur: 99.2 }, { at: new Date("2026-12-16T12:59:00Z"), equityEur: 99.2 }];
  return { trades, equity, brok };
}

describe("portfolio review: today's BROK case", () => {
  const { trades, equity } = todayCase();
  const findings = reviewPortfolio({ trades, equity, limits: DEFAULT_LIMITS, startEur: 100, now: NOW, equityNow: 85.67 });

  it("flags the concentration with its numbers and labels it a system fault (fixed), not a market lesson", () => {
    const c = findings.find((f) => f.kind === "concentratie")!;
    expect(c).toBeTruthy();
    expect(c.coins).toEqual(["BROK"]);
    expect(c.numbers).toMatchObject({ positions: 5, stakeEur: 25, withinMs: 420 });
    expect(c.numbers.share).toBeCloseTo(25 / 99.2, 2);
    expect(c.numbers.pnlEur).toBeLessThan(-8);
    expect(c.system).toBe(true);
    expect(c.cause).toBe("systeemfout (opgelost)");
    expect(c.facts.join(" ")).toMatch(/5 instappen binnen 0,4 s uit 5 verschillende signalen/);
    expect(c.facts.join(" ")).toMatch(/25% van de portefeuille/);
    // The conviction is weighed, not punished: score 100 could justify a big bet, but chosen once, not by accident.
    expect(c.why).toMatch(/score 100/);
    expect(c.prevent).toMatch(/één voor één/);
    // The lesson is a risk rule about the system and sizing, never a market lesson ("avoid BROK-like coins").
    expect(c.lesson).toMatchObject({ domain: "portfolio", key: RISK_LESSON.guard });
    expect(c.lesson!.why).toMatch(/systeemfout/);
    expect(c.levers).toContain("bigStake");
  });

  it("reports more open positions than allowed as the same system fault", () => {
    const o = findings.find((f) => f.kind === "te_veel_open")!;
    expect(o.numbers).toMatchObject({ open: 9, maxOpen: 5 });
    expect(o.cause).toBe("systeemfout (opgelost)");
    expect(o.levers).toEqual(["maxOpen"]);
  });

  it("explains the day-loss stop: which positions, how much each, and what it would have been without the fault", () => {
    const d = findings.find((f) => f.kind === "dagverlies")!;
    expect(d.numbers.dayResultEur).toBeCloseTo(85.67 - 99.2, 2);
    expect(d.facts.join(" ")).toMatch(/BROK \(5 posities\): −€8,/);
    expect(d.numbers.withoutFaultEur).toBeGreaterThan(d.numbers.dayResultEur);
    expect(d.cause).toBe("systeemfout (opgelost)");
  });

  it("does not report the duplicate entries again as a careless cluster", () => {
    expect(findings.filter((f) => f.kind === "instap_cluster")).toHaveLength(0);
    expect(findings.every((f) => f.facts.length && f.why && f.prevent)).toBe(true);
  });
});

describe("portfolio review: calculated bets, careless ones and bets that were too small", () => {
  const eq = [{ at: new Date("2026-12-10T00:00:00Z"), equityEur: 100 }];

  it("a big single bet on strong evidence is a calculated risk; a big bet on a weak signal is careless", () => {
    const big = reviewPortfolio({ trades: [tr({ symbol: "SURE", stakeEur: 40, score: 95, lastPx: 0.7, features: { runup: "eerste" } })], equity: eq, limits: { ...DEFAULT_LIMITS, bigShare: 0.5 }, startEur: 100, now: NOW, equityNow: 88 });
    const c = big.find((f) => f.kind === "concentratie")!;
    expect(c.cause).toBe("berekend risico");
    expect(c.why).toMatch(/berekende gok/i);
    expect(c.why).not.toMatch(/nooit/);
    expect(c.lesson).toMatchObject({ domain: "portfolio", key: RISK_LESSON.sizing });
    // A calculated bet that won is not a mistake.
    expect(reviewPortfolio({ trades: [tr({ symbol: "SURE", stakeEur: 40, score: 95, lastPx: 1.5 })], equity: eq, limits: { ...DEFAULT_LIMITS, bigShare: 0.5 }, startEur: 100, now: NOW, equityNow: 120 })
      .filter((f) => f.kind === "concentratie")).toHaveLength(0);
    const careless = reviewPortfolio({ trades: [tr({ symbol: "MEH", stakeEur: 30, score: 62, lastPx: 0.6, features: { runup: "30%+" } })], equity: eq, limits: { ...DEFAULT_LIMITS, maxStake: 30, maxShare: 0.3 }, startEur: 100, now: NOW, equityNow: 88 });
    const k = careless.find((f) => f.kind === "concentratie")!;
    expect(k.cause).toBe("eigen oordeel");
    expect(k.why).toMatch(/score 62/);
  });

  it("flags strong signals that came true with a small stake as missed profit, so it learns to size up", () => {
    const won = [1, 2, 3].map((i) => tr({ symbol: `WIN${i}`, openedAt: new Date(NOW.getTime() - i * 86_400_000), score: 92, stakeEur: 5, lastPx: 1.8, closedAt: new Date(NOW.getTime() - 3600_000), pnlEur: 3.7 }));
    const f = reviewPortfolio({ trades: won, equity: eq, limits: DEFAULT_LIMITS, startEur: 100, now: NOW, equityNow: 111 }).find((x) => x.kind === "te_klein")!;
    expect(f.numbers.trades).toBe(3);
    expect(f.numbers.missedEur).toBeGreaterThan(5);
    expect(f.cause).toBe("eigen oordeel");
    expect(f.lesson).toMatchObject({ domain: "portfolio", key: RISK_LESSON.sizing, direction: "win" });
    expect(f.levers).toEqual(["bigStake"]);
  });

  it("chasing run-ups that lost becomes a market lesson on an existing feature", () => {
    const chase = [1, 2].map((i) => tr({ symbol: `UP${i}`, openedAt: new Date(NOW.getTime() - i * 7200_000), features: { runup: "30%+" }, lastPx: 0.7 }));
    const f = reviewPortfolio({ trades: chase, equity: eq, limits: DEFAULT_LIMITS, startEur: 100, now: NOW, equityNow: 97 }).find((x) => x.kind === "na_stijging")!;
    expect(f.lesson).toMatchObject({ domain: "trade", key: "runup=30%+", direction: "lose" });
    expect(f.system).toBe(false);
  });

  it("tests the risk lessons on paper trades it was not found on", () => {
    const from = new Date("2026-12-01T00:00:00Z");
    const later = (i: number, score: number, lastPx: number) => tr({ symbol: `S${i}`, openedAt: new Date(from.getTime() + i * 3600_000), score, lastPx });
    const strongWins = [...[0, 1, 2, 3, 4].map((i) => later(i, 95, 1.4)), ...[5, 6, 7, 8, 9].map((i) => later(i, 62, 0.9))];
    expect(testRiskLesson(RISK_LESSON.sizing, strongWins, from)).toMatchObject({ enough: true, holds: true });
    const strongLoses = [...[0, 1, 2, 3, 4].map((i) => later(i, 95, 0.7)), ...[5, 6, 7, 8, 9].map((i) => later(i, 62, 1.2))];
    expect(testRiskLesson(RISK_LESSON.sizing, strongLoses, from)).toMatchObject({ enough: true, holds: false });
    expect(testRiskLesson(RISK_LESSON.sizing, strongWins.slice(0, 3), from).enough).toBe(false);
    // The guard holds while no entry slips past the limits since it was learned.
    expect(testRiskLesson(RISK_LESSON.guard, strongWins, from)).toMatchObject({ enough: true, holds: true });
    const dup = [...strongWins, tr({ symbol: "S1", openedAt: new Date(from.getTime() + 3600_000 + 200), score: 95 })];
    expect(testRiskLesson(RISK_LESSON.guard, dup, from)).toMatchObject({ holds: false });
  });
});

describe("lever: bigger bets on strong conviction (paper)", () => {
  it("is off by default (today's behaviour) and may be tested up to half the portfolio", () => {
    expect(LEVER.bigStake.def).toBe(0);
    expect(LEVER.bigStake.values).toContain(50);
    expect(limitsOf(DEFAULT_VALUES).bigShare).toBe(0);
    expect(stakeFor(100, 100, limitsOf(DEFAULT_VALUES))).toBe(5);
    const l = limitsOf({ ...DEFAULT_VALUES, bigStake: 50 });
    expect(stakeFor(CONVICTION_SCORE, 100, l)).toBe(50);
    expect(stakeFor(CONVICTION_SCORE - 1, 100, l)).toBe(stakeFor(CONVICTION_SCORE - 1, 100));
  });

  it("the replay sizes strong signals up only under that lever", () => {
    const t = { id: "x", at: new Date("2026-12-01T10:00:00Z"), closedAt: new Date("2026-12-01T12:00:00Z"), ret: 0.5, symbol: "s|X", source: "fomo", market: "solana", side: "long", f: {}, score: 95, path: null };
    const w = { from: Date.parse("2026-11-30T00:00:00Z"), to: Date.parse("2026-12-02T00:00:00Z") };
    expect(replay([t], DEFAULT_VALUES, w).netEur).toBeCloseTo(2.5, 2);
    expect(replay([t], { ...DEFAULT_VALUES, bigStake: 25 }, w).netEur).toBeCloseTo(12.5, 2);
  });
});

describe("risk lesson: sell on credible scam evidence (21 Dec, BROK)", () => {
  const from = new Date("2026-12-21T16:00:00Z");
  const warned = (o: Partial<RvTrade>) => tr({ symbol: "SCAMmint", openedAt: new Date("2026-12-21T17:00:00Z"), xWarnings: [{ at: "2026-12-21T18:00:00Z", knownAt: "2026-12-21T18:05:00Z", reason: "rug pull, dev sold", url: null }], ...o });
  it("waits for a case, fails when a dead scam-warned position stays open past the grace, holds when it was sold", () => {
    const now = new Date("2026-12-22T12:00:00Z");
    expect(testRiskLesson(RISK_LESSON.scamExit, [tr({ symbol: "X", openedAt: now })], from, now)).toMatchObject({ enough: false });
    expect(testRiskLesson(RISK_LESSON.scamExit, [warned({ lastPx: 0.1 })], from, now)).toMatchObject({ enough: true, holds: false });
    expect(testRiskLesson(RISK_LESSON.scamExit, [warned({ lastPx: 0.1, closedAt: new Date("2026-12-21T18:15:00Z"), pnlEur: -4.5, exitReason: "scambewijs: rug" })], from, now)).toMatchObject({ enough: true, holds: true });
    // A warning from before the lesson does not count for it.
    expect(testRiskLesson(RISK_LESSON.scamExit, [warned({ lastPx: 0.1, xWarnings: [{ at: "2026-12-18T00:33:00Z", knownAt: "2026-12-18T01:14:00Z", reason: "scam", url: null }] })], from, now)).toMatchObject({ enough: false });
  });
});
