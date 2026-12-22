// The calm robo-investor (Jarne, 22 Dec): pure rules. Every number and reason here is what the daily agent acts on.
import { describe, expect, it } from "vitest";
import {
  bandBreaches, buildOrders, cashFlowTrades, checkPrice, covariance, CRYPTO_MAX, DEFAULT_RULES, DESIGN_RULES, isNewMonth, orderKey, pickLots,
  PROFILES, reconcile, targetWeights, trendState, volCappedEquity, withCrypto, zero, type Weights,
} from "../src/lib/robo.js";
import { bondPrice, cashFactor, parseCsv, shillerTotalReturn, syntheticBondFactor } from "../src/lib/roboData.js";

const W = (equity: number, bonds: number, gold: number, cash: number, crypto = 0): Weights => ({ equity, bonds, gold, cash, crypto });
const sum = (w: Weights) => Object.values(w).reduce((a, b) => a + b, 0);

describe("profiles and universe", () => {
  it("every profile adds up to 100%, with no crypto by default", () => {
    for (const p of Object.values(PROFILES)) {
      expect(sum(p.mix), p.id).toBeCloseTo(1, 10);
      expect(p.mix.crypto).toBe(0);
    }
  });
  it("crypto is optional and never above 5%, taken pro rata from the rest", () => {
    const w = withCrypto(PROFILES.gebalanceerd.mix, 0.2);
    expect(w.crypto).toBe(CRYPTO_MAX);
    expect(sum(w)).toBeCloseTo(1, 10);
    expect(w.equity).toBeCloseTo(0.6 * 0.95, 10);
  });
});

describe("trend filter (Faber 10 months, 2% margin)", () => {
  const rules = DESIGN_RULES.trend;
  it("needs 10 months of closes", () => {
    expect(trendState([1, 2, 3], null, rules)).toBeNull();
  });
  it("stays on just under the average (margin) and switches off below it", () => {
    const base = Array(9).fill(100);
    expect(trendState([...base, 99], true, rules)!.on).toBe(true); // 0.1% under the average
    expect(trendState([...base, 97], true, rules)!.on).toBe(false); // 2.7% under its average (99.7)
  });
  it("comes back on only above the average (no flip-flop)", () => {
    const base = Array(9).fill(100);
    expect(trendState([...base, 99.9], false, rules)!.on).toBe(false);
    expect(trendState([...base, 101], false, rules)!.on).toBe(true);
    expect(trendState([...base, 97], null, rules)!.line).toMatch(/onder hun 10-maandsgemiddelde/);
  });
});

describe("targets", () => {
  const mix = PROFILES.gebalanceerd.mix;
  const sig = { cov: null, drawdown: 0, currentEquity: 0.6 };
  it("moves half the equity to the money market when the trend is off, with the reason in Dutch", () => {
    const t = targetWeights(mix, { ...sig, trend: { on: false, price: 90, sma: 100, line: "x" } }, DEFAULT_RULES);
    expect(t.weights.equity).toBeCloseTo(0.3, 10);
    expect(t.weights.cash).toBeCloseTo(0.35, 10);
    expect(sum(t.weights)).toBeCloseTo(1, 10);
    expect(t.rulesHit).toEqual(["trend"]);
    expect(t.reasons[0]).toMatch(/^Trendfilter uit: .*naar de geldmarkt/);
  });
  it("keeps the mix in a positive trend and says so", () => {
    const t = targetWeights(mix, { ...sig, trend: { on: true, price: 110, sma: 100, line: "boven" } }, DEFAULT_RULES);
    expect(t.weights).toEqual(mix);
    expect(t.reasons[0]).toMatch(/^Trend positief/);
  });
  it("volatility cap never adds equity (no leverage) and hits the target", () => {
    const cov = covariance(Array.from({ length: 24 }, (_, i) => [i % 2 ? 0.08 : -0.08, 0, 0, 0, 0]), 12); // ~28% equity vol
    const v = volCappedEquity(mix, cov, 0.1);
    expect(v.before).toBeGreaterThan(0.1);
    expect(v.equity).toBeLessThan(0.6);
    expect(v.after).toBeLessThanOrEqual(0.1 + 1e-6);
    const calm = covariance(Array.from({ length: 24 }, (_, i) => [i % 2 ? 0.01 : -0.01, 0, 0, 0, 0]), 12);
    expect(volCappedEquity(mix, calm, 0.1).equity).toBe(0.6);
  });
  it("the drawdown stop (when on) blocks new equity buys while the trend is negative", () => {
    const t = targetWeights(mix, { trend: { on: false, price: 1, sma: 2, line: "x" }, cov: null, drawdown: -0.2, currentEquity: 0.2 }, DESIGN_RULES);
    expect(t.weights.equity).toBeCloseTo(0.2, 10);
    expect(t.rulesHit).toContain("drawdown");
  });
});

describe("rebalancing", () => {
  const target = PROFILES.gebalanceerd.mix;
  it("does nothing inside the bands", () => {
    expect(bandBreaches(W(0.63, 0.28, 0.045, 0.045), target, DEFAULT_RULES)).toEqual([]);
  });
  it("trips at more than 5 pp, or 25% of a small block", () => {
    expect(bandBreaches(W(0.661, 0.24, 0.05, 0.049), target, DEFAULT_RULES)[0].asset).toBe("equity");
    expect(bandBreaches(W(0.6, 0.3, 0.035, 0.065), target, DEFAULT_RULES).map((b) => b.asset).sort()).toEqual(["cash", "gold"]);
  });
  it("new money buys what is under target first and never sells", () => {
    const values = { equity: 7000, bonds: 2000, gold: 500, cash: 500, crypto: 0 };
    const t = cashFlowTrades(values, target, 1000);
    expect(Object.values(t).reduce((a, b) => a + b, 0)).toBeCloseTo(1000, 6);
    expect(t.equity).toBeCloseTo(0, 12);
    // after the deposit (€11,000) bonds miss €1,300, gold and money market €50 each: the €1,000 goes in that proportion
    expect(t.bonds).toBeCloseTo((1000 * 1300) / 1400, 6);
    expect(t.gold).toBeCloseTo((1000 * 50) / 1400, 6);
    expect(Math.min(...Object.values(t))).toBeGreaterThanOrEqual(0);
  });
  it("a withdrawal sells what is over target first and never more than held", () => {
    const values = { equity: 7000, bonds: 2000, gold: 500, cash: 500, crypto: 0 };
    const t = cashFlowTrades(values, target, -500);
    expect(Object.values(t).reduce((a, b) => a + b, 0)).toBeCloseTo(-500, 6);
    // after it (€9,500) equity is €1,300 over, gold and money market €25 each: sold in that proportion
    expect(t.equity).toBeCloseTo((-500 * 1300) / 1350, 6);
    expect(t.bonds).toBeCloseTo(0, 12);
  });
});

describe("orders", () => {
  const prices = { equity: 120, bonds: 200, gold: 80, cash: 140 };
  const o = { day: "2026-12-22", decisionKey: "monthly", rules: DEFAULT_RULES, state: { ordersThisMonth: 0, lastRebalanceDay: null }, portfolioEur: 10_000 };
  it("sells first, skips orders under €25, rounds shares down, and keys each order", () => {
    const r = buildOrders({ ...zero(), equity: -1000, bonds: 980, gold: 20 }, prices, o);
    expect(r.orders.map((x) => `${x.side} ${x.asset}`)).toEqual(["sell equity", "buy bonds"]);
    expect(r.orders[1].qty).toBe(4.9);
    expect(r.dropped[0]).toMatch(/goud €20 \(onder het minimum/);
    expect(r.orders[0].key).toMatch(/^robo-2026-12-22-VWCEDE-sell-[0-9a-f]{10}$/);
  });
  it("the same decision gives the same key (no double order on a retry); another day another key", () => {
    expect(orderKey("2026-12-22", "monthly", "VWCE.DE", "buy")).toBe(orderKey("2026-12-22", "monthly", "VWCE.DE", "buy"));
    expect(orderKey("2026-12-23", "monthly", "VWCE.DE", "buy")).not.toBe(orderKey("2026-12-22", "monthly", "VWCE.DE", "buy"));
  });
  it("respects the monthly order cap and never sells more than held", () => {
    const r = buildOrders({ ...zero(), equity: -5000, bonds: 3000, gold: 1000, cash: 1000 }, prices, { ...o, state: { ordersThisMonth: 8, lastRebalanceDay: null }, holdingsQty: { equity: 10 } });
    expect(r.orders).toHaveLength(2);
    expect(r.orders.find((x) => x.asset === "equity")!.qty).toBe(10);
    expect(r.dropped.some((d) => /maximum 10 orders per maand/.test(d))).toBe(true);
  });
  it("leaves out a block without a reliable price", () => {
    const r = buildOrders({ ...zero(), gold: 500 }, {}, o);
    expect(r.orders).toEqual([]);
    expect(r.dropped[0]).toMatch(/geen betrouwbare koers/);
  });
});

describe("safety: two price sources, reconciliation, lots", () => {
  const now = new Date("2026-12-22T17:00:00Z");
  const q = (price: number, source: string, at = "2026-12-22T16:30:00Z") => ({ price, source, at });
  it("needs two fresh sources within 1%", () => {
    expect(checkPrice("VWCE", q(100, "Yahoo"), q(100.5, "Stooq"), now, DEFAULT_RULES.price)).toEqual({ ok: true, price: 100 });
    const gap = checkPrice("VWCE", q(100, "Yahoo"), q(103.2, "Stooq"), now, DEFAULT_RULES.price);
    expect(gap.ok).toBe(false);
    expect(!gap.ok && gap.why).toMatch(/verschillen 3,2%/);
    expect(checkPrice("VWCE", q(100, "Yahoo"), null, now, DEFAULT_RULES.price)).toMatchObject({ ok: false, why: expect.stringMatching(/één koersbron/) });
    expect(checkPrice("VWCE", q(100, "Yahoo", "2026-12-10T16:30:00Z"), q(100, "Stooq"), now, DEFAULT_RULES.price)).toMatchObject({ ok: false, why: expect.stringMatching(/dagen oud/) });
  });
  it("reconciliation halts on any difference", () => {
    expect(reconcile({ VWCE: 10, XEON: 2 }, { VWCE: 10, XEON: 2 })).toEqual({ ok: true, diffs: [] });
    const r = reconcile({ VWCE: 10 }, { VWCE: 20, X: 1 });
    expect(r.ok).toBe(false);
    expect(r.diffs).toHaveLength(2);
  });
  it("sells lots older than 3 years first, then the dearest young lot", () => {
    const lots = [
      { id: "a", symbol: "V", qty: 5, priceEur: 100, boughtAt: "2022-01-10" },
      { id: "b", symbol: "V", qty: 5, priceEur: 130, boughtAt: "2026-01-10" },
      { id: "c", symbol: "V", qty: 5, priceEur: 110, boughtAt: "2025-06-10" },
      { id: "d", symbol: "V", qty: 5, priceEur: 90, boughtAt: "2021-03-10" },
    ];
    expect(pickLots(lots, 12, now)).toEqual([
      { id: "d", qty: 5, exempt: true },
      { id: "a", qty: 5, exempt: true },
      { id: "b", qty: 2, exempt: false },
    ]);
  });
  it("knows when a new month starts", () => {
    expect(isNewMonth("2027-01-04", "2026-12-01")).toBe(true);
    expect(isNewMonth("2026-12-22", "2026-12-01")).toBe(false);
    expect(isNewMonth("2026-12-22", null)).toBe(true);
  });
});

describe("history building blocks", () => {
  it("parses a CSV", () => {
    expect(parseCsv("a,b\n1,2\n\n3,4\n")).toEqual([{ a: "1", b: "2" }, { a: "3", b: "4" }]);
  });
  it("adds a month of dividend to the price return and carries the last yield over a gap", () => {
    const tr = shillerTotalReturn([{ month: "2026-08", price: 100, dividend: 1.2 }, { month: "2026-09", price: 101, dividend: 1.2 }, { month: "2026-10", price: 101, dividend: null }]);
    expect(tr.get("2026-09")).toBeCloseTo((101 + 0.1) / 100, 10);
    expect(tr.get("2026-10")).toBeCloseTo((101 + 1.2 / 12) / 101, 10); // yield 1.2/101 carried over
  });
  it("prices a synthetic bond: par at its own yield, loses about its duration when yields rise", () => {
    expect(bondPrice(0.04, 0.04, 120)).toBeCloseTo(1, 10);
    expect(syntheticBondFactor(4, 4)).toBeCloseTo(1 + 0.04 / 12, 4);
    const f = syntheticBondFactor(4, 5); // +1 pp
    expect(f - 1).toBeLessThan(-0.07);
    expect(f - 1).toBeGreaterThan(-0.085);
    expect(cashFactor(3)).toBeCloseTo(1 + 0.029 / 12, 12);
  });
});
