// European Real Estate Intelligence (Jarne, 1 Jan): its memory only grows, a number counts when two searches agree.
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const { db } = await import("../src/db.js");
const A = await import("../src/agents/vastgoed.js");
const now = new Date("2027-01-03T10:00:00Z");
type Ans = { value: number; url: string } | null;
/** Two searches; each sees only its own answer. */
const deps = (a: Ans, b: Ans, seen: string[] = []) => ({
  web: vi.fn(async (o: { purpose: string; prompt: string }) => { seen.push(o.prompt); const x = o.purpose.endsWith("1") ? a : b; return { text: o.purpose, sources: x ? [{ url: x.url, title: "t" }] : [] }; }),
  json: vi.fn(async (o: { prompt: string }) => { const x = o.prompt.includes("estate_search_1") ? a : b; return { found: !!x, value: x?.value ?? 0, period: x ? "2026" : "", publisher: "x", url: x?.url ?? "", basis: "unknown", note: "" }; }),
}) as never;
const fact = (value: number, over = {}) => ({ value, unit: "%", period: "2025", publisher: "x", url: "https://old.eu/1", accessed: "2027-01-02", kind: "verified" as const, ...over });

describe.skipIf(!url)("the estate agent's memory", () => {
  beforeEach(async () => { await db.estateFact.deleteMany(); await db.estateSnapshot.deleteMany(); await db.setting.deleteMany({ where: { key: A.ESTATE_KEY } }); });
  afterAll(async () => { await db.estateFact.deleteMany(); await db.estateSnapshot.deleteMany(); await db.setting.deleteMany({ where: { key: A.ESTATE_KEY } }); });
  const held = async (iso: string, field: string) => (await A.estateCountries()).find((c) => c.iso === iso)!.facts[field];

  it("takes phase 1 in once, every number with its source", async () => {
    expect(await A.seed()).toBeGreaterThan(500);
    expect(await A.seed()).toBe(0);
    const c = await A.estateCountries();
    expect(c).toHaveLength(40);
    for (const x of c) for (const f of Object.values(x.facts)) expect(f!.url).toMatch(/^https?:\/\//);
  });
  it("takes the cities in once, apart from the countries", async () => {
    expect(await A.seedCities()).toBeGreaterThan(500); expect(await A.seedCities()).toBe(0);
    const c = await A.estateCities(); expect(c.length).toBeGreaterThan(40);
    for (const x of c) for (const f of Object.values(x.facts)) expect(f!.url).toMatch(/^https?:\/\//);
    expect((await A.estateCountries()).every((l) => !Object.keys(l.facts).includes("rent_m2_month"))).toBe(true);
    await A.seed(); const v = await A.estateView(now); expect(v.cityRank.length + v.cityUnknown.length).toBe(c.length); expect(v.names["PL:lodz"]).toBe("Łódź");
  });
  it("looks a city's number up twice, and takes another one next", async () => {
    await A.seed(); await A.seedCities(); const seen: string[] = [];
    const r = await A.cityRound({}, deps({ value: 11, url: "https://a.eu/x" }, { value: 11.5, url: "https://b.eu/y" }, seen), now) as { city: string; field: string; verdict: string };
    expect(r.verdict).toBe("confirmed"); expect(seen[0]).toMatch(/a city in /);
    const f = (await A.estateCities()).find((c) => c.id === r.city)!.facts[r.field]; expect(f).toMatchObject({ value: 11, url2: "https://b.eu/y" });
    expect(await A.cityRound({}, deps(null, null), now)).not.toMatchObject({ city: r.city, field: r.field });
  });
  it("adds and never overwrites: the old number stays, the newest counts", async () => {
    await A.addFacts([{ place: "PL", field: "cgt_pct", fact: fact(19) }], "onderzoek");
    expect(await A.addFacts([{ place: "PL", field: "cgt_pct", fact: fact(19, { accessed: "2027-01-09" }) }], "agent")).toBe(0);
    expect(await A.addFacts([{ place: "PL", field: "cgt_pct", fact: fact(0, { period: "2026" }) }], "agent")).toBe(1);
    expect((await held("PL", "cgt_pct"))!.value).toBe(0);
    expect(await db.estateFact.count({ where: { place: "PL", field: "cgt_pct" } })).toBe(2);
    expect(await A.addFacts([{ place: "PL", field: "cgt_pct", fact: fact(500) }], "agent")).toBe(0);
  });
  it("looks up the weakest number with two searches that hear nothing of each other or of what we hold", async () => {
    await A.addFacts([{ place: "BE", field: "gross_yield_pct", fact: fact(4.44) }], "onderzoek");
    const seen: string[] = [];
    const r = await A.lookupRound({}, deps({ value: 5.17, url: "https://a.eu/x" }, { value: 5.4, url: "https://b.eu/y" }, seen), now) as { iso: string; field: string; verdict: string };
    expect(r.verdict).toBe("confirmed");
    expect(await held(r.iso, r.field)).toMatchObject({ value: 5.17, url2: "https://b.eu/y", value2: 5.4 });
    expect(seen).toHaveLength(2);
    expect(seen.join(" ")).not.toMatch(/4\.44|5\.17|5\.4/);
    // The next round takes something else.
    expect(await A.lookupRound({}, deps(null, null), now)).not.toMatchObject({ iso: r.iso, field: r.field });
  });
  it("keeps what it had when two sources contradict each other, and remembers the quarrel", async () => {
    const r = await A.lookupRound({}, deps({ value: 4, url: "https://a.eu/x" }, { value: 9, url: "https://b.eu/y" }), now) as { iso: string; field: string; verdict: string };
    expect(r.verdict).toBe("contradiction");
    expect(await held(r.iso, r.field)).toBeUndefined();
    expect((await A.estateView(now)).conflicts[0]).toMatchObject({ iso: r.iso, field: r.field });
  });
  it("does not believe a page the search never opened", async () => {
    const d = deps({ value: 5, url: "https://a.eu/x" }, null) as unknown as { web: ReturnType<typeof vi.fn> };
    d.web.mockResolvedValue({ text: "x estate_search_1", sources: [{ url: "https://other.eu", title: "" }] });
    expect(await A.lookupRound({}, d as never, now)).toMatchObject({ verdict: "nothing" });
  });
  it("reads a change in the law once, and looks the number it touches up again", async () => {
    await A.seed();
    const top = (await import("../src/lib/vastgoed.js")).rankCountries(await A.estateCountries());
    if (!top.ranked.length) for (const iso of ["IE"]) for (const k of ["income_growth_pa", "population_5y_pa", "real_hpi_10y_pa", "price_to_income_vs_avg", "rent_growth_3y_pa", "net_migration_per_1000", "gdp_growth_3y_pa", "unemployment_pct", "rule_of_law", "bond_yield_pct", "mortgage_rate_pct"]) await A.addFacts([{ place: iso, field: k, fact: fact(2) }], "officieel");
    const d = { web: vi.fn(async () => ({ text: "n", sources: [{ url: "https://gov.eu/law", title: "" }] })), json: vi.fn(async () => ({ changes: [{ title: "Hogere taks", what: "Beslist.", url: "https://gov.eu/law", date: "2027-01", fields: ["buyer_costs_pct", "onzin"] }, { title: "verzonnen", what: "", url: "https://nergens.eu", date: "", fields: [] }] })) } as never;
    const r = await A.newsRound({}, d, now) as { iso: string; changes: number; lookAgain: string[] };
    expect(r).toMatchObject({ changes: 1, lookAgain: ["buyer_costs_pct"] });
    expect((await held(r.iso, "buyer_costs_pct"))!.accessed).toBe("2000-01-01");
    await db.setting.deleteMany({ where: { key: A.ESTATE_KEY } });
    expect(await A.newsRound({}, d, now)).toMatchObject({ changes: 0 });
  });
  it("keeps every ranking and says what moved", async () => {
    await A.seed();
    await A.takeSnapshot(new Date("2027-01-03")); await A.takeSnapshot(new Date("2027-01-10"));
    expect((await A.estateView(now)).history.map((h) => h.day)).toEqual(["2027-01-03", "2027-01-10"]);
  });
});
