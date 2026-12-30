// Overleg (16 Dec) against a real PostgreSQL (skipped without TEST_DATABASE_URL), with Claude faked: a kept lesson is shared
// with the related agents only and reaches their prompts as "van collega" (never as their own lesson); the nightly debate
// is bounded (2 rounds), the CEO's three outcomes, an escalation makes exactly one approval and Jarne's tap settles it, the
// daily cap stops it; the day tick answers questions, concludes, runs a pitch through the team to its finisher, starts new
// questions within the limits; the live list for the village, the dashboard API, the page and the CEO's briefing.
import type { AddressInfo } from "node:net";
import express from "express";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const NOW = new Date("2026-12-16T10:00:00Z");
const A = "ov-mkt-a", B = "ov-mkt-b", C = "ov-yt-c";

describe.skipIf(!url)("overleg (DB)", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const L = await import("../src/lib/learningLoop.js");
  const O = await import("../src/lib/overleg.js");
  const { decide } = await import("../src/lib/approvals.js");
  const { formatBriefing } = await import("../src/agents/ceo.js");
  const { overlegRoutes } = await import("../src/overlegRoutes.js");
  type Deps = import("../src/lib/overleg.js").OverlegDeps;
  type LDeps = import("../src/lib/learningLoop.js").LoopDeps;

  const loop = (id: string, businessId: string, roles: string[], name: string) => L.registerLoopAgent({
    id, businessId, name, about: `${name} for ${businessId}`, roles, kpis: [{ key: "views", label: "Views", better: "up" }], lenses: ["x"], hardLessons: [],
  });
  const a = loop(A, "ov-biz-a", ["marketing", "seo"], "Marketing A");
  const b = loop(B, "ov-biz-b", ["marketing", "seo"], "Marketing B");
  loop(C, "ov-biz-c", ["youtube"], "YouTube C");

  const calls: { purpose: string; prompt: string; model?: string; system?: string }[] = [];
  const answers: Record<string, unknown[]> = {};
  const fake = (cents = 1): Deps => ({
    json: (async (o: { purpose: string; prompt: string; model?: string; system?: string }) => {
      calls.push({ purpose: o.purpose, prompt: o.prompt, model: o.model, system: o.system });
      await db.cost.create({ data: { agentId: "ceo", category: "claude_api", amountCents: cents, currency: "EUR", note: o.purpose, occurredAt: NOW } });
      const q = answers[o.purpose];
      if (q?.length) return q.length > 1 ? q.shift() : q[0];
      if (o.purpose === "overleg_view") return { view: "In mijn cijfers werkt het ook.", stance: "agree", cites: ["taste-short", "https://invented.example/x"] };
      if (o.purpose === "overleg_critic") return { attack: "Te weinig data.", settled: false };
      if (o.purpose === "overleg_ceo") return { category: "guidance", summary: "Korte titels proberen.", guidance: "Test korte titels organisch in je eigen pagina's.", reason: "Beide zien het.", needs: [], forAgents: [A, B] };
      if (o.purpose === "overleg_reply") return { answer: "Bij ons werkte X.", cites: [] };
      if (o.purpose === "overleg_review") return { opinion: "Goed idee, maar de prijs is te hoog.", improvements: ["Start op €9"], verdict: "doubt" };
      if (o.purpose === "overleg_conclude") return { takeaway: "Ik test X in mijn eigen cijfers.", summary: "X testen." };
      if (o.purpose === "overleg_revise") return { plan: "Herzien plan: start op €9.", changes: "Prijs naar €9 dankzij Marketing B.", summary: "Herziene pitch." };
      if (o.purpose === "overleg_ask") return { ask: true, to: [B], topic: "Titels", question: "Welke titels werken bij jou?" };
      throw new Error(`unexpected ${o.purpose}`);
    }) as unknown as Deps["json"],
  });

  const reset = async () => {
    calls.length = 0;
    for (const k of Object.keys(answers)) delete answers[k];
    await db.councilThread.deleteMany({});
    for (const m of [db.learnEvidence, db.learnExperiment, db.learnLesson, db.learnMetric, db.learnDoc] as unknown as { deleteMany: (x: unknown) => Promise<unknown> }[]) await m.deleteMany({ where: { agentId: { in: [A, B, C] } } });
    await db.cost.deleteMany({ where: { OR: [{ agentId: { in: [A, B, C] } }, { agentId: "ceo", note: { startsWith: "overleg_" } }] } });
    await db.approval.deleteMany({ where: { OR: [{ kind: O.OVERLEG_APPROVAL_KIND }, { agentId: { in: [A, B, C] } }, { kind: "ov-test" }] } });
    await db.setting.deleteMany({ where: { OR: [{ key: O.OVERLEG_KEY }, { key: "overleg.turns" }, { key: { startsWith: "learn.ov-" } }, { key: { startsWith: "tg." } }] } });
    for (const id of ["ceo", A, B, C]) await db.agent.upsert({ where: { id }, create: { id, name: id, phase: 4 }, update: {} });
  };
  beforeEach(reset);
  afterAll(reset);

  const keepLesson = async (agentId: string) => {
    for (const why of ["week 1", "week 2"]) await L.learnSignals(agentId, [{ key: "taste-short", dir: "support", rule: "Korte titels winnen.", polarity: "prefer", why }], "outcome", NOW);
  };

  it("shares a kept lesson with related agents only, once, and they get it as a colleague's hypothesis", async () => {
    await keepLesson(A);
    await keepLesson(A); // already kept: no change, no second share
    const shares = await db.councilThread.findMany({ where: { kind: "share" } });
    expect(shares).toHaveLength(1);
    expect(shares[0].participants).toEqual([A]);
    expect(shares[0].audience).toContain(B);
    expect(shares[0].audience).not.toContain(C);
    expect(shares[0].topic).toMatch(/Les behouden: Korte titels winnen/);
    const notesB = await O.colleagueNotes(B, NOW);
    expect(notesB).toMatch(/van collega Marketing A: .*Korte titels winnen/);
    expect(notesB).toMatch(/NOT your own proven lessons/);
    expect(await O.colleagueNotes(C, NOW)).toBe("");
    // B's own lessons are untouched: a colleague's lesson is never B's lesson.
    expect(await db.learnLesson.count({ where: { agentId: B, key: "taste-short" } })).toBe(0);
    // ... and it reaches B's proposal prompt.
    const seen: string[] = [];
    const ldeps: LDeps = {
      research: (async () => ({ text: "", sources: [] })) as unknown as LDeps["research"],
      json: (async (o: { purpose: string; prompt: string }) => { seen.push(o.prompt); return { experiments: [] }; }) as unknown as LDeps["json"],
    };
    await L.runLoopProposals(b, { now: NOW, deps: ldeps, context: "ctx" });
    expect(seen[0]).toMatch(/van collega Marketing A/);
    // A proposal and strong evidence are shared too.
    await L.addEvidence(A, [{ url: "https://example.com/study", claim: "Short titles get 20% more clicks.", numbers: "+20% CTR, 2026" }], new Set(["https://example.com/study"]), "test");
    await L.proposeExperiment(a, { title: "Kortere titels", hypothesis: "Meer klikken", action: "Titels inkorten", metric: "views" }, NOW, { team: false });
    const kinds = (await db.councilThread.findMany({ where: { kind: "share" }, orderBy: { createdAt: "asc" } })).map((t) => t.topic.split(":")[0]);
    expect(kinds.sort()).toEqual(["Les behouden", "Nieuw bewijs", "Voorstel"]);
    // Some shares carry the real clock, some NOW; put all on NOW, or this breaks once NOW is over 14 days ago (30 Dec).
    await db.councilThread.updateMany({ where: { kind: "share" }, data: { createdAt: NOW } });
    expect((await L.loopView(b, new Date(NOW.getTime() + 1000))).colleagues.length).toBe(3);
  });

  it("debates a transferable lesson in at most 2 rounds, then the CEO decides within the rules and it is fed back", async () => {
    await keepLesson(A);
    const r = await O.runOverleg({ now: NOW, deps: fake() });
    expect(r.topics).toBe(1);
    expect(r.guidance).toBe(1);
    const n = (p: string) => calls.filter((c) => c.purpose === p).length;
    expect(n("overleg_view")).toBe(4); // A and B, two rounds
    expect(n("overleg_critic")).toBe(2);
    expect(n("overleg_ceo")).toBe(1);
    expect(calls.find((c) => c.purpose === "overleg_ceo")?.model).not.toBe(calls.find((c) => c.purpose === "overleg_view")?.model);
    const t = await db.councilThread.findFirstOrThrow({ where: { kind: "decision" }, include: { messages: true } });
    expect(t.status).toBe("decided");
    expect(t.rounds).toBe(2);
    expect(t.participants.sort()).toEqual([A, B].sort());
    // Only the agent's own cites are kept, never an invented URL.
    const views = t.messages.filter((m) => m.role === "view");
    expect(JSON.stringify(views.map((v) => v.cites))).not.toMatch(/invented/);
    expect((t.decision as { changed: string }).changed).toMatch(/Richtlijn/);
    expect(await O.colleagueNotes(B, NOW)).toMatch(/besluit van de CEO-agent \(Overleg\): Test korte titels/);
    // The share is used once: a second run the same night finds nothing new.
    calls.length = 0;
    expect((await O.runOverleg({ now: NOW, deps: fake() })).topics).toBe(0);
    expect(calls).toHaveLength(0);
    expect(await db.approval.count({ where: { kind: O.OVERLEG_APPROVAL_KIND } })).toBe(0);
  });

  it("stops after the critic settles it in round 1", async () => {
    await keepLesson(A);
    answers.overleg_critic = [{ attack: "Akkoord.", settled: true }];
    await O.runOverleg({ now: NOW, deps: fake() });
    expect(calls.filter((c) => c.purpose === "overleg_view")).toHaveLength(2);
    expect(calls.filter((c) => c.purpose === "overleg_critic")).toHaveLength(1);
  });

  it("escalates money to Jarne with exactly one approval, and his tap settles it", async () => {
    await keepLesson(A);
    answers.overleg_ceo = [{ category: "guidance", summary: "Advertenties proberen.", guidance: "Zet €5 per dag op advertenties.", reason: "Sneller.", needs: [], forAgents: [A] }];
    const r = await O.runOverleg({ now: NOW, deps: fake() });
    expect(r.jarne).toBe(1);
    const t = await db.councilThread.findFirstOrThrow({ where: { status: "escalated" } });
    const approvals = await db.approval.findMany({ where: { kind: O.OVERLEG_APPROVAL_KIND } });
    expect(approvals).toHaveLength(1);
    expect(approvals[0].details).toContain(`#overleg?thread=${t.id}`);
    expect(t.approvalId).toBe(approvals[0].id);
    // Re-runs never make a second approval.
    await O.runOverleg({ now: NOW, deps: fake() });
    await O.runOverleg({ now: new Date(NOW.getTime() + 86_400_000), deps: fake() });
    expect(await db.approval.count({ where: { kind: O.OVERLEG_APPROVAL_KIND } })).toBe(1);
    // In the CEO's briefing.
    const ov = await O.overlegOverview(NOW);
    expect(ov.escalations.map((e) => e.id)).toEqual([t.id]);
    const text = formatBriefing({ date: "d", revenue: { yesterday: 0, monthToDate: 0 }, costs: { yesterday: 0, monthToDate: 0 }, agents: [], incidents: [], opportunities: [], approvals: [], routify: null, overleg: ov });
    expect(text).toMatch(/Overleg tussen de agents/);
    expect(text).toMatch(/Wacht op jou: Geldt dit ook/);
    // Jarne approves: the thread is decided and the agents get it.
    O.registerOverlegExecutor();
    await decide(approvals[0].id, true);
    const after = await db.councilThread.findUniqueOrThrow({ where: { id: t.id } });
    expect(after.status).toBe("decided");
    expect((after.decision as { jarne: string }).jarne).toBe("approved");
    expect(await O.colleagueNotes(A, new Date(Date.now() + 1000))).toMatch(/Jarne keurde goed/);
  });

  it("a rejection on Telegram is picked up without a model", async () => {
    await keepLesson(A);
    answers.overleg_ceo = [{ category: "jarne", summary: "Nieuw platform.", guidance: "TikTok openen.", reason: "Bereik.", needs: ["platform"], forAgents: [A] }];
    await O.runOverleg({ now: NOW, deps: fake() });
    const t = await db.councilThread.findFirstOrThrow({ where: { status: "escalated" } });
    await db.approval.update({ where: { id: t.approvalId! }, data: { status: "rejected" } });
    expect(await O.syncEscalations(NOW)).toEqual({ approved: 0, rejected: 1 });
    expect((await db.councilThread.findUniqueOrThrow({ where: { id: t.id } })).status).toBe("decided");
  });

  it("no decision is not allowed: 'first measure' becomes the experiment that makes the data, with dates (Jarne, 22 Dec)", async () => {
    await keepLesson(A);
    answers.overleg_ceo = [{ category: "none", summary: "Te vroeg.", guidance: "Eerst meten, geen eigen data.", reason: "Geen data.", needs: [], forAgents: [] }];
    await O.runOverleg({ now: NOW, deps: fake() });
    const t = await db.councilThread.findFirstOrThrow({ where: { kind: "decision" }, include: { messages: true } });
    expect(t.status).toBe("decided");
    const d = t.decision as { category: string; guidance: string; outcome: { type: string; metric: string; until: string; agentId: string } };
    expect(d.category).toBe("guidance");
    expect(d.outcome).toMatchObject({ type: "experiment", metric: "views", until: "2026-12-30" });
    expect(d.guidance).toMatch(/^Experiment: test één verandering .* Meet: Views, tot 2026-12-30\.$/);
    expect(d.guidance).not.toMatch(/Eerst meten/);
    expect(t.messages.find((m) => m.role === "ceo")?.text).toMatch(/Experiment:/);
    // The CEO is told the rule in its prompt.
    expect(calls.find((c) => c.purpose === "overleg_ceo")?.system).toMatch(/Never 'first measure', never 'we wait'/);
  });


  it("a question nobody answers ends in 'niet doen' with the reason, and a due experiment gets its result (29 Dec)", async () => {
    await setSetting(O.OVERLEG_KEY, { questionsPerDay: 0 });
    answers.overleg_reply = [{ relevant: false, answer: "", cites: [] }];
    const q = await O.askColleagues({ from: A, to: [B], topic: "Titels", text: "Welke titels werken bij jullie?", now: NOW });
    for (let i = 0; i < 3; i++) await O.runOverlegTick({ now: NOW, deps: fake() });
    const silent = await db.councilThread.findUniqueOrThrow({ where: { id: q!.id } });
    expect(silent.status).toBe("decided");
    expect(silent.decision).toMatchObject({ category: "none", outcome: { type: "niet-doen" } });
    expect((silent.decision as { summary: string }).summary).toMatch(/^Niet doen: /);

    const end = new Date("2026-12-25T10:00:00Z");
    await L.recordMetrics(A, { views: 100 }, { now: new Date("2026-12-18T10:00:00Z") });
    const t = await db.councilThread.create({ data: { topic: "Korte titels", kind: "question", status: "decided", participants: [A, B], businessIds: [], audience: [], decidedAt: NOW,
      decision: { category: "guidance", summary: "s", guidance: "Test korte titels.", reason: "", needs: [], forAgents: [A], changed: "", by: A, at: NOW.toISOString(), outcome: { type: "experiment", agentId: A, metric: "views", metricLabel: "Views", until: "2026-12-23", baseline: 50, appliedAt: NOW.toISOString() } } } });
    expect(await O.settleOutcomes(new Date("2026-12-23T10:00:00Z"))).toBe(0); // still running
    expect(await O.settleOutcomes(end)).toBe(1);
    expect(await O.settleOutcomes(end)).toBe(0); // once
    const after = await db.councilThread.findUniqueOrThrow({ where: { id: t.id }, include: { messages: true } });
    expect(after.decision).toMatchObject({ outcome: { verdict: "gelukt", result: 100, baseline: 50 } });
    expect(after.messages.at(-1)!.text).toMatch(/^Uitslag op 2026-12-23: gelukt\. Views: 100 tegen 50 ervoor/);
  });

  it("a conclusion is work: it waits on the list until it is carried out, only then it is measured (30 Dec)", async () => {
    const mk = (topic: string, from: Date) => db.councilThread.create({ data: { topic, kind: "question", status: "decided", participants: [A, B], businessIds: [], audience: [], decidedAt: from, dedupeKey: `chain:ov:${topic}`,
      decision: { category: "guidance", summary: "s", guidance: `Doe ${topic}.`, reason: "", needs: [], forAgents: [A], changed: "", by: A, at: from.toISOString(), outcome: { type: "experiment", agentId: A, metric: "views", metricLabel: "Views", until: "2026-12-23", baseline: 50 } } } });
    const old = await mk("oud", new Date(NOW.getTime() - 86_400_000)), t = await mk("nieuw", NOW);
    expect(await O.openOutcomes(NOW)).toMatchObject([{ id: t.id, action: "Doe nieuw.", chain: true }]); // the newest speaks for its business
    await L.recordMetrics(A, { views: 80 }, { now: NOW });
    await O.carryOutOutcome(t.id, true, "staat live", NOW);
    const d = (await db.councilThread.findUniqueOrThrow({ where: { id: t.id } })).decision as { outcome: { baseline: number; until: string; appliedAt: string } };
    expect(d.outcome).toMatchObject({ baseline: 80, appliedAt: NOW.toISOString() });
    expect(d.outcome.until > "2026-12-23").toBe(true); // at least 14 days of running
    expect(await O.openOutcomes(NOW)).toEqual([]);
    // Never carried out: no verdict on a number it did not touch.
    expect(await O.settleOutcomes(new Date("2026-12-25T10:00:00Z"))).toBe(1);
    expect((await db.councilThread.findUniqueOrThrow({ where: { id: old.id } })).decision).toMatchObject({ outcome: { verdict: "niet uitgevoerd" } });
  });

  it("a business's broken step is never dropped because colleagues kept silent (30 Dec)", async () => {
    await setSetting(O.OVERLEG_KEY, { questionsPerDay: 0 });
    answers.overleg_reply = [{ relevant: false, answer: "", cites: [] }];
    const q = await O.askColleagues({ from: A, to: [B], topic: "Biz A: hoe openen we betaald?", text: "Breekt bij betaald", dedupeKey: "chain:ov-biz-a:1", now: NOW });
    for (let i = 0; i < 3; i++) await O.runOverlegTick({ now: NOW, deps: fake() });
    expect((await db.councilThread.findUniqueOrThrow({ where: { id: q!.id } })).decision).toMatchObject({ category: "guidance", outcome: { type: "experiment" } });
  });

  it("stops at the daily cap without a decision", async () => {
    await keepLesson(A);
    await setSetting(O.OVERLEG_KEY, { capCents: 1 });
    const r = await O.runOverleg({ now: NOW, deps: fake(2) });
    expect(r.capped).toMatch(/daglimiet Overleg/);
    expect(calls.map((c) => c.purpose)).toEqual(["overleg_view"]);
    const t = await db.councilThread.findFirstOrThrow({ where: { kind: "debate" }, include: { messages: true } });
    expect(t.status).toBe("open");
    expect(t.messages.some((m) => m.role === "system" && /Gestopt/.test(m.text))).toBe(true);
    // The day tick stops too.
    await O.askColleagues({ from: A, to: [B], topic: "Vraag", text: "Hoe?", now: NOW });
    calls.length = 0;
    const tick = await O.runOverlegTick({ now: NOW, deps: fake(2) });
    expect(tick.capped).toMatch(/daglimiet/);
    expect(calls).toHaveLength(0);
  });

  it("day tick: any agent asks any agent, they answer one step per tick, the asker concludes", async () => {
    const q = await O.askColleagues({ from: A, to: [B, C], topic: "Titels", text: "Welke titels werken bij jullie?", now: NOW });
    expect(q?.pendingFor).toEqual([B, C]);
    await setSetting(O.OVERLEG_KEY, { questionsPerDay: 0 });
    expect((await O.runOverlegTick({ now: NOW, deps: fake() })).steps).toBe(1);
    expect((await O.runOverlegTick({ now: NOW, deps: fake() })).steps).toBe(1);
    let t = await db.councilThread.findUniqueOrThrow({ where: { id: q!.id }, include: { messages: { orderBy: { createdAt: "asc" } } } });
    expect(t.messages.map((m) => `${m.author}:${m.role}`)).toEqual([`${A}:question`, `${B}:reply`, `${C}:reply`]);
    expect(t.pendingFor).toEqual([]);
    await O.runOverlegTick({ now: NOW, deps: fake() });
    t = await db.councilThread.findUniqueOrThrow({ where: { id: q!.id }, include: { messages: { orderBy: { createdAt: "asc" } } } });
    expect(t.status).toBe("decided");
    expect(t.messages.at(-1)?.role).toBe("conclusion");
    expect(await O.colleagueNotes(A, NOW)).toMatch(/Ik test X/);
  });

  it("day tick respects messages per agent per hour and starts new questions within the day's number", async () => {
    await setSetting(O.OVERLEG_KEY, { perAgentHour: 1, questionsPerDay: 1 });
    const q1 = await O.askColleagues({ from: A, to: [B], topic: "Een", text: "Eerste?", now: NOW });
    const q2 = await O.askColleagues({ from: C, to: [B], topic: "Twee", text: "Tweede?", now: NOW });
    await O.runOverlegTick({ now: NOW, deps: fake() });
    const pending = (await db.councilThread.findMany({ where: { id: { in: [q1!.id, q2!.id] } } })).map((t) => t.pendingFor.length).sort();
    expect(pending).toEqual([0, 1]); // B answered once this hour
    // Two questions today already: no new one (questionsPerDay = 1).
    expect(await db.councilThread.count({ where: { kind: "question", id: { notIn: [q1!.id, q2!.id] } } })).toBe(0);
    await db.councilMessage.deleteMany({});
    await db.councilThread.deleteMany({});
    calls.length = 0;
    const r = await O.runOverlegTick({ now: NOW, deps: fake() });
    expect(r.asked).toBeTruthy();
    const nq = await db.councilThread.findUniqueOrThrow({ where: { id: r.asked! } });
    expect(nq.pendingFor).toEqual([B]);
    const again = await O.runOverlegTick({ now: new Date(NOW.getTime() + 2 * 3600_000), deps: fake() });
    expect(again.asked).toBeNull(); // the day's one question is used
  });

  it("29 Dec: a business's broken step reaches the team once per 6 hours, and is answered in the same tick", async () => {
    await setSetting(O.OVERLEG_KEY, { questionsPerDay: 0 });
    const chain = { businessId: "ov-biz-a", name: "Biz A", source: "", landing: "", next: "", euro: "", fix: {}, steps: [{ key: "visits", label: "bezoeken", value: 9 }, { key: "paid", label: "betaald", value: 0 }], breakAt: "paid", breakLine: "Breekt bij betaald", fixLine: "", leakLine: null };
    const d = { ...fake(), chains: async () => [chain] };
    await O.runOverlegTick({ now: NOW, deps: d });
    await O.runOverlegTick({ now: new Date(NOW.getTime() + 60_000), deps: d });
    const t = await db.councilThread.findMany({ where: { dedupeKey: { startsWith: "chain:" } }, include: { messages: true } });
    expect(t).toHaveLength(1);
    expect(t[0].participants[0]).toBe(A);
    expect(t[0].messages.some((x) => x.role === "reply")).toBe(true);
    // A chain that cannot be read never stops the tick.
    expect((await O.runOverlegTick({ now: NOW, deps: { ...fake(), chains: async () => { throw new Error("weg"); } } })).capped).toBeNull();
  });

  it("nobody answers: the thread closes without an invented conclusion and nothing is fed back (28 Dec)", async () => {
    const q = await O.askColleagues({ from: A, to: [B], topic: "Titels", text: "Welke titels werken bij jullie?", now: NOW });
    await setSetting(O.OVERLEG_KEY, { questionsPerDay: 0 });
    answers.overleg_reply = [{ relevant: false, answer: "", cites: [] }];
    await O.runOverlegTick({ now: NOW, deps: fake() });
    await O.runOverlegTick({ now: NOW, deps: fake() });
    const t = await db.councilThread.findUniqueOrThrow({ where: { id: q!.id }, include: { messages: true } });
    expect(t).toMatchObject({ status: "decided", decision: { category: "none", guidance: "" } });
    expect(t.messages).toHaveLength(1);
    expect(calls.some((c) => c.purpose === "overleg_conclude")).toBe(false);
    expect(await O.colleagueNotes(A, NOW)).toBe("");
  });

  it("an agent speaks from its live numbers, and a plan never ends in the past (28 Dec)", async () => {
    await L.recordMetrics(A, { views: 72 }, { now: NOW });
    await setSetting(O.OVERLEG_KEY, { questionsPerDay: 0 });
    answers.overleg_conclude = [{ takeaway: "Start nu een test met 2 titels vanaf 2025-07-14, einddatum 2025-07-21, doel 10% meer.", summary: "Test tot 2025-07-21." }];
    const q = await O.askColleagues({ from: A, to: [B], topic: "Titels", text: "Welke titels werken bij jullie?", now: NOW });
    await O.runOverlegTick({ now: NOW, deps: fake() });
    await O.runOverlegTick({ now: NOW, deps: fake() });
    expect(calls.find((c) => c.purpose === "overleg_conclude")?.prompt).toMatch(/Views: 72/);
    const d = (await db.councilThread.findUniqueOrThrow({ where: { id: q!.id } })).decision as { guidance: string; summary: string };
    expect(d.guidance).toBe("Start nu een test met 2 titels vanaf 2026-12-17, einddatum 2026-12-30, doel 10% meer. Meet: Views.");
    expect(d.summary).not.toMatch(/2025/);
    // Once its dates have passed, the plan is no guidance any more.
    expect(await O.colleagueNotes(A, NOW)).toMatch(/2 titels/);
    expect(await O.colleagueNotes(A, new Date("2027-01-02T10:00:00Z"))).not.toMatch(/2 titels/);
  });

  it("the same question is not asked again, and a member that stands still neither asks nor is asked (28 Dec)", async () => {
    await O.askColleagues({ from: A, to: [B], topic: "Titels", text: "Welke titels werken bij jou?", now: new Date(NOW.getTime() - 86_400_000 * 2) });
    await db.councilThread.updateMany({ data: { status: "decided", pendingFor: [] } });
    const r = await O.runOverlegTick({ now: NOW, deps: fake() });
    const ask = calls.find((c) => c.purpose === "overleg_ask")!;
    if (ask.system!.includes("Marketing A")) { expect(ask.prompt).toMatch(/already asked in the last 14 days/); expect(r.asked).toBeNull(); }
    expect(O.isRepeat({ topic: "Lengte-test ≤66 s versus langere clips", text: "x" }, [{ topic: "Lengtetest: bewijs voor ≤66 s versus langere clips", text: "y" }])).toBe(true);
    expect(O.isRepeat({ topic: "Prijzen", text: "Welke prijs werkt?" }, [{ topic: "Titels", text: "Welke titels werken bij jou?" }])).toBe(false);
    O.registerCouncilMember({ id: "ov-still", name: "Still", businessId: null, roles: [], paused: async () => true });
    const awake = (await O.awakeMembers()).map((m) => m.id);
    expect(awake).toContain(A);
    expect(awake).not.toContain("ov-still");
  });

  it("the turn to ask goes round, also when an agent had nothing new to ask (28 Dec)", async () => {
    answers.overleg_ask = [{ ask: false, to: [], topic: "", question: "" }];
    for (let i = 0; i < 3; i++) await O.runOverlegTick({ now: new Date(NOW.getTime() + i * 1200_000), deps: fake() });
    const who = calls.filter((c) => c.purpose === "overleg_ask").map((c) => c.system!.split(".")[0]);
    expect(who).toHaveLength(3);
    expect(new Set(who).size).toBe(3);
  });

  it("a lesson of a parked business is no topic for the night and no note for colleagues (28 Dec)", async () => {
    O.registerCouncilMember({ id: "ov-parked", name: "Geparkeerd", businessId: "copy-trade", roles: ["marketing"] });
    await O.shareToCouncil({ agentId: "ov-parked", topic: "Les behouden: koop laat", text: "koop laat", importance: 3, dedupeKey: "ov-parked-1", now: NOW, links: [{ type: "lesson", ref: "x", event: "kept" }] as never });
    expect(await db.councilThread.count({ where: { kind: "share" } })).toBe(1);
    expect(await O.pickTopics(NOW, 5)).toEqual([]);
    expect(await O.colleagueNotes(A, NOW)).toBe("");
  });

  it("a pitch goes to the team first; only the revised plan reaches the finisher, with the thread link", async () => {
    const got: { plan: string; fromTeam: boolean; link: string; payload: unknown }[] = [];
    O.registerPitchFinisher("ov-test", async (t, r) => { got.push({ plan: r.plan, fromTeam: r.fromTeam, link: t.link, payload: t.payload }); return "naar Jarne"; });
    const p = await O.openPitch({ from: A, topic: "Nieuw product", plan: "Plan: start op €19.", finisher: "ov-test", payload: { x: 1 }, reviewers: [B, "ceo"], dedupeKey: "ov-pitch-1", now: NOW });
    expect((await O.openPitch({ from: A, topic: "Nieuw product", plan: "x", finisher: "ov-test", payload: {}, dedupeKey: "ov-pitch-1", now: NOW })).id).toBe(p.id);
    expect(p.pendingFor).toEqual([B, "ceo"]);
    await setSetting(O.OVERLEG_KEY, { questionsPerDay: 0 });
    for (let i = 0; i < 3; i++) await O.runOverlegTick({ now: NOW, deps: fake() }); // B, the CEO agent, then the revision
    expect(got).toHaveLength(1);
    expect(got[0]).toMatchObject({ plan: "Herzien plan: start op €9.", fromTeam: true, payload: { x: 1 } });
    expect(got[0].link).toContain(`#overleg?thread=${p.id}`);
    const t = await db.councilThread.findUniqueOrThrow({ where: { id: p.id }, include: { messages: { orderBy: { createdAt: "asc" } } } });
    expect(t.messages.map((m) => m.role)).toEqual(["pitch", "review", "review", "revision"]);
    expect(t.status).toBe("decided");
    expect((t.decision as { changed: string }).changed).toBe("naar Jarne");
    // A pitch nobody finished in 24 hours still goes on, without a model.
    const old = await O.openPitch({ from: A, topic: "Oud", plan: "Oud plan.", finisher: "ov-test", payload: {}, reviewers: [C], now: new Date(NOW.getTime() - 25 * 3600_000) });
    await db.councilMessage.create({ data: { threadId: old.id, author: C, role: "reply", text: "bezig", createdAt: NOW } });
    await setSetting(O.OVERLEG_KEY, { capCents: 0, questionsPerDay: 0 });
    const r = await O.runOverlegTick({ now: NOW, deps: fake() });
    expect(r.stale).toBe(1);
    expect(got.at(-1)).toMatchObject({ plan: "Oud plan.", fromTeam: false });
    // The generic finisher: a big proposal becomes one approval for Jarne, with the link.
    const p2 = await O.openPitch({ from: A, topic: "Groot voorstel", plan: "Doe Y.", finisher: "approval", payload: { agentId: A, kind: "ov-test", title: "Groot voorstel" }, reviewers: [B], now: NOW });
    await setSetting(O.OVERLEG_KEY, { questionsPerDay: 0 });
    for (let i = 0; i < 2; i++) await O.runOverlegTick({ now: new Date(NOW.getTime() + 2 * 3600_000), deps: fake() });
    const ap = await db.approval.findMany({ where: { kind: "ov-test" } });
    expect(ap).toHaveLength(1);
    expect(ap[0].details).toContain(`#overleg?thread=${p2.id}`);
  });

  it("lists live conversations for the village and serves the dashboard API", async () => {
    const q = await O.askColleagues({ from: A, to: [B], topic: "Live vraag", text: "Wat nu?", now: new Date() });
    await keepLesson(C);
    const live = await O.liveConversations(new Date(Date.now() + 1000), 30);
    expect(live.minutes).toBe(30);
    const conv = live.conversations.find((c) => c.threadId === q!.id)!;
    expect(conv).toMatchObject({ topic: "Live vraag", kind: "question", participants: [A, B], pendingFor: [B], speaker: A, lastMessage: { author: A, role: "question", text: "Wat nu?" } });
    const app = express();
    app.use(express.json());
    overlegRoutes(app, (_req, _res, next) => next());
    const server = app.listen(0);
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    try {
      const list = (await (await fetch(`${base}/api/overleg?agent=${B}`)).json()) as { threads: { id: string; participants: { name: string }[] }[]; members: { id: string; hears: { id: string }[] }[]; settings: { capCents: number } };
      expect(list.threads.map((t) => t.id)).toEqual([q!.id]);
      expect(list.threads[0].participants.map((p) => p.name)).toEqual(["Marketing A", "Marketing B"]);
      expect(list.settings.capCents).toBe(50);
      expect(list.members.find((m) => m.id === A)?.hears.map((h) => h.id)).toContain(B);
      const one = (await (await fetch(`${base}/api/overleg/threads/${q!.id}`)).json()) as { messages: { authorName: string; text: string }[] };
      expect(one.messages[0]).toMatchObject({ authorName: "Marketing A", text: "Wat nu?" });
      expect((await fetch(`${base}/api/overleg?status=nope`)).status).toBe(400);
      const lv = (await (await fetch(`${base}/api/overleg/live?minutes=60`)).json()) as { conversations: { threadId: string }[] };
      expect(lv.conversations.map((c) => c.threadId)).toContain(q!.id);
      const asked = (await (await fetch(`${base}/api/overleg/questions`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ topic: "Wat werkt voor B?", businessId: "ov-biz-b" }) })).json()) as { id: string };
      expect((await db.councilThread.findUniqueOrThrow({ where: { id: asked.id } })).pendingFor).toEqual([B]);
      const s = (await (await fetch(`${base}/api/overleg/settings`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ capCents: 999 }) })).json()) as { settings: { capCents: number } };
      expect(s.settings.capCents).toBe(100);
    } finally {
      server.close();
    }
  });

  it("renders the Overleg page from the API with h() text only", async () => {
    const q = await O.askColleagues({ from: A, to: [B], topic: "Pagina-vraag", text: "Hoe <b>vet</b>?", now: NOW });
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
    const g = globalThis as Record<string, unknown>;
    const list = JSON.parse(JSON.stringify({ ...(await O.overlegSummary(NOW)), threads: await O.listThreads({}) }));
    const view = JSON.parse(JSON.stringify(await O.threadView(q!.id)));
    g.Node = FakeNode;
    g.document = { createElement: (t: string) => new FakeNode(t), createTextNode: (t: string) => new FakeNode("#text", t), getElementById: () => null };
    g.window = { AGENCY_PREVIEW: { api: async (path: string) => (path.startsWith("/api/overleg/threads/") ? view : list) } };
    g.location = { hash: `#overleg?thread=${q!.id}` };
    try {
      // @ts-expect-error plain JS module without types
      const { renderOverleg } = await import("../src/dashboard/js/overleg.js");
      const box = new FakeNode("div");
      await renderOverleg(box);
      const text = box.textContent;
      for (const s of ["Pagina-vraag", "Marketing A", "Marketing B", "vraagt", "Hoe <b>vet</b>?", "Moet nog antwoorden", "Gesprekken", "Vraag het aan de agents", "Wie hoort wie"]) expect(text).toContain(s);
      expect(text).not.toMatch(/undefined|NaN/);
    } finally {
      delete g.window; delete g.document; delete g.Node; delete g.location;
    }
  });
});
