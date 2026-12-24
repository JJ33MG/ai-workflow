import { describe, expect, it } from "vitest";
import { UPLOAD_SLOTS } from "../src/agents/youtubeUpload.js";

describe("YouTube upload slots", () => {
  it("What If uploads 3 a day (Jarne, 21 Dec): 12:45, 17:30 and 20:30 Prague", () => {
    expect(UPLOAD_SLOTS.whatif).toEqual([[12, 45], [17, 30], [20, 30]]);
  });
  it("Black Box and The Sticks keep one a day", () => {
    expect(UPLOAD_SLOTS["black-box-files"]).toHaveLength(1);
    expect(UPLOAD_SLOTS["the-sticks"]).toHaveLength(1);
  });
});

// 22 Dec (audit): videos planned before What If went to 3 a day kept the old 2-a-day plan, so from 27 Dec the 20:30
// slot stayed empty. Planned future uploads move forward into free slots, in the same order; nothing moves later.
describe("compactPlan: planned uploads fill slots that were added later", () => {
  it("moves later uploads into the new 20:30 slots, keeps their order, never later, never one about to run", async () => {
    const { compactPlan } = await import("../src/lib/postSlot.js");
    const slots = [[12, 45], [17, 30], [20, 30]] as const;
    const now = new Date("2026-12-22T09:00:00Z");  // 10:00 Prague
    // planned under the old 2 slots: 12:45 and 17:30 Prague for 3 days (11:45 and 16:30 UTC)
    const items = ["22", "23", "24"].flatMap((d) => [
      { videoUrl: `v${d}a`, at: `2026-12-${d}T11:45:00.000Z` }, { videoUrl: `v${d}b`, at: `2026-12-${d}T16:30:00.000Z` }]);
    const out = compactPlan(items, now, slots);
    const at = Object.fromEntries(out.map((p) => [p.videoUrl, p.at]));
    expect(at).toEqual({
      v22a: "2026-12-22T11:45:00.000Z", v22b: "2026-12-22T16:30:00.000Z", v23a: "2026-12-22T19:30:00.000Z",
      v23b: "2026-12-23T11:45:00.000Z", v24a: "2026-12-23T16:30:00.000Z", v24b: "2026-12-23T19:30:00.000Z",
    });
    // already compact: unchanged
    expect(compactPlan(out, now, slots)).toEqual(out);
    // one about to run (within 15 minutes) stays where it is
    const soon = compactPlan([{ videoUrl: "x", at: "2026-12-22T09:10:00.000Z" }, { videoUrl: "y", at: "2026-12-25T11:45:00.000Z" }], now, slots);
    expect(soon).toEqual([{ videoUrl: "x", at: "2026-12-22T09:10:00.000Z" }, { videoUrl: "y", at: "2026-12-22T11:45:00.000Z" }]);
  });
});

describe("dropStale: a planned slot whose video no longer waits frees up (24 Dec)", () => {
  it("drops future slots of videos that are gone or online and keeps past ones and live ones", async () => {
    const { dropStale } = await import("../src/lib/postSlot.js");
    const now = new Date("2026-12-24T18:00:00Z");
    const items = [
      { videoUrl: "posted-past", at: "2026-12-22T11:15:00.000Z" },
      { videoUrl: "ghost", at: "2026-12-24T18:45:00.000Z" },
      { videoUrl: "ghost2", at: "2026-12-25T11:15:00.000Z" },
      { videoUrl: "waiting", at: "2026-12-26T11:15:00.000Z" },
    ];
    const live = new Set(["waiting"]);
    expect(dropStale(items, now, (u) => live.has(u)).map((p) => p.videoUrl)).toEqual(["posted-past", "waiting"]);
  });
});
