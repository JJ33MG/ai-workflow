import { describe, expect, it } from "vitest";
import { buildCity, regionFacts } from "../src/lib/vastgoedCityBuild.js";
const v = (value: number | null, o: object = {}) => ({ value, unit: "PLN/m2", currency: "PLN", period: "2026-Q3", publisher: "NBP", url: "https://nbp.pl/a", seen: "page", note: "average", nl: "gemiddelde", ...o });
const raw = (facts: object, texts: object = {}) => ({ id: "PL-lodz", name: "Lodz", iso: "PL", researched: "2027-01-02", facts, texts, gaps: [] }) as never;
const rates = { PLN: 4, GBP: 0.8, EUR: 1 };
describe("building a city", () => {
  it("turns local money into euro and keeps the original in the note", () => {
    const { city } = buildCity(raw({ price_m2: v(8000, { url2: "https://gus.pl/b", value2: 8400 }) }), undefined, rates, "Łódź");
    expect(city.name).toBe("Łódź"); expect(city.facts.price_m2).toMatchObject({ value: 2000, value2: 2100, unit: "euro per m²" });
    expect(city.facts.price_m2!.note).toContain("8.000 PLN");
  });
  it("leaves percentages alone and drops what has no source", () => {
    const { city, dropped } = buildCity(raw({ gross_yield_pct: v(7, { unit: "%", currency: null }), rent_m2_month: v(50, { url: "" }), vacancy_pct: v(null) }), undefined, rates, "Łódź");
    expect(city.facts.gross_yield_pct!.value).toBe(7); expect(city.facts.rent_m2_month).toBeUndefined(); expect(dropped.join()).toMatch(/rent_m2_month/);
  });
  it("drops an unknown currency instead of guessing", () => { expect(buildCity(raw({ price_m2: v(8000, { currency: "XYZ" }) }), undefined, rates, "x").city.facts.price_m2).toBeUndefined(); });
  it("the second look counts as a second source only from another site, and the worse number stays in sight", () => {
    const c = raw({ rent_m2_month: v(48, { url: "https://otodom.pl/x" }) }), first = raw({ rent_m2_month: v(56) });
    expect(buildCity(first, c, rates, "x").city.facts.rent_m2_month).toMatchObject({ value: 14, value2: 12, url2: "https://otodom.pl/x" });
    expect(buildCity(first, raw({ rent_m2_month: v(48) }), rates, "x").city.facts.rent_m2_month!.url2 ?? null).toBeNull();
    expect(buildCity(raw({ rent_m2_month: v(null) }), c, rates, "x").city.facts.rent_m2_month!.value).toBe(12);
  });
  it("says the period in Dutch", () => { expect(buildCity(raw({ price_m2: v(8000, { period: "2026-Q3 on 2025-Q3 (census)" }) }), undefined, rates, "x").city.facts.price_m2!.period).toBe("2026-Q3 tegenover 2025-Q3 (volkstelling)");
    const said = (period: string) => buildCity(raw({ price_m2: v(8000, { period }) }), undefined, rates, "x").city.facts.price_m2!.period;
    expect(said("2026 (month unclear)")).toBe("2026 (datum niet zeker)"); expect(said("calculated 2024-2026, date not clear")).toBe("2024 (datum niet zeker)"); expect(said("date not shown")).toBe("(datum niet zeker)"); expect(said("2026-09 on a year before")).toBe("2026-09 tegenover een jaar eerder");
  });
  it("keeps empty homes of a census apart from homes that find no tenant", () => {
    const g = (note: string) => buildCity(raw({ vacancy_pct: v(21, { unit: "%", currency: null, note }) }), undefined, rates, "x").city.facts;
    expect(g("Census share of unoccupied homes, not rental vacancy.")).toMatchObject({ empty_homes_pct: { value: 21 } }); expect(g("Empty dwellings in the whole county").vacancy_pct).toBeUndefined();
    expect(g("Share of rental homes without a tenant")).toMatchObject({ vacancy_pct: { value: 21 } });
  });
  it("takes the newest income when the second look found a later year", () => {
    const g = (period: string, value: number) => raw({ income_per_head: v(value, { currency: "GBP", period, url: `https://x${period}.uk/a` }) });
    expect(buildCity(g("2020", 13_952), g("2023", 16_823), rates, "x").city.facts.income_per_head).toMatchObject({ value: 21_029, period: "2023", value2: null });
  });
  it("marks a number nobody opened", () => { expect(buildCity(raw({ price_m2: v(8000, { seen: "snippet" }) }), undefined, rates, "x").city.facts.price_m2!.note).toMatch(/pagina niet geopend/); });
  it("uses income, and never Irish output per head", () => {
    const f = regionFacts("Dublin", "IE061", { pop: {}, emp: {}, gdp: { "2024": 120_000 }, inc: { "2018": 21_100, "2023": 28_100 }, incRegion: "Eastern and Midland" }, { gdp: { "2024": 100_000 } }, "2027-01-02");
    expect(f.gdp_per_head).toBeUndefined(); expect(f.gdp_vs_country).toBeUndefined(); expect(f.income_per_head!.value).toBe(28_100); expect(f.income_growth_5y_pa!.value).toBeCloseTo(5.9, 1); expect(f.income_per_head!.note).toBe("Cijfer van de streek Eastern and Midland, niet alleen de stad.");
  });
  it("works out growth per year from the official series", () => {
    const f = regionFacts("Miasto Łódź", "PL711", { pop: { "2020": 680, "2025": 650 }, gdp: { "2018": 15_000, "2023": 21_037.8 }, emp: { "2020": 300, "2023": 309.1 } }, { gdp: { "2023": 20_000 } }, "2027-01-02");
    expect(f.population_5y_pa!.value).toBeCloseTo(-0.9, 1); expect(f.gdp_growth_5y_pa!.value).toBeCloseTo(7, 1); expect(f.employment_growth_3y_pa!.value).toBeCloseTo(1, 1); expect(f.gdp_vs_country!.value).toBeCloseTo(105.2, 1);
    expect(f.population!.url).toMatch(/^https:\/\/ec\.europa\.eu/);
    expect(regionFacts("x", "PL711", { pop: { "2025": 650 }, gdp: {}, emp: {} }, { gdp: {} }, "2027-01-02").population_5y_pa).toBeUndefined();
  });
});
