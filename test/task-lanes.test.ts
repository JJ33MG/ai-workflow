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
