// Jarne, 6 Dec: the radar must name every caveat itself. Growth bought through acquisitions, profit from one-off items
// instead of the business, profit that never arrives as cash, and many new shares are checked for each pick, named
// as risks, and cost points. What could not be checked is said too.
import { describe, expect, it } from "vitest";
import { applyQuality, instantByYear, latestVsYearAgo, qualityChecks } from "../src/lib/radar.js";

const base = { revenue: 10_000, netIncome: 1_000, operatingIncome: 1_200, operatingCashFlow: 1_300, acquisitions: 0, goodwill: 2_000, goodwillPrev: 1_900, shares: 100, sharesPrev: 99 };

describe("quality checks", () => {
  it("a clean company: nothing flagged, every check named as done", () => {
    const q = qualityChecks(base);
    expect(q.risks).toEqual([]);
    expect(q.penalty).toBe(0);
    expect(q.checked).toEqual(["overnames", "eenmalige winst", "kasstroom", "verwatering"]);
  });

  it("growth bought through acquisitions (cash paid, or goodwill jumping)", () => {
    const paid = qualityChecks({ ...base, acquisitions: 3_000 });
    expect(paid.flags.acquisitions).toBe(true);
    expect(paid.risks[0]).toMatch(/overnames/);
    expect(paid.penalty).toBe(10);
    const gw = qualityChecks({ ...base, goodwill: 9_000, goodwillPrev: 2_000 });
    expect(gw.flags.acquisitions).toBe(true);
    expect(gw.risks[0]).toMatch(/goodwill \+350%/);
  });

  it("profit from one-off items: net profit far above operating profit", () => {
    const q = qualityChecks({ ...base, netIncome: 12_000, operatingIncome: 1_000 });
    expect(q.flags.oneOff).toBe(true);
    expect(q.risks.join(" ")).toMatch(/eenmalige/);
    expect(q.penalty).toBeGreaterThanOrEqual(10);
    // for a holding, gains on its stakes are its business: named, but no points lost for it
    const h = qualityChecks({ ...base, netIncome: 12_000, operatingIncome: 1_000, holding: true });
    expect(h.risks.join(" ")).toMatch(/holding/);
    expect(h.penalty).toBe(0);
  });

  it("profit that does not arrive as cash, and many new shares", () => {
    expect(qualityChecks({ ...base, operatingCashFlow: 300 }).risks.join(" ")).toMatch(/kasstroom/);
    const d = qualityChecks({ ...base, shares: 130, sharesPrev: 100 });
    expect(d.risks.join(" ")).toMatch(/aandelen \+30%/);
    expect(d.penalty).toBe(5);
  });

  it("says what it could not check", () => {
    const q = qualityChecks({ revenue: 10_000, netIncome: 1_000, operatingIncome: null, operatingCashFlow: null, acquisitions: null, goodwill: null, goodwillPrev: null, shares: null, sharesPrev: null });
    expect(q.checked).toEqual([]);
    expect(q.unchecked).toEqual(["overnames", "eenmalige winst", "kasstroom", "verwatering"]);
  });
});

describe("applied to a pick", () => {
  const pick = { ticker: "WAT", name: "Waters", region: "VS" as const, f: null, m: null, marketCap: null, score: 85, parts: {}, reasons: ["omzet groeit +81% op jaarbasis", "winstgevend: 30% nettomarge"], risks: [] };

  it("lowers the score, adds the caveats and corrects the reasons they undermine", () => {
    const out = applyQuality(pick, qualityChecks({ ...base, acquisitions: 4_000, netIncome: 3_000, operatingIncome: 1_000 }));
    expect(out.score).toBe(65);
    expect(out.reasons[0]).toBe("omzet groeit +81% op jaarbasis (deels door overnames)");
    expect(out.reasons.join(" ")).not.toMatch(/30% nettomarge/);
    expect(out.reasons.join(" ")).toMatch(/bedrijfsmarge 10%/);
    expect(out.risks.length).toBe(2);
    expect(out.checks).toEqual({ checked: ["overnames", "eenmalige winst", "kasstroom", "verwatering"], unchecked: [] });
  });
});

describe("SEC instants", () => {
  it("takes the year-end value of an instant concept (goodwill)", () => {
    const raw = { units: { USD: [{ val: 5, frame: "CY2024Q4I" }, { val: 9, frame: "CY2025Q4I" }, { val: 7, frame: "CY2025Q2I" }] } };
    expect(instantByYear(raw)).toEqual({ 2024: 5, 2025: 9 });
  });
});

describe("the latest quarter against a year earlier", () => {
  it("catches a merger after the last full year: goodwill and shares now against the same quarter a year ago", () => {
    const gw = { units: { USD: [{ val: 400, frame: "CY2025Q3I" }, { val: 420, frame: "CY2025Q4I" }, { val: 9000, frame: "CY2026Q3I" }, { val: 410, frame: "CY2026Q1I" }] } };
    expect(latestVsYearAgo(gw)).toEqual({ now: 9000, prev: 400 });
    const sh = { units: { shares: [{ val: 59, frame: "CY2025Q3" }, { val: 95, frame: "CY2026Q3" }, { val: 60, frame: "CY2025" }] } };
    expect(latestVsYearAgo(sh)).toEqual({ now: 95, prev: 59 });
    expect(latestVsYearAgo({ units: { USD: [{ val: 1, frame: "CY2026Q3I" }] } })).toBeNull();
  });
});
