// RoamGem retargeting (Jarne, 24 Dec, "doe alles maar ja", marketing point 4): visitors of the last 14 days who did not
// plan a trip see the approved story-dolomites ad again, INSIDE campaign roamgem-test-jan (€8 a day, cap €168, never
// raised). Pure: the audience rule, the ad set's share of the budget, the size gate, the read-back. With the test
// database: the build against a fake Graph API (idempotent, paused while the audience is small, on when it passes, the
// campaign's budget and cap never touched, no new creative, DRY_RUN calls nothing, the token is nowhere) and the
// read-back pausing only the retargeting set.
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  MIN_AUDIENCE, RETARGET_AD_NAME, RETARGET_ADSET_NAME, RETARGET_AUDIENCE_NAME, audienceFields, audienceRule, audienceSize, compareRetarget,
  retargetAdsetFields, retargetDecision, retargetSplit, sizeWords, type ExpectedRetarget,
} from "../src/lib/roamgemRetarget.js";
import { URL_TAGS, adsetFields } from "../src/lib/roamgemAdsPlan.js";
import { adsSettings } from "../src/lib/roamgemAds.js";
import { retargetModel } from "../src/dashboard/js/roamgemAds.js";

const url = vi.hoisted(() => {
  const u = process.env.TEST_DATABASE_URL;
  if (u) process.env.DATABASE_URL = u;
  return u;
});

const PIXEL = "919801391193736";

describe("the retargeting plan", () => {
  it("the audience: PageView of the pixel in 14 days, minus everyone who fired Lead (trip planned) in 14 days", () => {
    const r = audienceRule(PIXEL);
    expect(r.inclusions.rules[0]).toEqual({ event_sources: [{ id: PIXEL, type: "pixel" }], retention_seconds: 1_209_600, filter: { operator: "and", filters: [{ field: "event", operator: "eq", value: "PageView" }] } });
    expect(r.exclusions.rules[0].filter.filters).toEqual([{ field: "event", operator: "eq", value: "Lead" }]);
    expect(r.exclusions.rules[0].retention_seconds).toBe(1_209_600);
    const f = audienceFields(PIXEL);
    expect(f).toMatchObject({ name: RETARGET_AUDIENCE_NAME, prefill: "true" });
    expect(JSON.parse(f.rule)).toEqual(r);
  });

  it("takes at most €2 of the €8 (a quarter, never below €1); the total stays the campaign's budget", () => {
    expect(retargetSplit(800)).toEqual({ ok: true, maxCents: 200, minCents: 100 });
    expect(retargetSplit(1200)).toEqual({ ok: true, maxCents: 200, minCents: 100 });
    expect(retargetSplit(500)).toEqual({ ok: true, maxCents: 125, minCents: 100 });
    expect(retargetSplit(300).ok).toBe(false);
  });

  it("the second ad set: same placements, countries, ages and EU fields as the first, plus the audience and spend limits, no own budget", () => {
    const s = adsSettings(null);
    const a = retargetAdsetFields("C1", "AUD1", s, { maxCents: 200, minCents: 100 });
    const base = adsetFields("C1", s);
    expect(a).toMatchObject({ name: RETARGET_ADSET_NAME, campaign_id: "C1", status: "PAUSED", optimization_goal: "LANDING_PAGE_VIEWS", dsa_beneficiary: "RoamGem", dsa_payor: "Mignon", daily_spend_cap: "200", daily_min_spend_target: "100" });
    expect(a).not.toHaveProperty("daily_budget");
    expect(a).not.toHaveProperty("lifetime_budget");
    expect(JSON.parse(a.targeting)).toEqual({ ...JSON.parse(base.targeting), custom_audiences: [{ id: "AUD1" }] });
  });

  it("reads Meta's size: ready from ~100 people; too small, still filling or unknown is not ready", () => {
    expect(audienceSize({ approximate_count_lower_bound: 1000, approximate_count_upper_bound: 1200, delivery_status: { code: 200, description: "ready" }, operation_status: { code: 200 } })).toMatchObject({ lower: 1000, upper: 1200, ready: true });
    expect(audienceSize({ approximate_count_lower_bound: MIN_AUDIENCE, delivery_status: { code: 200 } }).ready).toBe(true);
    expect(audienceSize({ approximate_count_lower_bound: 40, delivery_status: { code: 300, description: "This audience is too small" } })).toMatchObject({ lower: 40, ready: false, text: "This audience is too small" });
    expect(audienceSize({ approximate_count_lower_bound: 5000, delivery_status: { code: 300 } }).ready).toBe(false);
    expect(audienceSize({ approximate_count_lower_bound: 5000, operation_status: { code: 400, description: "populating" } }).ready).toBe(false);
    expect(audienceSize({ approximate_count_lower_bound: -1 }).ready).toBe(false);
    expect(audienceSize({ approximate_count_lower_bound: -1, delivery_status: { code: 200 } }).ready).toBe(true);
    expect(audienceSize(null)).toMatchObject({ lower: null, upper: null, ready: false });
    expect(sizeWords({ lower: 1000, upper: 1200 })).toBe("1.000-1.200 mensen");
    expect(sizeWords(null)).toBe("grootte nog onbekend");
  });

  it("switches on only when big enough, the campaign runs, and no rule paused it", () => {
    const big = audienceSize({ approximate_count_lower_bound: 500, delivery_status: { code: 200 } });
    const small = audienceSize({ approximate_count_lower_bound: 20, delivery_status: { code: 300 } });
    expect(retargetDecision({ size: big, campaignActive: true, ruledOff: false })).toMatchObject({ on: true, status: "active" });
    expect(retargetDecision({ size: small, campaignActive: true, ruledOff: false })).toMatchObject({ on: false, status: "waiting_size" });
    expect(retargetDecision({ size: big, campaignActive: false, ruledOff: false })).toMatchObject({ on: false, status: "paused" });
    expect(retargetDecision({ size: big, campaignActive: true, ruledOff: true })).toMatchObject({ on: false, status: "paused" });
  });
});

describe("reading the retargeting set back (Ad videos first)", () => {
  const exp: ExpectedRetarget = { status: "ACTIVE", audienceId: "AUD1", maxCents: 200, dsaBeneficiary: "RoamGem", dsaPayor: "Mignon", pixelId: PIXEL, primaryText: "Dolomites.", link: "https://roamgem.com/plan?from=Munich&to=Ortisei&days=3&vehicle=car", pausedIds: [] };
  const good = () => ({
    campaignOn: true,
    adset: {
      id: "RS1", status: "ACTIVE", optimization_goal: "LANDING_PAGE_VIEWS", dsa_beneficiary: "RoamGem", dsa_payor: "Mignon", daily_spend_cap: "200", daily_min_spend_target: "100",
      targeting: { geo_locations: { countries: ["GB", "NL", "BE", "DE", "AT"] }, age_min: 25, age_max: 65, publisher_platforms: ["facebook", "instagram"], instagram_positions: ["story", "reels"], facebook_positions: ["facebook_reels", "story"], custom_audiences: [{ id: "AUD1", name: RETARGET_AUDIENCE_NAME }] },
    },
    ads: [{
      id: "RA1", name: RETARGET_AD_NAME, status: "ACTIVE", effective_status: "ACTIVE",
      creative: { url_tags: URL_TAGS, object_story_spec: { video_data: { message: "Dolomites.", title: "Plan your road trip free", call_to_action: { type: "LEARN_MORE", value: { link: exp.link } } } } },
      tracking_specs: [{ "action.type": ["offsite_conversion"], fb_pixel: [PIXEL] }],
    }],
  });

  it("finds nothing wrong in the set as built", () => {
    expect(compareRetarget(exp, good())).toEqual([]);
  });

  it("a raised spend limit, an own budget, other countries, ages, placements or audience: mismatch that pauses (it is on)", () => {
    const l = good();
    Object.assign(l.adset, { daily_spend_cap: "500", daily_budget: "300" });
    Object.assign(l.adset.targeting, { age_min: 18, custom_audiences: [{ id: "OTHER" }], instagram_positions: ["reels", "story", "explore"] });
    const fields = compareRetarget(exp, l).map((m) => `${m.field}:${m.pause}`);
    expect(fields).toEqual(expect.arrayContaining(["daily_spend_cap:true", "daily_budget:true", "age_min:true", "custom_audiences:true", "instagram_positions:true"]));
    const noCap = good();
    noCap.adset.daily_spend_cap = null as never;
    expect(compareRetarget(exp, noCap).map((m) => m.field)).toEqual(["daily_spend_cap"]);
  });

  it("the ad: text, link, UTM, pixel as approved; an unknown active ad is flagged; on while the audience is small is flagged", () => {
    const l = good();
    (l.ads[0].creative.object_story_spec.video_data as Record<string, unknown>).message = "Something new";
    l.ads.push({ ...l.ads[0], id: "RA2", name: "other" });
    const f = compareRetarget(exp, l);
    expect(f.map((m) => `${m.name}:${m.field}`)).toEqual(expect.arrayContaining([`${RETARGET_AD_NAME}:message`, "other:niet goedgekeurd"]));
    expect(compareRetarget({ ...exp, status: "PAUSED" }, good()).map((m) => m.field)).toEqual(["status"]);
    expect(compareRetarget(exp, { ...good(), adset: null })).toMatchObject([{ field: "ontbreekt", pause: false }]);
  });

  it("24 Dec: story-dolomites moved to its trip page while the retargeting ad still has the planner link: reported, not paused; a foreign link pauses", () => {
    const trip = { ...exp, link: "https://roamgem.com/trips/cmxz1n6hf00wyb39s6rgpbxe9?from_ad=story-dolomites" };
    expect(compareRetarget(trip, good()).map((m) => `${m.field}:${m.pause}`)).toEqual(["link:false"]);
    const l = good();
    (l.ads[0].creative.object_story_spec.video_data.call_to_action.value as { link: string }).link = "https://elsewhere.com/";
    expect(compareRetarget(exp, l).map((m) => `${m.field}:${m.pause}`)).toEqual(["link:true"]);
  });

  it("with the campaign off nothing needs a pause; a rule-paused set must stay off", () => {
    const l = { ...good(), campaignOn: false };
    l.adset.daily_spend_cap = "900";
    expect(compareRetarget(exp, l).every((m) => !m.pause)).toBe(true);
    expect(compareRetarget({ ...exp, pausedIds: ["RS1"] }, good())).toMatchObject([{ field: "status", expected: "PAUSED", pause: true }]);
  });

  it("the dashboard shows the audience size and status, and offers the build only when there is none or it failed", () => {
    expect(retargetModel(null)).toBeNull();
    expect(retargetModel({ campaignId: "C1" })).toMatchObject({ canBuild: true, on: false, text: expect.stringContaining("Nog niet opgebouwd") });
    const w = retargetModel({ campaignId: "C1", retarget: { status: "waiting_size", maxCents: 200, size: { lower: 40, upper: 60, at: "2026-12-24T10:00:00Z" } } })!;
    expect(w.text).toContain("40-60 mensen");
    expect(w.text).toContain("te klein");
    expect(w.budget).toContain("max €2 van de €8");
    expect(w.canBuild).toBe(false);
    expect(retargetModel({ campaignId: "C1", retarget: { status: "active", size: { lower: 1200, upper: 1200 } } })).toMatchObject({ on: true, text: expect.stringMatching(/1\.200 mensen .* · aan$/) });
    expect(retargetModel({ campaignId: "C1", retarget: { status: "blocked", note: "x" } })).toMatchObject({ canBuild: true });
  });
});

/** A small fake of the Marketing API (as in roamgem-ads-manager.test.ts) plus custom audiences with a settable size. */
function fakeGraph() {
  const calls: { method: string; path: string; body: Record<string, string>; raw: string }[] = [];
  const objects = new Map<string, Record<string, string>>();
  const size = { lower: 40, code: 300 };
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
    if (path === "me/permissions") return ok({ data: [{ permission: "ads_management", status: "granted" }] });
    if (path === "me/adaccounts") return ok({ data: [{ id: "act_5550001112", name: "RoamGem ads" }] });
    if (path === "act_5550001112" && method === "GET") return ok({ currency: "EUR", account_status: 1 });
    const m = path.match(/^act_5550001112\/(campaigns|adsets|advideos|adcreatives|ads|customaudiences)$/);
    if (m && method === "POST") return ok({ id: make(m[1], body) });
    if (m && m[1] === "campaigns") return ok({ data: list("campaigns").filter((c) => c.name === JSON.parse(body.filtering)[0].value) });
    if (m && m[1] === "advideos") return ok({ data: list("advideos").map((v) => ({ id: v.id, title: v.title })) });
    if (m && m[1] === "customaudiences") return ok({ data: list("customaudiences").map((a) => ({ id: a.id, name: a.name })) });
    const child = path.match(/^(\w+)\/(adsets|ads|thumbnails)$/);
    if (child?.[2] === "adsets") return ok({ data: list("adsets", "campaign_id", child[1]).map((s) => ({ id: s.id, name: s.name, status: s.status })) });
    if (child?.[2] === "ads" && !/creative\{/.test(body.fields ?? "")) return ok({ data: list("ads", "adset_id", child[1]).map((a) => ({ id: a.id, name: a.name, status: a.status })) });
    if (child?.[2] === "thumbnails") return ok({ data: [{ uri: `https://thumb/${child[1]}.jpg`, is_preferred: true }] });
    const parse = (o: Record<string, string>) => Object.fromEntries(Object.entries(o).filter(([k]) => k !== "access_token").map(([k, v]) => [k, /^[[{]/.test(v) ? JSON.parse(v) : v]));
    if (child?.[2] === "ads") {
      return ok({ data: list("ads", "adset_id", child[1]).map((a) => ({ ...parse(a), effective_status: a.status, creative: parse(objects.get(JSON.parse(a.creative).creative_id)!) })) });
    }
    if (objects.get(path)?.kind === "customaudiences" && method === "GET") {
      return ok({ approximate_count_lower_bound: size.lower, approximate_count_upper_bound: size.lower + 100, delivery_status: { code: size.code }, operation_status: { code: 200 } });
    }
    if (objects.has(path) && method === "GET" && body.fields !== "status") return ok({ ...parse(objects.get(path)!), effective_status: objects.get(path)!.status });
    if (objects.has(path) && method === "GET") return ok({ status: { video_status: "ready" } });
    if (objects.has(path) && method === "POST") {
      Object.assign(objects.get(path)!, body);
      return ok({ success: true });
    }
    return new Response(JSON.stringify({ error: { message: `unknown ${method} ${path}`, code: 100 } }), { status: 400 });
  }) as typeof fetch;
  return { fetchFn, calls, objects, size };
}

describe.skipIf(!url)("the retargeting build", async () => {
  const { setSetting, getSetting } = await import("../src/db.js");
  const { startAdsTest, verifyAdsLive, pauseAdsTest } = await import("../src/agents/roamgemAdsManager.js");
  const { buildRetargeting, retargetDue } = await import("../src/agents/roamgemRetarget.js");
  const { ADS_SETTINGS_KEY, ADS_STATE_KEY } = await import("../src/lib/roamgemAds.js");
  const { ADS_SETUP_KEY } = await import("../src/lib/roamgemAdsPlan.js");
  type Setup = import("../src/agents/roamgemAdsManager.js").AdsSetup;
  const TOKEN = "EAAG-secret-retarget-token";
  const logs: string[] = [];
  const log = { info: vi.fn(async (m: string) => void logs.push(m)), warn: vi.fn(async (m: string) => void logs.push(m)) } as never;
  const videos = [
    { name: "story-hallstatt", videoUrl: "https://x/s1.mp4", primaryText: "Hallstatt." },
    { name: "story-dolomites", videoUrl: "https://x/s2.mp4", primaryText: "Dolomites.", plan: { from: "Munich", to: "Ortisei", days: 3, vehicle: "car" } },
  ];
  const deps = (fetchFn: typeof fetch, over: Record<string, unknown> = {}) => ({
    fetchFn, now: new Date("2026-12-24T09:00:00Z"), dryRun: false, token: async () => TOKEN,
    connection: async () => ({ pageId: "PAGE1", instagramId: "IG1" }), library: async () => [], digest: vi.fn(async () => undefined), sleep: async () => undefined,
    afterStart: vi.fn(async () => undefined), ...over,
  });
  const setup = async () => (await getSetting<Setup>(ADS_SETUP_KEY))!;

  beforeEach(async () => {
    logs.length = 0;
    await setSetting(ADS_SETTINGS_KEY, { videos });
    await setSetting(ADS_STATE_KEY, null);
    await setSetting(ADS_SETUP_KEY, null);
  });

  it("without a running test it builds nothing", async () => {
    const fetchFn = vi.fn();
    const r = await buildRetargeting({ log }, deps(fetchFn as never));
    expect(r.status).toBe("blocked");
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it("DRY_RUN: calls nothing and logs the audience, ad set and ad", async () => {
    const g = fakeGraph();
    await startAdsTest({ log }, deps(g.fetchFn));
    const fetchFn = vi.fn();
    const r = await buildRetargeting({ log }, deps(fetchFn as never, { dryRun: true }));
    expect(fetchFn).not.toHaveBeenCalled();
    expect(r.status).toBe("dry_run");
    expect(r.dryRun!.map((p) => p.path)).toEqual(["act_5550001112/customaudiences", "act_5550001112/adsets", "act_5550001112/ads"]);
    expect(r.dryRun![1].fields).toMatchObject({ daily_spend_cap: "200", daily_min_spend_target: "100", name: RETARGET_ADSET_NAME });
  });

  it("small audience: built PAUSED inside the same campaign with the reused creative; budget and cap untouched; then on when it passes ~100; a re-run changes nothing", async () => {
    const g = fakeGraph();
    const s0 = await startAdsTest({ log }, deps(g.fetchFn));
    expect(s0.status).toBe("active");
    const before = g.calls.length;
    const d = deps(g.fetchFn);
    const r = await buildRetargeting({ log }, d);
    expect(r).toMatchObject({ status: "waiting_size", waitFor: "size", maxCents: 200, minCents: 100 });
    expect(r.size).toMatchObject({ lower: 40, ready: false });
    const posts = g.calls.slice(before).filter((c) => c.method === "POST");
    expect(posts.map((c) => c.path)).toEqual(["act_5550001112/customaudiences", "act_5550001112/adsets", "act_5550001112/ads"]);
    const [aud, set, ad] = posts;
    expect(JSON.parse(aud.body.rule).exclusions.rules[0].filter.filters[0].value).toBe("Lead");
    expect(set.body).toMatchObject({ campaign_id: s0.campaignId, status: "PAUSED", daily_spend_cap: "200" });
    expect(set.body).not.toHaveProperty("daily_budget");
    expect(ad.body).toMatchObject({ name: RETARGET_AD_NAME, status: "PAUSED", creative: JSON.stringify({ creative_id: s0.creatives["story-dolomites"] }) });
    // Nothing touched the campaign (budget, cap, status) and no new creative or campaign was made.
    expect(posts.some((c) => c.path === s0.campaignId || /adcreatives|campaigns|advideos/.test(c.path))).toBe(false);
    expect(d.digest).toHaveBeenCalledTimes(1);
    expect(d.afterStart).toHaveBeenCalledTimes(1);

    // The watcher queues it again while it is too small.
    const enq = vi.fn(async () => undefined);
    expect(await retargetDue(enq)).toBe(true);
    expect(enq).toHaveBeenCalledTimes(1);

    // The audience grew: switched on (ad, then set), no new objects.
    g.size.lower = 1200;
    g.size.code = 200;
    const mid = g.calls.length;
    const on = await buildRetargeting({ log }, deps(g.fetchFn));
    expect(on).toMatchObject({ status: "active", switchedOnAt: "2026-12-24T09:00:00.000Z" });
    const posts2 = g.calls.slice(mid).filter((c) => c.method === "POST");
    expect(posts2.map((c) => `${c.path}:${c.body.status}`)).toEqual([`${on.adId}:ACTIVE`, `${on.adsetId}:ACTIVE`]);
    expect(await retargetDue(enq)).toBe(false);

    // A re-run: nothing posted at all.
    const end = g.calls.length;
    await buildRetargeting({ log }, deps(g.fetchFn));
    expect(g.calls.slice(end).filter((c) => c.method === "POST")).toEqual([]);

    // The read-back covers the set: all as built.
    const v = await verifyAdsLive({ log }, deps(g.fetchFn));
    expect(v.mismatches).toEqual([]);
    expect(v.review.map((x) => x.name)).toContain(RETARGET_AD_NAME);

    // Never above Jarne's numbers, and the token is nowhere.
    for (const c of g.calls.filter((x) => x.method === "POST")) {
      if (c.body.spend_cap) expect(Number(c.body.spend_cap)).toBeLessThanOrEqual(16800);
      if (c.body.daily_budget) expect(Number(c.body.daily_budget)).toBeLessThanOrEqual(800);
    }
    expect(JSON.stringify([await setup(), logs])).not.toContain(TOKEN);
  });

  it("a raised spend limit on the retargeting set in Meta pauses only that set, not the campaign", async () => {
    const g = fakeGraph();
    g.size.lower = 800;
    g.size.code = 200;
    const s0 = await startAdsTest({ log }, deps(g.fetchFn));
    const r = await buildRetargeting({ log }, deps(g.fetchFn));
    expect(r.status).toBe("active");
    g.objects.get(r.adsetId!)!.daily_spend_cap = "600";
    const mark = g.calls.length;
    const v = await verifyAdsLive({ log }, deps(g.fetchFn));
    expect(v.mismatches.map((m) => m.field)).toEqual(["daily_spend_cap"]);
    const paused = g.calls.slice(mark).filter((c) => c.method === "POST").map((c) => `${c.path}:${c.body.status}`);
    expect(paused).toEqual([`${r.adsetId}:PAUSED`]);
    expect(paused).not.toContain(`${s0.campaignId}:PAUSED`);
    // What the check paused stays off: a re-run of the build does not switch it back on.
    const again = await buildRetargeting({ log }, deps(g.fetchFn));
    expect(again).toMatchObject({ waitFor: "rule" });
    expect(g.objects.get(r.adsetId!)!.status).toBe("PAUSED");
  });

  it("a paused campaign: built, stays paused, goes on later with the campaign", async () => {
    const g = fakeGraph();
    g.size.lower = 800;
    g.size.code = 200;
    await startAdsTest({ log }, deps(g.fetchFn));
    await pauseAdsTest({ log }, deps(g.fetchFn));
    const r = await buildRetargeting({ log }, deps(g.fetchFn));
    expect(r).toMatchObject({ status: "paused", waitFor: "campaign" });
    expect(g.objects.get(r.adsetId!)!.status).toBe("PAUSED");
    const enq = vi.fn(async () => undefined);
    expect(await retargetDue(enq)).toBe(false); // the campaign is paused: nothing to do yet
    await startAdsTest({ log }, deps(g.fetchFn, { now: new Date("2026-12-24T10:00:00Z") }));
    expect(await retargetDue(enq)).toBe(true);
    expect((await buildRetargeting({ log }, deps(g.fetchFn))).status).toBe("active");
  });
});
