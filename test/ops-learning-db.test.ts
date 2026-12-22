// CEO and Debug learning against a real PostgreSQL (skipped without TEST_DATABASE_URL), Claude faked: KPIs come from the
// task table (deploy noise left out), the Telegram log and the approvals; a repeated failure becomes one lesson candidate
// and a re-run never votes twice; research only on Wednesday; the cap counts only the loop's own calls (the briefing and
// the diagnoses never block learning); a proposal that would hide errors dies at the hard gate, one internal test goes to
// Jarne and no task, setting or policy changes; the Sunday retro leaves one digest line; the dashboard API shows both.
import type { AddressInfo } from "node:net";
import express from "express";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

// Far in the future, so only this test's rows fall in the windows. A Wednesday, 03:38 Prague.
const NOW = new Date("2031-06-18T01:38:00Z");
const THURSDAY = new Date("2031-06-19T01:38:00Z");
const H = 3_600_000;
const at = (h: number) => new Date(NOW.getTime() - h * H);
const IDS = ["ceo", "debug"];
const FAKE = ["zz-ops-a", "zz-ops-b"];

describe.skipIf(!url)("CEO and Debug learning (DB)", async () => {
  const { db, getSetting, setSetting } = await import("../src/db.js");
  const ol = await import("../src/agents/opsLearning.js");
  const { spentToday } = await import("../src/lib/learningLoop.js");
  const { learningRoutes } = await import("../src/learningRoutes.js");
  type Deps = import("../src/lib/learningLoop.js").LoopDeps;

  const calls: { purpose: string; prompt: string; agentId: string }[] = [];
  const deps = (cents = 1): Deps => ({
    research: (async (o: { purpose: string; prompt: string; agentId: string }) => {
      calls.push(o);
      await db.cost.create({ data: { agentId: o.agentId, category: "claude_api", amountCents: cents, currency: "EUR", note: o.purpose, occurredAt: NOW } });
      return { text: "Exponential backoff with jitter cuts repeat failures.", sources: [{ url: "https://example.org/backoff", title: "B" }] };
    }) as unknown as Deps["research"],
    json: (async (o: { purpose: string; prompt: string; agentId: string }) => {
      calls.push(o);
      await db.cost.create({ data: { agentId: o.agentId, category: "claude_api", amountCents: cents, currency: "EUR", note: o.purpose, occurredAt: NOW } });
      if (o.purpose.endsWith("_extract")) return { items: [{ url: "https://example.org/backoff", claim: "Backoff with jitter cuts repeat failures.", numbers: "-40%", dated: "2026", topic: "retries" }] };
      if (o.purpose.endsWith("_propose")) return { experiments: [
        { title: "Quiet the poller", hypothesis: "h", action: "Suppress errors from the upload task for a week", metric: "incidents_7d", minLiftPct: 20, durationDays: 14, paid: false, dailyBudgetCents: 0, evidenceUrls: [], lessonKey: "taste-hide", lessonRule: "x" },
        { title: "No retry on quota errors", hypothesis: "Quota errors never pass on a retry", action: "Do not retry zz-ops-a:upload on quotaExceeded; wait for the next day's quota instead", metric: "escalated_7d", minLiftPct: 30, durationDays: 14, paid: false, dailyBudgetCents: 0, evidenceUrls: ["https://example.org/backoff"], lessonKey: "taste-no-quota-retry", lessonRule: "Quota-fouten niet opnieuw proberen." },
      ] };
      if (o.purpose.endsWith("_critic")) return { reviews: [{ index: 1, attack: "Weinig incidenten per week.", score: 7, verdict: "pass" }] };
      if (o.purpose.endsWith("_retro")) return { lessons: [], generatorNotes: "g", criticNotes: "c", summary: "Minder herhaalde fouten." };
      if (o.purpose.endsWith("_design")) return { experiments: [] }; // Experiment without asking (22 Dec): nothing designed here
      throw new Error(`unexpected ${o.purpose}`);
    }) as unknown as Deps["json"],
  });

  async function seed() {
    const t = (agentId: string, type: string, status: string, h: number, o: { attempts?: number; error?: string | null; finishedAt?: Date | null } = {}) =>
      db.task.create({ data: { agentId, type, status, attempts: o.attempts ?? 1, maxAttempts: 3, error: o.error ?? null, createdAt: at(h), runAfter: at(h), finishedAt: o.finishedAt === undefined ? at(h - 0.5) : o.finishedAt } });
    await t("zz-ops-a", "upload", "escalated", 60, { attempts: 3, error: "quotaExceeded: daily limit" });
    await t("zz-ops-a", "upload", "done", 50, { finishedAt: at(48) }); // fixes the first one after 12 hours
    await t("zz-ops-a", "upload", "escalated", 20, { attempts: 3, error: "quotaExceeded: daily limit" });
    await t("zz-ops-b", "scan", "done", 30, { attempts: 2, finishedAt: at(29) }); // saved by a retry
    await t("zz-ops-b", "scan", "dismissed", 10, { error: "onderbroken door een deploy; de volgende ronde neemt het over" }); // noise
    // Telegram: 2 of the last 6 days at the cap of 8.
    for (let d = 1; d <= 2; d++) for (let i = 0; i < 8; i++) {
      const when = new Date(NOW.getTime() - d * 24 * H + 10 * H + i * 60_000);
      await setSetting(`tg.log.${String(when.getTime()).padStart(14, "0")}.zz${d}${i}`, { at: when.toISOString(), category: "approval", kind: "x", text: "t", status: "sent" });
    }
    await db.approval.create({ data: { agentId: "zz-ops-a", kind: "zz_post", title: "a", details: "d", status: "executed", createdAt: at(30), decidedAt: at(26) } });
    await db.approval.create({ data: { agentId: "zz-ops-a", kind: "zz_wait", title: "b", details: "d", status: "pending", createdAt: at(80) } });
    await db.approval.create({ data: { agentId: "zz-ops-a", kind: "zz_wait", title: "c", details: "d", status: "pending", createdAt: at(60) } });
  }

  const reset = async () => {
    calls.length = 0;
    for (const m of [db.learnEvidence, db.learnExperiment, db.learnLesson, db.learnMetric, db.learnDoc] as unknown as { deleteMany: (a: unknown) => Promise<unknown> }[]) await m.deleteMany({ where: { agentId: { in: IDS } } });
    await db.cost.deleteMany({ where: { agentId: { in: IDS }, occurredAt: { gte: new Date("2031-01-01") } } });
    await db.approval.deleteMany({ where: { OR: [{ agentId: { in: [...IDS, ...FAKE] } }, { status: "pending" }] } });
    await db.task.deleteMany({ where: { OR: [{ agentId: { in: FAKE } }, { createdAt: { gte: new Date("2031-01-01") } }] } });
    await db.setting.deleteMany({ where: { OR: [...IDS.map((id) => ({ key: { startsWith: `learn.${id}.` } })), { key: { startsWith: "tg." } }, { key: "telegram.policy" }] } });
    for (const id of [...IDS, ...FAKE]) await db.agent.upsert({ where: { id }, create: { id, name: id, phase: 1 }, update: {} });
  };
  beforeEach(reset);
  afterAll(reset);

  it("debug daily: KPIs from the task table, one lesson candidate per repeated failure, no second vote on a re-run", async () => {
    await seed();
    // The diagnoses spend under the same agent id: they never count against the learning cap.
    await db.cost.create({ data: { agentId: "debug", category: "claude_api", amountCents: 40, currency: "EUR", note: "escalation_diagnosis", occurredAt: NOW } });
    const r = await ol.runDebugLearnDaily({ now: NOW, deps: deps() });
    expect(r.recorded).toBe(6);
    expect(r.votes).toEqual(["taste-incident-zz-ops-a-upload"]);
    expect(r.research?.added).toBe(1);
    expect(r.studyVersion).toBe(1);
    expect(await spentToday("debug", NOW)).toBe(3);
    const m = Object.fromEntries((await db.learnMetric.findMany({ where: { agentId: "debug" } })).map((x) => [x.kpi, x.value]));
    expect(m).toMatchObject({ incidents_7d: 3, open_incidents: 1, escalated_7d: 2, repeat_patterns_7d: 1, fix_hours_median_14d: 6.5 });
    const lesson = await db.learnLesson.findUniqueOrThrow({ where: { agentId_key: { agentId: "debug", key: "taste-incident-zz-ops-a-upload" } } });
    expect(lesson).toMatchObject({ status: "candidate", support: 1, polarity: "avoid" });
    expect(lesson.rule).toMatch(/zz-ops-a:upload faalde 2× in 7 dagen/);
    expect(await db.learnLesson.count({ where: { agentId: "debug", key: { startsWith: "hard-ops-" } } })).toBe(4);
    const study = (await db.learnDoc.findFirstOrThrow({ where: { agentId: "debug", kind: "study" } })).body as { groups: { title: string; rows: string[][] }[] };
    expect(study.groups[0].rows[0][0]).toBe("zz-ops-a:upload");
    // Re-run: same data, no new vote and no new study version. Thursday: no research.
    const again = await ol.runDebugLearnDaily({ now: NOW, deps: deps() });
    expect(again.votes).toEqual([]);
    expect(again.studyVersion).toBeNull();
    expect((await db.learnLesson.findUniqueOrThrow({ where: { agentId_key: { agentId: "debug", key: "taste-incident-zz-ops-a-upload" } } })).support).toBe(1);
    calls.length = 0;
    expect((await ol.runDebugLearnDaily({ now: THURSDAY, deps: deps() })).research).toBeNull();
    // Only the experiment design (22 Dec: no test runs yet, so it tries to start one every day).
    expect(calls.map((c) => (c as { purpose: string }).purpose)).toEqual(["debug_design"]);
  });

  it("ceo daily: Telegram against the cap and approvals answered; the cap and the waiting kind become lesson candidates", async () => {
    await seed();
    await db.cost.create({ data: { agentId: "ceo", category: "claude_api", amountCents: 40, currency: "EUR", note: "briefing_focus", occurredAt: NOW } });
    await db.cost.create({ data: { agentId: "ceo", category: "claude_api", amountCents: 40, currency: "EUR", note: "overleg_ceo", occurredAt: NOW } });
    const r = await ol.runCeoLearnDaily({ now: NOW, deps: deps() });
    expect(r.recorded).toBe(6);
    expect(r.votes.sort()).toEqual(["taste-approval-wait-zz-wait", "taste-telegram-cap"]);
    expect(await spentToday("ceo", NOW)).toBe(3);
    const m = Object.fromEntries((await db.learnMetric.findMany({ where: { agentId: "ceo" } })).map((x) => [x.kpi, x.value]));
    expect(m).toMatchObject({ tg_cap_days: 2, approvals_waiting_48h: 2, approval_hours_median: 4 });
    expect(m.tg_per_day).toBeCloseTo(16 / 6, 1);
    expect(m.approvals_answered_pct).toBeCloseTo(100 / 3, 1);
    expect(await db.learnLesson.count({ where: { agentId: "ceo", key: { in: ["hard-ceo-telegram", "hard-ceo-urgent", "hard-ops-approvals"] } } })).toBe(3);
  });

  it("debug propose: hiding errors dies at the hard gate, one internal test goes to Jarne; no task, setting or policy changes", async () => {
    await seed();
    const before = { tasks: await db.task.count(), policy: await getSetting("telegram.policy"), statuses: (await db.task.findMany({ where: { agentId: { in: FAKE } }, orderBy: { createdAt: "asc" } })).map((t) => t.status) };
    const p = await ol.runDebugLearnPropose({ now: NOW, deps: deps() });
    expect(p.proposed).toEqual(["No retry on quota errors"]);
    // Organic and inside Jarne's boundary: it starts by itself (22 Dec), as a manual lever (a work block applies it).
    expect(await db.approval.count({ where: { agentId: "debug", kind: "learning_experiment" } })).toBe(0);
    expect(await db.learnExperiment.findFirstOrThrow({ where: { agentId: "debug", title: "No retry on quota errors" } })).toMatchObject({ status: "running", execution: "manual" });
    const prompt = calls.find((c) => c.purpose === "debug_propose")!.prompt;
    expect(prompt).toMatch(/Herhaalde fouten/);
    expect(prompt).toMatch(/zz-ops-a:upload/);
    expect(prompt).toMatch(/Fixed \(never part of a test\)/);
    expect(await db.task.count()).toBe(before.tasks);
    expect(await getSetting("telegram.policy")).toEqual(before.policy);
    expect((await db.task.findMany({ where: { agentId: { in: FAKE } }, orderBy: { createdAt: "asc" } })).map((t) => t.status)).toEqual(before.statuses);
  });

  it("retro: one digest line each", async () => {
    await seed();
    await ol.runDebugLearnRetro({ now: NOW, deps: deps() });
    await ol.runCeoLearnRetro({ now: NOW, deps: deps() });
    const digest = JSON.stringify((await db.setting.findMany({ where: { key: { contains: "-learn-" } } })).map((s) => s.value));
    expect(digest).toMatch(/Debug leert: 3 incidenten \(7 d\)/);
    expect(digest).toMatch(/CEO leert: .*2 dag\(en\) aan de limiet/);
  });

  it("dashboard API: both agents with 6 KPIs and their post-mortem tables", async () => {
    await seed();
    await ol.runDebugLearnDaily({ now: NOW, deps: deps() });
    await ol.runCeoLearnDaily({ now: NOW, deps: deps() });
    const app = express();
    learningRoutes(app, (_req, _res, next) => next());
    const server = app.listen(0);
    try {
      const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/learning`;
      const list = (await (await fetch(base)).json()) as { agents: { id: string }[] };
      expect(list.agents.map((a) => a.id)).toEqual(expect.arrayContaining(IDS));
      const d = (await (await fetch(`${base}/debug`)).json()) as { agent: { name: string }; scoreboard: unknown[]; study: { body: { groups: { title: string }[] } } };
      expect(d.agent.name).toBe("Debug-agent");
      expect(d.scoreboard).toHaveLength(6);
      expect(d.study.body.groups.map((g) => g.title)).toEqual(["Herhaalde fouten (7 dagen)", "Per agent (7 dagen)"]);
      const c = (await (await fetch(`${base}/ceo`)).json()) as { agent: { name: string }; study: { body: { groups: { title: string }[] } } };
      expect(c.agent.name).toBe("CEO-agent");
      expect(c.study.body.groups.map((g) => g.title)).toEqual(["Telegram per dag", "Goedkeuringen per soort (14 dagen)"]);
    } finally {
      server.close();
    }
  });

  it("dashboard block on Agents: both learning blocks render in Dutch with the post-mortem, no undefined or NaN", async () => {
    await seed();
    await ol.runDebugLearnDaily({ now: NOW, deps: deps() });
    await ol.runCeoLearnDaily({ now: NOW, deps: deps() });
    const { loopAgent, loopView } = await import("../src/lib/learningLoop.js");
    const views: Record<string, unknown> = {};
    for (const id of IDS) views[`/api/learning/${id}`] = JSON.parse(JSON.stringify(await loopView(loopAgent(id)!, NOW)));
    class FakeNode {
      children: FakeNode[] = [];
      constructor(public tag: string, public text = "") {}
      append(...xs: FakeNode[]) { this.children.push(...xs); }
      replaceChildren(...xs: FakeNode[]) { this.children = xs; }
      setAttribute() {}
      addEventListener() {}
      get textContent(): string { return this.text + this.children.map((c) => c.textContent).join(" "); }
    }
    const g = globalThis as Record<string, unknown>;
    g.Node = FakeNode;
    g.document = { createElement: (t: string) => new FakeNode(t), createTextNode: (t: string) => new FakeNode("#text", t), createElementNS: (_n: string, t: string) => new FakeNode(t), getElementById: () => null };
    g.window = { AGENCY_PREVIEW: { api: async (path: string) => views[path] ?? {} } };
    try {
      // @ts-expect-error plain JS module without types
      const { renderLearning } = await import("../src/dashboard/js/learning.js");
      const dbg = new FakeNode("div"), ceo = new FakeNode("div");
      await renderLearning("debug", dbg);
      await renderLearning("ceo", ceo);
      for (const s of ["Debug-agent: leert elke dag", "Hersteltijd", "Herhaalde fouten (7 dagen)", "zz-ops-a:upload", "verbergen", "geeft niets uit en post niets zelf"]) expect(dbg.textContent).toContain(s);
      for (const s of ["CEO-agent: leert elke dag", "Dagen aan de daglimiet", "Telegram per dag", "zz_wait", "stille uren"]) expect(ceo.textContent).toContain(s);
      expect(`${dbg.textContent} ${ceo.textContent}`).not.toMatch(/undefined|NaN|laden mislukt/);
    } finally {
      delete g.window; delete g.document; delete g.Node;
    }
    const html = (await import("node:fs")).readFileSync(new URL("../src/dashboard/index.html", import.meta.url), "utf8");
    const section = html.slice(html.indexOf('id="section-agents"'), html.indexOf("</section>", html.indexOf('id="section-agents"')));
    expect(section).toContain('id="agents-learning-ceo"');
    expect(section).toContain('id="agents-learning-debug"');
    const app = (await import("node:fs")).readFileSync(new URL("../src/dashboard/app.js", import.meta.url), "utf8");
    expect(app).toMatch(/renderLearning\(id, `agents-learning-\$\{id\}`\)/);
  });
});
