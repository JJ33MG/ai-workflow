// What kept the figures old or ate the budget (the auditor's A, B and C, 2 Jan).
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const { db, getSetting } = await import("../src/db.js");
const W = await import("../src/agents/wealth.js");
const { refreshData } = await import("../src/agents/wealthRefresh.js");
const { parseFundPage, parseMsci, parseSeries } = await import("../src/integrations/markets.js");
const { extend, extendHistory, measure, payout, rateSensitivity } = await import("../src/lib/wealthHistory.js");
const { periodNl, ruleHolds, sentence } = await import("../src/lib/wealthText.js");
const { weakest } = await import("../src/lib/wealthFacts.js");
const now = new Date("2027-02-07T03:00:00Z");
const clear = async () => { await db.wealthFact.deleteMany(); await db.wealthReport.deleteMany(); await db.setting.deleteMany({ where: { key: { startsWith: "wealth." } } }); };
const fact = (o = {}) => ({ value: 2.75, unit: "%", period: "in force 1 Jan 2027", publisher: "x", url: "https://a.eu/1", accessed: "2027-01-02", opened: true, kind: "reported" as const, ...o });
const chart = (o: { from?: string; months?: number; step?: number; currency?: string; dividends?: { t: number; amount: number }[] } = {}) => { const days = Array.from({ length: o.months ?? 290 }, (_, i) => { const d = new Date(`${o.from ?? "2003-01"}-01T05:00:00Z`); d.setUTCMonth(d.getUTCMonth() + i); return { t: d.getTime() / 1000, close: 100 * (1 + (o.step ?? 0)) ** i, adj: 100 * (1 + (o.step ?? 0)) ** i }; }); return { symbol: "X", name: "X", price: { value: days.at(-1)!.close, currency: o.currency ?? "EUR", at: now.toISOString() }, prevClose: null, days, splits: [], dividends: o.dividends ?? [], high52: null, low52: null }; };

describe("reading official figures", () => {
  it("takes the last figure of a series, whatever the order of its columns, and skips an empty one", () => {
    expect(parseSeries("KEY,TIME_PERIOD,OBS_VALUE\nA,2026-11,3.7\n")).toEqual([{ period: "2026-11", value: 3.7 }]);
    expect(parseSeries("observation_date,DGS10\n2026-12-30,5.06\n2026-12-31,.\n2027-01-01,\n")).toEqual([{ period: "2026-12-30", value: 5.06 }]);
  });
  const sheet = (rows: string[]) => ["MSCI X", "INDEX PERFORMANCE — NET RETURNS (%)", "1 Mo", "1 Yr", "YTD", ...rows, "FUNDAMENTALS  (JAN 29, 2027)", "Div Yld (%)", "P/E", "P/E Fwd", "P/BV", "1.66", "19.52", "na", "3.56", "INDEX RISK AND RETURN"];
  it("reads a region's fact sheet, leaves out what it does not give, and refuses one that is built differently", () => {
    expect(parseMsci(sheet(["MSCI X", "-3.08", "8.88", "7.76"]))).toEqual([{ name: "MSCI X", asOf: "2027-01-29", figures: { ret_1y: 8.88, ret_ytd: 7.76, div_yield: 1.66, trailing_pe: 19.52, price_to_book: 3.56 } }]);
    expect(() => parseMsci(sheet(["MSCI X", "-3.08", "8.88"]))).toThrow();
  });
  it("reads a fund's page", () => {
    const c = (id: string, v: string) => `<span data-testid="${id}">${v}</span>`;
    expect(parseFundPage(`<td data-testid="etf-basics_label_fund-size">Fund size</td><td>EUR 62,402 m</td>${c("tl_etf-basics_value_ter", "0.14% p.a.")}${c("tl_etf-holdings_top-holdings_count", "out of 3,556")}${c("tl_etf-holdings_countries_value_name", "United States")}${c("tl_etf-holdings_countries_value_percentage", "60.61%")}${c("tl_etf-holdings_reference-date", "As of 30/11/2026")}`))
      .toEqual({ asOf: "2026-11-30", figures: { ter_pct: 0.14, holdings: 3556, aum_eur_m: 62402, countries: [{ name: "United States", weight_pct: 60.61 }] } });
  });
});

describe("words under a figure", () => {
  it("names the new number and its month, never the old one, and keeps the old words when nothing changed", () => {
    expect(sentence("market:now", "ecb.deposit_facility_rate", fact({ value: 2.5, period: "2027-02-04" }), fact({ text: "De ECB-rente is 2,75%." }))).toBe("De rente die banken bij de ECB krijgen is 2,5% (4 februari 2027).");
    expect(sentence("market:now", "ecb.deposit_facility_rate", fact(), fact({ text: "De ECB-rente is 2,75%." }))).toBe("De ECB-rente is 2,75%.");
    expect(sentence("tax:CZ", "iets", fact({ value: "langer dan 3 jaar" }))).toBeNull();
    expect(periodNl("as shown on page, 2 January 2027")).toBe("2 januari 2027"); expect(periodNl("model of something")).toBe("");
  });
  it("a rule holds when its own numbers are still named twice, and has changed when both sites name others", () => {
    expect(ruleHolds("more than 3", "langer dan 3 jaar", "3 jaar en een dag")).toBe("same");
    expect(ruleHolds("more than 3", "langer dan 5 jaar", "meer dan 5 jaar")).toBe("changed");
    expect(ruleHolds("more than 3", "langer dan 5 jaar", "3 jaar")).toBe("unclear"); expect(ruleHolds("abolished", "bestaat niet", "weg")).toBe("unclear");
  });
});

describe("the history grows", () => {
  const old = Object.fromEntries(["2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"].map((m, i) => [m, 200 * 1.01 ** i]));
  it("links new months on, and refuses a series that does not match what we had", () => {
    const fresh = Object.fromEntries([...Object.keys(old), "2027-01"].map((m, i) => [m, 10 * 1.01 ** i]));
    expect(extend(old, fresh)["2027-01"]).toBeCloseTo(200 * 1.01 ** 7, 6);
    expect(() => extend(old, { ...fresh, "2026-12": 20 })).toThrow(/2026-12/);
    const r = extendHistory({ made: "2027-01-02", source: "", notes: {}, series: { world: old, em: old } }, { world: fresh, em: { ...fresh, "2026-12": 20 } }, now);
    expect(r.added).toEqual(["world"]); expect(r.history.series.em).toEqual(old); expect(r.refused).toHaveLength(1);
  });
  it("measures only periods a fund really has, dividends and the pull of the rate", () => {
    expect(measure({ ...chart({ months: 20, step: 0.01, from: "2025-07" }) } as never)).not.toHaveProperty("xetra_return_3y_cum_pct");
    const t = now.getTime() / 1000, d = (y: number, amount: number) => ({ t: t - y * 365.25 * 86400, amount });
    expect(payout(chart({ dividends: [d(0.5, 2), d(5.5, 1), d(7, 1)] }) as never)).toMatchObject({ yieldPct: 2, years: 7 }); expect(payout(chart() as never)).toBeNull();
    const rate: Record<string, number> = {}, fund: Record<string, number> = {}; let r = 2, f = 100; for (let i = 0; i < 48; i++) { const m = new Date(Date.UTC(2023, i, 15)).toISOString().slice(0, 7), up = i % 3 ? 0.1 : -0.15; r += up; f *= 1 - 0.07 * up; rate[m] = r; fund[m] = f; }
    expect(rateSensitivity(fund, rate, "2026-12")!.points).toBeCloseTo(7, 1);
  });
});

describe.skipIf(!url)("in the database", () => {
  beforeEach(clear); afterAll(clear);
  const row = (field: string, data: object, by = "agent", asset = "tax:CZ") => db.wealthFact.create({ data: { asset, field, data, by } });
  it("a note to check is never read back as a figure, so it is never looked up again", async () => {
    await row("cz_rate", fact(), "onderzoek"); await row("check:cz_rate", fact()); await row("check:check:cz_rate", fact());
    const f = await W.wealthFacts(); expect(Object.keys(f["tax:CZ"])).toEqual(["cz_rate"]);
    expect(weakest(f, [{ asset: "tax:CZ", field: "cz_rate", at: now.toISOString() }], now)).toBeNull();
  });
  it("a figure that changed has words again, also one that was stored without", async () => {
    await W.seedWealth(); await row("be_cgt_rate", fact({ value: 12, period: "from 1 January 2028", text: null }), "agent", "tax:BE");
    expect((await W.wealthFacts())["tax:BE"].be_cgt_rate.text).toBe("België: belasting op de winst bij verkoop: 12% (1 januari 2028).");
  });
  it("a rule in words that changed stands on the page to be checked; one that still holds gets its second source", async () => {
    const deps = (v: string) => ({ web: vi.fn(async (o: { purpose: string }) => ({ text: o.purpose, sources: [{ url: o.purpose.endsWith("1") ? "https://a.eu/1" : "https://b.eu/2" }] })), json: vi.fn(async (o: { prompt: string }) => ({ found: true, value: v, period: "2027", publisher: "x", url: o.prompt.includes("wealth_search_1") ? "https://a.eu/1" : "https://b.eu/2" })) }) as never;
    await row("cz_test", fact({ value: "more than 3", unit: "years", text: "Langer dan 3 jaar.", url: "https://c.eu" }), "onderzoek");
    expect(await W.lookupRound({}, deps("langer dan 5 jaar"), now)).toMatchObject({ verdict: "changed" });
    expect((await W.wealthFacts())["tax:CZ"].cz_test.value).toBe("more than 3");
    expect((await W.wealthView(now)).checks).toMatchObject([{ asset: "tax:CZ", was: "Langer dan 3 jaar.", value: "langer dan 5 jaar" }]);
    await clear(); await row("cz_test", fact({ value: "more than 3", unit: "years", text: "Langer dan 3 jaar.", url: "https://c.eu" }), "onderzoek");
    expect(await W.lookupRound({}, deps("langer dan 3 jaar"), now)).toMatchObject({ verdict: "confirmed" });
    expect((await W.wealthFacts())["tax:CZ"].cz_test).toMatchObject({ text: "Langer dan 3 jaar.", url2: "https://a.eu/1" });
  });
  it("the weekly refresh replaces rates, regions and fund figures, keeps a date with each, and one dead source stops nothing", async () => {
    await W.seedWealth(); const day = { period: "2027-02-05", value: 2.5 };
    const src = { series: vi.fn(async (u: string) => { if (u.includes("HICP/M.BE")) throw new Error("weg"); return day; }), csv: async () => "TIME_PERIOD,OBS_VALUE\n2027-01-29,3", chart: vi.fn(async () => chart({ months: 290 })), msci: vi.fn(async () => [{ name: "MSCI X", asOf: "2027-01-29", figures: { trailing_pe: 21 } }]), fundPage: vi.fn(async () => ({ asOf: "2027-01-31", figures: { ter_pct: 0.5, holdings: 9 } })) };
    const r = await refreshData({}, src as never, now, 0); expect(r.changed).toBeGreaterThan(50); expect(r.failed).toBeGreaterThan(0);
    const f = await W.wealthFacts(), mk = f["market:now"];
    expect(mk["ecb.deposit_facility_rate"]).toMatchObject({ value: 2.5, direct: true, text: "De rente die banken bij de ECB krijgen is 2,5% (5 februari 2027)." }); expect(mk["inflation.belgium.hicp"].value).toBe(5.1); expect(mk["msci_latam.trailing_pe"]).toMatchObject({ value: 21, period: "2027-01-29" });
    // A cost from one source never replaces one from two: it becomes the next thing to look up.
    expect(f["etf:IE00BK5BQT80"].ter_pct).toMatchObject({ value: 0.14, value2: 0.5 }); expect(f["etf:IE00BK5BQT80"].holdings.value).toBe(9);
    expect(weakest(f, [], now)).toMatchObject({ field: "ter_pct", why: "contradiction" });
    expect(((await getSetting(W.HISTORY_KEY)) ?? null)).toBeNull(); // a flat line does not match the real past, so it was refused
    expect((await refreshData({}, src as never, now, 0)).changed).toBeLessThan(5);
  });
  it("planned days that a news round found join the calendar, past ones leave it", async () => {
    await row("calendar", { date: "2027-06-10", what: "Rentebesluit eurozone (ECB)", url: "https://a.eu" }, "agent", "world"); await row("calendar", { date: "2027-01-20", what: "oud", url: "https://a.eu" }, "agent", "world");
    const c = await W.calendarNow(now); expect(c.at(-1)).toMatchObject({ date: "2027-06-10" }); expect(c.every((e) => e.date >= "2027-02-07")).toBe(true);
  });
});
