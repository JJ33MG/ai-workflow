// 15 Dec: new campaigns (Dune Awakening Wave 2, Plotsy) with rules the pipeline must follow exactly: a different client
// tag per platform, hashtags that only count from a date, a last day, words that may never appear, and Dropbox footage.
import { describe, expect, it } from "vitest";
import { campaignFactsText } from "../src/lib/autopost.js";
import { requiredCaptionTexts, CLIP_LAYOUT, CLIP_LAYOUTS, campaignHashtags, captionStyle, clipDescription, clipFilter, footageDownload, forbiddenIn, missingFootage, onScreenLines, pickCampaign, type Campaign } from "../src/lib/clipping.js";

const camp = (id: string, extra: Partial<Campaign> = {}): Campaign => ({
  id, name: id, url: `https://contentrewards.com/c/campaigns/${id}`, active: true, kind: "gameplay", minSec: 8, maxSec: 60,
  brief: "", types: [], hashtags: [], footage: [{ id: "f1", name: "B-roll.mp4" }], ...extra,
});

describe("a client tag per platform (Dune: @duneawakening on Instagram, @Funcom on YouTube)", () => {
  const c = { captionExtra: "Now up to 50% off. Blood and Ice expansion free.", platformExtra: { youtube: "@Funcom Now up to 50% off. Blood and Ice expansion free.", instagram: "@duneawakening Now up to 50% off. Blood and Ice expansion free." } };
  it("uses the platform's own extra text", () => {
    expect(clipDescription("Worm incoming", c, ["#DuneAwakening"], "youtube")).toBe("Worm incoming\n\n@Funcom Now up to 50% off. Blood and Ice expansion free.\n#DuneAwakening");
    expect(clipDescription("Worm incoming", c, ["#DuneAwakening"], "instagram")).toBe("Worm incoming\n\n@duneawakening Now up to 50% off. Blood and Ice expansion free.\n#DuneAwakening");
  });
  it("falls back to captionExtra without a platform text", () => {
    expect(clipDescription("Worm incoming", { captionExtra: "Offer" }, ["#a"], "instagram")).toBe("Worm incoming\n\nOffer\n#a");
  });
});

describe("hashtags from a date (Dune: #DunePartThree from 16 to 31 Dec)", () => {
  const c = camp("d", { hashtags: ["#DuneAwakening", "#BloodAndIce"], datedHashtags: [{ from: "2026-12-16", to: "2026-12-31", tags: ["#DunePartThree"] }] });
  it("adds them only inside the window (Prague days)", () => {
    expect(campaignHashtags(c, c.footage[0], new Date("2026-12-15T12:00:00Z"))).toEqual(["#DuneAwakening", "#BloodAndIce"]);
    expect(campaignHashtags(c, c.footage[0], new Date("2026-12-15T23:30:00Z"))).toEqual(["#DuneAwakening", "#BloodAndIce", "#DunePartThree"]);
    expect(campaignHashtags(c, c.footage[0], new Date("2026-12-31T20:00:00Z"))).toEqual(["#DuneAwakening", "#BloodAndIce", "#DunePartThree"]);
    expect(campaignHashtags(c, c.footage[0], new Date("2027-01-01T12:00:00Z"))).toEqual(["#DuneAwakening", "#BloodAndIce"]);
  });
  it("keeps a source's own hashtags first (Reach: the streamer's tag)", () => {
    expect(campaignHashtags(c, { id: "x", name: "x", hashtags: ["#Lacy"] }, new Date("2026-12-20T12:00:00Z"))).toEqual(["#Lacy", "#DunePartThree"]);
  });
});

describe("a campaign's last day (Dune Wave 2 ends 31 Dec, Turok closes 19 Dec)", () => {
  it("is never picked after it", () => {
    const list = [camp("old", { until: "2026-12-31" })];
    expect(pickCampaign(list, [], new Date("2026-12-31T20:00:00Z"))?.id).toBe("old");
    expect(pickCampaign(list, [], new Date("2027-01-01T08:00:00Z"))).toBeNull();
  });
});

describe("words a campaign forbids (Dune: never 'free to play'; Plotsy: never 'based on')", () => {
  it("finds them case-insensitively in any of the texts", () => {
    const c = { forbidden: ["free to play", "free to try", "% off"] };
    expect(forbiddenIn(["POV: the worm shows up", "Join the fight"], c)).toBeNull();
    expect(forbiddenIn(["This is FREE TO PLAY now"], c)).toBe("free to play");
    expect(forbiddenIn(["Up to 50% OFF"], c)).toBe("% off");
    expect(forbiddenIn(["anything"], {})).toBeNull();
  });
});

describe("Dropbox footage (Dune: the GAME folder)", () => {
  const dbx = { id: "dbx-pav", name: "Dune_PAVCombat.mp4", url: "https://www.dropbox.com/scl/fo/abc/AN1/Dune_PAVCombat.mp4?rlkey=k&dl=0" };
  it("downloads a Dropbox file, a Drive file by its id, and leaves streams to yt-dlp", () => {
    expect(footageDownload(dbx)).toBe(dbx.url);
    expect(footageDownload({ id: "1abc", name: "a.mp4" })).toBe("https://drive.google.com/file/d/1abc/view");
    expect(footageDownload({ id: "tw", name: "s", url: "https://www.twitch.tv/videos/1" })).toBeNull();
  });
  it("is fetched by day like Drive footage", () => {
    const c = camp("d", { footage: [dbx, { id: "tw", name: "s", url: "https://www.twitch.tv/videos/1" }] });
    expect(missingFootage([c], () => false).map((f) => f.id)).toEqual(["dbx-pav"]);
  });
});

describe("FTC disclosure (Plotsy, Spyro: #Ad on its own line, the first hashtag after the caption)", () => {
  it("puts #Ad alone on a line, then the other hashtags", () => {
    expect(clipDescription("Spyro is back", { platformExtra: { instagram: "@spyro" } }, ["#Ad", "#Spyro"], "instagram")).toBe("Spyro is back\n\n@spyro\n#Ad\n#Spyro");
    expect(clipDescription("Spyro is back", {}, ["#Ad"], "instagram")).toBe("Spyro is back\n\n#Ad");
  });
  it("never lets the written caption carry its own hashtags (they would come before #Ad)", () => {
    expect(clipDescription("Spyro is back #spyro #gaming", {}, ["#Ad", "#Spyro"])).toBe("Spyro is back\n\n#Ad\n#Spyro");
  });
});

describe("an exact caption (SEGA: copy it word for word, a different tag on YouTube)", () => {
  const c = { captionExact: { instagram: "Pre-order now. @sth_game\n#Ad", youtube: "Pre-order now. @SEGA_West\n#Ad" }, captionExtra: "ignored" };
  it("is the whole description, nothing added", () => {
    expect(clipDescription("anything the model wrote", c, ["#x"], "instagram")).toBe("Pre-order now. @sth_game\n#Ad");
    expect(clipDescription("anything", c, ["#x"], "youtube")).toBe("Pre-order now. @SEGA_West\n#Ad");
  });
});

describe("on-screen text from a fixed list (SEGA: pick a line that matches the clip)", () => {
  const c = { fixedLines: true, types: [{ name: "Combat", show: "fights", lines: ["STRANGER THAN HEAVEN's combat looks so satisfying."] }, { name: "Setting", show: "city", lines: ["Can't wait to explore 1951 Atami in STRANGER THAN HEAVEN"] }] };
  it("keeps a listed line and replaces anything else with the chosen type's first line", () => {
    expect(onScreenLines(["Can't wait to explore 1951 Atami in STRANGER THAN HEAVEN"], "Combat", c)).toEqual(["Can't wait to explore 1951 Atami in STRANGER THAN HEAVEN"]);
    expect(onScreenLines(["POV: made up"], "Setting", c)).toEqual(["Can't wait to explore 1951 Atami in STRANGER THAN HEAVEN"]);
    expect(onScreenLines(["POV: made up"], "unknown", c)).toEqual(["STRANGER THAN HEAVEN's combat looks so satisfying."]);
  });
  it("leaves the text alone without the rule", () => {
    expect(onScreenLines(["POV: free"], "Combat", { types: c.types })).toEqual(["POV: free"]);
  });
});

describe("the picture (render filter)", () => {
  it("blurred background, footage in the middle, the text layer, and no logo by default", () => {
    const fc = clipFilter({});
    expect(fc).toContain("boxblur");
    expect(fc).toContain("[v1][1:v]overlay=0:0");
    expect(fc).not.toContain("[2:v]");
  });
  it("adds the campaign logo top right when the campaign requires one (Plotsy, SEGA)", () => {
    const fc = clipFilter({ logo: true });
    expect(fc).toContain("[2:v]scale=300:-1[logo]");
    expect(fc).toMatch(/overlay=W-w-50:120/);
    expect(fc.endsWith("format=yuv420p[v]")).toBe(true);
  });
  it("burns in the spoken words for talk clips", () => {
    expect(clipFilter({ srt: "/tmp/a.srt" })).toContain("subtitles=filename='/tmp/a.srt'");
  });
});

describe("the bigger layout (17 Dec: bigger footage, sharper captions)", () => {
  it("is the default; the old layout stays available as 'classic'", () => {
    expect(CLIP_LAYOUT).toBe("big");
    expect(clipFilter({})).toBe(clipFilter({ layout: "big" }));
    // classic is exactly the picture of before 17 Dec
    expect(clipFilter({ layout: "classic" })).toContain("[b]scale=1080:-2[fg];[bg][fg]overlay=0:(H-h)/2[v1]");
    expect(captionStyle("classic")).toBe("FontName=Noto Sans,Bold=1,FontSize=11,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=2,Shadow=0,Alignment=2,MarginV=70");
  });
  it("footage is a zoomed centre crop 960 px tall (half the frame, was 608), starting under the hook text", () => {
    const fc = clipFilter({ layout: "big" });
    expect(fc).toContain("[b]scale=-2:960,crop=1080:960[fg];[bg][fg]overlay=0:560[v1]");
    const L = CLIP_LAYOUTS.big;
    expect(L.textBottom).toBeLessThanOrEqual(560);
    // a 16:9 source keeps the middle ~63% of its width, so the action in the middle stays in
    expect(1080 / (960 * 16 / 9)).toBeGreaterThan(0.6);
    // footage ends above the bottom UI band (Shorts/Reels: bottom ~20% at least)
    expect(560 + 960).toBeLessThanOrEqual(1920 * 0.8);
  });
  it("captions: pixel units, big bold white with a thick black outline, above the bottom UI and clear of the right buttons", () => {
    const st = captionStyle("big");
    expect(st).toContain("PlayResX=1080,PlayResY=1920");
    expect(st).toContain("Bold=1");
    expect(st).toContain("FontSize=84");
    expect(st).toContain("PrimaryColour=&H00FFFFFF");
    expect(st).toContain("OutlineColour=&H00000000");
    expect(st).toContain("Outline=7");
    expect(st).toContain("Alignment=2");
    const n = (k: string) => Number(new RegExp(`${k}=(\\d+)`).exec(st)?.[1]);
    // bottom of the caption block at 1920 - MarginV: between 60% and 66% of the height, above Google's 1248 px line
    expect(1920 - n("MarginV")).toBeGreaterThanOrEqual(1920 * 0.6);
    expect(1920 - n("MarginV")).toBeLessThanOrEqual(1248);
    expect(n("MarginR")).toBeGreaterThanOrEqual(192);
    expect(n("MarginL")).toBe(n("MarginR"));
    expect(clipFilter({ srt: "/tmp/a.srt" })).toContain(`force_style='${st}'`);
  });
});

// 22 Dec (Verbeterlijst check:repeat): the brand's required text is a source for the reel check, per platform too.
describe("the campaign's required caption text (Dune: 'Now up to 50% off. Blood and Ice expansion free.')", () => {
  const dune = camp("dune", { name: "Dune Awakening Wave 2", brief: "Game clips only. Never 'free to play'.", forbidden: ["free to play"],
    platformExtra: { youtube: "@Funcom Now up to 50% off. Blood and Ice expansion free.", instagram: "@duneawakening Now up to 50% off. Blood and Ice expansion free." } });
  it("lists every required text, the per-platform ones included", () => {
    expect(requiredCaptionTexts(dune)).toEqual(["@Funcom Now up to 50% off. Blood and Ice expansion free.", "@duneawakening Now up to 50% off. Blood and Ice expansion free."]);
    expect(requiredCaptionTexts(camp("p", { captionPrefix: "@foltyn", captionExtra: "Credit: X", captionExact: { instagram: "Pre-order now.\n#Ad" } }))).toEqual(["@foltyn", "Credit: X", "Pre-order now.\n#Ad"]);
    expect(requiredCaptionTexts(camp("none"))).toEqual([]);
  });
  it("puts it in the check's sources as required, next to the forbidden words", () => {
    const t = campaignFactsText(dune);
    expect(t).toMatch(/Required caption text.*Now up to 50% off\. Blood and Ice expansion free\./s);
    expect(t).toMatch(/Never in the text: "free to play"/);
  });
  it("names the brand's temporary hashtags too, also behind a very long brief", () => {
    const t = campaignFactsText(camp("dune", { brief: "x".repeat(5000), hashtags: ["#DuneAwakening"], datedHashtags: [{ from: "2026-12-16", to: "2026-12-31", tags: ["#DunePartThree"] }] }));
    expect(t).toContain("#DuneAwakening");
    expect(t).toMatch(/demands from 2026-12-16 to 2026-12-31.*#DunePartThree/);
  });
});
