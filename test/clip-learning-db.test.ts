// Clipping learning against a real PostgreSQL (skipped without TEST_DATABASE_URL), Claude faked: KPIs and the paper study
// come from the clips the clipping agent stored (clipping.posted, the video library, youtube.stats, social.stats); the
// daily cap counts only the loop's own calls (clip picking never blocks learning); a proposal goes to Jarne and nothing is
// made, posted, published or submitted; the Sunday retro learns only with new live clips; the dashboard API shows it.
import type { AddressInfo } from "node:net";
import express from "express";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const NOW = new Date("2026-12-16T01:18:00Z");
const A = "clipping";
const KEYS = ["clipping.posted", "clipping.campaigns", "video.library", "youtube.stats", "social.stats"];

describe.skipIf(!url)("Clipping learning (DB)", async () => {
  const { db, getSetting, setSetting } = await import("../src/db.js");
  const cl = await import("../src/agents/clipLearning.js");
  const { spentToday } = await import("../src/lib/learningLoop.js");
  const { learningRoutes } = await import("../src/learningRoutes.js");
  type Deps = import("../src/lib/learningLoop.js").LoopDeps;

  const calls: { purpose: string; prompt: string }[] = [];
  const deps = (cents = 1): Deps => ({
    research: (async (o: { purpose: string; prompt: string }) => {
      calls.push(o);
      await db.cost.create({ data: { agentId: A, category: "claude_api", amountCents: cents, currency: "EUR", note: o.purpose, occurredAt: NOW } });
      return { text: "Shorts under 20 s are completed more often.", sources: [{ url: "https://example.org/shorts-length", title: "S" }] };
    }) as unknown as Deps["research"],
    json: (async (o: { purpose: string; prompt: string }) => {
      calls.push(o);
      await db.cost.create({ data: { agentId: A, category: "claude_api", amountCents: cents, currency: "EUR", note: o.purpose, occurredAt: NOW } });
      if (o.purpose.endsWith("_extract")) return { items: [{ url: "https://example.org/shorts-length", claim: "Shorts under 20 s are completed more often.", numbers: "20 s", dated: "2026", topic: "length" }] };
      if (o.purpose.endsWith("_propose")) return { experiments: [
        { title: "Repost winners", hypothesis: "h", action: "Repost the best Dune clip on Instagram", metric: "views_median_30d", minLiftPct: 20, durationDays: 14, paid: false, dailyBudgetCents: 0, evidenceUrls: [], lessonKey: "taste-repost", lessonRule: "x" },
        { title: "Question hooks for Dune", hypothesis: "Questions keep viewers", action: "Cut the next 6 Dune clips at 15-20 s with a question hook", metric: "views_median_30d", minLiftPct: 30, durationDays: 14, paid: false, dailyBudgetCents: 0, evidenceUrls: ["https://example.org/shorts-length"], lessonKey: "taste-question-hook", lessonRule: "Vraaghooks winnen." },
      ] };
      if (o.purpose.endsWith("_critic")) return { reviews: [{ index: 1, attack: "Weinig clips per week.", score: 7, verdict: "pass" }] };
      if (o.purpose.endsWith("_retro")) return { lessons: [], generatorNotes: "g", criticNotes: "c", summary: "Dune wint." };
      if (o.purpose.endsWith("_design")) return { experiments: [
        { lever: "hook", title: "Vraaghooks voor Dune", hypothesis: "Vragen houden kijkers", action: "Open de volgende 6 Dune-clips met een vraag", variants: ["Would you survive this?"], metric: "views_median_30d", minLiftPct: 30, durationDays: 14, lessonKey: "dune-q", lessonRule: "Vraaghooks winnen." },
      ] };
      throw new Error(`unexpected ${o.purpose}`);
    }) as unknown as Deps["json"],
  });

  /** 12 clips 3-6 days ago: 6 Dune Shorts (question hooks, ~2,000 views) and 6 Miki reels (podcast, ~200 views). */
  async function seedClips() {
    const posted = [], library = [], list = [], posts = [];
    for (let i = 0; i < 12; i++) {
      const dune = i < 6;
      const at = new Date(NOW.getTime() - (3 + (i % 4)) * 86_400_000).toISOString();
      const videoUrl = `https://brain.example/files/videos/clip-${i}.mp4`;
      const id = `vid${String(i).padStart(8, "0")}`;
      posted.push({ campaignId: dune ? "dune" : "miki", videoUrl, at, title: dune ? `Can you outrun the worm ${i}?` : `Most founders fail at sales ${i}`, platform: dune ? "youtube" : "instagram",
        postedUrl: dune ? `https://youtube.com/shorts/${id}` : `https://www.instagram.com/reel/R${i}/`, liveAt: at, ...(i % 2 ? { submittedAt: at } : {}) });
      library.push({ business: "clipping", title: "t", videoUrl, savedAt: at, note: dune ? `Dune, w.mp4 10-28 s, type POV` : `Miki, p.mp4 100-140 s (talk)` });
      if (dune) list.push({ id, title: "x", views: 2000 + i, privacy: "public", publishedAt: at, day: 40, seconds: 18 });
      else posts.push({ id: `p${i}`, title: "x", kind: "Reel", url: `https://www.instagram.com/reel/R${i}`, at, thumb: "", likes: 0, comments: 0, views: 200 + i, reach: null, day: 4 });
    }
    await setSetting("clipping.posted", posted);
    await setSetting("clipping.campaigns", [
      { id: "dune", name: "Dune Awakening", url: "https://x", active: true, kind: "gameplay", minSec: 10, maxSec: 45, brief: "b", types: [{ name: "POV", lines: [], show: "" }], hashtags: [], footage: [] },
      { id: "miki", name: "Miki Podcast", url: "https://y", active: true, kind: "talk", minSec: 15, maxSec: 55, brief: "b", types: [], hashtags: [], footage: [] },
    ]);
    await setSetting("video.library", library);
    await setSetting("youtube.stats", { channels: [{ business: "clipping", title: "clipzss", subscribers: 10, list }] });
    await setSetting("social.stats", { at: NOW.toISOString(), pages: [{ business: "clipping", page: "clipzss", facebook: null, instagram: { username: "clipssz83", followers: 5, insights: true, posts } }] });
  }

  const reset = async () => {
    calls.length = 0;
    for (const m of [db.learnEvidence, db.learnExperiment, db.learnLesson, db.learnMetric, db.learnDoc] as unknown as { deleteMany: (a: unknown) => Promise<unknown> }[]) await m.deleteMany({ where: { agentId: A } });
    await db.cost.deleteMany({ where: { agentId: A } });
    await db.approval.deleteMany({ where: { agentId: A, kind: "learning_experiment" } });
    await db.setting.deleteMany({ where: { OR: [{ key: { startsWith: `learn.${A}` } }, { key: { startsWith: "tg." } }, { key: { in: KEYS } }] } });
    await db.agent.upsert({ where: { id: A }, create: { id: A, name: "Clipping-agent", phase: 4 }, update: {} });
  };
  beforeEach(reset);
  afterAll(reset);

  it("daily: KPIs and the paper study from our own clips; the clip picking spend does not count against the learning cap", async () => {
    await seedClips();
    await db.cost.create({ data: { agentId: A, category: "claude_api", amountCents: 40, currency: "EUR", note: "clip kiezen: Dune Awakening", occurredAt: NOW } });
    const r = await cl.runClipLearnDaily({ now: NOW, deps: deps() });
    expect(r.clips).toBe(12);
    expect(r.recorded).toBe(6);
    expect(r.research.added).toBe(1);
    expect(r.studyVersion).toBe(1);
    // Experiment without asking (22 Dec): the daily step designed and started its own test (a hook: a work block applies it).
    expect(r.experiment).toMatchObject({ started: "Vraaghooks voor Dune", execution: "manual", lever: "hook" });
    expect(await spentToday(A, NOW)).toBe(3);
    const m = Object.fromEntries((await db.learnMetric.findMany({ where: { agentId: A } })).map((x) => [x.kpi, x.value]));
    expect(m).toMatchObject({ clips_7d: 12, live_pct_14d: 100, submitted_pct_14d: 50, clips_1k_30d: 6, views_day: 6 * 40 + 6 * 4 });
    const study = (await db.learnDoc.findFirstOrThrow({ where: { agentId: A, kind: "study" } })).body as { findings: { key: string; verdict: string }[]; groups: { title: string; rows: string[][] }[] };
    expect(study.findings.find((f) => f.key === "title-question")?.verdict).toBe("a");
    expect(study.groups[0].rows.map((x) => x[0]).sort()).toEqual(["Dune Awakening", "Miki Podcast"]);
    expect(await db.learnLesson.count({ where: { agentId: A, key: { startsWith: "hard-clip-" } } })).toBe(4);
    // Same data again: no new study version. At its own cap no model step runs.
    await db.cost.create({ data: { agentId: A, category: "claude_api", amountCents: 20, currency: "EUR", note: `${A}_x`, occurredAt: NOW } });
    calls.length = 0;
    expect((await cl.runClipLearnDaily({ now: NOW, deps: deps() })).studyVersion).toBeNull();
    expect(calls).toEqual([]);
  });

  it("propose: the repost dies at the hard gate, one test goes to Jarne; no clip is made, posted or submitted", async () => {
    await seedClips();
    const before = await Promise.all(KEYS.map((k) => getSetting(k)));
    const p = await cl.runClipLearnPropose({ now: NOW, deps: deps() });
    expect(p.proposed).toEqual(["Question hooks for Dune"]);
    // Organic and inside Jarne's boundary: it starts by itself (22 Dec), no approval.
    expect(await db.approval.count({ where: { agentId: A, kind: "learning_experiment" } })).toBe(0);
    expect(await db.learnExperiment.findFirstOrThrow({ where: { agentId: A, title: "Question hooks for Dune" } })).toMatchObject({ status: "running", autonomous: true });
    const prompt = calls.find((c) => c.purpose === `${A}_propose`)!.prompt;
    expect(prompt).toMatch(/Per campagne/);
    expect(prompt).toMatch(/Fixed by Jarne/);
    expect(prompt).toMatch(/Dune Awakening \(gameplay, 10-45 s; types: POV\)/);
    expect(await Promise.all(KEYS.map((k) => getSetting(k)))).toEqual(before);
    expect(await db.task.count({ where: { agentId: A, type: { in: ["clip_make", "clip_make_ig"] }, createdAt: { gte: new Date(Date.now() - 60_000) } } })).toBe(0);
  });

  it("retro: study and campaign lessons with new live clips, one digest line", async () => {
    await seedClips();
    const r = await cl.runClipLearnRetro({ now: NOW, deps: deps() });
    expect(r.fresh).toBe(12);
    const keys = (await db.learnLesson.findMany({ where: { agentId: A, key: { startsWith: "taste-paper-" } } })).map((l) => l.key);
    expect(keys).toEqual(expect.arrayContaining(["taste-paper-title-question-a", "taste-paper-views-campaign-dune"]));
    const digest = await db.setting.findMany({ where: { key: { contains: "clip-learn-" } } });
    expect(JSON.stringify(digest[0]?.value)).toMatch(/Clipping leert: 12 clips/);
  });

  it("retro without new live clips learns nothing from the same rows", async () => {
    const r = await cl.runClipLearnRetro({ now: NOW, deps: deps() });
    expect(r.fresh).toBe(0);
    expect(r.paper).toEqual([]);
  });

  it("dashboard API: scoreboard of 6 KPIs and the study with its tables", async () => {
    await seedClips();
    await cl.runClipLearnDaily({ now: NOW, deps: deps() });
    const app = express();
    learningRoutes(app, (_req, _res, next) => next());
    const server = app.listen(0);
    try {
      const v = (await (await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/learning/${A}`)).json()) as { agent: { name: string }; scoreboard: unknown[]; study: { body: { groups: { title: string }[] } } };
      expect(v.agent.name).toBe("Clipping (clipzss)");
      expect(v.scoreboard).toHaveLength(6);
      expect(v.study.body.groups.map((g) => g.title)).toEqual(["Per campagne", "Per openingstype", "Per platform"]);
    } finally {
      server.close();
    }
  });
});
