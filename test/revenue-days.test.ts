// 22 Dec (audit): "days without revenue" said 47 in the digest and 48 in the status: two moments, rounded down on hours.
// One shared function counts Prague calendar days, so every place shows the same number all day.
import { describe, expect, it } from "vitest";
import { daysWithoutRevenue } from "../src/lib/revenueDays.js";

describe("days without revenue", () => {
  it("counts Prague calendar days, the same number at 05:00 and at 21:05", () => {
    const since = new Date("2026-11-04T22:30:00Z");  // 4 Nov 23:30 Prague
    expect(daysWithoutRevenue(since, new Date("2026-12-22T04:00:00Z"))).toBe(48);  // 22 Dec 05:00 Prague
    expect(daysWithoutRevenue(since, new Date("2026-12-22T20:05:00Z"))).toBe(48);  // 22 Dec 21:05 Prague
    expect(daysWithoutRevenue(since, new Date("2026-11-04T22:45:00Z"))).toBe(0);
    expect(daysWithoutRevenue(since, new Date("2026-11-04T23:05:00Z"))).toBe(1);  // 5 Nov 00:05 Prague
  });
});
