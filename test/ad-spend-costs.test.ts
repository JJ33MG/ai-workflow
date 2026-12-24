// 24 Dec: the chat called RoamGem's €2.87 of API costs "€294" (raw cents, no unit) and left the €10 of Meta ads out.
import { describe, expect, it } from "vitest";
import { adSpendRows, eurosForModel } from "../src/lib/adSpendCosts.js";

describe("Meta ad spend as RoamGem cost", () => {
  it("turns the watcher's days into one cent row per day with spend", () => {
    expect(adSpendRows([{ date: "2026-12-22", spendEur: 0 }, { date: "2026-12-23", spendEur: 9.77 }, { date: "2026-12-24", spendEur: 0.6 }]))
      .toEqual([{ day: "2026-12-23", cents: 977 }, { day: "2026-12-24", cents: 60 }]);
  });
});

describe("money for the chat model", () => {
  it("writes cent fields as euro text so the model never reads cents as euros", () => {
    const out = eurosForModel({ money: { revenueMonth: 0, costsMonth: 2858, netMonth: -2858, goalMonth: 1000000 }, businesses: [{ id: "roadgem", costsMonth: 287, profitMonth: -287, salesMonth: 0, costsByCategory: { claude_api: 239, meta_ads: 1037 } }] }) as any;
    expect(out.money.costsMonth).toBe("€28,58");
    expect(out.money.netMonth).toBe("-€28,58");
    expect(out.businesses[0].costsMonth).toBe("€2,87");
    expect(out.businesses[0].salesMonth).toBe(0); // a count, not money
    expect(out.businesses[0].costsByCategory.meta_ads).toBe("€10,37");
  });
});

describe("recent changes for every agent (Jarne, 24 Dec: agents must stay up to date with what we change every day)", () => {
  it("gives the last 7 days of done entries and the next 7 days of planned ones, own business + company, newest first", async () => {
    const { recentChanges } = await import("../src/lib/calendar.js");
    const entries = [
      { id: "1", date: "2026-12-24", business: "roadgem", text: "Ads land on the trip", kind: "done" as const },
      { id: "2", date: "2026-12-20", business: "roadgem", text: "old", kind: "done" as const },
      { id: "3", date: "2026-12-23", business: "company", text: "CEO chat fixed", kind: "done" as const },
      { id: "4", date: "2026-12-23", business: "whatif", text: "What If tests", kind: "done" as const },
      { id: "5", date: "2026-12-27", business: "roadgem", text: "new ads", kind: "planned" as const },
    ];
    const r = recentChanges(entries, "2026-12-24", { business: "roadgem" });
    expect(r.done.map((e) => e.id)).toEqual(["1", "3", "2"]);
    expect(r.planned.map((e) => e.id)).toEqual(["5"]);
    expect(recentChanges(entries, "2026-12-24").done.map((e) => e.id)).toEqual(["1", "3", "4", "2"]);
    expect(recentChanges(entries, "2026-12-28", { business: "roadgem" }).done.map((e) => e.id)).toEqual(["1", "3"]);
  });
});

describe("merging ad plans into the approved videos (24 Dec, landing on the trip)", () => {
  it("adds each plan to its video by name, keeps text and video, refuses an invalid plan", async () => {
    const { mergeAdPlans } = await import("../src/lib/roamgemAdsPlan.js");
    const videos = [{ name: "story-dolomites", videoUrl: "https://x/a.mp4", primaryText: "Pay the vignette?", plan: { from: "Munich", to: "Ortisei", days: 3, vehicle: "car" } }, { name: "story-split", videoUrl: "https://x/b.mp4", primaryText: "Old road" }];
    const r = mergeAdPlans(videos as any, { "story-dolomites": { from: "Munich", to: "Ortisei", days: 3, vehicle: "car", tripId: "cmxz1n6hf00wyb39s6rgpbxe9" }, "story-unknown": { to: "X", days: 1, vehicle: "car" } });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.videos[0]).toMatchObject({ name: "story-dolomites", primaryText: "Pay the vignette?", plan: { tripId: "cmxz1n6hf00wyb39s6rgpbxe9" } });
    expect(r.videos[1]).toEqual(videos[1]);
    expect(r.unknown).toEqual(["story-unknown"]);
    expect(mergeAdPlans(videos as any, { "story-split": { days: 99 } }).ok).toBe(false);
  });
});
