// The robo-investor's daily run with fake prices and a fake Trading 212 demo (Jarne, 22 Dec: Basis 85% + Speelpot 15%,
// and his own physical gold/silver): paper start in two pots, idempotent re-runs, the two-source price check, the Basis
// that only looks in January, the Speelpot's monthly signal, its stop and its profit to the Basis, deposits that
// refill the Speelpot, the one-time conversion of the old one-pot robo, physical metal counted in the Basis, the demo's
// reconciliation halt and its orders, and that "echt" is no mode.
import { beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("robo-investor daily run (database)", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const robo = await import("../src/agents/robo.js");
  type Deps = import("../src/agents/robo.js").Deps;

  let px: Record<string, number>;
  let gap: Record<string, number>;
  /** 12-month return per ETF symbol, turned into 14 month-end closes. */
  let mom: Record<string, number>;
  let metal: Record<string, number | null>;
  const digests: string[] = [];
  const at = (d: string) => new Date(`${d}T15:47:00Z`);
  const closesOf = (s: string) => Array.from({ length: 14 }, (_, i) => 100 * (1 + ((mom[s] ?? 0) * (i - 1)) / 12));
  const deps = (day: string, over: Partial<Deps> = {}): Deps => ({
    now: at(day),
    quote: async (s) => ({ price: px[s], at: at(day).toISOString(), source: "A" }),
    check: async (s) => ({ price: px[s] * (1 + (gap[s] ?? 0)), at: at(day).toISOString(), source: "B" }),
    closes: async (s) => closesOf(s),
    metal: async (m) => {
      const p = metal[m];
      return p == null ? [null, null] : [{ price: p, at: at(day).toISOString(), source: "A" }, { price: p * 1.005, at: at(day).toISOString(), source: "B" }];
    },
    broker: null,
    digest: async (l) => void digests.push(l),
    ...over,
  });

  beforeEach(async () => {
    await db.roboOrder.deleteMany();
    await db.roboLot.deleteMany();
    await db.roboDecision.deleteMany();
    await db.roboSnapshot.deleteMany();
    await db.roboMetal.deleteMany();
    await db.setting.deleteMany({ where: { key: { startsWith: "robo." } } });
    px = { "VWCE.DE": 100, "XGLE.DE": 50, "4GLD.DE": 80, "XEON.DE": 140 };
    gap = {};
    // equity +12%, gold +20%, bonds +1%, money market +3%: the Speelpot (top 2) holds equity and gold
    mom = { "VWCE.DE": 0.12, "XGLE.DE": 0.01, "4GLD.DE": 0.2, "XEON.DE": 0.03 };
    metal = { gold: 100, silver: 1 };
    digests.length = 0;
  });

  const heldEur = async (sleeve?: string) => {
    const lots = await db.roboLot.findMany({ where: { mode: "papier", qty: { gt: 0 }, ...(sleeve ? { sleeve } : {}) } });
    const by: Record<string, number> = {};
    for (const l of lots) by[l.asset] = (by[l.asset] ?? 0) + l.qty * px[l.symbol];
    return by;
  };
  const total = (v: Record<string, number>) => Object.values(v).reduce((a, b) => a + b, 0);

  it("starts on paper: €8,500 in the Basis (60/35/5), €1,500 in the Speelpot by its signal, each pot journaled", async () => {
    const r = await robo.runRobo(deps("2026-12-22"));
    expect(r.action).toBe("start");
    const b = await heldEur("basis"), s = await heldEur("speelpot");
    expect(b.equity).toBeGreaterThan(5050);
    expect(b.equity).toBeLessThanOrEqual(5100);
    expect(b.bonds).toBeGreaterThan(2950);
    expect(b.gold).toBeGreaterThan(400); // €425 wanted; the last buy is trimmed to the money left after costs
    expect(Object.keys(s).sort()).toEqual(["equity", "gold"]);
    expect(s.equity).toBeGreaterThan(740);
    const d = await db.roboDecision.findMany({ where: { kind: "start" }, orderBy: { sleeve: "asc" } });
    expect(d.map((x) => x.sleeve)).toEqual(["basis", "speelpot"]);
    expect(d[0].reason).toMatch(/^Start met €10\.000 \(papier\): €8\.500 naar de Basis, profiel Gebalanceerd \(60% aandelen, 35% obligaties, 5% goud\), kopen en houden/);
    expect(d[1].reason).toMatch(/^Start: €1\.500 naar de Speelpot \(Rotatie: de sterkste twee van drie\)\. Speelpot: 12-maandsrendement: goud \+20,0%, aandelen \+12,0%/);
    const orders = await db.roboOrder.findMany();
    expect(orders.filter((o) => o.sleeve === "speelpot").map((o) => o.asset).sort()).toEqual(["equity", "gold"]);
    const again = await robo.runRobo(deps("2026-12-22"));
    expect(again.action).toBe("none");
    expect(again.basis!.reason).toMatch(/^Basis: kopen en houden, kijkt in januari/);
    expect(await db.roboOrder.count()).toBe(orders.length);
    const snap = await db.roboSnapshot.findFirstOrThrow();
    expect((snap.sleeves as { speelpot: { eur: number } }).speelpot.eur).toBeGreaterThan(1450);
  });

  it("buys nothing when two sources disagree by more than 1%", async () => {
    await robo.runRobo(deps("2026-12-22"));
    gap = { "XGLE.DE": 0.032 };
    const r = await robo.runRobo(deps("2026-12-23"));
    expect(r.action).toBe("hold");
    expect(r.reason).toMatch(/^Geen order vandaag: XGLE\.DE: .*verschillen 3,2%/);
  });

  it("a failed price check never leaves the Basis silently in cash: says so, retries every run, one digest line after 3 runs", async () => {
    gap = { "XGLE.DE": 0.256 }; // 23 Dec: a check listing of another fund, 25,6% away
    const r = await robo.runRobo(deps("2026-12-23"));
    expect(r.basis!.action).toBe("hold");
    expect(r.basis!.reason).toMatch(/^Basis nog niet belegd: koerscheck mislukt \(XGLE\.DE: .*verschillen 25,6% \(grens 1%\)\)\. €8\.500 blijft in cash/);
    expect(await db.roboLot.count({ where: { sleeve: "basis" } })).toBe(0);
    let st = await robo.loadState("papier", 10_000);
    expect(st.basisWaiting).toMatchObject({ since: "2026-12-23", runs: 1, warned: false });
    // the same day again counts once; one source unreachable is a failure too (never one price)
    gap = {};
    // (no listing of the gold bond and no gram price of gold either: since 23 Dec the gram price is gold's fallback)
    const oneSource = (day: string) => deps(day, { check: async (s) => (s === "4GLD.DE" ? null : { price: px[s], at: at(day).toISOString(), source: "B" }), metal: async () => [null, null] });
    await robo.runRobo(oneSource("2026-12-23"));
    const r2 = await robo.runRobo(oneSource("2026-12-24"));
    // the Speelpot holds gold, so the whole run waits; the text still leads with the Basis
    expect(r2.action).toBe("hold");
    expect(r2.reason).toMatch(/^Basis nog niet belegd: koerscheck mislukt \(4GLD\.DE: maar één koersbron bereikbaar \(twee nodig\)\).* Wacht al 2 rondes \(sinds 2026-12-23\)\./);
    expect(digests.filter((d) => d.includes("nog in cash"))).toHaveLength(0);
    await robo.runRobo(oneSource("2026-12-28"));
    await robo.runRobo(oneSource("2026-12-29"));
    expect(digests.filter((d) => d.includes("de Basis staat sinds 2026-12-23 nog in cash"))).toHaveLength(1);
    st = await robo.loadState("papier", 10_000);
    expect(st.basisWaiting).toMatchObject({ runs: 4, warned: true });
    // the view carries it for the dashboard line
    expect((await robo.roboView()).state.basisWaiting?.why).toMatch(/4GLD\.DE/);
    // both sources back: the Basis buys its mix and the warning is gone
    const ok = await robo.runRobo(deps("2026-12-30"));
    expect(ok.basis!.reason).toMatch(/nog niet belegd: koopt wat onder zijn doel zit/);
    const b = await heldEur("basis");
    expect(Object.keys(b).sort()).toEqual(["bonds", "equity", "gold"]);
    expect((await robo.loadState("papier", 10_000)).basisWaiting).toBeNull();
  });

  it("the Basis sits still during the year and rebalances in January only outside its wide band, selling old lots first", async () => {
    await robo.runRobo(deps("2026-12-22"));
    px["VWCE.DE"] = 160; // Basis equity ~70%
    const mid = await robo.runRobo(deps("2026-12-23"));
    expect(mid.basis!.action).toBe("none");
    expect(Object.keys(await heldEur("basis")).length).toBe(3);
    const jan = await robo.runRobo(deps("2027-01-04"));
    expect(jan.basis!.action).toBe("rebalance");
    expect(jan.basis!.reason).toMatch(/^Jaarlijkse blik op de Basis: aandelen 70,\d% \(doel 60,0%, band 10 pp\)/);
    // Slimme punten: the sale says which part is free as a Czech resident (young lots, small sale: within CZK 100,000 of 2027)
    expect(jan.basis!.reason).toMatch(/aandelen: Belasting als Tsjechisch inwoner: €\d+ binnen de CZK 100\.000 verkoopopbrengst van 2027 \(vrij\)/);
    const b = await heldEur("basis");
    expect(b.equity / total(b)).toBeCloseTo(0.6, 1);
    const feb = await robo.runRobo(deps("2027-02-01"));
    expect(feb.basis!.action).toBe("none");
  });

  it("the Speelpot follows its signal on the first run of a month; the Basis does not move", async () => {
    await robo.runRobo(deps("2026-12-22"));
    mom = { "VWCE.DE": -0.1, "XGLE.DE": 0.06, "4GLD.DE": 0.02, "XEON.DE": 0.03 }; // equity broke: bonds + money market
    const r = await robo.runRobo(deps("2027-01-04"));
    expect(r.speelpot!.action).toBe("rebalance");
    expect(r.speelpot!.reason).toMatch(/^Nieuw signaal: equity\+gold → bonds\+cash\. Speelpot: 12-maandsrendement: obligaties \+6,0%, goud \+2,0%, aandelen −?-10,0%/);
    const s = await heldEur("speelpot");
    expect(s.equity ?? 0).toBe(0);
    expect(s.bonds).toBeGreaterThan(700);
    expect(s.cash).toBeGreaterThan(700);
    expect(r.basis!.action).toBe("none");
  });

  it("the Speelpot stop: 20% under its own peak → everything to the money market, the Basis untouched", async () => {
    await robo.runRobo(deps("2026-12-22"));
    px["VWCE.DE"] = 75; px["4GLD.DE"] = 60; // -25% for both blocks of the Speelpot
    const r = await robo.runRobo(deps("2026-12-23"));
    expect(r.speelpot!.action).toBe("stop");
    expect(r.speelpot!.reason).toMatch(/^Speelpot-stop: -25,\d% onder zijn eigen top \(grens −20%\)/);
    expect(Object.keys(await heldEur("speelpot"))).toEqual(["cash"]);
    expect(r.basis!.action).toBe("none");
    expect(digests.some((l) => /Speelpot-stop/.test(l))).toBe(true);
    const wait = await robo.runRobo(deps("2026-12-28"));
    expect(wait.speelpot!.reason).toMatch(/wacht tot het signaal draait/);
    mom["VWCE.DE"] = -0.1; // the signal turns: gold + money market
    const back = await robo.runRobo(deps("2027-01-04"));
    expect(back.speelpot!.reason).toMatch(/^Nieuw signaal: equity\+gold → gold\+cash\. Speelpot weer aan: het signaal is gedraaid/);
    expect((await heldEur("speelpot")).gold).toBeGreaterThan(300);
  });

  it("a winning Speelpot gives its profit to the Basis past 20%; the Basis buys what is under target and sells nothing", async () => {
    await robo.runRobo(deps("2026-12-22"));
    px["4GLD.DE"] = 240; // gold ×3: the Speelpot (half gold) is ~24% of the whole
    const r = await robo.runRobo(deps("2026-12-23"));
    expect(r.speelpot!.action).toBe("transfer");
    expect(r.speelpot!.reason).toMatch(/boven 20%\): €[\d.]+ winst naar de Basis/);
    expect(r.basis!.action).toBe("transfer");
    expect(r.orders.filter((o) => o.key.includes("basis")).every((o) => o.side === "buy")).toBe(true);
    const s = total(await heldEur("speelpot")), b = total(await heldEur("basis"));
    expect(s / (s + b)).toBeCloseTo(0.15, 1);
    const st = (await robo.roboView()).structure.speelpot;
    expect(st.toBasisEur).toBeGreaterThan(500);
  });

  it("a deposit refills a shrunken Speelpot first (the Basis never does)", async () => {
    await robo.runRobo(deps("2026-12-22"));
    px["VWCE.DE"] = 90; px["4GLD.DE"] = 72; // Speelpot -10%: under its 15%
    await robo.addDeposit(1000, at("2026-12-23"));
    const r = await robo.runRobo(deps("2026-12-23"));
    expect(r.action).toBe("deposit");
    expect(r.orders.every((o) => o.side === "buy")).toBe(true);
    expect(r.speelpot!.reason).toMatch(/hij zat onder zijn 15%: nieuw geld vult hem bij, de Basis nooit/);
    expect(r.basis!.reason).toMatch(/^€1\.000 gestort: €\d+ naar de Basis/);
  });

  it("converts the old one-pot robo once: 15% from the Basis to the Speelpot", async () => {
    await robo.runRobo(deps("2026-12-22"));
    // make it look like the state from before 22 Dec: no structure, everything in the Basis
    await db.roboLot.updateMany({ data: { sleeve: "basis" } });
    const st = (await db.setting.findUniqueOrThrow({ where: { key: "robo.state.papier" } })).value as Record<string, unknown>;
    await setSetting("robo.state.papier", { ...st, structure: undefined, satCashEur: 0 });
    const r = await robo.runRobo(deps("2026-12-23"));
    expect(r.basis!.reason).toMatch(/^Omzetting naar Basis 85% \+ Speelpot 15% \(Jarne, 22 dec\)/);
    expect(r.speelpot!.action).toBe("start");
    const s = total(await heldEur("speelpot")), b = total(await heldEur("basis"));
    expect(s / (s + b)).toBeGreaterThan(0.12);
    expect((await robo.runRobo(deps("2026-12-28"))).basis!.reason).not.toMatch(/Omzetting/);
  });

  it("counts Jarne's physical gold in the Basis: less gold ETF, a hint and never an order for the metal", async () => {
    const add = await robo.addMetal({ metal: "gold", amount: 10, unit: "g", form: "baar 10 g", boughtAt: "2026-11-02", pricePaidEur: 950 });
    expect(add.ok).toBe(true);
    expect((await robo.addMetal({ metal: "gold", amount: -1, unit: "g", boughtAt: "2026-11-02", pricePaidEur: 1 })).ok).toBe(false);
    const r = await robo.runRobo(deps("2026-12-22")); // €10,000 money + €1,000 metal
    const b = await heldEur("basis");
    expect(b.gold ?? 0).toBe(0); // wanted 5% of ~€9,350 = €467, the bar alone is €1,000
    expect(r.basis!.reason).toMatch(/Fysiek edelmetaal €1\.000 telt mee in het goudblok\. Fysiek edelmetaal is 10,\d% van de Basis, boven het doel van 5,0%: niets bijkopen/);
    expect(r.orders.every((o) => o.symbol !== "XAU")).toBe(true);
    const v = await robo.roboView();
    expect(v.metals.holdings[0]).toMatchObject({ metal: "gold", grams: 10, valueEur: 1000, gainEur: 50 });
    expect(v.structure.basis.physicalEur).toBe(1000);
    // no spot price at all and none known: no decision
    metal.gold = null;
    await db.setting.deleteMany({ where: { key: { startsWith: "robo.state" } } });
    const hold = await robo.runRobo(deps("2026-12-23"));
    expect(hold.reason).toMatch(/je fysieke goud is niet te waarderen/);
    expect(await robo.removeMetal(add.ok ? add.row.id : "")).toBe(true);
  });

  it("never knows a mode 'echt'; demo without a key does nothing; gold share is capped at 15%", async () => {
    await robo.saveSettings({ mode: "echt" as never });
    expect((await robo.loadSettings()).mode).toBe("papier");
    expect((await robo.saveSettings({ goldShare: 0.4 })).goldShare).toBe(0.15);
    await robo.saveSettings({ mode: "demo" });
    const r = await robo.runRobo(deps("2026-12-22"));
    expect(r.action).toBe("hold");
    expect(r.reason).toMatch(/T212_DEMO_API_KEY/);
  });

  it("Xetra-Gold's second price from the gram price of gold when no other listing answers (23 Dec, Railway): the Basis buys", async () => {
    // no check listing for 4GLD.DE at all; gold spot €80/g (Yahoo) and €80,40/g (Stooq): one unit = 1 gram
    metal = { gold: 80, silver: 1 };
    const noGoldListing = (day: string) => deps(day, { check: async (s) => (s === "4GLD.DE" ? null : { price: px[s], at: at(day).toISOString(), source: "B" }) });
    const r = await robo.runRobo(noGoldListing("2026-12-22"));
    expect(r.action).toBe("start");
    const b = await heldEur("basis");
    expect(b.gold).toBeGreaterThan(400);
    const gold = await db.roboOrder.findFirstOrThrow({ where: { asset: "gold", sleeve: "basis" } });
    expect(gold.priceEur).toBe(80); // bought at the Xetra price, checked against the gram price
    const snapW = await robo.loadState("papier", 10_000);
    expect(snapW.priceVia?.gold).toBe("goud per gram (B)");
  });

  it("no gold listing and no gram price: the Basis still waits (the rule of two never drops)", async () => {
    metal = { gold: null, silver: null };
    const r = await robo.runRobo(deps("2026-12-22", { check: async (s) => (s === "4GLD.DE" ? null : { price: px[s], at: at("2026-12-22").toISOString(), source: "B" }) }));
    expect(r.basis!.action).toBe("hold");
    expect(r.basis!.reason).toMatch(/4GLD\.DE: maar één koersbron bereikbaar \(twee nodig\)/);
    expect(await db.roboLot.count({ where: { sleeve: "basis", asset: "gold" } })).toBe(0);
  });

  it("gold 1.5% or more away from the gram price: no gold bought", async () => {
    metal = { gold: 76, silver: 1 }; // 4GLD.DE at 80 is ~4,7% above €76,38/g
    const r = await robo.runRobo(deps("2026-12-22", { check: async (s) => (s === "4GLD.DE" ? null : { price: px[s], at: at("2026-12-22").toISOString(), source: "B" }) }));
    expect(r.basis!.reason).toMatch(/4GLD\.DE: A 80\.00 en goud per gram \(B\) 76\.38 verschillen 4,7% \(grens 1,5%\)/);
    expect(await db.roboLot.count({ where: { asset: "gold" } })).toBe(0);
  });

  describe("Trading 212 demo (fake broker)", () => {
    const INS = [
      { ticker: "VWCEd_EQ", isin: "IE00BK5BQT80", currencyCode: "EUR", name: "VWCE" },
      { ticker: "XGLEd_EQ", isin: "LU0290355717", currencyCode: "EUR", name: "Bonds" },
      { ticker: "4GLDd_EQ", isin: "DE000A0S9GB0", currencyCode: "EUR", name: "Gold" },
      { ticker: "XEONd_EQ", isin: "LU0290358497", currencyCode: "EUR", name: "XEON" },
    ];
    let positions: { ticker: string; quantity: number; averagePrice: number; currentPrice: number }[];
    const sent: [string, number][] = [];
    let fail: number | null;
    const broker = {
      instruments: async () => INS,
      positions: async () => positions,
      cash: async () => ({ free: 50_000, total: 50_000 }),
      marketOrder: async (ticker: string, quantity: number) => {
        if (fail) throw Object.assign(new Error(`HTTP ${fail}`), { status: fail });
        sent.push([ticker, quantity]);
        const p = positions.find((x) => x.ticker === ticker);
        if (p) p.quantity += quantity;
        else positions.push({ ticker, quantity, averagePrice: 1, currentPrice: 1 });
        return { id: sent.length, ticker, quantity, status: "FILLED" };
      },
    };
    beforeEach(async () => {
      positions = [];
      sent.length = 0;
      fail = null;
      await robo.saveSettings({ mode: "demo" });
    });

    it("places market orders for the starting amount only, both pots on the same account, sells as negative quantities", async () => {
      const r = await robo.runRobo(deps("2026-12-22", { broker }));
      expect(r.action).toBe("start");
      expect([...new Set(sent.map(([t]) => t))].sort()).toEqual(["4GLDd_EQ", "VWCEd_EQ", "XGLEd_EQ"]);
      expect(sent.reduce((s, [t, q]) => s + q * px[t.replace("d_EQ", ".DE")], 0)).toBeLessThanOrEqual(10_000);
      expect((await db.roboOrder.findMany()).every((o) => o.status === "sent" && o.mode === "demo")).toBe(true);
      px["VWCE.DE"] = 75; px["4GLD.DE"] = 60;
      const st = await robo.runRobo(deps("2026-12-23", { broker }));
      expect(st.speelpot!.action).toBe("stop");
      expect(sent.find(([t, q]) => t === "VWCEd_EQ" && q < 0)).toBeDefined();
      expect(sent.find(([t, q]) => t === "XEONd_EQ" && q > 0)).toBeDefined();
    });

    it("halts when the broker's positions differ from ours, and resumes only after a check", async () => {
      await robo.runRobo(deps("2026-12-22", { broker }));
      positions[0].quantity += 1;
      const r = await robo.runRobo(deps("2026-12-23", { broker }));
      expect(r.action).toBe("halt");
      expect(r.reason).toMatch(/^Gestopt: wat wij denken te hebben verschilt van wat Trading 212 zegt/);
      expect((await robo.runRobo(deps("2026-12-24", { broker }))).reason).toMatch(/^Staat stil sinds 2026-12-23/);
      positions[0].quantity -= 1;
      expect(await robo.resume("demo", "posities nagekeken", at("2026-12-24"))).toBe(true);
      expect((await robo.runRobo(deps("2026-12-28", { broker }))).action).toBe("none");
    });

    it("an order with an unknown outcome is never resent: it halts", async () => {
      fail = 503;
      const r = await robo.runRobo(deps("2026-12-22", { broker }));
      expect(r.reason).toMatch(/Daarna gestopt: order kopen/);
      expect((await db.roboOrder.findMany()).some((o) => o.status === "unknown")).toBe(true);
      fail = null;
      const again = await robo.runRobo(deps("2026-12-22", { broker }));
      expect(again.action).toBe("halt");
      expect(sent).toHaveLength(0);
    });
  });

  it("the dashboard view carries both pots, the signal, journal per pot, lots with their pot and tax date", async () => {
    await robo.runRobo(deps("2026-12-22"));
    const v = await robo.roboView();
    expect(v.status).toBe("papier");
    expect(v.decisions.map((d) => d.sleeve).sort()).toEqual(["basis", "speelpot"]);
    expect(v.structure.coreShare).toBe(0.85);
    expect(v.structure.basis.share).toBeCloseTo(0.85, 2);
    expect(v.structure.speelpot.signal!.key).toBe("equity+gold");
    expect(v.structure.strategy.id).toBe("rotatie-top2");
    expect(v.lots.some((l) => l.sleeve === "speelpot")).toBe(true);
    expect(v.lots[0].exemptFrom.getFullYear()).toBe(2029);
    expect(v.series).toHaveLength(1);
    await setSetting("robo.settings", { profile: "groei" });
    expect((await robo.roboView()).target.equity).toBe(0.8);
  });
});
