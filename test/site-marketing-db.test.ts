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
  const { decide, requestApproval } = await import("../src/lib/approvals.js");
  const { MKT_APPROVAL_KIND } = await import("../src/lib/siteMarketing.js");
  const { marketingRoutes } = await import("../src/marketingRoutes.js");
  const { learnSignals, saveDoc } = await import("../src/lib/learningLoop.js");
  type Deps = import("../src/lib/learningLoop.js").LoopDeps;
  const site = (b: string) => M.SITES.find((s) => s.businessId === b)!;
  const CE = site("crash-explainer"), RG = site("roadgem"), DW = site("apify-store");
  const IDS = [CE.agentId, RG.agentId, DW.agentId, "crash-explainer", "roamgem-growth"];

  const calls: string[] = [];
  // 22 Dec (audit): mkt_daily, mkt_propose and growth_daily failed on cut-off JSON; every structured answer gets room.
  const room: Record<string, number> = {};
  const over: Record<string, unknown> = {};
  const deps = (at = NOW): Deps => ({
    research: (async (o: { agentId: string; purpose: string }) => {
      calls.push(o.purpose);
      await db.cost.create({ data: { agentId: o.agentId, category: "claude_api", amountCents: 1, currency: "EUR", note: o.purpose, occurredAt: at } });
      return { text: "Law firms search for accident reconstruction animation.", sources: [{ url: "https://example.org/legal-seo", title: "S" }] };
    }) as unknown as Deps["research"],
    json: (async (o: { agentId: string; purpose: string; maxTokens?: number }) => {
      calls.push(o.purpose); room[o.purpose.replace(/^.*_(?=[a-z]+(_critic)?$)/, "")] = o.maxTokens ?? 16000;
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
    await db.setting.deleteMany({ where: { OR: [...IDS.map((id) => ({ key: { startsWith: `learn.${id}` } })), { key: { startsWith: "mkt." } }, { key: { startsWith: "tg." } }, { key: "routify.stats" }] } });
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
  it("leaves room for every structured answer of mkt_daily and mkt_propose (no cut-off JSON)", async () => {
    await M.runSiteDaily(CE, { now: NOW, deps: deps(), fetchFn: crashFetch });
    over._propose = { proposals: [{ kind: "title", page: "https://crashexplainer.com/", current: "Crash Explainer", proposed: "Accident reconstruction animation for injury firms | Crash Explainer", targetQuery: "accident reconstruction animation", why: "Names the query.", metric: "seo_score", size: "small", evidenceUrls: [], lessonKey: "taste-query-title", lessonRule: "Zoekvraag in de titel." }] };
    await M.runSitePropose(CE, { now: NOW, deps: deps() });
    expect(Object.keys(room)).toEqual(expect.arrayContaining(["extract", "strategy", "propose", "design"]));
    for (const [k, v] of Object.entries(room)) expect(v, k).toBeGreaterThanOrEqual(6000);
    expect(room.extract).toBeGreaterThanOrEqual(8000);
    expect(room.strategy).toBeGreaterThanOrEqual(10000);
    expect(room.propose).toBeGreaterThanOrEqual(10000);
  });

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

  // 25 Dec: plotflight.com went live; its strategist is derived from src/businesses.ts like the others.
  it("PlotFlight: reads only plotflight.com, records the SEO KPIs and its own order numbers (never our example.com checks), no model call, nothing sent", async () => {
    const PF = site("plotflight");
    expect(PF).toMatchObject({ agentId: "mkt-plotflight", active: true });
    expect(M.MKT_LOOPS[PF.agentId].kpis.map((k) => k.key)).toEqual(expect.arrayContaining(["seo_score", "orders_30d", "paid_orders_30d", "previews_30d"]));
    const before = await getSetting<unknown>("plotflight.orders");
    const pfIds = [PF.agentId];
    const wipe = async () => {
      for (const m of [db.learnEvidence, db.learnExperiment, db.learnLesson, db.learnMetric, db.learnDoc] as unknown as { deleteMany: (a: unknown) => Promise<unknown> }[]) await m.deleteMany({ where: { agentId: { in: pfIds } } });
      await db.setting.deleteMany({ where: { key: { startsWith: `learn.${PF.agentId}` } } });
    };
    await wipe();
    await db.agent.upsert({ where: { id: PF.agentId }, create: { id: PF.agentId, name: PF.agentId, phase: 5 }, update: {} });
    const at = (d: number) => new Date(NOW.getTime() - d * DAY).toISOString();
    await setSetting("plotflight.orders", [
      { id: "pf_1", package: "land", email: "buyer@landco.com", status: "paid", at: at(2) },
      { id: "pf_2", package: "home", email: "agent@realty.com", status: "new", at: at(5) },
      { id: "pf_3", package: "preview", email: "curious@landco.com", status: "new", at: at(1) },
      { id: "pf_4", package: "land", email: "e2e@example.com", status: "delivered", at: at(1) },
      { id: "pf_5", package: "preview", email: "e2e@example.com", status: "new", at: at(1) },
      { id: "pf_6", package: "land", email: "old@landco.com", status: "paid", at: at(45) },
    ]);
    const seen: string[] = [];
    const page = (title: string, body: string) => `<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width"><title>${title}</title>
<meta name="description" content="A 3D flyover video of your land parcel made from official map data, without a drone, with a sourced one-page fact sheet.">
<link rel="canonical" href="https://plotflight.com/"></head><body><h1>${title}</h1><p>${"Land listing video without a drone, from official map data. ".repeat(15)}</p>${body}</body></html>`;
    const pfFetch = (async (u: string) => {
      seen.push(String(u));
      const routes: Record<string, string> = {
        "https://plotflight.com/robots.txt": "User-agent: *\nSitemap: https://plotflight.com/sitemap.xml\nSitemap: https://evil.io/sitemap.xml",
        "https://plotflight.com/sitemap.xml": "<urlset><url><loc>https://plotflight.com/</loc></url><url><loc>https://plotflight.com/order</loc></url><url><loc>https://evil.io/x</loc></url><url><loc>https://roamgem.com/plan</loc></url></urlset>",
        "https://plotflight.com/": page("PlotFlight: land listing video without a drone", '<a href="/order">Order</a><a href="https://evil.io/y">x</a><a href="//evil.io/z">z</a><a href="https://plotflight.com.evil.io/">w</a><a href="http://169.254.169.254/latest">m</a>'),
        "https://plotflight.com/order": page("Order your PlotFlight land video today", '<a href="/">Home</a>'),
      };
      return routes[String(u)] != null ? new Response(routes[String(u)], { status: 200 }) : new Response("no", { status: 404 });
    }) as unknown as typeof fetch;
    const approvalsBefore = await db.approval.count();
    const tasksBefore = await db.task.count();
    calls.length = 0;
    try {
      const r = await M.runSiteCheck(PF, { now: NOW, fetchFn: pfFetch, env: {} });
      expect(calls).toEqual([]);
      expect(r.audit.summary.checked).toBe(2);
      expect(seen.length).toBeGreaterThan(0);
      for (const u of seen) expect(new URL(u).hostname, u).toBe("plotflight.com");
      const m = Object.fromEntries((await db.learnMetric.findMany({ where: { agentId: PF.agentId } })).map((x) => [x.kpi, x.value]));
      expect(m).toMatchObject({ orders_30d: 2, paid_orders_30d: 1, previews_30d: 1, seo_sitemap_pages: 2, seo_money_link_pct: 100 });
      expect(m.seo_score).toBeGreaterThan(0);
      expect(m.trips_7d).toBeUndefined();
      expect(m.bing_clicks_7d).toBeUndefined(); // no key, no points
      // It only measured: no approval, no task, no cost.
      expect(await db.approval.count()).toBe(approvalsBefore);
      expect(await db.task.count()).toBe(tasksBefore);
      expect(await db.cost.count({ where: { agentId: PF.agentId } })).toBe(0);
    } finally {
      await wipe();
      if (before == null) await db.setting.deleteMany({ where: { key: "plotflight.orders" } }); else await setSetting("plotflight.orders", before);
    }
  });

  it("RoamGem: no own strategy (roamgem-growth keeps it); proposals: all after the check to the queue (22 Dec), none to Jarne; done", async () => {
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
    // Autonomy widened (Jarne, 22 Dec): the big visible change goes to the queue after the check too, no approval.
    expect(p).toMatchObject({ forJarne: 0, auto: 2, candidates: 3 });
    const list = await M.loadProposals(RG.agentId);
    expect(list.map((x) => [x.kind, x.status, x.autonomy])).toEqual([["title", "approved", "after-check"], ["technical", "approved", "after-check"]]);
    expect(await db.approval.count({ where: { agentId: RG.agentId } })).toBe(0);
    expect(JSON.stringify(await db.setting.findMany({ where: { key: { startsWith: "tg." } } }))).toMatch(/zonder jou naar de werkblokken/);

    const queue = await M.marketingQueue();
    expect(queue.map((q) => q.id).sort()).toEqual([list[0].id, list[1].id].sort());
    expect(queue.every((q) => /screenshots vóór\/na/.test(q.howToFinish) && /terugdraaien/.test(q.howToFinish))).toBe(true);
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

  // 22 Dec (werklijst "Nu (22 dec avond)"): mkt-roadgem had 0 experiments. Its KPIs were SEO numbers at their ceiling and
  // the loop started at most one test, preferring prompt/sources; a page test had no road to the work block. Now: visits
  // and trips per source from RoamGem's /api/stats, three tests at once on different metrics, a page test as an exact
  // proposal after the check whose "done" starts the test's clock, and the experiment (not the retro) measures it.
  it("RoamGem: starts 3 measured tests on its own numbers; a page-text test goes to the work queue as an exact proposal", async () => {
    await setSetting("routify.stats", { generatedAt: NOW.toISOString(), channels: { last7d: { google: { visits: 40, trips: 4 }, instagram: { visits: 25, trips: 2 }, direct: { visits: 35, trips: 14 } } } });
    const t = (lever: string, title: string, metric: string, variant: string, page = "") => ({ lever, title, hypothesis: `Hypothese ${title}`, action: `Actie: ${title}`, variants: [variant], metric, minLiftPct: 20, durationDays: 14,
      lessonKey: `taste-${title.toLowerCase().replace(/\W+/g, "-")}`, lessonRule: `Les ${title}`, page, current: page ? "Plan a trip" : "" });
    over._design = { experiments: [
      t("page_text", "Tekst boven de planner", "visit_trip_pct_7d", "Your whole road trip in a minute: days, beds and real costs. Free for your first trip.", "https://roamgem.com/plan"),
      t("page_text", "Nog minder kapotte links", "seo_broken_links", "x", "https://roamgem.com/"),
      t("page_text", "Linktekst kostenpagina naar planner", "search_trips_7d", "Plan this exact route with every night and cost →", "https://evil.io/costs"),
      t("caption", "Vraag als eerste captionregel", "social_visits_7d", "Do you need a vignette here? The answer is in the link."),
      t("prompt", "Betaalde reclame opschalen", "users_new_7d", "Run Meta ads at €20 a day"),
    ] };
    const r = await M.runSiteDaily(RG, { now: NOW, deps: deps(), fetchFn: roamFetch });
    const m = Object.fromEntries((await db.learnMetric.findMany({ where: { agentId: RG.agentId } })).map((x) => [x.kpi, x.value]));
    expect(m).toMatchObject({ search_visits_7d: 40, search_trips_7d: 4, social_visits_7d: 25, social_trips_7d: 2, visit_trip_pct_7d: 20 });
    expect(calls.filter((c) => c.endsWith("_design"))).toHaveLength(1);
    const running = await db.learnExperiment.findMany({ where: { agentId: RG.agentId, status: "running" }, orderBy: { title: "asc" } });
    expect(running.map((e) => [e.lever, e.execution])).toEqual(expect.arrayContaining([["page_text", "manual"], ["caption", "manual"]]));
    expect(running.map((e) => e.metric).sort()).toEqual(["search_trips_7d", "social_visits_7d", "visit_trip_pct_7d"]);
    expect(running.every((e) => e.autonomous && e.measureAfter && e.baseline !== undefined)).toBe(true);
    const refused = (r.experiment.refused ?? []).map((x) => x.title);
    expect(refused).toEqual(expect.arrayContaining(["Nog minder kapotte links", "Betaalde reclame opschalen"]));

    // The two page tests are in the work queue as exact proposals after the check; the caption test is not a site change.
    const props = (await M.loadProposals(RG.agentId)).filter((p) => p.experimentId);
    expect(props.map((p) => [p.page, p.status, p.autonomy, p.kind]).sort()).toEqual([
      ["https://roamgem.com", "approved", "after-check", "content"], ["https://roamgem.com/plan", "approved", "after-check", "content"],
    ]);
    const planner = props.find((p) => p.page === "https://roamgem.com/plan")!;
    expect(planner.proposed).toMatch(/^Your whole road trip in a minute/);
    expect(planner.current).toBe("Plan a trip");
    expect((await M.marketingQueue()).map((q) => q.id)).toEqual(expect.arrayContaining(props.map((p) => p.id)));

    // Re-run: 3 running, no new design, no duplicate proposals.
    calls.length = 0;
    await M.runSiteDaily(RG, { now: NOW, deps: deps(), fetchFn: roamFetch });
    expect(calls.filter((c) => c.endsWith("_design"))).toHaveLength(0);
    expect((await M.loadProposals(RG.agentId)).filter((p) => p.experimentId)).toHaveLength(2);

    // The work block marks the proposal done: the experiment's clock starts (applied), and the retro leaves it to the test.
    const exp = running.find((e) => e.id === planner.experimentId)!;
    expect(exp.appliedAt).toBeNull();
    const later = new Date(NOW.getTime() + 2 * DAY);
    await M.markDone(planner.id, "tekst boven de planner live", later);
    const applied = await db.learnExperiment.findUniqueOrThrow({ where: { id: exp.id } });
    expect(applied.appliedAt?.toISOString()).toBe(later.toISOString());
    expect(applied.measureAfter?.toISOString()).toBe(new Date(later.getTime() + 14 * DAY).toISOString());
    expect((await M.measureDone(RG, new Date(later.getTime() + 8 * DAY))).measured).toBe(0);

    // Its own no-spend rule: the marketer never spends; the paid test runs apart within Jarne's €168.
    const rule = await db.learnLesson.findUniqueOrThrow({ where: { agentId_key: { agentId: RG.agentId, key: "hard-loop-no-spend" } } });
    expect(rule.rule).toMatch(/€168/);
    expect(rule.kind).toBe("hard");
    expect((await db.learnLesson.findUnique({ where: { agentId_key: { agentId: CE.agentId, key: "hard-loop-no-spend" } } }))?.rule ?? "Nooit zelf geld uitgeven").toMatch(/^Nooit zelf geld uitgeven/);
  });

  it("crashexplainer.com: a visible text goes to the queue after the check; proposals stored before 22 Dec still follow Jarne's taps", async () => {
    await learnSignals(CE.agentId, [{ key: "taste-price-in-description", dir: "support", rule: "Prijs in de beschrijving.", polarity: "prefer", why: "earlier week" }], "outcome", NOW);
    over._propose = { proposals: [{ kind: "meta-description", page: "https://crashexplainer.com/", current: "", proposed: "Illustrative crash animations for personal-injury firms: $390, delivered in 72 hours, built only from your case facts.", targetQuery: "accident animation for lawyers", why: "w", metric: "seo_basics_ok_pct", size: "small", evidenceUrls: [], lessonKey: "taste-new-description", lessonRule: "Nieuwe beschrijving." }] };
    expect(await M.runSitePropose(CE, { now: NOW, deps: deps() })).toMatchObject({ forJarne: 0, auto: 1 });
    const [fresh] = await M.loadProposals(CE.agentId);
    expect(fresh).toMatchObject({ status: "approved", autonomy: "after-check", approvalId: null });
    expect(await db.approval.count({ where: { agentId: CE.agentId } })).toBe(0);

    // Two legacy proposals that waited for Jarne: his reject reaches one at the next nightly step (a signal against its
    // lesson), his Approve tap on the other puts it in the queue.
    const legacy = (n: string, lessonKey: string) => ({ ...fresh, id: `${CE.agentId}~old${n}`, page: `https://crashexplainer.com/${n}`, lessonKey, autonomy: "jarne" as const, status: "proposed" as const, approvedAt: null, approvedBy: null });
    const [rej, ok] = [legacy("r", "taste-price-in-description"), legacy("a", "taste-other")];
    const ra = await requestApproval({ agentId: CE.agentId, kind: MKT_APPROVAL_KIND, title: "oud voorstel r", details: "r", payload: { agentId: CE.agentId, ids: [rej.id] } });
    const aa = await requestApproval({ agentId: CE.agentId, kind: MKT_APPROVAL_KIND, title: "oud voorstel a", details: "a", payload: { agentId: CE.agentId, ids: [ok.id] } });
    await setSetting(M.proposalsKey(CE.agentId), [fresh, { ...rej, approvalId: ra.id }, { ...ok, approvalId: aa.id }]);
    await decide(ra.id, false);
    expect(await decide(aa.id, true)).toMatch(/1 voorstel/);
    await M.runSiteDaily(CE, { now: NOW, deps: deps(), fetchFn: crashFetch });
    const after = await M.loadProposals(CE.agentId);
    expect(after.find((x) => x.id === rej.id)!.status).toBe("rejected");
    expect(after.find((x) => x.id === ok.id)!.status).toBe("approved");
    expect((await M.marketingQueue()).map((q) => q.id)).toEqual(expect.arrayContaining([fresh.id, ok.id]));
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

  it("API: every strategist listed, one view with strategy (RoamGem's shared), audit and proposals, the queue, done", async () => {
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
      expect(list.sites.find((s) => s.businessId === "roadgem")).toMatchObject({ open: 0, queued: 1 }); // after the check, not waiting for Jarne
      const v = (await (await fetch(`${base}/api/marketing/sites/${RG.agentId}`)).json()) as { marketingStrategy: { shared: boolean; from: string }; audit: { body: { summary: { score: number } } }; proposals: { id: string }[]; scoreboard: unknown[] };
      expect(v.marketingStrategy).toMatchObject({ shared: true, from: "roamgem-growth" });
      expect(v.audit.body.summary.score).toBeLessThan(60);
      expect(v.scoreboard.length).toBe(18); // 6 SEO + 4 Bing (22 Dec) + 3 RoamGem numbers + 5 per source (22 Dec)
      const id = v.proposals[0].id;
      expect((await post(`/api/marketing/proposals/${id}/approve`)).status).toBe(400); // already approved after the check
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
