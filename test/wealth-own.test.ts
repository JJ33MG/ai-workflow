// What he owns, what it did, and what to do with it (gaps 1 and 2, 2 Jan).
import { describe, expect, it } from "vitest";
import { type Trade, currencies, improvements, judge, levelAt, positionsOf, readTrade, resultOf, yearlyPct } from "../src/lib/wealthOwn.js";
const now = new Date("2027-01-31T12:00:00Z"), known = new Map([["etf:A", { name: "Wereld", kind: "world" as const }]]);
const t = (o: Partial<Trade>): Trade => ({ id: "1", asset: "etf:A", name: "Wereld", kind: "world", side: "buy", date: "2025-01-31", units: 10, amountEur: 1000, feeEur: 0, ...o });
const price = (eur: number) => () => ({ eur, at: now.toISOString() });

describe("what he types in", () => {
  it("reads Belgian amounts and pieces, and refuses what cannot be", () => {
    expect(readTrade({ asset: "etf:A", side: "buy", date: "2026-05-01", units: "1,234", amountEur: "1.250,50", feeEur: "" }, known, now)).toMatchObject({ units: 1.234, amountEur: 1250.5, feeEur: 0, kind: "world" });
    expect(readTrade({ asset: "etf:A", date: "2026-05-01", units: "1.234", amountEur: "5" }, known, now).units).toBe(1.234);
    for (const bad of [{ date: "2028-01-01" }, { units: "" }, { asset: "etf:ZZ" }, { amountEur: "-5" }, { side: "gift" }]) expect(() => readTrade({ asset: "etf:A", side: "buy", date: "2026-05-01", units: 1, amountEur: 5, ...bad }, known, now)).toThrow();
    expect(readTrade({ asset: "other", name: "Ons huisje", kind: "reit", side: "buy", date: "2026-05-01", amountEur: 5 }, known, now)).toMatchObject({ asset: "other:ons huisje", units: null });
  });
});
describe("positions", () => {
  it("average cost, a sale takes its share, fees and dividend apart", () => {
    const [p] = positionsOf([t({ feeEur: 10 }), t({ date: "2025-06-01", amountEur: 2000 }), t({ side: "sell", date: "2026-01-01", units: 5, amountEur: 900, feeEur: 5 }), t({ side: "dividend", date: "2026-02-01", units: null, amountEur: 20 })], price(200));
    expect(p.units).toBe(15); expect(p.costEur).toBeCloseTo(3010 * 0.75, 6); expect(p.realisedEur).toBeCloseTo(895 - 752.5, 6); expect(p).toMatchObject({ valueEur: 3000, dividendsEur: 20, feesEur: 15 });
  });
  it("counts a split, refuses selling more than he had, and never invents a price", () => {
    expect(positionsOf([t({})], () => ({ eur: 50, at: "", splits: [{ t: Date.parse("2026-01-01") / 1000, ratio: 2 }] }))[0]).toMatchObject({ units: 20, valueEur: 1000 });
    expect(() => positionsOf([t({}), t({ side: "sell", units: 11, date: "2026-01-01" })], price(1))).toThrow(/meer dan je had/);
    expect(positionsOf([t({ asset: "other:x", units: null })], () => null)[0]).toMatchObject({ valueEur: 1000, priced: false, gainEur: null });
    expect(positionsOf([t({ asset: "coin:BTC" })], price(1), new Map([["coin:BTC", { valueEur: 1500, at: "" }]]))[0]).toMatchObject({ valueEur: 1500, gainEur: 500 });
  });
});
describe("against the world", () => {
  const world = { "2024-12": 100, "2025-01": 100, "2025-12": 110, "2026-12": 120 };
  it("puts the same money on the same day in a world fund", () => {
    expect(levelAt(world, 1.1, "2027-01-31", now)).toBeCloseTo(131.8, 1); expect(levelAt(world, 1, "2020-01-01", now)).toBeNull();
    const l = [t({})], r = resultOf(l, positionsOf(l, price(150)), world, 1.1, now)!; expect(r).toMatchObject({ paidInEur: 1000, valueEur: 1500, gainEur: 500, gainPct: 50 }); expect(r.worldEur).toBeCloseTo(1318, 0); expect(r.yearlyPct).toBeCloseTo(22.5, 0);
  });
  it("gives no yearly figure before a year has passed", () => expect(yearlyPct([{ date: "2026-12-01", eur: 100 }], 110, now)).toBeNull());
});
describe("what is underneath, and what to do with it", () => {
  it("names the money things are earned in, and says what it cannot see", () => {
    expect(currencies([{ pct: 50, kind: "world", countries: [{ name: "United States", weight_pct: 60 }, { name: "France", weight_pct: 10 }] }, { pct: 50, kind: "govt" }])).toEqual([{ name: "euro", pct: 55 }, { name: "dollar", pct: 30 }, { name: "onbekend", pct: 15 }]);
  });
  const plan = (kindPct: number) => ({ mix: { world: 0.8, btc: 0.05, stocks: 0.1 }, kindPct }), co = (o = {}) => ({ verdict: "Fairly valued", critical: [], label: "hold", ...o });
  it.each([
    [{ kind: "world", pct: 50 }, 50, "consider"], [{ kind: "world", pct: 80 }, 80, "hold"], [{ kind: "world", pct: 95 }, 95, "reduce"], [{ kind: "btc", pct: 20 }, 20, "reduce"], [{ kind: "eth", pct: 2 }, 2, "reduce"], [{ kind: "reit", pct: 2 }, 2, "hold"], [{ kind: "world", pct: 5, fundCritical: "Klein fonds." }, 5, "avoid"],
    [{ kind: "stocks", pct: 3, company: co({ verdict: "Avoid" }) }, 3, "sell"], [{ kind: "stocks", pct: 9, company: co() }, 9, "reduce"], [{ kind: "stocks", pct: 3, company: co({ verdict: "Overvalued" }) }, 3, "weakness"], [{ kind: "stocks", pct: 3, company: co({ label: "consider" }) }, 3, "consider"], [{ kind: "stocks", pct: 3, company: co({ label: "consider", stance: "weaker" }) }, 3, "weakness"], [{ kind: "stocks", pct: 3 }, 3, "hold"],
  ])("%o at %i%% of his money: %s", (h, k, c) => { const j = judge(h as never, plan(k)); expect(j.class).toBe(c); expect(j.why.length).toBeGreaterThan(10); expect(j.speculative).toBe(["btc", "eth"].includes(h.kind)); });
  it("finds double world funds and a dear one", () => {
    const l = improvements({ held: [{ name: "A", kind: "world", pct: 50, terPct: 0.45, category: "Equity, World" }, { name: "B", kind: "world", pct: 50, terPct: 0.14, category: "Equity, World" }], currencies: [], flags: [], lowestWorldTer: 0.07 }); expect(l).toHaveLength(2); expect(l.join()).toContain("0,45%");
  });
});
