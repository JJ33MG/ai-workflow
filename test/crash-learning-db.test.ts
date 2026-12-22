// Crash Explainer learning against a real PostgreSQL (skipped without TEST_DATABASE_URL), Claude faked: the KPIs and the
// paper study come from our own sent e-mails, replies, bounces and orders; the daily cap counts only the loop's own calls
// (drafting never blocks learning); a proposal goes to Jarne and nothing is sent, drafted or changed; the Sunday retro
// learns from the study only with 20+ new e-mails; the dashboard API shows scoreboard, study and segments.
import type { AddressInfo } from "node:net";
import express from "express";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const NOW = new Date("2026-12-16T02:03:00Z");
const A = "crash-explainer";
const DOM = "lt-firm";

describe.skipIf(!url)("Crash Explainer learning (DB)", async () => {
  const { db, getSetting } = await import("../src/db.js");
  const cl = await import("../src/agents/crashLearning.js");
  const { spentToday } = await import("../src/lib/learningLoop.js");
  const { learningRoutes } = await import("../src/learningRoutes.js");
  type Deps = import("../src/lib/learningLoop.js").LoopDeps;

  const calls: { purpose: string; prompt: string }[] = [];
  const deps = (cents = 1): Deps => ({
    research: (async (o: { purpose: string; prompt: string }) => {
      calls.push(o);
      await db.cost.create({ data: { agentId: A, category: "claude_api", amountCents: cents, currency: "EUR", note: o.purpose, occurredAt: NOW } });
      return { text: "Cold e-mail reply rates to law firms are 1-3%.", sources: [{ url: "https://example.org/law-cold-email", title: "C" }] };
    }) as unknown as Deps["research"],
    json: (async (o: { purpose: string; prompt: string }) => {
      calls.push(o);
      await db.cost.create({ data: { agentId: A, category: "claude_api", amountCents: cents, currency: "EUR", note: o.purpose, occurredAt: NOW } });
      if (o.purpose.endsWith("_extract")) return { items: [{ url: "https://example.org/law-cold-email", claim: "Reply rates to law firms are 1-3%.", numbers: "1-3%", dated: "2026", topic: "benchmarks" }] };
      if (o.purpose.endsWith("_propose")) return { experiments: [
        { title: "Volume up", hypothesis: "h", action: "Increase the volume to 300 e-mails per day", metric: "reply_pct_14d", minLiftPct: 20, durationDays: 14, paid: false, dailyBudgetCents: 0, evidenceUrls: [], lessonKey: "taste-vol", lessonRule: "x" },
        { title: "Question subjects for Texas", hypothesis: "Questions get replies", action: "Use a short question as the subject for Texas firms", metric: "reply_pct_14d", minLiftPct: 30, durationDays: 14, paid: false, dailyBudgetCents: 0, evidenceUrls: ["https://example.org/law-cold-email"], lessonKey: "taste-question", lessonRule: "Vraagonderwerpen winnen." },
      ] };
      if (o.purpose.endsWith("_critic")) return { reviews: [{ index: 1, attack: "Kleine steekproef.", score: 7, verdict: "pass" }] };
      if (o.purpose.endsWith("_retro")) return { lessons: [], generatorNotes: "g", criticNotes: "c", summary: "Vragen winnen." };
      if (o.purpose.endsWith("_design")) return { experiments: [] }; // Experiment without asking (22 Dec): nothing designed here
      throw new Error(`unexpected ${o.purpose}`);
    }) as unknown as Deps["json"],
  });

  /** 50 sent e-mails 4-6 days ago: 25 question subjects to Texas (5 replies), 25 statements to Ohio (1 reply, 3 bounces), one order. */
  async function seedMail() {
    for (let i = 0; i < 50; i++) {
      const tx = i < 25;
      const lead = await db.crashLead.create({ data: { firmName: i % 2 ? "Smith & Jones Law Group" : "Law Office of Ann Smith", email: `info@${DOM}${i}.example`, website: `https://${DOM}${i}.example`, city: tx ? "Austin" : "Columbus", state: tx ? "TX" : "OH", sourceUrl: "https://x", source: "test", status: "sent", country: "US", timeZone: tx ? "America/Chicago" : "America/New_York" } });
      const sentAt = new Date(NOW.getTime() - (4 + (i % 3)) * 86_400_000);
      const e = await db.crashEmail.create({ data: { leadId: lead.id, subject: tx ? "A crash animation for your next case?" : "Crash animations for Ohio injury firms in 72 hours", body: "b", status: "sent", sentAt, mailbox: "hello@lt-mail.example" } });
      const kind = tx && i < 5 ? "reply" : !tx && i === 30 ? "reply" : !tx && i >= 40 && i < 43 ? "hard_bounce" : null;
      if (kind) await db.crashSendEvent.create({ data: { mailbox: "hello@lt-mail.example", domain: "lt-mail.example", emailId: e.id, recipient: lead.email, kind, at: sentAt } });
    }
    await db.crashOrder.create({ data: { firmName: "Smith", email: `partner@${DOM}1.example`, caseSummary: "s", filesLink: "https://x", createdAt: new Date(NOW.getTime() - 86_400_000) } });
  }

  const reset = async () => {
    calls.length = 0;
    for (const m of [db.learnEvidence, db.learnExperiment, db.learnLesson, db.learnMetric, db.learnDoc] as unknown as { deleteMany: (a: unknown) => Promise<unknown> }[]) await m.deleteMany({ where: { agentId: A } });
    const leads = await db.crashLead.findMany({ where: { email: { contains: `@${DOM}` } }, select: { id: true } });
    const emails = await db.crashEmail.findMany({ where: { leadId: { in: leads.map((l) => l.id) } }, select: { id: true } });
    await db.crashSendEvent.deleteMany({ where: { emailId: { in: emails.map((e) => e.id) } } });
    await db.crashEmail.deleteMany({ where: { id: { in: emails.map((e) => e.id) } } });
    await db.crashLead.deleteMany({ where: { id: { in: leads.map((l) => l.id) } } });
    await db.crashOrder.deleteMany({ where: { email: { contains: `@${DOM}` } } });
    await db.cost.deleteMany({ where: { agentId: A, OR: [{ note: { startsWith: `${A}_` } }, { note: "crash_email_draft" }] } });
    await db.approval.deleteMany({ where: { agentId: A, kind: "learning_experiment" } });
    await db.setting.deleteMany({ where: { OR: [{ key: { startsWith: `learn.${A}` } }, { key: { startsWith: "tg." } }] } });
    await db.agent.upsert({ where: { id: A }, create: { id: A, name: "Crash Explainer", phase: 4 }, update: {} });
  };
  beforeEach(reset);
  afterAll(reset);

  it("daily: KPIs and the paper study from our own e-mails; the drafting spend does not count against the learning cap", async () => {
    await seedMail();
    await db.cost.create({ data: { agentId: A, category: "claude_api", amountCents: 40, currency: "EUR", note: "crash_email_draft", occurredAt: NOW } });
    const r = await cl.runCrashLearnDaily({ now: NOW, deps: deps() });
    expect(r.sent).toBe(50);
    expect(r.recorded).toBe(7);
    expect(r.research.added).toBe(1);
    expect(r.studyVersion).toBe(1);
    // 22 Dec: the first-e-mail A/B (lib/crashAb.ts) is started here and is the agent's one running test, so no second
    // test is designed (one variable at a time): research and study only.
    expect(await spentToday(A, NOW)).toBe(2);
    expect(await db.learnExperiment.findMany({ where: { agentId: A, status: "running" }, select: { lessonKey: true } })).toEqual([{ lessonKey: "taste-crash-sample-first" }]);
    const m = Object.fromEntries((await db.learnMetric.findMany({ where: { agentId: A } })).map((x) => [x.kpi, x.value]));
    expect(m).toMatchObject({ sent_7d: 50, reply_pct_14d: 12, bounce_pct_14d: 6, orders_30d: 1, orders_per_100_30d: 2 });
    const study = (await db.learnDoc.findFirstOrThrow({ where: { agentId: A, kind: "study" } })).body as { findings: { key: string; verdict: string }[]; groups: { title: string }[] };
    expect(study.findings.find((f) => f.key === "subject-question")?.verdict).toBe("a");
    expect(study.groups.map((g) => g.title)).toContain("Per staat");
    expect(await db.learnLesson.count({ where: { agentId: A, key: { startsWith: "hard-crash-" } } })).toBe(5);
    // At its own cap no model step runs (the drafting cost alone never reached it).
    await db.cost.create({ data: { agentId: A, category: "claude_api", amountCents: 20, currency: "EUR", note: `${A}_x`, occurredAt: NOW } });
    calls.length = 0;
    expect((await cl.runCrashLearnDaily({ now: NOW, deps: deps() })).studyVersion).toBeNull();
    expect(calls).toEqual([]);
  });

  it("propose: the volume test dies at the hard gate, one test goes to Jarne; nothing is sent, drafted or changed", async () => {
    await seedMail();
    const before = { emails: await db.crashEmail.count(), events: await db.crashSendEvent.count(), sending: await getSetting("crashExplainer.sending"), settings: await getSetting("crashExplainer.settings") };
    const p = await cl.runCrashLearnPropose({ now: NOW, deps: deps() });
    expect(p.proposed).toEqual(["Question subjects for Texas"]);
    // Organic and inside Jarne's boundary: it starts by itself (22 Dec), no approval.
    expect(await db.approval.count({ where: { agentId: A, kind: "learning_experiment" } })).toBe(0);
    expect((await db.learnExperiment.findFirstOrThrow({ where: { agentId: A, title: "Question subjects for Texas" } })).status).toBe("running");
    const prompt = calls.find((c) => c.purpose === `${A}_propose`)!.prompt;
    expect(prompt).toMatch(/Per staat/);
    expect(prompt).toMatch(/Fixed by Jarne/);
    expect({ emails: await db.crashEmail.count(), events: await db.crashSendEvent.count(), sending: await getSetting("crashExplainer.sending"), settings: await getSetting("crashExplainer.settings") }).toEqual(before);
  });

  it("retro: study and segment lessons with 20+ new e-mails, one digest line", async () => {
    await seedMail();
    const r = await cl.runCrashLearnRetro({ now: NOW, deps: deps() });
    expect(r.fresh).toBe(50);
    const keys = (await db.learnLesson.findMany({ where: { agentId: A, key: { startsWith: "taste-paper-" } } })).map((l) => l.key);
    expect(keys).toEqual(expect.arrayContaining(["taste-paper-subject-question-a", "taste-paper-reply-state-tx"]));
    const digest = await db.setting.findMany({ where: { key: { contains: "crash-learn-" } } });
    expect(JSON.stringify(digest[0]?.value)).toMatch(/Crash Explainer leert: 50 mails/);
  });

  it("retro without new e-mails learns nothing from the same rows", async () => {
    const r = await cl.runCrashLearnRetro({ now: NOW, deps: deps() });
    expect(r.fresh).toBe(0);
    expect(r.paper).toEqual([]);
  });

  it("dashboard API: scoreboard of 7 KPIs, the study with its segment tables", async () => {
    await seedMail();
    await cl.runCrashLearnDaily({ now: NOW, deps: deps() });
    const app = express();
    learningRoutes(app, (_req, _res, next) => next());
    const server = app.listen(0);
    try {
      const v = (await (await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/learning/${A}`)).json()) as { agent: { name: string }; scoreboard: unknown[]; study: { body: { groups: { rows: string[][] }[] } } };
      expect(v.agent.name).toBe("Crash Explainer");
      expect(v.scoreboard).toHaveLength(7);
      expect(v.study.body.groups[1].rows.map((r) => r[0])).toEqual(["TX", "OH"]);
    } finally {
      server.close();
    }
  });
});
