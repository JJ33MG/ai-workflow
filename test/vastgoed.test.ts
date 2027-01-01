// European Real Estate Intelligence (Jarne, 1 Jan): the numbers come from code, never from the model.
import { describe, expect, it } from "vitest";
import { ASSUMPTIONS, type Country, type Fact, WEIGHTS, dealModel, factProblem, irr, mortgagePayment, netYield, rankCountries, scoreCountry, stressTests } from "../src/lib/vastgoed.js";

const f = (value: number, over: Partial<Fact> = {}): Fact => ({ value, unit: "%", period: "2026", publisher: "Eurostat", url: "https://ec.europa.eu/x", accessed: "2027-01-02", kind: "verified", ...over });
const full = (iso: string, over: Record<string, Fact | null> = {}): Country => ({
  iso, name: iso, texts: {}, gaps: [], flags: [],
  facts: {
    gross_yield_pct: f(6, { url2: "https://other.example/y" }), buyer_costs_pct: f(6), seller_costs_pct: f(4), property_tax_pct: f(0.1), rental_tax_pct: f(10), cgt_pct: f(0),
    nonresident_ltv_pct: f(60), mortgage_rate_pct: f(4), real_hpi_10y_pa: f(2), income_growth_pa: f(6), permits_per_1000: f(5), price_to_income_vs_avg: f(100), population_5y_pa: f(0.3),
    gdp_growth_3y_pa: f(2), unemployment_pct: f(5), net_migration_per_1000: f(3), rent_growth_3y_pa: f(5), rent_overburden_pct: f(20), vacancy_pct: f(8), rule_of_law: f(0.8, { unit: "index" }),
    bond_yield_pct: f(4), worst_price_fall_pct: f(10), currency_fall_10y_pct: f(0), rent_regulation: f(1, { unit: "0-3" }), sales_per_1000: f(10), ...over,
  },
});

describe("financial formulas", () => {
  it("pays off a loan with equal monthly amounts", () => {
    expect(mortgagePayment(100_000, 5, 25) * 12).toBeCloseTo(7015.08, 0); // 584.59 a month, the textbook figure
    expect(mortgagePayment(120_000, 0, 10)).toBe(1000);
  });
  it("finds the internal rate of return, and says nothing when there is none", () => {
    expect(irr([-1000, 100, 100, 1100])).toBeCloseTo(0.1, 6);
    expect(irr([-1000, 0, 0, 1331])).toBeCloseTo(0.1, 6);
    expect(irr([-1000, 200, 300])).toBeLessThan(0);
    expect(irr([-1000, -50, -20])).toBeNull();
  });
  it("models a cash purchase: gross yield is never the return", () => {
    const m = dealModel({ price: 100_000, buyerCostsPct: 10, monthlyRent: 500, years: 10 });
    expect(m.totalInvestment).toBeCloseTo(110_000, 6);
    expect(m.grossYieldPct).toBeCloseTo((6000 / 110_000) * 100, 6);
    expect(m.noi).toBeLessThan(6000 * 0.8);
    expect(m.netYieldPct).toBeLessThan(m.grossYieldPct);
    expect(m.equity).toBeCloseTo(110_000, 6);
    expect(m.dscr).toBeNull();
    expect(m.cashOnCashPct).toBeCloseTo(m.netYieldPct, 6);
  });
  it("keeps buying costs, renovation and its reserve out of the loan", () => {
    const m = dealModel({ price: 100_000, buyerCostsPct: 8, renovation: 20_000, contingencyPct: 15, ltvPct: 60, ratePct: 4, loanYears: 25, monthlyRent: 700, years: 10 });
    expect(m.loan).toBe(60_000);
    expect(m.totalInvestment).toBe(131_000);
    expect(m.equity).toBe(71_000);
    expect(m.ltvPct).toBe(60);
    expect(m.dscr!).toBeCloseTo(m.noi / m.debtService, 6);
  });
  it("counts the sale: costs, tax on the gain and the open loan", () => {
    const flat = dealModel({ price: 100_000, buyerCostsPct: 0, monthlyRent: 0, years: 5, sellerCostsPct: 5, growthPct: 0, opex: { ...ASSUMPTIONS, propertyTaxPct: 0, maintenancePct: 0, insurancePct: 0, ownerChargesPct: 0, adminEur: 0 } });
    expect(flat.exit.netProceeds).toBeCloseTo(95_000, 6);
    expect(flat.irrPct!).toBeLessThan(0);
    const gain = dealModel({ price: 100_000, buyerCostsPct: 0, monthlyRent: 0, years: 1, growthPct: 10, cgtPct: 20, sellerCostsPct: 0 });
    expect(gain.exit.tax).toBeCloseTo(2000, 6);
  });
  it("stress-tests every case of the assignment and gives the cash reserve to survive the worst year", () => {
    const base = { price: 100_000, buyerCostsPct: 8, ltvPct: 60, ratePct: 4, loanYears: 25, monthlyRent: 600, years: 10, renovation: 20_000 };
    const s = stressTests(base);
    expect(s.cases.map((c) => c.id)).toEqual<string[]>(["price-10", "price-15", "price-25", "rent-10", "rent-20", "rate+2", "reno+20", "reno+30", "vacancy", "repair", "currency-15", "slow-sale", "combined"]);
    for (const c of s.cases) expect(c.irrPct!, c.id).toBeLessThan(dealModel(base).irrPct!);
    expect(s.reserveEur).toBeGreaterThan(0);
  });
});

describe("facts", () => {
  it("refuses a number without a source, a period or with a broken link", () => {
    expect(factProblem("gross_yield_pct", f(6))).toBeNull();
    expect(factProblem("gross_yield_pct", f(6, { url: "" }))).toMatch(/bron/);
    expect(factProblem("gross_yield_pct", f(6, { url: "http://x y" }))).toMatch(/bron/);
    expect(factProblem("gross_yield_pct", f(6, { period: "" }))).toMatch(/periode/);
    expect(factProblem("gross_yield_pct", f(60))).toMatch(/buiten/);
  });
  it("gives a net yield only when rent and buying costs are known, taxes apart", () => {
    const n = netYield(full("AA"))!;
    expect(n.beforeTax).toBeGreaterThan(2);
    expect(n.beforeTax).toBeLessThan(4.5);
    expect(n.afterTax).toBeLessThan(n.beforeTax);
    expect(netYield(full("AA", { gross_yield_pct: null }))).toBeNull();
  });
});

describe("the score", () => {
  it("uses the weights of the assignment", () => {
    expect(Object.values(WEIGHTS).reduce((a: number, b) => a + b, 0)).toBe(100);
    expect(WEIGHTS).toMatchObject({ rent: 20, appreciation: 15, value: 15, demand: 10, economy: 10, financing: 10, risk: 10, tax: 5, exit: 5 });
  });
  it("explains every category and never passes 100", () => {
    const s = scoreCountry(full("AA"));
    expect(s.score!).toBeGreaterThan(30);
    expect(s.score!).toBeLessThan(100);
    expect(s.categories).toHaveLength(9);
    for (const c of s.categories) expect(c.parts.every((p) => p.why.length > 5)).toBe(true);
  });
  it("marks a country with too many holes as not researched enough instead of scoring it", () => {
    const s = scoreCountry(full("AA", { gross_yield_pct: null, rent_growth_3y_pa: null, rent_overburden_pct: null, vacancy_pct: null }));
    expect(s.score).toBeNull();
    expect(s.confidence).toBe("Insufficient");
  });
  it("does not let a high yield hide a serious risk", () => {
    const risky = { ...full("UA", { gross_yield_pct: f(14) }), flags: [{ kind: "stop" as const, text: "oorlog", url: "https://x.eu" }] };
    const s = scoreCountry(risky);
    expect(s.verdict).toBe("Reject");
    expect(rankCountries([risky, full("AA")]).ranked.map((c) => c.iso)).toEqual(["AA"]);
  });
  it("gives high confidence only with two independent sites for the yield and nearly everything known", () => {
    expect(scoreCountry(full("AA")).confidence).toBe("High");
    expect(scoreCountry(full("AA", { gross_yield_pct: f(6, { url2: "https://ec.europa.eu/other" }) })).confidence).toBe("Medium");
  });
  it("no strong verdict on yield alone", () => {
    expect(scoreCountry(full("AA", { gross_yield_pct: f(13, { url2: "https://o.eu/a" }), nonresident_ltv_pct: f(0), rule_of_law: f(-0.5), bond_yield_pct: f(9), rent_regulation: f(3), sales_per_1000: f(2) })).verdict).not.toBe("Strong investment candidate");
  });
  it("counts the more cautious of two sources, and trusts nothing fully that nobody read on the page", () => {
    const f = (value: number, value2: number | null, note = "") => ({ value, value2, url2: value2 == null ? null : "https://b.eu/2", unit: "%", period: "2026", publisher: "x", url: "https://a.eu/1", accessed: "2027-01-02", kind: "verified" as const, note });
    const c = (y2: number | null, b2: number | null) => ({ iso: "XX", name: "X", texts: {}, gaps: [], flags: [], facts: { gross_yield_pct: f(7, y2), buyer_costs_pct: f(4, b2) } });
    expect(netYield(c(5, null))!.beforeTax).toBeCloseTo(netYield({ ...c(null, null), facts: { gross_yield_pct: f(5, null), buyer_costs_pct: f(4, null) } })!.beforeTax, 9);
    expect(netYield(c(null, 9))!.beforeTax).toBeLessThan(netYield(c(null, null))!.beforeTax);
    // A second number that cannot be right changes nothing.
    expect(netYield(c(95, null))!.beforeTax).toBe(netYield(c(null, null))!.beforeTax);
  });
});
