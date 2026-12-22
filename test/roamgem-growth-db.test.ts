// The RoamGem growth strategist against a real PostgreSQL (skipped without TEST_DATABASE_URL), Claude faked: the daily step
// seeds rules, evidence and the strategy, records the KPIs from the stored stats, researches and rewrites the strategy
// (sources only from the bank), proposals go to Jarne, the retro exports STRATEGY.md and writes one digest line, and the
// dashboard API lets only the admin approve, reject, start, set the cap and undo a strategy version.
import { mkdtemp, readFile } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import express from "express";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const NOW = new Date("2026-12-16T04:23:00Z");
const G = "roamgem-growth";

describe.skipIf(!url)("RoamGem growth strategist (DB)", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const rg = await import("../src/agents/roamgemGrowth.js");
  const { SEED_STRATEGY } = await import("../src/lib/roamgemGrowth.js");
  const { learningRoutes } = await import("../src/learningRoutes.js");
  type Deps = import("../src/lib/learningLoop.js").LoopDeps;

  const calls: string[] = [];
  // 22 Dec (audit): mkt_daily, mkt_propose and growth_daily failed on cut-off JSON; every structured answer gets room.
  const room: Record<string, number> = {};
  const deps = (cents = 1): Deps => ({
    research: (async (o: { purpose: string }) => {
      calls.push(o.purpose);
      await db.cost.create({ data: { agentId: G, category: "claude_api", amountCents: cents, currency: "EUR", note: o.purpose, occurredAt: NOW } });
      return { text: "Wanderlog grows through Booking import.", sources: [{ url: "https://wanderlog.com/blog/growth", title: "W" }] };
    }) as unknown as Deps["research"],
    json: (async (o: { purpose: string; maxTokens?: number }) => {
      calls.push(o.purpose); room[o.purpose.replace(/^.*_(?=[a-z]+(_critic)?$)/, "")] = o.maxTokens ?? 16000;
      await db.cost.create({ data: { agentId: G, category: "claude_api", amountCents: cents, currency: "EUR", note: o.purpose, occurredAt: NOW } });
      if (o.purpose.endsWith("_extract")) return { items: [{ url: "https://wanderlog.com/blog/growth", claim: "Wanderlog imports bookings.", numbers: "", dated: "2026", topic: "competitor" }] };
      if (o.purpose.endsWith("_strategy")) return { ...SEED_STRATEGY, summary: "Nieuwe samenvatting", sources: ["https://wanderlog.com/blog/growth", "https://hallucinated.example/x"], budgets: SEED_STRATEGY.budgets.slice(0, 2) };
      if (o.purpose.endsWith("_propose")) return { experiments: [{ title: "Yes/no hook every day", hypothesis: "h", action: "One yes/no Short a day", metric: "yt_views_day", minLiftPct: 20, durationDays: 14, paid: false, dailyBudgetCents: 0, evidenceUrls: [], lessonKey: "taste-yes-no", lessonRule: "Ja/nee-vragen winnen." }] };
      if (o.purpose.endsWith("_critic")) return { reviews: [{ index: 0, attack: "Kan ruis zijn.", score: 7, verdict: "pass" }] };
      if (o.purpose.endsWith("_retro")) return { lessons: [], generatorNotes: "g", criticNotes: "c", summary: "Rustige week." };
      if (o.purpose.endsWith("_design")) return { experiments: [] }; // Experiment without asking (22 Dec): nothing designed here
      throw new Error(`unexpected ${o.purpose}`);
    }) as unknown as Deps["json"],
  });

  const reset = async () => {
    calls.length = 0;
    for (const m of [db.learnEvidence, db.learnExperiment, db.learnLesson, db.learnMetric, db.learnDoc] as unknown as { deleteMany: (a: unknown) => Promise<unknown> }[]) await m.deleteMany({ where: { agentId: G } });
    await db.cost.deleteMany({ where: { agentId: G } });
    await db.approval.deleteMany({ where: { agentId: G } });
    await db.setting.deleteMany({ where: { OR: [{ key: { startsWith: `learn.${G}` } }, { key: { startsWith: "tg." } }, { key: { in: ["routify.stats", "youtube.stats", "social.stats"] } }] } });
    await db.agent.upsert({ where: { id: G }, create: { id: G, name: "RoamGem-groeistrateeg", phase: 5 }, update: {} });
  };
  beforeEach(reset);
  afterAll(reset);

  it("daily: seeds, records KPIs from the stored stats, researches and saves a cleaned strategy version; stays under the cap", async () => {
    await setSetting("routify.stats", { users: { total: 9, last7d: 4 }, trips: { total: 20, last7d: 6 }, plus: 1, affiliateClicks: { last7d: 3 } });
    await setSetting("youtube.stats", { channels: [{ business: "routify", title: "RoamGem", subscribers: 41, list: [{ title: "Vignette Norway", views: 237, day: 30, avgPercent: 40 }] }] });
    const r = await rg.runGrowthDaily({ now: NOW, deps: deps() });
    expect(r.recorded).toBe(7);
    expect(r.research.added).toBe(1);
    expect(r.strategyVersion).toBe(2);
    const m = await db.learnMetric.findMany({ where: { agentId: G } });
    expect(m.find((x) => x.kpi === "yt_views_day")?.value).toBe(30);
    const s = await db.learnDoc.findFirstOrThrow({ where: { agentId: G, kind: "strategy", version: 2 } });
    const body = s.body as typeof SEED_STRATEGY;
    expect(body.summary).toBe("Nieuwe samenvatting");
    expect(body.sources).toContain("https://wanderlog.com/blog/growth");
    expect(body.sources).not.toContain("https://hallucinated.example/x");
    expect(body.budgets.map((b) => b.eurPerDay)).toEqual([0, 5, 20]);
    expect(await db.learnEvidence.count({ where: { agentId: G, source: "seed-2026-12-15" } })).toBe(5);
    expect(await db.learnLesson.count({ where: { agentId: G, key: { startsWith: "hard-rg-" } } })).toBe(4);
    // Re-run the same day: metrics stay one per KPI per day.
    await rg.runGrowthDaily({ now: NOW, deps: deps() });
    expect(await db.learnMetric.count({ where: { agentId: G } })).toBe(7);
    // At the cap no model step runs.
    await db.cost.create({ data: { agentId: G, category: "claude_api", amountCents: 10, currency: "EUR", note: "x", occurredAt: NOW } });
    calls.length = 0;
    await rg.runGrowthDaily({ now: NOW, deps: deps() });
    expect(calls).toEqual([]);
  });

  it("leaves room for every structured answer of growth_daily (no cut-off JSON)", async () => {
    await rg.runGrowthDaily({ now: NOW, deps: deps() });
    expect(room.extract).toBeGreaterThanOrEqual(8000);
    expect(room.strategy).toBeGreaterThanOrEqual(10000);
  });

  it("propose starts one organic test by itself; retro exports STRATEGY.md and puts one line in the digest", async () => {
    const p = await rg.runGrowthPropose({ now: NOW, deps: deps() });
    expect(p.proposed).toEqual(["Yes/no hook every day"]);
    expect(await db.approval.count({ where: { agentId: G, kind: "learning_experiment" } })).toBe(0);
    expect((await db.learnExperiment.findFirstOrThrow({ where: { agentId: G, title: "Yes/no hook every day" } })).status).toBe("running");
    const root = await mkdtemp(path.join(tmpdir(), "rg-"));
    const r = await rg.runGrowthRetro({ now: NOW, deps: deps(), root });
    expect(r.exported).toBe(1);
    const md = await readFile(path.join(root, rg.STRATEGY_FILE), "utf8");
    expect(md).toContain("## Budgetscenario's");
    const digest = await db.setting.findMany({ where: { key: { contains: "rg-growth-" } } });
    expect(digest).toHaveLength(1);
    expect(JSON.stringify(digest[0].value)).toMatch(/RoamGem-groei/);
  });

  it("dashboard API: admin only; view, approve, reject, start a paid test, cap, undo", async () => {
    const app = express();
    app.use(express.json());
    let admin = false;
    learningRoutes(app, (_req, res, next) => (admin ? next() : res.status(401).json({ error: "unauthorized" })));
    const server = app.listen(0);
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const post = (p: string, body: unknown = {}) => fetch(`${base}${p}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    try {
      expect((await fetch(`${base}/api/learning/${G}`)).status).toBe(401);
      admin = true;
      const v = (await (await fetch(`${base}/api/learning/${G}`)).json()) as { strategy: { version: number }; scoreboard: unknown[]; settings: { capCents: number } };
      expect(v.strategy.version).toBe(1);
      expect(v.scoreboard).toHaveLength(10);
      expect((await fetch(`${base}/api/learning/nobody`)).status).toBe(400);
      const list = (await (await fetch(`${base}/api/learning`)).json()) as { agents: { id: string }[] };
      expect(list.agents.map((a) => a.id)).toContain(G);

      expect(((await (await post(`/api/learning/${G}/settings`, { capCents: 999 })).json()) as { settings: { capCents: number } }).settings.capCents).toBe(50);

      const { proposeExperiment } = await import("../src/lib/learningLoop.js");
      const paid = await proposeExperiment(rg.GROWTH_LOOP, { title: "Meta €5", hypothesis: "h", action: "Boost best Short", metric: "users_new_7d", paid: true, dailyBudgetCents: 500, durationDays: 14 }, NOW);
      // Stopping a channel still waits for Jarne (22 Dec); an organic test like "3 pins a day" would start by itself.
      const org = await proposeExperiment(rg.GROWTH_LOOP, { title: "Pins", hypothesis: "h", action: "Stop the Pinterest channel for two weeks", metric: "affiliate_clicks_7d" }, NOW);
      expect((await post(`/api/learning/datawinkel/experiments/${paid.id}/approve`)).status).toBe(400);
      expect((await post(`/api/learning/${G}/experiments/${paid.id}/approve`)).status).toBe(200);
      expect((await post(`/api/learning/${G}/experiments/${paid.id}/start`, { costCents: 7000 })).status).toBe(200);
      expect(await db.learnExperiment.findUniqueOrThrow({ where: { id: paid.id } })).toMatchObject({ status: "running", costCents: 7000, decidedBy: "dashboard" });
      expect((await post(`/api/learning/${G}/experiments/${org.id}/reject`)).status).toBe(200);
      expect((await post(`/api/learning/${G}/experiments/${org.id}/approve`)).status).toBe(400);

      await rg.runGrowthDaily({ now: NOW, deps: deps() });
      expect(((await (await post(`/api/learning/${G}/docs/strategy/revert`, { version: 1 })).json()) as { message: string }).message).toMatch(/versie 3/);
      expect((await post(`/api/learning/${G}/docs/other/revert`, { version: 1 })).status).toBe(400);
    } finally {
      server.close();
    }
  });
});
