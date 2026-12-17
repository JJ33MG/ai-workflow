// Clipping automation (Jarne, 6 Dec): the Brain picks a campaign, a moment nobody used yet, makes the clip, posts it on
// clipzss without approval, and once a day sends Jarne one Telegram message with every new clip and a button to submit it.
import { describe, expect, it } from "vitest";
import { candidateWindows, clipDescription, clipLength, footageName, markLive, missingFootage, markSubmitted, overlaps, parseScenes, pickCampaign, postedToday, submitList, type Campaign, type Footage, type PostedClip } from "../src/lib/clipping.js";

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

// Jarne, 7 Dec: Content Rewards only takes a clip within 30 minutes of it going live. Clips wait private; Jarne
// publishes one when he is at the PC and submits it within the 30 minutes.
describe("the 30-minute window", () => {
  const now = new Date("2026-12-07T22:00:00Z");
  const posted: PostedClip[] = [
    { campaignId: "a", videoUrl: "ready", postedUrl: "https://www.youtube.com/watch?v=r", at: "2026-12-07T21:30:00Z", title: "ready" },
    { campaignId: "a", videoUrl: "live", postedUrl: "https://www.youtube.com/watch?v=l", at: "2026-12-07T21:10:00Z", title: "live", liveAt: "2026-12-07T21:50:00Z" },
    { campaignId: "a", videoUrl: "late", postedUrl: "https://www.youtube.com/watch?v=x", at: "2026-12-07T21:05:00Z", title: "late", liveAt: "2026-12-07T21:00:00Z" },
    { campaignId: "a", videoUrl: "old", postedUrl: "https://www.youtube.com/watch?v=o", at: "2026-12-06T10:00:00Z", title: "old public" },
  ];
  it("says per clip: ready to publish, live with minutes left, or too late", () => {
    const l = submitList(posted, [camp("a")], now);
    const s = Object.fromEntries(l.map((r) => [r.videoUrl, [r.state, r.minutesLeft]]));
    expect(s.ready).toEqual(["ready", null]);
    expect(s.live).toEqual(["live", 20]);
    expect(s.late).toEqual(["late", 0]);
    expect(s.old).toEqual(["late", 0]); // posted public before 7 Dec 21:00 UTC: its window is long gone
    expect(l[0].videoUrl).toBe("live"); // live ones first, then ready ones
  });
  it("publishing a clip starts its 30 minutes", () => {
    const p = markLive(posted, "ready", now);
    expect(p.find((x) => x.videoUrl === "ready")?.liveAt).toBe(now.toISOString());
    expect(submitList(p, [camp("a")], now).find((r) => r.videoUrl === "ready")?.minutesLeft).toBe(30);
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
  it("ends above the footage of the chosen layout", async () => {
    const { textSvg } = await import("../src/agents/clipping.js");
    const { CLIP_LAYOUTS } = await import("../src/lib/clipping.js");
    const ys = (svg: string) => [...svg.matchAll(/ y="(\d+)"/g)].map((m) => Number(m[1]));
    expect(Math.max(...ys(textSvg(["one", "two"], "big")))).toBeLessThanOrEqual(CLIP_LAYOUTS.big.textBottom);
    expect(Math.max(...ys(textSvg(["one", "two"], "classic")))).toBeLessThanOrEqual(640);
    expect(Math.max(...ys(textSvg(["one", "two"], "classic")))).toBeGreaterThan(560);
  });
});

describe("clipLength", () => {
  it("keeps short clips for campaigns without a long minimum", () => {
    expect(clipLength({ minSec: 5, maxSec: 60 })).toEqual({ min: 8, max: 14 });
  });
  it("follows a campaign that needs at least 30 seconds", () => {
    expect(clipLength({ minSec: 30, maxSec: 45 })).toEqual({ min: 30, max: 38 });
  });
  it("never goes over the campaign maximum", () => {
    expect(clipLength({ minSec: 30, maxSec: 32 })).toEqual({ min: 30, max: 32 });
  });
});

describe("clipDescription", () => {
  it("puts the caption first, then the campaign's extra text and the hashtags", () => {
    expect(clipDescription("Wait for it", { captionExtra: "Marvel Contest of Champions" }, ["#mcoc"])).toBe("Wait for it\n\nMarvel Contest of Champions\n#mcoc");
  });
  it("puts a required tag on the first line (Foltyn: tag him first)", () => {
    expect(clipDescription("He found Area 51", { captionPrefix: "@FoltynFamily" }, ["#GTA6"])).toBe("@FoltynFamily\nHe found Area 51\n\n#GTA6");
  });
});

describe("Instagram clips (9 Dec)", () => {
  const now = new Date("2026-12-09T15:00:00Z");
  const ig = (extra: Partial<PostedClip> = {}): PostedClip => ({ campaignId: "c1", videoUrl: "https://x/v/ig1.mp4", postedUrl: null, at: "2026-12-09T02:00:00Z", title: "Ig clip", platform: "instagram", ...extra });
  it("wait in the list with no link yet, ready to publish, with the platform and the file to download", () => {
    const [r] = submitList([ig()], [camp("c1")], now);
    expect(r).toMatchObject({ state: "ready", platform: "instagram", videoUrl: "https://x/v/ig1.mp4", postedUrl: null });
  });
  it("count apart from the YouTube clips for the daily limit", () => {
    const yt: PostedClip = { campaignId: "c1", videoUrl: "y", postedUrl: null, at: "2026-12-09T03:00:00Z", title: "", };
    expect(postedToday([ig(), yt], now, "instagram")).toBe(1);
    expect(postedToday([ig(), yt], now, "youtube")).toBe(1);
    expect(postedToday([ig(), yt], now)).toBe(1);
  });
  it("are live with their Instagram link once published", () => {
    const [r] = submitList([ig({ liveAt: "2026-12-09T14:50:00Z", postedUrl: "https://www.instagram.com/reel/abc/" })], [camp("c1")], now);
    expect(r).toMatchObject({ state: "live", postedUrl: "https://www.instagram.com/reel/abc/", minutesLeft: 20 });
  });
});

describe("footage to fetch by day (10 Dec: Drive refused the Marvel footage every night)", () => {
  const camp = (id: string, active: boolean, footage: Footage[]) => ({ id, active, footage }) as unknown as Campaign;
  it("lists the Drive files of active campaigns that are not on disk yet, never a stream or an inactive campaign", () => {
    const list = [
      camp("a", true, [{ id: "d1", name: "Trailer.mp4" }, { id: "d2", name: "Old.mov" }, { id: "tw", name: "Stream", url: "https://www.twitch.tv/videos/1" }]),
      camp("b", false, [{ id: "d3", name: "x.mp4" }]),
    ];
    expect(footageName({ id: "d1", name: "Trailer.mp4" })).toBe("cr-d1.mp4");
    expect(missingFootage(list, (n) => n === "cr-d2.mov").map((f) => f.id)).toEqual(["d1"]);
  });
});
