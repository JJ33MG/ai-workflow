import { describe, expect, it } from "vitest";
import { type Country, type Fact, UNREAD } from "../src/lib/vastgoed.js";
import { type City, cityYield, rankCities, scoreCity } from "../src/lib/vastgoedCity.js";
const f = (value: number, o: Partial<Fact> = {}): Fact => ({ value, unit: "", period: "2026", publisher: "x", url: "https://a.org/x", accessed: "2027-01-02", kind: "verified", ...o });
const country: Country = { iso: "PL", name: "Polen", texts: {}, gaps: [], flags: [], facts: { gross_yield_pct: f(5.8), buyer_costs_pct: f(6), seller_costs_pct: f(3), rental_tax_pct: f(14), cgt_pct: f(0), rent_regulation: f(0), nonresident_ltv_pct: f(70), mortgage_rate_pct: f(6), rule_of_law: f(0.5), bond_yield_pct: f(5), worst_price_fall_pct: f(10), currency_fall_10y_pct: f(12) } };
const city = (o: Record<string, Fact | null> = {}): City => ({ id: "PL-lodz", iso: "PL", name: "Łódź", texts: {}, gaps: [], facts: { price_m2: f(1700), rent_m2_month: f(10, { url2: "https://b.org/y", value2: 9.6 }), gross_yield_pct: f(7.4, { url2: "https://b.org/y", value2: 6.9 }), price_change_5y_pct: f(50), rent_change_1y_pct: f(3), students: f(70_000), population: f(650_000), population_5y_pa: f(-0.9), income_per_head: f(12_000), income_growth_5y_pa: f(7), gdp_vs_country: f(125), employment_growth_3y_pa: f(0.5), unemployment_pct: f(5), vacancy_pct: f(6), sales_per_1000: f(9), ...o } });
describe("cities", () => {
  it("takes the most cautious yield: of two sources and of its own sum", () => {
    expect(cityYield(city())!.gross).toBe(6.9); // its own sum is 7,06
    expect(cityYield(city({ rent_m2_month: f(9) }))!.gross).toBeCloseTo((9 * 1200) / 1700, 5);
    // A registered rent is never set against an asking price: only the first figures, which belong together, make a sum.
    expect(cityYield(city({ gross_yield_pct: null, rent_m2_month: f(12, { url2: "https://b.org/y", value2: 18 }), price_m2: f(3000, { url2: "https://b.org/y", value2: 5000 }) }))!.gross).toBeCloseTo(4.8, 5);
    // Signed leases against an asking price (Lisbon): the asking rent, its second figure, is the one that belongs to it.
    expect(cityYield(city({ gross_yield_pct: null, rent_m2_month: f(18, { basis: "transaction", url2: "https://b.org/y", value2: 22 }), price_m2: f(6000, { basis: "asking" }) }))!.gross).toBeCloseTo(4.4, 5);
    expect(cityYield(city({ rent_m2_month: null }))!.gross).toBe(6.9);
    expect(cityYield(city({ gross_yield_pct: null }))!.own).toBe(true);
    expect(cityYield(city({ gross_yield_pct: null, rent_m2_month: null }))).toBeNull();
  });
  it("is not sure of a city whose rent rests on one site", () => {
    const one = city({ gross_yield_pct: f(9.3), rent_m2_month: null });
    expect(scoreCity(one, country).confidence).toBe("Low"); expect(rankCities([one], [country]).ranked).toEqual([]);
    expect(scoreCity(city({ gross_yield_pct: f(7.4) }), country).confidence).not.toBe("Low"); // its own sum is the second look
    expect(scoreCity(city({ rent_m2_month: null }), country).confidence).not.toBe("Low");
  });
  it("never scores what it does not know", () => {
    const s = scoreCity(city({ gross_yield_pct: null, rent_m2_month: null }), country);
    expect(s.score).toBeNull(); expect(s.confidence).toBe("Insufficient");
  });
  it("scores between 0 and 100, with the country's loan, safety and tax", () => {
    const s = scoreCity(city(), country);
    expect(s.score).toBeGreaterThan(40); expect(s.score).toBeLessThan(90);
    expect(s.categories.map((c) => c.weight).reduce((a, b) => a + b)).toBe(100);
    expect(s.categories.find((c) => c.id === "tax")!.points).toBeGreaterThan(3);
    expect(scoreCity(city({ gross_yield_pct: f(4), rent_m2_month: f(5) }), country).score!).toBeLessThan(s.score!);
    expect(scoreCity(city({ population_5y_pa: f(1.2) }), country).score!).toBeGreaterThan(s.score!);
  });
  it("is only sure when rent and price come from two sources each", () => {
    expect(scoreCity(city(), country).confidence).not.toBe("High");
    expect(scoreCity(city({ price_m2: f(1700, { url2: "https://c.org/z", value2: 1750 }) }), country).confidence).toBe("High");
  });
  it("is never sure of a number nobody opened, and a low certainty is never a candidate", () => {
    const two = { url2: "https://c.org/z", value2: 1750 };
    expect(scoreCity(city({ price_m2: f(1700, { ...two, note: UNREAD }) }), country).confidence).toBe("Medium");
    const s = scoreCity(city({ income_per_head: null, gross_yield_pct: f(9), rent_m2_month: null, population_5y_pa: f(1.4), employment_growth_3y_pa: f(2.5), price_m2: null, sales_per_1000: null, students: null }), country);
    expect(s.confidence).toBe("Low"); expect(s.score!).toBeGreaterThan(58); expect(s.verdict).toBe("Requires further research");
  });
  it("uses the country's sales when the city has none, and says so", () => {
    const s = scoreCity(city({ sales_per_1000: null }), { ...country, facts: { ...country.facts, sales_per_1000: f(8) } });
    expect(s.categories.find((c) => c.id === "exit")!.parts[0].why).toMatch(/8 \(cijfer van het hele land\)/);
  });
  it("never lets a city it is not sure about lead the list", () => {
    const thin = { ...city({ income_per_head: null, gross_yield_pct: f(9), rent_m2_month: null, population_5y_pa: f(1.4), employment_growth_3y_pa: f(2.5), price_m2: null, sales_per_1000: null, students: null }), id: "PL-thin" };
    const r = rankCities([thin, city()], [country]); expect(r.ranked.map((x) => x.id)).toEqual(["PL-lodz"]); expect(r.unknown.map((x) => x.id)).toEqual(["PL-thin"]);
  });
  it("ranks the best first and keeps the unknown apart", () => {
    const r = rankCities([city(), { ...city({ gross_yield_pct: null, rent_m2_month: null }), id: "PL-x" }, { ...city({ population_5y_pa: f(1.2) }), id: "PL-y" }], [country]);
    expect(r.ranked.map((x) => x.id)).toEqual(["PL-y", "PL-lodz"]); expect(r.unknown.map((x) => x.id)).toEqual(["PL-x"]);
  });
});
