import { describe, expect, it } from "vitest";
import { dcf, latest, splitAdjusted, trailing, yearly } from "../src/lib/wealthStocks.js";
const row = (start: string | undefined, end: string, val: number, form = "10-K", filed = end) => ({ start, end, val, form, filed, fy: 0, fp: "FY", accn: "" });
const facts = (tags: Record<string, unknown[]>) => ({ entityName: "X", facts: { "us-gaap": Object.fromEntries(Object.entries(tags).map(([t, l]) => [t, { units: { USD: l } }])) } }) as never;

describe("figures out of the filings", () => {
  const f = facts({ Revenues: [row("2024-01-01", "2024-12-31", 100), row("2025-01-01", "2025-12-31", 120), row("2025-01-01", "2025-03-31", 25, "10-Q"), row("2026-01-01", "2026-03-31", 40, "10-Q")] });
  it("keeps whole years only, and adds the newest quarters minus the same ones a year before", () => {
    expect(yearly(f, "revenue", "USD").map((p) => p.value)).toEqual([100, 120]);
    expect(trailing(f, "revenue", "USD")).toMatchObject({ end: "2026-03-31", value: 135, ttm: true });
  });
  it("takes the whole when a company also reports a part under another name", () => {
    const g = facts({ Revenues: [row("2025-01-01", "2025-12-31", 120)], RevenueFromContractWithCustomerExcludingAssessedTax: [row("2025-01-01", "2025-12-31", 30)] });
    expect(yearly(g, "revenue", "USD").at(-1)!.value).toBe(120);
  });
  it("says nothing when nothing was filed", () => { expect(latest(facts({}), "cash", "USD")).toBeNull(); expect(trailing(facts({}), "revenue", "USD")).toBeNull(); });
  it("counts a share split only when it came after the filing", () => {
    const s = [{ t: Date.parse("2026-06-01") / 1000, ratio: 10 }] as never;
    expect(splitAdjusted({ end: "", value: 5, filed: "2026-02-01" }, s)).toBe(50);
    expect(splitAdjusted({ end: "", value: 5, filed: "2026-08-01" }, s)).toBe(5);
  });
  it("values more growth higher and a higher demanded return lower", () => {
    const base = { growthPct: 5, ratePct: 9, endPct: 2.5, cut: 0 } as never, v = dcf(100, base);
    expect(dcf(100, { ...(base as object), growthPct: 8 } as never)).toBeGreaterThan(v);
    expect(dcf(100, { ...(base as object), ratePct: 11 } as never)).toBeLessThan(v);
  });
});
