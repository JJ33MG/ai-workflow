// 23 Dec: a crash-explainer:gather_leads crawl (up to 150 min) in the one slow lane held up the robo run, the RoamGem
// number refreshes and the idea lab for over an hour. Long crawls get a lane of their own.
import { describe, expect, it } from "vitest";
import { laneOf } from "../src/lib/tasks.js";

describe("task lanes", () => {
  it("puts long crawls and renders in the long lane, short ticks in the fast lane, the rest in the normal lane", () => {
    expect(laneOf("crash-explainer", "gather_leads")).toBe("long");
    expect(laneOf("crash-explainer", "gather_sites")).toBe("long");
    expect(laneOf("clipping", "clip_make")).toBe("long");
    expect(laneOf("scout", "idea_until")).toBe("long");
    expect(laneOf("ceo", "telegram_tick")).toBe("fast");
    expect(laneOf("robo", "robo_daily")).toBe("slow");
    expect(laneOf("routify", "sync_stats")).toBe("slow");
    expect(laneOf("marketing", "youtube_upload")).toBe("slow");
  });
});

describe("long lane", () => {
  it("runs up to 3 long tasks side by side, so an idea run never waits behind a 2.5-hour crawl", async () => {
    const { longLaneTicker } = await import("../src/lib/tasks.js");
    let running = 0, peak = 0, started = 0;
    const releases: Array<() => void> = [];
    const tick = longLaneTicker(async () => {
      started++; running++; peak = Math.max(peak, running);
      await new Promise<void>((r) => releases.push(r));
      running--;
      return 1;
    }, 3);
    for (let i = 0; i < 6; i++) tick();
    expect(started).toBe(3);
    releases.shift()!();
    await new Promise((r) => setTimeout(r, 0));
    tick();
    expect(started).toBe(4);
    expect(peak).toBe(3);
  });
});
