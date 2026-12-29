// The second brain on a real database: what agents learned, tested or decided reaches the other agents of the business.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("second brain data", async () => {
  const { db } = await import("../src/db.js");
  const L = await import("../src/lib/learningLoop.js");
  const { breinAsk, breinText, breinState, resetBrein } = await import("../src/lib/breinData.js");
  const { resetJarneCorpus } = await import("../src/lib/jarneSaid.js");
  const A = "zz-brein-a", B = "zz-brein-b";
  const now = new Date();
  const wipe = async () => {
    await db.learnLesson.deleteMany({ where: { agentId: { in: [A, B] } } });
    await db.learnExperiment.deleteMany({ where: { agentId: { in: [A, B] } } });
    await db.councilThread.deleteMany({ where: { topic: { startsWith: "zz-brein" } } });
    await db.breinNote.deleteMany({ where: { text: { startsWith: "zz-brein" } } });
  };
  beforeAll(async () => {
    await wipe();
    for (const id of [A, B]) L.registerLoopAgent({ id, name: id, businessId: "whatif", about: "test", kpis: [], seeds: [] } as unknown as Parameters<typeof L.registerLoopAgent>[0]);
    await db.learnLesson.create({ data: { agentId: A, key: "taste-vulkaan", rule: "Vulkaanvragen werken beter dan maanvragen", kind: "taste", status: "kept", origin: "retro", keptAt: now } });
    await db.learnLesson.create({ data: { agentId: A, key: "taste-gok", rule: "Een gok zonder bewijs", kind: "taste", status: "candidate", origin: "retro" } });
    await db.learnExperiment.create({ data: { agentId: A, title: "Kortere titel vulkaan", hypothesis: "h", action: "a", metric: "views", status: "dropped", verdict: "geen verschil", measuredAt: now } });
    await db.councilThread.create({ data: { topic: "zz-brein langere vulkaanvideo", kind: "decision", participants: [A], pendingFor: [], audience: [], businessIds: ["whatif"], status: "decided", decidedAt: now,
      decision: { category: "none", summary: "Niet doen: te duur", reason: "te duur", outcome: { type: "niet-doen", reason: "te duur" } } } });
    await db.breinNote.create({ data: { text: "zz-brein meer vulkanen graag", businessId: "whatif", tags: [], links: [] } });
    resetBrein(); resetJarneCorpus();
  });
  afterAll(async () => { await wipe(); await db.$disconnect(); });

  it("gives a colleague the lesson, the finished test, the 'niet doen' and his thought; the agent itself only the rest", async () => {
    const other = (await breinText({ agentId: B, own: false })).moment;
    expect(other).toMatch(/\[les, bewezen\] Vulkaanvragen/);
    expect(other).toMatch(/\[test, niet gelukt\] Kortere titel vulkaan: geen verschil/);
    expect(other).toMatch(/\[besluit, niet doen\] zz-brein langere vulkaanvideo/);
    expect(other).toMatch(/zz-brein meer vulkanen graag/);
    expect(other).not.toMatch(/gok zonder bewijs/);
    expect((await breinText({ agentId: A, own: false })).moment).not.toMatch(/Vulkaanvragen/);
  });
  it("also just after midnight here, when the UTC day is still yesterday", async () => {
    const { breinFor } = await import("../src/lib/brein.js");
    const doc = { id: "x", source: "gedachte" as const, kind: "gedachte" as const, said: true, business: ["whatif"], date: "2026-12-30", quote: "meer vulkanen", link: "#brein" };
    expect(breinFor({ agentId: null, businessId: "whatif", now: new Date("2026-12-29T23:30:00Z"), items: [], docs: [doc] }).moment).toMatch(/meer vulkanen/);
  });
  it("reaches the generator and the critic of a loop agent", async () => {
    const g = await L.loopGuidance(B);
    expect(g.generator).toMatch(/WHAT JARNE DECIDED[\s\S]*no third slot/);
    expect(g.critic).toMatch(/WHAT JARNE DECIDED[\s\S]*goes against one of these rules/);
    expect(g.critic.length).toBeLessThan(g.generator.length);
  });
  it("finds them with a question, and an agent's lesson is never shown as his word", async () => {
    const a = await breinAsk("vulkaanvragen maanvragen", {});
    expect(a[0]).toMatchObject({ kind: "les", said: false, business: ["whatif"] });
    expect((await breinState()).docs.filter((d) => d.kind === "les" || d.kind === "test").every((d) => !d.said)).toBe(true);
  });
});
