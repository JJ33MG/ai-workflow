// 31 Dec: the campaign that asks Meta for planned trips. Money first: together with the first campaign never above €168
// or €8 a day, never both at once, never on without Jarne's approval, and nothing switched on after an odd Meta answer.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { leadModel } from "../src/dashboard/js/roamgemAds.js";
import { adsSettings, digestLine, type AdsState } from "../src/lib/roamgemAds.js";
import { COUNTRIES, adsetFields, creativeFields } from "../src/lib/roamgemAdsPlan.js";
import {
  type LeadSetup, leadAdsetFields, leadCampaignFields, leadCreativeFields, leadRunning, leadStop, parsePixelStats, parseSpendCents, sumPixelPages, sharedBudget, testWindow,
} from "../src/lib/roamgemLead.js";
import { PAUSE_REASON, PLANNER_INCIDENT_KEY } from "../src/lib/plannerWatch.js";

const url = vi.hoisted(() => {
  const u = process.env.TEST_DATABASE_URL;
  if (u) process.env.DATABASE_URL = u;
  return u;
});
const S = adsSettings(null);
const now = new Date("2026-12-31T10:00:00Z");

describe("payloads", () => {
  it("asks for the pixel event Lead, and is otherwise the approved campaign", () => {
    expect(leadCampaignFields("x-lead", 800, 10748)).toMatchObject({ objective: "OUTCOME_LEADS", status: "PAUSED", daily_budget: "800", spend_cap: "10748" });
    const a = leadAdsetFields("C2", S, "919801391193736", now), first = adsetFields("C1", S);
    expect(a).toMatchObject({ name: "roamgem-test-jan-lead", status: "PAUSED", optimization_goal: "OFFSITE_CONVERSIONS", destination_type: "WEBSITE", billing_event: "IMPRESSIONS" });
    expect(JSON.parse(a.promoted_object)).toEqual({ pixel_id: "919801391193736", custom_event_type: "LEAD" });
    expect(a.targeting).toBe(first.targeting);
    expect(JSON.parse(a.targeting).geo_locations.countries).toEqual([...COUNTRIES]);
    expect(Number(a.start_time) * 1000).toBeGreaterThan(now.getTime() + 29 * 86_400_000); // a second lock
    const v = { name: "story-split-sorted", videoUrl: "https://x/v.mp4", primaryText: "T", title: "t", link: "https://roamgem.com/trips/x" };
    const ids = { videoId: "V", imageUrl: "i", pageId: "P", instagramId: "I" };
    const c = leadCreativeFields(v, ids, "roamgem-test-jan");
    expect(c.object_story_spec).toBe(creativeFields(v, ids).object_story_spec);
    expect(c.url_tags).toContain("utm_campaign=roamgem-test-jan-lead&");
  });
});

describe("the shared budget", () => {
  it("takes what the other campaign spent off the €168, with a reserve for late bookings", () => {
    expect(sharedBudget(S, 5552)).toEqual({ ok: true, dailyCents: 800, capCents: 16800 - 5552 - 500 });
    expect(sharedBudget(S, 0)).toEqual({ ok: true, dailyCents: 800, capCents: 16800 });
  });
  it("never passes €168 or €8 a day, also when the settings allow more", () => {
    const more = { ...S, dailyEur: 20, days: 20, approvedTotalEur: 400 };
    expect(sharedBudget(more, 1000)).toEqual({ ok: true, dailyCents: 800, capCents: 15300 });
    for (let old = 0; old <= 17000; old += 137) for (const own of [0, 2500, 9000]) {
      const b = sharedBudget(more, old, own);
      if (b.ok) expect(b.capCents + old).toBeLessThanOrEqual(16800);
    }
  });
  it("refuses when too little is left or an amount is not a number", () => {
    expect(sharedBudget(S, 15600).ok).toBe(false);
    expect(sharedBudget(S, 5552, 10500).ok).toBe(false);
    for (const x of [NaN, -1, Infinity]) expect(sharedBudget(S, x).ok).toBe(false);
  });
  it("reads a spend strictly", () => {
    expect(parseSpendCents({ data: [{ spend: "55.52" }] })).toBe(5552);
    expect(parseSpendCents({ data: [] })).toBe("none");
    for (const b of [null, {}, { data: null }, { data: [{}] }, { data: [{ spend: "" }] }, { data: [{ spend: "abc" }] }, { data: [{ spend: "-1" }] }, { data: [null] }]) expect(parseSpendCents(b)).toBeNull();
  });
  it("starts on the account's next midnight, so the two never share a day", () => {
    expect(testWindow(now, 1)).toEqual({ start: new Date("2026-12-31T23:00:00Z"), end: new Date("2027-01-07T23:00:00Z") });
    expect(testWindow(new Date("2026-12-31T23:30:00Z"), 1)!.start.toISOString()).toBe("2027-01-01T23:00:00.000Z");
    expect(testWindow(now, -8)!.start.toISOString()).toBe("2027-01-01T08:00:00.000Z");
    for (const o of [undefined, null, "1", NaN, 99]) expect(testWindow(now, o)).toBeNull();
  });
});

describe("the stop rules", () => {
  const s: LeadSetup = { status: "active", campaignId: "C2", endsAt: "2027-01-07T23:00:00Z" };
  const n = (spendEur: number, trips: number, ctrPct = 3) => ({ campaignId: "C2", spendEur, impressions: 1, linkClicks: 1, ctrPct, trips, costPerTripEur: trips ? spendEur / trips : null });
  it("7 days, €25 with fewer than 3 planned trips, a bad CTR, the whole budget", () => {
    expect(leadStop(s, n(24.99, 0), 80, now)).toBeNull();
    expect(leadStop(s, n(25, 2), 80, now)).toMatch(/minder dan 3 geplande reizen.*€12,50 per reis/);
    expect(leadStop(s, n(40, 3), 95, now)).toBeNull();
    expect(leadStop(s, n(15, 5, 0.4), 70, now)).toMatch(/link-CTR/);
    expect(leadStop(s, n(1, 0), 168, now)).toMatch(/budget/);
    expect(leadStop(s, null, 0, new Date("2027-01-07T23:00:00Z"))).toMatch(/klaar na 7 dagen/);
    expect(leadStop({ ...s, status: "paused" }, n(99, 0), 200, now)).toBeNull();
  });
  it("counts as running while Meta has not confirmed the pause", () => {
    expect(leadRunning({ status: "paused", pausePending: { at: "", reason: "" } })).toBe(true);
    expect(leadRunning({ status: "paused" })).toBe(false);
    expect(leadRunning(null)).toBe(false);
  });
});

describe("pixel events", () => {
  it("adds up every page of Meta's answer, and never shows half of it (31 Dec: it stayed empty)", async () => {
    const page = (n: number, next?: string) => ({ data: [{ data: [{ value: "Lead", count: n }] }], ...(next ? { paging: { cursors: { after: next }, next: "https://graph.facebook.com/x" } } : {}) });
    const asked: (string | undefined)[] = [];
    expect(await sumPixelPages(async (after) => { asked.push(after); return after ? page(3) : page(2, "p2"); })).toEqual({ Lead: 5 });
    expect(asked).toEqual([undefined, "p2"]);
    await expect(sumPixelPages(async () => page(1, "same"))).rejects.toThrow("volgende pagina");
    await expect(sumPixelPages(async () => ({ error: "weg" }))).rejects.toThrow(/niet leesbaar.*weg/);
  });
  it("adds the hourly buckets per event, and refuses an odd answer", () => {
    expect(parsePixelStats({ data: [{ data: [{ value: "PageView", count: 4 }, { value: "Lead", count: 1 }] }, { data: [{ value: "PageView", count: "2" }] }] })).toEqual({ PageView: 6, Lead: 1 });
    expect(parsePixelStats({ data: [] })).toEqual({});
    for (const b of [null, {}, { data: [{}] }, { data: [{ data: [{ value: "Lead" }] }] }]) expect(parsePixelStats(b)).toBeNull();
  });
  it("the dashboard gives a range, since a Lead can come from both sides, and says when nothing was read", () => {
    const m = leadModel({ leadSetup: { status: "ready" }, pixel: { at: now.toISOString(), web: { PageView: 9, Lead: 2 }, server: { Lead: 3 } } });
    expect(m.pixel!.text).toContain("3 tot 5");
    expect(m).toMatchObject({ canAsk: true, canBuild: false, canPause: false });
    expect(leadModel({}).pixel).toBeNull();
    expect(leadModel({}).canBuild).toBe(true);
  });
  it("the digest names the test", () => {
    const st = { status: "ok", day: 9, spendEur: 60, totalBudgetEur: 168, results: { trips: 5, signups: 0, purchases: 0 }, costPerTripEur: 12, findings: [], lead: { spendEur: 4.5, trips: 1 } } as unknown as AdsState;
    expect(digestLine(st)).toContain("test op geplande reizen €4,50, 1 trips");
  });
});

describe.skipIf(!url)("against a fake Meta", async () => {
  const { db, setSetting, getSetting } = await import("../src/db.js");
  const L = await import("../src/agents/roamgemLead.js");
  const { startAdsTest } = await import("../src/agents/roamgemAdsManager.js");
  const { runAdsWatch } = await import("../src/agents/roamgemAds.js");
  const { runPlannerWatch } = await import("../src/agents/plannerWatch.js");
  const ACT = "act_5550001112", OLD = "9001", TOKEN = "EAAG-secret";
  const logs: string[] = [];
  const log = { info: vi.fn(async (m: string) => void logs.push(m)), warn: vi.fn(async (m: string) => void logs.push(m)), error: vi.fn(async () => undefined) } as never;
  const ctx = { log };

  /** `bend(method, path, fields)` may return a body or throw, to break one answer. */
  function meta() {
    const objs = new Map<string, Record<string, unknown>>([[OLD, { id: OLD, kind: "campaigns", name: "roamgem-test-jan", status: "ACTIVE" }]]);
    const posts: { path: string; body: Record<string, string>; oldStatus: unknown }[] = [];
    const spend: Record<string, unknown> = { [OLD]: { data: [{ spend: "55.52" }] } };
    const m = { objs, posts, spend, bend: null as null | ((method: string, path: string, body: Record<string, string>) => unknown), fetchFn: null as unknown as typeof fetch, digest: vi.fn(async () => undefined) };
    let n = 0;
    const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status });
    m.fetchFn = (async (u: string | URL, init?: RequestInit) => {
      const full = new URL(String(u)), path = full.pathname.replace(/^\/v\d+\.\d+\//, ""), method = init?.method ?? "GET";
      const { access_token: _t, ...body } = Object.fromEntries(method === "POST" ? new URLSearchParams(String(init?.body)) : full.searchParams) as Record<string, string>;
      if (method === "POST") posts.push({ path, body, oldStatus: objs.get(OLD)!.status });
      const bent = m.bend?.(method, path, body);
      if (bent instanceof Response) return bent;
      if (bent !== undefined && bent !== null) return json(bent);
      if (path === "me/permissions") return json({ data: [{ permission: "ads_management", status: "granted" }] });
      if (path === ACT) return json({ currency: "EUR", account_status: 1, timezone_offset_hours_utc: 1 });
      const [a, edge] = path.split("/");
      if (edge === "insights") return json(spend[a] ?? { data: [] });
      if (a === ACT && method === "POST") {
        const id = `${edge}${++n}`;
        objs.set(id, { id, kind: edge, ...Object.fromEntries(Object.entries(body).map(([k, v]) => [k, /^[[{]/.test(v) ? JSON.parse(v) : v])) });
        return json({ id });
      }
      if (edge === "thumbnails") return json({ data: [{ uri: "https://t/x.jpg" }] });
      const parent = { adsets: "campaign_id", ads: "adset_id" }[edge ?? ""];
      if (edge) {
        const rows = [...objs.values()].filter((o) => o.kind === edge && (!parent || o[parent] === a) && (!body.filtering || o.name === JSON.parse(body.filtering)[0].value));
        return json({ data: rows.map((o) => ({ ...o, ...(o.creative ? { creative: objs.get((o.creative as { creative_id: string }).creative_id) } : {}) })) });
      }
      if (body.fields === "status" && a === "VID1") return json({ status: { video_status: "ready" } });
      const o = objs.get(a);
      if (!o) return json({ error: { message: `unknown ${path}`, code: 100 } }, 400);
      if (method === "POST") { Object.assign(o, body); return json({ success: true }); }
      const iso = (x: unknown) => (x ? new Date(Number(x) * 1000).toISOString().replace(".000Z", "+0000") : undefined);
      return json({ ...o, effective_status: o.status, start_time: iso(o.start_time), end_time: iso(o.end_time) });
    }) as typeof fetch;
    return m;
  }
  const deps = (m: ReturnType<typeof meta>, over: Record<string, unknown> = {}) => ({
    fetchFn: m.fetchFn, now, dryRun: false, token: async () => TOKEN, connection: async () => ({ pageId: "P", instagramId: "I" }), library: async () => [], digest: m.digest, sleep: async () => undefined, pollTries: 1, ...over,
  });
  const approve = (campaignId: string, over: Record<string, unknown> = {}) => db.approval.create({
    data: { agentId: "routify", kind: "roamgem_lead_start", title: "t", details: "d", status: "executed", decidedAt: new Date(now.getTime() - 60_000), payload: { campaignId }, ...over } as never,
  });
  const lead = async () => (await getSetting<LeadSetup>("roamgem.ads.lead"))!;
  const on = (m: ReturnType<typeof meta>) => m.posts.filter((p) => p.body.status === "ACTIVE").map((p) => p.path);
  async function built() {
    const m = meta();
    await L.buildLead(ctx, deps(m));
    const s = await lead();
    expect(s.status, s.note).toBe("ready");
    m.posts.length = 0;
    return { m, s, id: (await approve(s.campaignId!)).id };
  }

  beforeEach(async () => {
    logs.length = 0;
    await db.approval.deleteMany({ where: { kind: "roamgem_lead_start" } });
    await setSetting("roamgem.ads.lead", null);
    await setSetting("roamgem.ads.state", null);
    await setSetting(PLANNER_INCIDENT_KEY, null);
    await setSetting("roamgem.ads", { dailyEur: 8, days: 21, start: "2026-12-23", adAccountId: ACT, videos: [{ name: "story-split-sorted", videoUrl: "https://x/v.mp4", primaryText: "Split, sorted.", plan: { from: "Zagreb", to: "Split", days: 3, tripId: "cmxxgbyzl0004jjh8e0vmgscx" } }] });
    await setSetting("roamgem.ads.setup", { status: "active", campaignId: OLD, adsetId: "9002", adAccountId: ACT, videos: { "story-split-sorted": "VID1" }, creatives: {}, ads: { "story-split-sorted": "9003" }, updatedAt: "" });
  });

  it("builds everything paused, with the old spend off the limit, reuses the video, and a re-run makes nothing twice", async () => {
    const { m, s } = await built();
    expect(m.objs.get(s.campaignId!)).toMatchObject({ status: "PAUSED", objective: "OUTCOME_LEADS", daily_budget: "800", spend_cap: "10748" });
    expect(m.objs.get(s.adsetId!)!.status).toBe("PAUSED");
    expect(m.objs.get(s.adId!)!.status).toBe("PAUSED");
    expect(m.objs.get(OLD)!.status).toBe("ACTIVE"); // building leaves the first campaign alone
    await L.buildLead(ctx, deps(m));
    expect(m.posts).toEqual([]);
  });

  it("builds nothing when the old spend cannot be read", async () => {
    for (const bad of [{ data: [] }, {}, { data: [{ spend: "?" }] }, new Response("oops", { status: 500 })]) {
      const m = meta();
      m.bend = (_x, p) => (p === `${OLD}/insights` ? (bad instanceof Response ? bad.clone() : bad) : null);
      await L.buildLead(ctx, deps(m)).catch(() => undefined);
      expect(m.posts).toEqual([]);
      expect((await lead()).status).toBe("blocked");
    }
  });

  it("DRY_RUN calls nothing", async () => {
    const m = meta();
    expect((await L.buildLead(ctx, deps(m, { dryRun: true, fetchFn: () => { throw new Error("no"); } }))).status).toBe("dry_run");
  });

  it("starts only after the first campaign is off, on the next midnight, with the campaign switched on last", async () => {
    const { m, s, id } = await built();
    const r = await L.switchOnLead(ctx, id, deps(m));
    expect(r, r.note).toMatchObject({ status: "active", startsAt: "2026-12-31T23:00:00.000Z", endsAt: "2027-01-07T23:00:00.000Z", approvalId: id });
    expect(on(m)).toEqual([s.adId, s.adsetId, s.campaignId]);
    expect(m.posts[0]).toMatchObject({ path: OLD, body: { status: "PAUSED" } });
    expect(m.posts.filter((p) => p.body.status === "ACTIVE").every((p) => p.oldStatus === "PAUSED")).toBe(true);
    expect((await getSetting<{ status: string }>("roamgem.ads.setup"))!.status).toBe("paused");
    expect(r.verify?.ok).toBe(true);
    expect(logs.join()).not.toContain(TOKEN);
    // And the first campaign cannot start next to it.
    m.posts.length = 0;
    await startAdsTest(ctx, deps(m));
    expect(m.posts).toEqual([]);
  });

  it("lowers the limit when the first campaign spent more since the build", async () => {
    const { m, s, id } = await built();
    m.spend[OLD] = { data: [{ spend: "63.00" }] };
    await L.switchOnLead(ctx, id, deps(m));
    expect(m.objs.get(s.campaignId!)!.spend_cap).toBe(String(16800 - 6300 - 500));
    expect((await lead()).status).toBe("active");
  });

  it("switches nothing on without a fresh approval of Jarne for this campaign", async () => {
    const { m, s } = await built();
    const bad = [
      "nope",
      (await approve(s.campaignId!, { status: "pending", decidedAt: null })).id,
      (await approve(s.campaignId!, { status: "rejected" })).id,
      (await approve("other")).id,
      (await approve(s.campaignId!, { decidedAt: new Date(now.getTime() - 25 * 3_600_000) })).id,
      (await approve(s.campaignId!, { kind: "video_post" })).id,
      null,
    ];
    for (const id of bad) await L.switchOnLead(ctx, id, deps(m));
    expect(m.posts).toEqual([]);
    expect((await lead()).status).toBe("ready");
  });

  it("does nothing at all when any reading before the start fails or is odd", async () => {
    const { m, s, id } = await built();
    const fail = () => new Response(JSON.stringify({ error: { message: "nope", code: 1 } }), { status: 400 });
    const cases: [string, unknown][] = [
      [`${OLD}/insights`, { data: [] }], [`${OLD}/insights`, {}], [`${OLD}/insights`, { data: [{ spend: null }] }], [`${OLD}/insights`, { data: [{ spend: "165" }] }], [`${OLD}/insights`, fail],
      [`${s.campaignId}/insights`, { data: "x" }], [`${s.campaignId}/insights`, fail],
      [ACT, {}], [ACT, { currency: "EUR", account_status: 3, timezone_offset_hours_utc: 1 }], [ACT, { currency: "EUR", account_status: 1 }], [ACT, fail],
      [s.campaignId!, {}], [s.campaignId!, fail], [s.adsetId!, {}], [`${s.adsetId}/ads`, {}], [`${s.adsetId}/ads`, { data: [] }],
      [OLD, {}], [OLD, fail],
    ];
    for (const [path, body] of cases) {
      m.bend = (method, p) => (method === "GET" && p === path ? (typeof body === "function" ? body() : body) : null);
      const r = await L.switchOnLead(ctx, id, deps(m));
      expect(m.posts, `${path} ${JSON.stringify(body)}`).toEqual([]);
      expect(r.status).toBe("ready");
      expect(r.note).toMatch(/niet gestart/);
    }
    // A network failure: nothing on, and the task is retried.
    m.bend = () => { throw new Error("ECONNRESET"); };
    await expect(L.switchOnLead(ctx, id, deps(m))).rejects.toThrow("ECONNRESET");
    expect(on(m)).toEqual([]);
    expect((await lead()).status).toBe("ready");
  });

  it("switches nothing on when Meta refuses or does not confirm the pause of the first campaign", async () => {
    const { m, id } = await built();
    m.bend = (method, p) => (method === "POST" && p === OLD ? new Response(JSON.stringify({ error: { message: "locked", code: 100 } }), { status: 400 }) : null);
    await L.switchOnLead(ctx, id, deps(m));
    m.bend = (method, p) => (method === "POST" && p === OLD ? { success: true } : null); // says yes, stays ACTIVE
    await L.switchOnLead(ctx, id, deps(m));
    expect(on(m)).toEqual([]);
    expect((await lead()).status).toBe("ready");
  });

  it("switches nothing on when Meta did not take over the limit or the dates", async () => {
    const { m, s, id } = await built();
    m.bend = (method, p) => (method === "POST" && p === s.adsetId ? { success: true } : null);
    await L.switchOnLead(ctx, id, deps(m));
    expect(on(m)).toEqual([]);
    m.objs.get(s.campaignId!)!.spend_cap = "16800";
    m.bend = null;
    await L.switchOnLead(ctx, id, deps(m));
    expect(on(m)).toEqual([]);
  });

  it("an unclear answer on the last switch turns it off again and keeps trying until Meta confirms", async () => {
    const { m, s, id } = await built();
    m.bend = (method, p, body) => {
      if (method === "POST" && p === s.campaignId && body.status === "ACTIVE") { m.objs.get(p)!.status = "ACTIVE"; throw new Error("timeout"); }
      if (method === "POST" && p === s.campaignId && body.status === "PAUSED") throw new Error("timeout");
      return null;
    };
    const r = await L.switchOnLead(ctx, id, deps(m));
    expect(r.status).toBe("paused");
    expect(leadRunning(r)).toBe(true);
    m.bend = null;
    await L.enforceLeadStop(ctx, deps(m), async () => undefined);
    expect(m.objs.get(s.campaignId!)!.status).toBe("PAUSED");
    expect(leadRunning(await lead())).toBe(false);
  });

  it("a pause pressed while it starts, or after the approval, wins", async () => {
    const { m, s, id } = await built();
    const orig = m.fetchFn;
    m.fetchFn = (async (u: string | URL, i?: RequestInit) => {
      if (i?.method === "POST" && String(u).endsWith(`/${s.campaignId}`) && String(i.body).includes("ACTIVE")) await L.pauseLead("knop", ctx, { ...deps(m), fetchFn: orig });
      return orig(u, i);
    }) as typeof fetch;
    const r = await L.switchOnLead(ctx, id, deps(m));
    expect(r.status).toBe("paused");
    expect(m.objs.get(s.campaignId!)!.status).toBe("PAUSED");
    m.posts.length = 0;
    await L.switchOnLead(ctx, id, deps(m)); // the same approval, from before the pause
    expect(m.posts).toEqual([]);
  });

  it("the start button only asks: one approval, nothing at Meta", async () => {
    const { m } = await built();
    await db.approval.deleteMany({ where: { kind: "roamgem_lead_start" } });
    expect((await L.requestLeadStart(deps(m))).ok).toBe(true);
    await L.requestLeadStart(deps(m));
    const rows = await db.approval.findMany({ where: { kind: "roamgem_lead_start" } });
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ status: "pending", amountCents: 5600 });
    expect(rows[0].details).toContain("Split, sorted.");
    expect(m.posts).toEqual([]);
  });

  it("stops at €25 with fewer than 3 trips and at the end, and says so when Meta does not confirm", async () => {
    const { m, s, id } = await built();
    await L.switchOnLead(ctx, id, deps(m));
    const send = vi.fn(async () => undefined);
    const state = (spendEur: number, trips: number) => setSetting("roamgem.ads.state", { spendEur: 55.52 + spendEur, lead: { campaignId: s.campaignId, spendEur, impressions: 1, linkClicks: 1, ctrPct: 5, trips, costPerTripEur: null } });
    await state(24, 0);
    expect(await L.enforceLeadStop(ctx, deps(m), send)).toBeNull();
    await state(25.1, 2);
    m.bend = (method, p) => (method === "POST" && p === s.campaignId ? new Response("{}", { status: 500 }) : null);
    expect(await L.enforceLeadStop(ctx, deps(m), send)).toMatch(/minder dan 3/);
    expect(send).toHaveBeenCalledTimes(1);
    m.bend = null;
    await L.enforceLeadStop(ctx, deps(m), send);
    expect(m.objs.get(s.campaignId!)!.status).toBe("PAUSED");
    expect((await lead()).status).toBe("ended");
    // An ended test never comes back, not even with a new approval.
    m.posts.length = 0;
    await L.switchOnLead(ctx, (await approve(s.campaignId!, { decidedAt: new Date(now.getTime() + 1) })).id, deps(m));
    expect(m.posts).toEqual([]);
  });

  it("the read-back pauses it on a wrong goal, a later end date, or when it runs without approval; and keeps the first one off", async () => {
    const { m, s, id } = await built();
    m.objs.get(s.campaignId!)!.status = "ACTIVE"; // by hand in Ads Manager, before any approval
    await L.verifyLead(ctx, deps(m));
    expect(m.objs.get(s.campaignId!)!.status).toBe("PAUSED");
    await setSetting("roamgem.ads.lead", s);
    await L.switchOnLead(ctx, id, deps(m));
    m.objs.get(OLD)!.status = "ACTIVE";
    await L.verifyLead(ctx, deps(m));
    expect(m.objs.get(OLD)!.status).toBe("PAUSED");
    expect((await lead()).status).toBe("active");
    m.objs.get(s.adsetId!)!.end_time = String(Date.parse("2027-02-01") / 1000);
    const v = await L.verifyLead(ctx, deps(m));
    expect(v!.mismatches.map((x) => x.field)).toEqual(["end_time"]);
    expect(m.objs.get(s.campaignId!)!.status).toBe("PAUSED");
  });

  it("a planner outage pauses the test and brings only the test back, with the same end date", async () => {
    const { m, s, id } = await built();
    await L.switchOnLead(ctx, id, deps(m));
    const queued: string[] = [];
    let ok: Date | null = null;
    const watch = (at: Date) => runPlannerWatch(ctx, {
      now: at, getSetting, setSetting: async (k, v) => void (await setSetting(k, v)), brainSignals: async () => ({ creditErrorAt: now, lastOkAt: ok }), brainSpendSince: async () => 0,
      urgent: async () => undefined, digest: async () => undefined, enqueue: async (t) => void queued.push(t),
    });
    await watch(new Date(now.getTime() + 60_000));
    expect(queued).toEqual(["ads_pause"]);
    expect(await L.pauseLeadIfRunning(PAUSE_REASON, ctx, deps(m))).toBe(true);
    expect(m.objs.get(s.campaignId!)!.status).toBe("PAUSED");
    await L.switchOnLead(ctx, null, deps(m)); // still down: stays off
    expect((await lead()).status).toBe("paused");
    ok = new Date(now.getTime() + 600_000);
    await setSetting("roamgem.ads.lead", { ...(await lead()), note: PAUSE_REASON });
    await watch(new Date(now.getTime() + 700_000));
    expect(queued).toEqual(["ads_pause", "ads_lead_resume"]);
    const r = await L.switchOnLead(ctx, null, deps(m));
    expect(r).toMatchObject({ status: "active", endsAt: "2027-01-07T23:00:00.000Z" });
    expect(m.objs.get(OLD)!.status).toBe("PAUSED");
  });

  it("the first campaign restarts only with the test off, on another day, and with the test's spend off its limit", async () => {
    const { m, s, id } = await built();
    await L.switchOnLead(ctx, id, deps(m));
    await L.pauseLead("knop", ctx, deps(m));
    m.spend[s.campaignId!] = { data: [{ spend: "20.00" }] };
    m.posts.length = 0;
    const later = { now: new Date(now.getTime() + 60_000) };
    expect((await startAdsTest(ctx, deps(m, later))).note).toMatch(/vandaag al geld/);
    expect(on(m)).toEqual([]);
    m.bend = (_x, p, b) => (p === `${s.campaignId}/insights` && b.date_preset === "today" ? { data: [] } : null);
    m.objs.get(OLD)!.spend_cap = "16800";
    await startAdsTest(ctx, deps(m, later));
    expect(m.objs.get(OLD)!.spend_cap).toBe(String(16800 - 2000 - 500));
    expect(m.posts.findIndex((p) => p.body.spend_cap === "14300")).toBeLessThan(m.posts.findIndex((p) => p.path === OLD && p.body.status === "ACTIVE"));
  });

  it("the watcher counts both campaigns in the totals and days, and keeps their trips and rules apart", async () => {
    const row = (o: Record<string, string>) => ({ spend: "0", impressions: "1000", inline_link_clicks: "50", ...o });
    const fetchFn = (async (u: string | URL) => {
      const s = String(u);
      const body = s.includes("time_increment=1") ? { data: [{ date_start: "2027-01-02", spend: "5.00", inline_link_clicks: "2" }, { date_start: "2027-01-02", spend: "3.00", inline_link_clicks: "1" }] }
        : s.includes("level=ad&") ? { data: [
            row({ ad_id: "9003", ad_name: "story-split-sorted", adset_id: "9002", campaign_id: OLD, campaign_name: "roamgem-test-jan", spend: "55.52" }),
            row({ ad_id: "A2", ad_name: "story-split-sorted-lead", adset_id: "S2", campaign_id: "C2", campaign_name: "roamgem-test-jan-lead", spend: "9.00" })] }
          : s.includes("WEB_ONLY") ? { data: [{ data: [{ value: "Lead", count: 1 }] }] } : s.includes("SERVER_ONLY") ? { data: [{ data: [{ value: "Lead", count: 2 }] }] } : { data: [] };
      return new Response(JSON.stringify(body));
    }) as typeof fetch;
    const r = (campaign: string, content: string, trips: number) => ({ source: "fb", medium: "paid", campaign, content, visits: 10, signups: 0, trips, purchases: 0, revenueCents: 0 });
    const st = await runAdsWatch(ctx, { fetchFn, now: new Date("2027-01-02T12:00:00Z"), token: async () => TOKEN, pixelLive: async () => true, send: async () => undefined, digest: async () => undefined,
      campaignRows: async () => [r("roamgem-test-jan", "story-split-sorted", 1), r("roamgem-test-jan-lead", "story-split-sorted-lead", 3)] }, "read");
    expect(st).toMatchObject({ status: "ok", spendEur: 64.52, results: { trips: 4 }, lead: { campaignId: "C2", spendEur: 9, trips: 3, costPerTripEur: 3 }, pixel: { web: { Lead: 1 }, server: { Lead: 2 } } });
    expect(st.days).toEqual([{ date: "2027-01-02", spendEur: 8, linkClicks: 3 }]);
  });
});

it("nothing on a schedule or in the chat can build or start the test", async () => {
  const { readFile } = await import("node:fs/promises");
  const read = (f: string) => readFile(new URL(`../src/${f}`, import.meta.url), "utf8");
  expect(await read("scheduler.ts")).not.toContain("ads_lead");
  expect((await read("agents/routify.ts")).match(/chatTasks: .*/)![0]).not.toContain("ads_lead");
});
