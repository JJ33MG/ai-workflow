// The investment radar (Jarne, 1 Dec): several signals at once, explained, never a buy order.
import { describe, expect, it } from "vitest";
import { DEFAULT_PLAN, filedQuarters, fundamentals, momentum, parseChart, parseFrame, parseTickers, planDeposit, prefilter, scoreCandidate } from "../src/lib/radar.js";

describe("radar: reading the free data", () => {
  it("reads SEC's ticker list and a frame of one period for all companies", () => {
    expect(parseTickers({ fields: ["cik", "name", "ticker", "exchange"], data: [[320193, "Apple Inc.", "AAPL", "Nasdaq"], ["x", "Bad", null, ""]] }))
      .toEqual([{ cik: 320193, name: "Apple Inc.", ticker: "AAPL", exchange: "Nasdaq" }]);
    const f = parseFrame({ data: [{ accn: "a", cik: 320193, entityName: "Apple", loc: "US-CA", start: "2025-07-01", end: "2025-09-30", val: 94_000_000_000 }] });
    expect(f.get(320193)).toEqual({ val: 94_000_000_000, end: "2025-09-30", start: "2025-07-01" });
    expect(parseFrame(null).size).toBe(0);
  });
  it("knows which quarters are filed by now (about 50 days after a quarter ends)", () => {
    expect(filedQuarters(new Date(Date.UTC(2026, 11, 1)), 3)).toEqual(["CY2026Q3", "CY2026Q2", "CY2026Q1"]);
    expect(filedQuarters(new Date(Date.UTC(2026, 10, 1)), 2)).toEqual(["CY2026Q2", "CY2026Q1"]); // Q3 ended 30 Sep: not yet
  });
  it("reads Yahoo's daily closes", () => {
    const s = parseChart({ chart: { result: [{ meta: { currency: "EUR" }, timestamp: [1, 2, 3], indicators: { quote: [{ close: [10, null, 12] }], adjclose: [{ adjclose: [10, null, 12] }] } }] } });
    expect(s).toEqual({ t: [1000, 3000], close: [10, 12], currency: "EUR" });
    expect(parseChart({ chart: { result: [] } })).toBeNull();
  });
});

describe("radar: the numbers behind the score", () => {
  it("turns quarters into growth, acceleration and margin", () => {
    // newest first: this year 130,120,110,100 · last year 100,95,90,85 · two years ago 80
    const f = fundamentals([130, 120, 110, 100, 100, 95, 90, 85, 80], [13, 12, 11, 10, 8, 8, 8, 8, 8])!;
    expect(f.revenueTtm).toBe(460);
    expect(f.growth).toBeCloseTo(460 / 370 - 1, 6);
    expect(f.qGrowth).toBeCloseTo(0.3, 6);
    expect(f.qGrowthYearAgo).toBeCloseTo(0.25, 6);
    expect(f.netMargin).toBeCloseTo(46 / 460, 6);
    expect(f.netMarginPrev).toBeCloseTo(32 / 370, 6);
    expect(fundamentals([null, 1, 1, 1], [])).toBeNull();
  });
  it("measures the trend from daily closes", () => {
    const closes = Array.from({ length: 300 }, (_, i) => 100 + i * 0.2);
    const m = momentum({ t: closes.map((_, i) => i), close: closes, currency: "USD" })!;
    expect(m.aboveMa200).toBe(true);
    expect(m.r6m).toBeCloseTo(closes[299] / closes[299 - 126] - 1, 6);
    expect(m.fromHigh).toBeCloseTo(0, 6);
  });
});

describe("radar: the score", () => {
  const good = { ticker: "GOOD", name: "Good Co", region: "VS" as const, marketCap: 20e9,
    f: { revenueTtm: 4e9, growth: 0.35, qGrowth: 0.4, qGrowthYearAgo: 0.25, netMargin: 0.15, netMarginPrev: 0.12, quarters: 9 },
    m: { r3m: 0.08, r6m: 0.25, r12m: 0.5, aboveMa200: true, fromHigh: -0.03, price: 50 }, insiderBuysUsd: 500_000 };
  it("ranks a fast-growing, speeding-up, profitable, fairly priced company with a starting trend high, and says why", () => {
    const s = scoreCandidate(good);
    expect(s.score).toBeGreaterThanOrEqual(70);
    expect(s.reasons.join(" ")).toMatch(/groeit/);
    expect(s.reasons.join(" ")).toMatch(/versnelt/);
    expect(s.reasons.join(" ")).toMatch(/bestuurders kochten/);
    expect(s.risks).toEqual([]);
  });
  it("names the risks and scores lower: shrinking, losses, very expensive, already up a lot", () => {
    const s = scoreCandidate({ ...good, marketCap: 200e9, f: { ...good.f, growth: -0.05, qGrowth: -0.1, qGrowthYearAgo: 0.1, netMargin: -0.2, netMarginPrev: -0.1 },
      m: { ...good.m, r12m: 3.5 }, insiderBuysUsd: 0 });
    expect(s.score).toBeLessThan(30);
    expect(s.risks.join(" ")).toMatch(/krimpt/);
    expect(s.risks.join(" ")).toMatch(/verlies/);
    expect(s.risks.join(" ")).toMatch(/al \+350% gestegen/);
  });
  it("prefilters on size, enough history and growth before fetching prices", () => {
    expect(prefilter({ f: good.f })).toBe(true);
    expect(prefilter({ f: { ...good.f, revenueTtm: 1e8 } })).toBe(false);
    expect(prefilter({ f: { ...good.f, growth: 0.01 } })).toBe(false);
    expect(prefilter({ f: null })).toBe(false);
  });
});

describe("radar: a deposit, whatever the amount", () => {
  const picks = [{ ticker: "A", name: "A Co", score: 80 }, { ticker: "B", name: "B Co", score: 70 }];
  it("first fills the core to 85%, then picks up to 4% each and 15% together", () => {
    const r = planDeposit(10_000, DEFAULT_PLAN, [], picks);
    expect(r.core.eur).toBe(8_500 + (1_500 - 800));
    expect(r.picks).toEqual([expect.objectContaining({ ticker: "A", eur: 400 }), expect.objectContaining({ ticker: "B", eur: 400 })]);
    expect(r.core.eur + r.picks.reduce((a, p) => a + p.eur, 0)).toBe(10_000);
  });
  it("a small deposit goes to the core when the picks would be too small", () => {
    const r = planDeposit(300, DEFAULT_PLAN, [], picks);
    expect(r.picks).toEqual([]);
    expect(r.core.eur).toBe(300);
  });
  it("never goes above the limits with what is already held", () => {
    const r = planDeposit(5_000, DEFAULT_PLAN, [{ ticker: "CORE", valueEur: 25_000, core: true }, { ticker: "A", valueEur: 1_400 }], picks);
    expect(r.picks.find((p) => p.ticker === "A")).toBeUndefined(); // A already at 4% of 31.4k ≈ 1.256k
    expect(r.picks.find((p) => p.ticker === "B")!.eur).toBeLessThanOrEqual(0.04 * 31_400);
  });
});

import { form4Buys, parseYahooSeries } from "../src/integrations/marketData.js";

describe("radar: insiders and European numbers", () => {
  it("adds up open-market purchases in a Form 4 and ignores sales and grants", () => {
    const tx = (code: string, sh: number, px: number) => `<nonDerivativeTransaction><transactionCoding><transactionCode>${code}</transactionCode></transactionCoding><transactionAmounts><transactionShares><value>${sh}</value></transactionShares><transactionPricePerShare><value>${px}</value></transactionPricePerShare></transactionAmounts></nonDerivativeTransaction>`;
    expect(form4Buys(`<ownershipDocument>${tx("P", 1000, 50)}${tx("S", 5000, 51)}${tx("A", 200, 0)}${tx("P", 10, 49.5)}</ownershipDocument>`)).toBeCloseTo(50_495, 6);
    expect(form4Buys("<x/>")).toBe(0);
  });
  it("reads Yahoo's annual fundamentals series", () => {
    const raw = { timeseries: { result: [
      { meta: { type: ["annualTotalRevenue"] }, annualTotalRevenue: [{ asOfDate: "2025-12-31", reportedValue: { raw: 9 } }, null, { asOfDate: "2024-12-31", reportedValue: { raw: 7 } }] },
      { meta: { type: ["annualNetIncome"] }, annualNetIncome: [{ asOfDate: "2025-12-31", reportedValue: { raw: 1 } }] },
    ] } };
    expect(parseYahooSeries(raw)).toEqual({ annualTotalRevenue: [{ date: "2024-12-31", value: 7 }, { date: "2025-12-31", value: 9 }], annualNetIncome: [{ date: "2025-12-31", value: 1 }] });
  });
});

import { cleanUniverse, fillQ4 } from "../src/lib/radar.js";

describe("radar: fixes after the first real scan (1 Dec)", () => {
  it("works out a missing fourth quarter from the full year minus the first three", () => {
    const quarters = ["CY2026Q3", "CY2026Q2", "CY2026Q1", "CY2025Q4", "CY2025Q3", "CY2025Q2", "CY2025Q1", "CY2024Q4", "CY2024Q3"];
    const row = [30, 28, 26, null, 24, 22, 20, null, 18];
    expect(fillQ4(row, quarters, { 2025: 100, 2024: 80 })).toEqual([30, 28, 26, 34, 24, 22, 20, null, 18]); // 2024: Q1-Q3 unknown
    expect(fillQ4([1, null], ["CY2026Q1", "CY2025Q4"], {})).toEqual([1, null]);
  });
  it("leaves out funds and trusts, and one of two listings with the same numbers", () => {
    const f = (rev: number) => ({ revenueTtm: rev, growth: 0.2, qGrowth: 0.2, qGrowthYearAgo: 0.1, netMargin: 0.1, netMarginPrev: 0.1, quarters: 9 });
    const out = cleanUniverse([
      { ticker: "USO", name: "United States Oil Fund, LP", f: f(5e9) },
      { ticker: "PAA", name: "PLAINS ALL AMERICAN PIPELINE LP", f: f(4e10) },
      { ticker: "PAGP", name: "PLAINS GP HOLDINGS LP", f: f(4e10) },
      { ticker: "ELF", name: "e.l.f. Beauty, Inc.", f: f(1.5e9) },
      { ticker: "XYZ", name: "Some Royalty Trust", f: f(9e8) },
    ]);
    expect(out.map((x) => x.ticker)).toEqual(["PAA", "ELF"]);
  });
  it("says 'this year' for annual numbers, not 'last quarter'", () => {
    const s = scoreCandidate({ ticker: "X.DE", name: "X", region: "Europa", marketCap: null, m: null,
      f: { revenueTtm: 100, growth: 0.3, qGrowth: 0.3, qGrowthYearAgo: 0.1, netMargin: 0.1, netMarginPrev: 0.08, quarters: 12, annual: true } });
    expect(s.reasons.join(" ")).toMatch(/dit jaar \+30% tegen \+10% vorig jaar/);
  });
});

describe("radar: a sharp run-up is a risk, not a reason", () => {
  it("names more than +80% in 6 months as a risk and does not praise the trend", () => {
    const s = scoreCandidate({ ticker: "RUN", name: "Run", region: "VS", marketCap: null, f: null,
      m: { r3m: 0.5, r6m: 1.31, r12m: 1.5, aboveMa200: true, fromHigh: -0.02, price: 10 } });
    expect(s.reasons.join(" ")).not.toMatch(/stijgende trend/);
    expect(s.risks.join(" ")).toMatch(/\+131% in 6 maanden/);
  });
});

import { annualFromConcept, weekly, yearRows } from "../src/lib/radar.js";

describe("radar: history for the charts", () => {
  it("thins daily closes to weekly points and keeps the last day", () => {
    const n = 1000;
    const s = { t: Array.from({ length: n }, (_, i) => i * 86_400_000), close: Array.from({ length: n }, (_, i) => 10 + i), currency: "USD" };
    const w = weekly(s, 200);
    expect(w.length).toBeLessThanOrEqual(201);
    expect(w[0]).toEqual([0, 10]);
    expect(w.at(-1)).toEqual([(n - 1) * 86_400_000, 10 + n - 1]);
  });
  it("reads yearly values from SEC's companyconcept and keeps the last five years", () => {
    const raw = { units: { USD: [{ val: 100, frame: "CY2021", form: "10-K" }, { val: 30, frame: "CY2022Q1", form: "10-Q" }, { val: 120, frame: "CY2022" }, { val: 5, form: "10-K" }] } };
    expect(annualFromConcept(raw)).toEqual({ 2021: 100, 2022: 120 });
    expect(yearRows({ 2019: 1, 2020: 2, 2021: 3, 2022: 4, 2023: 5, 2024: 6 }, { 2024: 1 })).toEqual([
      { year: 2020, revenue: 2, netIncome: null }, { year: 2021, revenue: 3, netIncome: null }, { year: 2022, revenue: 4, netIncome: null },
      { year: 2023, revenue: 5, netIncome: null }, { year: 2024, revenue: 6, netIncome: 1 },
    ]);
  });
});
