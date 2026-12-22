// The YouTube coaches against a real PostgreSQL (skipped without TEST_DATABASE_URL), Claude faked: the daily step records
// the KPIs of the coach's own channel from youtube.stats, researches, and keeps the paper study as a doc version only when
// it changed; proposals go to Jarne with the ready library videos as the next choices; the Sunday retro turns the paper
// study into lesson signals only when there are new videos; the dashboard API shows scoreboard, study and cost.
import type { AddressInfo } from "node:net";
import express from "express";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const NOW = new Date("2026-12-16T03:03:00Z");
const A = "yt-whatif";
const daysAgo = (d: number, hourUtc = 9) => new Date(NOW.getTime() - d * 86_400_000 + (hourUtc - 3) * 3_600_000).toISOString();

describe.skipIf(!url)("YouTube coach (DB)", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const yc = await import("../src/agents/youtubeCoach.js");
  const { COACH_CHANNELS } = await import("../src/lib/youtubeCoach.js");
  const { learningRoutes } = await import("../src/learningRoutes.js");
  type Deps = import("../src/lib/learningLoop.js").LoopDeps;
  const C = COACH_CHANNELS.find((c) => c.agentId === A)!;

  const calls: { purpose: string; prompt: string }[] = [];
  const deps = (cents = 1, at = NOW): Deps => ({
    research: (async (o: { purpose: string; prompt: string }) => {
      calls.push(o);
      await db.cost.create({ data: { agentId: A, category: "claude_api", amountCents: cents, currency: "EUR", note: o.purpose, occurredAt: at } });
      return { text: "Question hooks keep 20% more viewers.", sources: [{ url: "https://example.org/shorts-hooks", title: "H" }] };
    }) as unknown as Deps["research"],
    json: (async (o: { purpose: string; prompt: string }) => {
      calls.push(o);
      await db.cost.create({ data: { agentId: A, category: "claude_api", amountCents: cents, currency: "EUR", note: o.purpose, occurredAt: at } });
      if (o.purpose.endsWith("_extract")) return { items: [{ url: "https://example.org/shorts-hooks", claim: "Question hooks keep more viewers.", numbers: "+20%", dated: "2026", topic: "hooks" }] };
      if (o.purpose.endsWith("_propose")) return { experiments: [{ title: "Next 5 Shorts as a question", hypothesis: "h", action: "Title the next 5 What If Shorts as a question", metric: "recent_views", minLiftPct: 20, durationDays: 14, paid: false, dailyBudgetCents: 0, evidenceUrls: ["https://example.org/shorts-hooks"], lessonKey: "taste-question", lessonRule: "Vraagtitels winnen." }] };
      if (o.purpose.endsWith("_critic")) return { reviews: [{ index: 0, attack: "Kleine steekproef.", score: 7, verdict: "pass" }] };
      if (o.purpose.endsWith("_retro")) return { lessons: [], generatorNotes: "g", criticNotes: "c", summary: "Vragen winnen." };
      if (o.purpose.endsWith("_design")) return { experiments: [] }; // Experiment without asking (22 Dec): nothing designed here
      throw new Error(`unexpected ${o.purpose}`);
    }) as unknown as Deps["json"],
  });

  const vids = [
    ...[["What if the Moon fell?", 900], ["What if Earth stopped?", 1100], ["Could you jump off the ISS?", 800], ["What if you fell into Jupiter?", 1000]].map(([title, views], i) => ({ id: `q${i}`, title, views, publishedAt: daysAgo(4 + i, 18), privacy: "public", seconds: 30, day: 10, avgPercent: 70, avgSeconds: 21, traffic: [{ source: "SHORTS", views: 9, share: 90 }, { source: "YT_SEARCH", views: 1, share: 10 }] })),
    ...[["Throwing a ball", 200], ["The Moon gets closer", 250], ["Falling for an hour", 300], ["A day on Venus", 150]].map(([title, views], i) => ({ id: `s${i}`, title, views, publishedAt: daysAgo(4 + i, 9), privacy: "public", seconds: 55, day: 1, avgPercent: 40, avgSeconds: 22 })),
  ];
  const stats = { channels: [{ business: "whatif", title: "What If", subscribers: 120, list: vids }, { business: "the-sticks", title: "The Sticks", subscribers: 5, list: [] }] };

  const reset = async () => {
    calls.length = 0;
    for (const m of [db.learnEvidence, db.learnExperiment, db.learnLesson, db.learnMetric, db.learnDoc] as unknown as { deleteMany: (a: unknown) => Promise<unknown> }[]) await m.deleteMany({ where: { agentId: A } });
    await db.cost.deleteMany({ where: { agentId: A } });
    await db.approval.deleteMany({ where: { agentId: A } });
    await db.setting.deleteMany({ where: { OR: [{ key: { startsWith: `learn.${A}` } }, { key: { startsWith: "tg." } }, { key: { in: ["youtube.stats", "video.library"] } }] } });
    await db.agent.upsert({ where: { id: A }, create: { id: A, name: "What If-coach", phase: 5 }, update: {} });
  };
  beforeEach(reset);
  afterAll(reset);

  it("daily: own channel's KPIs, research, the paper study as a doc only when it changed; stops at the cap", async () => {
    await setSetting("youtube.stats", stats);
    const r = await yc.runCoachDaily(C, { now: NOW, deps: deps() });
    expect(r.channel).toBe("What If");
    expect(r.recorded).toBe(7);
    expect(r.research.added).toBe(1);
    expect(r.studyVersion).toBe(1);
    expect((await db.learnMetric.findFirstOrThrow({ where: { agentId: A, kpi: "subscribers" } })).value).toBe(120);
    const doc = await db.learnDoc.findFirstOrThrow({ where: { agentId: A, kind: "study" } });
    expect((doc.body as { findings: { key: string; verdict: string }[] }).findings.find((f) => f.key === "question")?.verdict).toBe("a");
    expect(await db.learnLesson.count({ where: { agentId: A, key: { startsWith: "hard-yt-" } } })).toBe(5);
    const again = await yc.runCoachDaily(C, { now: NOW, deps: deps() });
    expect(again.studyVersion).toBeNull();
    expect(await db.learnMetric.count({ where: { agentId: A } })).toBe(7);
    await db.cost.create({ data: { agentId: A, category: "claude_api", amountCents: 20, currency: "EUR", note: "x", occurredAt: NOW } });
    calls.length = 0;
    await yc.runCoachDaily(C, { now: NOW, deps: deps() });
    expect(calls).toEqual([]);
  });

  it("propose: one organic test starts by itself, with the ready library videos as next choices; retro learns from the paper study", async () => {
    await setSetting("youtube.stats", stats);
    await setSetting("video.library", [{ business: "whatif", title: "Sun", ytTitle: "What if the Sun vanished?", videoUrl: "https://x/files/videos/a.mp4", savedAt: "2026-12-15" }]);
    await yc.runCoachDaily(C, { now: NOW, deps: deps() });
    const p = await yc.runCoachPropose(C, { now: NOW, deps: deps() });
    expect(p.proposed).toEqual(["Next 5 Shorts as a question"]);
    expect(await db.approval.count({ where: { agentId: A, kind: "learning_experiment" } })).toBe(0);
    expect((await db.learnExperiment.findFirstOrThrow({ where: { agentId: A, title: "Next 5 Shorts as a question" } })).status).toBe("running");
    expect(calls.find((c) => c.purpose === `${A}_propose`)?.prompt).toMatch(/What if the Sun vanished\?/);

    const r = await yc.runCoachRetro(C, { now: NOW, deps: deps() });
    expect(r.fresh).toBe(8);
    const won = await db.learnLesson.findUniqueOrThrow({ where: { agentId_key: { agentId: A, key: "taste-paper-question-a" } } });
    expect(won).toMatchObject({ status: "candidate", support: 1, polarity: "prefer" });
    const digest = await db.setting.findMany({ where: { key: { contains: `${A}-` } } });
    expect(JSON.stringify(digest[0]?.value)).toMatch(/What If-coach/);
  });

  it("retro without new videos gives no second vote from the same data", async () => {
    await setSetting("youtube.stats", { channels: [{ business: "whatif", title: "What If", subscribers: 120, list: vids.map((v) => ({ ...v, publishedAt: new Date(Date.parse(v.publishedAt) - 10 * 86_400_000).toISOString() })) }] });
    const r = await yc.runCoachRetro(C, { now: NOW, deps: deps() });
    expect(r.fresh).toBe(0);
    expect(r.paper).toEqual([]);
    expect(await db.learnLesson.count({ where: { agentId: A, key: { startsWith: "taste-paper-" } } })).toBe(0);
  });

  it("dashboard API: listed, scoreboard of 8 KPIs (What If: + views_48h), the paper study and today's cost", async () => {
    await setSetting("youtube.stats", stats);
    await yc.runCoachDaily(C, { now: new Date(), deps: deps(1, new Date()) });
    const app = express();
    app.use(express.json());
    learningRoutes(app, (_req, _res, next) => next());
    const server = app.listen(0);
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    try {
      const list = (await (await fetch(`${base}/api/learning`)).json()) as { agents: { id: string; businessId: string }[] };
      expect(list.agents.filter((a) => a.id.startsWith("yt-")).map((a) => [a.id, a.businessId])).toEqual([["yt-whatif", "whatif"], ["yt-sticks", "cartoon-content"], ["yt-roamgem", "roadgem"]]);
      const v = (await (await fetch(`${base}/api/learning/${A}`)).json()) as { scoreboard: unknown[]; study: { version: number; body: { findings: unknown[] } }; spentTodayCents: number };
      expect(v.scoreboard).toHaveLength(8); // What If also has views_48h (the optimiser's KPI, 22 Dec)
      expect(v.study.version).toBe(1);
      expect(v.study.body.findings.length).toBe(6);
      expect(v.spentTodayCents).toBeGreaterThan(0);
    } finally {
      server.close();
    }
  });
});
