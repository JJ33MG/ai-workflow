import { describe, expect, it } from "vitest";
import { dealModel, type Country, type Fact } from "../src/lib/vastgoed.js";
import type { City } from "../src/lib/vastgoedCity.js";
import { BUDGETS, EQUITY, budgetPlan, committee, exits, judgeListing, leverage, marketOf, renovation, scenarios, shapes, strategies, timing, type Listing, personal } from "../src/lib/vastgoedPlan.js";

const f = (value: number, more: Partial<Fact> = {}): Fact => ({ value, unit: "%", period: "2026", publisher: "x", url: "https://a.example/x", accessed: "2027-01-02", kind: "verified", ...more });
const land = (facts: Record<string, Fact> = {}): Country => ({ iso: "XX", name: "Land", texts: {}, gaps: [], flags: [], facts: { buyer_costs_pct: f(3), seller_costs_pct: f(4), rental_tax_pct: f(20), cgt_pct: f(15), property_tax_pct: f(0.1), nonresident_ltv_pct: f(50), mortgage_rate_pct: f(4), renovation_eur_m2: f(500), ...facts } });
const city = (facts: Record<string, Fact> = {}): City => ({ id: "XX:stad", iso: "XX", name: "Stad", texts: {}, gaps: [], facts: { price_m2: f(2000), rent_m2_month: f(12), income_growth_5y_pa: f(5), ...facts } });
const m = marketOf(city(), land())!;

describe("the market a plan is worked out in", () => {
  it("takes the worse of two sources for money, and is nothing without price and rent", () => {
    const x = marketOf(city({ price_m2: f(2000, { url2: "https://b.example", value2: 2200 }), rent_m2_month: f(12, { url2: "https://b.example", value2: 10 }) }), land({ nonresident_ltv_pct: f(70, { value2: 50 }) }))!;
    expect(x.price).toBe(2200); expect(x.rent).toBe(10); expect(x.ltv).toBe(50);
    expect(marketOf(city({ price_m2: null as unknown as Fact }), land())).toBeNull();
  });
  it("uses the lower rent when a source reports a lower yield than rent against price gives", () => {
    expect(marketOf(city({ gross_yield_pct: f(6) }), land())!.rent).toBeCloseTo(10);
  });
  it("says what he can spare from his own answers, and nothing when one is missing", () => {
    expect(personal({ savings: 50_000, buffer: 5_000, fixedCosts: 1_000, netIncome: 3_000, monthly: 500 })).toEqual({ spare: 44_000, loanMonth: 1_200 });
    expect(personal({ savings: 2_000, fixedCosts: 1_000 })).toEqual({ spare: 0, loanMonth: null }); expect(personal({})).toEqual({ spare: null, loanMonth: null });
  });
  it("has no loan where no bank was found, no holiday letting where it is not allowed, and no renovation under 500 euro", () => {
    const x = marketOf(city(), land({ loan_found: f(0), holiday_allowed: f(0), renovation_eur_m2: f(260) }))!;
    expect(x.ltv).toBeNull(); expect(x.renoM2).toBe(500);
    expect(strategies(x, { short_term_night_eur: f(60), short_term_occupancy_pct: f(50) }).find((s) => s.id === "holiday")!.irrPct).toBeNull();
  });
  it("gives three scenarios in order, never a growth above what incomes did", () => {
    const s = scenarios(m);
    expect(s.bad.price).toBeLessThan(0); expect(s.base.price).toBeGreaterThan(s.bad.price); expect(s.good.price).toBeGreaterThan(s.base.price); expect(s.good.price).toBeLessThanOrEqual(5);
    expect(scenarios({ ...m, income: null }).base.price).toBeLessThanOrEqual(1);
  });
});

describe("leverage", () => {
  it("shows all five equity shares and says which loan no bank was found for", () => {
    const l = leverage(m, 100_000);
    expect(l.map((x) => x.equityPct)).toEqual(EQUITY);
    expect(l.map((x) => x.available)).toEqual([true, true, true, false, false]);
    expect(l[0].dscr).toBeNull(); expect(l[2].dscr).toBeGreaterThan(0);
  });
  it("offers no loan at all where none is known", () => { expect(leverage({ ...m, ltv: null }, 100_000).filter((x) => x.available).map((x) => x.equityPct)).toEqual([100]); });
});

describe("budgets", () => {
  it("splits every euro and never spends more than there is", () => {
    for (const b of BUDGETS) { const p = budgetPlan(m, b).cash; expect(p.price + p.costs + p.reserve).toBeLessThanOrEqual(b + 1); expect(p.price + p.costs + p.reserve).toBeGreaterThan(b - 50); }
  });
  it("calls a home under 25 m² too small and does not plan a loan nobody gives", () => {
    expect(budgetPlan({ ...m, price: 6000 }, 50_000).cash.fits).toBe(false);
    expect(budgetPlan({ ...m, ltv: null }, 100_000).loan).toBeNull();
    expect(budgetPlan(m, 100_000).loan!.price).toBeGreaterThan(budgetPlan(m, 100_000).cash.price);
  });
  it("compares one home with several and says what one leaving tenant costs", () => {
    const s = shapes(m, 200_000);
    expect(s.map((x) => x.id)).toEqual(["one", "several", "building", "renovate", "mix"]);
    expect(s[0].lostWithOneTenantPct).toBe(100); expect(s[1].lostWithOneTenantPct).toBeLessThanOrEqual(50);
    expect(s[2].irrPct).toBeNull(); expect(s[2].why).toMatch(/prijs/);
  });
});

describe("renovating", () => {
  it("says how far below the market he must buy, with 15% kept apart", () => {
    const r = renovation(m, { costM2: 500 })!;
    expect(r.contingencyPct).toBeGreaterThanOrEqual(10);
    expect(r.maxBuyM2).toBeLessThan(m.price); expect(r.needsDiscountPct).toBeGreaterThan(20);
    // Buying at exactly that price leaves the asked profit, worked out the long way.
    const total = r.maxBuyM2 * 1.03 + 500 * 1.15 + r.holdingM2, left = (m.price * 0.96 - total) * 0.85;
    expect(left / total).toBeCloseTo(r.targetPct / 100, 2);
  });
  it("is unknown without a renovation price", () => { expect(renovation({ ...m, renoM2: null })).toBeNull(); });
});

describe("the twelve strategies", () => {
  const s = strategies(m, { rent_student_studio: f(450), short_term_night_eur: f(60), short_term_occupancy_pct: f(55) });
  it("has all twelve, and says what is missing instead of a made-up return", () => {
    expect(s).toHaveLength(12);
    for (const x of s) expect(x.irrPct != null || x.needsDiscountPct != null || x.missing.length > 0).toBe(true);
    expect(s.find((x) => x.id === "conversion")!.irrPct).toBeNull();
  });
  it("works holiday letting out after a manager and the empty nights", () => {
    const h = s.find((x) => x.id === "holiday")!;
    expect(h.irrPct).not.toBeNull(); expect(h.grossYear).toBeCloseTo(60 * 365 * 0.55, 0);
  });
});

it("counts the emptier of two sources for holiday letting", () => {
  const h = strategies(m, { short_term_night_eur: f(60), short_term_occupancy_pct: f(67, { url2: "https://b.example", value2: 37 }) }).find((x) => x.id === "holiday")!;
  expect(h.grossYear).toBeCloseTo(60 * 365 * 0.37, 0);
});

describe("selling again", () => {
  it("gives each moment its own proceeds and a later sale its own waiting time", () => {
    const e = exits(m, 100_000);
    expect(e.map((x) => x.id)).toEqual(["y3", "y5", "y10", "y15", "refinance"]);
    expect(e[0].irrPct!).toBeLessThan(e[2].irrPct!);
    expect(e.every((x) => x.months >= 3)).toBe(true);
    expect(exits({ ...m, ltv: null }, 100_000).find((x) => x.id === "refinance")!.cashOut).toBe(0);
  });
});

describe("timing", () => {
  it("names the movement first and never says the bottom is reached", () => {
    expect(timing(city({ price_change_1y_pct: f(15) }), land()).kind).toBe("rapid");
    expect(timing(city({ price_change_1y_pct: f(-4) }), land()).kind).toBe("correction");
    expect(timing(city({ price_change_1y_pct: f(4) }), land({ price_to_income_vs_avg: f(80) })).kind).toBe("undervalued");
    expect(timing(city({ price_change_1y_pct: f(4) }), land({ price_to_income_vs_avg: f(120) })).kind).toBe("overvalued");
    expect(timing(city({ price_change_1y_pct: f(1), price_change_5y_pct: f(5) }), land()).kind).toBe("stagnation");
    expect(timing(city(), land()).kind).toBe("unknown");
    expect(JSON.stringify(timing(city({ price_change_1y_pct: f(-4) }), land()))).not.toMatch(/laagste punt is bereikt|bodem/);
  });
});

describe("one real home", () => {
  const l: Listing = { url: "https://p.example/1", portal: "p", title: "Flat", area: "Centrum", priceEur: 90_000, sizeM2: 50, rooms: 2, condition: "good", units: 1, availability: "confirmed", researched: "2027-01-02" };
  it("works everything out and names the price at which it pays", () => {
    const j = judgeListing(l, m, 60);
    expect(j.priceM2).toBe(1800); expect(j.versusMarketPct).toBeCloseTo(-10); expect(j.score).toBeGreaterThan(0);
    expect(j.maxPrice).toBeGreaterThan(0);
    const again = judgeListing({ ...l, priceEur: j.maxPrice! }, m, 60);
    expect(again.netAfterTaxPct).toBeCloseTo(j.targetPct, 1);
  });
  it("adds the renovation when the home needs it and is never strong before anyone saw it", () => {
    expect(judgeListing({ ...l, condition: "needs_renovation" }, m, 60).renovation).toBe(50 * 500 * 1.15);
    expect(judgeListing({ ...l, priceEur: 40_000 }, m, 90).verdict).not.toBe("Strong investment candidate");
    expect(judgeListing({ ...l, availability: "not_confirmed", priceEur: 60_000 }, m, 90).verdict).toBe("Requires further research");
  });
  it("warns when a price is too good to be normal", () => { expect(judgeListing({ ...l, priceEur: 30_000 }, m, 60).warnings.join(" ")).toMatch(/veel goedkoper/i); });
  it("is honest without a size", () => { const j = judgeListing({ ...l, sizeM2: null }, m, 60); expect(j.score).toBeNull(); expect(j.verdict).toBe("Requires further research"); });
});

describe("the committee", () => {
  it("asks ten questions and one hard no is enough to reject", () => {
    const ok = Object.fromEntries(["market", "value", "rent", "loan", "tax", "renovation", "legal", "risk", "exit", "scale"].map((k) => [k, { ok: "yes" as const, why: "" }]));
    expect(committee(ok as never, { seen: true }).verdict).toBe("Strong investment candidate");
    expect(committee(ok as never, { seen: false }).verdict).toBe("Potential investment candidate");
    expect(committee({ ...ok, legal: { ok: "no", why: "mag niet" } } as never, { seen: true }).verdict).toBe("Reject");
    expect(committee({ ...ok, loan: { ok: "unknown", why: "" }, tax: { ok: "unknown", why: "" }, exit: { ok: "unknown", why: "" } } as never, { seen: true }).verdict).toBe("Requires further research");
  });
});

it("the model itself still agrees: no growth, no loan, the sale only costs money", () => {
  expect(dealModel({ price: 100_000, buyerCostsPct: 3, monthlyRent: 600, years: 10 }).exit.value).toBe(100_000);
});
