import { describe, expect, it } from "vitest";
import type { Country, Fact } from "../src/lib/vastgoed.js";
import { LOOKUPS, agree, backtest, explainMoves, nextGap, readiness, spearman } from "../src/lib/vastgoedKeeper.js";

const f = (value: number, over: Partial<Fact> = {}): Fact => ({ value, unit: "%", period: "2026", publisher: "x", url: "https://a.eu/1", accessed: "2027-01-02", kind: "verified", ...over });
const c = (iso: string, facts: Record<string, Fact | null>): Country => ({ iso, name: iso, facts, texts: {}, gaps: [], flags: [] });
const now = new Date("2027-01-03T10:00:00Z");

describe("what to look up next", () => {
  const sure = { url2: "https://b.eu/2" };
  const all = (o: Record<string, Fact | null> = {}) => ({ ...Object.fromEntries(Object.keys(LOOKUPS).map((k) => [k, f(k.includes("eur") ? 1000 : 5, sure)])), rent_capital_eur_m2_month: f(15, sure), property_tax_pct: f(0.1, sure), ...o });
  it("first the hole that weighs most, in the country that stands highest", () => {
    expect(nextGap([c("AA", all()), c("BB", all({ gross_yield_pct: null })), c("CC", all({ seller_costs_pct: null }))], ["AA", "BB", "CC"], [], now)).toMatchObject({ iso: "BB", field: "gross_yield_pct", why: "missing" });
  });
  it("then a number that rests on one site, then an old one", () => {
    expect(nextGap([c("AA", all({ buyer_costs_pct: f(5) }))], ["AA"], [], now)).toMatchObject({ field: "buyer_costs_pct", why: "one source" });
    expect(nextGap([c("AA", all({ rental_tax_pct: f(9, { ...sure, accessed: "2026-01-01" }) }))], ["AA"], [], now)).toMatchObject({ field: "rental_tax_pct", why: "old" });
  });
  it("looks again where two sites contradict each other, and says how ready he could decide", () => {
    const list = [c("AA", all({ cgt_pct: f(0, { ...sure, value2: 15 }) }))];
    expect(nextGap(list, ["AA"], [], now)).toMatchObject({ field: "cgt_pct", why: "contradiction" });
    const r = readiness(list, ["AA"], now);
    expect(r.open).toEqual(["AA:cgt_pct"]);
    expect(r.pct).toBe(Math.round((51 / 55) * 100));
    expect(readiness([c("AA", all())], ["AA"], new Date("2029-01-01")).pct).toBe(0);
  });
  it("does not keep asking the same thing, and rests when all is known", () => {
    const list = [c("AA", all({ gross_yield_pct: null }))];
    expect(nextGap(list, ["AA"], [{ iso: "AA", field: "gross_yield_pct", at: "2027-01-01T00:00:00Z" }], now)).toBeNull();
    expect(nextGap(list, ["AA"], [{ iso: "AA", field: "gross_yield_pct", at: "2026-10-01T00:00:00Z" }], now)).not.toBeNull();
  });
});

describe("two searches that do not know each other", () => {
  it("confirms only from two different sites that say about the same", () => {
    expect(agree({ value: 5, url: "https://a.eu/x" }, { value: 5.3, url: "https://b.eu/y" }, "%")).toBe("confirmed");
    expect(agree({ value: 5, url: "https://a.eu/x" }, { value: 5, url: "https://www.a.eu/y" }, "%")).toBe("one source");
    expect(agree({ value: 5, url: "https://a.eu/x" }, { value: 7, url: "https://b.eu/y" }, "%")).toBe("contradiction");
    expect(agree({ value: 2000, url: "https://a.eu/x" }, { value: 2150, url: "https://b.eu/y" }, "euro/m2")).toBe("confirmed");
    expect(agree({ value: 5, url: "https://a.eu/x" }, null, "%")).toBe("one source");
  });
});

describe("history", () => {
  it("says which countries moved and by what", () => {
    const was = [{ iso: "AA", score: 60, parts: { rent: 15, risk: 8 } }, { iso: "BB", score: 58, parts: { rent: 10, risk: 9 } }];
    const is = [{ iso: "BB", score: 64, parts: { rent: 16, risk: 9 } }, { iso: "AA", score: 60, parts: { rent: 15, risk: 8 } }];
    expect(explainMoves(was, is)).toEqual([{ iso: "BB", from: 2, to: 1, scoreFrom: 58, scoreTo: 64, because: [{ category: "rent", change: 6 }] }, { iso: "AA", from: 1, to: 2, scoreFrom: 60, scoreTo: 60, because: [] }]);
  });
  it("measures afterwards which signs really came before rising prices", () => {
    expect(spearman([1, 2, 3, 4], [10, 20, 30, 40])).toBeCloseTo(1, 9);
    expect(spearman([1, 2, 3, 4], [4, 3, 2, 1])).toBeCloseTo(-1, 9);
    const isos = Array.from({ length: 12 }, (_, i) => `C${i}`), years = Array.from({ length: 16 }, (_, i) => String(2010 + i));
    // Income grows faster in later countries, and prices follow income.
    const table = (g: (i: number) => number) => Object.fromEntries(isos.map((iso, i) => [iso, Object.fromEntries(years.map((y, n) => [y, 100 * (1 + g(i)) ** n]))]));
    const b = backtest({ hpi: table((i) => i / 200), cpi: table(() => 0.02), income: table((i) => i / 200), incomeEur: table((i) => i / 200), pop: table(() => 0.001) }, isos);
    const r = b.find((x) => x.sign === "income_growth")!;
    expect(r.correlation).toBeGreaterThan(0.9);
    expect(r.periods).toContain("2020-2025");
    expect(r.countries).toBe(12);
  });
});
