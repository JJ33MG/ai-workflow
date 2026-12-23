// Xetra-Gold's second price (23 Dec, live: "4GLD.DE: maar één koersbron bereikbaar (twee nodig)": from Railway neither
// Stooq nor the Stuttgart/Frankfurt/Berlin listings answered). One Xetra-Gold unit is a claim on exactly 1 gram of gold
// (custody fee billed by the depot bank, not taken from the claim), so the gram price of gold from metalQuotes is an
// independent check source. The two-source rule never drops: no listing AND no gram price is still "one source".
import { describe, expect, it } from "vitest";
import { checkGoldPrice, GOLD_GRAM_GAP_PCT, gramCheckQuote, UNIVERSE, LISTINGS, DEFAULT_RULES, type Quote } from "../src/lib/robo.js";

const now = new Date("2026-12-23T15:47:00Z");
const q = (price: number, source: string, ageDays = 0): Quote => ({ price, source, at: new Date(now.getTime() - ageDays * 86_400_000).toISOString() });
const rules = DEFAULT_RULES.price;

describe("Xetra-Gold check from the gram price of gold", () => {
  it("the gold block is 1 gram per unit, and its table says where that comes from", () => {
    expect(UNIVERSE.gold.gramsPerUnit).toBe(1);
    expect(UNIVERSE.equity.gramsPerUnit).toBeUndefined();
    const gram = LISTINGS[UNIVERSE.gold.isin].find((l) => l.symbol === "gram");
    expect(gram?.source).toMatch(/1 gram/);
    expect(GOLD_GRAM_GAP_PCT).toBeLessThanOrEqual(1.5);
  });

  it("gram price: both spot sources agree → the Stooq spot (no futures premium) as a quote per unit", () => {
    const g = gramCheckQuote([q(118.9, "Yahoo GC=F"), q(118.4, "Stooq XAUUSD")], 1, now);
    expect(g.quote).toMatchObject({ price: 118.4 });
    expect(g.quote!.source).toBe("goud per gram (Stooq XAUUSD)");
  });

  it("gram price: one spot source is enough for the gram (it is the second place next to Yahoo 4GLD.DE)", () => {
    expect(gramCheckQuote([q(118.9, "Yahoo GC=F"), null], 1, now).quote!.source).toBe("goud per gram (Yahoo GC=F)");
    expect(gramCheckQuote([null, null], 1, now).quote).toBeNull();
  });

  it("gram price: two spot sources that disagree give no gram price, with the reason", () => {
    const g = gramCheckQuote([q(125, "Yahoo GC=F"), q(118, "Stooq XAUUSD")], 1, now);
    expect(g.quote).toBeNull();
    expect(g.why).toMatch(/verschillen/);
  });

  it("agrees: no listing, 4GLD.DE within 1.5% of the gram price → ok at the Xetra price", () => {
    const c = checkGoldPrice("4GLD.DE", q(119.5, "Yahoo 4GLD.DE"), null, [q(118.9, "Yahoo GC=F"), q(118.4, "Stooq XAUUSD")], 1, now, rules);
    expect(c).toEqual({ ok: true, price: 119.5, via: "goud per gram (Stooq XAUUSD)" });
  });

  it("disagrees: more than 1.5% from the gram price → no price, both numbers in the reason", () => {
    const c = checkGoldPrice("4GLD.DE", q(122, "Yahoo 4GLD.DE"), null, [null, q(118.4, "Stooq XAUUSD")], 1, now, rules);
    expect(c.ok).toBe(false);
    expect(!c.ok && c.why).toMatch(/^4GLD\.DE: Yahoo 4GLD\.DE 122\.00 en goud per gram \(Stooq XAUUSD\) 118\.40 verschillen 3,0% \(grens 1,5%\)/);
  });

  it("one source missing: no listing and no gram price → still 'maar één koersbron' (never one price)", () => {
    const c = checkGoldPrice("4GLD.DE", q(119.5, "Yahoo 4GLD.DE"), null, [null, null], 1, now, rules);
    expect(c).toMatchObject({ ok: false, why: "4GLD.DE: maar één koersbron bereikbaar (twee nodig)" });
    const noMain = checkGoldPrice("4GLD.DE", null, null, [q(118.9, "Yahoo GC=F"), null], 1, now, rules);
    expect(noMain.ok).toBe(false);
  });

  it("a fresh listing of the same bond is used first, with the tight 1% (no shopping among sources for agreement)", () => {
    const c = checkGoldPrice("4GLD.DE", q(119.5, "Yahoo 4GLD.DE"), q(122, "Yahoo 4GLD.F"), [null, q(119.4, "Stooq XAUUSD")], 1, now, rules);
    expect(c.ok).toBe(false);
    expect(!c.ok && c.why).toMatch(/4GLD\.F .*grens 1%/);
    const ok = checkGoldPrice("4GLD.DE", q(119.5, "Yahoo 4GLD.DE"), q(119.6, "Yahoo 4GLD.F"), [null, null], 1, now, rules);
    expect(ok).toEqual({ ok: true, price: 119.5, via: "Yahoo 4GLD.F" });
  });

  it("a stale listing gives way to the gram price; a stale gram price fails on its age", () => {
    const c = checkGoldPrice("4GLD.DE", q(119.5, "Yahoo 4GLD.DE"), q(110, "Yahoo 4GLD.BE", 20), [null, q(119, "Stooq XAUUSD")], 1, now, rules);
    expect(c).toMatchObject({ ok: true, via: "goud per gram (Stooq XAUUSD)" });
    const old = checkGoldPrice("4GLD.DE", q(119.5, "Yahoo 4GLD.DE"), null, [null, q(119, "Stooq XAUUSD", 9)], 1, now, rules);
    expect(!old.ok && old.why).toMatch(/dagen oud/);
  });
});
