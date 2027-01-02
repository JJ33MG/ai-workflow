import { describe, expect, it } from "vitest";
import { type WFact, readyPct, sure, weakest } from "../src/lib/wealthFacts.js";
import { type Quotes, type StockRow, alertsFor, rankings, stockLabel } from "../src/lib/wealthIdeas.js";
const now = new Date("2027-01-10T00:00:00Z");
const f = (o: Partial<WFact> = {}): WFact => ({ value: 0.2, unit: "%", period: "2026", publisher: "a", url: "https://a.com/x", accessed: "2027-01-02", opened: true, kind: "reported", ...o });
const row = (o: { symbol?: string; score?: number | null; action?: string; verdict?: string; critical?: string[]; price?: number; base?: number; entry?: number; sector?: string } = {}): StockRow => ({ symbol: o.symbol ?? "AAA", name: o.symbol ?? "AAA", sector: o.sector ?? "tech", themes: [], at: "", priceAt: "", source: "", figures: { growth5: 10, fcf: 1 }, valuation: { price: o.price ?? 100, currency: "USD", base: o.base ?? 120, entry: o.entry ?? 90, dividendYieldPct: 0, fcfYieldPct: 5 }, score: { score: o.score === undefined ? 70 : o.score, known: 1, parts: [{ id: "growth", name: "", weight: 10, points: 5, why: "" }, { id: "risk", name: "", weight: 10, points: 5, why: "stabiel" }], critical: o.critical ?? [], confidence: "Medium", verdict: o.verdict ?? "Attractive at current valuation", action: o.action ?? "Consider a position", implied: { bear: 0, base: 0, bull: 0 } } }) as unknown as StockRow;

describe("figures with two sources", () => {
  it("knows one source, two that agree and two that do not", () => {
    expect(sure(f())).toBe("one");
    expect(sure(f({ url2: "https://b.com", value2: 0.2 }))).toBe("two");
    expect(sure(f({ url2: "https://b.com", value2: 0.25 }))).toBe("contradiction");
  });
  it("looks up a contradiction before a single source, and leaves alone what it tried lately", () => {
    const facts = { "etf:1": { ter_pct: f() }, "etf:2": { ter_pct: f({ url2: "https://b.com", value2: 0.5 }) }, "etf:3": { top10: f({ value: [] }) } };
    expect(weakest(facts, [], now)).toMatchObject({ asset: "etf:2", why: "contradiction" });
    expect(weakest(facts, [{ asset: "etf:2", field: "ter_pct", at: "2027-01-09T00:00:00Z" }], now)).toMatchObject({ asset: "etf:1" });
    expect(readyPct(facts, now)).toMatchObject({ pct: 0, of: 2 });
  });
});
describe("labels, rankings and alerts", () => {
  it("never calls a company a candidate before somebody argued against it", () => {
    expect(stockLabel(row())).toBe("research");
    expect(stockLabel(row(), "same")).toBe("consider");
    expect(stockLabel(row(), "weaker")).toBe("weakness");
    expect(stockLabel(row({ action: "Avoid" }), "stronger")).toBe("avoid");
  });
  it("keeps a company with a critical risk or without a score out of every list", () => {
    const r = rankings([row({ symbol: "GOOD" }), row({ symbol: "RISK", score: 95, critical: ["schuld"] }), row({ symbol: "NONE", score: null })], [], null);
    expect(r.stocks.map((x) => x.id)).toEqual(["GOOD"]);
    expect(r.undervalued.map((x) => x.id)).toEqual(["GOOD"]);
  });
  it("only names the deepest fall, a crossed entry price and a mix that wandered, without his amounts", () => {
    const q = { at: "", list: { ACWI: { offTopPct: -21 }, AAA: { value: 85 } } } as unknown as Quotes;
    const a = alertsFor(q, [row(), row({ symbol: "BBB", critical: ["x"] })], [{ kind: "btc", nowPct: 40, targetPct: 5 }]);
    expect(a.map((x) => x.key)).toEqual(["world20", "entry:AAA", "drift:btc"]);
    expect(a.map((x) => x.line).join(" ")).not.toContain("€");
    expect(alertsFor({ at: "", list: {} }, [row()], [])).toEqual([]);
  });
});
