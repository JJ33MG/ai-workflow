// The yardsticks and questions that were missing (gaps 2, 7, 8, 10, 12, 14 and 16, 2 Jan).
import { describe, expect, it } from "vitest";
import { belowCash, fundsOf, research } from "../src/agents/wealth.js";
import { type Quotes, type StockRow, alertsFor, challenge, generalClass, rankings, themeCheck } from "../src/lib/wealthIdeas.js";
import { scoreBond, scoreCoin } from "../src/lib/wealthScore.js";
import { type Company, addPeers, value } from "../src/lib/wealthStocks.js";
const row = (o: { symbol?: string; score?: number; critical?: string[]; price?: number; base?: number | null; asOf?: string; implied?: number | null; themes?: string[]; pe?: number; sector?: string } = {}) => ({ symbol: o.symbol ?? "AAA", name: o.symbol ?? "AAA", sector: o.sector ?? "semis", themes: o.themes ?? ["semis"], figures: { asOf: o.asOf ?? "2026-09-30", boom: false }, valuation: { price: o.price ?? 100, currency: "USD", base: o.base === undefined ? 100 : o.base, entry: 85, pe: o.pe ?? 20, dividendYieldPct: 0 }, score: { score: o.score ?? 70, critical: o.critical ?? [], confidence: "High", verdict: "Fairly valued", action: "", parts: [{ id: "fit", why: "weegt al 3% in de wereld-ETF" }], implied: { base: o.implied === undefined ? 7 : o.implied } } }) as unknown as StockRow;
const co = (o = {}): Company => ({ name: "x", years: [], peYears: [10, 10, 10, 10, 10], revenue: 100e9, netIncome: 20e9, fcf: null, equity: 200e9, netDebt: null, shares: 1e9, dividends: 6, growth5: 5, growth3: 5, earningsGrowth5: 5, roe: 15.5, ebitda: null, boom: false, usualMargin: null, buybacks: 5e9, dividendsPaid: 6e9, ...o }) as unknown as Company;

describe("other ways to look at a price", () => {
  it("dividend, own capital and buybacks stand beside the range, never in it", () => {
    const v = value(co(), { value: 200, currency: "USD" }, { financial: true }), by = (n: string) => v.checks!.find((c) => c.name === n)!;
    expect(v.base).toBe(200); expect(v.methods).toHaveLength(1); expect(by("Eigen vermogen").perShare).toBeCloseTo(400, 6); expect(by("Alleen het dividend").perShare).toBeGreaterThan(100); expect(v).toMatchObject({ payoutPct: 30, buybackPct: 2.5, paidOutOfCashPct: null });
    expect(value(co({ dividends: 0 }), { value: 200, currency: "USD" }).checks).toEqual([]); expect(value(co({ fcf: 22e9 }), { value: 200, currency: "USD" }).paidOutOfCashPct).toBe(50);
  });
  it("compares with at least three companies like it, never with itself", () => {
    const l = [10, 20, 30, 100].map((pe, i) => row({ symbol: `S${i}`, pe })); addPeers(l as never); addPeers(l as never); expect(l[0].valuation.checks).toHaveLength(1); expect(l[0].valuation.checks![0].perShare).toBeCloseTo((100 / 10) * 30, 6); const two = [row(), row({ symbol: "B" })]; addPeers(two as never); expect(two[0].valuation.checks).toEqual([]);
  });
});
describe("each kind its own yardstick", () => {
  const funds = fundsOf(research().r.facts), f = (isin: string, sensitivity?: number) => { const x = funds.get(isin)!; return { ...x, facts: { ...x.facts, ...(sensitivity ? { rate_sensitivity: { value: sensitivity, period: "", url: "", opened: true } } : {}) } }; };
  it("a bond fund is judged on rate and rate risk, not on how many bonds it holds", () => {
    const s = scoreBond(f("LU0290355717", 7), { yieldPct: 3, cashPct: 2.7 }); expect(s.parts.map((p) => p.id)).not.toContain("spread"); expect(s.score).toBeGreaterThan(30); expect(scoreBond(f("LU0290355717", 7), { yieldPct: 4.5, cashPct: 2.7 }).score!).toBeGreaterThan(s.score!);
    expect(scoreBond(f("IE00B0M62X26"), { yieldPct: null, cashPct: 2.7 }).score).toBeNull();
  });
  it("how settled a coin is follows from what it is worth, and is unknown without that", () => {
    const h = { years: 8, cagrPct: 30, volPct: 80, maxDrawdownPct: 80, corrWorld: 0.4 }, p = (c?: number) => scoreCoin("btc", h, -60, c).parts[0].points; expect(p()).toBeNull(); expect(p(948)!).toBeGreaterThan(p(189)!);
  });
  it("a bond that pays less than the money market is never one to buy, whatever its points", () => {
    const s = { score: 80, critical: [], parts: [], known: 100, confidence: "High" as const }; expect(generalClass("bond", s).label).toBe("consider"); expect(generalClass("bond", s, true)).toMatchObject({ label: "weakness" }); expect(generalClass("bond", s, true).why).toContain("geldmarkt");
    const m = (estr: number) => ({ ...research().r.facts, "market:now": { ...research().r.facts["market:now"], "money.estr": { ...research().r.facts["market:now"]["money.estr"], value: estr } }, "etf:IE00B4WXJJ64": { ...research().r.facts["etf:IE00B4WXJJ64"], dividend_yield_pct: { value: 2.5, period: "2026-12", url: "", opened: true } } }) as never, f = funds.get("LU0290355717")!;
    expect(belowCash(f, m(3))).toBe(true); expect(belowCash(f, m(2))).toBe(false);
  });
  it("crypto is always speculative; a small fund is avoided; a good world fund can be the core", () => {
    const s = (score: number | null, critical: string[] = []) => ({ score, critical, parts: [], known: 100, confidence: "High" as const }); expect(generalClass("coin", s(95))).toMatchObject({ speculative: true, label: "research" }); expect(generalClass("world", s(80)).label).toBe("consider"); expect(generalClass("side", s(90, ["Klein fonds"])).label).toBe("avoid"); expect(generalClass("bond", s(null)).label).toBe("research");
  });
  it("crypto and metals have their own list", () => expect(rankings([], [], null, { crypto: [{ id: "a", name: "a", score: 1, verdict: "", why: "" }, { id: "b", name: "b", score: 2, verdict: "", why: "" }], metals: [] }).crypto.map((x) => x.id)).toEqual(["b", "a"]));
});
describe("the questions the committee must also answer", () => {
  it("one company needs to promise clearly more than the world fund", () => { const o = { worldMid: 6, cashPct: 2.7 }; expect(challenge(row({ implied: 7 }), o).worldWins).toBe(true); expect(challenge(row({ implied: 11 }), o).worldWins).toBe(false); expect(challenge(row({ implied: null }), o).better).toContain("wereld-ETF"); });
  it("a theme gets a place only when it is not overheated and its companies are not too dear", () => {
    const t = (stage: string, l: StockRow[], certainty = "high") => themeCheck({ id: "semiconductors", stage, certainty }, l), ok = [row(), row({ symbol: "B" })];
    expect(t("growing", ok)).toMatchObject({ place: true, maxPct: 5 }); expect(t("overheated", ok).place).toBe(false); expect(t("growing", ok, "low").place).toBe(false); expect(t("growing", [row({ price: 150 }), row({ symbol: "B", price: 140 })]).why).toContain("45%"); expect(t("growing", []).place).toBe(false);
  });
});
describe("alerts that explain themselves", () => {
  const q = (list: object) => ({ at: "", list }) as unknown as Quotes;
  it("worse figures only when new figures were filed, and only for companies that matter to him", () => {
    const before = [row({ score: 80 })], now = [row({ score: 60, asOf: "2026-12-31" })], go = (rows: StockRow[], watch: string[]) => alertsFor(q({}), rows, [], { before, watch: new Set(watch) }).map((a) => a.key);
    expect(go(now, ["AAA"])).toEqual(["worse:AAA:2026-12-31"]); expect(go(now, [])).toEqual([]); expect(go([row({ score: 60 })], ["AAA"])).toEqual([]);
    expect(alertsFor(q({}), [row({ score: 79, asOf: "2026-12-31", critical: ["Maakt nu verlies."] })], [], { before, watch: new Set(["AAA"]) })[0].what).toBe("Maakt nu verlies.");
  });
  it("a central bank, a single fund that falls alone, and crypto rules; each answers the five questions", () => {
    const a = alertsFor(q({ ACWI: { monthPct: -3 }, "X.DE": { monthPct: -18 }, "Y.DE": { monthPct: -12 } }), [], [], { rates: [{ id: "fed", name: "De Fed", was: "4.25-4.50", is: "4.00-4.25" }, { id: "ecb", name: "De ECB", was: 2.75, is: 2.75 }], funds: [{ symbol: "X.DE", name: "X" }, { symbol: "Y.DE", name: "Y" }], rules: [{ title: "MiCA", what: "x", url: "https://a.eu/1" }] });
    expect(a.map((x) => x.key.split(":")[0])).toEqual(["rate", "fund", "rule"]); expect(a[0].line).toContain("verlaagde"); for (const x of a) for (const k of ["what", "why", "thesis", "act", "need"] as const) expect(x[k]).toBeTruthy();
  });
});
