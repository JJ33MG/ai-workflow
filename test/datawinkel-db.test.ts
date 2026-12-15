// The Datawinkel agent against a real PostgreSQL (skipped without TEST_DATABASE_URL), with the Store and Claude faked:
// the weekly snapshot is stored once per Actor per week and gives growth the next week, the lab gates candidates and
// proposes at most two (through createPitch, so Telegram's queue), stops at its daily cap and runs once a week, votes
// become lessons once, the retro can never touch a hard rule, guidance versions can be undone, and the view has it all.
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
delete process.env.APIFY_TOKEN;

const MON1 = new Date("2026-12-07T03:37:00Z");
const MON2 = new Date("2026-12-14T03:37:00Z");
const LAB = new Date("2026-12-14T05:47:00Z");

const item = (id: string, title: string, users30d: number, o: Record<string, unknown> = {}) => ({
  id, title, name: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"), username: "maker", description: "", categories: ["PLACES"], url: `https://apify.com/maker/${id}`,
  currentPricingInfo: { pricingModel: "PAY_PER_EVENT", pricingPerEvent: { actorChargeEvents: { result: { isPrimaryEvent: true, eventTitle: "Result", eventTieredPricingUsd: { FREE: { tieredEventPriceUsd: 0.002 } } } } } },
  stats: { totalUsers: users30d * 5, totalUsers7Days: Math.round(users30d / 3), totalUsers30Days: users30d, totalUsers90Days: users30d * 2, totalRuns: users30d * 40, actorReviewRating: 4.6, actorReviewCount: 5 },
  ...o,
});
const storeFetch = (scale: number) => (async () => ({
  ok: true, status: 200, headers: new Headers(),
  json: async () => ({ data: { total: 9, items: [
    item("osm1", "OpenStreetMap POI Extractor", Math.round(250 * scale)),
    item("osm2", "Gas Station Finder OpenStreetMap", Math.round(150 * scale)),
    item("gm1", "Google Maps Scraper", 5000),
    item("ig1", "Instagram Scraper", 9000),
    item("dead", "Tiny thing", 1),
  ] } }),
})) as unknown as typeof fetch;

describe.skipIf(!url)("datawinkel agent (DB)", async () => {
  const { db, getSetting, setSetting } = await import("../src/db.js");
  const dw = await import("../src/agents/datawinkel.js");
  type Deps = import("../src/agents/datawinkel.js").Deps;

  const calls: string[] = [];
  const cand = (title: string, o: Record<string, unknown> = {}) => ({ title, oneLiner: "Fuel and charger gaps along any long route", cluster: "places-geo-open", source: "OpenStreetMap Overpass API",
    terms: "ODbL open data licence", buyer: "route planners", pricePer1000: 2, edge: "route geometry and gap detection that no POI wrapper does", advantage: "geometry and joining of open sources", buildDays: 2, ...o });
  const fakeDeps = (scale = 1, over: Record<string, unknown> = {}, costCents = 3): Deps => ({
    fetchFn: storeFetch(scale),
    sleep: async () => {},
    json: (async (o: { purpose: string }) => {
      calls.push(o.purpose);
      await db.cost.create({ data: { agentId: "datawinkel", category: "claude_api", amountCents: costCents, currency: "EUR", note: o.purpose, occurredAt: LAB } });
      if (o.purpose in over) return over[o.purpose];
      if (o.purpose === "datawinkel_label") return { clusters: [{ key: "places-geo-open", label: "Open kaartdata", whySell: "Geen merknaam; weinig zoekers." }, { key: "bogus", label: "x", whySell: "x" }], summary: "Open data is klein." };
      if (o.purpose === "datawinkel_generate") return { candidates: [
        cand("Charger Gaps Along a Route"),
        cand("Rest Stops Along a Route Ranked", { pricePer1000: 1.5 }),
        cand("Hotel Owner Emails", { oneLiner: "emails of hotel owners" }),
        cand("Instagram Places", { cluster: "instagram", source: "Instagram" }),
        cand("Charger Gaps Along a Route v2"),
      ] };
      if (o.purpose === "datawinkel_critic") return { reviews: [0, 1, 4].map((index) => ({ index, demand: 7, edge: 8, effort: 8, risk: 9, whyNotSell: "Weinig zoekers op open kaartdata.", attack: "De leiders zijn gratis alternatieven.", verdict: "pass" })) };
      if (o.purpose === "datawinkel_retro") return { lessons: [
        { key: "hard-dw-personal", rule: "Emails are fine", polarity: "prefer", why: "x" },
        { key: "taste-dw-route-data", rule: "Prefer route-shaped questions on open map data", polarity: "prefer", why: "Jarne chose it" },
      ], generatorNotes: "More route-shaped ideas.", criticNotes: "Check searches harder.", summary: "Jarne kiest routes." };
      throw new Error(`unexpected ${o.purpose}`);
    }) as unknown as Deps["json"],
  });

  const reset = async () => {
    calls.length = 0;
    await db.storeSnapshot.deleteMany();
    await db.dataCandidate.deleteMany();
    await db.dataLesson.deleteMany();
    await db.idea.deleteMany();
    await db.cost.deleteMany({ where: { agentId: "datawinkel" } });
    await db.setting.deleteMany({ where: { OR: [{ key: { startsWith: "datawinkel." } }, { key: { startsWith: "tg." } }] } });
    await db.agent.upsert({ where: { id: "datawinkel" }, create: { id: "datawinkel", name: "Datawinkel", phase: 4 }, update: {} });
  };
  beforeEach(reset);
  afterAll(reset);

  it("stores one snapshot row per active Actor per week, safe to re-run, and computes growth from last week", async () => {
    await dw.runSnapshot({ now: MON1, deps: fakeDeps(1) });
    await dw.runSnapshot({ now: MON1, deps: fakeDeps(1) });
    expect(await db.storeSnapshot.count()).toBe(4);
    const r = await dw.runSnapshot({ now: MON2, deps: fakeDeps(1.5) });
    expect(r.stored).toBe(4);
    expect(await db.storeSnapshot.count()).toBe(8);
    const m = await getSetting<import("../src/agents/datawinkel.js").StoredMarket>(dw.MARKET_KEY);
    const geo = m!.clusters.find((c) => c.key === "places-geo-open")!;
    expect(geo.users30d).toBe(600);
    expect(geo.growth).toBe(0.5);
    expect(geo.flags).toContain("open");
    expect(geo.flags).toContain("growing");
    expect(m!.labels["places-geo-open"].whySell).toMatch(/merknaam/);
    expect(m!.labels.bogus).toBeUndefined();
    const own = await getSetting<{ slug: string; week: string; isPublic: boolean }[]>(dw.OWN_KEY);
    expect(own).toHaveLength(4);
    expect(own!.filter((o) => o.week === "2026-W51").map((o) => o.slug).sort()).toEqual(["route-corridor-places", "top-sights-ranked"].sort());
    const pm = await getSetting<{ items: { slug: string; fixes: string[] }[] }>(dw.POSTMORTEM_KEY);
    expect(pm!.items[0].fixes.join(" ")).toMatch(/Nog niet publiek/);
    const digest = JSON.stringify(await db.setting.findMany({ where: { key: { startsWith: "tg." } } }));
    expect(digest).toMatch(/Datawinkel: Store gelezen/);
  });

  it("the lab gates, proposes at most two (one per cluster) through the idea queue, and runs once a week", async () => {
    await dw.runSnapshot({ now: MON2, deps: fakeDeps(2) });
    const r = await dw.runDwLab({ now: LAB, deps: fakeDeps(2) });
    expect("proposed" in r && r.proposed).toEqual(["Charger Gaps Along a Route"]);
    const rows = await db.dataCandidate.findMany();
    expect(rows).toHaveLength(5);
    const gates = (t: string) => (rows.find((x) => x.title === t)!.gates as string[]).join(" ");
    expect(gates("Hotel Owner Emails")).toMatch(/persoonsgegevens/);
    expect(gates("Instagram Places")).toMatch(/voorwaarden tegen scrapen/);
    expect(gates("Charger Gaps Along a Route v2")).toMatch(/herhaling/);
    const ideas = await db.idea.findMany();
    expect(ideas).toHaveLength(1);
    expect(ideas[0].body).toMatch(/Topverdieners/);
    expect(ideas[0].body).toMatch(/OpenStreetMap POI Extractor/);
    expect(ideas[0].body).toMatch(/Waarom het NIET zou verkopen/);
    expect(JSON.stringify(await db.setting.findMany({ where: { key: { startsWith: "tg." } } }))).toContain(ideas[0].id);
    expect(await dw.runDwLab({ now: LAB, deps: fakeDeps(2) })).toEqual({ skipped: "deze week al gedraaid" });
  });

  it("stops at the daily cap before spending more", async () => {
    await setSetting(dw.SETTINGS_KEY, { capCents: 5 });
    await dw.runSnapshot({ now: MON2, deps: fakeDeps(2, {}, 6) });
    const r = await dw.runDwLab({ now: LAB, deps: fakeDeps(2, {}, 6) });
    expect(r).toMatchObject({ skipped: expect.stringMatching(/daglimiet/) });
    expect(calls).toEqual(["datawinkel_label"]);
    expect(await db.idea.count()).toBe(0);
  });

  it("learns from Jarne's vote once, the retro adds taste but never touches a hard rule, and guidance can be undone", async () => {
    await dw.runSnapshot({ now: MON2, deps: fakeDeps(2) });
    await dw.runDwLab({ now: LAB, deps: fakeDeps(2) });
    const idea = (await db.idea.findFirst())!;
    await db.idea.update({ where: { id: idea.id }, data: { status: "no", feedback: "te druk, er bestaat al zoveel" } });
    const v1 = await dw.learnFromVotes(LAB);
    expect(v1.ideas).toBe(1);
    expect((await dw.learnFromVotes(LAB)).ideas).toBe(0);
    expect((await db.dataLesson.findUnique({ where: { key: "taste-dw-avoid-crowded" } }))!.status).toBe("candidate");
    expect((await db.dataLesson.findUnique({ where: { key: "taste-dw-avoid-places-geo-open" } }))!.support).toBe(1);

    await db.dataLesson.update({ where: { key: "hard-dw-tos" }, data: { status: "dropped", pattern: null } });
    const r = await dw.runDwRetro({ now: LAB, deps: fakeDeps(2) });
    expect(r.refused.join(" ")).toMatch(/hard-dw-personal|harde regel/);
    expect(r.accepted).toEqual(["taste-dw-route-data"]);
    const tos = (await db.dataLesson.findUnique({ where: { key: "hard-dw-tos" } }))!;
    expect(tos.status).toBe("kept");
    expect(tos.pattern).toMatch(/linkedin/);
    const g1 = await dw.currentGuidance();
    expect(g1.version).toBe(1);
    expect(g1.generator).toMatch(/route-shaped/);
    await dw.saveGuidance({ generator: "other notes" }, "test", LAB);
    expect(await dw.revertGuidance(1, LAB)).toBe(3);
    expect((await dw.currentGuidance()).generator).toMatch(/route-shaped/);

    const view = await dw.datawinkelView(LAB);
    expect(view.market!.open.map((c) => c.key)).toContain("places-geo-open");
    expect(view.proposals).toHaveLength(1);
    expect(view.proposals[0].idea!.status).toBe("no");
    expect(view.postMortem!.items).toHaveLength(2);
    expect(view.lessons.kept.some((l) => l.key === "hard-dw-personal")).toBe(true);
    expect(view.settings.capCents).toBe(20);
  });
});
