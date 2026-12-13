import { describe, expect, it, vi } from "vitest";
import { adsSpendRows } from "../src/lib/etsyStats.js";

const CSV = `Datum (ET),Weergaven,Kliks,Bestellingen,Omzet (USD),Uitgaven (USD),ROAS,Doorklikratio,Budget einde (USD)
16 nov 2026,0,0,0,0,0,0,0,0
17 nov 2026,457,2,0,0,0.27,0,0.4,2
29 nov 2026,303,3,0,0,1.04,0,1,2`;

describe("Etsy Ads spend from the export (counted as costs, 29 Nov review)", () => {
  it("reads each day's spend from Jarne's Dutch export, skipping days without spend", () => {
    expect(adsSpendRows(CSV)).toEqual([
      { day: "2026-11-17", cents: 27, currency: "USD" },
      { day: "2026-11-29", cents: 104, currency: "USD" },
    ]);
  });

  it("also reads the English export and ignores files that are not an Ads export", () => {
    expect(adsSpendRows("Date (ET),Views,Clicks,Orders,Revenue (USD),Spend (USD)\nNov 17 2026,1,1,0,0,2.5")).toEqual([{ day: "2026-11-17", cents: 250, currency: "USD" }]);
    expect(adsSpendRows("Datum,Bezoeken\n1 nov 2026,5")).toEqual([]);
  });
});

describe("Etsy Stats upload: its costs are the Etsy shop's (13 Dec)", () => {
  it("records the Ads spend and the reading of the export for etsy-pod, not for 'algemeen'", async () => {
    vi.resetModules();
    const created: Record<string, unknown>[] = [];
    const asked: Record<string, unknown>[] = [];
    vi.doMock("../src/lib/claude.js", () => ({
      askJson: async (o: Record<string, unknown>) => {
        asked.push(o);
        return { period: "nov", visits: null, orders: null, revenueEur: null, conversionPct: null, sources: [], ads: { on: true, since: null, dailyBudgetEur: 2, spendEur: 1.31, clicks: 5, views: 760, orders: 0 }, topListings: [], facts: [] };
      },
    }));
    vi.doMock("../src/db.js", () => ({
      db: {
        knowledge: { deleteMany: async () => ({}), create: async () => ({}) },
        cost: { findFirst: async () => null, update: async () => ({}), create: async (a: { data: Record<string, unknown> }) => { created.push(a.data); return {}; } },
      },
      getSetting: async () => null,
      setSetting: async () => undefined,
    }));
    vi.doMock("../src/lib/tasks.js", () => ({ enqueue: async () => ({}) }));
    const { importEtsyStats } = await import("../src/lib/etsyStats.js");
    await importEtsyStats([{ name: "ads.csv", type: "text/csv", data: Buffer.from(CSV).toString("base64") }], "");
    expect(asked[0]).toMatchObject({ agentId: "marketing", businessId: "etsy-pod" });
    expect(created.map((c) => [c.category, c.amountCents, c.businessId])).toEqual([["etsy_ads", 27, "etsy-pod"], ["etsy_ads", 104, "etsy-pod"]]);
    vi.doUnmock("../src/lib/claude.js");
    vi.doUnmock("../src/db.js");
    vi.doUnmock("../src/lib/tasks.js");
  });
});
