import { describe, expect, it } from "vitest";
import { UPLOAD_SLOTS } from "../src/agents/youtubeUpload.js";
import { compactPlan, goesFirst } from "../src/lib/postSlot.js";

describe("YouTube upload slots", () => {
  it("What If is back to 2 a day at the old fixed hours (Jarne, 25 Dec): 12:45 and 17:30 Prague", () => {
    expect(UPLOAD_SLOTS.whatif).toEqual([[12, 45], [17, 30]]);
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

// 25 Dec (Jarne: back to the old upload plan): What If went from 3 rotating slots to 2 fixed ones, so uploads already
// planned at 15:30, 22:00 or 23:30 sit on times that are no slot any more. Those move to the next free slot, in order.
describe("compactPlan: uploads planned on a slot that no longer exists", () => {
  it("re-slots them in order onto the remaining slots, also when that is later; valid ones never move later", async () => {
    const { compactPlan } = await import("../src/lib/postSlot.js");
    const slots = [[12, 45], [17, 30]] as const;
    const now = new Date("2026-12-25T10:30:00Z");  // 11:30 Prague
    const items = [
      { videoUrl: "a", at: "2026-12-25T13:00:00.000Z" },  // 14:00 Prague, no slot
      { videoUrl: "b", at: "2026-12-25T15:30:00.000Z" },  // 16:30, no slot
      { videoUrl: "c", at: "2026-12-25T22:30:00.000Z" },  // 23:30, no slot
      { videoUrl: "d", at: "2026-12-26T11:45:00.000Z" },  // 12:45: a slot, but taken by c now
    ];
    const out = compactPlan(items, now, slots as never);
    expect(out.map((p) => [p.videoUrl, p.at])).toEqual([
      ["a", "2026-12-25T11:45:00.000Z"], ["b", "2026-12-25T16:30:00.000Z"], ["c", "2026-12-26T11:45:00.000Z"], ["d", "2026-12-26T16:30:00.000Z"],
    ]);
    expect(compactPlan(out, now, slots as never)).toEqual(out);
    // a plan that is already on its slots, with a gap before it, still only moves earlier
    const ok = compactPlan([{ videoUrl: "x", at: "2026-12-27T16:30:00.000Z" }], now, slots as never);
    expect(ok[0].at).toBe("2026-12-25T11:45:00.000Z");
  });
});

// 27 Dec: What If had uploads planned until 13 Jan, so "the week of 21-27 Dec" would have come online 17 days late.
describe("a weekly compilation goes first", () => {
  const slots = [[12, 45], [17, 30]] as const;
  const now = new Date("2026-12-27T19:30:00Z");
  const plan = [["a", "2026-12-28T11:45:00.000Z"], ["b", "2026-12-28T16:30:00.000Z"], ["c", "2026-12-29T11:45:00.000Z"], ["week", "2026-12-29T16:30:00.000Z"]].map(([videoUrl, at]) => ({ videoUrl, at }));
  const times = (l: { videoUrl: string; at: string }[]) => l.map((p) => `${p.videoUrl} ${p.at.slice(5, 16)}`);
  it("takes the next slot, the others move one slot back in the same order, never two on one slot", () => {
    const next = compactPlan(plan, now, slots, (p) => p.videoUrl === "week");
    expect(times(next)).toEqual(["week 12-28T11:45", "a 12-28T16:30", "b 12-29T11:45", "c 12-29T16:30"]);
    expect(compactPlan(next, now, slots, (p) => p.videoUrl === "week")).toEqual(next);  // the hourly run changes nothing more
  });
  it("goes first: the compilation and a What If in the new look, never another channel or an old one (29 Dec)", () => {
    const v = (business: string, title: string, note?: string) => goesFirst({ business, title, note });
    expect([v("whatif", "What If compilation 21-27 Dec"), v("whatif", "What If 59: the Moon falls", "Nieuwe stijl (29 dec)")]).toEqual([true, true]);
    expect([v("whatif", "What If 60: heartbeats", "Not the Nieuwe stijl"), v("whatif", "What If 61: gold"), v("the-sticks", "The Sticks S3E3", "Nieuwe stijl")]).toEqual([false, false, false]);
  });
  it("never takes the slot of an upload that is about to run", () => {
    const next = compactPlan(plan, new Date("2026-12-28T11:35:00Z"), slots, (p) => p.videoUrl === "week");
    expect(times(next)).toEqual(["a 12-28T11:45", "week 12-28T16:30", "b 12-29T11:45", "c 12-29T16:30"]);
  });
});
