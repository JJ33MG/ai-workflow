// The RoamGem ads view (22 Dec, Jarne: "eerst zien wat live gaat, daarna elke dag hoe het loopt"): the preview from the
// settings + plan constants (never invented numbers), and the dashboard's pure view models.
import { describe, expect, it } from "vitest";
import { buildAdsPreview } from "../src/lib/roamgemAdsPreview.js";
import { APPROVED_TOTAL_EUR, HEADLINE, LANDING_URL } from "../src/lib/roamgemAdsPlan.js";
import { previewModel, runModel, dayChartModel } from "../src/dashboard/js/roamgemAds.js";
// @ts-expect-error plain JS module without types
import { adsTodayLine } from "../src/dashboard/js/todayModel.js";

const chosen = [
  { name: "story-hallstatt", videoUrl: "https://cdn.example.com/a.mp4", primaryText: "Hallstatt is packed. 20 minutes away, nobody.\nSecond line" },
  { name: "story-tolls", videoUrl: "https://cdn.example.com/b.mp4", primaryText: "How we skipped €27 of Croatian tolls" },
];
const lib = [
  { title: "RoamGem 39: Hallstatt", social: { videoUrl: "https://cdn.example.com/39.mp4", caption: "Hallstatt gem\n#roadtrip" } },
  { title: "RoamGem 40: Garda", social: { videoUrl: "https://cdn.example.com/40.mp4", caption: "Garda gem" } },
];

describe("buildAdsPreview", () => {
  it("shows the chosen videos with the exact ad texts and the campaign from the plan", () => {
    const p = buildAdsPreview({ settings: { videos: chosen }, library: lib, setup: null });
    expect(p.source).toBe("chosen");
    expect(p.show).toBe(true);
    expect(p.changed).toBe(false);
    expect(p.ads).toHaveLength(2);
    expect(p.ads[0]).toEqual({
      name: "story-hallstatt",
      videoUrl: "https://cdn.example.com/a.mp4",
      primaryText: "Hallstatt is packed. 20 minutes away, nobody.\nSecond line",
      headline: HEADLINE,
      button: "Learn more",
      link: LANDING_URL,
    });
    expect(p.ads[0].headline).toBe("Plan your road trip free");
    expect(p.ads[0].link).toBe("https://roamgem.com/plan");
    expect(p.campaign).toEqual({
      name: "roamgem-test-jan",
      countries: ["NL", "BE", "DE", "AT", "GB"],
      ageMin: 25,
      ageMax: 65,
      placements: ["Instagram Reels", "Instagram Stories", "Facebook Reels", "Facebook Stories"],
      dailyEur: 8,
      days: 21,
      capEur: 168,
      ok: true,
      blocked: null,
    });
    expect(p.campaign.capEur).toBe(APPROVED_TOTAL_EUR);
  });

  it("falls back to the mix videos from the library, and names what is missing", () => {
    const p = buildAdsPreview({ settings: {}, library: lib, setup: { status: "idle", ads: {} } });
    expect(p.source).toBe("library");
    expect(p.ads.map((a) => a.name)).toEqual(["rg39-hallstatt", "rg40-garda"]);
    expect(p.ads[0].primaryText).toBe("Hallstatt gem");
    expect(p.missing).toEqual(["RoamGem 41", "RoamGem 42", "RoamGem 43"]);
  });

  it("is hidden while the running ads are the chosen ones, and shown again when the choice changed", () => {
    const running = { status: "active", ads: { "story-hallstatt": "1", "story-tolls": "2" } };
    expect(buildAdsPreview({ settings: { videos: chosen }, library: [], setup: running }).show).toBe(false);
    const changed = buildAdsPreview({ settings: { videos: [chosen[0]] }, library: [], setup: running });
    expect(changed.changed).toBe(true);
    expect(changed.show).toBe(true);
    expect(buildAdsPreview({ settings: { videos: chosen }, library: [], setup: { ...running, status: "paused" } }).show).toBe(true);
  });

  it("reports a budget above what Jarne approved instead of showing it as the plan", () => {
    const p = buildAdsPreview({ settings: { dailyEur: 10, days: 21, videos: chosen }, library: [], setup: null });
    expect(p.campaign.ok).toBe(false);
    expect(p.campaign.blocked).toMatch(/meer dan Jarne goedkeurde/);
    expect(p.campaign.dailyEur).toBe(10);
    expect(p.campaign.capEur).toBe(210);
  });
});

const state = {
  status: "ok",
  checkedAt: "2026-12-28T13:17:00Z",
  settings: { dailyEur: 8, days: 21 },
  totalBudgetEur: 168,
  day: 4,
  spendEur: 30.5,
  todayEur: 6.2,
  impressions: 9000,
  linkClicks: 80,
  ctrPct: 0.89,
  cpcEur: 0.38,
  results: { visits: 70, trips: 10, signups: 2, purchases: 1, revenueCents: 499 },
  costPerTripEur: 3.05,
  ads: [
    { id: "1", name: "story-hallstatt", adsetId: "S", adsetName: "set", spendEur: 20, impressions: 6000, linkClicks: 60, ctrPct: 1, cpcEur: 0.33, trips: 9, signups: 2, purchases: 1, visits: 50, revenueCents: 499, costPerTripEur: 2.22, status: "ACTIVE" },
    { id: "2", name: "story-tolls", adsetId: "S", adsetName: "set", spendEur: 10.5, impressions: 3000, linkClicks: 20, ctrPct: 0.5, cpcEur: 0.53, trips: 1, signups: 0, purchases: 0, visits: 20, revenueCents: 0, costPerTripEur: 10.5, status: "PAUSED" },
  ],
  days: [
    { date: "2026-12-25", spendEur: 8, linkClicks: 20 },
    { date: "2026-12-26", spendEur: 8.3, linkClicks: 22 },
    { date: "2026-12-27", spendEur: 8, linkClicks: 18 },
    { date: "2026-12-28", spendEur: 6.2, linkClicks: 20 },
  ],
  findings: [],
  setup: { status: "active", ads: { "story-hallstatt": "1", "story-tolls": "2" }, paused: [{ at: "2026-12-27T08:17:00Z", level: "ad", id: "2", reason: "Link-CTR 0,50% na €10" }] },
};
const now = new Date("2026-12-28T14:00:00Z");

describe("runModel (Hoe het loopt)", () => {
  it("gives today and total spend against the cap, the funnel, cost per trip and the Prague time", () => {
    const m = runModel(state, now);
    expect(m.running).toBe(true);
    expect(m.spend).toEqual({ today: "€6,20", total: "€30,50", cap: "€168,00", pct: 18, daily: "€8,00" });
    expect(m.fresh).toBe("bijgewerkt om 14:17");
    expect(m.kpis.map((k: string[]) => k[0])).toEqual(["Vandaag", "Totaal", "Vertoningen", "Link-kliks", "CTR", "CPC"]);
    expect(m.kpis[3][1]).toBe("80");
    expect(m.kpis[4][1]).toBe("0,89%");
    expect(m.funnel).toEqual([
      { label: "Bezoeken", value: "70" },
      { label: "Trips", value: "10" },
      { label: "Aanmeldingen", value: "2" },
      { label: "Aankopen", value: "1" },
    ]);
    expect(m.costPerTrip).toBe("€3,05");
  });

  it("marks each ad as actief or zelf uitgezet with the Brain's reason", () => {
    const m = runModel(state, now);
    expect(m.ads[0]).toMatchObject({ name: "story-hallstatt", spend: "€20,00", clicks: "60", ctr: "1%", cpc: "€0,33", trips: "9", perTrip: "€2,22", status: "actief", off: false });
    expect(m.ads[1]).toMatchObject({ name: "story-tolls", status: "zelf uitgezet: Link-CTR 0,50% na €10", off: true });
  });

  it("is not running without numbers (waiting state)", () => {
    expect(runModel({ status: "waiting", setup: { status: "idle" } }, now).running).toBe(false);
    expect(runModel(null, now).running).toBe(false);
  });
});

describe("dayChartModel", () => {
  it("scales spend and clicks per day, and says when clicks per day are not known", () => {
    const c = dayChartModel(state.days);
    expect(c.bars).toHaveLength(4);
    expect(c.bars[1]).toMatchObject({ date: "26/12", spend: 8.3, clicks: 22 });
    expect(c.maxSpend).toBeGreaterThanOrEqual(8.3);
    expect(c.maxClicks).toBeGreaterThanOrEqual(22);
    expect(c.hasClicks).toBe(true);
    expect(dayChartModel([{ date: "2026-12-25", spendEur: 8 }]).hasClicks).toBe(false);
    expect(dayChartModel([]).bars).toEqual([]);
  });
});

describe("Vandaag line", () => {
  it("shows today's spend, clicks and trips while the test runs", () => {
    const d = { routify: { ads: state } };
    expect(adsTodayLine(d)).toEqual({ label: "RoamGem-reclame", line: "€6,20 vandaag · 80 kliks en 10 trips sinds de start (€30,50 van €168,00)", section: "routify", target: "routify-ads" });
  });
  it("is absent before the test runs", () => {
    expect(adsTodayLine({ routify: { ads: { status: "waiting", setup: { status: "idle" } } } })).toBeNull();
    expect(adsTodayLine({})).toBeNull();
  });
});
