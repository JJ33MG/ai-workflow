import { describe, expect, it } from "vitest";
import { type Table, cagr, fetchOfficial, officialFacts, readStat, worstFall, rentGrowth } from "../src/lib/vastgoedOfficial.js";

describe("official statistics", () => {
  it("reads Eurostat's JSON by country and period, with Greece and the UK under their usual codes", () => {
    const d = { id: ["freq", "geo", "time"], size: [1, 3, 2], value: { "0": 100, "1": 110, "3": 7, "4": 5 },
      dimension: { freq: { category: { index: { A: 0 } } }, geo: { category: { index: { BE: 0, EL: 1, UK: 2 } } }, time: { category: { index: { "2024": 0, "2025": 1 } } } } };
    expect(readStat(d)).toEqual({ BE: { "2024": 100, "2025": 110 }, GR: { "2025": 7 }, GB: { "2024": 5 } });
  });
  it("refuses a table where one cell could mean two things", () => {
    const d = { id: ["unit", "geo", "time"], size: [2, 1, 1], value: { "0": 1, "1": 2 }, dimension: { unit: { category: { index: { A: 0, B: 1 } } }, geo: { category: { index: { BE: 0 } } }, time: { category: { index: { "2025": 0 } } } } };
    expect(() => readStat(d)).toThrow(/unit/);
  });
  it("yearly growth and the worst fall from a peak", () => {
    expect(cagr(100, 121, 2)).toBeCloseTo(10, 9);
    expect(worstFall({ "2005": 50, "2007": 100, "2012": 60, "2020": 120, "2021": 110 })).toEqual({ pct: 40, from: "2007", to: "2012" });
  });
  it("works out real price growth and price to income, each with its period and source", () => {
    const yrs = Array.from({ length: 11 }, (_, i) => String(2015 + i));
    const t = (f: (i: number) => number): Table => ({ PL: Object.fromEntries(yrs.map((y, i) => [y, f(i)])) });
    const o = officialFacts({ hpi: t((i) => 100 * 1.06 ** i), cpi: t((i) => 100 * 1.02 ** i), income: t((i) => 1000 * 1.06 ** i) }, "2027-01-02").PL;
    expect(o.real_hpi_10y_pa!.value).toBeCloseTo((1.06 / 1.02 - 1) * 100, 1);
    expect(o.real_hpi_10y_pa!.period).toBe("2015-2025");
    expect(o.price_to_income_vs_avg!.value).toBeCloseTo(100, 6);
    expect(o.real_hpi_10y_pa!.url).toMatch(/^https:\/\/ec\.europa\.eu/);
  });
  it("does not pass off a series that stopped years ago as the latest year, and takes the fresher source", () => {
    const old = { GB: Object.fromEntries(Array.from({ length: 11 }, (_, i) => [String(2009 + i), 100 + i])) }, fresh = { GB: { "2024": 200, "2025": 202 } };
    expect(officialFacts({ hpi: old }, "2027-01-02").GB.hpi_1y_pct).toBeUndefined();
    expect(officialFacts({ hpi: old, oecdHpi: fresh }, "2027-01-02").GB.hpi_1y_pct).toMatchObject({ value: 1, publisher: "OESO", period: "2024-2025" });
  });
  it("measures income by what households have, not by output per head, when that is known", () => {
    const y = (r: number, from = 2015) => ({ IE: Object.fromEntries(Array.from({ length: 11 }, (_, i) => [String(from + i), 100 * r ** i])) });
    const o = officialFacts({ hpi: y(1.05), income: y(1.1), incomeEur: y(1.1), homeIncome: y(1.05), homeIncomeEur: y(1.05) }, "2027-01-02").IE;
    expect(o.income_growth_pa.value).toBeCloseTo(5, 3);
    expect(o.price_to_income_vs_avg.value).toBeCloseTo(100, 3);
    expect(officialFacts({ hpi: y(1.05), income: y(1.1), incomeEur: y(1.1) }, "2027-01-02").IE.income_growth_pa.value).toBeCloseTo(10, 3);
  });
  it("is not fooled by the year a country took the euro", () => {
    const y = (f: (i: number) => number) => ({ HR: Object.fromEntries(Array.from({ length: 11 }, (_, i) => [String(2015 + i), f(i)])) });
    const o = officialFacts({ hpi: y((i) => 100 * 1.05 ** i), homeIncome: y((i) => (i < 8 ? 7.5 : 1) * 1000 * 1.05 ** i), homeIncomeEur: y((i) => 1000 * 1.05 ** i) }, "2027-01-02").HR;
    expect(o.price_to_income_vs_avg.value).toBeCloseTo(100, 3);
  });
  it("leaves a hole when the series is too short", () => {
    const o = officialFacts({ hpi: { RS: { "2024": 100, "2025": 105 } }, cpi: { RS: { "2024": 100, "2025": 104 } } }, "2027-01-02").RS;
    expect(o.real_hpi_10y_pa).toBeUndefined();
    expect(o.hpi_1y_pct!.value).toBe(5);
  });
  it("tries a failing source again, names one that stays down and keeps the rest", async () => {
    const tries: Record<string, number> = {};
    const get = (async (u: string) => {
      tries[u] = (tries[u] ?? 0) + 1;
      if (u.includes("prc_hpi_a?") && tries[u] === 1) return new Response("busy", { status: 500 });
      if (u.includes("prc_hpi_a?")) return new Response(JSON.stringify({ id: ["geo", "time"], size: [1, 1], value: { "0": 5 }, dimension: { geo: { category: { index: { BE: 0 } } }, time: { category: { index: { "2025": 0 } } } } }));
      return new Response("down", { status: 503 });
    }) as unknown as typeof fetch;
    const r = await fetchOfficial(get, 0);
    expect(r.tables).toEqual({ hpi: { BE: { "2025": 5 } } });
    expect(r.failed).toContain("bond (Eurostat): HTTP 503");
  });
});

describe("een deel van een bron dat weigert", () => {
  it("kost alleen zijn eigen landen, en wordt genoemd", async () => {
    const get = (async (u: string, o: RequestInit) => (o.headers as Record<string, string>)["accept-language"] !== "en" ? new Response("x", { status: 500 }) : !String(u).includes("oecd") ? new Response("x", { status: 503 }) : String(u).includes("GBR") ? new Response("REF_AREA,TIME_PERIOD,OBS_VALUE\nGBR,2025,120\n") : new Response("nee", { status: 500 })) as unknown as typeof fetch;
    const r = await fetchOfficial(get, 0);
    expect(r.tables.oecdHpi).toEqual({ GB: { "2025": 120 } });
    expect(r.failed.find((f) => f.startsWith("oecdHpi"))).toMatch(/4 van de 5 delen, HTTP 500/);
  });
});

describe("een sprong in één maand is geen huurgroei", () => {
  const series = (jump: number) => { const s: Record<string, number> = {}; let v = 100; for (let i = 0; i <= 36; i++) { const d = new Date(Date.UTC(2023, 10 + i, 1)); if (i) v *= i === 20 ? 1 + jump / 100 : 1.003; s[d.toISOString().slice(0, 7)] = v; } return s; };
  it("Kroatië +35% in een maand telt niet mee en wordt genoemd", () => {
    const g = rentGrowth(series(35))!;
    expect(g.pct).toBeGreaterThan(3); expect(g.pct).toBeLessThan(4); expect(g.skipped).toHaveLength(1);
  });
  it("een gewone verhoging telt wel", () => expect(rentGrowth(series(5))!.skipped).toEqual([]));
  it("snelle inflatie, zoals in Turkije, is geen sprong", () => { const s: Record<string, number> = {}; let v = 1; for (let i = 0; i <= 36; i++) { s[new Date(Date.UTC(2023, 10 + i, 1)).toISOString().slice(0, 7)] = v; v *= i === 3 ? 1.115 : 1.045; } expect(rentGrowth(s)!.skipped).toEqual([]); });
});
