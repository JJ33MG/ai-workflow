// From his answers to euros: extra money, the month, tax, brokers, income (gaps 3, 4, 5 and 9, 2 Jan).
import { describe, expect, it } from "vitest";
import { research } from "../src/agents/wealth.js";
import { afterTax, brokerCosts, deploy, incomeOf, incomeTable, monthPlan } from "../src/lib/wealthPlan.js";
import { type Investor, advise } from "../src/lib/wealthProfile.js";
const { h, r } = research(), now = new Date("2027-02-01T07:00:00Z"), tax = { CZ: r.facts["tax:CZ"], BE: r.facts["tax:BE"] };
const full: Investor = { fixedCosts: 1000, buffer: 6000, debts: [], monthly: 1000, years: 20, maxFallPct: 45, reaction: "wait", residency: "CZ" };
const plan = (p: Investor, o = {}) => monthPlan({ profile: p, advice: advise(p)!, held: [], fund: (k) => (k === "stocks" ? null : { name: `Fonds ${k}`, ticker: k, isin: k }), price: () => ({ value: 100, currency: "EUR", offTopPct: -10 }), companies: [], market: r.facts["market:now"], before: null, now, ...o });

describe("extra money", () => {
  it("first the reserve, dear loans and money he needs soon; the rest in four ways", () => {
    const p = { ...full, buffer: 2000, startCapital: 20_000, debts: [{ name: "kaart", amountEur: 1000, ratePct: 14 }, { name: "huis", amountEur: 90_000, ratePct: 3 }], bigExpense: 3000, bigExpenseYears: 2 }, d = deploy(p, advise(p)!, h)!;
    expect(d.minus.map((m) => m.eur)).toEqual([4000, 1000, 3000]); expect(d.leftEur).toBe(12_000); expect(d.ways.map((w) => w.months)).toEqual([0, 3, 6, 12]); for (const w of d.ways) expect(w.worstEur).toBeLessThan(w.midEur);
  });
  it("never invests more than the savings next to the reserve, and says so when nothing is left", () => {
    const p = { ...full, startCapital: 10_000, savings: 7000 }; expect(deploy(p, advise(p)!, h)!.leftEur).toBe(1000);
    const q = { ...full, buffer: 0, startCapital: 5000 }, d = deploy(q, advise(q)!, h)!; expect(d.leftEur).toBe(0); expect(d.ways).toEqual([]); expect(deploy(full, advise(full)!, h)).toBeNull();
  });
});
describe("answers that were asked and never used", () => {
  it("own companies only for who can bear them, never above 20%, and the fall he can stand still holds", () => {
    for (const ownPicks of ["0", "10", "20"] as const) for (const maxFallPct of [10, 20, 30, 45]) { const a = advise({ ...full, ownPicks, maxFallPct })!; expect(a.mix.stocks ?? 0).toBeLessThanOrEqual(0.2); expect(a.fallPct).toBeLessThanOrEqual(maxFallPct + 1e-9); expect(Object.values(a.mix).reduce((x, y) => x + y!, 0)).toBeCloseTo(1, 9); }
    expect(advise({ ...full, ownPicks: "20", reaction: "sell" })!.mix.stocks).toBeUndefined(); expect(advise({ ...full, ownPicks: "20", reaction: "sell" })!.warnings.join()).toContain("Losse bedrijven");
  });
  it("moving back and a missing pension are named", () => { const w = advise({ ...full, backToBelgium: "maybe", pension: "none" })!.warnings.join(); expect(w).toContain("België"); expect(w).toContain("DIP"); });
});
describe("the month", () => {
  const sum = (p: ReturnType<typeof plan>) => p.lines.reduce((n, l) => n + l.eur, 0);
  it("spends the whole amount, each line with its reason, value, risk and alternative", () => { const p = plan(full); expect(sum(p)).toBe(1000); for (const l of p.lines) for (const k of ["why", "value", "risk", "instead"] as const) expect(l[k].length).toBeGreaterThan(3); });
  it("a company only when it passes, at most 5% of everything; otherwise the world fund", () => {
    const p = { ...full, ownPicks: "20" as const }, held = [{ kind: "world" as const, valueEur: 9000 }], with1 = plan(p, { held, companies: [{ symbol: "AAA", name: "Aaa", price: "10 USD", value: "x" }] }), none = plan(p, { held });
    expect(with1.lines.find((l) => l.name === "Aaa")!.eur).toBeLessThanOrEqual(500); expect(sum(with1)).toBe(1000); expect(none.lines.some((l) => l.kind === "stocks")).toBe(false); expect(none.note).toContain("Geen enkel bedrijf"); expect(sum(none)).toBe(1000);
  });
  it("says what changed since last month, or that nothing did", () => { const a = plan(full); expect(plan(full, { before: a })).toMatchObject({ same: true, changes: [] }); expect(plan({ ...full, monthly: 500 }, { before: a }).changes[0]).toContain("Maandbedrag"); });
});
describe("after tax and cost", () => {
  it("uses the stored rules: old money free in Czechia, a yearly exemption in Belgium", () => {
    const [cz, be] = afterTax({ initial: 0, monthly: 500, annualPct: 6, years: 20 }, tax, 24), long = 500 * 240; expect(cz.taxEur).toBeGreaterThan(0); expect(cz.taxEur).toBeLessThan(500); expect(be.taxEur).toBeCloseTo((be.netEur + be.taxEur - long - 10_000) * 0.1, 2);
    expect(afterTax({ initial: 1000, monthly: 0, annualPct: 6, years: 2 }, tax, 24)[0].taxEur).toBe(0); expect(afterTax({ initial: 1, monthly: 1, annualPct: 1, years: 1 }, { CZ: {}, BE: {} }, 24)).toEqual([]);
  });
  it("adds up a broker's year from its own price list, and marks his own", () => {
    const list = r.platforms.map((p) => ({ ...p, facts: r.facts[`broker:${p.id}`] ?? {} })), c = brokerCosts(list, { monthly: 500, lines: 2, value: 10_000, broker: "Degiro" }), by = (id: string) => c.find((x) => x.id === id)!;
    expect(by("degiro")).toMatchObject({ eur: 24 * 1 + 2.5, own: true }); expect(by("portu").eur).toBeCloseTo(24 * 2 + 13_000 * 0.0105, 4); expect(c.some((x) => x.id === "trade-republic" || x.id === "coinbase")).toBe(false); expect(brokerCosts(list, { monthly: 500, lines: 1, value: 0 }).some((x) => x.own)).toBe(false);
  });
  it("income from what the paying fund paid, tax per country, and the unknown part apart", () => {
    const t = incomeTable((isin) => (isin === "IE00B3RBWM25" ? { dividend_yield_pct: { ...r.facts["tax:CZ"].cz_dip_deduction, value: 1.5 } } : {}), {}, tax);
    expect(t[0]).toMatchObject({ yieldPct: 1.5, per10000: 150 }); expect(t[0].netCz).toBeCloseTo(127.5, 6); expect(t[0].netBe).toBeCloseTo(105, 6);
    expect(incomeOf([{ kind: "world", valueEur: 1000 }, { kind: "gold", valueEur: 500 }, { kind: "em", valueEur: 200 }], t)).toEqual({ eur: 15, unknownEur: 200 });
  });
});
