// RoamGem ads manager (Jarne, 22 Dec: "1 keer instellen, daarna doet de Brain het"; €8/day, 21 days, €168 approved):
// the exact Marketing API payloads, the budget guard (never above what Jarne approved, never raised), the 5 mix videos,
// the stop rules as pause actions, the dashboard block, and with the test database the manager itself against a fake
// Graph API: DRY_RUN calls nothing, a real start builds everything PAUSED then switches it on, a re-run creates nothing
// twice, the watcher pauses a losing ad itself, and the token never reaches a log, a setting or the digest.
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  AD_VIDEOS, APPROVED_TOTAL_EUR, URL_TAGS, adFields, adNamesAreSlugs, adsetFields, budgetGuard, campaignFields, capFix,
  creativeFields, pauseActions, pickAdVideos,
} from "../src/lib/roamgemAdsPlan.js";
import { adsSettings, type AdLine, type AdsetLine, type Finding } from "../src/lib/roamgemAds.js";
import { scopesFor } from "../src/integrations/meta.js";
import { setupModel } from "../src/dashboard/js/roamgemAds.js";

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
    expect(videos).toEqual([{ name: "story-hallstatt", videoUrl: "https://x/files/videos/s1.mp4", primaryText: "We came for Hallstatt. We stayed for a lake 11 km away.", title: "story-hallstatt" }]);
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
    const cr = creativeFields({ name: "rg40-garda", videoUrl: "v", primaryText: "Hi", title: "t" }, { videoId: "V1", imageUrl: "https://i", pageId: "P1", instagramId: "IG1" });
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
    if (child?.[2] === "ads") return ok({ data: list("ads", "adset_id", child[1]) });
    if (child?.[2] === "thumbnails") return ok({ data: [{ uri: `https://thumb/${child[1]}.jpg`, is_preferred: true }] });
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
  const { startAdsTest, pauseAdsTest } = await import("../src/agents/roamgemAdsManager.js");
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
});
