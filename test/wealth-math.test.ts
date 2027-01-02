import { describe, expect, it } from "vitest";
import { SCENARIOS, STRESS, beta, commonWindow, compareHabits, corrections, correlation, habitFinal, lumpVsSpread, mixReturns, neededBackPct, project, ratePct, returnsOf, stats, stress } from "../src/lib/wealthMath.js";

describe("projections", () => {
  it("€500 a month for 20 years at 7%: €120,000 own money, about €253,900", () => {
    // By hand: m = 1.07^(1/12)-1 = 0.5654%; ((1.07^20)-1)/m*500 = 2.869684/0.0056541*500.
    const o = project({ initial: 0, monthly: 500, annualPct: 7, years: 20 });
    expect(o.contributed).toBe(120_000); expect(o.final).toBeCloseTo((500 * (1.07 ** 20 - 1)) / (1.07 ** (1 / 12) - 1), 4); expect(Math.round(o.final / 100)).toBe(2538);
    expect(o.gains).toBeCloseTo(o.final - 120_000, 6);
  });
  it("a sum without contributions is plain compound interest, and the fee eats its share every year", () => {
    expect(project({ initial: 10_000, monthly: 0, annualPct: 5, years: 10 }).final).toBeCloseTo(10_000 * 1.05 ** 10, 6);
    expect(project({ initial: 10_000, monthly: 0, annualPct: 5, years: 10, feePct: 0.2 }).final).toBeCloseTo(10_000 * (1.05 * 0.998) ** 10, 6);
  });
  it("inflation lowers what it buys, tax only takes from the gain, a loss is not taxed", () => {
    const o = project({ initial: 1000, monthly: 0, annualPct: 10, years: 1, inflationPct: 10, taxPct: 15 });
    expect(o.final).toBeCloseTo(1085, 6); expect(o.real).toBeCloseTo(1085 / 1.1, 6); expect(o.annualisedPct).toBeCloseTo(8.5, 6);
    expect(project({ initial: 1000, monthly: 0, annualPct: -10, years: 1, taxPct: 15 }).final).toBeCloseTo(900, 6);
  });
  it("zero return is just the sum, and the rate is found back from the outcome", () => {
    expect(project({ initial: 0, monthly: 100, annualPct: 0, years: 5 }).final).toBeCloseTo(6000, 6);
    expect(ratePct(5000, 250, 180, project({ initial: 5000, monthly: 250, annualPct: 8, years: 15 }).final)).toBeCloseTo(8, 6);
  });
  it("holds every scenario he asked for", () => expect([SCENARIOS.initial.length, SCENARIOS.monthly.length, SCENARIOS.annualPct.length, SCENARIOS.years.length]).toEqual([8, 7, 6, 6]));
});

describe("history", () => {
  it("a hole in the prices is an error, never a guess", () => {
    expect(returnsOf({ "2025-12": 100, "2026-01": 110 }, "2025-12", "2026-01")[0]).toBeCloseTo(0.1, 9);
    expect(() => returnsOf({ "2025-11": 100, "2026-01": 110 }, "2025-11", "2026-01")).toThrow("2025-12");
  });
  it("the shared window stops at the first hole", () => expect(commonWindow([{ "2025-11": 1, "2025-12": 1, "2026-01": 1, "2026-02": 1 }, { "2025-10": 1, "2025-12": 1, "2026-01": 1 }])).toEqual({ from: "2025-12", to: "2026-01" }));
  it("measures the deepest fall and when it was made good", () => {
    const r = [0.1, -0.5, 0, 1, 0.1, ...Array(8).fill(0)], s = stats(r);
    expect(s.maxDrawdownPct).toBeCloseTo(50, 9); expect([s.fellFrom, s.lowAt, s.recoveredAt]).toEqual([1, 2, 4]);
    expect(stats([...Array(12).fill(0.01), -0.3]).recoveredAt).toBeNull();
  });
  it("volatility and Sharpe follow the textbook", () => {
    const r = Array.from({ length: 24 }, (_, i) => (i % 2 ? 0.03 : -0.01)), cash = Array(24).fill(0);
    const sd = Math.sqrt((24 * 0.02 ** 2) / 23);
    expect(stats(r, cash).volPct).toBeCloseTo(sd * Math.sqrt(12) * 100, 9); expect(stats(r, cash).sharpe!).toBeCloseTo((0.01 * 12) / (sd * Math.sqrt(12)), 9);
    expect(stats(r, cash).sortino!).toBeCloseTo((0.01 * 12) / (Math.sqrt(0.5 * 0.01 ** 2) * Math.sqrt(12)), 9);
  });
  it("correlation and beta", () => {
    const a = Array.from({ length: 24 }, (_, i) => Math.sin(i) / 20);
    expect(correlation(a, a.map((x) => 2 * x + 0.01))).toBeCloseTo(1, 9); expect(correlation(a, a.map((x) => -x))).toBeCloseTo(-1, 9); expect(beta(a.map((x) => 2 * x), a)).toBeCloseTo(2, 9);
  });
  it("a mix drifts for a year and then goes back to its weights", () => {
    const up = [...Array(12).fill(0), 0.1], first = [1, ...Array(12).fill(0)];
    const r = mixReturns([{ weight: 0.5, r: first }, { weight: 0.5, r: up }]);
    expect(r[0]).toBeCloseTo(0.5, 9); expect(r[12]).toBeCloseTo(0.05, 9);
    expect(() => mixReturns([{ weight: 0.5, r: first }])).toThrow();
  });
});

describe("when to put money in", () => {
  const flat = (x: number, n: number) => Array(n).fill(x);
  it("in a market that only rises, everything now always wins; in one that only falls, spreading does", () => {
    expect(lumpVsSpread(flat(0.01, 60), flat(0, 60), 12)).toMatchObject({ wonPct: 0, starts: 25 });
    expect(lumpVsSpread(flat(-0.01, 60), flat(0, 60), 12).wonPct).toBe(100);
    expect(lumpVsSpread(flat(0.01, 60), flat(0, 60), 1).medianVsNowPct).toBeCloseTo(0, 9);
  });
  it("waiting for a fall that never comes leaves the money in cash", () => {
    expect(habitFinal(flat(0.01, 120), flat(0, 120), 0, 120, "dip10")).toBeCloseTo(120, 9);
    const h = compareHabits(flat(0.01, 130), flat(0, 130)); expect(h[0].medianVsMonthlyPct).toBe(0); expect(h.find((x) => x.habit === "dip20")!.medianVsMonthlyPct).toBeLessThan(-40);
  });
  it("waiting does buy after a fall of 10%", () => expect(habitFinal([0, -0.2, 0.25, 0], [0, 0, 0, 0], 0, 4, "dip10")).toBeCloseTo(3 * 1.25 + 1, 9));
  it("counts falls, also the one that is still going on", () => {
    const c = corrections([0.1, -0.15, 0.3, 0.1, -0.25], 10);
    expect(c.map((x) => [Math.round(x.depthPct), x.back === null])).toEqual([[15, false], [25, true]]); expect(corrections([0.1, -0.15, 0.3], 20)).toEqual([]);
  });
});

describe("stress tests", () => {
  it("covers every scenario he listed", () => expect(STRESS.map((s) => s.id)).toEqual(["eq10", "eq20", "eq30", "eq40", "rates", "inflation", "recession", "techfall", "war", "btc50", "gold20", "eurusd", "both"]));
  it("adds the parts up and names the weakest", () => {
    const s = stress({ world: 0.9, btc: 0.1 }); expect(s.find((x) => x.id === "btc50")).toMatchObject({ worst: "btc" }); expect(s.find((x) => x.id === "btc50")!.pct).toBeCloseTo(-5, 9); expect(s.find((x) => x.id === "eq20")!.pct).toBeCloseTo(-18 - 3.6, 9);
    expect(stress({ cash: 1 }).every((x) => x.pct === 0 && x.worst === null)).toBe(true);
  });
  it("a fall of half needs a doubling", () => expect(neededBackPct(50)).toBeCloseTo(100, 9));
});
