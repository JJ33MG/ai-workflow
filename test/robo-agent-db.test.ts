// The robo-investor's daily run with fake prices and a fake Trading 212 demo: paper start, idempotent re-runs, the
// two-source price check, band rebalancing with sells first and lots, the cooldown, the monthly trend switch, the
// demo's reconciliation halt and its orders (positive = buy, negative = sell), and that "echt" is no mode.
import { beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("robo-investor daily run (database)", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const robo = await import("../src/agents/robo.js");
  type Deps = import("../src/agents/robo.js").Deps;

  let px: Record<string, number>;
  let gap: Record<string, number>;
  let closes: number[];
  const digests: string[] = [];
  const at = (d: string) => new Date(`${d}T15:47:00Z`);
  const deps = (day: string, over: Partial<Deps> = {}): Deps => ({
    now: at(day),
    quote: async (s) => ({ price: px[s], at: at(day).toISOString(), source: "A" }),
    check: async (s) => ({ price: px[s] * (1 + (gap[s] ?? 0)), at: at(day).toISOString(), source: "B" }),
    closes: async () => closes,
    broker: null,
    digest: async (l) => void digests.push(l),
    ...over,
  });

  beforeEach(async () => {
    await db.roboOrder.deleteMany();
    await db.roboLot.deleteMany();
    await db.roboDecision.deleteMany();
    await db.roboSnapshot.deleteMany();
    await db.setting.deleteMany({ where: { key: { startsWith: "robo." } } });
    px = { "VWCE.DE": 100, "X03G.DE": 50, "4GLD.DE": 80, "XEON.DE": 140 };
    gap = {};
    closes = Array.from({ length: 12 }, (_, i) => 90 + i);
    digests.length = 0;
  });

  const heldEur = async () => {
    const lots = await db.roboLot.findMany({ where: { mode: "papier", qty: { gt: 0 } } });
    const by: Record<string, number> = {};
    for (const l of lots) by[l.asset] = (by[l.asset] ?? 0) + l.qty * px[l.symbol];
    return by;
  };

  it("starts on paper with €10,000 in the profile's mix, with a reason, and a re-run adds nothing", async () => {
    const r = await robo.runRobo(deps("2026-12-22"));
    expect(r.action).toBe("start");
    expect(r.orders.map((o) => o.asset).sort()).toEqual(["bonds", "cash", "equity", "gold"]);
    const v = await heldEur();
    expect(v.equity).toBeGreaterThan(5900);
    expect(v.equity).toBeLessThanOrEqual(6000);
    expect(v.bonds).toBeGreaterThan(2950);
    const d = await db.roboDecision.findFirstOrThrow({ where: { kind: "start" } });
    expect(d.reason).toMatch(/^Start met €10\.000 \(papier\), profiel Gebalanceerd/);
    expect(d.reason).toMatch(/Trend positief/);
    const again = await robo.runRobo(deps("2026-12-22"));
    expect(again.action).toBe("none");
    expect(again.reason).toMatch(/^Geen actie: grootste afwijking/);
    expect(await db.roboOrder.count()).toBe(4);
    expect(await db.roboSnapshot.count()).toBe(1);
    const lots = await db.roboLot.findMany();
    expect(lots.every((l) => l.boughtAt.toISOString().startsWith("2026-12-22"))).toBe(true);
  });

  it("buys nothing when two sources disagree by more than 1%", async () => {
    await robo.runRobo(deps("2026-12-22"));
    gap = { "X03G.DE": 0.032 };
    const r = await robo.runRobo(deps("2026-12-23"));
    expect(r.action).toBe("hold");
    expect(r.reason).toMatch(/^Geen order vandaag: X03G\.DE: .*verschillen 3,2%/);
  });

  it("rebalances outside the band, sells first, keeps lots, then waits a week before the next one", async () => {
    await robo.runRobo(deps("2026-12-22"));
    px["VWCE.DE"] = 160; // equity ~70% now
    const r = await robo.runRobo(deps("2026-12-23"));
    expect(r.action).toBe("rebalance");
    expect(r.orders[0]).toMatchObject({ side: "sell", asset: "equity" });
    expect(r.reason).toMatch(/^Herbalanceren: aandelen 7\d,\d% \(doel 60,0%, band 5 pp\)/);
    const eq = (await heldEur()).equity;
    const total = Object.values(await heldEur()).reduce((a, b) => a + b, 0);
    expect(eq / total).toBeCloseTo(0.6, 1);
    expect(digests.some((l) => /herbalanceerd/.test(l))).toBe(true);
    px["VWCE.DE"] = 260;
    const wait = await robo.runRobo(deps("2026-12-24"));
    expect(wait.action).toBe("none");
    expect(wait.reason).toMatch(/vorige herbalancering was 1 dag\(en\) geleden \(minstens 7\): wachten/);
  });

  it("on the first run of a new month, a broken trend moves half the equity to the money market", async () => {
    await robo.runRobo(deps("2026-12-22"));
    closes = Array.from({ length: 12 }, (_, i) => 120 - i * 3); // falling: last close far under its 10-month average
    const r = await robo.runRobo(deps("2027-01-04"));
    expect(r.action).toBe("rebalance");
    expect(r.reason).toMatch(/Trend negatief geworden\. Herbalanceren/);
    expect(r.reason).toMatch(/Trendfilter uit: .*naar de geldmarkt/);
    const v = await heldEur();
    const total = Object.values(v).reduce((a, b) => a + b, 0);
    expect(v.equity / total).toBeCloseTo(0.3, 1);
    expect(v.cash / total).toBeCloseTo(0.35, 1);
  });

  it("invests a paper deposit in what is under target first", async () => {
    await robo.runRobo(deps("2026-12-22"));
    px["X03G.DE"] = 45; // bonds fell: under target
    await robo.addDeposit(1000, at("2026-12-23"));
    const r = await robo.runRobo(deps("2026-12-23"));
    expect(r.action).toBe("deposit");
    expect(r.orders.every((o) => o.side === "buy")).toBe(true);
    expect(r.orders[0].asset).toBe("bonds");
    expect(r.reason).toMatch(/^€1\.000 gestort/);
  });

  it("never knows a mode 'echt'; demo without a key does nothing", async () => {
    await robo.saveSettings({ mode: "echt" as never });
    expect((await robo.loadSettings()).mode).toBe("papier");
    await robo.saveSettings({ mode: "demo" });
    const r = await robo.runRobo(deps("2026-12-22"));
    expect(r.action).toBe("hold");
    expect(r.reason).toMatch(/T212_DEMO_API_KEY/);
  });

  describe("Trading 212 demo (fake broker)", () => {
    const INS = [
      { ticker: "VWCEd_EQ", isin: "IE00BK5BQT80", currencyCode: "EUR", name: "VWCE" },
      { ticker: "X03Gd_EQ", isin: "LU0290355717", currencyCode: "EUR", name: "Bonds" },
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

    it("places market orders for the starting amount only (not the whole demo balance), sells as negative quantities", async () => {
      const r = await robo.runRobo(deps("2026-12-22", { broker }));
      expect(r.action).toBe("start");
      expect(sent.map(([t]) => t).sort()).toEqual(["4GLDd_EQ", "VWCEd_EQ", "X03Gd_EQ", "XEONd_EQ"]);
      expect(sent.reduce((s, [t, q]) => s + q * px[t.replace("d_EQ", ".DE")], 0)).toBeLessThanOrEqual(10_000);
      expect((await db.roboOrder.findMany()).every((o) => o.status === "sent" && o.mode === "demo")).toBe(true);
      px["VWCE.DE"] = 160;
      const rb = await robo.runRobo(deps("2026-12-23", { broker }));
      expect(rb.action).toBe("rebalance");
      expect(sent.find(([t, q]) => t === "VWCEd_EQ" && q < 0)).toBeDefined();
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

  it("the dashboard view carries status, journal, lots with their tax date, and the value series", async () => {
    await robo.runRobo(deps("2026-12-22"));
    const v = await robo.roboView();
    expect(v.status).toBe("papier");
    expect(v.decisions[0].reason).toMatch(/^Start met/);
    expect(v.lots[0].exemptFrom.getFullYear()).toBe(2029);
    expect(v.series).toHaveLength(1);
    await setSetting("robo.settings", { profile: "groei" });
    expect((await robo.roboView()).target.equity).toBe(0.8);
  });
});
