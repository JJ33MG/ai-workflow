import { describe, expect, it } from "vitest";
import { type Investor, advise, assess, drift, monthlyBuys, readInvestor } from "../src/lib/wealthProfile.js";

const full: Investor = { fixedCosts: 1000, buffer: 6000, debts: [], monthly: 500, years: 20, maxFallPct: 40, reaction: "wait", residency: "CZ" };
const sum = (m: object) => Object.values(m as Record<string, number>).reduce((a, b) => a + b, 0);

describe("the investor's answers", () => {
  it("reads Belgian amounts, and an empty field stays unanswered instead of zero", () => {
    const p = readInvestor({ netIncome: "€ 2.500", monthly: "750,50", savings: "", buffer: 0 });
    expect(p).toEqual({ netIncome: 2500, monthly: 750.5, buffer: 0 }); expect(p.savings).toBeUndefined();
  });
  it("refuses nonsense and drops what it does not know", () => {
    expect(() => readInvestor({ monthly: "veel" })).toThrow(/Bedrag per maand/); expect(() => readInvestor({ monthly: -5 })).toThrow(); expect(() => readInvestor({ residency: "XX" })).toThrow();
    expect(() => readInvestor({ holdings: [{ name: "iets", kind: "magic", valueEur: 5 }] })).toThrow(); expect(readInvestor({ hacker: "x" })).toEqual({});
  });
  it("says what is still missing, and gives no personal mix until the needed answers are there", () => {
    expect(assess({}).personal).toBe(false); expect(advise({ ...full, buffer: undefined })).toBeNull(); expect(assess(full)).toMatchObject({ personal: true, blocking: [] });
    expect(assess({ ...full, debts: undefined }).blocking).toEqual(["debts"]);
  });
});

describe("what follows from them", () => {
  it("adds up to 100% and never breaks the fall he can stand", () => {
    for (const years of [1, 4, 8, 12, 20, 30]) for (const maxFallPct of [5, 10, 20, 30, 40, 60]) for (const reaction of ["sell", "wait", "buy"] as const) {
      const a = advise({ ...full, years, maxFallPct, reaction })!; expect(sum(a.mix)).toBeCloseTo(1, 9); expect(a.fallPct).toBeLessThanOrEqual(maxFallPct + 1e-9); expect(a.mix.btc ?? 0).toBeLessThanOrEqual(0.05);
      if (years < 3) expect(a.mix.world).toBeUndefined();
    }
  });
  it("more time never gives fewer shares", () => { const eq = [2, 4, 8, 12, 20].map((years) => advise({ ...full, years, maxFallPct: 60 })!.mix.world ?? 0); expect([...eq].sort((a, b) => a - b)).toEqual(eq); });
  it("the emergency pot and expensive debts come before the stock market", () => {
    const a = advise({ ...full, buffer: 1000, debts: [{ name: "kredietkaart", amountEur: 800, ratePct: 14 }, { name: "woonlening", amountEur: 90_000, ratePct: 3 }] })!;
    expect(a.bufferShort).toBe(5000); expect(a.steps[0]).toContain("noodpot"); expect(a.steps[1]).toContain("kredietkaart"); expect(a.steps.join()).not.toContain("woonlening");
  });
  it("warns about money that is needed soon or is not there", () => {
    expect(advise({ ...full, bigExpense: 20_000, bigExpenseYears: 2 })!.warnings.join()).toContain("20.000"); expect(advise({ ...full, netIncome: 1400 })!.warnings.join()).toContain("lager bedrag");
  });
});

describe("this month's money", () => {
  const mix = { world: 0.8, gold: 0.1, btc: 0.05, cash: 0.05 };
  it("one fund for small amounts, more for larger ones, always the whole amount", () => {
    for (const m of [100, 250, 500, 750, 1000, 1500, 2000]) { const r = monthlyBuys(m, mix, []); expect(r.buys.reduce((n, b) => n + b.eur, 0)).toBe(m); expect(r.buys.length).toBeLessThanOrEqual(r.lines); expect(r.buys[0].kind).toBe("world"); }
    expect(monthlyBuys(100, mix, []).buys).toHaveLength(1);
  });
  it("buys nothing more of what he already has too much of: his bitcoin", () => {
    const r = monthlyBuys(1500, mix, [{ kind: "btc", valueEur: 900 }]); expect(r.buys.map((b) => b.kind)).not.toContain("btc");
    expect(drift(mix, [{ kind: "btc", valueEur: 900 }])[0]).toMatchObject({ kind: "btc", nowPct: 100 });
  });
  it("is quiet while everything is near its target", () => expect(drift(mix, [{ kind: "world", valueEur: 8200 }, { kind: "gold", valueEur: 900 }, { kind: "btc", valueEur: 450 }, { kind: "cash", valueEur: 450 }])).toEqual([]));
});
