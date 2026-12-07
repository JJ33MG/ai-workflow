// Clipping automation (Jarne, 6 Dec): the Brain picks a campaign, a moment nobody used yet, makes the clip, posts it on
// clipzss without approval, and once a day sends Jarne one Telegram message with every new clip and a button to submit it.
import { describe, expect, it } from "vitest";
import { candidateWindows, digestMessage, markSubmitted, overlaps, parseScenes, pickCampaign, submitList, type Campaign, type PostedClip } from "../src/lib/clipping.js";

const camp = (id: string, extra: Partial<Campaign> = {}): Campaign => ({
  id, name: id, url: `https://contentrewards.com/c/campaigns/${id}`, active: true, kind: "gameplay", minSec: 8, maxSec: 60,
  brief: "", types: [], hashtags: [], footage: [{ id: "f1", name: "B-roll.mp4" }], ...extra,
});

describe("scenes", () => {
  it("reads the cut times from ffmpeg's showinfo output", () => {
    const out = "[Parsed_showinfo_1 @ 0x1] n:   0 pts:  45045 pts_time:1.5015  pos: 1\n[Parsed_showinfo_1 @ 0x1] n:   1 pts:  90090 pts_time:12.0 pos: 2\nnoise";
    expect(parseScenes(out)).toEqual([1.5015, 12]);
  });
});

describe("a moment nobody used", () => {
  it("windows of 8 to 14 seconds made of whole shots, never overlapping a used moment", () => {
    const cuts = [0, 3, 9, 20, 24, 30, 45];
    const w = candidateWindows(cuts, 50, [[9, 20]], { min: 8, max: 14 });
    expect(w.length).toBeGreaterThan(0);
    for (const [a, b] of w) {
      expect(b - a).toBeGreaterThanOrEqual(8);
      expect(b - a).toBeLessThanOrEqual(14);
      expect(overlaps([a, b], [[9, 20]])).toBe(false);
    }
    // never in the first seconds of a file (fade-in from black)
    expect(candidateWindows(cuts, 50, [], { min: 8, max: 14, skipStart: 1.5 }).every(([a]) => a >= 1.5)).toBe(true)
    // a single long shot is trimmed to the maximum rather than skipped
    expect(candidateWindows([0, 40], 40, [], { min: 8, max: 14 })[0]).toEqual([0, 14]);
  });

  it("overlap means any shared second", () => {
    expect(overlaps([5, 10], [[9.5, 12]])).toBe(true);
    expect(overlaps([5, 10], [[10, 12]])).toBe(false);
  });
});

describe("which campaign next", () => {
  it("the active campaign with the fewest clips today; inactive or without footage never", () => {
    const posted: PostedClip[] = [
      { campaignId: "a", videoUrl: "v1", postedUrl: "y1", at: "2026-12-07T10:00:00Z", title: "t" },
      { campaignId: "a", videoUrl: "v2", postedUrl: "y2", at: "2026-12-07T12:00:00Z", title: "t" },
      { campaignId: "b", videoUrl: "v3", postedUrl: "y3", at: "2026-12-07T11:00:00Z", title: "t" },
    ];
    const list = [camp("a"), camp("b"), camp("c", { active: false }), camp("d", { footage: [] })];
    expect(pickCampaign(list, posted, new Date("2026-12-07T13:00:00Z"))?.id).toBe("b");
    expect(pickCampaign([camp("c", { active: false })], posted, new Date())).toBeNull();
  });
});

describe("the daily message", () => {
  it("one line per new clip with a button to the clip and one to submit it at its campaign", () => {
    const posted: PostedClip[] = [
      { campaignId: "a", videoUrl: "v1", postedUrl: "https://www.youtube.com/watch?v=1", at: "2026-12-07T10:00:00Z", title: "leaf" },
      { campaignId: "a", videoUrl: "v0", postedUrl: "https://www.youtube.com/watch?v=0", at: "2026-12-05T10:00:00Z", title: "old" },
    ];
    const m = digestMessage(posted, [camp("a", { name: "TROLLHEIM" })], new Date("2026-12-08T08:00:00Z"));
    expect(m.text).toMatch(/1 nieuwe clip/);
    expect(m.text).toMatch(/TROLLHEIM/);
    expect(m.text).not.toMatch(/old/);
    expect(m.buttons[0]).toEqual([
      { text: "▶️ Clip 1", url: "https://www.youtube.com/watch?v=1" },
      { text: "📤 Indienen: TROLLHEIM", url: "https://contentrewards.com/c/campaigns/a" },
    ]);
    expect(digestMessage([], [], new Date()).text).toMatch(/geen nieuwe clips/i);
  });
});

// Jarne, 7 Dec: submitting is easier on the PC, so the dashboard lists every clip with its link, its campaign and
// whether he already submitted it; ticking it off is remembered.
describe("submitting from the dashboard", () => {
  const posted: PostedClip[] = [
    { campaignId: "a", videoUrl: "v1", postedUrl: "https://www.youtube.com/watch?v=1", at: "2026-12-06T10:00:00Z", title: "leaf" },
    { campaignId: "a", videoUrl: "v2", postedUrl: "https://www.youtube.com/watch?v=2", at: "2026-12-07T10:00:00Z", title: "gnome" },
    { campaignId: "a", videoUrl: "v3", postedUrl: null, at: "2026-12-07T11:00:00Z", title: "not online yet" },
  ];
  it("lists the clips that are online, newest first, with their campaign and submit link", () => {
    const l = submitList(posted, [camp("a", { name: "TROLLHEIM" })]);
    expect(l.map((r) => r.title)).toEqual(["gnome", "leaf"]);
    expect(l[0]).toMatchObject({ videoUrl: "v2", postedUrl: "https://www.youtube.com/watch?v=2", campaign: "TROLLHEIM", submitUrl: "https://contentrewards.com/c/campaigns/a", submittedAt: null });
  });
  it("remembers a clip as submitted, and can undo it", () => {
    const now = new Date("2026-12-07T19:00:00Z");
    const done = markSubmitted(posted, "v1", true, now);
    expect(done.find((p) => p.videoUrl === "v1")?.submittedAt).toBe("2026-12-07T19:00:00.000Z");
    expect(submitList(done, [camp("a")]).find((r) => r.videoUrl === "v1")?.submittedAt).toBe("2026-12-07T19:00:00.000Z");
    expect(markSubmitted(done, "v1", false, now).find((p) => p.videoUrl === "v1")?.submittedAt).toBeUndefined();
  });
});

describe("on-screen text", () => {
  it("white with a black outline, wrapped, escaped, ending above the footage strip", async () => {
    const { textSvg } = await import("../src/agents/clipping.js");
    const svg = textSvg(["POV", "you just found the game where even the mushrooms are taller than you & me"]);
    expect(svg).toContain(">POV<");
    expect(svg).toContain("&amp; me");
    expect((svg.match(/<text /g) ?? []).length).toBeGreaterThanOrEqual(3);
    expect(svg).toContain('stroke="#000"');
  });
});
