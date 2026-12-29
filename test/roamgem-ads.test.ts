// RoamGem ads test (Jarne, 22 Dec: "€8 per dag", 21 days, €168; docs/roamgem-reset-en-ads-dec-2026.md): Meta's numbers
// per ad joined with RoamGem's own per utm_content, the stop rules, the live pixel proof, the dashboard block, and the
// watcher itself: no Graph call while it waits for Jarne, one urgent line per broken rule, one digest line a day, and
// never the token in a log. The watcher part needs the test database (TEST_DATABASE_URL).
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ADS_SETTINGS_KEY, ADS_STATE_KEY, adSlug, adsSettings, evaluateRules, joinAds, resultsByContent, summarize, testDay, totalBudgetEur,
  type MetaAdRow, type RoamGemCampaignRow,
} from "../src/lib/roamgemAds.js";
import { checkMetaPixel } from "../src/lib/todoLive.js";
import { LAUNCH, JARNE_PRIORITY, launchView } from "../src/routifyLaunch.js";
import { adsModel } from "../src/dashboard/js/roamgemAds.js";

// Before any import touches the database client.
const url = vi.hoisted(() => {
  const u = process.env.TEST_DATABASE_URL;
  if (u) process.env.DATABASE_URL = u;
  return u;
});

const row = (o: Partial<RoamGemCampaignRow>): RoamGemCampaignRow => ({ source: "instagram", medium: "paid", campaign: "roamgem-test-jan", content: null, visits: 0, signups: 0, trips: 0, purchases: 0, revenueCents: 0, ...o });
const ad = (id: string, name: string, adset: string, spend: number, impressions: number, clicks: number): MetaAdRow => ({ ad_id: id, ad_name: name, adset_id: adset, adset_name: `set ${adset}`, spend: String(spend), impressions: String(impressions), inline_link_clicks: String(clicks) });

describe("budget from Jarne's numbers", () => {
  it("is €8 a day for 21 days, €168 in total, and a bad value never raises it", () => {
    const s = adsSettings(null);
    expect(s).toMatchObject({ dailyEur: 8, days: 21, start: null, campaign: "roamgem-test-jan" });
    expect(totalBudgetEur(s)).toBe(168);
    expect(adsSettings({ dailyEur: -5, days: Number.NaN, start: "soon", adAccountId: "123456789" })).toMatchObject({ dailyEur: 8, days: 21, start: null, adAccountId: "act_123456789" });
  });
});

describe("joining Meta's ads with RoamGem's own results", () => {
  const results = resultsByContent([
    row({ source: "instagram", content: "app-garda-b", visits: 40, trips: 6, signups: 1 }),
    row({ source: "facebook", content: "app-garda-b", visits: 10, trips: 2 }),
    row({ source: "facebook", content: "tolls-zagreb-b", visits: 5, trips: 0, purchases: 1, revenueCents: 499 }),
    row({ source: "youtube", campaign: "other", content: "app-garda-b", trips: 50 }),
  ]);
  it("sums all sources per ad name (utm_content = the ad name as a slug) and only the test campaign", () => {
    expect(adSlug("App Garda B")).toBe("app-garda-b");
    expect(results.get("app-garda-b")).toEqual({ visits: 50, trips: 8, signups: 1, purchases: 0, revenueCents: 0 });
    const { ads, adsets } = joinAds([ad("1", "app-garda-b", "A", 12, 2000, 30), ad("2", "tolls-zagreb-b", "B", 16, 4000, 20), ad("3", "gem-hallstatt-b", "A", 4, 500, 5)], results);
    const garda = ads.find((a) => a.id === "1")!;
    expect(garda).toMatchObject({ trips: 8, ctrPct: 1.5, cpcEur: 0.4, costPerTripEur: 1.5 });
    expect(ads.find((a) => a.id === "3")!.trips).toBe(0);
    expect(adsets.find((s) => s.id === "A")).toMatchObject({ spendEur: 16, trips: 8, costPerTripEur: 2 });
    expect(summarize(ads)).toMatchObject({ spendEur: 32, linkClicks: 55, impressions: 6500, results: { trips: 8, purchases: 1, revenueCents: 499 }, costPerTripEur: 4 });
  });
});

describe("stop rules (docs/roamgem-reset-en-ads-dec-2026.md)", () => {
  const settings = adsSettings(null);
  const results = resultsByContent([row({ content: "good", trips: 3 })]);
  it("an ad goes off after €15 with a link CTR under 0.6%; not before €15, not when already paused", () => {
    const { ads, adsets } = joinAds([ad("1", "weak", "A", 15.5, 10000, 50), ad("2", "early", "B", 14, 10000, 10), ad("3", "good", "C", 20, 2000, 40)], results, {});
    const f = evaluateRules({ ads, adsets, days: [], settings, day: 3 });
    expect(f.map((x) => x.key)).toEqual(["ad_ctr:1"]);
    expect(f[0].action).toMatch(/Zet advertentie "weak" uit/);
    const paused = joinAds([ad("1", "weak", "A", 15.5, 10000, 50)], results, { "1": "PAUSED" });
    expect(evaluateRules({ ...paused, days: [], settings, day: 3 })).toEqual([]);
  });
  it("an ad set goes off after €40 with 0 trips", () => {
    const { ads, adsets } = joinAds([ad("1", "x1", "A", 25, 1000, 30), ad("2", "x2", "A", 16, 1000, 30), ad("3", "good", "B", 41, 1000, 30)], results);
    const f = evaluateRules({ ads, adsets, days: [], settings, day: 5 });
    expect(f.map((x) => x.key)).toEqual(["adset_no_trips:A"]);
  });
  it("29 Dec: replaced ads never stop a new video; the running round has its own €40 and day 10", () => {
    const s = { ...adsSettings({ start: "2026-12-22", round: { start: "2026-12-29", ads: ["new"] } }) };
    const at = (spend: number, day: number) => { const j = joinAds([ad("1", "old", "A", 35, 9000, 900), ad("2", "new", "A", spend, 1000, 30)], resultsByContent([row({ content: "old", trips: 3 })]), { "1": "PAUSED", "2": "ACTIVE" }); return evaluateRules({ ...j, days: [], settings: s, day }).map((f) => f.rule); };
    expect(at(10, 10)).toEqual([]); // the campaign's day 10 is the round's day 3
    expect(at(41, 12)).toEqual(["adset_no_trips"]);
    expect(at(30, 17)).toEqual(["test_cost_per_trip"]);
  });
  it("the whole test pauses from day 10 when a trip costs more than €6; a day above 1.75 × €8 is an alert", () => {
    const { ads, adsets } = joinAds([ad("3", "good", "B", 30, 3000, 60)], results); // €10 per trip
    expect(evaluateRules({ ads, adsets, days: [], settings, day: 9 }).map((f) => f.rule)).toEqual([]);
    expect(evaluateRules({ ads, adsets, days: [], settings, day: 10 }).map((f) => f.rule)).toEqual(["test_cost_per_trip"]);
    const days = [{ date_start: "2027-01-02", spend: "14.00" }, { date_start: "2027-01-03", spend: "14.01" }];
    expect(evaluateRules({ ads, adsets, days, settings, day: 2 }).map((f) => f.key)).toEqual(["day_overspend:2027-01-03"]);
    expect(testDay("2027-01-02", "2027-01-11")).toBe(10);
    expect(testDay(null, "2027-01-11")).toBeNull();
  });
});

describe("live proof: the Meta Pixel id in the live bundle", () => {
  const site = (bundle: string) => (async (u: string | URL) => {
    const s = String(u);
    if (s === "https://roamgem.com/") return new Response('<script type="module" crossorigin src="/assets/index-AB12.js"></script>', { status: 200 });
    if (s === "https://roamgem.com/assets/index-AB12.js") return new Response(bundle, { status: 200 });
    return new Response("nf", { status: 404 });
  }) as typeof fetch;
  // What Vite really writes (checked on a build of 22 Dec): the id as a literal before the loader, else `void 0`.
  const withId = 'const Nh=e=>typeof e=="string"?e.trim():"",ri=Nh("987654321098765"),ii=Nh(void 0);function l(){s.src="https://connect.facebook.net/en_US/fbevents.js"}';
  const without = 'const Nh=e=>typeof e=="string"?e.trim():"",ri=Nh(void 0),ii=Nh(void 0);function l(){s.src="https://connect.facebook.net/en_US/fbevents.js"}';
  it("true with an id, false without, null when the loader cannot be found", async () => {
    expect(await checkMetaPixel(site(withId))).toBe(true);
    expect(await checkMetaPixel(site(withId), "https://roamgem.com", "987654321098765")).toBe(true);
    expect(await checkMetaPixel(site(withId), "https://roamgem.com", "111111111111111")).toBe(false);
    expect(await checkMetaPixel(site(without))).toBe(false);
    expect(await checkMetaPixel(site("console.log(1)"))).toBeNull();
  });
});

describe("Jarne's Meta step: one checked list, dringend, done only on live proof", () => {
  const item = LAUNCH.find((i) => i.id === "j-meta-pixel")!;
  it("names every place of the one-time setup in plain words, and leaves the campaign itself to the Brain", () => {
    expect(JARNE_PRIORITY["j-meta-pixel"].priority).toBe("dringend");
    const text = item.steps!.join("\n");
    for (const must of ["919801391193736", "events_manager2", "Generate access token", "VITE_META_PIXEL_ID", "META_PIXEL_ID", "META_CAPI_TOKEN", "180b3298-1101-43ef-82a7-75e605097d50", "EUR", "Europe/Prague", "billing_hub", "owned-domains", "dash.cloudflare.com", "1515301598327692", "developers.facebook.com/apps", "Create & manage ads with Marketing API", "ads_management", "#videos", "Start de test", "#routify"]) {
      expect(text, must).toContain(must);
    }
    // The manual campaign steps are gone: the Brain sets the €168 limit and the EU payer fields itself.
    expect(text).not.toMatch(/Campaign spending limit|Beneficiary and payer/);
    expect(`${item.detail}\n${text}`).toMatch(/nooit in een chat/);
    expect(item.title).not.toMatch(/lanceringskit|j-/);
  });
  it("stays open until the pixel, server token, ad account and the started test are all proven", () => {
    const live = { resendDns: null, legalFilled: null, legalIco: null, indexNow: null, metaPixel: true, checkedAt: "2026-12-22T11:00:00.000Z" };
    const find = (v: ReturnType<typeof launchView>) => v.items.find((i) => i.id === "j-meta-pixel")!;
    expect(find(launchView({ setup: { metaCapi: false }, adsAccount: false }, {}, live)).status).toBe("todo");
    expect(find(launchView({ setup: { metaCapi: true }, adsAccount: false }, {}, live)).status).toBe("todo");
    expect(find(launchView({ setup: { metaCapi: true }, adsAccount: true }, {}, live)).status).toBe("todo");
    expect(find(launchView({ setup: { metaCapi: true }, adsAccount: true, adsStarted: true }, {}, { ...live, metaPixel: false })).status).toBe("todo");
    const done = find(launchView({ setup: { metaCapi: true }, adsAccount: true, adsStarted: true }, {}, live));
    expect(done).toMatchObject({ status: "done", auto: true });
  });
});

describe("dashboard block", () => {
  it("waits for Jarne without numbers, and shows spend vs budget, cost per trip and the rules with numbers", () => {
    const w = adsModel(null, new Date("2026-12-22T12:00:00Z"));
    expect(w.state).toBe("waiting");
    expect(w.headline).toBe("wacht op Jarne: Meta Pixel en advertentieaccount");
    expect(w.budgetLine).toContain("€168,00");
    const ok = adsModel({
      status: "ok", checkedAt: "2026-12-22T11:17:00Z", settings: { dailyEur: 8, days: 21 }, totalBudgetEur: 168, day: 4, spendEur: 30.5, todayEur: 6.2,
      impressions: 9000, linkClicks: 80, ctrPct: 0.89, cpcEur: 0.38, results: { visits: 70, trips: 10, signups: 2, purchases: 1, revenueCents: 499 }, costPerTripEur: 3.05,
      ads: [], findings: [{ rule: "ad_ctr", action: "Zet advertentie \"x\" uit", key: "ad_ctr:1", urgent: true }],
    }, new Date("2026-12-22T12:00:00Z"));
    expect(ok.headline).toBe("Dag 4 van 21: €30,50 van €168,00 uitgegeven (18%)");
    expect(ok.fresh).toBe("bijgewerkt om 12:17");
    expect(ok.kpis[1]).toEqual(["Trips (RoamGem)", "10", "€3,05 per trip"]);
    expect(ok.rules[0].open).toBe(true);
    expect(ok.findings).toEqual(["Zet advertentie \"x\" uit"]);
  });
});

describe.skipIf(!url)("the ads watcher", async () => {
  const { setSetting, getSetting } = await import("../src/db.js");
  const { runAdsWatch } = await import("../src/agents/roamgemAds.js");
  const TOKEN = "EAAG-secret-user-token";
  const log = { info: vi.fn(async () => undefined), warn: vi.fn(async () => undefined) } as never;

  const graphFetch = (calls: string[], adRows: MetaAdRow[], dayRows: { date_start: string; spend: string }[]) => (async (u: string | URL) => {
    const s = String(u);
    calls.push(s);
    const body = s.includes("/me/adaccounts") ? { data: [{ id: "act_555000111", name: "RoamGem ads", currency: "EUR" }] }
      : s.includes("/ads?") ? { data: [] }
      : s.includes("time_increment=1") ? { data: dayRows }
      : { data: adRows };
    return new Response(JSON.stringify(body), { status: 200 });
  }) as typeof fetch;

  beforeEach(async () => {
    await setSetting(ADS_SETTINGS_KEY, null);
    await setSetting(ADS_STATE_KEY, null);
  });

  it("waits for Jarne without a token or a pixel and calls nothing", async () => {
    const fetchFn = vi.fn();
    const send = vi.fn(async () => undefined);
    const digest = vi.fn(async () => undefined);
    const s = await runAdsWatch({ log }, { fetchFn: fetchFn as never, now: new Date("2026-12-22T09:00:00Z"), token: async () => null, pixelLive: async () => false, campaignRows: async () => [], send, digest });
    expect(s).toMatchObject({ status: "waiting", note: "wacht op Jarne: Meta Pixel en advertentieaccount" });
    expect(fetchFn).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
    expect(digest).toHaveBeenCalledTimes(1);
    expect(await getSetting(ADS_SETTINGS_KEY)).toMatchObject({ dailyEur: 8, days: 21 });
  });

  it("reads the account, applies the rules, alerts each broken rule once and never leaks the token", async () => {
    const calls: string[] = [];
    const send = vi.fn(async (_t: string) => undefined);
    const digest = vi.fn(async (_l: string) => undefined);
    const deps = {
      fetchFn: graphFetch(calls, [ad("1", "app-garda-b", "A", 16, 10000, 40), ad("2", "tolls-zagreb-b", "B", 9, 1500, 20)], [{ date_start: "2026-12-28", spend: "25.00" }]),
      now: new Date("2026-12-28T13:17:00Z"),
      token: async () => TOKEN,
      pixelLive: async () => true,
      campaignRows: async () => [row({ content: "tolls-zagreb-b", trips: 4, visits: 20 })],
      send,
      digest,
    };
    const s = await runAdsWatch({ log }, deps);
    expect(s.status).toBe("ok");
    expect(s.settings.adAccountId).toBe("act_555000111");
    expect(s).toMatchObject({ spendEur: 25, todayEur: 25, results: { trips: 4 }, costPerTripEur: 6.25, day: 1 });
    expect(s.findings.map((f) => f.key).sort()).toEqual(["ad_ctr:1", "day_overspend:2026-12-28"]);
    expect(send).toHaveBeenCalledTimes(2);
    expect(String(send.mock.calls[0][0])).toMatch(/^RoamGem-reclame: /);
    expect(calls.some((c) => c.includes("campaign.name") && c.includes("roamgem-test-jan"))).toBe(true);
    // Second run the same day: no new urgent line, no second digest line.
    await runAdsWatch({ log }, deps);
    expect(send).toHaveBeenCalledTimes(2);
    expect(digest).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(await getSetting(ADS_STATE_KEY))).not.toContain(TOKEN);
    expect(JSON.stringify(send.mock.calls)).not.toContain(TOKEN);
  });

  it("says so when Meta stopped the ad account itself (27 Dec: ads 'active', but almost nothing was spent all day)", async () => {
    const send = vi.fn(async (_t: string) => undefined);
    let account: Record<string, unknown> = { account_status: 3, amount_spent: "1600", spend_cap: "0", balance: "870", name: "RoamGem ads", business: { id: "77", name: "RoamGem" }, funding_source_details: { display_string: "Visa *1111" } };
    const base = graphFetch([], [ad("1", "app-garda-b", "A", 5, 1000, 100)], [{ date_start: "2026-12-28", spend: "5.00" }]);
    const fetchFn = (async (u: string | URL) => (new URL(String(u)).pathname.endsWith("/act_555000111") ? new Response(JSON.stringify(account), { status: 200 }) : base(u))) as typeof fetch;
    const deps = { fetchFn, now: new Date("2026-12-28T13:17:00Z"), token: async () => TOKEN, pixelLive: async () => true, campaignRows: async () => [], send, digest: vi.fn(async () => undefined) };
    const s = await runAdsWatch({ log }, deps);
    // 29 Dec: which account, what is open and which card, so Jarne is sent to the right page
    expect(s.account).toMatchObject({ status: 3, detail: { id: "555000111", name: "RoamGem ads", business: "RoamGem", businessId: "77", openEur: 8.7, card: "Visa *1111" } });
    expect(s.findings.find((f) => f.rule === "account")!.action).toMatch(/betaling/);
    expect(send).toHaveBeenCalledTimes(1);
    await runAdsWatch({ log }, deps);
    expect(send).toHaveBeenCalledTimes(1);
    // solved, then again: a new message
    account = { account_status: 1, amount_spent: "1600", spend_cap: "0" };
    expect((await runAdsWatch({ log }, deps)).findings.filter((f) => f.rule === "account")).toEqual([]);
    account = { account_status: 1, amount_spent: "5000", spend_cap: "5000" };
    expect((await runAdsWatch({ log }, deps)).findings.find((f) => f.rule === "account")!.action).toMatch(/limiet van het advertentieaccount/);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it("read mode (ads_read, 23 Dec): fresh numbers and findings, but no pause, no message, no digest, no read-back", async () => {
    const calls: string[] = [];
    const send = vi.fn(async (_t: string) => undefined);
    const digest = vi.fn(async (_l: string) => undefined);
    const pause = vi.fn(async () => true);
    const verifyDue = vi.fn(async () => undefined);
    const deps = {
      fetchFn: graphFetch(calls, [ad("1", "app-garda-b", "A", 16, 10000, 40)], [{ date_start: "2026-12-28", spend: "16.00" }]),
      now: new Date("2026-12-28T13:47:00Z"),
      token: async () => TOKEN, pixelLive: async () => true, campaignRows: async () => [], send, digest,
      managed: async () => "camp_1", pause, verifyDue,
    };
    await setSetting(ADS_STATE_KEY, { alerted: ["older:key"], digestDay: "2026-12-28" });
    const s = await runAdsWatch({ log }, deps, "read");
    expect(s).toMatchObject({ status: "ok", spendEur: 16, alerted: ["older:key"], digestDay: "2026-12-28" });
    expect(s.findings.length).toBeGreaterThan(0);
    expect(send).not.toHaveBeenCalled();
    expect(digest).not.toHaveBeenCalled();
    expect(pause).not.toHaveBeenCalled();
    expect(verifyDue).not.toHaveBeenCalled();
    expect(calls.some((c) => c.includes("/me/adaccounts"))).toBe(true);
    // it does not store the account it found: that stays the watcher's step
    expect(await getSetting(ADS_SETTINGS_KEY)).toBeNull();
  });

  it("read mode: a failing read keeps the last good numbers (the task fails, the block says so)", async () => {
    await setSetting(ADS_SETTINGS_KEY, { dailyEur: 8, days: 21, start: null, adAccountId: "act_555000111" });
    await setSetting(ADS_STATE_KEY, { status: "ok", spendEur: 12, checkedAt: "2026-12-28T12:17:00.000Z", alerted: [] });
    const fetchFn = (async () => new Response(JSON.stringify({ error: { message: `Invalid OAuth access token ${TOKEN}`, code: 190 } }), { status: 400 })) as typeof fetch;
    await expect(runAdsWatch({ log }, { fetchFn, now: new Date("2026-12-28T13:47:00Z"), token: async () => TOKEN, pixelLive: async () => true, campaignRows: async () => [], send: vi.fn(async () => undefined), digest: vi.fn(async () => undefined) }, "read"))
      .rejects.toThrow(/\*\*\*/);
    expect(await getSetting(ADS_STATE_KEY)).toMatchObject({ status: "ok", spendEur: 12, checkedAt: "2026-12-28T12:17:00.000Z" });
  });

  it("a token Meta refuses becomes 'koppel opnieuw', without the token in the note", async () => {
    await setSetting(ADS_SETTINGS_KEY, { dailyEur: 8, days: 21, start: null, adAccountId: "act_555000111" });
    const fetchFn = (async () => new Response(JSON.stringify({ error: { message: `Invalid OAuth access token ${TOKEN}`, code: 190 } }), { status: 400 })) as typeof fetch;
    const s = await runAdsWatch({ log }, { fetchFn, now: new Date("2026-12-28T13:17:00Z"), token: async () => TOKEN, pixelLive: async () => true, campaignRows: async () => [], send: vi.fn(async () => undefined), digest: vi.fn(async () => undefined) });
    expect(s.status).toBe("no_access");
    expect(s.note).toMatch(/koppel RoamGem opnieuw/);
    expect(JSON.stringify(s)).not.toContain(TOKEN);
  });
});
