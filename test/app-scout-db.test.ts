// App-verkenner against the database: free reading, one capped thought a day, silent unless every step holds.
import { beforeEach, describe, expect, it, vi } from "vitest";
const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("App-verkenner (database)", async () => {
  const { db, getSetting, setSetting } = await import("../src/db.js");
  const { APP_STATE_KEY, appScoutView, learn, readCharts, think, voteAppIdea } = await import("../src/agents/appScout.js");
  const now = new Date("2026-12-29T16:16:00Z");
  const entry = (i: number) => ({ "im:name": { label: `App ${i}` }, id: { attributes: { "im:id": String(i) } }, "im:releaseDate": { label: "2026-10-01T00:00:00-07:00" }, summary: { label: "x" } });
  const review = { "im:rating": { label: "1" }, title: { label: "Bad" }, content: { label: "It wants my email before I can see anything at all." } };
  const fake = (async (u: string) => Response.json(String(u).includes("customerreviews") ? { feed: { entry: [review] } } : { feed: { entry: [1, 2, 3, 4, 5, 6].map(entry) } })) as unknown as typeof fetch;
  const idea = { title: "Fridge Glance", pitch: "p", feature: "f", proofUrl: "https://apps.apple.com/us/app/id1", price: "€5", firstUsers: "x" };
  const good = { title: idea.title, oneFeature: 8, newWay: 8, showable: 8, valueFirst: 8, paid: 8, potential: 6, unconfirmed: ["Miljoenen mensen doen dit"], why: "w" };
  const model = (verdict: object) => vi.fn(async (o: { purpose: string }) => (o.purpose === "app_scout_ideas" ? { ideas: [idea] } : { verdicts: [verdict] })) as never;

  beforeEach(async () => { await db.setting.deleteMany({ where: { key: APP_STATE_KEY } }); await db.idea.deleteMany({ where: { origin: "app-scout" } }); await db.cost.deleteMany({ where: { agentId: "app-scout" } }); });

  it("reads for free, thinks once a day and pitches only what passes", async () => {
    const json = model(good);
    await readCharts({ fetch: fake, json, now });
    expect(json).not.toHaveBeenCalled();
    expect(await think({}, { fetch: fake, json, now })).toMatchObject({ made: 1, passed: 1, pitched: "Fridge Glance" });
    expect(await db.idea.count({ where: { origin: "app-scout", status: "new" } })).toBe(1);
    expect(await think({}, { fetch: fake, json, now })).toEqual({ skipped: "vandaag al nagedacht" });
    expect(json).toHaveBeenCalledTimes(2);
    expect((await appScoutView(now)).ideas[0].passed).toBe(true);
    // 29 Dec (Jarne: "er mogen nooit fouten gemaakt worden"): what the data does not show is named, never told as fact.
    expect((await db.idea.findFirstOrThrow({ where: { origin: "app-scout" } })).risks).toContain("Niet bevestigd: Miljoenen mensen doen dit");
  });
  it("stays silent when a step fails, and stops at the cap", async () => {
    const json = model({ ...good, newWay: 3 });
    await readCharts({ fetch: fake, json, now });
    await db.agent.upsert({ where: { id: "app-scout" }, update: {}, create: { id: "app-scout", name: "App-verkenner", phase: 1 } });
    const cost = await db.cost.create({ data: { agentId: "app-scout", category: "claude_api", amountCents: 5, currency: "EUR", occurredAt: now } });
    expect(await think({}, { fetch: fake, json, now })).toEqual({ skipped: "daglimiet bereikt" });
    await db.cost.delete({ where: { id: cost.id } });
    expect(await think({}, { fetch: fake, json, now })).toMatchObject({ passed: 0, pitched: null });
    expect(await db.idea.count({ where: { origin: "app-scout" } })).toBe(0);
  });
  it("does not stop at a weak first try: the critic's words go into one second round, still under the cap", async () => {
    const better = { ...idea, title: "Second Try" };
    const prompts: string[] = [];
    const json = vi.fn(async (o: { purpose: string; prompt: string }) => {
      prompts.push(o.prompt);
      const second = prompts.length > 2;
      return o.purpose === "app_scout_ideas" ? { ideas: [second ? better : idea] } : { verdicts: [second ? { ...good, title: better.title } : { ...good, newWay: 2, why: "Bestaat al" }] };
    }) as never;
    await readCharts({ fetch: fake, json, now });
    expect(await think({}, { fetch: fake, json, now })).toMatchObject({ made: 2, passed: 1, pitched: "Second Try" });
    expect(prompts).toHaveLength(4);
    expect(prompts[2]).toContain("Bestaat al");
    // the next day starts from why the earlier ones fell
    const { memoryForModel } = await import("../src/lib/appScout.js");
    expect(memoryForModel((await db.setting.findUniqueOrThrow({ where: { key: APP_STATE_KEY } })).value as never)).toContain("Bestaat al");
  });
  it("remembers a vote with its reason and rewrites its lessons from it", async () => {
    await readCharts({ fetch: fake, json: model(good), now });
    await think({}, { fetch: fake, json: model(good), now });
    await expect(voteAppIdea("Nope", "goed", "")).rejects.toThrow(/staat er niet/);
    await voteAppIdea("Fridge Glance", "slecht", "bestaat al honderd keer");
    const json = vi.fn(async (o: { prompt: string }) => { expect(o.prompt).toContain("bestaat al honderd keer"); return { lessons: ["Only what is new"] }; });
    expect(await learn({ fetch: fake, json: json as never, now })).toEqual({ lessons: 1 });
    expect((await appScoutView(now)).lessons).toEqual(["Only what is new"]);
  });
  it("a store that refuses is a failure with the old state kept", async () => {
    await setSetting(APP_STATE_KEY, { reads: 7, cursor: 0 });
    await expect(readCharts({ fetch: (async () => new Response("", { status: 403 })) as never, json: model(good), now })).rejects.toThrow(/403/);
    expect(await getSetting(APP_STATE_KEY)).toMatchObject({ reads: 7, lastError: "App Store: HTTP 403" });
  });
});
