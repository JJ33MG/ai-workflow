// What If-optimalisatie against a real PostgreSQL (skipped without TEST_DATABASE_URL), YouTube faked: the first run starts
// the upload-time rotation (tomorrow, with its experiment record, Jarne's slots today), measures views at 1/6/24/48 h
// from the snapshots, reads engagement and countries, records the KPI; a permission refusal keeps everything else going
// and says "relink"; a band with a clear winner settles, becomes a lesson once per week, and the planning uses it.
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const A = "yt-whatif";

describe.skipIf(!url)("What If-optimalisatie (DB)", async () => {
  const { db, getSetting, setSetting } = await import("../src/db.js");
  const W = await import("../src/agents/whatifOptimiser.js");
  const L = await import("../src/lib/whatifOptimiser.js");
  const { slotsNow } = await import("../src/agents/youtubeUpload.js");
  const { nextFreeSlot } = await import("../src/lib/postSlot.js");

  const reset = async () => {
    for (const m of [db.learnExperiment, db.learnLesson, db.learnMetric] as unknown as { deleteMany: (a: unknown) => Promise<unknown> }[]) await m.deleteMany({ where: { agentId: A } });
    await db.setting.deleteMany({ where: { key: { in: ["youtube.stats", "youtube.stats.snapshots", "video.library", L.ROTATION_KEY, L.OPTIMISER_KEY] } } });
    await db.agent.upsert({ where: { id: A }, create: { id: A, name: "What If-coach", phase: 5 }, update: {} });
  };
  beforeEach(reset);
  afterAll(reset);

  const api = (o: { fail?: string } = {}) => ({
    videoEngagement: async () => { if (o.fail) throw new Error(o.fail); return { rows: { v1: { views: 1000, engagedViews: 640, likes: 14, shares: 3, comments: 1, subscribersGained: 2 } }, engagedViews: true }; },
    channelCountries: async () => [{ country: "US", views: 600, share: 60 }, { country: "GB", views: 150, share: 15 }, { country: "DE", views: 100, share: 10 }, { country: "IN", views: 150, share: 15 }],
    videoCountries: async () => [{ country: "US", views: 550, share: 55 }, { country: "DE", views: 450, share: 45 }],
  });
  const deps = (o: { fail?: string } = {}) => ({ api: api(o) as never, access: async () => "token", captions: async () => null });

  it("first run: rotation from tomorrow with its experiment, milestones, engagement, countries, KPI; slots today unchanged", async () => {
    const NOW = new Date("2026-12-22T18:00:00Z"); // 19:00 Prague
    await setSetting("youtube.stats", { at: NOW.toISOString(), channels: [{ business: "whatif", title: "What If", list: [
      { id: "v1", title: "What if the Moon disappeared? #shorts", publishedAt: "2026-12-20T11:46:00Z", seconds: 64, views: 1200, privacy: "public", avgPercent: 80 },
      { id: "long", title: "Compilation", publishedAt: "2026-12-20T11:46:00Z", seconds: 900, views: 3, privacy: "public" },
    ] }] });
    await setSetting("youtube.stats.snapshots", [
      { at: "2026-12-20T12:41:00Z", views: { v1: 60 } }, { at: "2026-12-20T13:41:00Z", views: { v1: 120 } },
      { at: "2026-12-20T17:41:00Z", views: { v1: 500 } }, { at: "2026-12-21T11:41:00Z", views: { v1: 950 } },
      { at: "2026-12-22T10:41:00Z", views: { v1: 1150 } }, { at: "2026-12-22T12:41:00Z", views: { v1: 1170 } },
    ]);
    const r = await W.runWhatifOptimiser({ rotate: true, now: NOW, deps: deps() });
    expect(r).toMatchObject({ shorts: 1, with48h: 1, round: 1 });
    const rot = (await getSetting<import("../src/lib/whatifOptimiser.js").Rotation>(L.ROTATION_KEY))!;
    expect(rot.startedOn).toBe("2026-12-23");
    expect(rot.audienceNote).toMatch(/US 60%/);
    const exp = await db.learnExperiment.findUniqueOrThrow({ where: { id: rot.experimentId! } });
    expect(exp).toMatchObject({ agentId: A, status: "running", metric: "views_48h", lever: "upload_hour", autonomous: true });
    const st = (await getSetting<import("../src/agents/whatifOptimiser.js").OptimiserState>(L.OPTIMISER_KEY))!;
    expect(st.videos.v1.milestones).toMatchObject({ h1: 60, h6: 500, h24: 950 });
    expect(st.videos.v1.milestones.h48).toBe(1161);
    expect(st.videos.long).toBeUndefined(); // only Shorts
    expect(st.videos.v1.countries).toEqual({ US: 55, DE: 45 });
    expect(st.rows[0]).toMatchObject({ id: "v1", engagedPct: 64, region: { us: 55, eu: 45, other: 0 }, labels: { slot: "12:45", topic: "verdwijnt", length: "61-75 s" } });
    expect(st.analytics).toMatchObject({ ok: true, engagedViews: true });
    expect((await db.learnMetric.findFirstOrThrow({ where: { agentId: A, kpi: "views_48h" } })).value).toBe(1161);
    expect(st.brief?.noteLines[0]).toMatch(/^Test: /);
    // Planning (Jarne, 25 Dec: back to the old upload plan): the rotation is measured but no longer moves the slots.
    const { slots } = await slotsNow("whatif");
    expect(slots).toEqual([[12, 45], [17, 30]]);
    // Safe to re-run: no second round or experiment.
    await W.runWhatifOptimiser({ rotate: true, now: new Date(NOW.getTime() + 3600_000), deps: deps() });
    expect(await db.learnExperiment.count({ where: { agentId: A } })).toBe(1);
  });

  it("Jarne's fixed hours (25 Dec): no round starts, a running one is closed once and nothing says an hour test runs", async () => {
    const NOW = new Date("2026-12-28T20:00:00Z");
    await setSetting("youtube.stats", { at: NOW.toISOString(), channels: [{ business: "whatif", title: "What If", list: [{ id: "v1", title: "What if?", publishedAt: "2026-12-20T11:46:00Z", seconds: 60, views: 10, privacy: "public" }] }] });
    await W.runWhatifOptimiser({ rotate: true, now: NOW, deps: deps() });
    const id = (await getSetting<import("../src/lib/whatifOptimiser.js").Rotation>(L.ROTATION_KEY))!.experimentId!;
    expect(await W.runWhatifOptimiser({ now: NOW, deps: deps() })).toMatchObject({ round: null });
    expect(await db.learnExperiment.findUniqueOrThrow({ where: { id } })).toMatchObject({ status: "dropped", verdict: expect.stringMatching(/12:45 en 17:30/) });
    await W.runWhatifOptimiser({ now: NOW, deps: deps() });
    expect(await db.learnExperiment.count({ where: { agentId: A } })).toBe(1);
    expect((await W.optimiserView(NOW)).rotation).toBeNull();
    expect(await W.optimiserLines()).toMatch(/two fixed upload hours 12:45 and 17:30/);
  });

  it("a permission refusal: the rest still runs and the view says to relink once", async () => {
    const NOW = new Date("2026-12-22T18:00:00Z");
    await setSetting("youtube.stats", { at: NOW.toISOString(), channels: [{ business: "whatif", title: "What If", list: [{ id: "v1", title: "What if?", publishedAt: "2026-12-20T11:46:00Z", seconds: 60, views: 10, privacy: "public" }] }] });
    const r = await W.runWhatifOptimiser({ rotate: true, now: NOW, deps: deps({ fail: "YouTube Analytics 403: Request had insufficient authentication scopes." }) });
    expect("errors" in r && r.errors[0]).toMatch(/403/);
    const v = await W.optimiserView(NOW, true);
    expect(v.analytics).toMatchObject({ ok: false, relink: true });
    expect(v.rotation?.today).toEqual(["12:45", "17:30", "20:30"]);
  });

  it("a band with a clear winner settles, the planning uses it, and the lesson gets one vote per week", async () => {
    const NOW = new Date("2027-01-12T10:00:00Z");
    const rot = { round: 1, startedOn: "2026-12-23", bands: L.DEFAULT_BANDS, experimentId: null };
    await setSetting(L.ROTATION_KEY, rot);
    // Middag: 14:00 (13:00 UTC) six times ~1,600; 11:00 and 12:45 six times ~1,100.
    const list: Record<string, unknown>[] = [];
    const videos: Record<string, unknown> = {};
    const at = (d: number, utcMin: number) => new Date(Date.UTC(2026, 11, 24 + d, 0, utcMin)).toISOString();
    for (let i = 0; i < 6; i++) {
      for (const [slot, utcMin, views] of [["a", 13 * 60, 1600 + i], ["b", 10 * 60, 1100 + i], ["c", 11 * 60 + 45, 1090 + i]] as const) {
        const id = `${slot}${i}`;
        list.push({ id, title: "What if you never cut your hair?", publishedAt: at(i * 3, utcMin), seconds: 60, views, privacy: "public" });
        videos[id] = { title: "x", publishedAt: at(i * 3, utcMin), seconds: 60, milestones: { h48: views } };
      }
    }
    await setSetting("youtube.stats", { at: NOW.toISOString(), channels: [{ business: "whatif", title: "What If", list }] });
    await setSetting(L.OPTIMISER_KEY, { videos, signalled: {}, analysis: [], rows: [], audience: null, brief: null, analytics: { ok: true, engagedViews: null }, errors: [], at: NOW.toISOString() });
    const r = await W.runWhatifOptimiser({ rotate: true, now: NOW, deps: deps() });
    expect("winners" in r && r.winners).toContain("middag: 14:00");
    const after = (await getSetting<import("../src/lib/whatifOptimiser.js").Rotation>(L.ROTATION_KEY))!;
    expect(after.bands[0]).toMatchObject({ fixed: "14:00" });
    expect(L.slotsForDay(after, "2027-01-13")[0]).toEqual([14, 0]);
    const lesson = await db.learnLesson.findUniqueOrThrow({ where: { agentId_key: { agentId: A, key: "taste-whatif-slot-middag" } } });
    expect(lesson.support).toBe(1);
    await W.runWhatifOptimiser({ rotate: true, now: new Date(NOW.getTime() + 3600_000), deps: deps() });
    expect((await db.learnLesson.findUniqueOrThrow({ where: { agentId_key: { agentId: A, key: "taste-whatif-slot-middag" } } })).support).toBe(1);
  });
});
