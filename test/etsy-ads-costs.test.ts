import { describe, expect, it } from "vitest";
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
