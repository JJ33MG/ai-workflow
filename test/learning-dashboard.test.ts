// The learning blocks on the dashboard (Every agent learns, 15 Dec) rendered with a tiny stand-in DOM from the real server
// view (skipped without TEST_DATABASE_URL): the YouTube coaches as one block per channel from the API list, each with cost,
// scoreboard, the paper study and lessons, in Dutch, without "undefined" or "NaN".
import { afterAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

class FakeNode {
  children: FakeNode[] = [];
  attrs: Record<string, string> = {};
  className = "";
  constructor(public tag: string, public text = "") {}
  append(...xs: FakeNode[]) { this.children.push(...xs); }
  replaceChildren(...xs: FakeNode[]) { this.children = xs; }
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  addEventListener() {}
  get textContent(): string { return this.text + this.children.map((c) => c.textContent).join(" "); }
}

describe.skipIf(!url)("learning blocks on the dashboard", async () => {
  const g = globalThis as Record<string, unknown>;
  const { db, setSetting } = await import("../src/db.js");
  const yc = await import("../src/agents/youtubeCoach.js");
  const { COACH_CHANNELS } = await import("../src/lib/youtubeCoach.js");
  const { loopAgent, loopAgents, loopView } = await import("../src/lib/learningLoop.js");
  type Deps = import("../src/lib/learningLoop.js").LoopDeps;
  const ids = COACH_CHANNELS.map((c) => c.agentId);
  const reset = async () => {
    for (const m of [db.learnEvidence, db.learnExperiment, db.learnLesson, db.learnMetric, db.learnDoc] as unknown as { deleteMany: (a: unknown) => Promise<unknown> }[]) await m.deleteMany({ where: { agentId: { in: ids } } });
    await db.setting.deleteMany({ where: { key: "youtube.stats" } });
  };
  afterAll(async () => { await reset(); delete g.window; delete g.document; delete g.Node; });

  it("shows one block per YouTube channel with scoreboard and paper study", async () => {
    await reset();
    const now = new Date();
    const vids = [...Array(8)].map((_, i) => ({ id: `v${i}`, title: i < 4 ? `What if number ${i}?` : `Plain fact ${i}`, views: i < 4 ? 1000 + i : 100 + i, publishedAt: new Date(now.getTime() - (4 + i) * 86_400_000).toISOString(), privacy: "public", seconds: 30 + i, day: 5, avgPercent: 60 }));
    await setSetting("youtube.stats", { channels: [{ business: "whatif", title: "What If", subscribers: 10, list: vids }] });
    const none: Deps = { json: (async () => { throw new Error("no model in this test"); }) as unknown as Deps["json"], research: (async () => ({ text: "", sources: [] })) as unknown as Deps["research"] };
    for (const id of ids) await db.agent.upsert({ where: { id }, create: { id, name: id, phase: 5 }, update: {} });
    await yc.runCoachDaily(COACH_CHANNELS[0], { now, deps: none });
    const views: Record<string, unknown> = {};
    for (const id of ids) views[`/api/learning/${id}`] = JSON.parse(JSON.stringify(await loopView(loopAgent(id)!, now)));
    const list = { agents: loopAgents().map((a) => ({ id: a.id, name: a.name, businessId: a.businessId, spentTodayCents: 0 })) };
    g.Node = FakeNode;
    g.document = { createElement: (t: string) => new FakeNode(t), createTextNode: (t: string) => new FakeNode("#text", t), createElementNS: (_n: string, t: string) => new FakeNode(t), getElementById: () => null };
    g.window = { AGENCY_PREVIEW: { api: async (path: string) => (path === "/api/learning" ? list : views[path] ?? {}) } };
    // @ts-expect-error plain JS module without types
    const { renderLearningGroup } = await import("../src/dashboard/js/learning.js");
    const box = new FakeNode("div");
    await renderLearningGroup("yt-", box);
    expect(box.children).toHaveLength(3);
    const text = box.textContent;
    for (const s of ["What If-coach: leert elke dag", "The Sticks-coach: leert elke dag", "RoamGem YouTube-coach: leert elke dag", "Scorebord", "Abonnees",
      "Papierstudie op eigen cijfers", "Titel als vraag?", "vraag wint", "Behouden", "Geen gekochte views", "geeft niets uit en post niets zelf"]) expect(text).toContain(s);
    expect(text).not.toMatch(/undefined|NaN|mislukt/);
  });
});
