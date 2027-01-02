import { describe, expect, it } from "vitest";
import type { Country, Fact } from "../src/lib/vastgoed.js";
import type { City } from "../src/lib/vastgoedCity.js";
import { type Area, areaMarket, buildPhase3, rankAreas } from "../src/lib/vastgoedAreas.js";
import { marketOf } from "../src/lib/vastgoedPlan.js";
import { scoreCity } from "../src/lib/vastgoedCity.js";

const f = (value: number, more: Partial<Fact> = {}): Fact => ({ value, unit: "%", period: "2026", publisher: "x", url: "https://a.example/x", accessed: "2027-01-02", kind: "verified", ...more });
const land: Country = { iso: "XX", name: "Land", texts: {}, gaps: [], flags: [], facts: { buyer_costs_pct: f(3), seller_costs_pct: f(4), rental_tax_pct: f(20), cgt_pct: f(15), nonresident_ltv_pct: f(50), mortgage_rate_pct: f(4), renovation_eur_m2: f(500), rule_of_law: f(1), bond_yield_pct: f(3), sales_per_1000: f(8) } };
const city: City = { id: "XX:stad", iso: "XX", name: "Stad", texts: {}, gaps: [], facts: { price_m2: f(2000), rent_m2_month: f(12), gross_yield_pct: f(7), income_growth_5y_pa: f(5), population_5y_pa: f(1), rent_change_1y_pct: f(4), unemployment_pct: f(5), employment_growth_3y_pa: f(1), gdp_vs_country: f(100), income_per_head: f(15000), vacancy_pct: f(4) } };
const area = (name: string, kind: Area["kind"], price: number, more: Record<string, Fact> = {}): Area => ({ id: `XX:stad/${name}`, city: "XX:stad", name, kind, facts: { price_m2: f(price), ...more }, texts: {} });
const list = [area("duur", "premium", 4000), area("gewoon", "affordable", 2500), area("goedkoop", "affordable", 2000), area("vol", "oversupply", 2000), area("mijd", "avoid", 1500)];

describe("districts", () => {
  const m = marketOf(city, land)!;
  it("compares districts with each other on the same kind of price, not with the sold price of the city", () => {
    expect(areaMarket(list[1], list, m).price).toBeCloseTo(2500); // 2000 x 2500/2000 (the median of the five)
    expect(areaMarket(list[2], list, m).price).toBeCloseTo(2000);
  });
  it("lets an estimated rent move less than the price, and uses a real one when it is there", () => {
    const a = areaMarket(list[0], list, m);
    expect(a.rentKnown).toBe(false); expect(a.rent / m.rent).toBeCloseTo(1.5);
    const b = areaMarket(area("x", "affordable", 2000, { rent_m2_month: f(9) }), list, m);
    expect(b.rentKnown).toBe(true); expect(b.rent).toBe(9);
  });
  it("compares whole homes when a city has no price per m²", () => {
    const l = [300, 400, 500].map((p) => ({ ...area(String(p), "affordable", 1), facts: { price_flat_2bed: f(p * 1000), gross_yield_pct: f(6) } }));
    expect(areaMarket(l[0], l, m).indexPct).toBeCloseTo(75);
    expect(areaMarket(l[0], l.slice(0, 2), m).indexPct).toBeNull();
  });
  it("lets a district's rent count for at most 15% more than the city's, unless its homes cost more too", () => {
    const l = [1, 1, 1.5].map((x, i) => ({ ...area(String(i), "affordable", 2000 * x), facts: { price_m2: f(2000 * x), rent_m2_month: f(m.rent * 3) } }));
    expect(areaMarket(l[0], l, m).rent).toBeCloseTo(m.rent * 1.15); expect(areaMarket(l[2], l, m).rent).toBeCloseTo(m.rent * 1.5);
  });
  it("puts a cheaper district above the dear one, too many homes below, and never ranks one to avoid", () => {
    const r = rankAreas(list, city, land, scoreCity(city, land));
    expect(r.ranked.map((x) => x.name).filter((n) => n !== "vol")).toEqual(["goedkoop", "gewoon", "duur"]);
    expect(r.ranked.find((x) => x.name === "goedkoop")!.score!).toBeGreaterThan(r.ranked.find((x) => x.name === "vol")!.score!);
    expect(r.avoid.map((x) => x.name)).toEqual(["mijd"]);
    expect(r.ranked.every((x) => x.confidence === "Low")).toBe(true);
  });
});

describe("the files of the researchers", () => {
  const raw = { id: "PL-stad", researched: "2027-01-02", gaps: [], areas: [{ name: "Centrum (Old)", kind: "premium", why: { text: "a", nl: "duur", url: "https://a.example" }, facts: { price_m2: { value: 8892.6, currency: "PLN", unit: "PLN/m2", period: "2026", url: "https://a.example", publisher: "a", seen: "snippet", basis: "asking" } }, texts: {} }], rent: { rent_2room: { value: 2000, currency: "PLN", unit: "PLN/month", period: "2026", url: "https://a.example", publisher: "a" }, short_term_seasonality: { text: "x", nl: "druk in juli", url: "https://a.example" } }, timing: { sales_change_1y_pct: { value: 4, unit: "%", period: "2026", url: "https://a.example", publisher: "a" } }, outlook: {} };
  const check = { id: "PL-stad", researched: "2027-01-02", gaps: [], areas: { "Centrum (Old)": { price_m2: { value: 9000, currency: "PLN", period: "2026", url: "https://b.example", publisher: "b" } } }, rent: {} };
  const out = buildPhase3([raw as never], [check as never], { EUR: 1, PLN: 4.4463 });
  it("turns money into euro, keeps the second source and the Dutch words", () => {
    const a = out.areas[0];
    expect(a.id).toBe("PL:stad/centrum"); expect(a.name).toBe("Centrum"); expect(a.facts.price_m2!.value).toBe(2000); expect(a.facts.price_m2!.value2).toBe(2024); expect(a.texts.why.text).toBe("duur");
    expect(out.cities["PL:stad"].facts.rent_2room!.value).toBe(450); expect(out.cities["PL:stad"].texts.short_term_seasonality.text).toBe("druk in juli"); expect(out.cities["PL:stad"].facts.sales_change_1y_pct!.value).toBe(4);
  });
});
