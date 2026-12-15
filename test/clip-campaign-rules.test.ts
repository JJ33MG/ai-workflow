// 15 Dec: new campaigns (Dune Awakening Wave 2, Plotsy) with rules the pipeline must follow exactly: a different client
// tag per platform, hashtags that only count from a date, a last day, words that may never appear, and Dropbox footage.
import { describe, expect, it } from "vitest";
import { campaignHashtags, clipDescription, clipFilter, footageDownload, forbiddenIn, missingFootage, onScreenLines, pickCampaign, type Campaign } from "../src/lib/clipping.js";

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
