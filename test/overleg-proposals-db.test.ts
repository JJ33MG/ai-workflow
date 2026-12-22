// Big proposals through the team first (Jarne, 16 Dec: "naar het team komt om het te pitchen ... en dan pas komt hij met
// een plan naar mij"), against a real PostgreSQL (skipped without TEST_DATABASE_URL), Claude faked: a learning loop's test
// and a marketing strategist's batch become an Overleg pitch, not an approval; the team reviews, the agent revises, then
// exactly ONE approval reaches Jarne with the revised plan, the exact budget and the thread link, tied to the test or the
// batch so his tap (or reject) works as before; 24 hours without the team sends the original; a proposal Jarne already
// decided on the dashboard sends nothing; small RoamGem texts stay auto-approved and are shared; pitchToTeam off = as before.
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const NOW = new Date("2026-12-16T10:00:00Z");
const A = "ovp-loop-a", B = "ovp-loop-b";

describe.skipIf(!url)("overleg: big proposals through the team (DB)", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const L = await import("../src/lib/learningLoop.js");
  const O = await import("../src/lib/overleg.js");
  const M = await import("../src/agents/siteMarketing.js");
  const { decide } = await import("../src/lib/approvals.js");
  type Deps = import("../src/lib/overleg.js").OverlegDeps;
  type LDeps = import("../src/lib/learningLoop.js").LoopDeps;

  const loop = (id: string, businessId: string, name: string) => L.registerLoopAgent({
    id, businessId, name, about: `${name} for ${businessId}`, roles: ["ovp-growth"], kpis: [{ key: "views", label: "Views", better: "up" }], lenses: ["x"], hardLessons: [],
  });
  const a = loop(A, "ovp-biz-a", "Groei A");
  loop(B, "ovp-biz-b", "Groei B");
  const CE = M.SITES.find((s) => s.businessId === "crash-explainer")!;
  const RG = M.SITES.find((s) => s.businessId === "roadgem")!;
  const SITE_IDS = [CE.agentId, RG.agentId];

  const calls: string[] = [];
  const fake = (): Deps => ({
    json: (async (o: { purpose: string }) => {
      calls.push(o.purpose);
      await db.cost.create({ data: { agentId: "ceo", category: "claude_api", amountCents: 0.1, currency: "EUR", note: o.purpose, occurredAt: NOW } });
      if (o.purpose === "overleg_review") return { opinion: "Goed, maar meet ook de klikken.", improvements: ["Meet ook CTR"], verdict: "doubt" };
      if (o.purpose === "overleg_revise") return { plan: "Herzien: titels inkorten en ook CTR meten.", changes: "CTR erbij dankzij Groei B.", summary: "Kortere titels, met CTR erbij." };
      throw new Error(`unexpected ${o.purpose}`);
    }) as unknown as Deps["json"],
  });
  const ticks = async (threadId: string, at = NOW) => {
    for (let i = 0; i < 6; i++) {
      if ((await db.councilThread.findUniqueOrThrow({ where: { id: threadId } })).status === "decided") return;
      await O.runOverlegTick({ now: at, deps: fake() });
    }
  };

  const reset = async () => {
    calls.length = 0;
    await db.councilMessage.deleteMany({});
    await db.councilThread.deleteMany({});
    const ids = [A, B, ...SITE_IDS];
    for (const m of [db.learnEvidence, db.learnExperiment, db.learnLesson, db.learnMetric, db.learnDoc] as unknown as { deleteMany: (x: unknown) => Promise<unknown> }[]) await m.deleteMany({ where: { agentId: { in: ids } } });
    await db.cost.deleteMany({ where: { OR: [{ agentId: { in: ids } }, { agentId: "ceo", note: { startsWith: "overleg_" } }] } });
    await db.approval.deleteMany({ where: { agentId: { in: ids } } });
    await db.setting.deleteMany({ where: { OR: [{ key: O.OVERLEG_KEY }, { key: { startsWith: "learn.ovp-" } }, ...SITE_IDS.map((id) => ({ key: { startsWith: `learn.${id}` } })), { key: { startsWith: "mkt." } }, { key: { startsWith: "tg." } }] } });
    for (const id of ["ceo", ...ids]) await db.agent.upsert({ where: { id }, create: { id, name: id, phase: 4 }, update: {} });
    await setSetting(O.OVERLEG_KEY, { questionsPerDay: 0, tickSteps: 8, perAgentHour: 8 });
  };
  beforeEach(reset);
  afterAll(async () => { await reset(); await db.setting.deleteMany({ where: { key: O.OVERLEG_KEY } }); });

  it("a paid test goes to the team first; only the revised plan reaches Jarne, once, with the exact budget and the link", async () => {
    const e = await L.proposeExperiment(a, { title: "Kortere titels", hypothesis: "Meer klikken", action: "Titels inkorten en €5 boost", metric: "views", paid: true, dailyBudgetCents: 500, durationDays: 7 }, NOW);
    expect(e.approvalId).toBeNull();
    expect(await db.approval.count({ where: { agentId: A } })).toBe(0);
    const t = await db.councilThread.findUniqueOrThrow({ where: { id: e.threadId! }, include: { messages: true } });
    expect(t).toMatchObject({ kind: "pitch", finisher: "approval", status: "open" });
    expect(t.participants[0]).toBe(A);
    expect(t.pendingFor).toContain(B); // its colleague (shared role)
    expect(t.pendingFor).toContain("ceo");
    expect(t.messages[0].text).toMatch(/€5,00\/dag × 7 = €35,00/);
    // No separate share: the team sees it in the pitch.
    expect(await db.councilThread.count({ where: { kind: "share" } })).toBe(0);

    await ticks(t.id);
    const ap = await db.approval.findMany({ where: { agentId: A } });
    expect(ap).toHaveLength(1);
    expect(ap[0]).toMatchObject({ kind: L.LOOP_APPROVAL_KIND, amountCents: 3500 });
    expect(ap[0].details).toMatch(/Na het team: CTR erbij/);
    expect(ap[0].details).toMatch(/Herzien: titels inkorten/);
    expect(ap[0].details).toMatch(/€5,00\/dag × 7 = €35,00/);
    expect(ap[0].details).toContain(`#overleg?thread=${t.id}`);
    expect((ap[0].payload as { experimentId: string; threadId: string })).toMatchObject({ experimentId: e.id, threadId: t.id });
    expect((await db.learnExperiment.findUniqueOrThrow({ where: { id: e.id } })).approvalId).toBe(ap[0].id);
    const after = await db.councilThread.findUniqueOrThrow({ where: { id: t.id }, include: { messages: { orderBy: { createdAt: "asc" } } } });
    expect(after.status).toBe("decided");
    expect(after.approvalId).toBe(ap[0].id);
    expect(after.messages.map((m) => m.role)).toEqual(["pitch", ...t.pendingFor.map(() => "review"), "revision"]);

    // More ticks never make a second approval.
    await O.runOverlegTick({ now: new Date(NOW.getTime() + 3600_000), deps: fake() });
    expect(await db.approval.count({ where: { agentId: A } })).toBe(1);
    // Jarne's tap approves the test as before.
    L.registerLoopExecutor();
    await decide(ap[0].id, true);
    expect((await db.learnExperiment.findUniqueOrThrow({ where: { id: e.id } })).status).toBe("approved");
  });

  // Since 22 Dec only what Jarne keeps (here: stopping a channel) is proposed at all; the rest starts by itself.
  it("24 hours without the team: the original proposal goes to Jarne; a rejection still reaches the test", async () => {
    const e = await L.proposeExperiment(a, { title: "Organisch", hypothesis: "h", action: "Elke dag een Short; stop het oude kanaal", metric: "views", lessonKey: "taste-ovp" }, new Date(NOW.getTime() - 25 * 3600_000));
    await setSetting(O.OVERLEG_KEY, { capCents: 0, questionsPerDay: 0 });
    const r = await O.runOverlegTick({ now: NOW, deps: fake() });
    expect(r.stale).toBe(1);
    expect(calls).toHaveLength(0);
    const [ap] = await db.approval.findMany({ where: { agentId: A } });
    expect(ap.details).toMatch(/^Test: Elke dag een Short/);
    expect(ap.details).toMatch(/niet binnen 24 uur/);
    expect(ap.details).toContain(`#overleg?thread=${e.threadId}`);
    await db.approval.update({ where: { id: ap.id }, data: { status: "rejected" } });
    expect((await L.advanceExperiments(A, NOW)).rejected).toBe(1);
  });

  it("decided on the dashboard while the team talked: no approval is sent", async () => {
    const e = await L.proposeExperiment(a, { title: "Al beslist", hypothesis: "h", action: "stop het kanaal", metric: "views" }, NOW);
    await L.approveExperiment(e.id, "dashboard", NOW);
    await ticks(e.threadId!);
    expect(await db.approval.count({ where: { agentId: A } })).toBe(0);
    expect(((await db.councilThread.findUniqueOrThrow({ where: { id: e.threadId! } })).decision as { changed: string }).changed).toMatch(/al op het dashboard/);
  });

  it("with pitchToTeam off (or team: false) it goes straight to Jarne as before, and is shared", async () => {
    await setSetting(O.OVERLEG_KEY, { pitchToTeam: false });
    const e = await L.proposeExperiment(a, { title: "Direct", hypothesis: "h", action: "stop het kanaal", metric: "views" }, NOW);
    expect(e.approvalId).toBeTruthy();
    expect(e.threadId).toBeNull();
    expect(await db.councilThread.count({ where: { kind: "pitch" } })).toBe(0);
    expect(await db.councilThread.count({ where: { kind: "share" } })).toBe(1);
    // A loop run with a fake model (tests) never pitches unless asked.
    const ldeps: LDeps = { research: (async () => ({ text: "", sources: [] })) as unknown as LDeps["research"], json: (async () => ({ experiments: [] })) as unknown as LDeps["json"] };
    await setSetting(O.OVERLEG_KEY, { pitchToTeam: true });
    expect((await L.runLoopProposals(a, { now: NOW, deps: ldeps, context: "c" })).proposed).toEqual([]);
  });

  it("a marketing batch for Jarne goes through the team; the small RoamGem text stays auto-approved and is shared", async () => {
    const deps: LDeps = {
      research: (async () => ({ text: "", sources: [] })) as unknown as LDeps["research"],
      json: (async (o: { purpose: string }) => {
        if (o.purpose.endsWith("_propose")) return { proposals: [
          { kind: "title", page: "https://roamgem.com/costs", current: "RoamGem", proposed: "Road trip costs in Europe: tolls, vignettes, fuel | RoamGem", targetQuery: "road trip costs europe", why: "Names the query.", metric: "seo_basics_ok_pct", size: "small", evidenceUrls: [], lessonKey: "taste-query-title", lessonRule: "Zoekvraag in de titel." },
          { kind: "technical", page: "https://roamgem.com/", current: "", proposed: "Prerender the page body (h1 and text) on the server for all SEO pages.", targetQuery: "", why: "Crawlers see an empty page.", metric: "seo_score", size: "big", evidenceUrls: [], lessonKey: "taste-prerender", lessonRule: "Inhoud in de HTML." },
        ] };
        if (o.purpose.endsWith("_critic")) return { reviews: [0, 1].map((index) => ({ index, attack: "Meetbaar.", score: 7, verdict: "pass" })) };
        throw new Error(`unexpected ${o.purpose}`);
      }) as unknown as LDeps["json"],
    };
    const p = await M.runSitePropose(RG, { now: NOW, deps, team: true });
    expect(p).toMatchObject({ forJarne: 1, auto: 1 });
    expect(await db.approval.count({ where: { agentId: RG.agentId } })).toBe(0);
    const list = await M.loadProposals(RG.agentId);
    expect(list.map((x) => [x.kind, x.status])).toEqual([["title", "approved"], ["technical", "proposed"]]);
    const shares = await db.councilThread.findMany({ where: { kind: "share" } });
    expect(shares.map((s) => s.topic)).toEqual([expect.stringMatching(/Road trip costs/)]);
    const t = await db.councilThread.findUniqueOrThrow({ where: { id: (p as { threadId: string }).threadId }, include: { messages: true } });
    expect(t.messages[0].text).toMatch(/Prerender/);
    expect(t.messages[0].text).not.toMatch(/Road trip costs/);

    await ticks(t.id);
    const ap = await db.approval.findMany({ where: { agentId: RG.agentId } });
    expect(ap).toHaveLength(1);
    expect(ap[0].kind).toBe("site_marketing_batch");
    expect(ap[0].details).toMatch(/Na het team/);
    expect(ap[0].details).toMatch(/Wat het werkblok uitvoert:\n1\. .*Prerender/);
    expect(ap[0].details).toContain(`#overleg?thread=${t.id}`);
    expect((await M.loadProposals(RG.agentId))[1].approvalId).toBe(ap[0].id);
    expect(await decide(ap[0].id, true)).toMatch(/1 voorstel/);
    expect((await M.loadProposals(RG.agentId))[1].status).toBe("approved");
  });
});
