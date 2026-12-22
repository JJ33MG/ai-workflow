// The Marketing & SEO blocks on the dashboard, rendered with a tiny stand-in DOM from the real server views (skipped
// without TEST_DATABASE_URL): one block per strategist from the API list (a new business would appear the same way), each
// with its strategy, the SEO check, proposals with buttons and the learning block, in Dutch, without "undefined" or "NaN".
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

describe.skipIf(!url)("marketing & SEO blocks on the dashboard", async () => {
  const g = globalThis as Record<string, unknown>;
  const { db } = await import("../src/db.js");
  const M = await import("../src/agents/siteMarketing.js");
  const { loopAgent, loopView } = await import("../src/lib/learningLoop.js");
  type Deps = import("../src/lib/learningLoop.js").LoopDeps;
  const ids = M.SITES.map((s) => s.agentId);
  const reset = async () => {
    for (const m of [db.learnEvidence, db.learnExperiment, db.learnLesson, db.learnMetric, db.learnDoc] as unknown as { deleteMany: (a: unknown) => Promise<unknown> }[]) await m.deleteMany({ where: { agentId: { in: ids } } });
    await db.setting.deleteMany({ where: { key: { startsWith: "mkt." } } });
    await db.approval.deleteMany({ where: { agentId: { in: ids } } });
  };
  afterAll(async () => { await reset(); delete g.window; delete g.document; delete g.Node; });

  it("shows one block per business with strategy, SEO check, proposals and the learning block", async () => {
    await reset();
    for (const id of ids) await db.agent.upsert({ where: { id }, create: { id, name: id, phase: 5 }, update: {} });
    const now = new Date();
    const CE = M.SITES.find((s) => s.businessId === "crash-explainer")!;
    const page = `<html lang="en"><head><title>Crash Explainer · Illustrative accident animations</title></head><body><h1>x</h1><a href="#order">o</a></body></html>`;
    const fetchFn = (async (u: string) => (u === "https://crashexplainer.com/" ? new Response(page) : new Response("no", { status: 404 }))) as unknown as typeof fetch;
    const deps: Deps = {
      research: (async () => ({ text: "", sources: [] })) as unknown as Deps["research"],
      json: (async (o: { purpose: string }) => {
        if (o.purpose.endsWith("_strategy")) return { summary: "Gevonden worden op accident animation.", buyers: [{ who: "Injury firms", need: "demo", where: "Google" }], positioning: "Illustratief.", channels: [{ name: "SEO", rank: 1, why: "zoekvraag", kpi: "seo_score" }], seo: { targetQueries: ["accident reconstruction animation"], pageIdeas: ["Rear-end"], technical: ["sitemap"] }, nextSteps: ["x"], openQuestions: [], sources: [] };
        if (o.purpose.endsWith("_propose")) return { proposals: [{ kind: "meta-description", page: "https://crashexplainer.com/", current: "", proposed: "Illustrative crash animations for personal-injury firms: $390, delivered in 72 hours, from your case facts.", targetQuery: "accident animation for lawyers", why: "Geen beschrijving.", metric: "seo_basics_ok_pct", size: "small", evidenceUrls: [], lessonKey: "taste-d", lessonRule: "r" }] };
        if (o.purpose.endsWith("_critic")) return { reviews: [{ index: 0, attack: "Goed.", score: 8, verdict: "pass" }] };
        throw new Error(o.purpose);
      }) as unknown as Deps["json"],
    };
    await M.runSiteDaily(CE, { now, deps, fetchFn });
    await M.runSitePropose(CE, { now, deps });
    const views: Record<string, unknown> = { "/api/marketing/sites": JSON.parse(JSON.stringify({ sites: await M.sitesList(now) })) };
    for (const s of M.SITES) {
      views[`/api/marketing/sites/${s.agentId}`] = JSON.parse(JSON.stringify(await M.siteView(s, now)));
      views[`/api/learning/${s.agentId}`] = JSON.parse(JSON.stringify(await loopView(loopAgent(s.agentId)!, now)));
    }
    g.Node = FakeNode;
    g.document = { createElement: (t: string) => new FakeNode(t), createTextNode: (t: string) => new FakeNode("#text", t), createElementNS: (_n: string, t: string) => new FakeNode(t), getElementById: () => null };
    g.window = { AGENCY_PREVIEW: { api: async (path: string) => views[path] ?? {} } };
    // @ts-expect-error plain JS module without types
    const { renderMarketing } = await import("../src/dashboard/js/marketing.js");
    const box = new FakeNode("div");
    await renderMarketing(box);
    expect(box.children.length).toBe(1 + M.SITES.length); // overview table + one block per business
    const text = box.textContent;
    for (const s of ["Marketing & SEO: Crash Explainer", "Marketing & SEO: RoamGem", "Marketing & SEO: Datawinkel (Apify Store)", "Marketingstrategie (versie 1",
      "Gevonden worden op accident animation.", "accident reconstruction animation", "SEO-check", "geen sitemap", "Voorstellen (1 open)", "in de wachtrij", "mag zonder jou na controle",
      "Marketing & SEO Crash Explainer: leert elke dag", "Scorebord", "Nog geen strategie"]) expect(text, s).toContain(s);
    expect(text).not.toMatch(/undefined|NaN|mislukt|\[object/);
    expect(text).not.toMatch(/wacht op jou|Ik stel Jarne voor/); // 22 Dec: a visible site text no longer waits for Jarne

    const own = new FakeNode("div");
    await renderMarketing(own, "crash-explainer");
    expect(own.children.length).toBe(1);
  });
});
