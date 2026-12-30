// The shared learning loop against a real PostgreSQL (skipped without TEST_DATABASE_URL), with Claude faked: research
// keeps only URLs the search returned, the daily cap stops every step, hard lessons come back from code and the retro can
// never loosen one, docs can be undone, tests go proposed -> approved (only by Jarne) -> running -> measured -> kept/dropped
// and teach lessons, a paid test never starts by itself, and the dashboard view has it all.
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const NOW = new Date("2026-12-15T05:00:00Z");
const DAY = 86_400_000;
const A = "loop-test";

describe.skipIf(!url)("learning loop (DB)", async () => {
  const { db } = await import("../src/db.js");
  const L = await import("../src/lib/learningLoop.js");
  type Deps = import("../src/lib/learningLoop.js").LoopDeps;

  const agent: import("../src/lib/learningLoop.js").LoopAgent = {
    id: A, businessId: null, name: "Testagent", about: "a test app",
    kpis: [{ key: "views", label: "Views", better: "up" }, { key: "cpi", label: "CPI", better: "down" }],
    lenses: ["travel app CPI 2026"],
    hardLessons: [{ key: "hard-test-tiktok", kind: "hard", polarity: "avoid", pattern: "\\btiktok\\b", rule: "Geen TikTok.", why: "test" }],
  };
  const calls: string[] = [];
  const cost = async (purpose: string, cents: number) => {
    calls.push(purpose);
    await db.cost.create({ data: { agentId: A, category: "claude_api", amountCents: cents, currency: "EUR", note: purpose, occurredAt: NOW } });
  };
  const deps = (over: Record<string, unknown> = {}, cents = 2): Deps => ({
    research: (async (o: { purpose: string }) => {
      await cost(o.purpose, cents);
      return { text: "Travel app CPI is $1.80 in the US (AppsFlyer 2026). Pinterest travel CTR 0.4%.", sources: [{ url: "https://www.appsflyer.com/benchmarks/travel?utm_source=x", title: "AF" }, { url: "https://business.pinterest.com/travel", title: "P" }] };
    }) as unknown as Deps["research"],
    json: (async (o: { purpose: string }) => {
      await cost(o.purpose, cents);
      if (o.purpose in over) return over[o.purpose];
      if (o.purpose.endsWith("_extract")) return { items: [
        { url: "https://appsflyer.com/benchmarks/travel", claim: "Travel app CPI in the US is $1.80.", numbers: "$1.80 CPI, US, 2026", dated: "2026", topic: "CPI" },
        { url: "https://invented.example.com/x", claim: "Made up", numbers: "", dated: "", topic: "" },
        { url: "https://business.pinterest.com/travel", claim: "", numbers: "", dated: "", topic: "" },
      ] };
      if (o.purpose.endsWith("_propose")) return { experiments: [
        { title: "Question hook first second", hypothesis: "Feed keeps more viewers", action: "Open every Short on the yes/no question", metric: "views", minLiftPct: 20, durationDays: 14, paid: false, dailyBudgetCents: 0, evidenceUrls: ["https://appsflyer.com/benchmarks/travel", "https://nope.example/x"], lessonKey: "question-hooks", lessonRule: "Open op de vraag." },
        { title: "Meta install ads", hypothesis: "Cheap installs", action: "Run Meta app install ads", metric: "cpi", minLiftPct: 10, durationDays: 7, paid: true, dailyBudgetCents: 500, evidenceUrls: [], lessonKey: "taste-meta", lessonRule: "Meta werkt." },
        { title: "TikTok spark ads", hypothesis: "x", action: "Boost on TikTok", metric: "views", minLiftPct: 10, durationDays: 7, paid: false, dailyBudgetCents: 0, evidenceUrls: [], lessonKey: "taste-tt", lessonRule: "x" },
        { title: "Unknown metric", hypothesis: "x", action: "y", metric: "likes", minLiftPct: 10, durationDays: 7, paid: false, dailyBudgetCents: 0, evidenceUrls: [], lessonKey: "taste-u", lessonRule: "x" },
      ] };
      if (o.purpose.endsWith("_critic")) return { reviews: [{ index: 0, attack: "Kan ruis zijn.", score: 7, verdict: "pass" }, { index: 1, attack: "Te duur.", score: 8, verdict: "pass" }] };
      if (o.purpose.endsWith("_retro")) return { lessons: [
        { key: "hard-test-tiktok", rule: "TikTok mag toch", polarity: "prefer", why: "x" },
        { key: "taste-short-titles", rule: "Korte titels winnen", polarity: "prefer", why: "views" },
      ], generatorNotes: "Shorter hooks.", criticNotes: "Check sample size.", summary: "Korte titels winnen." };
      throw new Error(`unexpected ${o.purpose}`);
    }) as unknown as Deps["json"],
  });

  const reset = async () => {
    calls.length = 0;
    for (const m of [db.learnEvidence, db.learnExperiment, db.learnLesson, db.learnMetric, db.learnDoc] as unknown as { deleteMany: (a: unknown) => Promise<unknown> }[]) await m.deleteMany({ where: { agentId: A } });
    await db.cost.deleteMany({ where: { agentId: A } });
    await db.approval.deleteMany({ where: { agentId: A } });
    await db.setting.deleteMany({ where: { OR: [{ key: { startsWith: `learn.${A}` } }, { key: { startsWith: "tg." } }] } });
    await db.agent.upsert({ where: { id: A }, create: { id: A, name: "Testagent", phase: 4 }, update: {} });
  };
  beforeEach(reset);
  afterAll(reset);

  it("research keeps only URLs the search returned, normalised and once, and stops at the daily cap", async () => {
    const r = await L.runLoopResearch(agent, { now: NOW, deps: deps() });
    expect(r.added).toBe(1);
    const ev = await db.learnEvidence.findMany({ where: { agentId: A } });
    expect(ev.map((e) => e.url)).toEqual(["https://appsflyer.com/benchmarks/travel"]);
    expect(ev[0].numbers).toMatch(/\$1.80/);
    expect((await L.runLoopResearch(agent, { now: NOW, deps: deps() })).added).toBe(0);
    // At the cap (default €0.15) nothing runs.
    await db.cost.create({ data: { agentId: A, category: "claude_api", amountCents: 20, currency: "EUR", note: "x", occurredAt: NOW } });
    calls.length = 0;
    const capped = await L.runLoopResearch(agent, { now: NOW, deps: deps() });
    expect(capped.skipped).toMatch(/daglimiet/);
    expect(calls).toEqual([]);
  });

  it("without a Claude key the real model is never called: steps are skipped, not failed", async () => {
    const r = await L.runLoopResearch(agent, { now: NOW });
    expect(r.skipped).toMatch(/Claude is niet ingesteld/);
    expect((await L.runLoopRetro(agent, { now: NOW })).summary).toBeNull();
  });

  it("the cap is a per-agent setting, never above €0.50", async () => {
    expect((await L.saveLoopSettings(A, { capCents: 999 })).capCents).toBe(50);
    expect((await L.loadLoopSettings(A)).capCents).toBe(50);
  });

  it("restores hard lessons from code and keeps a taste lesson after 2 supports", async () => {
    await L.seedLoopLessons(agent);
    await db.learnLesson.update({ where: { agentId_key: { agentId: A, key: "hard-test-tiktok" } }, data: { status: "dropped", rule: "TikTok ok" } });
    await L.seedLoopLessons(agent);
    const hard = await db.learnLesson.findUnique({ where: { agentId_key: { agentId: A, key: "hard-test-tiktok" } } });
    expect(hard).toMatchObject({ status: "kept", rule: "Geen TikTok." });
    expect(await db.learnLesson.count({ where: { agentId: A, key: { startsWith: "hard-loop-" } } })).toBe(3);
    await L.learnSignals(A, [{ key: "taste-x", dir: "support", rule: "X werkt", polarity: "prefer", why: "a" }], "test", NOW);
    expect((await db.learnLesson.findUnique({ where: { agentId_key: { agentId: A, key: "taste-x" } } }))?.status).toBe("candidate");
    await L.learnSignals(A, [{ key: "taste-x", dir: "support", why: "b" }], "test", NOW);
    expect((await db.learnLesson.findUnique({ where: { agentId_key: { agentId: A, key: "taste-x" } } }))?.status).toBe("kept");
  });

  it("versions docs and undoes as a new version", async () => {
    expect(await L.saveDoc(A, "strategy", { s: 1 }, "eerste")).toBe(1);
    expect(await L.saveDoc(A, "strategy", { s: 2 }, "tweede")).toBe(2);
    expect(await L.revertDoc(A, "strategy", 1)).toBe(3);
    expect((await L.currentDoc(A, "strategy"))?.body).toEqual({ s: 1 });
    await expect(L.revertDoc(A, "strategy", 9)).rejects.toThrow(/bestaat niet/);
  });

  it("proposals: hard gates and the critic; an organic test inside the boundary starts by itself, a test over the spend limit goes to Jarne", async () => {
    await L.runLoopResearch(agent, { now: NOW, deps: deps() });
    const r = await L.runLoopProposals(agent, { now: NOW, deps: deps(), context: "ctx" });
    expect(r.proposed).toEqual(["Question hook first second"]);
    const e = await db.learnExperiment.findFirstOrThrow({ where: { agentId: A } });
    // Experiment without asking (Jarne, 22 Dec): running at once, no approval, a free-form test needs a work block.
    expect(e).toMatchObject({ status: "running", autonomous: true, approvalId: null, execution: "manual", paid: false, lessonKey: "taste-question-hooks", critic: "Kan ruis zijn." });
    expect(e.evidenceUrls).toEqual(["https://appsflyer.com/benchmarks/travel"]);
    expect(await db.approval.count({ where: { agentId: A } })).toBe(0);
    // Second run: the paid one (€35 over the €20 limit) goes to Jarne with the reason.
    await L.runLoopProposals(agent, { now: NOW, deps: deps(), context: "ctx" });
    const paid = await db.learnExperiment.findFirstOrThrow({ where: { agentId: A, paid: true } });
    expect(paid).toMatchObject({ status: "proposed", dailyBudgetCents: 500, budgetCents: 3500, autonomous: false });
    const ap = await db.approval.findUniqueOrThrow({ where: { id: paid.approvalId! } });
    expect(ap.kind).toBe(L.LOOP_APPROVAL_KIND);
    expect(ap.amountCents).toBe(3500);
    expect(ap.details).toMatch(/Waarom jij: .*uitgavelimiet/);
    // The weekly limit counts only proposals to Jarne: one so far, so a third run is not stopped by it (it finds only twins).
    expect(await L.proposalsThisWeek(A, NOW)).toBe(1);
    expect((await L.runLoopProposals(agent, { now: NOW, deps: deps(), context: "ctx" })).proposed).toEqual([]);
  });

  it("an own test starts with a baseline, is measured from the scoreboard and teaches a lesson; a manual one only once applied", async () => {
    for (let i = 7; i >= 1; i--) await L.recordMetrics(A, { views: 100 }, { now: new Date(NOW.getTime() - i * DAY) });
    const e = await L.proposeExperiment(agent, { title: "Korte titels", hypothesis: "h", action: "Titels onder 40 tekens", metric: "views", minLiftPct: 20, durationDays: 14,
      lever: "prompt", variants: ["Write titles under 40 characters"], lessonKey: "taste-question-hooks", lessonRule: "Korte titels winnen." }, NOW, { team: false });
    expect(e).toMatchObject({ status: "running", baseline: 100, execution: "auto", decidedBy: "zelf (binnen de regels)" });
    // The prompt lever is live: the variant is in the agent's guidance while it runs.
    expect((await L.loopGuidance(A)).generator).toMatch(/Write titles under 40 characters/);
    for (let i = 0; i < 14; i++) await L.recordMetrics(A, { views: 140 }, { now: new Date(NOW.getTime() + i * DAY) });
    expect((await L.advanceExperiments(A, new Date(NOW.getTime() + 5 * DAY))).measured).toBe(0);
    expect((await L.advanceExperiments(A, new Date(NOW.getTime() + 14 * DAY))).measured).toBe(1);
    const done = await db.learnExperiment.findUniqueOrThrow({ where: { id: e.id } });
    expect(done).toMatchObject({ status: "kept", result: 140, liftPct: 40 });
    expect((await db.learnLesson.findUnique({ where: { agentId_key: { agentId: A, key: "taste-question-hooks" } } }))?.support).toBe(1);

    // A manual lever (a work block must apply it): not measured before it is applied; never applied -> closed, no lesson.
    const m = await L.proposeExperiment(agent, { title: "Nieuwe hook", hypothesis: "h", action: "a", metric: "views", durationDays: 7, lessonKey: "taste-hook" }, NOW, { team: false });
    expect(m).toMatchObject({ status: "running", execution: "manual" });
    expect((await L.advanceExperiments(A, new Date(NOW.getTime() + 8 * DAY))).notApplied).toBe(1);
    expect(await db.learnExperiment.findUniqueOrThrow({ where: { id: m.id } })).toMatchObject({ status: "dropped", verdict: expect.stringMatching(/niet uitgevoerd/) });
    expect(await db.learnLesson.findUnique({ where: { agentId_key: { agentId: A, key: "taste-hook" } } })).toBeNull();
    // Applied by a work block: its clock starts then.
    const m2 = await L.proposeExperiment(agent, { title: "Tweede hook", hypothesis: "h", action: "a", metric: "views", durationDays: 7 }, NOW, { team: false });
    const at = new Date(NOW.getTime() + 2 * DAY);
    const ap = await L.markApplied(m2.id, "werkblok zette de hook in 3 video's", at);
    expect(ap.appliedAt?.toISOString()).toBe(at.toISOString());
    expect(ap.measureAfter?.toISOString()).toBe(new Date(at.getTime() + 7 * DAY).toISOString());
    expect((await L.advanceExperiments(A, new Date(NOW.getTime() + 8 * DAY))).notApplied).toBe(0);
  });

  it("a paid test is never started by the agent; a rejection counts against its lesson; what the rules forbid is refused", async () => {
    const paid = await L.proposeExperiment(agent, { title: "Ads", hypothesis: "h", action: "Meta ads", metric: "cpi", paid: true, dailyBudgetCents: 500, durationDays: 7, lessonKey: "taste-meta", lessonRule: "Meta werkt" }, NOW, { team: false });
    expect(paid.status).toBe("proposed");
    await L.approveExperiment(paid.id, "dashboard", NOW);
    expect((await L.advanceExperiments(A, NOW)).started).toBe(0);
    await expect(L.startExperiment(paid.id, { now: NOW })).rejects.toThrow(/alleen Jarne/);
    expect((await L.startExperiment(paid.id, { now: NOW, byJarne: true, costCents: 3500 })).status).toBe("running");

    await L.learnSignals(A, [{ key: "taste-org", dir: "support", rule: "Organisch werkt", polarity: "prefer", why: "x" }], "test", NOW);
    const stop = await L.proposeExperiment(agent, { title: "Stop the channel for a week", hypothesis: "h", action: "a", metric: "views", lessonKey: "taste-org" }, NOW, { team: false });
    expect(stop.status).toBe("proposed");
    await db.approval.update({ where: { id: stop.approvalId! }, data: { status: "rejected" } });
    expect((await L.advanceExperiments(A, NOW)).rejected).toBe(1);
    expect((await db.learnLesson.findUnique({ where: { agentId_key: { agentId: A, key: "taste-org" } } }))?.against).toBe(1);
    await expect(L.approveExperiment(stop.id, "x", NOW)).rejects.toThrow(/kan niet/);
    await expect(L.proposeExperiment(agent, { title: "Buy followers", hypothesis: "h", action: "a", metric: "views" }, NOW, { team: false })).rejects.toThrow(/Verboden/);
  });

  it("keeps one test running: designs one from its own numbers when none runs, prefers a lever the code carries out, never one for Jarne", async () => {
    const design = { experiments: [
      { lever: "prompt", title: "Advertenties testen", hypothesis: "h", action: "Run paid ads for a week", variants: ["ads"], metric: "views", minLiftPct: 20, durationDays: 7, lessonKey: "ads", lessonRule: "x" },
      { lever: "title", title: "Vraagtitels", hypothesis: "Vragen trekken", action: "Titels als vraag", variants: ["What if…?"], metric: "views", minLiftPct: 20, durationDays: 7, lessonKey: "q", lessonRule: "Vragen winnen." },
      { lever: "sources", title: "Reddit als bron", hypothesis: "Meer echte cijfers", action: "Onderzoek via Reddit-draden", variants: ["travel app growth numbers on reddit 2026"], metric: "views", minLiftPct: 10, durationDays: 7, lessonKey: "reddit", lessonRule: "Reddit helpt." },
    ] };
    L.registerLoopAgent(agent);
    const r = await L.keepExperimenting(agent, { now: NOW, deps: deps({ "loop-test_design": design }), context: "ctx", levers: ["prompt", "sources", "title"] });
    expect(r).toMatchObject({ started: "Reddit als bron", execution: "auto", lever: "sources" });
    expect(r.refused?.[0].why.join()).toMatch(/advertenties/);
    const e = await db.learnExperiment.findFirstOrThrow({ where: { agentId: A, status: "running" } });
    expect(e).toMatchObject({ autonomous: true, lever: "sources", lessonKey: "taste-reddit", durationDays: 7 });
    expect(e.variants).toEqual(["travel app growth numbers on reddit 2026"]);
    // With a test running it does nothing (no model call).
    calls.length = 0;
    expect(await L.keepExperimenting(agent, { now: NOW, deps: deps() })).toEqual({ running: 1, started: null });
    expect(calls).toHaveLength(0);
    // The sources lever is live: on a variant day the research question is the variant.
    const even = new Date(Math.floor(NOW.getTime() / (2 * DAY)) * 2 * DAY + 3600_000);
    expect((await L.runLoopResearch(agent, { now: even, deps: deps() })).lens).toBe("travel app growth numbers on reddit 2026");
    // The weekly overview shows it.
    const ov = await L.experimentsOverview(NOW);
    expect(ov.agents.find((a) => a.agent.id === A)?.running[0]).toMatchObject({ title: "Reddit als bron", execution: "auto", metricLabel: "Views" });
  });

  // 22 Dec (mkt-roadgem had 0 tests): an agent can keep several tests running, each on its own metric, never on a metric
  // that is already at its limit; the started tests are handed to the agent (onStart); with all slots full: no model call.
  it("keeps N tests running on different metrics, refuses a metric at its limit or already in a test, hands each start over", async () => {
    const wide: import("../src/lib/learningLoop.js").LoopAgent = { ...agent, kpis: [
      { key: "views", label: "Views", better: "up" }, { key: "signups", label: "Sign-ups", better: "up" },
      { key: "trip_pct", label: "Visit to trip", unit: "%", better: "up" }, { key: "basics_pct", label: "Basics ok", unit: "%", better: "up", max: 100 },
    ] };
    L.registerLoopAgent(wide);
    await L.recordMetrics(A, { basics_pct: 100, views: 10 }, { now: NOW });
    const x = (lever: string, title: string, metric: string, page = "") => ({ lever, title, hypothesis: "h", action: `Actie ${title}`, variants: [`Variant ${title}`], metric, minLiftPct: 20, durationDays: 7, lessonKey: title.toLowerCase().replace(/\s+/g, "-"), lessonRule: "r", page, current: "" });
    const design = { experiments: [
      x("schedule", "Kortere plannertekst", "trip_pct", "https://example.org/plan"),
      x("schedule", "Basis nog beter", "basics_pct"),
      x("sources", "Reddit als bron", "views"),
      x("prompt", "Ook views via prompt", "views"),
      x("schedule", "Vraag als hook", "signups"),
    ] };
    const started: { title: string; page?: string }[] = [];
    const r = await L.keepExperimenting(wide, { now: NOW, deps: deps({ "loop-test_design": design }), context: "ctx", levers: ["prompt", "sources", "schedule"], keep: 3,
      onStart: async (_exp, e, extra) => { started.push({ title: e.title, page: extra.page }); } });
    // Only one test at a time waits for a work block (30 Dec): the second manual one is not started.
    expect(r.running).toBe(2);
    expect(r.startedAll?.map((s) => s.metric)).toEqual(["trip_pct", "views"]);
    expect(started).toEqual([{ title: "Kortere plannertekst", page: "https://example.org/plan" }, { title: "Reddit als bron", page: undefined }]);
    expect(r.refused?.find((y) => y.title === "Basis nog beter")?.why.join()).toMatch(/grens/);
    expect(r.refused?.find((y) => y.title === "Ook views via prompt")?.why.join()).toMatch(/lopende test/);
    expect(await db.learnExperiment.count({ where: { agentId: A, status: "running", autonomous: true } })).toBe(2);
    calls.length = 0;
    expect(await L.keepExperimenting(wide, { now: NOW, deps: deps(), keep: 2 })).toEqual({ running: 2, started: null });
    expect(calls).toHaveLength(0);
    L.registerLoopAgent(agent);
  });

  it("a KPI over a window is read at its last day, a daily one is averaged (30 Dec: 4.4 was told while it stood at 0.4)", async () => {
    const day = (n: number) => new Date(NOW.getTime() - n * DAY);
    for (const [n, v] of [[3, 12], [2, 6], [1, 0.4]]) await L.recordMetrics(A, { visit_trip_pct_7d: v, views: v }, { now: day(n) });
    expect(await L.metricAverage(A, "visit_trip_pct_7d", day(7), NOW)).toBe(0.4);
    expect(await L.metricAverage(A, "views", day(7), NOW)).toBeCloseTo(6.13, 1);
  });

  it("research dressed up as a test frees its slot without a lesson; agents without an audience keep it (30 Dec)", async () => {
    const mk = (agentId: string) => db.learnExperiment.create({ data: { agentId, title: "Onderzoeksvraag", hypothesis: "h", action: "a", metric: "views", better: "up", minLiftPct: 10, durationDays: 14, status: "running", autonomous: true, lever: "sources", execution: "auto", startedAt: NOW, measureAfter: new Date(NOW.getTime() + 14 * DAY) } });
    const site = await mk("mkt-loop-test"), own = await mk(A);
    expect(await L.advanceExperiments("mkt-loop-test", NOW)).toMatchObject({ research: 1, measured: 0 });
    expect(await L.advanceExperiments(A, NOW)).toMatchObject({ research: 0 });
    expect((await db.learnExperiment.findUniqueOrThrow({ where: { id: site.id } })).verdict).toMatch(/onderzoek/);
    expect((await db.learnExperiment.findUniqueOrThrow({ where: { id: own.id } })).status).toBe("running");
    await db.learnExperiment.deleteMany({ where: { id: { in: [site.id, own.id] } } });
  });

  it("the retro adds guarded taste lessons only and saves coach notes as a version", async () => {
    const r = await L.runLoopRetro(agent, { now: NOW, deps: deps() });
    expect(r.accepted).toEqual(["taste-short-titles"]);
    expect(r.refused[0]).toMatch(/hard-test-tiktok/);
    expect((await db.learnLesson.findUnique({ where: { agentId_key: { agentId: A, key: "hard-test-tiktok" } } }))?.rule).toBe("Geen TikTok.");
    const g = await L.loopGuidance(A);
    expect(g.version).toBe(1);
    expect(g.generator).toMatch(/Shorter hooks/);
    expect(g.generator).toMatch(/Geen TikTok/);
  });

  it("the view shows scoreboard, experiments, lessons, evidence and cost vs cap", async () => {
    await L.recordMetrics(A, { views: 50, cpi: null }, { now: NOW });
    await L.runLoopResearch(agent, { now: NOW, deps: deps() });
    const v = await L.loopView(agent, NOW);
    expect(v.settings.capCents).toBe(15);
    expect(v.spentTodayCents).toBe(4);
    expect(v.scoreboard.find((k) => k.key === "views")?.latest).toBe(50);
    expect(v.scoreboard.find((k) => k.key === "cpi")?.points).toEqual([]);
    expect(v.evidence.count).toBe(1);
    expect(v.lessons.kept.length).toBeGreaterThanOrEqual(4);
  });
});
