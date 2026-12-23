// Slimme punten (Jarne, 22 Dec): the sourced lever list, its euro formulas, the Czech sale ledger the robo applies on
// every sale, the two-independent-sources rule of the weekly research, the weekly report, and "Wat koop je concreet".
import { describe, expect, it } from "vitest";
import { exemptFrom, pickLots, UNIVERSE, PROFILES } from "../src/lib/robo.js";
import {
  applyFindings, buildWeeklyReport, cheapestEquivalent, FACTS, LEVER_SEED, leverCtx, leverEffect, leverRows, leverTotals, ledgerSale, mergeWithSeed, siteOf, soonExempt, staleDays,
  statusFor, terSavings, universeIssues, type Lever,
} from "../src/lib/roboLevers.js";
import { buyPlan } from "../src/lib/roboBuyPlan.js";

const now = new Date("2026-12-22T12:00:00Z");
const ctx = leverCtx({ portfolioEur: 10_000, czkPerEur: 25 });

describe("lever list", () => {
  it("every lever has a plain title, a residence, a condition, a dated source and a valid status", () => {
    const ids = new Set<string>();
    for (const l of LEVER_SEED) {
      expect(ids.has(l.id)).toBe(false);
      ids.add(l.id);
      expect(l.title.length).toBeGreaterThan(10);
      expect(["cz", "be", "beide"]).toContain(l.forWhom);
      expect(l.condition.length).toBeGreaterThan(10);
      expect(l.sources.length).toBeGreaterThan(0);
      for (const s of l.sources) {
        expect(s.url).toMatch(/^https:\/\//);
        expect(s.checked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
      expect(["toegepast", "voorstel", "laten nakijken", "niet van toepassing"]).toContain(l.status);
      if (l.auto) expect(l.how, l.id).toBeTruthy();
    }
  });

  it("a lever with only one source is never 'toegepast' (one site is not proof)", () => {
    for (const l of LEVER_SEED) if (new Set(l.sources.map((s) => siteOf(s.url))).size < 2) expect(l.status, l.id).not.toBe("toegepast");
  });

  it("covers the levers Jarne asked for", () => {
    const ids = LEVER_SEED.map((l) => l.id);
    for (const id of ["goud-btw", "ierse-etf", "cz-3-jaar", "cz-100k", "cz-dip", "laagste-ter", "wisselkosten", "nieuw-geld", "broker", "be-tob", "be-meerwaarde", "be-reynders", "be-buitenlandse-rekening"]) expect(ids).toContain(id);
  });

  it("a lever for the other country is 'niet van toepassing'; unknown residence keeps the stored status", () => {
    const be = LEVER_SEED.find((l) => l.id === "be-tob")!;
    expect(statusFor(be, "cz")).toBe("niet van toepassing");
    expect(statusFor(be, "be")).toBe("laten nakijken");
    expect(statusFor(be, null)).toBe("laten nakijken");
    expect(statusFor(LEVER_SEED.find((l) => l.id === "goud-btw")!, "be")).toBe("toegepast");
  });
});

describe("euro effects are formulas", () => {
  it("gold VAT: 21% of the metal you would otherwise buy as silver", () => {
    expect(leverEffect("goldVat", { ...ctx, metalBuyPerYearEur: 1000 }, "cz").eur).toBe(210);
    expect(leverEffect("goldVat", ctx, "cz").eur).toBe(0);
  });
  it("Irish ETF: equity × US share × US yield × 15 points", () => {
    const r = leverEffect("irishWht", ctx, "cz");
    expect(r.eur).toBeCloseTo(ctx.blockEur.equity * 0.62 * 0.013 * 0.15, 1);
    expect(r.formula).toContain("bronbelasting");
  });
  it("Czech levers count only for a Czech resident, Belgian ones only for a Belgian", () => {
    expect(leverEffect("czTimeTest", ctx, "be").eur).toBe(0);
    expect(leverEffect("czTimeTest", ctx, "cz").eur).toBeCloseTo(10_000 * 0.06 * 0.15, 2);
    expect(leverEffect("beTob", ctx, "cz").eur).toBe(0);
    expect(leverEffect("beTob", ctx, "be").eur).toBeCloseTo((ctx.buyEurPerYear + ctx.sellEurPerYear) * 0.012, 2);
  });
  it("DIP: min(contribution, 48,000 CZK) × 15% in euro", () => {
    expect(leverEffect("dip", { ...ctx, dipContribCzk: 100_000 }, "cz").eur).toBeCloseTo((48_000 * 0.15) / 25, 2);
    expect(leverEffect("dip", { ...ctx, dipContribCzk: 20_000 }, "cz").eur).toBeCloseTo((20_000 * 0.15) / 25, 2);
  });
  it("CZK 100,000: at most the room in euro, times the gain share and 15%", () => {
    const r = leverEffect("czSmallSales", { ...ctx, sellEurPerYear: 50_000 }, "cz");
    expect(r.eur).toBeCloseTo(4000 * 0.2 * 0.15, 2);
  });
  it("the lowest-TER lever names the swap and scales with the block", () => {
    const s = terSavings(ctx);
    expect(s.find((x) => x.block === "bonds")?.best).toBe("VGEA.DE");
    expect(s.find((x) => x.block === "equity")).toBeUndefined(); // VWCE is already the cheapest Irish accumulating line
    expect(cheapestEquivalent("equity")?.isin.startsWith("IE")).toBe(true);
  });
  it("totals per residence split applied from open, and never add a lever of the other country", () => {
    const rows = leverRows(LEVER_SEED, { ...ctx, metalBuyPerYearEur: 500 }, null);
    const t = leverTotals(rows);
    expect(t.cz.applied).toBeGreaterThan(0);
    expect(t.cz.open).toBeGreaterThan(0); // DIP, TER, FX, ...
    const czOnly = rows.filter((r) => r.forWhom === "cz").reduce((s, r) => s + r.effectBe.eur, 0);
    expect(czOnly).toBe(0);
  });
});

describe("what the robo applies itself", () => {
  it("its equity ETF is Irish and accumulating and every line is a euro Xetra listing (a change fails here)", () => {
    expect(universeIssues()).toEqual([]);
    expect(universeIssues({ ...UNIVERSE, equity: { ...UNIVERSE.equity, isin: "LU0000000000", name: "Some World Dist" } }).length).toBe(2);
  });

  it("the Czech ledger: old lots are free, young ones free while the year stays under CZK 100,000, then taxable", () => {
    const a = ledgerSale(null, [{ qty: 10, exempt: true }, { qty: 5, exempt: false }], 100, now, 25);
    expect(a.oldEur).toBe(1000);
    expect(a.inRoomEur).toBe(500);
    expect(a.taxableEur).toBe(0);
    expect(a.line).toContain("ouder dan 3 jaar");
    // second sale the same year: 4,000 limit (100,000 / 25) is crossed, so this AND the earlier young sale lose it
    const b = ledgerSale(a.ledger, [{ qty: 30, exempt: false }], 100, now, 25);
    expect(b.inRoomEur).toBe(0);
    expect(b.taxableEur).toBe(3000 + 500);
    expect(b.line).toContain("laten nakijken");
    // a new year starts a new ledger
    const c = ledgerSale(b.ledger, [{ qty: 1, exempt: false }], 100, new Date("2027-01-05T12:00:00Z"), 25);
    expect(c.ledger.year).toBe("2027");
    expect(c.inRoomEur).toBe(100);
  });

  it("the time test is calendar-based and needs MORE than 3 years (Prague date + 3 years + 1 day)", () => {
    expect(exemptFrom("2024-01-10T10:00:00Z").toISOString()).toBe("2027-01-10T23:00:00.000Z"); // 11 Jan 00:00 Prague
    expect(exemptFrom("2024-07-01T22:30:00Z").toISOString()).toBe("2027-07-02T22:00:00.000Z"); // 00:30 on 2 Jul in Prague: free from 3 Jul
    const lots = [{ id: "a", symbol: "X", qty: 1, priceEur: 1, boughtAt: "2024-01-10T10:00:00Z" }];
    expect(pickLots(lots, 1, new Date("2027-01-10T12:00:00Z"))[0].exempt).toBe(false); // the anniversary itself is not more than 3 years
    expect(pickLots(lots, 1, new Date("2027-01-11T08:00:00Z"))[0].exempt).toBe(true);
  });

  it("soonExempt finds lots that pass 3 years within the window", () => {
    const lots = [{ qty: 2, boughtAt: "2024-01-10T00:00:00Z" }, { qty: 3, boughtAt: "2026-01-01T00:00:00Z" }];
    const r = soonExempt(lots, now, 60);
    expect(r.qty).toBe(2);
    expect(r.firstDay).toBe("2027-01-11"); // more than 3 years: the day after the anniversary
  });
});

describe("weekly research: two independent sources before any change", () => {
  const found = new Set(["https://a.cz/x", "https://www.a.cz/y", "https://b.com/z", "https://c.be/n", "https://d.be/n2"]);
  it("one site (two pages) is not enough; a second site makes it 'laten nakijken' with the claim", () => {
    const f1 = { leverId: "cz-dip", kind: "wijziging" as const, claim: "DIP cap rises to CZK 60,000 in 2027", url: "https://a.cz/x" };
    const f2 = { ...f1, url: "https://www.a.cz/y" };
    const r1 = applyFindings(LEVER_SEED, [f1, f2], found, [], now);
    expect(r1.changed).toEqual([]);
    expect(r1.pending.length).toBe(2);
    const r2 = applyFindings(r1.levers, [{ ...f1, url: "https://b.com/z" }], found, r1.pending, new Date("2026-12-29T12:00:00Z"));
    expect(r2.changed).toEqual(["cz-dip"]);
    const l = r2.levers.find((x) => x.id === "cz-dip")!;
    expect(l.status).toBe("laten nakijken");
    expect(l.change?.urls.length).toBe(2);
    expect(r2.pending.length).toBe(0);
  });
  it("a URL the search did not return never counts", () => {
    const r = applyFindings(LEVER_SEED, [{ leverId: "cz-dip", kind: "wijziging", claim: "x", url: "https://made.up/1" }, { leverId: "cz-dip", kind: "wijziging", claim: "x", url: "https://b.com/z" }], found, [], now);
    expect(r.changed).toEqual([]);
  });
  it("a new lever with two sites is added as 'laten nakijken' without an automatic effect", () => {
    const f = { leverId: null, kind: "nieuw" as const, title: "Belgian TOB cut for accumulating ETFs", claim: "Bill lowers TOB to 0.12% for Belgian-registered accumulating ETFs", url: "https://c.be/n", forWhom: "be" as const };
    const r = applyFindings(LEVER_SEED, [f, { ...f, url: "https://d.be/n2" }], found, [], now);
    expect(r.added.length).toBe(1);
    const l = r.levers.find((x) => x.id === r.added[0])!;
    expect(l.status).toBe("laten nakijken");
    expect(l.auto).toBe(false);
    expect(l.effect).toBe("none");
    expect(l.forWhom).toBe("be");
  });
  it("a confirmation with one real source refreshes the checked date", () => {
    const r = applyFindings(LEVER_SEED, [{ leverId: "goud-btw", kind: "bevestigd", claim: "still exempt", url: "https://b.com/z" }], found, [], new Date("2027-03-01T00:00:00Z"));
    const l = r.levers.find((x) => x.id === "goud-btw")!;
    expect(staleDays(l, new Date("2027-03-01T00:00:00Z"))).toBe(0);
    expect(l.status).toBe("toegepast");
  });
  it("pending findings older than 90 days are dropped", () => {
    const old = [{ leverId: "cz-dip", kind: "wijziging" as const, claim: "x", url: "https://a.cz/x", at: "2026-01-01T00:00:00Z" }];
    const r = applyFindings(LEVER_SEED, [{ leverId: "cz-dip", kind: "wijziging", claim: "x", url: "https://b.com/z" }], found, old, now);
    expect(r.changed).toEqual([]);
  });
  it("merge with the seed: code facts come from the seed, a research change stays", () => {
    const stored: Lever[] = LEVER_SEED.map((l) => (l.id === "cz-dip" ? { ...l, auto: true, change: { at: "2026-12-29", claim: "Mogelijke wijziging: x", urls: ["https://a.cz/x", "https://b.com/z"] } } : l)).filter((l) => l.id !== "broker");
    const m = mergeWithSeed(stored);
    expect(m.find((l) => l.id === "broker")).toBeTruthy();
    const dip = m.find((l) => l.id === "cz-dip")!;
    expect(dip.auto).toBe(false);
    expect(dip.change?.claim).toContain("wijziging");
  });
});

describe("weekly report", () => {
  it("says per pot what happened and why, the applied levers, and what to check", () => {
    const rows = leverRows(LEVER_SEED, ctx, null);
    const r = buildWeeklyReport({
      week: "2026-W52", from: "2026-12-21", to: "2026-12-27",
      series: [{ day: "2026-12-18", basis: 8500, speelpot: 1500 }, { day: "2026-12-23", basis: 8585, speelpot: 1470 }],
      decisions: [{ day: "2026-12-22", sleeve: "speelpot", action: "rebalance", reason: "Signaal draait naar goud + aandelen." }, { day: "2026-12-22", sleeve: "basis", action: "none", reason: "Basis kijkt alleen in januari." }],
      rows, residence: null, added: [], changed: [],
    });
    expect(r.pots[0].changePct).toBeCloseTo(0.01, 4);
    expect(r.pots[1].why).toContain("Signaal draait");
    expect(r.pots[0].why).toContain("Niets gedaan");
    expect(r.decisions.length).toBe(1);
    expect(r.review.some((x) => x.id === "cz-dip")).toBe(true);
    expect(r.line).toContain("week 2026-W52");
    expect(r.line).toContain("laten nakijken");
  });
});

describe("Wat koop je concreet", () => {
  it("€10,000 Gebalanceerd: 85/15, the Basis per ETF with ISIN, ticker and TER, amounts add up", () => {
    const p = buyPlan({ amountEur: 10_000, profile: "gebalanceerd", satWeights: null, goldEurPerGram: 100 });
    const [b, s] = p.pots;
    expect(b.eur).toBe(8500);
    expect(s.eur).toBe(1500);
    expect(b.rows.map((r) => r.xetra)).toEqual(["VWCE", "XGLE", "4GLD"]);
    expect(b.rows[0].isin).toBe("IE00BK5BQT80");
    expect(b.rows[0].eur).toBeCloseTo(8500 * PROFILES.gebalanceerd.mix.equity, 2);
    expect(b.rows.reduce((x, r) => x + r.eur, 0)).toBeCloseTo(8500, 1);
    expect(s.rows).toEqual([]);
    expect(s.note).toContain("Nog geen signaal");
    expect(p.physicalGold?.vatEur).toBe(0);
    expect(p.physicalGold?.grams).toBeGreaterThan(0);
    expect(p.stocksLine).toContain("geen losse aandelen");
    expect(p.disclaimer).toContain("geen financieel advies");
  });
  it("the Speelpot follows the live signal", () => {
    const p = buyPlan({ amountEur: 50_000, profile: "groei", satWeights: { equity: 0.5, bonds: 0, gold: 0.5, cash: 0, crypto: 0 }, satLine: "aandelen + goud" });
    const s = p.pots[1];
    expect(s.rows.map((r) => r.xetra)).toEqual(["VWCE", "4GLD"]);
    expect(s.rows[0].eur).toBe(3750);
    expect(s.rows[0].share).toBeCloseTo(0.075, 4);
    expect(p.terPerYearEur).toBeGreaterThan(0);
    expect(FACTS.silverVat).toBe(0.21);
  });
});
