// RoamGem ads manager (Jarne, 22 Dec: "1 keer instellen, daarna doet de Brain het"; €8/day, 21 days, €168 approved):
// the exact Marketing API payloads, the budget guard (never above what Jarne approved, never raised), the 5 mix videos,
// the stop rules as pause actions, the dashboard block, and with the test database the manager itself against a fake
// Graph API: DRY_RUN calls nothing, a real start builds everything PAUSED then switches it on, a re-run creates nothing
// twice, the watcher pauses a losing ad itself, and the token never reaches a log, a setting or the digest.
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  AD_VIDEOS, APPROVED_TOTAL_EUR, LANDING_URL, URL_TAGS, adFields, adLandingUrl, adNamesAreSlugs, adsetFields, budgetGuard, campaignFields, capFix,
  appendChosenVideos, compareLive, creativeFields, expectedLive, isOwnLanding, parseChosenVideos, pauseActions, pickAdVideos, reviewOf, validPlan, type LiveTree,
} from "../src/lib/roamgemAdsPlan.js";
import { adsSettings, type AdLine, type AdsetLine, type Finding } from "../src/lib/roamgemAds.js";
import { scopesFor } from "../src/integrations/meta.js";
import { setupModel, verifyModel } from "../src/dashboard/js/roamgemAds.js";

const url = vi.hoisted(() => {
  const u = process.env.TEST_DATABASE_URL;
  if (u) process.env.DATABASE_URL = u;
  return u;
});

const lib = (n: number, caption = `Line one of ${n}\nmore`) => ({ title: `RoamGem ${n}: something`, business: "roadgem", videoUrl: `https://x/files/videos/a${n}.mp4`, social: { videoUrl: `https://x/files/videos/b${n}.mp4`, caption, sound: "m" } });

describe("the plan", () => {
  it("picks version B of RoamGem 39-43 with the caption's first line, and says what is missing", () => {
    const { videos, missing } = pickAdVideos([lib(39), lib(40), lib(41), lib(42), { title: "RoamGem 430: other", social: { videoUrl: "z", caption: "z" } }, { title: "RoamGem 4: old" }]);
    expect(videos.map((v) => v.name)).toEqual(["rg39-hallstatt", "rg40-garda", "rg41-croatia", "rg42-braies"]);
    expect(videos[0]).toMatchObject({ videoUrl: "https://x/files/videos/b39.mp4", primaryText: "Line one of 39" });
    expect(missing).toEqual(["RoamGem 43"]);
    expect(AD_VIDEOS.map((v) => v.name)).toEqual(["rg39-hallstatt", "rg40-garda", "rg41-croatia", "rg42-braies", "rg43-cinque"]);
    expect(adNamesAreSlugs()).toBe(true);
  });

  it("uses the videos Jarne approved when they are set (22 Dec: the story videos replace the mix videos)", () => {
    const chosen = [
      { name: "story-hallstatt", videoUrl: "https://x/files/videos/s1.mp4", primaryText: "We came for Hallstatt. We stayed for a lake 11 km away." },
      { name: "Bad Name!", videoUrl: "https://x/files/videos/s2.mp4", primaryText: "x" },
      { name: "story-split", videoUrl: "http://insecure/s3.mp4", primaryText: "y" },
      { name: "story-empty", videoUrl: "https://x/files/videos/s4.mp4", primaryText: "  " },
    ];
    const { videos, missing } = pickAdVideos([lib(39), lib(40)], chosen);
    expect(videos).toEqual([{ name: "story-hallstatt", videoUrl: "https://x/files/videos/s1.mp4", primaryText: "We came for Hallstatt. We stayed for a lake 11 km away.", title: "story-hallstatt", link: LANDING_URL }]);
    expect(missing).toEqual(["Bad Name!", "story-split", "story-empty"]);
    // Without a chosen list it keeps the mix videos.
    expect(pickAdVideos([lib(39)], []).videos.map((v) => v.name)).toEqual(["rg39-hallstatt"]);
  });

  it("spends €8 a day with a hard cap of €168 (cents), and refuses a larger total without a new value from Jarne", () => {
    expect(APPROVED_TOTAL_EUR).toBe(168);
    expect(budgetGuard(adsSettings(null))).toEqual({ ok: true, dailyCents: 800, capCents: 16800 });
    const more = budgetGuard({ ...adsSettings(null), dailyEur: 10 });
    expect(more.ok).toBe(false);
    expect(!more.ok && more.reason).toMatch(/meer dan Jarne goedkeurde \(€168\)/);
    expect(budgetGuard({ ...adsSettings(null), dailyEur: 10, approvedTotalEur: 210 })).toEqual({ ok: true, dailyCents: 1000, capCents: 21000 });
  });

  it("builds Meta's payloads: traffic campaign, landing page views, EU payer fields, Reels + Stories, the UTM and the pixel", () => {
    const c = campaignFields("roamgem-test-jan", 800, 16800);
    expect(c).toMatchObject({ objective: "OUTCOME_TRAFFIC", status: "PAUSED", daily_budget: "800", spend_cap: "16800", special_ad_categories: "[]" });
    const a = adsetFields("C1", adsSettings(null));
    expect(a).toMatchObject({ campaign_id: "C1", status: "PAUSED", optimization_goal: "LANDING_PAGE_VIEWS", billing_event: "IMPRESSIONS", destination_type: "WEBSITE", dsa_beneficiary: "RoamGem", dsa_payor: "Mignon" });
    expect(a).not.toHaveProperty("daily_budget"); // the budget sits on the campaign only
    expect(JSON.parse(a.targeting)).toMatchObject({ geo_locations: { countries: ["NL", "BE", "DE", "AT", "GB"] }, age_min: 25, age_max: 65, publisher_platforms: ["instagram", "facebook"], instagram_positions: ["reels", "story"], facebook_positions: ["facebook_reels", "story"] });
    const cr = creativeFields({ name: "rg40-garda", videoUrl: "v", primaryText: "Hi", title: "t", link: LANDING_URL }, { videoId: "V1", imageUrl: "https://i", pageId: "P1", instagramId: "IG1" });
    expect(JSON.parse(cr.object_story_spec)).toEqual({ page_id: "P1", instagram_user_id: "IG1", video_data: { video_id: "V1", image_url: "https://i", message: "Hi", title: "Plan your road trip free", call_to_action: { type: "LEARN_MORE", value: { link: "https://roamgem.com/plan" } } } });
    expect(cr.url_tags).toBe(URL_TAGS);
    expect(URL_TAGS).toBe("utm_source={{site_source_name}}&utm_medium=paid&utm_campaign=roamgem-test-jan&utm_content={{ad.name}}");
    const ad = adFields("rg40-garda", "S1", "CR1", "919801391193736");
    expect(ad).toMatchObject({ name: "rg40-garda", adset_id: "S1", status: "PAUSED", creative: JSON.stringify({ creative_id: "CR1" }) });
    expect(JSON.parse(ad.tracking_specs)).toEqual([{ "action.type": ["offsite_conversion"], fb_pixel: ["919801391193736"] }]);
  });

  it("only ever lowers an existing campaign's cap or budget", () => {
    expect(capFix({ spend_cap: "16800", daily_budget: "800" }, 800, 16800)).toBeNull();
    expect(capFix({ spend_cap: "10000", daily_budget: "500" }, 800, 16800)).toBeNull();
    expect(capFix({ spend_cap: null, daily_budget: "2000" }, 800, 16800)).toEqual({ spend_cap: "16800", daily_budget: "800" });
    expect(capFix({ spend_cap: "50000" }, 800, 16800)).toEqual({ spend_cap: "16800" });
  });

  it("turns the stop rules into pause actions; a day overspend stays an alert", () => {
    const f = (rule: Finding["rule"], key: string): Finding => ({ rule, key, action: rule, urgent: true });
    const ads = [{ id: "A1" }] as AdLine[];
    const sets = [{ id: "S1" }] as AdsetLine[];
    expect(pauseActions([f("ad_ctr", "ad_ctr:A1"), f("adset_no_trips", "adset_no_trips:S1"), f("test_cost_per_trip", "test_cost_per_trip"), f("day_overspend", "day_overspend:2027-01-02")], ads, sets, "C1"))
      .toEqual([
        { level: "ad", id: "A1", key: "ad_ctr:A1", reason: "ad_ctr" },
        { level: "adset", id: "S1", key: "adset_no_trips:S1", reason: "adset_no_trips" },
        { level: "campaign", id: "C1", key: "test_cost_per_trip", reason: "test_cost_per_trip" },
      ]);
  });

  it("asks ads_management only for RoamGem's Meta link", () => {
    expect(scopesFor("routify")).toContain("ads_management");
    expect(scopesFor("roadgem")).toContain("ads_management");
    expect(scopesFor("etsy-pod")).not.toContain("ads_management");
    expect(scopesFor("clipping")).not.toContain("ads_management");
  });

  it("the dashboard offers Start when idle, blocked or paused, and Pauzeer while it runs", () => {
    expect(setupModel(null)).toMatchObject({ status: "idle", canStart: true, canPause: false });
    expect(setupModel({ status: "active", ads: { a: "1", b: "2" } })).toMatchObject({ canStart: false, canPause: true, text: expect.stringContaining("2 advertenties") });
    expect(setupModel({ status: "blocked", note: "geen token" }).text).toBe("Niet gestart: geen token");
  });
});

/** A live campaign exactly as Jarne approved it (Graph returns nested fields as objects). */
function goodLive(over: { ads?: LiveTree["ads"] } = {}): LiveTree {
  const ad = (id: string, name: string, message: string) => ({
    id, name, status: "ACTIVE", effective_status: "PENDING_REVIEW",
    creative: { url_tags: URL_TAGS, object_story_spec: { page_id: "P1", video_data: { video_id: "V", message, title: "Plan your road trip free", call_to_action: { type: "LEARN_MORE", value: { link: "https://roamgem.com/plan" } } } } },
    tracking_specs: [{ "action.type": ["offsite_conversion"], fb_pixel: ["919801391193736"] }],
  });
  return {
    campaign: { id: "C1", status: "ACTIVE", effective_status: "ACTIVE", objective: "OUTCOME_TRAFFIC", daily_budget: "800", spend_cap: "16800" },
    adset: {
      id: "S1", status: "ACTIVE", effective_status: "ACTIVE", optimization_goal: "LANDING_PAGE_VIEWS", dsa_beneficiary: "RoamGem", dsa_payor: "Mignon",
      targeting: { geo_locations: { countries: ["GB", "NL", "BE", "DE", "AT"], location_types: ["home", "recent"] }, age_min: 25, age_max: 65, publisher_platforms: ["facebook", "instagram"], instagram_positions: ["story", "reels"], facebook_positions: ["facebook_reels", "story"] },
    },
    ads: over.ads ?? [ad("A1", "story-hallstatt", "We came for Hallstatt."), ad("A2", "story-split", "Split at dawn.")],
  };
}
const approved = (over: Partial<Parameters<typeof expectedLive>[0]> = {}) => expectedLive({
  settings: adsSettings(null), setup: { status: "active", paused: [] },
  videos: [{ name: "story-hallstatt", primaryText: "We came for Hallstatt." }, { name: "story-split", primaryText: "Split at dawn." }], ...over,
});

describe("reading the live campaign back (Ad videos first, 22 Dec: \"dan moet jij voor zorgen\")", () => {
  it("finds nothing wrong in a campaign exactly as approved (order of countries/placements does not matter)", () => {
    expect(compareLive(approved(), goodLive())).toEqual([]);
  });

  it("accepts a cap or daily budget Jarne lowered, never a higher one", () => {
    const live = goodLive();
    live.campaign!.spend_cap = "10000";
    live.campaign!.daily_budget = "500";
    expect(compareLive(approved(), live)).toEqual([]);
    live.campaign!.spend_cap = "20000";
    live.campaign!.daily_budget = "1200";
    expect(compareLive(approved(), live).map((m) => [m.level, m.field, m.pause])).toEqual([["campaign", "daily_budget", true], ["campaign", "spend_cap", true]]);
    live.campaign!.spend_cap = "0";
    expect(compareLive(approved(), live).some((m) => m.field === "spend_cap")).toBe(true);
  });

  it("flags every wrong campaign and ad set field", () => {
    const live = goodLive();
    live.campaign!.objective = "OUTCOME_SALES";
    live.adset!.optimization_goal = "LINK_CLICKS";
    live.adset!.dsa_payor = "Someone";
    live.adset!.targeting = { geo_locations: { countries: ["NL", "BE", "DE", "AT", "GB", "US"] }, age_min: 18, age_max: 65, publisher_platforms: ["instagram", "facebook", "audience_network"], instagram_positions: ["reels", "story", "stream"], facebook_positions: ["feed"] };
    const fields = compareLive(approved(), live).map((m) => `${m.level}:${m.field}`);
    expect(fields).toEqual(["campaign:objective", "adset:optimization_goal", "adset:countries", "adset:age_min", "adset:publisher_platforms", "adset:instagram_positions", "adset:facebook_positions", "adset:dsa_payor"]);
    // An ad set mismatch pauses the campaign (it carries the ad set).
    expect(compareLive(approved(), live).every((m) => m.pause)).toBe(true);
  });

  it("checks each ad: text, headline, button, link, UTM and pixel; an unknown active ad is paused; a missing ad is reported", () => {
    const [a1, a2] = goodLive().ads;
    const wrong = JSON.parse(JSON.stringify(a1));
    wrong.creative.object_story_spec.video_data.message = "Old mix text";
    wrong.creative.object_story_spec.video_data.title = "Other";
    wrong.creative.object_story_spec.video_data.call_to_action = { type: "SHOP_NOW", value: { link: "https://roamgem.com/" } };
    wrong.creative.url_tags = "utm_source=x";
    wrong.tracking_specs = [];
    const stray = { ...JSON.parse(JSON.stringify(a2)), id: "A9", name: "rg39-hallstatt" };
    const ms = compareLive(approved(), goodLive({ ads: [wrong, stray] }));
    expect(ms.map((m) => `${m.name}:${m.field}:${m.pause}`)).toEqual([
      "story-hallstatt:message:true", "story-hallstatt:title:true", "story-hallstatt:call_to_action:true", "story-hallstatt:link:true", "story-hallstatt:url_tags:true", "story-hallstatt:pixel:true",
      "story-split:ontbreekt:false",
      "rg39-hallstatt:niet goedgekeurd:true",
    ]);
    expect(ms[0]).toMatchObject({ level: "ad", id: "A1", expected: "We came for Hallstatt.", actual: "Old mix text" });
  });

  it("a string-encoded object_story_spec (as stored) reads the same", () => {
    const live = goodLive();
    live.ads = live.ads.map((a) => ({ ...a, creative: { ...a.creative, object_story_spec: JSON.stringify(a.creative!.object_story_spec) } }));
    expect(compareLive(approved(), live)).toEqual([]);
  });

  it("status: what a stop rule paused must stay paused; Jarne's pause expects the campaign off and ignores ad statuses", () => {
    const live = goodLive();
    expect(compareLive(approved({ setup: { status: "active", paused: [{ level: "ad", id: "A2" }] } }), live).map((m) => `${m.id}:${m.field}:${m.pause}`)).toEqual(["A2:status:true"]);
    const pausedLive = goodLive();
    pausedLive.campaign!.status = "PAUSED";
    expect(compareLive(approved({ setup: { status: "paused", paused: [] } }), pausedLive)).toEqual([]);
    // The campaign should run but is off in Meta: reported, nothing to pause.
    expect(compareLive(approved(), pausedLive).map((m) => `${m.field}:${m.pause}`)).toEqual(["status:false"]);
    // While the campaign is off nothing spends: mismatches are reported but nothing needs pausing.
    pausedLive.campaign!.objective = "OUTCOME_SALES";
    expect(compareLive(approved({ setup: { status: "paused", paused: [] } }), pausedLive).map((m) => `${m.field}:${m.pause}`)).toEqual(["objective:false"]);
  });

  it("Meta's review: PENDING_REVIEW is no mismatch; a rejection is reported (nothing to pause), with the feedback", () => {
    const live = goodLive();
    expect(compareLive(approved(), live)).toEqual([]);
    live.ads[1] = { ...live.ads[1], effective_status: "DISAPPROVED", ad_review_feedback: { global: { "Unacceptable business practices": "Text not allowed" } }, issues_info: [{ error_summary: "Ad rejected", error_message: "Policy" }] };
    const ms = compareLive(approved(), live);
    expect(ms.map((m) => `${m.name}:${m.field}:${m.pause}`)).toEqual(["story-split:review:false"]);
    expect(reviewOf(live)).toEqual([
      { id: "A1", name: "story-hallstatt", effectiveStatus: "PENDING_REVIEW", notes: [] },
      { id: "A2", name: "story-split", effectiveStatus: "DISAPPROVED", notes: ["Unacceptable business practices: Text not allowed", "Ad rejected: Policy"] },
    ]);
  });

  it("no campaign or ad set in Meta is a mismatch, never a pause", () => {
    expect(compareLive(approved(), { campaign: null, adset: null, ads: [] }).map((m) => `${m.level}:${m.field}:${m.pause}`))
      .toEqual(["campaign:ontbreekt:false", "adset:ontbreekt:false", "ad:ontbreekt:false", "ad:ontbreekt:false"]);
  });

  it("the dashboard says when it was checked and what is wrong, and the review per ad", () => {
    const now = new Date("2026-12-23T09:30:00Z");
    expect(verifyModel(null, now)).toBeNull();
    expect(verifyModel({ at: "2026-12-23T09:12:00Z", ok: true, mismatches: [], review: [{ name: "story-split", effectiveStatus: "PENDING_REVIEW", notes: [] }] }, now))
      .toEqual({ ok: true, text: "Nagekeken in Meta om 10:12: alles klopt", mismatches: [], review: ["story-split: in controle bij Meta"] });
    const bad = verifyModel({ at: "2026-12-23T09:12:00Z", ok: false, mismatches: [{ level: "ad", name: "story-split", field: "message", expected: "A", actual: "B", pause: true }], review: [{ name: "story-split", effectiveStatus: "DISAPPROVED", notes: ["X: y"] }], paused: ["ad story-split"] }, now)!;
    expect(bad.ok).toBe(false);
    expect(bad.text).toBe("Nagekeken in Meta om 10:12: 1 afwijking, zelf gepauzeerd: ad story-split");
    expect(bad.mismatches).toEqual(["story-split · message: verwacht «A», in Meta «B»"]);
    expect(bad.review).toEqual(["story-split: afgekeurd door Meta (X: y)"]);
    expect(verifyModel({ at: "2026-12-23T09:12:00Z", ok: false, mismatches: [], review: [], note: "geen Meta-token" }, now)!.text).toBe("Nagekeken in Meta om 10:12: niet gelukt (geen Meta-token)");
  });
});

// 23 Dec (Jarne: "puntje 1 moet je aanpassen"): 56 clicks / ~80 real visits gave 2 trips on the empty planner, so every ad
// lands on the planner with the route of ITS video filled in (RoamGem reads /plan?from=&to=&days=&vehicle=).
describe("landing on the planner with the video's route (23 Dec)", () => {
  it("adLandingUrl: no plan = the plain planner; a plan = from, to, days, vehicle (car by default), encoded", () => {
    expect(adLandingUrl()).toBe("https://roamgem.com/plan");
    expect(adLandingUrl(undefined)).toBe(LANDING_URL);
    expect(adLandingUrl({ from: "Munich", to: "Hallstatt", days: 3 })).toBe("https://roamgem.com/plan?from=Munich&to=Hallstatt&days=3&vehicle=car");
    const u = adLandingUrl({ from: "Innsbruck", to: "Cortina d'Ampezzo", days: 2, vehicle: "campervan" });
    expect(u).toBe("https://roamgem.com/plan?from=Innsbruck&to=Cortina+d%27Ampezzo&days=2&vehicle=campervan");
    // RoamGem's planFromQuery reads it back exactly.
    const q = new URL(u).searchParams;
    expect([q.get("from"), q.get("to"), q.get("days"), q.get("vehicle")]).toEqual(["Innsbruck", "Cortina d'Ampezzo", "2", "campervan"]);
    expect(u).not.toMatch(/utm_/); // the UTM stays in url_tags
  });

  it("an invalid plan falls back to the plain planner (empty to, days not 1-30, unknown vehicle)", () => {
    for (const bad of [
      { from: "Munich", to: "  ", days: 3 },
      { from: "Munich", to: "Hallstatt", days: 0 },
      { from: "Munich", to: "Hallstatt", days: 31 },
      { from: "Munich", to: "Hallstatt", days: 2.5 },
      { from: "Munich", to: "Hallstatt", days: 3, vehicle: "bike" },
      null, "Hallstatt", { to: 5, days: 3 },
    ]) {
      expect(validPlan(bad)).toBeNull();
      expect(adLandingUrl(bad as never)).toBe(LANDING_URL);
    }
    expect(validPlan({ from: " Munich ", to: " Hallstatt ", days: 3 })).toEqual({ from: "Munich", to: "Hallstatt", days: 3, vehicle: "car" });
  });

  it("pickAdVideos gives each chosen video its link; the mix videos keep the plain planner; the creative uses it", () => {
    const chosen = [
      { name: "story-hallstatt", videoUrl: "https://x/s1.mp4", primaryText: "Hallstatt", plan: { from: "Munich", to: "Hallstatt", days: 3 } },
      { name: "story-split", videoUrl: "https://x/s2.mp4", primaryText: "Split", plan: { from: "Zagreb", to: "Split", days: 99 } },
      { name: "story-lagos", videoUrl: "https://x/s3.mp4", primaryText: "Lagos" },
    ];
    const { videos } = pickAdVideos([], chosen);
    expect(videos.map((v) => v.link)).toEqual(["https://roamgem.com/plan?from=Munich&to=Hallstatt&days=3&vehicle=car", LANDING_URL, LANDING_URL]);
    expect(pickAdVideos([lib(39)]).videos[0].link).toBe(LANDING_URL);
    const cr = creativeFields(videos[0], { videoId: "V1", imageUrl: "https://i", pageId: "P1", instagramId: null });
    expect(JSON.parse(cr.object_story_spec).video_data.call_to_action).toEqual({ type: "LEARN_MORE", value: { link: videos[0].link } });
    expect(cr.url_tags).toBe(URL_TAGS);
  });

  it("the read-back checks each ad against its own link; an old plain-planner link is reported but not paused (it still lands on our planner)", () => {
    const link = "https://roamgem.com/plan?from=Munich&to=Hallstatt&days=3&vehicle=car";
    const exp = approved({ videos: [{ name: "story-hallstatt", primaryText: "We came for Hallstatt.", link }, { name: "story-split", primaryText: "Split at dawn." }] });
    expect(exp.ads.map((a) => a.link)).toEqual([link, LANDING_URL]);
    // Live still has the old plain link on story-hallstatt: a mismatch, no pause.
    expect(compareLive(exp, goodLive()).map((m) => `${m.name}:${m.field}:${m.pause}:${m.expected}`)).toEqual([`story-hallstatt:link:false:${link}`]);
    // Live has the new link: all good.
    const live = goodLive();
    (live.ads[0].creative!.object_story_spec as { video_data: { call_to_action: { value: { link: string } } } }).video_data.call_to_action.value.link = link;
    expect(compareLive(exp, live)).toEqual([]);
    // A link off our planner pauses the ad.
    (live.ads[0].creative!.object_story_spec as { video_data: { call_to_action: { value: { link: string } } } }).video_data.call_to_action.value.link = "https://elsewhere.com/";
    expect(compareLive(exp, live).map((m) => `${m.field}:${m.pause}`)).toEqual(["link:true"]);
  });

  it("the videos route keeps a valid plan and refuses an invalid one", () => {
    const ok = parseChosenVideos([{ name: "story-split", videoUrl: "https://x/s.mp4", primaryText: "Split", plan: { from: "Zagreb", to: "Split", days: 3 } }, { name: "story-lagos", videoUrl: "https://x/l.mp4", primaryText: "Lagos" }]);
    expect(ok).toEqual({ ok: true, videos: [
      { name: "story-split", videoUrl: "https://x/s.mp4", primaryText: "Split", plan: { from: "Zagreb", to: "Split", days: 3, vehicle: "car" } },
      { name: "story-lagos", videoUrl: "https://x/l.mp4", primaryText: "Lagos" },
    ] });
    const bad = parseChosenVideos([{ name: "story-split", videoUrl: "https://x/s.mp4", primaryText: "Split", plan: { from: "Zagreb", to: "Split", days: 40 } }]);
    expect(bad.ok).toBe(false);
    expect(!bad.ok && bad.error).toMatch(/story-split.*plan/);
    const badVideo = parseChosenVideos([{ name: "Bad Name", videoUrl: "https://x/s.mp4", primaryText: "x" }]);
    expect(!badVideo.ok && badVideo.error).toMatch(/Bad Name/);
  });

  it("24 Dec: a plan with the video's trip lands on that ready trip, with from_ad = the ad name (no planner wait)", () => {
    const plan = { from: "Munich", to: "Ortisei", days: 3, tripId: "cmxz1n6hf00wyb39s6rgpbxe9" };
    expect(validPlan(plan)).toEqual({ from: "Munich", to: "Ortisei", days: 3, vehicle: "car", tripId: "cmxz1n6hf00wyb39s6rgpbxe9" });
    expect(adLandingUrl(plan, "story-dolomites")).toBe("https://roamgem.com/trips/cmxz1n6hf00wyb39s6rgpbxe9?from_ad=story-dolomites");
    expect(adLandingUrl(plan)).toBe("https://roamgem.com/trips/cmxz1n6hf00wyb39s6rgpbxe9");
    // A bad trip id refuses the plan (never a link to a page that does not exist).
    for (const tripId of ["../x", "", "CMX", 5]) expect(validPlan({ ...plan, tripId })).toBeNull();
    const { videos } = pickAdVideos([], [{ name: "story-dolomites", videoUrl: "https://x/s4.mp4", primaryText: "Dolomites", plan }]);
    expect(videos[0].link).toBe("https://roamgem.com/trips/cmxz1n6hf00wyb39s6rgpbxe9?from_ad=story-dolomites");
    const ok = parseChosenVideos([{ name: "story-dolomites", videoUrl: "https://x/s4.mp4", primaryText: "Dolomites", plan }]);
    expect(ok.ok && ok.videos[0].plan?.tripId).toBe("cmxz1n6hf00wyb39s6rgpbxe9");
  });

  it("24 Dec: the planner and our trip pages are our own landing; a mismatch there is fixed by ads_links, never paused", () => {
    for (const l of ["https://roamgem.com/plan", "https://roamgem.com/plan?to=Lagos", "https://roamgem.com/trips/cmxz19fiz0072b39sa82qn7yb?from_ad=story-lagos"]) expect(isOwnLanding(l)).toBe(true);
    for (const l of ["https://elsewhere.com/", "https://roamgem.com/trips/../admin", "https://roamgem.com.evil.io/plan", 5]) expect(isOwnLanding(l)).toBe(false);
    const trip = "https://roamgem.com/trips/cmxig7imo002sa4agvsmeqnlz?from_ad=story-hallstatt";
    const exp = approved({ videos: [{ name: "story-hallstatt", primaryText: "We came for Hallstatt.", link: trip }, { name: "story-split", primaryText: "Split at dawn." }] });
    // Live still has the old planner link: reported, not paused.
    expect(compareLive(exp, goodLive()).map((m) => `${m.name}:${m.field}:${m.pause}`)).toEqual(["story-hallstatt:link:false"]);
  });

  it("the 23 Dec plans file covers the 5 live story ads and the 3 added 24 Dec, with valid plans, each with its video's trip", async () => {
    const { readFile } = await import("node:fs/promises");
    const data = JSON.parse(await readFile(new URL("../docs/roamgem-ads-plans-23dec.json", import.meta.url), "utf8")) as { plans: Record<string, unknown> };
    expect(Object.keys(data.plans).sort()).toEqual(["story-bohinj", "story-braies", "story-dolomites", "story-gordes", "story-grindelwald", "story-hallstatt", "story-lagos", "story-split"]);
    for (const p of Object.values(data.plans)) expect(validPlan(p)).not.toBeNull();
    expect(adLandingUrl(data.plans["story-braies"] as never, "story-braies")).toBe("https://roamgem.com/trips/cmxz19dw0003xb39s6h7btl0g?from_ad=story-braies");
    // The same trips as RoamGem's /go/<slug> (roadgem frontend/src/lib/adTrip.ts AD_TRIPS).
    expect(Object.fromEntries(Object.entries(data.plans).map(([k, p]) => [k, (p as { tripId: string }).tripId]))).toEqual({
      "story-hallstatt": "cmxig7imo002sa4agvsmeqnlz",
      "story-split": "cmxxgbyzl0004jjh8e0vmgscx",
      "story-braies": "cmxz19dw0003xb39s6h7btl0g",
      "story-dolomites": "cmxz1n6hf00wyb39s6rgpbxe9",
      "story-lagos": "cmxz19fiz0072b39sa82qn7yb",
      // 24 Dec (Jarne: "Ja, dat is goed. Doe maar."): RoamGem 48-50, the trips in productions/roamgem_reels/kits/roamgem48-50.json.
      "story-bohinj": "cmy1gg794004b13pxick6drsm",
      "story-grindelwald": "cmy1kahzb007ihjnd6259k4ei",
      "story-gordes": "cmy1kdhe10092hjndghlzryqx",
    });
  });
});

describe("adding approved videos to the running campaign (24 Dec: RoamGem 48-50, same €8/day and €168)", () => {
  const live = [
    { name: "story-hallstatt", videoUrl: "https://x/s1.mp4", primaryText: "Hallstatt", plan: { from: "Munich", to: "Hallstatt", days: 3, vehicle: "car", tripId: "cmxig7imo002sa4agvsmeqnlz" } },
    { name: "story-split", videoUrl: "https://x/s2.mp4", primaryText: "Split" },
  ];
  const bohinj = { name: "story-bohinj", videoUrl: "https://x/files/videos/d306852382746bc0.mp4", primaryText: "Petrol €8, the vignette €16.", plan: { from: "Ljubljana", to: "Bohinj", days: 2, vehicle: "car", tripId: "cmy1gg794004b13pxick6drsm" } };

  it("appends after the existing entries, which stay exactly as stored (their text is not needed)", () => {
    const r = appendChosenVideos(live, [bohinj]);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.videos.slice(0, 2)).toEqual(live);
    expect(r.added).toEqual([bohinj]);
    expect(r.videos.map((v) => v.name)).toEqual(["story-hallstatt", "story-split", "story-bohinj"]);
    expect(pickAdVideos([], r.videos).videos[2].link).toBe("https://roamgem.com/trips/cmy1gg794004b13pxick6drsm?from_ad=story-bohinj");
  });

  it("refuses a name already there or twice in the request, an empty list, and an invalid video or plan", () => {
    const dup = appendChosenVideos(live, [{ ...bohinj, name: "story-split" }]);
    expect(dup.ok).toBe(false);
    expect(!dup.ok && dup.error).toMatch(/story-split/);
    expect(appendChosenVideos(live, [bohinj, bohinj]).ok).toBe(false);
    expect(appendChosenVideos(live, []).ok).toBe(false);
    expect(appendChosenVideos(live, [{ ...bohinj, videoUrl: "http://insecure" }]).ok).toBe(false);
    expect(appendChosenVideos(live, [{ ...bohinj, plan: { to: "Bohinj", days: 99 } }]).ok).toBe(false);
    // Nothing stored yet is fine too.
    expect(appendChosenVideos([], [bohinj])).toMatchObject({ ok: true, added: [bohinj] });
  });
});

/** A small fake of the Marketing API: objects by id, names, and every call recorded (with its body). */
function fakeGraph(opts: { permissions?: string[]; currency?: string } = {}) {
  const calls: { method: string; path: string; body: Record<string, string>; raw: string }[] = [];
  const objects = new Map<string, Record<string, string>>();
  let n = 0;
  const make = (kind: string, fields: Record<string, string>) => {
    const id = `${kind}${++n}`;
    objects.set(id, { kind, id, ...fields });
    return id;
  };
  const list = (kind: string, parentKey?: string, parentId?: string) => [...objects.values()].filter((o) => o.kind === kind && (!parentKey || o[parentKey] === parentId));
  const fetchFn = (async (u: string | URL, init?: RequestInit) => {
    const full = new URL(String(u));
    const path = full.pathname.replace(/^\/v\d+\.\d+\//, "");
    const method = init?.method ?? "GET";
    const body = method === "POST" ? Object.fromEntries(new URLSearchParams(String(init?.body))) : Object.fromEntries(full.searchParams);
    calls.push({ method, path, body, raw: `${String(u)} ${String(init?.body ?? "")}` });
    const ok = (b: unknown) => new Response(JSON.stringify(b), { status: 200 });
    if (path === "me/permissions") return ok({ data: (opts.permissions ?? ["ads_management", "ads_read"]).map((p) => ({ permission: p, status: "granted" })) });
    if (path === "me/adaccounts") return ok({ data: [{ id: "act_5550001112", name: "RoamGem ads" }] });
    if (path === "act_5550001112" && method === "GET") return ok({ currency: opts.currency ?? "EUR", account_status: 1 });
    const m = path.match(/^act_5550001112\/(campaigns|adsets|advideos|adcreatives|ads)$/);
    if (m && method === "POST") return ok({ id: make(m[1], body) });
    if (m && m[1] === "campaigns") return ok({ data: list("campaigns").filter((c) => c.name === JSON.parse(body.filtering)[0].value) });
    if (m && m[1] === "advideos") return ok({ data: list("advideos").map((v) => ({ id: v.id, title: v.title })) });
    const child = path.match(/^(\w+)\/(adsets|ads|thumbnails)$/);
    if (child?.[2] === "adsets") return ok({ data: list("adsets", "campaign_id", child[1]) });
    if (child?.[2] === "ads" && !/creative\{/.test(body.fields ?? "")) return ok({ data: list("ads", "adset_id", child[1]) });
    if (child?.[2] === "thumbnails") return ok({ data: [{ uri: `https://thumb/${child[1]}.jpg`, is_preferred: true }] });
    // Verify (read-back): an object or an ad list with its fields as Graph returns them (nested values as objects).
    const parse = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== "access_token").map(([k, v]) => [k, /^[[{]/.test(v) ? JSON.parse(v) : v]));
    if (child?.[2] === "ads" && /creative\{/.test(body.fields ?? "")) {
      return ok({ data: list("ads", "adset_id", child[1]).map((a) => ({ ...parse(a), effective_status: a.status === "ACTIVE" ? "PENDING_REVIEW" : a.status, creative: parse(objects.get(JSON.parse(a.creative).creative_id)!) })) });
    }
    if (objects.has(path) && method === "GET" && body.fields !== "status") return ok({ ...parse(objects.get(path)!), effective_status: objects.get(path)!.status });
    if (objects.has(path) && method === "GET") return ok({ status: { video_status: "ready" } });
    if (objects.has(path) && method === "POST") {
      Object.assign(objects.get(path)!, body);
      return ok({ success: true });
    }
    return new Response(JSON.stringify({ error: { message: `unknown ${method} ${path}`, code: 100 } }), { status: 400 });
  }) as typeof fetch;
  return { fetchFn, calls, objects };
}

describe.skipIf(!url)("the ads manager", async () => {
  const { setSetting, getSetting } = await import("../src/db.js");
  const { startAdsTest, pauseAdsTest, verifyAdsLive, verifyDueToday, updateAdLinks, addMissingAds, retryPendingPause, onlyTheseAds } = await import("../src/agents/roamgemAdsManager.js");
  const { runAdsWatch } = await import("../src/agents/roamgemAds.js");
  const { ADS_SETTINGS_KEY, ADS_STATE_KEY } = await import("../src/lib/roamgemAds.js");
  const { ADS_SETUP_KEY } = await import("../src/lib/roamgemAdsPlan.js");
  const TOKEN = "EAAG-secret-ads-token";
  const logs: string[] = [];
  const log = { info: vi.fn(async (m: string) => void logs.push(m)), warn: vi.fn(async (m: string) => void logs.push(m)) } as never;
  const library = async () => [39, 40, 41, 42, 43].map((n) => lib(n));
  const deps = (fetchFn: typeof fetch, over: Record<string, unknown> = {}) => ({
    fetchFn, now: new Date("2026-12-23T09:00:00Z"), dryRun: false, token: async () => TOKEN,
    connection: async () => ({ pageId: "PAGE1", instagramId: "IG1" }), library, digest: vi.fn(async () => undefined), sleep: async () => undefined, ...over,
  });

  beforeEach(async () => {
    logs.length = 0;
    await setSetting(ADS_SETTINGS_KEY, null);
    await setSetting(ADS_STATE_KEY, null);
    await setSetting(ADS_SETUP_KEY, null);
  });

  it("a pause Meta refuses (account locked by a failed payment) is retried until it holds; a start clears it (28 Dec)", async () => {
    const g = fakeGraph();
    const s = await startAdsTest({ log }, deps(g.fetchFn));
    let locked = true;
    const f = (async (u: string | URL, i?: RequestInit) => locked && i?.method === "POST"
      ? new Response(JSON.stringify({ error: { message: "account status", code: 100 } }), { status: 400 }) : g.fetchFn(u, i)) as typeof fetch;
    const p = await pauseAdsTest({ log }, deps(f));
    expect(p).toMatchObject({ status: "active", pausePending: { reason: "gepauzeerd met de knop op het dashboard" } });
    expect(setupModel({ ...p }).text).toMatch(/elke 5 minuten opnieuw/);
    await retryPendingPause({ log }, deps(f));
    expect(logs.filter((l) => /weigert de pauze/.test(l))).toHaveLength(1);
    locked = false;
    await retryPendingPause({ log }, deps(f));
    const done = (await getSetting<{ status: string; pausePending?: unknown }>(ADS_SETUP_KEY))!;
    expect(done.status).toBe("paused");
    expect(done.pausePending).toBeUndefined();
    expect(g.objects.get(s.campaignId!)?.status).toBe("PAUSED");
    const n = g.calls.length;
    await retryPendingPause({ log }, deps(f));
    expect(g.calls.length).toBe(n);
  });

  it("DRY_RUN: calls nothing and logs the exact payloads", async () => {
    const fetchFn = vi.fn();
    const s = await startAdsTest({ log }, deps(fetchFn as never, { dryRun: true, token: async () => null }));
    expect(fetchFn).not.toHaveBeenCalled();
    expect(s.status).toBe("dry_run");
    expect(s.dryRun).toHaveLength(2 + 5 * 3);
    expect(s.dryRun![0].fields).toMatchObject({ spend_cap: "16800", daily_budget: "800", status: "PAUSED" });
    expect(logs.filter((l) => l.startsWith("DRY_RUN"))).toHaveLength(17);
  });

  it("refuses a budget above €168 before touching Meta", async () => {
    await setSetting(ADS_SETTINGS_KEY, { dailyEur: 12, days: 21 });
    const fetchFn = vi.fn();
    const s = await startAdsTest({ log }, deps(fetchFn as never));
    expect(s.status).toBe("blocked");
    expect(s.note).toMatch(/€168/);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("refuses without ads_management, and without the RoamGem Page", async () => {
    const g = fakeGraph({ permissions: ["ads_read"] });
    expect((await startAdsTest({ log }, deps(g.fetchFn))).note).toMatch(/ads_management/);
    expect(g.calls.some((c) => c.method === "POST")).toBe(false);
    const s = await startAdsTest({ log }, deps(fakeGraph().fetchFn, { connection: async () => null }));
    expect(s.note).toMatch(/koppel RoamGem opnieuw/);
  });

  it("builds everything PAUSED, then switches it on, records the start day; a re-run creates nothing twice; no token anywhere", async () => {
    const g = fakeGraph();
    const d = deps(g.fetchFn);
    const s = await startAdsTest({ log }, d);
    expect(s.status).toBe("active");
    expect(Object.keys(s.ads)).toEqual(["rg39-hallstatt", "rg40-garda", "rg41-croatia", "rg42-braies", "rg43-cinque"]);
    const posts = g.calls.filter((c) => c.method === "POST");
    const created = (k: string) => posts.filter((c) => c.path === `act_5550001112/${k}`);
    expect(created("campaigns")).toHaveLength(1);
    expect(created("campaigns")[0].body).toMatchObject({ name: "roamgem-test-jan", spend_cap: "16800", daily_budget: "800", status: "PAUSED" });
    expect(created("adsets")).toHaveLength(1);
    expect(created("advideos").map((c) => c.body.file_url)).toEqual([39, 40, 41, 42, 43].map((n) => `https://x/files/videos/b${n}.mp4`));
    expect(created("adcreatives")).toHaveLength(5);
    expect(JSON.parse(created("adcreatives")[0].body.object_story_spec).video_data).toMatchObject({ image_url: expect.stringContaining("https://thumb/"), message: "Line one of 39" });
    expect(created("ads").every((c) => c.body.status === "PAUSED")).toBe(true);
    // Switched on last: the campaign after the ads and the ad set.
    const actives = posts.filter((c) => c.body.status === "ACTIVE").map((c) => c.path);
    expect(actives).toHaveLength(7);
    expect(actives.at(-1)).toBe(s.campaignId);
    expect(await getSetting(ADS_SETTINGS_KEY)).toMatchObject({ start: "2026-12-23", adAccountId: "act_5550001112", dailyEur: 8, days: 21 });
    expect(d.digest).toHaveBeenCalledTimes(1);
    // Never raises: no POST carries a budget or cap above Jarne's.
    for (const c of posts) {
      if (c.body.spend_cap) expect(Number(c.body.spend_cap)).toBeLessThanOrEqual(16800);
      if (c.body.daily_budget) expect(Number(c.body.daily_budget)).toBeLessThanOrEqual(800);
    }

    const before = posts.length;
    await startAdsTest({ log }, deps(g.fetchFn));
    const again = g.calls.filter((c) => c.method === "POST").slice(before);
    expect(again.every((c) => c.body.status === "ACTIVE")).toBe(true); // only switching on, nothing created
    const stored = JSON.stringify([await getSetting(ADS_SETUP_KEY), await getSetting(ADS_SETTINGS_KEY), logs, (d.digest as ReturnType<typeof vi.fn>).mock.calls]);
    expect(stored).not.toContain(TOKEN);
    // The token travels in the POST body, never in a POST URL.
    expect(g.calls.filter((c) => c.method === "POST").every((c) => !c.raw.split(" ")[0].includes(TOKEN))).toBe(true);
  });

  it("23 Dec: an existing ad whose link changed gets a new creative (same video) and is updated; a re-run changes nothing; never budget, targeting or status", async () => {
    const g = fakeGraph();
    const story = (plan?: Record<string, unknown>) => [
      { name: "story-hallstatt", videoUrl: "https://x/s1.mp4", primaryText: "Hallstatt", ...(plan ? { plan } : {}) },
      { name: "story-lagos", videoUrl: "https://x/s2.mp4", primaryText: "Lagos" },
    ];
    await setSetting(ADS_SETTINGS_KEY, { videos: story() });
    await startAdsTest({ log }, deps(g.fetchFn));
    const first = (await getSetting<{ ads: Record<string, string>; creatives: Record<string, string>; videos: Record<string, string>; links?: Record<string, string> }>(ADS_SETUP_KEY))!;
    expect(first.links).toEqual({ "story-hallstatt": LANDING_URL, "story-lagos": LANDING_URL });
    // What the 5 live ads look like today: built before links were tracked.
    await setSetting(ADS_SETUP_KEY, { ...first, links: undefined });

    await setSetting(ADS_SETTINGS_KEY, { ...(await getSetting<Record<string, unknown>>(ADS_SETTINGS_KEY)), videos: story({ from: "Munich", to: "Hallstatt", days: 3 }) });
    const before = g.calls.length;
    const s = await updateAdLinks({ log }, deps(g.fetchFn));
    const posts = g.calls.slice(before).filter((c) => c.method === "POST");
    const link = "https://roamgem.com/plan?from=Munich&to=Hallstatt&days=3&vehicle=car";
    expect(posts.map((c) => c.path)).toEqual(["act_5550001112/adcreatives", first.ads["story-hallstatt"]]);
    expect(JSON.parse(posts[0].body.object_story_spec).video_data).toMatchObject({ video_id: first.videos["story-hallstatt"], call_to_action: { value: { link } } });
    expect(posts[0].body.url_tags).toBe(URL_TAGS);
    expect(g.calls.slice(before).some((c) => c.method === "POST" && c.path.endsWith("/advideos"))).toBe(false); // the uploaded video is reused
    const newCreative = JSON.parse(posts[1].body.creative).creative_id;
    expect(Object.keys(posts[1].body).sort()).toEqual(["access_token", "creative"]);
    expect(s.creatives["story-hallstatt"]).toBe(newCreative);
    expect(s.links).toEqual({ "story-hallstatt": link, "story-lagos": LANDING_URL });
    for (const c of posts) expect(c.body).not.toHaveProperty("status");

    // The read-back now agrees with Meta.
    const v = await verifyAdsLive({ log }, deps(g.fetchFn));
    expect(v.mismatches).toEqual([]);

    // Idempotent: nothing left to change, in the link update and in a Start re-run.
    const n = g.calls.length;
    await updateAdLinks({ log }, deps(g.fetchFn));
    expect(g.calls.slice(n).filter((c) => c.method === "POST")).toEqual([]);
    await startAdsTest({ log }, deps(g.fetchFn));
    expect(g.calls.slice(n).filter((c) => c.method === "POST").every((c) => c.body.status === "ACTIVE")).toBe(true);
    expect(JSON.stringify([await getSetting(ADS_SETUP_KEY), logs])).not.toContain(TOKEN);
  });

  it("23 Dec: Start re-run also relinks an existing ad; a paused campaign stays paused by the link update; DRY_RUN lists the calls", async () => {
    const g = fakeGraph();
    await setSetting(ADS_SETTINGS_KEY, { videos: [{ name: "story-split", videoUrl: "https://x/s.mp4", primaryText: "Split" }] });
    await startAdsTest({ log }, deps(g.fetchFn));
    await pauseAdsTest({ log }, deps(g.fetchFn));
    const setup = (await getSetting<{ ads: Record<string, string>; campaignId: string }>(ADS_SETUP_KEY))!;
    await setSetting(ADS_SETTINGS_KEY, { ...(await getSetting<Record<string, unknown>>(ADS_SETTINGS_KEY)), videos: [{ name: "story-split", videoUrl: "https://x/s.mp4", primaryText: "Split", plan: { from: "Zagreb", to: "Split", days: 3 } }] });

    // DRY_RUN: the creative and the ad update are listed, nothing is called.
    const fetchFn = vi.fn();
    const dry = await updateAdLinks({ log }, deps(fetchFn as never, { dryRun: true }));
    expect(fetchFn).not.toHaveBeenCalled();
    expect(dry.dryRun?.map((c) => `${c.method} ${c.path}`)).toEqual(["POST act_5550001112/adcreatives", `POST ${setup.ads["story-split"]}`]);
    const dryStart = await startAdsTest({ log }, deps(fetchFn as never, { dryRun: true }));
    expect(dryStart.dryRun?.map((c) => `${c.method} ${c.path}`).slice(2)).toEqual(["POST act_5550001112/adcreatives", `POST ${setup.ads["story-split"]}`]);
    await setSetting(ADS_SETUP_KEY, { ...(await getSetting<Record<string, unknown>>(ADS_SETUP_KEY)), status: "paused", dryRun: undefined });

    // The link update never switches anything on.
    const before = g.calls.length;
    const s = await updateAdLinks({ log }, deps(g.fetchFn));
    expect(s.status).toBe("paused");
    expect(g.calls.slice(before).some((c) => c.method === "POST" && c.body.status)).toBe(false);
    expect(g.objects.get(setup.campaignId)?.status).toBe("PAUSED");
    expect(s.links?.["story-split"]).toBe("https://roamgem.com/plan?from=Zagreb&to=Split&days=3&vehicle=car");
  });

  it("a pause pressed while it builds wins: nothing is switched on; a later Start switches it on (Jarne, 22 Dec)", async () => {
    const g = fakeGraph();
    let paused = false;
    const fetchFn = (async (input: unknown, init?: unknown) => {
      const r = await g.fetchFn(input as never, init as never);
      if (!paused && String(input).includes("/adcreatives")) {
        paused = true; // Jarne presses Pauzeer on the dashboard while the videos upload
        const cur = (await getSetting<Record<string, unknown>>(ADS_SETUP_KEY)) ?? {};
        await setSetting(ADS_SETUP_KEY, { ...cur, status: "paused", pausedAt: "2026-12-23T09:00:01Z", note: "gepauzeerd met de knop op het dashboard" });
      }
      return r;
    }) as typeof fetch;
    const s = await startAdsTest({ log }, deps(fetchFn));
    expect(s.status).toBe("paused");
    expect(g.calls.some((c) => c.method === "POST" && c.body.status === "ACTIVE")).toBe(false);
    expect(Object.keys(s.ads)).toHaveLength(5); // built, ready for his yes
    expect((await getSetting<Record<string, unknown>>(ADS_SETTINGS_KEY))?.start ?? null).toBeNull();
    // A retry of that same task (same Start press, later clock) still respects the pause.
    const retry = await startAdsTest({ log }, deps(g.fetchFn, { now: new Date("2026-12-23T09:30:00Z") }), { requestedAt: "2026-12-23T09:00:00Z" });
    expect(retry.status).toBe("paused");
    expect(g.calls.some((c) => c.method === "POST" && c.body.status === "ACTIVE")).toBe(false);
    const later = await startAdsTest({ log }, deps(g.fetchFn, { now: new Date("2026-12-23T10:00:00Z") }), { requestedAt: "2026-12-23T10:00:00Z" });
    expect(later.status).toBe("active");
  });

  it("logs why Meta refused a step, so the reason survives a later pause", async () => {
    const g = fakeGraph();
    const fetchFn = (async (input: unknown, init?: unknown) => {
      if (String(input).includes("/adcreatives")) return new Response(JSON.stringify({ error: { message: "Invalid parameter", code: 100 } }), { status: 400 });
      return g.fetchFn(input as never, init as never);
    }) as typeof fetch;
    const s = await startAdsTest({ log }, deps(fetchFn));
    expect(s.status).toBe("blocked");
    expect(logs.some((l) => /Meta weigerde/.test(l) && /Invalid parameter/.test(l))).toBe(true);
  });

  it("lowers an existing campaign's higher cap instead of creating a second one", async () => {
    const g = fakeGraph();
    await g.fetchFn("https://graph.facebook.com/v25.0/act_5550001112/campaigns", { method: "POST", body: new URLSearchParams({ name: "roamgem-test-jan", spend_cap: "50000", daily_budget: "2000" }) });
    g.calls.length = 0;
    await startAdsTest({ log }, deps(g.fetchFn));
    const posts = g.calls.filter((c) => c.method === "POST");
    expect(posts.filter((c) => c.path === "act_5550001112/campaigns")).toHaveLength(0);
    expect(posts.find((c) => c.path === "campaigns1" && c.body.spend_cap)?.body).toEqual({ spend_cap: "16800", daily_budget: "800", access_token: TOKEN });
  });

  it("the watcher pauses a losing ad itself, tells the digest and sends no urgent message; the pause button stops the campaign", async () => {
    const g = fakeGraph();
    await startAdsTest({ log }, deps(g.fetchFn));
    const setup = (await getSetting<{ ads: Record<string, string>; campaignId: string; adsetId: string }>(ADS_SETUP_KEY))!;
    const losing = setup.ads["rg40-garda"];
    const insights = (async (u: string | URL) => {
      const s = String(u);
      const body = s.includes("time_increment=1") ? { data: [{ date_start: "2026-12-26", spend: "8.00" }] }
        : s.includes("/insights") ? { data: [{ ad_id: losing, ad_name: "rg40-garda", adset_id: setup.adsetId, adset_name: "roamgem-test-jan-reels", spend: "16", impressions: "10000", inline_link_clicks: "30" }] }
        : { data: [] };
      return new Response(JSON.stringify(body), { status: 200 });
    }) as typeof fetch;
    const send = vi.fn(async () => undefined);
    const digest = vi.fn(async (_l: string) => undefined);
    const paused: string[] = [];
    const st = await runAdsWatch({ log }, {
      fetchFn: insights, now: new Date("2026-12-26T13:17:00Z"), token: async () => TOKEN, pixelLive: async () => true, campaignRows: async () => [], send, digest,
      managed: async () => setup.campaignId,
      pause: async (a) => { paused.push(`${a.level}:${a.id}`); return true; },
    });
    expect(st.status, JSON.stringify(st).slice(0, 600)).toBe("ok");
    expect(st.findings.map((f) => f.rule)).toEqual(["ad_ctr"]);
    expect(paused).toEqual([`ad:${losing}`]);
    expect(send).not.toHaveBeenCalled();
    expect(digest.mock.calls.some((c) => /zelf uitgezet/.test(String(c[0])))).toBe(true);

    const p = await pauseAdsTest({ log }, deps(g.fetchFn));
    expect(p.status).toBe("paused");
    expect(g.objects.get(setup.campaignId)?.status).toBe("PAUSED");
  });

  it("after a start it queues the read-back; a campaign exactly as approved: alles klopt, nothing paused, no digest", async () => {
    const g = fakeGraph();
    const afterStart = vi.fn(async () => undefined);
    await startAdsTest({ log }, deps(g.fetchFn, { afterStart }));
    expect(afterStart).toHaveBeenCalledTimes(1);
    const d = deps(g.fetchFn, { now: new Date("2026-12-23T09:05:00Z") });
    const before = g.calls.length;
    const v = await verifyAdsLive({ log }, d);
    expect(v).toMatchObject({ ok: true, mismatches: [], at: "2026-12-23T09:05:00.000Z" });
    expect(v.review).toHaveLength(5);
    expect(v.review.every((r) => r.effectiveStatus === "PENDING_REVIEW")).toBe(true);
    const reads = g.calls.slice(before);
    expect(reads.every((c) => c.method === "GET")).toBe(true);
    expect(reads.map((c) => c.body.fields)).toEqual(expect.arrayContaining([
      "status,effective_status,objective,daily_budget,spend_cap",
      "status,effective_status,optimization_goal,targeting,dsa_beneficiary,dsa_payor",
      "name,status,effective_status,issues_info,ad_review_feedback,creative{object_story_spec,url_tags},tracking_specs",
    ]));
    expect((await getSetting<{ verify: unknown }>(ADS_SETUP_KEY))?.verify).toMatchObject({ ok: true });
    expect(d.digest).not.toHaveBeenCalled();
    expect(logs.some((l) => /nagekeken in Meta: alles klopt/.test(l))).toBe(true);
  });

  it("a wrong ad text in Meta: that ad is paused, the digest hears it, the token is nowhere", async () => {
    const g = fakeGraph();
    await startAdsTest({ log }, deps(g.fetchFn));
    const setup = (await getSetting<{ ads: Record<string, string>; creatives: Record<string, string>; campaignId: string }>(ADS_SETUP_KEY))!;
    const cr = g.objects.get(setup.creatives["rg41-croatia"])!;
    const spec = JSON.parse(cr.object_story_spec);
    spec.video_data.message = "An old text";
    cr.object_story_spec = JSON.stringify(spec);
    const d = deps(g.fetchFn);
    const v = await verifyAdsLive({ log }, d);
    expect(v.ok).toBe(false);
    expect(v.mismatches.map((m) => `${m.name}:${m.field}`)).toEqual(["rg41-croatia:message"]);
    expect(g.objects.get(setup.ads["rg41-croatia"])?.status).toBe("PAUSED");
    expect(g.objects.get(setup.campaignId)?.status).toBe("ACTIVE");
    expect(v.paused).toEqual(["ad rg41-croatia"]);
    expect((d.digest as ReturnType<typeof vi.fn>).mock.calls.map((c) => String(c[0]))).toEqual([expect.stringMatching(/nagekeken in Meta: 1 afwijking.*rg41-croatia.*zelf gepauzeerd/)]);
    const stored = JSON.stringify([await getSetting(ADS_SETUP_KEY), logs, (d.digest as ReturnType<typeof vi.fn>).mock.calls]);
    expect(stored).not.toContain(TOKEN);
    // A second check the same day: the ad stays off (a stop-rule-style pause), no new pause, no second digest line.
    const posts = g.calls.filter((c) => c.method === "POST").length;
    const again = await verifyAdsLive({ log }, d);
    expect(again.mismatches.map((m) => `${m.field}:${m.pause}`)).toEqual(["message:false"]);
    expect(g.calls.filter((c) => c.method === "POST").length).toBe(posts);
    expect(d.digest).toHaveBeenCalledTimes(1);
  });

  it("a cap raised in Meta pauses the whole campaign; it never raises or switches on anything", async () => {
    const g = fakeGraph();
    await startAdsTest({ log }, deps(g.fetchFn));
    const setup = (await getSetting<{ campaignId: string }>(ADS_SETUP_KEY))!;
    g.objects.get(setup.campaignId)!.spend_cap = "50000";
    const before = g.calls.length;
    const v = await verifyAdsLive({ log }, deps(g.fetchFn));
    expect(v.mismatches.map((m) => `${m.level}:${m.field}`)).toEqual(["campaign:spend_cap"]);
    const posts = g.calls.slice(before).filter((c) => c.method === "POST");
    expect(posts.map((c) => [c.path, c.body.status])).toEqual([[setup.campaignId, "PAUSED"]]);
    expect((await getSetting<{ status: string }>(ADS_SETUP_KEY))?.status).toBe("paused");
  });

  it("Meta refusing the read is stored as a note, never thrown; without a campaign it does nothing", async () => {
    expect(await verifyAdsLive({ log }, deps(vi.fn() as never))).toMatchObject({ ok: false, note: expect.stringMatching(/geen campagne/) });
    const g = fakeGraph();
    await startAdsTest({ log }, deps(g.fetchFn));
    const refuse = (async () => new Response(JSON.stringify({ error: { message: `bad token ${TOKEN}`, code: 190 } }), { status: 400 })) as typeof fetch;
    const v = await verifyAdsLive({ log }, deps(refuse));
    expect(v).toMatchObject({ ok: false, mismatches: [] });
    expect(v.note).toMatch(/Meta weigerde/);
    expect(JSON.stringify([v, logs])).not.toContain(TOKEN);
  });


  it("24 Dec: adds only the missing ads to the running ad set (video, creative with the trip link and UTM, ad), switches only them on, then queues the read-back; existing ads, campaign and ad set untouched; a re-run does nothing", async () => {
    const g = fakeGraph();
    const live = [
      { name: "story-hallstatt", videoUrl: "https://x/s1.mp4", primaryText: "Hallstatt" },
      { name: "story-split", videoUrl: "https://x/s2.mp4", primaryText: "Split" },
    ];
    await setSetting(ADS_SETTINGS_KEY, { videos: live });
    const first = await startAdsTest({ log }, deps(g.fetchFn));
    expect(first.status).toBe("active");
    const oldIds = [first.campaignId!, first.adsetId!, ...Object.values(first.ads)];
    const bohinj = { name: "story-bohinj", videoUrl: "https://x/files/videos/d306852382746bc0.mp4", primaryText: "Petrol €8, the vignette €16.", plan: { from: "Ljubljana", to: "Bohinj", days: 2, vehicle: "car", tripId: "cmy1gg794004b13pxick6drsm" } };
    await setSetting(ADS_SETTINGS_KEY, { ...(await getSetting<Record<string, unknown>>(ADS_SETTINGS_KEY)), videos: [...live, bohinj] });

    const before = g.calls.length;
    const afterStart = vi.fn(async () => undefined);
    const d = deps(g.fetchFn, { afterStart });
    const s = await addMissingAds({ log }, d);
    const posts = g.calls.slice(before).filter((c) => c.method === "POST");
    const newAd = s.ads["story-bohinj"];
    expect(newAd).toBeTruthy();
    expect(posts.map((c) => c.path)).toEqual(["act_5550001112/advideos", "act_5550001112/adcreatives", "act_5550001112/ads", newAd]);
    expect(posts[0].body).toMatchObject({ file_url: bohinj.videoUrl, name: "story-bohinj" });
    const spec = JSON.parse(posts[1].body.object_story_spec);
    expect(spec).toMatchObject({ page_id: "PAGE1", instagram_user_id: "IG1" });
    expect(spec.video_data).toMatchObject({ message: bohinj.primaryText, title: "Plan your road trip free", call_to_action: { type: "LEARN_MORE", value: { link: "https://roamgem.com/trips/cmy1gg794004b13pxick6drsm?from_ad=story-bohinj" } } });
    expect(posts[1].body.url_tags).toBe(URL_TAGS);
    expect(posts[2].body).toMatchObject({ name: "story-bohinj", adset_id: first.adsetId, status: "PAUSED" });
    expect(JSON.parse(posts[2].body.tracking_specs)).toEqual([{ "action.type": ["offsite_conversion"], fb_pixel: ["919801391193736"] }]);
    expect(posts[3].body).toEqual({ status: "ACTIVE", access_token: TOKEN });
    // Nothing else is touched: no POST to the campaign, the ad set or the existing ads; no budget, cap or targeting.
    expect(g.calls.slice(before).some((c) => c.method === "POST" && oldIds.includes(c.path))).toBe(false);
    for (const c of posts) for (const k of ["daily_budget", "spend_cap", "targeting"]) expect(c.body).not.toHaveProperty(k);
    expect(s.links?.["story-bohinj"]).toBe("https://roamgem.com/trips/cmy1gg794004b13pxick6drsm?from_ad=story-bohinj");
    expect(s.status).toBe("active");
    expect(afterStart).toHaveBeenCalledTimes(1);
    expect(d.digest).toHaveBeenCalledTimes(1);

    // The read-back agrees with Meta (3 ads, all as approved).
    expect((await verifyAdsLive({ log }, deps(g.fetchFn))).mismatches).toEqual([]);

    // Idempotent: a re-run creates and switches nothing.
    const n = g.calls.length;
    await addMissingAds({ log }, deps(g.fetchFn));
    expect(g.calls.slice(n).filter((c) => c.method === "POST")).toEqual([]);
    expect(JSON.stringify([await getSetting(ADS_SETUP_KEY), logs])).not.toContain(TOKEN);
  });

  it("24 Dec: an ad that already exists in Meta by name is recorded, not created twice; a paused campaign gets its new ads paused; DRY_RUN lists the calls", async () => {
    const g = fakeGraph();
    const live = [{ name: "story-split", videoUrl: "https://x/s2.mp4", primaryText: "Split" }];
    await setSetting(ADS_SETTINGS_KEY, { videos: live });
    await startAdsTest({ log }, deps(g.fetchFn));
    await pauseAdsTest({ log }, deps(g.fetchFn));
    const setup = (await getSetting<{ adsetId: string; campaignId: string }>(ADS_SETUP_KEY))!;
    const gordes = { name: "story-gordes", videoUrl: "https://x/files/videos/025689d9e570e666.mp4", primaryText: "Pay €18 in tolls?", plan: { from: "Lyon", to: "Gordes", days: 3, vehicle: "car", tripId: "cmy1kdhe10092hjndghlzryqx" } };
    const grin = { name: "story-grindelwald", videoUrl: "https://x/files/videos/7ed35908536bec40.mp4", primaryText: "The Swiss vignette.", plan: { from: "Zurich", to: "Grindelwald", days: 3, vehicle: "car", tripId: "cmy1kahzb007ihjnd6259k4ei" } };
    await setSetting(ADS_SETTINGS_KEY, { ...(await getSetting<Record<string, unknown>>(ADS_SETTINGS_KEY)), videos: [...live, grin, gordes] });

    // DRY_RUN: 3 calls per new ad, nothing called, nothing switched on.
    const fetchFn = vi.fn();
    const dry = await addMissingAds({ log }, deps(fetchFn as never, { dryRun: true }));
    expect(fetchFn).not.toHaveBeenCalled();
    expect(dry.dryRun?.map((c) => `${c.method} ${c.path}`)).toEqual(Array(2).fill(["POST act_5550001112/advideos", "POST act_5550001112/adcreatives", "POST act_5550001112/ads"]).flat());
    expect(dry.status).toBe("paused");
    await setSetting(ADS_SETUP_KEY, { ...(await getSetting<Record<string, unknown>>(ADS_SETUP_KEY)), dryRun: undefined });

    // story-grindelwald was made by an earlier run that crashed before recording it.
    const made = await g.fetchFn("https://graph.facebook.com/v25.0/act_5550001112/ads", { method: "POST", body: new URLSearchParams({ name: "story-grindelwald", adset_id: setup.adsetId, status: "PAUSED", creative: JSON.stringify({ creative_id: "x" }) }) });
    const existingId = ((await made.json()) as { id: string }).id;
    const before = g.calls.length;
    const s = await addMissingAds({ log }, deps(g.fetchFn));
    const posts = g.calls.slice(before).filter((c) => c.method === "POST");
    expect(s.ads["story-grindelwald"]).toBe(existingId);
    expect(posts.filter((c) => c.path === "act_5550001112/ads").map((c) => c.body.name)).toEqual(["story-gordes"]);
    expect(posts.some((c) => c.body.status === "ACTIVE")).toBe(false);
    expect(g.objects.get(s.ads["story-gordes"])?.status).toBe("PAUSED");
    expect(g.objects.get(setup.campaignId)?.status).toBe("PAUSED");
    expect(s.status).toBe("paused");
  });

  it("29 Dec: only the named ad runs after the next start; the others are paused and stay off, and can come back by name", async () => {
    const g = fakeGraph();
    await startAdsTest({ log }, deps(g.fetchFn));
    await pauseAdsTest({ log }, deps(g.fetchFn));
    const { ads, campaignId } = (await getSetting<{ ads: Record<string, string>; campaignId: string }>(ADS_SETUP_KEY))!;
    await expect(onlyTheseAds(["nope"], { log }, deps(g.fetchFn))).rejects.toThrow(/nope/);
    expect(await onlyTheseAds(["rg40-garda"], { log }, deps(g.fetchFn))).toHaveLength(4);
    expect(await onlyTheseAds(["rg40-garda"], { log }, deps(g.fetchFn))).toEqual([]);
    expect(g.objects.get(campaignId)?.status).toBe("PAUSED");
    const later = { now: new Date("2026-12-23T10:00:00Z") };
    await startAdsTest({ log }, deps(g.fetchFn, later), { requestedAt: "2026-12-23T10:00:00Z" });
    const on = () => Object.keys(ads).filter((n) => g.objects.get(ads[n])?.status === "ACTIVE");
    expect(on()).toEqual(["rg40-garda"]);
    expect(g.objects.get(campaignId)?.status).toBe("ACTIVE");
    expect((await verifyAdsLive({ log }, deps(g.fetchFn, later))).ok).toBe(true);
    expect((await getSetting<{ round: unknown }>(ADS_SETTINGS_KEY))?.round).toEqual({ start: "2026-12-23", ads: ["rg40-garda"] });
    await onlyTheseAds(["rg41-croatia"], { log }, deps(g.fetchFn, later));
    await startAdsTest({ log }, deps(g.fetchFn, later), { requestedAt: "2026-12-23T10:00:00Z" });
    expect(on()).toEqual(["rg41-croatia"]);
  });
  it("24 Dec: without a running campaign it adds nothing", async () => {
    const fetchFn = vi.fn();
    const s = await addMissingAds({ log }, deps(fetchFn as never));
    expect(fetchFn).not.toHaveBeenCalled();
    expect(s.ads).toEqual({});
    expect(logs.some((l) => /geen lopende campagne/.test(l))).toBe(true);
  });

  it("the watcher queues the read-back once a day, only for a campaign the Brain runs", async () => {
    const enqueue = vi.fn(async () => undefined);
    const now = new Date("2026-12-24T07:17:00Z");
    expect(await verifyDueToday(now, enqueue)).toBe(false);
    await setSetting(ADS_SETUP_KEY, { status: "active", campaignId: "C1", videos: {}, creatives: {}, ads: {}, updatedAt: "x", verify: { at: "2026-12-23T19:00:00Z", ok: true, mismatches: [], review: [] } });
    expect(await verifyDueToday(now, enqueue)).toBe(true);
    await setSetting(ADS_SETUP_KEY, { status: "active", campaignId: "C1", videos: {}, creatives: {}, ads: {}, updatedAt: "x", verify: { at: "2026-12-24T06:00:00Z", ok: true, mismatches: [], review: [] } });
    expect(await verifyDueToday(now, enqueue)).toBe(false);
    expect(enqueue).toHaveBeenCalledTimes(1);
  });

});
