// Outliers at other channels against a real PostgreSQL (skipped without TEST_DATABASE_URL), YouTube and Claude faked:
// the scan confirms the reference channels through the API, reads their recent uploads once (cache), keeps the study as
// a doc version only when it changed and gives the proven outliers to the niche's coach as evidence; without access it
// changes nothing; the coach's proposal prompt carries the outliers and each new proposal gets scored hooks and titles;
// the dashboard API lists and saves the reference channels.
import type { AddressInfo } from "node:net";
import express from "express";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const NOW = new Date("2026-12-16T02:33:00Z");
const ago = (d: number) => new Date(NOW.getTime() - d * 86_400_000).toISOString();
const CH = "UC" + "b".repeat(22);
const W = "yt-whatif";

describe.skipIf(!url)("YouTube outliers (DB)", async () => {
  const { db, getSetting, setSetting } = await import("../src/db.js");
  const o = await import("../src/agents/ytOutliers.js");
  const yc = await import("../src/agents/youtubeCoach.js");
  const { COACH_CHANNELS } = await import("../src/lib/youtubeCoach.js");
  const { videoRoutes } = await import("../src/videoRoutes.js");
  type Deps = import("../src/lib/learningLoop.js").LoopDeps;
  type Api = import("../src/agents/ytOutliers.js").OutlierApi;

  const log = { info: async () => undefined, warn: async () => undefined, error: async () => undefined } as never;
  const ctx = { log, taskId: undefined };
  const calls: string[] = [];
  const videos = [...[1000, 1100, 900, 1000, 1000].map((views, i) => ({ id: `v${i}`, title: `Plain ${i}`, publishedAt: ago(5 + i), seconds: 40, views })),
    { id: "hit", title: "What if the Moon fell?", publishedAt: ago(6), seconds: 40, views: 25000 }];
  const api = (access = true): Api => ({
    access: async () => { calls.push("access"); return access ? { auth: { key: "k" }, via: "test" } : null; },
    lookupChannel: async (_a, ref) => { calls.push(`lookup ${ref}`); return ref === "@sciencechan" ? { id: CH, title: "Science Chan", uploads: "UU1", subscribers: 1, videos: 6 } : null; },
    recentUploadIds: async (_a, p) => { calls.push(`uploads ${p}`); return videos.map((v) => v.id); },
    publicVideos: async (_a, ids) => { calls.push(`videos ${ids.length}`); return videos; },
  });

  const reset = async () => {
    calls.length = 0;
    for (const m of [db.learnEvidence, db.learnExperiment, db.learnLesson, db.learnMetric, db.learnDoc] as unknown as { deleteMany: (a: unknown) => Promise<unknown> }[]) await m.deleteMany({ where: { agentId: W } });
    await db.learnDoc.deleteMany({ where: { agentId: "marketing", kind: { in: ["yt-outliers", "hooks"] } } });
    await db.cost.deleteMany({ where: { agentId: W } });
    await db.approval.deleteMany({ where: { agentId: W } });
    await db.setting.deleteMany({ where: { OR: [{ key: { startsWith: `learn.${W}` } }, { key: { startsWith: "tg." } }, { key: { in: ["youtube.stats", "video.library", "youtube.referenceChannels", "youtube.outliers.cache"] } }] } });
    await db.agent.upsert({ where: { id: W }, create: { id: W, name: "What If-coach", phase: 5 }, update: {} });
  };
  beforeEach(reset);
  afterAll(reset);

  it("no reference channels: no API call, an empty study once", async () => {
    const r = await o.outlierScanTask({}, ctx, api(), NOW);
    expect(calls).toEqual([]);
    expect(r).toMatchObject({ channels: 0, version: 1 });
    expect((await o.outlierScanTask({}, ctx, api(), NOW)).version).toBeNull();
  });

  it("confirms, reads once, keeps the top outliers, feeds the coach; a re-run reads from the cache", async () => {
    await setSetting("youtube.referenceChannels", { whatif: ["@sciencechan", "@nosuchchan"] });
    const r = await o.outlierScanTask({}, ctx, api(), NOW);
    expect(calls).toEqual(["access", "lookup @sciencechan", "lookup @nosuchchan", "uploads UU1", "videos 6"]);
    expect(r).toMatchObject({ channels: 2, version: 1, evidence: 1, strong: 1 });
    const refs = (await getSetting<Record<string, { input: string; id?: string; error?: string }[]>>("youtube.referenceChannels"))!;
    expect(refs.whatif[0]).toMatchObject({ input: "@sciencechan", id: CH, title: "Science Chan" });
    expect(refs.whatif[1]).toMatchObject({ input: "@nosuchchan", error: "YouTube kent dit kanaal niet" });
    const study = (await o.outlierStudy())!;
    expect(study.body.niches.whatif.top.map((v) => [v.title, v.ratio])).toEqual([["What if the Moon fell?", 25]]);
    expect(study.body.niches.whatif.channels.map((c) => c.title)).toEqual(["Science Chan", "@nosuchchan"]);
    expect(study.body.niches["the-sticks"].top).toEqual([]);
    const ev = await db.learnEvidence.findMany({ where: { agentId: W } });
    expect(ev.map((e) => [e.url, e.source])).toEqual([["https://youtube.com/watch?v=hit", "yt-outliers"]]);

    calls.length = 0;
    const again = await o.outlierScanTask({}, ctx, api(), new Date(NOW.getTime() + 3_600_000));
    expect(calls).toEqual(["access", "lookup @nosuchchan"]);
    expect(again.evidence).toBe(0);
  });

  it("without YouTube access nothing changes", async () => {
    await setSetting("youtube.referenceChannels", { whatif: ["@sciencechan"] });
    const r = await o.outlierScanTask({}, ctx, api(false), NOW);
    expect(r).toMatchObject({ skipped: "geen YouTube-toegang" });
    expect(await o.outlierStudy()).toBeNull();
  });

  it("the coach's proposal prompt carries the outliers; each new proposal gets scored hooks and titles", async () => {
    await setSetting("youtube.referenceChannels", { whatif: ["@sciencechan"] });
    await o.outlierScanTask({}, ctx, api(), NOW);
    const prompts: Record<string, string> = {};
    const deps: Deps = {
      research: (async () => ({ text: "", sources: [] })) as unknown as Deps["research"],
      json: (async (x: { purpose: string; prompt: string }) => {
        prompts[x.purpose] = x.prompt;
        await db.cost.create({ data: { agentId: W, category: "claude_api", amountCents: 0.1, currency: "EUR", note: x.purpose, occurredAt: NOW } });
        if (x.purpose.endsWith("_propose")) return { experiments: [{ title: "Next 5 Shorts on falling Moons", hypothesis: "h", action: "Make the next 5 What If Shorts about the Moon", metric: "recent_views", minLiftPct: 20, durationDays: 14, paid: false, dailyBudgetCents: 0, evidenceUrls: ["https://youtube.com/watch?v=hit"], lessonKey: "taste-moon", lessonRule: "Maan wint." }] };
        if (x.purpose.endsWith("_critic")) return { reviews: [{ index: 0, attack: "Eén kanaal.", score: 7, verdict: "pass" }] };
        if (x.purpose.endsWith("_hooks")) return { hooks: [{ text: "The Moon is falling.", score: 120, why: "25x outlier" }], titles: [{ text: "What if the Moon fell?", score: 88, why: "outlier" }] };
        throw new Error(`unexpected ${x.purpose}`);
      }) as unknown as Deps["json"],
    };
    const C = COACH_CHANNELS.find((c) => c.agentId === W)!;
    const r = await yc.runCoachPropose(C, { now: NOW, deps });
    expect(r.proposed).toEqual(["Next 5 Shorts on falling Moons"]);
    expect(prompts[`${W}_propose`]).toMatch(/Outliers at other channels in our niche/);
    expect(prompts[`${W}_propose`]).toMatch(/25x: "What if the Moon fell\?" \(Science Chan/);
    expect(prompts[`${W}_hooks`]).toMatch(/Next 5 Shorts on falling Moons/);
    const exp = await db.learnExperiment.findFirstOrThrow({ where: { agentId: W } });
    expect(exp.evidenceUrls).toEqual(["https://youtube.com/watch?v=hit"]);
    const doc = await db.learnDoc.findFirstOrThrow({ where: { agentId: W, kind: "hooks" } });
    expect(doc.body).toMatchObject({ niche: "whatif", experimentId: exp.id, hooks: [{ text: "The Moon is falling.", score: 100 }], titles: [{ score: 88 }] });
    expect((r as { hooks: number[] }).hooks).toEqual([1]);
  });

  it("a hook-scorer failure never undoes the proposal", async () => {
    const deps: Deps = {
      research: (async () => ({ text: "", sources: [] })) as unknown as Deps["research"],
      json: (async (x: { purpose: string }) => {
        if (x.purpose.endsWith("_propose")) return { experiments: [{ title: "Shorter titles", hypothesis: "h", action: "Titles under 30 characters", metric: "recent_views", minLiftPct: 20, durationDays: 14, paid: false, dailyBudgetCents: 0, evidenceUrls: [], lessonKey: "taste-short", lessonRule: "Kort wint." }] };
        if (x.purpose.endsWith("_critic")) return { reviews: [{ index: 0, attack: "ok", score: 7, verdict: "pass" }] };
        throw new Error("model down");
      }) as unknown as Deps["json"],
    };
    const r = await yc.runCoachPropose(COACH_CHANNELS.find((c) => c.agentId === W)!, { now: NOW, deps });
    expect(r.proposed).toEqual(["Shorter titles"]);
    expect(await db.learnDoc.count({ where: { agentId: W, kind: "hooks" } })).toBe(0);
  });

  it("dashboard API: the reference channels per niche, saved from the form; a bad niche refused", async () => {
    const app = express();
    app.use(express.json());
    videoRoutes(app, (_req, _res, next) => next());
    const server = app.listen(0);
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const post = (p: string, b: unknown) => fetch(`${base}${p}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b) });
    try {
      const saved = await post("/api/youtube/outliers/channels", { niche: "black-box-files", channels: "@mentourpilot\nhttps://www.youtube.com/watch?v=x" });
      expect(saved.status).toBe(200);
      expect(await saved.json()).toMatchObject({ refs: [{ input: "@mentourpilot" }], refused: ["https://www.youtube.com/watch?v=x"], checked: false });
      expect((await post("/api/youtube/outliers/channels", { niche: "nope", channels: "@x_chan" })).status).toBe(400);
      expect((await post("/api/youtube/outliers/score", { niche: "whatif", topic: "" })).status).toBe(400);
      const v = (await (await fetch(`${base}/api/youtube/outliers`)).json()) as { refs: Record<string, unknown[]>; study: unknown; niches: { id: string }[]; access: string | null };
      expect(v.refs["black-box-files"]).toEqual([{ input: "@mentourpilot" }]);
      expect(v.niches.map((n) => n.id)).toEqual(["whatif", "the-sticks", "black-box-files", "routify"]);
      expect(v.study).toBeNull();
    } finally {
      server.close();
    }
  });
});
