// 22 Dec (audit): RoamGem's YouTube descriptions and Facebook captions had a bare "roamgem.com", so those visits landed as
// "direct" in RoamGem's per-channel numbers. The posting path adds the per-channel UTM links of
// roadgem/docs/roamgem-launch/utm-links.md (source, medium, campaign "launch", content = the video's slug).
import { describe, expect, it } from "vitest";
import { roamgemLinks, videoSlug } from "../src/lib/roamgemUtm.js";

describe("RoamGem links with UTM", () => {
  it("turns bare roamgem.com links into per-channel UTM links, once", () => {
    const d = "Plan yours free at roamgem.com\nRoute: https://roamgem.com/road-trip/route-des-grandes-alpes\n#roadtrip";
    const out = roamgemLinks(d, { business: "routify", platform: "youtube", short: true, slug: "alps-01" });
    expect(out).toContain("https://roamgem.com/?utm_source=youtube&utm_medium=shorts&utm_campaign=launch&utm_content=alps-01");
    expect(out).toContain("https://roamgem.com/road-trip/route-des-grandes-alpes?utm_source=youtube&utm_medium=shorts&utm_campaign=launch&utm_content=alps-01");
    expect(roamgemLinks(out, { business: "routify", platform: "youtube", short: true, slug: "alps-01" })).toBe(out);
  });
  it("long videos are medium video, Facebook is social; an e-mail address and other businesses are left alone", () => {
    expect(roamgemLinks("roamgem.com", { business: "roadgem", platform: "youtube", short: false, slug: "x" })).toBe("https://roamgem.com/?utm_source=youtube&utm_medium=video&utm_campaign=launch&utm_content=x");
    expect(roamgemLinks("www.roamgem.com/costs.", { business: "routify", platform: "facebook", slug: "y" })).toBe("https://roamgem.com/costs?utm_source=facebook&utm_medium=social&utm_campaign=launch&utm_content=y.");
    expect(roamgemLinks("hello@roamgem.com", { business: "routify", platform: "facebook", slug: "y" })).toBe("hello@roamgem.com");
    expect(roamgemLinks("roamgem.com", { business: "whatif", platform: "youtube", slug: "y" })).toBe("roamgem.com");
    // Instagram captions have no clickable link: they point to the bio link, so the caption stays short and readable
    expect(roamgemLinks("roamgem.com", { business: "routify", platform: "instagram", slug: "y" })).toBe("roamgem.com");
  });
  it("makes a short slug from a title", () => {
    expect(videoSlug("Pay Croatia's tolls, or save €27? (Short 3)")).toBe("pay-croatia-s-tolls-or-save-27-short-3");
  });
});
