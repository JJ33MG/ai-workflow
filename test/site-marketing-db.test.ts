// The marketing & SEO strategists against a real PostgreSQL (skipped without TEST_DATABASE_URL), network and Claude faked:
// the nightly SEO check records KPIs and keeps the audit as a version only when it changed, copies the business's own
// numbers, drafts a first strategy (not for RoamGem, whose strategy stays with roamgem-growth); proposals pass gates and
// the critic, small RoamGem texts are approved "after check" and the rest goes to Jarne as ONE approval; his tap approves
// the batch; the work block marks one done; the Sunday retro measures it and learns only once per week; the strategy is
// revised only when the critic passes it; the Store listing is read from the public API; the API serves it all.
import type { AddressInfo } from "node:net";
import express from "express";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const NOW = new Date("2026-12-16T01:03:00Z");
const DAY = 86_400_000;

const PAGE = (title: string, extra = "") => `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width"><title>${title}</title>
<meta name="description" content="Clear, illustrative 2D/3D animations of traffic crashes for personal-injury firms. Built only from your case facts.">
<link rel="canonical" href="https://crashexplainer.com/"><meta property="og:title" content="x"><script type="application/ld+json">{"@type":"Service"}</script></head>
<body><h1>Crash animations</h1><p>${"Illustrative animation for injury firms built from the facts of the case. ".repeat(15)}</p><a href="#order">Order</a>${extra}</body></html>`;

describe.skipIf(!url)("marketing & SEO strategists (DB)", async () => {
  const { db, setSetting, getSetting } = await import("../src/db.js");
  const M = await import("../src/agents/siteMarketing.js");
  const { decide } = await import("../src/lib/approvals.js");
  const { marketingRoutes } = await import("../src/marketingRoutes.js");
  const { learnSignals, saveDoc } = await import("../src/lib/learningLoop.js");
  type Deps = import("../src/lib/learningLoop.js").LoopDeps;
  const site = (b: string) => M.SITES.find((s) => s.businessId === b)!;
  const CE = site("crash-explainer"), RG = site("roadgem"), DW = site("apify-store");
  const IDS = [CE.agentId, RG.agentId, DW.agentId, "crash-explainer", "roamgem-growth"];

  const calls: string[] = [];
  const over: Record<string, unknown> = {};
  const deps = (at = NOW): Deps => ({
    research: (async (o: { agentId: string; purpose: string }) => {
      calls.push(o.purpose);
      await db.cost.create({ data: { agentId: o.agentId, category: "claude_api", amountCents: 1, currency: "EUR", note: o.purpose, occurredAt: at } });
      return { text: "Law firms search for accident reconstruction animation.", sources: [{ url: "https://example.org/legal-seo", title: "S" }] };
    }) as unknown as Deps["research"],
    json: (async (o: { agentId: string; purpose: string }) => {
      calls.push(o.purpose);
      await db.cost.create({ data: { agentId: o.agentId, category: "claude_api", amountCents: 1, currency: "EUR", note: o.purpose, occurredAt: at } });
      const key = Object.keys(over).find((k) => o.purpose.endsWith(k));
      if (key) return over[key];
      if (o.purpose.endsWith("_extract")) return { items: [{ url: "https://example.org/legal-seo", claim: "Firms search for accident reconstruction animation.", numbers: "1,000/mo", dated: "2026", topic: "seo" }] };
      if (o.purpose.endsWith("_strategy_critic")) return { attack: "Specifiek genoeg.", score: 7, verdict: "pass" };
      if (o.purpose.endsWith("_strategy")) return {
        summary: "Vindbaar worden op accident reconstruction animation.", buyers: [{ who: "US injury firms", need: "clear demo", where: "Google" }], positioning: "Illustratief, snel, $390.",
        channels: [{ name: "SEO", rank: 1, why: "zoekvraag bestaat", kpi: "seo_score" }], seo: { targetQueries: ["accident reconstruction animation"], pageIdeas: ["Rear-end crash animation"], technical: ["sitemap"] },
        nextSteps: ["sitemap toevoegen"], openQuestions: [], sources: ["https://example.org/legal-seo"],
      };
      if (o.purpose.endsWith("_critic")) return { reviews: [0, 1, 2, 3].map((index) => ({ index, attack: "Meetbaar.", score: 7, verdict: "pass" })) };
      if (o.purpose.endsWith("_retro")) return { lessons: [], generatorNotes: "g", criticNotes: "c", summary: "Titels werken." };
      throw new Error(`unexpected ${o.purpose}`);
    }) as unknown as Deps["json"],
  });

  const crashFetch = (async (u: string) => {
    const routes: Record<string, string> = {
      "https://crashexplainer.com/": PAGE("Crash Explainer · Illustrative accident animations", '<a href="/terms">t</a>'),
      "https://crashexplainer.com/terms": PAGE("Terms of service for Crash Explainer animations"),
    };
    return routes[u] ? new Response(routes[u], { status: 200 }) : new Response("no", { status: 404 });
  }) as unknown as typeof fetch;
  const roamFetch = (async (u: string) => {
    if (u === "https://roamgem.com/robots.txt") return new Response("User-agent: *\nSitemap: https://roamgem.com/sitemap.xml");
    if (u === "https://roamgem.com/sitemap.xml") return new Response("<urlset><url><loc>https://roamgem.com/</loc></url><url><loc>https://roamgem.com/costs</loc></url></urlset>");
    if (u === "https://roamgem.com/" || u === "https://roamgem.com/costs") return new Response(`<html><head><title>RoamGem</title></head><body><div id="root"></div></body></html>`);
    return new Response("no", { status: 404 });
  }) as unknown as typeof fetch;

  const reset = async () => {
    calls.length = 0;
    for (const k of Object.keys(over)) delete over[k];
    for (const m of [db.learnEvidence, db.learnExperiment, db.learnLesson, db.learnMetric, db.learnDoc] as unknown as { deleteMany: (a: unknown) => Promise<unknown> }[]) await m.deleteMany({ where: { agentId: { in: IDS } } });
    await db.cost.deleteMany({ where: { agentId: { in: IDS } } });
    await db.approval.deleteMany({ where: { agentId: { in: IDS } } });
    await db.setting.deleteMany({ where: { OR: [...IDS.map((id) => ({ key: { startsWith: `learn.${id}` } })), { key: { startsWith: "mkt." } }, { key: { startsWith: "tg." } }] } });
    for (const id of IDS) await db.agent.upsert({ where: { id }, create: { id, name: id, phase: 5 }, update: {} });
  };
  beforeEach(reset);
  afterAll(reset);

  it("daily: the site's SEO as KPIs and an audit version only when it changed, own numbers copied, a first strategy; stops at the cap", async () => {
    await db.learnMetric.create({ data: { agentId: "crash-explainer", kpi: "orders_30d", day: "2026-12-15", value: 2 } });
    const r = await M.runSiteDaily(CE, { now: NOW, deps: deps(), fetchFn: crashFetch });
    expect(r.checked).toBe(2);
    expect(r.auditVersion).toBe(1);
    expect(r.strategyVersion).toBe(1);
    expect(r.research.added).toBe(1);
    const m = Object.fromEntries((await db.learnMetric.findMany({ where: { agentId: CE.agentId } })).map((x) => [x.kpi, x.value]));
    expect(m.seo_score).toBeGreaterThan(50);
    expect(m.seo_site_issues).toBe(2); // no robots.txt, no sitemap
    expect(m.orders_30d).toBe(2);
    const audit = await db.learnDoc.findFirstOrThrow({ where: { agentId: CE.agentId, kind: "seo" } });
    expect((audit.body as { summary: { siteIssues: { code: string }[] } }).summary.siteIssues.map((i) => i.code)).toEqual(["robots-missing", "sitemap-missing"]);
    const strat = await db.learnDoc.findFirstOrThrow({ where: { agentId: CE.agentId, kind: "strategy" } });
    expect((strat.body as { sources: string[] }).sources).toEqual(["https://example.org/legal-seo"]);
    expect(await db.learnLesson.count({ where: { agentId: CE.agentId, key: "hard-mkt-crash-illustrative" } })).toBe(1);

    const again = await M.runSiteDaily(CE, { now: NOW, deps: deps(), fetchFn: crashFetch });
    expect(again.auditVersion).toBeNull();
    expect(again.strategyVersion).toBeNull();
    expect(await db.learnDoc.count({ where: { agentId: CE.agentId, kind: "seo" } })).toBe(1);

    await db.cost.create({ data: { agentId: CE.agentId, category: "claude_api", amountCents: 30, currency: "EUR", note: "x", occurredAt: NOW } });
    calls.length = 0;
    const capped = await M.runSiteDaily(CE, { now: NOW, deps: deps(), fetchFn: crashFetch });
    expect(calls).toEqual([]);
    expect(capped.recorded).toBeGreaterThan(0); // the free SEO check still counts
  });

  // Jarne, 21 Dec ("minstens 2-3 keer per dag"): mkt_check at 11 and 17 runs the free part only: no model, no research.
  it("the day check: the SEO KPIs and the audit again, no model call, and the time it ran on the view", async () => {
    calls.length = 0;
    const r = await M.runSiteCheck(CE, { now: NOW, fetchFn: crashFetch });
    expect(calls).toEqual([]);
    expect(r.auditVersion).toBe(1);
    expect(r.recorded).toBeGreaterThan(0);
    const later = new Date(NOW.getTime() + 6 * 3_600_000);
    const again = await M.runSiteCheck(CE, { now: later, fetchFn: crashFetch });
    expect(again.auditVersion).toBeNull(); // unchanged: no new version
    const v = await M.siteView(CE, later);
    expect(v.checkedAt).toBe(later.toISOString());
    expect(v.audit?.version).toBe(1);
    expect(calls).toEqual([]);
  });

  it("RoamGem: no own strategy (roamgem-growth keeps it); proposals: small texts after check, the rest as one approval; Jarne's tap; queue; done", async () => {
    await saveDoc("roamgem-growth", "strategy", { summary: "Groei via Shorts en SEO-routepagina's.", positioning: "De planner met echte kosten.", channels: [{ name: "SEO", role: "r", sharePct: 50, kpi: "users_new_7d", why: "w" }] }, "test");
    await M.runSiteDaily(RG, { now: NOW, deps: deps(), fetchFn: roamFetch });
    expect(calls.some((c) => c.endsWith("_strategy"))).toBe(false);
    expect(await db.learnDoc.count({ where: { agentId: RG.agentId, kind: "strategy" } })).toBe(0);

    over._propose = { proposals: [
      { kind: "title", page: "https://roamgem.com/costs", current: "RoamGem", proposed: "Road trip costs in Europe: tolls, vignettes, fuel | RoamGem", targetQuery: "road trip costs europe", why: "Names the query.", metric: "seo_basics_ok_pct", size: "small", evidenceUrls: [], lessonKey: "taste-query-title", lessonRule: "Zoekvraag in de titel." },
      { kind: "technical", page: "https://roamgem.com/", current: "", proposed: "Prerender the page body (h1 and text) on the server for all SEO pages.", targetQuery: "", why: "Crawlers see an empty page.", metric: "seo_score", size: "big", evidenceUrls: ["https://example.org/legal-seo"], lessonKey: "taste-prerender", lessonRule: "Inhoud in de HTML." },
      { kind: "title", page: "https://evil.io/x", current: "", proposed: "A title that is long enough to pass", targetQuery: "", why: "x", metric: "seo_score", size: "small", evidenceUrls: [], lessonKey: "taste-x", lessonRule: "x" },
    ] };
    const p = await M.runSitePropose(RG, { now: NOW, deps: deps() });
    expect(p).toMatchObject({ forJarne: 1, auto: 1, candidates: 3 });
    const list = await M.loadProposals(RG.agentId);
    expect(list.map((x) => [x.kind, x.status, x.autonomy])).toEqual([["title", "approved", "after-check"], ["technical", "proposed", "jarne"]]);
    const approvals = await db.approval.findMany({ where: { agentId: RG.agentId } });
    expect(approvals).toHaveLength(1);
    expect(approvals[0].kind).toBe("site_marketing_batch");
    expect(approvals[0].details).toMatch(/Prerender/);
    expect((approvals[0].payload as { ids: string[] }).ids).toEqual([list[1].id]);
    expect(JSON.stringify(await db.setting.findMany({ where: { key: { startsWith: "tg." } } }))).toMatch(/zonder jou na controle/);

    expect((await M.marketingQueue()).map((q) => q.id)).toEqual([list[0].id]);
    expect(await decide(approvals[0].id, true)).toMatch(/1 voorstel/);
    expect((await M.marketingQueue()).map((q) => q.id).sort()).toEqual([list[0].id, list[1].id].sort());
    await expect(M.markDone(`${RG.agentId}~nope`, "x")).rejects.toThrow(/niet gevonden/);
    const done = await M.markDone(list[0].id, "titel aangepast in SeoHead", NOW);
    expect(done.status).toBe("done");
    await expect(M.markDone(list[0].id, "again")).rejects.toThrow(/goedgekeurd/);

    // the weekly limit: 6 a week
    over._propose = { proposals: [] };
    const st = await getSetting<unknown[]>(M.proposalsKey(RG.agentId));
    await setSetting(M.proposalsKey(RG.agentId), [...(st ?? []), ...[1, 2, 3, 4].map((n) => ({ ...list[1], id: `${RG.agentId}~f${n}`, status: "rejected" }))]);
    expect(await M.runSitePropose(RG, { now: NOW, deps: deps() })).toMatchObject({ skipped: "weeklimiet voorstellen bereikt" });
  });

  it("a rejection on Telegram reaches the proposal at the next nightly step, as a signal against its lesson", async () => {
    await learnSignals(CE.agentId, [{ key: "taste-price-in-description", dir: "support", rule: "Prijs in de beschrijving.", polarity: "prefer", why: "earlier week" }], "outcome", NOW);
    over._propose = { proposals: [{ kind: "meta-description", page: "https://crashexplainer.com/", current: "", proposed: "Illustrative crash animations for personal-injury firms: $390, delivered in 72 hours, built only from your case facts.", targetQuery: "accident animation for lawyers", why: "w", metric: "seo_basics_ok_pct", size: "small", evidenceUrls: [], lessonKey: "taste-price-in-description", lessonRule: "Prijs in de beschrijving." }] };
    await M.runSitePropose(CE, { now: NOW, deps: deps() });
    const [p] = await M.loadProposals(CE.agentId);
    expect(p.status).toBe("proposed");
    await decide(p.approvalId!, false);
    await M.runSiteDaily(CE, { now: NOW, deps: deps(), fetchFn: crashFetch });
    expect((await M.loadProposals(CE.agentId))[0].status).toBe("rejected");
    expect(await db.learnLesson.findUnique({ where: { agentId_key: { agentId: CE.agentId, key: "taste-price-in-description" } } })).toMatchObject({ support: 1, against: 1 });
  });

  it("retro: a done proposal is measured after a week, one signal per lesson per week, kept only after two weeks; strategy revised only when the critic passes", async () => {
    const at = (d: number) => new Date(NOW.getTime() - d * DAY);
    const day = (d: number) => at(d).toISOString().slice(0, 10);
    for (let d = 20; d >= 0; d--) await db.learnMetric.create({ data: { agentId: CE.agentId, kpi: "seo_basics_ok_pct", day: day(d), value: d > 10 ? 40 : 80 } });
    const base = { agentId: CE.agentId, businessId: "crash-explainer", kind: "title", current: null, targetQuery: null, why: "w", metric: "seo_basics_ok_pct", size: "small", evidenceUrls: [],
      lessonKey: "taste-short-titles", lessonRule: "Korte titels.", critic: "", score: 7, autonomy: "jarne", approvalId: null, approvedAt: at(12).toISOString(), approvedBy: "dashboard",
      doneNote: null, measuredAt: null, baseline: null, result: null, liftPct: null, verdict: null, createdAt: at(13).toISOString() };
    await setSetting(M.proposalsKey(CE.agentId), [
      { ...base, id: `${CE.agentId}~a`, page: "https://crashexplainer.com/", proposed: "A", status: "done", doneAt: at(10).toISOString() },
      { ...base, id: `${CE.agentId}~b`, page: "https://crashexplainer.com/terms", proposed: "B", status: "done", doneAt: at(10).toISOString() },
      { ...base, id: `${CE.agentId}~c`, page: "https://crashexplainer.com/x", proposed: "C", status: "done", doneAt: at(2).toISOString() },
    ]);
    await saveDoc(CE.agentId, "strategy", { summary: "v1", buyers: [], positioning: "", channels: [], seo: { targetQueries: [], pageIdeas: [], technical: [] }, nextSteps: [], openQuestions: [], sources: [] }, "test");
    const r = await M.runSiteRetro(CE, { now: NOW, deps: deps() });
    expect(r).toMatchObject({ measured: 2, kept: 2, strategyVersion: 2 });
    const after = await M.loadProposals(CE.agentId);
    expect(after.map((p) => p.status)).toEqual(["kept", "kept", "done"]);
    expect(after[0].liftPct).toBe(100);
    const lesson = await db.learnLesson.findUniqueOrThrow({ where: { agentId_key: { agentId: CE.agentId, key: "taste-short-titles" } } });
    expect(lesson).toMatchObject({ status: "candidate", support: 1 });

    // a week later the third one is measured: the second week's support keeps the lesson; a failing critic keeps the strategy
    over._strategy_critic = { attack: "Te algemeen.", score: 3, verdict: "fail" };
    const later = new Date(NOW.getTime() + 7 * DAY);
    for (let d = 1; d <= 7; d++) await db.learnMetric.create({ data: { agentId: CE.agentId, kpi: "seo_basics_ok_pct", day: new Date(NOW.getTime() + d * DAY).toISOString().slice(0, 10), value: 95 } });
    const r2 = await M.runSiteRetro(CE, { now: later, deps: deps(later) });
    expect(r2).toMatchObject({ measured: 1, strategyVersion: null });
    expect(await db.learnLesson.findUniqueOrThrow({ where: { agentId_key: { agentId: CE.agentId, key: "taste-short-titles" } } })).toMatchObject({ status: "kept", support: 2 });
    expect(await db.learnDoc.count({ where: { agentId: CE.agentId, kind: "strategy" } })).toBe(2);
  });

  it("Store listing: only public Actors from the public API, with users and runs; the README is ours", async () => {
    const seen: string[] = [];
    const apiFetch = (async (u: string) => {
      seen.push(u);
      if (u === "https://api.apify.com/v2/acts/waypoint-data~top-sights-ranked") return Response.json({ data: { isPublic: true, title: "Top Sights Near Any Place, Ranked by Wikipedia Interest", description: "Give a city, area or coordinates and get its sights ranked by how many people actually look them up, with coordinates and image.", pricingInfos: [{ pricingModel: "PAY_PER_EVENT" }], stats: { totalUsers30Days: 3, totalRuns: 12 } } });
      if (u === "https://api.apify.com/v2/acts/waypoint-data~route-corridor-places") return Response.json({ data: { isPublic: false } });
      return new Response("no", { status: 404 });
    }) as unknown as typeof fetch;
    const r = await M.runSiteDaily(DW, { now: NOW, deps: deps(), fetchFn: apiFetch });
    expect(r.checked).toBe(1);
    expect(seen.every((u) => u.startsWith("https://api.apify.com/v2/acts/waypoint-data~"))).toBe(true);
    const m = Object.fromEntries((await db.learnMetric.findMany({ where: { agentId: DW.agentId } })).map((x) => [x.kpi, x.value]));
    expect(m).toMatchObject({ listings_public: 1, users_30d: 3, runs_total: 12 });
    const audit = (await db.learnDoc.findFirstOrThrow({ where: { agentId: DW.agentId, kind: "seo" } })).body as { pages: { url: string; words: number }[] };
    expect(audit.pages[0].url).toBe("https://apify.com/waypoint-data/top-sights-ranked");
    expect(audit.pages[0].words).toBeGreaterThan(100); // our own README from productions/apify
  });

  it("API: every strategist listed, one view with strategy (RoamGem's shared), audit and proposals, the queue, approve/reject/done", async () => {
    await saveDoc("roamgem-growth", "strategy", { summary: "Groei.", positioning: "p", channels: [] }, "test");
    await M.runSiteDaily(RG, { now: new Date(), deps: deps(new Date()), fetchFn: roamFetch });
    over._propose = { proposals: [{ kind: "technical", page: "https://roamgem.com/", current: "", proposed: "Prerender the page body (h1 and text) on the server.", targetQuery: "", why: "w", metric: "seo_score", size: "big", evidenceUrls: [], lessonKey: "taste-pre", lessonRule: "r" }] };
    await M.runSitePropose(RG, { now: new Date(), deps: deps(new Date()) });
    const app = express();
    app.use(express.json());
    marketingRoutes(app, (_req, _res, next) => next());
    const server = app.listen(0);
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const post = (p: string, body = {}) => fetch(`${base}${p}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    try {
      const list = (await (await fetch(`${base}/api/marketing/sites`)).json()) as { sites: { agentId: string; businessId: string; open: number }[] };
      expect(list.sites.map((s) => s.businessId)).toEqual(M.SITES.map((s) => s.businessId));
      expect(list.sites.find((s) => s.businessId === "roadgem")?.open).toBe(1);
      const v = (await (await fetch(`${base}/api/marketing/sites/${RG.agentId}`)).json()) as { marketingStrategy: { shared: boolean; from: string }; audit: { body: { summary: { score: number } } }; proposals: { id: string }[]; scoreboard: unknown[] };
      expect(v.marketingStrategy).toMatchObject({ shared: true, from: "roamgem-growth" });
      expect(v.audit.body.summary.score).toBeLessThan(60);
      expect(v.scoreboard.length).toBe(13); // 6 SEO + 4 Bing (22 Dec) + 3 RoamGem numbers
      const id = v.proposals[0].id;
      expect((await post(`/api/marketing/proposals/${id}/done`)).status).toBe(400);
      expect((await post(`/api/marketing/proposals/${id}/approve`)).status).toBe(200);
      const q = (await (await fetch(`${base}/api/marketing/queue`)).json()) as { queue: { id: string; howToFinish: string }[] };
      expect(q.queue.map((x) => x.id)).toContain(id);
      expect(q.queue.find((x) => x.id === id)?.howToFinish).toMatch(/\/done/);
      expect((await post(`/api/marketing/proposals/${id}/done`, { note: "gebouwd" })).status).toBe(200);
      expect((await (await fetch(`${base}/api/marketing/sites/nope`)).json())).toEqual({ error: "Onbekende marketing-agent" });
    } finally {
      server.close();
    }
  });
});
