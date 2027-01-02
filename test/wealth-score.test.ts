import { describe, expect, it } from "vitest";
import { fundsOf, research } from "../src/agents/wealth.js";
import { scoreCoin, scoreFund, scoreStock } from "../src/lib/wealthScore.js";
const now = new Date("2027-01-02T00:00:00Z");
const x = (o = {}) => ({ asOf: "2026-09-30", roic: 30, roe: 35, operatingMargin: 35, netMargin: 25, growth5: 12, growth3: 12, earningsGrowth5: 14, lossYears: 0, marginSpread: 6, debtToEbitda: 0.5, interestCover: 40, boom: false, netIncome: 10e9, fcf: 9e9, revenue: 40e9, equity: 30e9, shares: 1e9, ...o }) as never;
const v = (o = {}) => ({ price: 80, currency: "USD", marketCap: 80e9, pe: 8, medianPe: 20, bear: 90, base: 130, bull: 170, entry: 104, expensive: 156, spreadPct: 20, dividendYieldPct: 0, fcfYieldPct: 11, ...o }) as never;
const u = { symbol: "A", cik: 1, sector: "tech", themes: [] } as never, go = (a = {}, b = {}) => scoreStock(u, x(a), v(b), { now, worldWeightPct: 0 });

describe("a company's score", () => {
  it("a good company below the entry price is a candidate; far above it is too expensive", () => {
    expect(go()).toMatchObject({ verdict: "Strong long-term candidate", action: "Consider a position", critical: [] });
    expect(go({}, { price: 170 })).toMatchObject({ verdict: "Overvalued", action: "Wait for better valuation" });
  });
  it("a serious risk always shows and always outranks the points", () => {
    const boom = go({ boom: true }); expect(boom.score!).toBeGreaterThan(60); expect(boom).toMatchObject({ verdict: "Speculative", action: "Research further" }); expect(boom.critical).toHaveLength(1);
    expect(go({ boom: true, debtToEbitda: 6 }).verdict).toBe("Avoid");
  });
  it("a profitable company that invests more than it earns is a risk, not a no; what cannot be valued stays unknown", () => {
    expect(go({ fcf: -1e9 }, { base: null, bear: null, bull: null, entry: null })).toMatchObject({ verdict: "Speculative", action: "Research further" });
    expect(go({ fcf: -1e9, netIncome: -1e9 }).verdict).toBe("Avoid");
  });
  it("old figures never give a yes", () => { const r = go({ asOf: "2024-12-31" }); expect(r.confidence).toBe("Low"); expect(r.critical[0]).toMatch(/te oud/); expect(r.action).not.toBe("Consider a position"); });
});
it("the seven world funds beat a fund on one sector, and no fund scores without its cost", () => {
  const f = [...fundsOf(research().r.facts).values()], s = (t: string) => scoreFund(f.find((a) => a.ticker === t)!, now).score!;
  expect(Math.min(s("VWCE"), s("SPYY"), s("WEBN"))).toBeGreaterThan(Math.max(s("SXRV"), s("VVSM")));
  expect(f.find((a) => a.ticker === "4GLD")!.facts.ter_pct).toBeUndefined();
});
it("crypto always carries its own warning", () => { expect(scoreCoin("eth", { years: 8, cagrPct: 30, volPct: 80, maxDrawdownPct: 90, corrWorld: 0.4 }, -60).critical.length).toBeGreaterThan(0); });
