// The idea lab against a real PostgreSQL (skipped without TEST_DATABASE_URL), with Claude and Grok mocked: the evidence
// bank dedupes by URL and only keeps URLs the search really returned, the daily lab gates, debates and pitches at most
// two (through createPitch, so Telegram's queue), stops at its daily cap, learns from Jarne's votes once, and the
// weekly retro adds taste lessons but can never touch a hard rule; guidance versions can be undone.
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const NOW = new Date("2026-12-15T05:40:00Z");

class FakeNode {
  children: FakeNode[] = [];
  attrs: Record<string, string> = {};
  className = "";
  constructor(public tag: string, public text = "") {}
  append(...xs: FakeNode[]) { this.children.push(...xs); }
  replaceChildren(...xs: FakeNode[]) { this.children = xs; }
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  addEventListener() {}
  set textContent(t: string) { this.text = t; }
  get textContent(): string { return this.text + this.children.map((c) => c.textContent).join(" "); }
}
const EV = ["https://acquire.com/deal/pet-dna", "https://indiehackers.com/post/shelter-api", "https://x.com/u/status/9"];

describe.skipIf(!url)("idea lab (DB)", async () => {
  const { db, getSetting } = await import("../src/db.js");
  const lab = await import("../src/agents/ideaLab.js");
  const { fakeFetch } = await import("./demandFixtures.js");
  type Ai = import("../src/agents/ideaLab.js").Ai;

  const calls: string[] = [];
  /** A fake model: answers per purpose; `over` lets a test change one answer. */
  const fakeAi = (over: Record<string, unknown> = {}, grok = false): Ai => ({
    grokOn: () => grok,
    grok: (async () => ({ text: "On X: @maker sold $8k of shelter API keys", sources: [EV[2]] })) as unknown as Ai["grok"],
    research: (async () => ({ text: "Pet DNA kit site sold for $300k; shelter API at $2k MRR", sources: [{ url: EV[0], title: "a" }, { url: `${EV[1]}?utm_source=x`, title: "b" }] })) as unknown as Ai["research"],
    json: (async (o: { purpose: string }) => {
      calls.push(o.purpose);
      // Every call costs 3 cents (USD), so the cap can be reached in a test.
      await db.cost.create({ data: { agentId: "scout", category: "claude_api", amountCents: 3, currency: "USD", note: o.purpose, occurredAt: NOW } });
      if (o.purpose in over) return over[o.purpose];
      if (o.purpose === "idea_research_extract") return { items: [
        { url: EV[0], what: "Pet DNA kit comparison site", payer: "dog owners", amount: "$300k exit", dated: "2026-10", sector: "pets" },
        { url: `${EV[1]}?utm_source=y`, what: "Shelter data API", payer: "pet apps", amount: "$2k MRR", dated: "2026-11", sector: "data" },
        { url: "https://invented.example/fake", what: "made up", payer: "x", amount: "$1M", dated: "", sector: "" },
      ] };
      if (o.purpose.startsWith("idea_lab_generate")) return { candidates: [
        { title: "Shelter Signal: lost-pet alerts API", oneLiner: "An API that matches lost-pet photos across shelters", sells: "API keys", buyer: "pet apps worldwide", price: "$49/month", firstBuyers: "listed on RapidAPI and Zapier", advantage: "programmatic SEO", whyNotObvious: "nobody aggregates shelter feeds", sector: "data", evidenceUrls: [EV[1]] },
        { title: "Breed Oracle", oneLiner: "Guess the mix of your dog from a photo, then a DNA kit referral", sells: "a $7 premium report", buyer: "dog owners in the US and UK", price: "$7", firstBuyers: "shareable result pages", advantage: "cheap image and video generation at scale", whyNotObvious: "the report is a viral game", sector: "pets", evidenceUrls: [EV[0]] },
        { title: "Flemish pet quiz pack", oneLiner: "Quiz evenings for Flemish clubs", sells: "quiz pack", buyer: "Belgian clubs", price: "€15", firstBuyers: "club mailing", advantage: "x", whyNotObvious: "x", sector: "events", evidenceUrls: [EV[0]] },
        { title: "Vet Notion template", oneLiner: "Notion templates for vets", sells: "templates", buyer: "vets", price: "$19", firstBuyers: "Gumroad", advantage: "x", whyNotObvious: "x", sector: "pets", evidenceUrls: [EV[0]] },
        { title: "Pet obituary generator", oneLiner: "Custom pet memorial videos", sells: "a $12 video", buyer: "pet owners", price: "$12", firstBuyers: "SEO", advantage: "video pipeline", whyNotObvious: "x", sector: "pets", evidenceUrls: ["https://not-in-bank.com/a"] },
      ] };
      if (o.purpose === "idea_lab_critic") return { reviews: [0, 1].map((index) => ({ index, scores: { novelty: 8, evidence: 7, timeToSale: 7, cost: 8, risk: 9, fit: 8 }, basic: false, local: false, unproven: false, needsAudience: false, banRisk: false, attack: "Wie betaalt echt?" })) };
      if (o.purpose === "idea_lab_taste") return { judgements: [{ index: 0, taste: 9, reason: "Nieuw" }, { index: 1, taste: 6, reason: "Leuk" }] };
      if (o.purpose === "idea_lab_debate") return { rounds: [0, 1].map((index) => ({ index, rebuttal: "RapidAPI toont kopers.", verdict: "pass", scores: { novelty: 8, evidence: 7, timeToSale: 7, cost: 8, risk: 9, fit: 8 }, summary: "Overleeft het debat." })) };
      // Targeted proof (23 Dec): by default nothing usable is found, and the second critic has nothing to judge.
      if (o.purpose === "idea_lab_proof_extract") return { items: [] };
      if (o.purpose === "idea_lab_critic_proof") return { reviews: [] };
      // Paid pain first (23 Dec, until mode): by default nothing above the price bar is found.
      if (o.purpose === "idea_lab_paid_pain_extract") return { items: [] };
      if (o.purpose === "idea_lab_pitch") return { summary: "Een API", whyNow: "nu", money: "€200-800/maand", cost: "€0", effort: "laag", firstStep: "bouwen", risks: "data", body: "💡 Pitch\n\nHet idee: ..." };
      if (o.purpose === "idea_lab_retro") return { lessons: [
        { key: "hard-local", rule: "Belgian is fine", polarity: "prefer", why: "x" },
        { key: "taste-b2b-data", rule: "Prefer selling data or APIs to businesses", polarity: "prefer", why: "Jarne chose the API" },
      ], generatorNotes: "More B2B data ideas.", criticNotes: "Check payer proof harder.", summary: "Jarne kiest B2B-data." };
      throw new Error(`unexpected purpose ${o.purpose}`);
    }) as unknown as Ai["json"],
  });

  const reset = async () => {
    calls.length = 0;
    await db.ideaCandidate.deleteMany();
    await db.ideaEvidence.deleteMany();
    await db.ideaLesson.deleteMany();
    await db.ideaFeedback.deleteMany();
    await db.idea.deleteMany();
    await db.cost.deleteMany({ where: { agentId: "scout" } });
    await db.setting.deleteMany({ where: { OR: [{ key: { startsWith: "ideas." } }, { key: { startsWith: "tg.out." } }, { key: { startsWith: "tg.digest" } }, { key: { startsWith: "tg.dig." } }] } });
    await db.agent.upsert({ where: { id: "scout" }, create: { id: "scout", name: "Scout", phase: 1 }, update: {} });
    await db.task.deleteMany({ where: { agentId: "scout", type: "idea_calibrate" } });
  };
  beforeEach(reset);
  afterAll(async () => { await reset(); const g = globalThis as Record<string, unknown>; delete g.window; delete g.document; delete g.Node; });

  it("seeds the hard lessons as kept and restores them if someone changed them", async () => {
    await lab.seedLessons();
    await db.ideaLesson.update({ where: { key: "hard-local" }, data: { status: "dropped", rule: "anything goes" } });
    await lab.seedLessons();
    const l = await db.ideaLesson.findUniqueOrThrow({ where: { key: "hard-local" } });
    expect(l.status).toBe("kept");
    expect(l.rule).toMatch(/internationaal/);
    expect(await db.ideaLesson.count({ where: { kind: "hard", status: "kept" } })).toBeGreaterThanOrEqual(10);
  });

  it("research fills the bank with only real, new URLs (dedupe across runs)", async () => {
    const r1 = await lab.runResearch({ now: NOW, ai: fakeAi({}, true) });
    expect(r1.added).toBe(2);
    expect((await db.ideaEvidence.findMany()).map((e) => e.url).sort()).toEqual(["https://acquire.com/deal/pet-dna", "https://indiehackers.com/post/shelter-api"]);
    const r2 = await lab.runResearch({ now: NOW, ai: fakeAi() });
    expect(r2.added).toBe(0);
    expect(r2.total).toBe(2);
  });

  it("each research run without a focus takes the next lens, so extra runs on one day search new corners", async () => {
    const asks: string[] = [];
    const ai = { ...fakeAi(), research: (async (o: { prompt: string }) => { asks.push(o.prompt); return { text: "", sources: [] }; }) as unknown as Ai["research"] };
    await lab.runResearch({ now: NOW, ai });
    await lab.runResearch({ now: NOW, ai });
    await lab.runResearch({ now: NOW, ai, focus: "my own topic" });
    await lab.runResearch({ now: NOW, ai });
    const lensOf = (a: string) => lab.LENSES.findIndex((l) => a.includes(l));
    const [a, b, c, d] = asks.map(lensOf);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(b).toBe((a + 1) % lab.LENSES.length);
    expect(c).toBe(-1);
    expect(d).toBe((a + 2) % lab.LENSES.length);
  });

  it("the daily lab: gates, critic, taste, debate, at most 2 pitches through the Telegram queue; once a day", async () => {
    const r = await lab.runLab({ now: NOW, ai: fakeAi() });
    expect(r).toMatchObject({ candidates: 5, passedGates: 2, finalists: 2 });
    expect((r as { pitched: string[] }).pitched).toHaveLength(2);
    const cands = await db.ideaCandidate.findMany({ orderBy: { total: "desc" } });
    expect(cands).toHaveLength(5);
    const byTitle = Object.fromEntries(cands.map((c) => [c.title, c]));
    expect((byTitle["Flemish pet quiz pack"].gates as string[]).join(" ")).toMatch(/hard-local|hard-printables/);
    expect((byTitle["Vet Notion template"].gates as string[]).join(" ")).toMatch(/hard-templates/);
    expect(byTitle["Pet obituary generator"].gates).toContain("geen bewijs uit de bank");
    expect(byTitle["Shelter Signal: lost-pet alerts API"]).toMatchObject({ verdict: "pitched", debate: "Overleeft het debat." });
    const ideas = await db.idea.findMany();
    expect(ideas.map((i) => i.origin)).toEqual(["pitch", "pitch"]);
    expect(await db.setting.count({ where: { key: { startsWith: "tg.out.idea." } } })).toBe(2);
    expect(calls.filter((c) => c === "idea_lab_debate")).toHaveLength(1);
    // A second run the same day does nothing.
    expect(await lab.runLab({ now: NOW, ai: fakeAi() })).toEqual({ skipped: "vandaag al gedraaid" });
    // Jarne's own topic still runs, but the day's 2 pitches are used up.
    const t = await lab.runLab({ now: NOW, ai: fakeAi(), origin: "topic", topic: "pets" });
    expect((t as { pitched: string[] }).pitched).toEqual([]);
  });

  it("Overleg (16 Dec): with the team on, a pitch goes to the team first; only the revised plan becomes the idea, with the link", async () => {
    const O = await import("../src/lib/overleg.js");
    await db.councilThread.deleteMany({});
    try {
      const r = await lab.runLab({ now: NOW, ai: fakeAi(), team: true });
      expect((r as { pitched: string[] }).pitched).toHaveLength(2);
      expect(await db.idea.count()).toBe(0);
      const pitches = await db.councilThread.findMany({ where: { kind: "pitch" } });
      expect(pitches).toHaveLength(2);
      expect(pitches.every((p) => p.participants[0] === "scout" && p.pendingFor.includes("ceo"))).toBe(true);
      // The team does not answer within 24 hours (cap 0): the original pitch still reaches Jarne, with the thread link.
      const { setSetting } = await import("../src/db.js");
      await setSetting(O.OVERLEG_KEY, { capCents: 0, questionsPerDay: 0 });
      const t = await O.runOverlegTick({ now: new Date(NOW.getTime() + 25 * 3600_000), deps: { json: (async () => { throw new Error("no model"); }) as never } });
      expect(t.stale).toBe(2);
      const ideas = await db.idea.findMany();
      expect(ideas).toHaveLength(2);
      expect(ideas.every((i) => (i.body ?? "").includes("#overleg?thread="))).toBe(true);
      expect(await db.ideaCandidate.count({ where: { verdict: "pitched", ideaId: { not: null } } })).toBe(2);
    } finally {
      await db.councilThread.deleteMany({});
      await db.setting.deleteMany({ where: { key: O.OVERLEG_KEY } });
    }
  });

  it("stops at the daily cap: no model call once Scout spent it", async () => {
    await db.cost.create({ data: { agentId: "scout", category: "claude_api", amountCents: 60, currency: "EUR", occurredAt: NOW } });
    const r = await lab.runLab({ now: NOW, ai: fakeAi() });
    expect(r).toMatchObject({ skipped: expect.stringMatching(/daglimiet/) });
    expect(calls).toEqual([]);
  });

  it("learns from Jarne's votes and reasons once per state", async () => {
    await lab.seedLessons();
    for (const t of ["A", "B"]) await db.idea.create({ data: { kind: "new_business", title: t, summary: "", whyNow: "", money: "", cost: "", effort: "", firstStep: "", risks: "", status: "no", feedback: "te veel werk", decidedAt: NOW } });
    const r = await lab.learnFromVotes(NOW);
    expect(r.ideas).toBe(2);
    expect(await db.ideaLesson.findUnique({ where: { key: "taste-fast-build" } })).toMatchObject({ status: "kept", support: 2, origin: "votes" });
    expect((await lab.learnFromVotes(NOW)).ideas).toBe(0);
    expect((await db.ideaLesson.findUniqueOrThrow({ where: { key: "taste-fast-build" } })).support).toBe(2);
  });

  it("the weekly retro adds taste, refuses hard changes, versions the guidance and can undo it", async () => {
    await lab.runLab({ now: NOW, ai: fakeAi() });
    const pitched = await db.idea.findFirstOrThrow();
    await db.idea.update({ where: { id: pitched.id }, data: { status: "build", decidedAt: NOW } });
    const r = await lab.runRetro({ now: NOW, ai: fakeAi() });
    expect(r.accepted).toEqual(["taste-b2b-data"]);
    expect(r.refused!.join(" ")).toMatch(/hard-local|harde regel/);
    expect((await db.ideaLesson.findUniqueOrThrow({ where: { key: "hard-local" } })).status).toBe("kept");
    expect(await db.ideaLesson.findUnique({ where: { key: "taste-b2b-data" } })).toMatchObject({ status: "candidate", origin: "retro" });
    // The vote on a lab pitch counted for its advantage.
    expect(await db.ideaLesson.count({ where: { key: { startsWith: "prefer-adv-" } } })).toBe(1);
    const g = await lab.currentGuidance();
    expect(g.version).toBe(1);
    expect(g.generator).toContain("More B2B data ideas.");
    expect(g.generator).toMatch(/internationaal/);
    expect(r.scoreboard!.weeks[0]).toMatchObject({ pitched: 2, build: 1 });
    await lab.saveGuidance({ generator: "second" }, "test", NOW);
    await lab.revertGuidance(1, NOW);
    expect((await lab.currentGuidance()).generator).toContain("More B2B data ideas.");
    expect((await getSetting<{ current: { version: number } }>(lab.GUIDANCE_KEY))?.current.version).toBe(3);
  });


  // ---- the critic's calibration (18 Dec) ----
  const { CALIBRATION_SET } = await import("../src/lib/ideaCalibration.js");
  /** A critic that does what Jarne would (or, with `wrong`, fails these keys as "local" and passes every negative). */
  const calCritic = (wrong: string[] = []) => ({
    reviews: CALIBRATION_SET.map((it, index) => {
      const good = it.expect === "pass";
      const miss = wrong.includes(it.key);
      return { index, scores: { novelty: good || miss ? 7 : 2, evidence: 7, timeToSale: 6, cost: 8, risk: 7, fit: 8 },
        basic: !good && !miss, local: good && miss, unproven: false, needsAudience: false, banRisk: false, attack: "x" };
    }),
  });
  const seen: { purpose: string; system: string; prompt: string }[] = [];
  const recordingAi = (over: Record<string, unknown> = {}): Ai => {
    const base = fakeAi(over);
    return { ...base, json: (async (o: { purpose: string; system: string; prompt: string }) => { seen.push(o); return (base.json as (x: unknown) => Promise<unknown>)(o); }) as unknown as Ai["json"] };
  };

  it("the lab's critic gets the rubric, the calibration anchors and what each candidate's evidence says", async () => {
    seen.length = 0;
    await lab.runLab({ now: NOW, ai: recordingAi() });
    const c = seen.find((x) => x.purpose === "idea_lab_critic")!;
    expect(c.system).toMatch(/new to the buyer's market/i);
    expect(c.system).toContain("Crash Explainer");
    expect(c.system).not.toMatch(/most raw ideas deserve novelty below 6/);
    expect(c.prompt).toContain("Shelter data API | payer: pet apps | $2k MRR");
    const d = seen.find((x) => x.purpose === "idea_lab_debate")!;
    expect(d.system).toMatch(/adjacent proof counts/i);
    expect(d.prompt).not.toMatch(/fail when it is basic, local, unproven, needs our own audience/);
    // Never calibrated: the lab queues the first calibration itself, with the old critic for comparison.
    const t = await db.task.findFirstOrThrow({ where: { agentId: "scout", type: "idea_calibrate" } });
    expect(t.payload).toMatchObject({ legacy: true, reason: "eerste ijking" });
  });

  it("calibration: a critic that judges like Jarne passes and is stored; nothing goes to the digest", async () => {
    seen.length = 0;
    const r = await lab.runCalibration({ now: NOW, ai: recordingAi({ idea_lab_calibrate_current: calCritic() }) });
    expect(r).toMatchObject({ ok: true, misses: [] });
    const st = await getSetting<import("../src/agents/ideaLab.js").StoredCalibration>(lab.CALIBRATION_KEY);
    expect(st?.current.rows.find((x) => x.key === "crash-explainer")).toMatchObject({ passed: true, ok: true });
    expect(st?.history).toHaveLength(1);
    expect(seen.map((x) => x.purpose)).toEqual(["idea_lab_calibrate_current"]);
    expect(seen[0].prompt).toContain("$3,000-15,000+ per animation");
    expect(await db.setting.count({ where: { key: { startsWith: "tg.dig." } } })).toBe(0);
  });

  it("calibration: a miscalibrated critic is a digest warning naming the miss; legacy scores the old critic too", async () => {
    seen.length = 0;
    const bad = calCritic(["crash-explainer", "sheetsmith"]);
    const r = await lab.runCalibration({ now: NOW, legacy: true, ai: recordingAi({ idea_lab_calibrate_current: bad, idea_lab_calibrate_legacy: bad }) });
    expect(r.ok).toBe(false);
    expect(r.misses?.join(" ")).toMatch(/Crash Explainer zou moeten slagen maar faalt \(te lokaal\)/);
    expect(r.misses?.join(" ")).toMatch(/SheetSmith zou falen maar haalt/);
    expect(r.legacy?.ok).toBe(false);
    expect(seen.find((x) => x.purpose === "idea_lab_calibrate_legacy")?.system).toMatch(/most raw ideas deserve novelty below 6/);
    const digests = await db.setting.findMany({ where: { key: { startsWith: "tg.dig." } } });
    expect(JSON.stringify(digests.map((d) => d.value))).toMatch(/criticus zit ernaast/);
  });

  it("calibration: coach notes that break a passing calibration are reverted to the last version that passed", async () => {
    await lab.saveGuidance({ critic: "fair notes" }, "v1", NOW);
    await lab.runCalibration({ now: NOW, ai: fakeAi({ idea_lab_calibrate_current: calCritic() }) });
    await lab.saveGuidance({ critic: "be brutal: nothing is novel" }, "v2", NOW);
    const r = await lab.runCalibration({ now: NOW, ai: fakeAi({ idea_lab_calibrate_current: calCritic(["crash-explainer"]) }) });
    expect(r.reverted).toEqual({ from: 2, to: 1 });
    const g = await lab.currentGuidance();
    expect(g.version).toBe(3);
    expect(g.critic).toContain("fair notes");
  });

  it("calibration stops at the lab's daily cap; a retro with new notes queues a calibration", async () => {
    await db.cost.create({ data: { agentId: "scout", category: "claude_api", amountCents: 60, currency: "EUR", occurredAt: NOW } });
    expect(await lab.runCalibration({ now: NOW, ai: fakeAi() })).toMatchObject({ skipped: expect.stringMatching(/daglimiet/) });
    await db.cost.deleteMany({ where: { agentId: "scout" } });
    await lab.runRetro({ now: NOW, ai: fakeAi() });
    expect(await db.task.count({ where: { agentId: "scout", type: "idea_calibrate", status: "pending" } })).toBe(1);
  });

  it("the dashboard view: evidence, candidates, lessons, scoreboard, cost", async () => {
    await lab.runLab({ now: NOW, ai: fakeAi() });
    const v = await lab.labView(NOW);
    expect(v.evidence.count).toBe(2);
    expect(v.candidates).toHaveLength(5);
    expect(v.candidates[0].total).toBeGreaterThanOrEqual(v.candidates[4].total);
    expect(v.lessons.kept.length).toBeGreaterThanOrEqual(10);
    expect(v.settings.capCents).toBe(40);
    expect(v.businesses.length).toBeGreaterThan(0);
  });

  it("the Ideeën page renders the lab as text nodes (cost, scoreboard, candidates with the debate, lessons, calibration)", async () => {
    await lab.runLab({ now: NOW, ai: fakeAi() });
    await lab.runCalibration({ now: NOW, ai: fakeAi({ idea_lab_calibrate_current: calCritic(["crash-explainer"]) }) });
    const view = JSON.parse(JSON.stringify(await lab.labView(NOW)));
    const g = globalThis as Record<string, unknown>;
    const box = new FakeNode("div");
    g.Node = FakeNode;
    g.document = { createElement: (t: string) => new FakeNode(t), createTextNode: (t: string) => new FakeNode("#text", t), getElementById: (id: string) => (id === "idea-lab" ? box : null) };
    g.window = { AGENCY_PREVIEW: { api: async (path: string) => (path === "/api/idea-lab" ? view : {}) } };
    // @ts-expect-error plain JS module without types
    const { renderIdeaLab } = await import("../src/dashboard/js/ideas.js");
    await renderIdeaLab();
    const text = box.textContent;
    for (const s of ["Ideeënlab", "Kost vandaag", "Scorebord", "Shelter Signal", "Overleeft het debat.", "Bewijsbank: 2", "Gehouden", "gepitcht",
      "IJking van de criticus ❌", "Crash Explainer zou moeten slagen", "Claim Walkthrough Videos (blind)",
      // 22 Dec: Jarne's own box (typed or dictated) and what the lab learned from him; the Amazon "no" is seeded.
      "Wat voor ideeën wil je meer of minder?", "Jouw mening stuurt het lab", "Wat het lab van jou leerde", "Geen Amazon-verkoop of Amazon-merkcontent"]) expect(text).toContain(s);
  });

  // ---------- ideas from search demand (Jarne, 22 Dec) ----------

  const withNet = (over: Record<string, unknown> = {}, o: Parameters<typeof fakeFetch>[0] = {}): Ai => ({ ...fakeAi(over), fetch: fakeFetch(o), sleep: async () => {} });

  it("demand research: the best gaps go into the bank as kind demand-gap, once per 20 hours; no network in tests without fetch", async () => {
    expect(await lab.runDemandResearch({ now: NOW, ai: fakeAi() })).toEqual({ skipped: "geen netwerk (test)" });
    const seen: string[] = [];
    const r = await lab.runDemandResearch({ now: NOW, ai: withNet({}, { seen }) }) as import("../src/agents/ideaLab.js").DemandRun;
    expect(r.added).toBeGreaterThanOrEqual(3);
    const rows = await db.ideaEvidence.findMany({ where: { kind: "demand-gap" } });
    expect(rows).toHaveLength(r.added);
    const se = rows.find((x) => x.source === "demand:stackexchange")!;
    expect(se).toMatchObject({ what: 'Software to turn dashcam footage into a "diagram" for insurance claims?', answers: "nog geen enkel antwoord" });
    expect(se.demand).toMatch(/2\.4k weergaven/);
    expect(se.demandScore).toBeGreaterThan(0);
    expect((await getSetting<{ status: Record<string, { ok: boolean }> }>(lab.DEMAND_RUN_KEY))!.status.stackexchange.ok).toBe(true);
    // Within 20 hours nothing is asked again; forced, the known URLs are not added twice.
    const asked = seen.length;
    expect(await lab.runDemandResearch({ now: new Date(NOW.getTime() + 3600_000), ai: withNet({}, { seen }) })).toMatchObject({ skipped: "vandaag al gezocht" });
    expect(seen.length).toBe(asked);
    await lab.runDemandResearch({ now: new Date(NOW.getTime() + 3600_000), ai: withNet(), force: true });
    expect(await db.ideaEvidence.count({ where: { what: se.what } })).toBe(1);
    // A refusing source is reported, the rest still lands.
    await db.ideaEvidence.deleteMany();
    await db.setting.deleteMany({ where: { key: { startsWith: "ideas." } } });
    const r2 = await lab.runDemandResearch({ now: NOW, ai: withNet({}, { refuse: ["stackexchange"] }) }) as import("../src/agents/ideaLab.js").DemandRun;
    expect(r2.status.stackexchange).toMatchObject({ ok: false });
    expect(r2.added).toBeGreaterThan(0);
  });

  it("the lab starts from demand gaps: the generator sees them, a candidate citing none or too dear to start fails, the pitch shows the demand and the start cost", async () => {
    // Money evidence and demand gaps in the bank first.
    await lab.runResearch({ now: NOW, ai: withNet() });
    const gaps = await db.ideaEvidence.findMany({ where: { kind: "demand-gap" }, orderBy: { demandScore: "desc" } });
    expect(gaps.length).toBeGreaterThanOrEqual(3);
    const cand = (title: string, demandUrls: string[], monthlyEur = 10) => ({
      title, oneLiner: `${title} for insurers`, sells: "a 60 s accident diagram video", buyer: "US insurance adjusters", price: "$290 per video", firstBuyers: "the Brain e-mails agencies from state registers",
      advantage: "a video pipeline", whyNotObvious: "nobody answers this question", sector: "insurance", evidenceUrls: [EV[1]], demandUrls, startCost: { oneOffEur: 0, monthlyEur, note: "hosting" },
    });
    const seen: { purpose: string; prompt: string }[] = [];
    const base = withNet({ idea_lab_generate_daily: { candidates: [
      cand("Police Report to Diagram Videos", [gaps[0].url]),
      cand("Generic Claims Dashboard", []),
      cand("Satellite Roof Proof", [gaps[1].url], 450),
    ] } });
    const ai: Ai = { ...base, json: (async (o: { purpose: string; prompt: string }) => { seen.push(o); return (base.json as (x: unknown) => Promise<unknown>)(o); }) as unknown as Ai["json"] };
    const r = await lab.runLab({ now: NOW, ai });
    expect((r as { pitched: string[] }).pitched).toEqual(["Police Report to Diagram Videos"]);
    const gen = seen.find((x) => x.purpose === "idea_lab_generate_daily")!;
    expect(gen.prompt).toContain("DEMAND GAPS");
    expect(gen.prompt).toContain(gaps[0].what);
    expect(gen.prompt).toMatch(/STARTS FROM A DEMAND GAP/);
    // Idea bar widened (22 Dec): the generator must state the first-customer channel and whether it needs our mailbox.
    expect(gen.prompt).toMatch(/firstChannel/);
    expect(gen.prompt).toMatch(/20 a day/);
    const crit = seen.find((x) => x.purpose === "idea_lab_critic")!;
    expect(crit.prompt).toContain("DEMAND GAP:");
    const byTitle = Object.fromEntries((await db.ideaCandidate.findMany()).map((c) => [c.title, c]));
    expect(byTitle["Generic Claims Dashboard"].gates).toContain("geen zoekvraag geciteerd (vraag zonder goede antwoorden)");
    expect((byTitle["Satellite Roof Proof"].gates as string[]).join(" ")).toMatch(/te duur om te starten \(€450\/maand/);
    const idea = await db.idea.findFirstOrThrow();
    const d = idea.demand as { gaps: { query: string; demand: string; answers: string }[]; startCost: { monthlyEur: number } };
    expect(d.gaps[0]).toMatchObject({ query: gaps[0].what, demand: gaps[0].demand, answers: gaps[0].answers });
    expect(d.startCost.monthlyEur).toBe(10);
    expect(idea.body).toMatch(/Zoekvraag/);
    expect(idea.body).toContain("€0 eenmalig + €10/maand");
    // Its first customers come only through our mailbox: shown, and timeToSale capped at 5.
    expect((idea.demand as { firstChannel: { kind: string } }).firstChannel).toMatchObject({ kind: "own-mailbox", usesMailbox: true });
    expect(idea.body).toMatch(/Eerste klanten: .*onze ene mailbox/);
    expect((byTitle["Police Report to Diagram Videos"].scores as { timeToSale: number }).timeToSale).toBe(5);
    expect((idea.sources as { title: string }[])[0].title).toMatch(/^Zoekvraag: /);
    // The dashboard: the lab's demand panel and the card's demand block.
    const v = JSON.parse(JSON.stringify(await lab.labView(NOW)));
    expect(v.demand.count).toBe(gaps.length);
    expect(v.demand.top[0].what).toBe(gaps[0].what);
    const g = globalThis as Record<string, unknown>;
    g.Node = FakeNode;
    g.document = { createElement: (t: string) => new FakeNode(t), createTextNode: (t: string) => new FakeNode("#text", t), getElementById: () => null };
    // @ts-expect-error plain JS module without types
    const { demandBlock } = await import("../src/dashboard/js/ideas.js");
    const text = demandBlock(JSON.parse(JSON.stringify(idea.demand))).textContent;
    expect(text).toContain("Zoekvraag");
    expect(text).toContain(gaps[0].what);
    expect(text).toContain("€0 eenmalig + €10/maand vóór de eerste verkoop (hosting)");
    expect(text).toMatch(/Eerste klanten: .*onze ene mailbox/);
  });

  // ---------- Ideas broad, not lawyers + keep going until N pass (Jarne, 23 Dec) ----------

  const WORDS = ["falcon", "quartz", "meadow", "lantern", "harbor", "violet", "summit", "pebble", "ember", "tundra", "orchid", "canyon", "glacier", "saffron", "willow", "cobalt"];
  /** A model whose generator writes 2 legal and 2 non-legal candidates per call, each round with new words; critic and debate pass everything alive. */
  const roundAi = (o: { failAll?: boolean } = {}) => {
    const prompts: { purpose: string; prompt: string }[] = [];
    let gen = 0;
    const base = fakeAi();
    const ai: Ai = { ...base, json: (async (x: { purpose: string; prompt: string }) => {
      prompts.push({ purpose: x.purpose, prompt: x.prompt });
      calls.push(x.purpose);
      await db.cost.create({ data: { agentId: "scout", category: "claude_api", amountCents: 3, currency: "USD", note: x.purpose, occurredAt: NOW } });
      if (x.purpose.startsWith("idea_lab_generate")) {
        const g = gen++;
        const w = (i: number, k = 0) => `${WORDS[(i * 4 + k) % WORDS.length]}${g}x${k}`;
        const ev = o.failAll ? ["https://not-in-bank.com/x"] : [EV[0]];
        const c = (i: number, kind: string, buyer: string, sector: string, market: string) => ({
          title: `${w(i)} ${w(i, 1)} ${kind}`, oneLiner: `${w(i, 2)} ${w(i, 3)} for ${buyer}`, sells: kind, buyer, price: "$400", firstBuyers: "search pages",
          advantage: "video pipeline", whyNotObvious: "x", sector, evidenceUrls: ev, market });
        return { candidates: [
          c(0, "Deposition Clips", "injury law firms", "legal", "creators"),
          c(1, "Jury Boards", "trial attorneys", "legal", "legal"),
          c(2, "Sourdough Coach", "home bakers", "food", "hobbies"),
          c(3, "Creator Thumbnails", "small YouTubers", "creators", "creators"),
        ] };
      }
      const passAll = (n: number) => Array.from({ length: n }, (_, index) => index);
      if (x.purpose === "idea_lab_critic") return { reviews: passAll(4).map((index) => ({ index, scores: { novelty: 8, evidence: 7, timeToSale: 7, cost: 8, risk: 9, fit: 8 }, basic: false, local: false, unproven: false, needsAudience: false, banRisk: false, attack: "Wie betaalt?" })) };
      if (x.purpose === "idea_lab_taste") return { judgements: passAll(4).map((index) => ({ index, taste: 8, reason: "ok" })) };
      if (x.purpose === "idea_lab_debate") return { rounds: passAll(4).map((index) => ({ index, rebuttal: "r", verdict: "pass", scores: { novelty: 8, evidence: 7, timeToSale: 7, cost: 8, risk: 9, fit: 8 }, summary: "Staat." })) };
      return (base.json as unknown as (y: unknown) => Promise<unknown>)(x);
    }) as unknown as Ai["json"] };
    return { ai, prompts };
  };
  const bank = async () => {
    await db.ideaEvidence.create({ data: { url: EV[0], what: "Pet DNA kit comparison site", payer: "dog owners", amount: "$300k exit", source: "test" } });
    for (let i = 0; i < 5; i++) await db.ideaEvidence.create({ data: { url: `https://x.com/filler/${i}`, what: "filler", payer: "x", amount: "$1", source: "test" } });
  };

  it("a lab round lets at most one legal candidate through and tells the generator which markets to cover", async () => {
    await bank();
    const { ai, prompts } = roundAi();
    await lab.runLab({ now: NOW, ai });
    const cands = await db.ideaCandidate.findMany();
    const legal = cands.filter((c) => /Deposition|Jury/.test(c.title));
    expect(legal.filter((c) => !(c.gates as string[]).length)).toHaveLength(1);
    expect(legal.flatMap((c) => c.gates as string[]).join()).toMatch(/te veel juridisch/);
    const gen = prompts.find((p) => p.purpose.startsWith("idea_lab_generate"))!.prompt;
    expect(gen).toMatch(/MARKETS/);
    expect(gen).toMatch(/At most ONE candidate in the whole round may be about lawyers/);
  });

  it("keeps going round after round until 5 passed, each round learning from why the last one failed", async () => {
    await bank();
    const { ai, prompts } = roundAi();
    const r = await lab.runUntil({ target: 5, now: NOW, ai });
    expect(r).toMatchObject({ status: "klaar", passed: 5, target: 5, round: 2 });
    expect(await db.idea.count()).toBe(5);
    expect(await db.ideaCandidate.count({ where: { runId: { startsWith: `until-${r.id}-r1-` } } })).toBe(4);
    const gens = prompts.filter((p) => p.purpose === "idea_lab_generate_until");
    expect(gens).toHaveLength(2);
    expect(gens[0].prompt).not.toMatch(/AVOID/);
    expect(gens[1].prompt).toMatch(/AVOID/);
    expect(gens[1].prompt).toMatch(/Jury Boards"/);
    expect(gens[1].prompt).toMatch(/te veel juridisch/);
    expect((await getSetting<{ status: string }>(lab.UNTIL_KEY))?.status).toBe("klaar");
    // The dashboard shows the progress line.
    const v = JSON.parse(JSON.stringify(await lab.labView(NOW)));
    expect(v.until.line).toBe("Klaar: 5 van 5 ideeën door na 2 rondes");
    const g = globalThis as Record<string, unknown>;
    g.Node = FakeNode;
    g.document = { createElement: (t: string) => new FakeNode(t), createTextNode: (t: string) => new FakeNode("#text", t), getElementById: () => null };
    // @ts-expect-error plain JS module without types
    const { untilPanel } = await import("../src/dashboard/js/ideas.js");
    expect(untilPanel({ ...v.until, status: "bezig", passed: 2, round: 4, line: "Bezig: 2 van 5 ideeën door, ronde 4 van 12" }).textContent).toContain("Bezig: 2 van 5 ideeën door, ronde 4 van 12");
  });

  it("stops at its maximum number of rounds when nothing passes (the bar never drops)", async () => {
    await bank();
    const { ai, prompts } = roundAi({ failAll: true });
    const r = await lab.runUntil({ target: 5, maxRounds: 2, now: NOW, ai });
    expect(r).toMatchObject({ status: "gestopt", passed: 0, round: 2, reason: "maximum van 2 rondes bereikt" });
    // Without proof from the bank they may still earn it (23 Dec): the critic judges them and a proof search runs, but
    // nothing real is found, so none passes, whatever the critic thought of the idea itself.
    expect(prompts.filter((p) => p.purpose === "idea_lab_critic")).toHaveLength(2);
    expect(prompts.filter((p) => p.purpose === "idea_lab_debate")).toHaveLength(0);
    expect(await db.idea.count()).toBe(0);
    const cands = await db.ideaCandidate.findMany();
    expect(cands.every((c) => (c.gates as string[]).length > 0)).toBe(true);
    expect(cands.flatMap((c) => c.gates as string[])).toContain("geen betalingsbewijs gevonden bij gericht zoeken");
    // Each round shows why its candidates fell, per gate.
    const st = (await getSetting<import("../src/lib/ideaDiversity.js").UntilState>(lab.UNTIL_KEY))!;
    expect(st.rounds).toHaveLength(2);
    expect(st.rounds![0].gates["geen bewijs uit de bank"]).toBe(4);
    expect(st.rounds![0].proof).toMatchObject({ searched: 3, found: 0, rescued: 0 });
    const v = JSON.parse(JSON.stringify(await lab.labView(NOW)));
    expect(v.until.rounds[0].line).toMatch(/^Ronde 1: 4 kandidaten, 0 door · geen bewijs uit de bank 4×.* · gericht bewijs: 3 gezocht, 0 gevonden, 0 gered$/);
  });

  // ---------- Targeted proof per candidate (23 Dec: 80+ candidates, 0 passed, all on "onbewezen vraag") ----------

  /** A round whose candidates cite no proof: a strong one, one the critic calls basic, a generic service without a mechanism. */
  const proofAi = (o: { extract?: (prompt: string) => unknown; critic2?: Record<string, unknown> } = {}) => {
    const prompts: { purpose: string; prompt: string }[] = [];
    const searched: string[] = [];
    const base = fakeAi();
    const cand = (title: string, sells: string, buyer: string, market: string, mechanism: string) => ({
      title, oneLiner: `${title}: ${sells} for ${buyer}`, sells, buyer, price: "$29", firstBuyers: "Etsy search", advantage: "data pipeline", whyNotObvious: "x",
      sector: market, evidenceUrls: [], demandUrls: [], market, mechanism, gapFit: "", startCost: { oneOffEur: 0, monthlyEur: 5, note: "hosting" },
      firstChannel: { kind: "marketplace", usesMailbox: false, note: "Etsy" } });
    const ai: Ai = { ...base,
      research: (async (x: { purpose: string; prompt: string }) => {
        if (x.purpose === "idea_lab_proof_search") searched.push(x.prompt);
        return { text: "Crumb analysis reports sell on Etsy for $24, 1,900 sales. Someone's blog about cars.", sources: [{ url: "https://www.etsy.com/listing/777/crumb-report?ref=x", title: "e" }, { url: "https://cars.example/blog", title: "c" }] };
      }) as unknown as Ai["research"],
      json: (async (x: { purpose: string; prompt: string }) => {
        prompts.push({ purpose: x.purpose, prompt: x.prompt });
        await db.cost.create({ data: { agentId: "scout", category: "claude_api", amountCents: 3, currency: "USD", note: x.purpose, occurredAt: NOW } });
        const ok = { novelty: 8, evidence: 7, timeToSale: 7, cost: 8, risk: 9, fit: 8 };
        if (x.purpose.startsWith("idea_lab_generate")) return { candidates: [
          cand("Sourdough Crumb Lab", "a crumb-photo analysis report", "home sourdough bakers", "hobbies", "a scoring model trained on 40k public crumb photos with labelled hydration"),
          cand("Dog Walk Planner", "a walk planner", "dog owners", "pets", "a list of parks from open data with dog rules per park"),
          cand("Gym Reels Studio", "short reels for gyms", "gym owners", "health", "reels"),
        ] };
        // The first critic: no proof yet, so unproven; the planner is basic too.
        if (x.purpose === "idea_lab_critic") return { reviews: [
          { index: 0, scores: { ...ok, evidence: 2 }, basic: false, local: false, unproven: true, needsAudience: false, banRisk: false, attack: "Geen bewijs dat bakkers betalen." },
          { index: 1, scores: { ...ok, novelty: 3, evidence: 2 }, basic: true, local: false, unproven: true, needsAudience: false, banRisk: false, attack: "Honderdste planner." },
        ] };
        if (x.purpose === "idea_lab_taste") return { judgements: [{ index: 0, taste: 8, reason: "ok" }, { index: 1, taste: 3, reason: "basic" }] };
        if (x.purpose === "idea_lab_proof_extract") return o.extract ? o.extract(x.prompt) : { items: [
          { index: 0, url: "https://www.etsy.com/listing/777/crumb-report", kind: "payment", what: "Sourdough crumb analysis report on Etsy", payer: "home bakers", amount: "$24, 1,900 sales", answersNow: "", why: "the same bakers buy a crumb report" },
          { index: 0, url: "https://invented.example/proof", kind: "payment", what: "made up", payer: "x", amount: "$99", answersNow: "", why: "x" },
        ] };
        if (x.purpose === "idea_lab_critic_proof") return o.critic2 ?? { reviews: [{ index: 0, scores: ok, basic: false, local: false, unproven: false, needsAudience: false, banRisk: false, attack: "Etsy toont 1.900 verkopen." }] };
        if (x.purpose === "idea_lab_debate") return { rounds: [{ index: 0, rebuttal: "r", verdict: "pass", scores: ok, summary: "Staat." }] };
        return (base.json as unknown as (y: unknown) => Promise<unknown>)(x);
      }) as unknown as Ai["json"] };
    return { ai, prompts, searched };
  };

  it("a candidate that lacks only proof gets one targeted search; real proof is stored, linked and judged again by the same critic", async () => {
    await bank();
    const { ai, prompts, searched } = proofAi();
    const r = await lab.runLab({ now: NOW, ai, origin: "until", untilId: "p1", round: 1, pitchLimit: 5 }) as { pitched: string[]; proof: unknown; gateCounts: Record<string, number> };
    expect(r.pitched).toEqual(["Sourdough Crumb Lab"]);
    expect(r.proof).toEqual({ searched: 1, found: 1, rescued: 1 });
    // Only the candidate failing on evidence alone was searched: not the basic planner, not the generic reels service.
    expect(searched).toHaveLength(1);
    expect(searched[0]).toMatch(/Sourdough Crumb Lab/);
    expect(searched[0]).toMatch(/ALREADY PAY/);
    const byTitle = Object.fromEntries((await db.ideaCandidate.findMany()).map((c) => [c.title, c]));
    expect(byTitle["Gym Reels Studio"].gates).toContain("generieke contentdienst zonder eigen mechanisme");
    expect(byTitle["Dog Walk Planner"].gates).toContain("te basic");
    // The real URL is in the bank as payment proof and linked to the candidate; the invented one is not.
    const e = await db.ideaEvidence.findUniqueOrThrow({ where: { url: "https://etsy.com/listing/777/crumb-report" } });
    expect(e).toMatchObject({ kind: "money", source: "proof-search", sector: "hobbies" });
    expect(await db.ideaEvidence.count({ where: { url: { contains: "invented" } } })).toBe(0);
    expect((byTitle["Sourdough Crumb Lab"].concept as { evidenceUrls: string[] }).evidenceUrls).toContain(e.url);
    // The second critic saw the new evidence.
    const crit2 = prompts.find((p) => p.purpose === "idea_lab_critic_proof")!;
    expect(crit2.prompt).toContain("Sourdough crumb analysis report on Etsy");
    expect(r.gateCounts).toMatchObject({ "te basic": 1, "generieke contentdienst zonder eigen mechanisme": 1 });
  });

  it("proof about another buyer does not pass: the critic still calls it unproven and the candidate stays out", async () => {
    await bank();
    const bad = { novelty: 8, evidence: 2, timeToSale: 7, cost: 8, risk: 9, fit: 8 };
    const { ai } = proofAi({ critic2: { reviews: [{ index: 0, scores: bad, basic: false, local: false, unproven: true, needsAudience: false, banRisk: false, attack: "Het bewijs gaat over iets anders." }] } });
    const r = await lab.runLab({ now: NOW, ai, origin: "until", untilId: "p2", round: 1, pitchLimit: 5 }) as { pitched: string[]; proof: unknown };
    expect(r.pitched).toEqual([]);
    expect(r.proof).toEqual({ searched: 1, found: 1, rescued: 0 });
    const c = await db.ideaCandidate.findFirstOrThrow({ where: { title: "Sourdough Crumb Lab" } });
    expect(c.gates).toContain("onbewezen vraag");
  });

  it("asks the round's markets where their buyers ask, and shows the generator its gaps per market with the rules against noise and basic", async () => {
    await bank();
    const seen: string[] = [];
    const { ai: a0, prompts } = roundAi();
    const ai: Ai = { ...a0, fetch: fakeFetch({ seen }), sleep: async () => {} };
    await lab.runLab({ now: NOW, ai, origin: "until", untilId: "m1", round: 2, pitchLimit: 5 });
    const subs = seen.filter((u) => u.includes("www.reddit.com/r/")).map((u) => u.split("/r/")[1].split("/")[0]);
    const sites = seen.filter((u) => u.includes("api.stackexchange.com")).map((u) => new URL(u).searchParams.get("site"));
    expect(subs.length).toBeGreaterThanOrEqual(5);
    expect(subs.length).toBeLessThanOrEqual(10 + 4);
    expect(sites.length).toBeLessThanOrEqual(10 + 4);
    const { MARKET_SOURCES, SUBREDDITS } = await import("../src/lib/demandGaps.js");
    const known = new Set([...SUBREDDITS, ...Object.values(MARKET_SOURCES).flatMap((m) => m.subs)]);
    expect(subs.every((x) => known.has(x))).toBe(true);
    expect(subs.filter((x) => !(SUBREDDITS as readonly string[]).includes(x)).length).toBeGreaterThanOrEqual(3); // market subreddits beyond the general list
    expect(await db.ideaEvidence.count({ where: { kind: "demand-gap" } })).toBeGreaterThan(0);
    const gen = prompts.find((p) => p.purpose === "idea_lab_generate_until")!.prompt;
    expect(gen).toContain("DEMAND GAPS PER MARKET");
    // Keep-going mode writes 8 deeper candidates (23 Dec), one market each: every planned market has its own block.
    const { marketPlan } = await import("../src/lib/ideaDiversity.js");
    for (const m of new Set(marketPlan(8, 2))) expect(gen).toContain(`[${m}]:`);
    expect(gen).toMatch(/leave demandUrls EMPTY/);
    expect(gen).toMatch(/Never cite an unrelated question/);
    expect(gen).toMatch(/NOT BASIC/);
    expect(gen).toMatch(/mechanism = /);
    // A second round in the same hour asks nothing again (cached a day per site and subreddit).
    const before = seen.length;
    await lab.runLab({ now: NOW, ai, origin: "until", untilId: "m1", round: 2, pitchLimit: 0 });
    expect(seen.length).toBe(before);
  });

  it("a new keep-going run learns from what the lab rejected in the last 24 hours", async () => {
    await bank();
    await db.ideaCandidate.create({ data: { day: "2026-12-15", runId: "until-old-r6-x", origin: "until", title: "Storefront Utility Diagrams", concept: {}, verdict: "rejected",
      gates: ["te basic", "onbewezen vraag"], critic: "Generiek en het bewijs gaat over iets anders.", createdAt: new Date(NOW.getTime() - 3600_000) } });
    const { ai, prompts } = roundAi();
    await lab.runUntil({ target: 1, now: NOW, ai });
    const gen = prompts.find((p) => p.purpose === "idea_lab_generate_until")!.prompt;
    expect(gen).toMatch(/AVOID/);
    expect(gen).toContain("Storefront Utility Diagrams");
    expect(gen).toContain("Generiek en het bewijs gaat over iets anders.");
  });

  it("searches proof for at most 5 candidates a round, the best first", async () => {
    await bank();
    const base = proofAi();
    const searched: string[] = [];
    const ok = { novelty: 8, evidence: 2, timeToSale: 7, cost: 8, risk: 9, fit: 8 };
    const names = ["Alpha Kiln Logs", "Beta Hive Scales", "Gamma Loom Charts", "Delta Reef Counts", "Epsilon Moss Maps", "Zeta Cider Logs", "Eta Kite Winds"];
    const ai: Ai = { ...base.ai,
      research: (async (x: { purpose: string; prompt: string }) => { if (x.purpose === "idea_lab_proof_search") searched.push(x.prompt); return { text: "", sources: [] }; }) as unknown as Ai["research"],
      json: (async (x: { purpose: string; prompt: string }) => {
        if (x.purpose.startsWith("idea_lab_generate")) return { candidates: names.map((t, i) => ({ title: t, oneLiner: `${t} oneliner ${i}`, sells: `item ${i}`, buyer: "makers", price: "$30", firstBuyers: "search",
          advantage: "x", whyNotObvious: "x", sector: "x", evidenceUrls: [], demandUrls: [], market: ["hobbies", "pets", "travel", "games", "arts", "sports", "home"][i], mechanism: "a specific open data set joined with our own photo pipeline", gapFit: "" })) };
        if (x.purpose === "idea_lab_critic") return { reviews: names.map((_, index) => ({ index, scores: { ...ok, fit: 10 - index }, basic: false, local: false, unproven: true, needsAudience: false, banRisk: false, attack: "?" })) };
        if (x.purpose === "idea_lab_taste") return { judgements: [] };
        return (base.ai.json as unknown as (y: unknown) => Promise<unknown>)(x);
      }) as unknown as Ai["json"] };
    const r = await lab.runLab({ now: NOW, ai, origin: "until", untilId: "p3", round: 1, pitchLimit: 5 }) as { proof: { searched: number } };
    expect(r.proof.searched).toBe(5);
    expect(searched.map((p) => p.match(/"([^"]+)"/)![1])).toEqual(names.slice(0, 5));
  });

  it("stops before a round when the Brain's day budget is nearly used, without a model call", async () => {
    await bank();
    await db.cost.create({ data: { agentId: "scout", category: "claude_api", amountCents: 100_000, currency: "EUR", occurredAt: NOW } });
    {
      const { ai } = roundAi();
      const r = await lab.runUntil({ target: 5, now: NOW, ai });
      expect(r).toMatchObject({ status: "gestopt", round: 0, reason: expect.stringMatching(/dagbudget van de Brain bijna op/) });
      expect(calls).toEqual([]);
    }
  });

  it("a retry continues today's unfinished run: same id, next round, passes counted from the database", async () => {
    await bank();
    const { setSetting } = await import("../src/db.js");
    await db.ideaCandidate.create({ data: { day: "2026-12-15", runId: "until-abc-r1-x", origin: "until", title: "Earlier Winner", concept: {}, verdict: "pitched" } });
    await setSetting(lab.UNTIL_KEY, { id: "abc", status: "bezig", target: 2, maxRounds: 12, round: 3, passed: 1, startedAt: NOW.toISOString() });
    const { ai } = roundAi();
    const r = await lab.runUntil({ target: 2, now: NOW, ai });
    expect(r).toMatchObject({ id: "abc", status: "klaar", passed: 2, round: 4 });
    expect(r.titles?.[0]).toBe("Earlier Winner");
  });

  // ---------- Paid pain first (23 Dec: ~14 rounds, ~190 candidates, 0 passed) ----------

  const FIVERR = "https://www.fiverr.com/pro/roof-3d-renders?ref=abc";
  const G2 = "https://www.g2.com/categories/hvac-reporting";
  /** An until round whose research finds paid pain; the generator builds one strong candidate and one basic one from it. */
  const painAi = (o: { cost?: number } = {}) => {
    const prompts: { purpose: string; prompt: string; system: string }[] = [];
    const looked: string[] = [];
    const base = fakeAi();
    const ok = { novelty: 8, evidence: 8, timeToSale: 7, cost: 8, risk: 9, fit: 8 };
    const ai: Ai = { ...base,
      research: (async (x: { purpose: string; prompt: string }) => {
        if (x.purpose === "idea_lab_paid_pain") {
          looked.push(x.prompt);
          if (o.cost) await db.cost.create({ data: { agentId: "scout", category: "claude_api", amountCents: o.cost, currency: "EUR", note: x.purpose, occurredAt: NOW } });
          return { text: "Fiverr Pro: 3D roof renders from drone photos, $450, 1,200 reviews, 5-day turnaround. G2: HVAC reporting tools $199/month, reviewers say reports look generic.",
            sources: [{ url: FIVERR, title: "f" }, { url: G2, title: "g" }] };
        }
        return { text: "", sources: [] };
      }) as unknown as Ai["research"],
      json: (async (x: { purpose: string; prompt: string; system: string }) => {
        prompts.push(x);
        await db.cost.create({ data: { agentId: "scout", category: "claude_api", amountCents: 3, currency: "USD", note: x.purpose, occurredAt: NOW } });
        if (x.purpose === "idea_lab_paid_pain_extract") return { items: [
          { theme: 0, url: FIVERR, what: "3D roof renders from drone photos", payer: "roofing contractors", amount: "$450 per job", volume: "1,200 reviews", badNow: "5-day turnaround and costly revisions" },
          { theme: 0, url: G2, what: "HVAC maintenance reporting software", payer: "HVAC firms", amount: "$199/month", volume: "430 reviews", badNow: "reports look generic to homeowners" },
          { theme: 1, url: "https://invented.example/pain", what: "made up", payer: "x", amount: "$900", volume: "", badNow: "slow and expensive today" },
          { theme: 0, url: "https://www.fiverr.com/cheap", what: "cheap gig", payer: "x", amount: "$40", volume: "", badNow: "slow and expensive today" },
        ] };
        if (x.purpose.startsWith("idea_lab_generate")) {
          const cite = (u: string) => (x.prompt.includes(u) ? [u] : []);
          const c = (title: string, sells: string, buyer: string, ev: string[], mechanism: string) => ({
            title, oneLiner: `${title}: ${sells} for ${buyer}`, sells, buyer, price: "$149 per job", firstBuyers: "Fiverr Pro and Google search for roof render",
            advantage: "video pipeline", whyNotObvious: "today it takes 5 days and costs $450", sector: "trades", evidenceUrls: ev, demandUrls: [], market: "trades", mechanism, gapFit: "",
            startCost: { oneOffEur: 0, monthlyEur: 10, note: "hosting" }, firstChannel: { kind: "marketplace", usesMailbox: false, note: "Fiverr Pro" } });
          return { candidates: [
            c("Roofline 3D Same-Day", "a same-day 3D roof render video from the contractor's drone photos", "roofing contractors", cite("https://fiverr.com/pro/roof-3d-renders"),
              "photogrammetry from drone stills into our animation pipeline, rendered the same day"),
            c("HVAC Report Cards", "a nicer HVAC report", "HVAC firms", cite("https://g2.com/categories/hvac-reporting"), "a template with the firm's logo on each report page"),
          ] };
        }
        if (x.purpose === "idea_lab_critic") return { reviews: [
          { index: 0, scores: ok, basic: false, local: false, unproven: false, needsAudience: false, banRisk: false, attack: "Fiverr toont 1.200 reviews aan $450." },
          { index: 1, scores: { ...ok, novelty: 3 }, basic: true, local: false, unproven: false, needsAudience: false, banRisk: false, attack: "Een sjabloon." },
        ] };
        if (x.purpose === "idea_lab_taste") return { judgements: [{ index: 0, taste: 8, reason: "ok" }, { index: 1, taste: 3, reason: "basic" }] };
        if (x.purpose === "idea_lab_debate") return { rounds: [{ index: 0, rebuttal: "r", verdict: "pass", scores: ok, summary: "Staat." }] };
        return (base.json as unknown as (y: unknown) => Promise<unknown>)(x);
      }) as unknown as Ai["json"] };
    return { ai, prompts, looked };
  };

  it("an until round finds paid pain first, builds candidates on it, and a good one passes the same critic and is pitched", async () => {
    await bank();
    const { ai, prompts, looked } = painAi();
    const r = await lab.runLab({ now: NOW, ai, origin: "until", untilId: "pp1", round: 1, pitchLimit: 5 }) as { pitched: string[]; paidPain: unknown; gateCounts: Record<string, number> };
    // At most 3 lookups, in the round's markets, then one extraction.
    expect(looked.length).toBeGreaterThan(0);
    expect(looked.length).toBeLessThanOrEqual(3);
    expect(looked[0]).toMatch(/ALREADY PAY A LOT/);
    expect(prompts.filter((p) => p.purpose === "idea_lab_paid_pain_extract")).toHaveLength(1);
    // Stored as payment evidence with payer, amount, URL and what is bad today; nothing invented or under the price bar.
    const pay = await db.ideaEvidence.findMany({ where: { kind: "payment" }, orderBy: { url: "asc" } });
    expect(pay.map((e) => e.url)).toEqual(["https://fiverr.com/pro/roof-3d-renders", "https://g2.com/categories/hvac-reporting"]);
    expect(pay[0]).toMatchObject({ source: "paid-pain", payer: "roofing contractors", amount: "$450 per job", amountUsd: 450, demand: "1,200 reviews", answers: "5-day turnaround and costly revisions" });
    expect(await db.ideaEvidence.count({ where: { url: { contains: "invented" } } })).toBe(0);
    expect(await db.ideaEvidence.count({ where: { url: { contains: "fiverr.com/cheap" } } })).toBe(0);
    // The generator got the payment items first, the level anchors and the citation rule.
    const gen = prompts.find((p) => p.purpose === "idea_lab_generate_until")!.prompt;
    expect(gen.startsWith("PAID PAIN")).toBe(true);
    expect(gen).toContain("https://fiverr.com/pro/roof-3d-renders");
    expect(gen).toContain("bad today: 5-day turnaround");
    expect(gen).toMatch(/LEVEL/);
    expect(gen).toContain("Crash Explainer");
    expect(gen).toContain("Hidden Gem Guessr");
    // Candidates cite the payment URLs, so they have bank proof; the critic still judges them (the basic one fails).
    const byTitle = Object.fromEntries((await db.ideaCandidate.findMany()).map((c) => [c.title, c]));
    expect((byTitle["Roofline 3D Same-Day"].concept as { evidenceUrls: string[] }).evidenceUrls).toEqual(["https://fiverr.com/pro/roof-3d-renders"]);
    expect(byTitle["Roofline 3D Same-Day"].gates).toEqual([]);
    expect(byTitle["HVAC Report Cards"].gates).toContain("te basic");
    expect(Object.keys(r.gateCounts)).not.toContain("geen bewijs uit de bank");
    // The critic saw the paid pain itself.
    const crit = prompts.find((p) => p.purpose === "idea_lab_critic")!.prompt;
    expect(crit).toMatch(/PAID PAIN: 3D roof renders.*bad today: 5-day turnaround/);
    expect(r.pitched).toEqual(["Roofline 3D Same-Day"]);
    expect(r.paidPain).toMatchObject({ found: 2, offered: 2, evidenceFirst: true });
    const pitch = prompts.find((p) => p.purpose === "idea_lab_pitch")!.prompt;
    expect(pitch).toContain("PAID PAIN: 3D roof renders");
    expect(await db.idea.count()).toBe(1);
    expect((await db.ideaEvidence.findUniqueOrThrow({ where: { url: "https://fiverr.com/pro/roof-3d-renders" } })).usedCount).toBe(1);
  });

  it("a retried round reuses its paid pain without new lookups; a new round rotates to other themes", async () => {
    await bank();
    const { ai, looked } = painAi();
    await lab.runLab({ now: NOW, ai, origin: "until", untilId: "pp2", round: 1, pitchLimit: 0 });
    const first = looked.length;
    await lab.runLab({ now: NOW, ai, origin: "until", untilId: "pp2", round: 1, pitchLimit: 0 });
    expect(looked.length).toBe(first);
    await lab.runLab({ now: NOW, ai, origin: "until", untilId: "pp2", round: 2, pitchLimit: 0 });
    const again = looked.slice(first);
    expect(again.length).toBeGreaterThan(0);
    expect(again.length).toBeLessThanOrEqual(3);
    expect(again.some((q) => looked.slice(0, first).includes(q))).toBe(false);
  });

  it("paid-pain lookups stay within the lab's daily cap: the round stops cleanly when it is reached", async () => {
    await bank();
    await db.setting.create({ data: { key: lab.LAB_KEY, value: { capCents: 40 } } });
    const { ai, looked, prompts } = painAi({ cost: 25 });
    const r = await lab.runLab({ now: NOW, ai, origin: "until", untilId: "pp3", round: 1, pitchLimit: 5 });
    expect(r).toMatchObject({ skipped: expect.stringMatching(/daglimiet van het ideeënlab/) });
    expect(looked).toHaveLength(2);
    expect(prompts.some((p) => p.purpose.startsWith("idea_lab_generate"))).toBe(false);
  });

  it("the daily lab never runs the paid-pain research", async () => {
    await bank();
    const { ai, looked } = painAi();
    await lab.runLab({ now: NOW, ai });
    expect(looked).toHaveLength(0);
  });

  // ---------- 25 Dec: no money wasted; paused until Jarne asks ----------

  /** A model whose until-round costs `cost` cents per call, so a cap can fall in the middle of a round. */
  const costAi = (cost: number) => {
    const { ai } = roundAi();
    const inner = ai.json as unknown as (x: { purpose: string }) => Promise<unknown>;
    return { ...ai, json: (async (x: { purpose: string }) => {
      await db.cost.create({ data: { agentId: "scout", category: "claude_api", amountCents: cost, currency: "EUR", note: x.purpose, occurredAt: NOW } });
      return inner(x);
    }) as unknown as Ai["json"] };
  };

  it("a round that the budget stops before the critic keeps its candidates; the next run judges them first and generates nothing", async () => {
    await bank();
    // The cap falls right after the generation: 100 for the round, the generator's call takes it past.
    await db.cost.create({ data: { agentId: "scout", category: "claude_api", amountCents: 95, currency: "EUR", occurredAt: NOW } });
    const r1 = await lab.runLab({ now: NOW, ai: costAi(10), origin: "until", untilId: "k1", round: 1, pitchLimit: 5, capTotalCents: 100 }) as { capStop: string; unjudged: number; passedGates: number };
    expect(r1.capStop).toMatch(/vóór de criticus/);
    expect(r1.unjudged).toBeGreaterThan(0);
    expect(r1.passedGates).toBe(0);
    const kept = await db.ideaCandidate.findMany({ where: { verdict: "unjudged" } });
    expect(kept).toHaveLength(r1.unjudged);
    expect(await lab.unjudgedCandidates(NOW, 50)).toHaveLength(kept.length);
    // The dashboard says so instead of "afgevallen".
    const v = JSON.parse(JSON.stringify(await lab.labView(NOW)));
    expect(v.waiting).toBe(kept.length);
    expect(v.candidates.filter((c: { verdict: string }) => c.verdict === "unjudged")).toHaveLength(kept.length);

    // Next run (budget back): no paid-pain research, no generator call; the kept ones are judged and can be pitched.
    calls.length = 0;
    const { ai, prompts } = roundAi();
    const looked: string[] = [];
    const ai2: Ai = { ...ai, research: (async (o: { purpose: string }) => { looked.push(o.purpose); return { text: "", sources: [] }; }) as unknown as Ai["research"] };
    const r2 = await lab.runLab({ now: NOW, ai: ai2, origin: "until", untilId: "k2", round: 1, pitchLimit: 5, capTotalCents: 10_000 }) as { carried: number; pitched: string[]; candidates: number; unjudged: number };
    expect(prompts.some((p) => p.purpose.startsWith("idea_lab_generate"))).toBe(false);
    expect(looked.filter((p) => p === "idea_lab_paid_pain")).toHaveLength(0);
    expect(prompts.some((p) => p.purpose === "idea_lab_critic")).toBe(true);
    expect(r2.carried).toBe(kept.length);
    expect(r2.candidates).toBe(kept.length);
    expect(r2.unjudged).toBe(0);
    expect(r2.pitched.length).toBeGreaterThan(0);
    // Each kept candidate exists once, under the new run; none is a "repeat" of itself.
    expect(await db.ideaCandidate.count({ where: { verdict: "unjudged" } })).toBe(0);
    const after = await db.ideaCandidate.findMany({ where: { runId: { startsWith: "until-k2-" } } });
    expect(after).toHaveLength(kept.length);
    expect(after.map((c) => c.title).sort()).toEqual(kept.map((c) => c.title).sort());
    // What round 1 already rejected on a hard gate stays as it was.
    expect(await db.ideaCandidate.count({ where: { runId: { startsWith: "until-k1-" } } })).toBe(4 - kept.length);
    expect(after.flatMap((c) => c.gates as string[]).join()).not.toMatch(/herhaling|lijkt op eerder/);
  });

  it("the rows of 24 and 25 Dec (stored as rejected, never judged) are picked up the same way", async () => {
    await bank();
    await db.ideaCandidate.create({ data: { day: "2026-12-14", runId: "until-old-r8-x", origin: "until", title: "Guessed-Entry Query Audit", verdict: "rejected", gates: [], total: 0, createdAt: new Date(NOW.getTime() - 3600_000),
      concept: { title: "Guessed-Entry Query Audit", oneLiner: "Monthly check that flags ledger entries a bookkeeper probably guessed", sells: "a monthly audit", buyer: "small businesses", price: "$79/month", firstBuyers: "app stores",
        advantage: "agents", whyNotObvious: "x", sector: "finance-pro", evidenceUrls: [EV[0]], demandUrls: [], market: "finance-pro", mechanism: "bank-text resolver built on open registers and maps data", gapFit: "" } } });
    // A judged finalist that was not debated is NOT waiting.
    await db.ideaCandidate.create({ data: { day: "2026-12-14", runId: "until-old-r7-x", origin: "until", title: "Judged One", verdict: "rejected", gates: [], total: 6.1, critic: "ok", concept: {} } });
    expect((await lab.unjudgedCandidates(NOW)).map((c) => c.title)).toEqual(["Guessed-Entry Query Audit"]);
    const { ai, prompts } = roundAi();
    const r = await lab.runLab({ now: NOW, ai, origin: "until", untilId: "k3", round: 1, pitchLimit: 5, capTotalCents: 10_000 }) as { carried: number };
    expect(r.carried).toBe(1);
    expect(prompts.some((p) => p.purpose.startsWith("idea_lab_generate"))).toBe(false);
    expect(prompts.find((p) => p.purpose === "idea_lab_critic")!.prompt).toContain("Guessed-Entry Query Audit");
  });

  it("the keep-going mode does not start a round whose cost no longer fits: no model call, nothing half paid", async () => {
    await bank();
    // Cap 40 + 200; 215 spent: a whole round (about 50) no longer fits.
    await db.cost.create({ data: { agentId: "scout", category: "claude_api", amountCents: 215, currency: "EUR", occurredAt: NOW } });
    const { ai } = roundAi();
    const r = await lab.runUntil({ target: 5, now: NOW, ai });
    expect(r).toMatchObject({ status: "gestopt", round: 0, reason: expect.stringMatching(/te weinig labbudget over voor een hele ronde.*niets half betaald/) });
    expect(calls).toEqual([]);
    expect(await db.ideaCandidate.count()).toBe(0);
  });

  it("paused: every scheduled job is a quiet no-op (no model call, no failed task, no digest line, no state change)", async () => {
    await bank();
    const { setSetting } = await import("../src/db.js");
    await setSetting(lab.LAB_KEY, { capCents: 0 });
    await setSetting(lab.UNTIL_KEY, { id: "live", status: "gestopt", target: 5, maxRounds: 12, round: 8, passed: 4 });
    const { ai } = roundAi();
    const researched: string[] = [];
    const quiet: Ai = { ...ai, research: (async () => { researched.push("x"); return { text: "", sources: [] }; }) as unknown as Ai["research"], grokOn: () => true,
      grok: (async () => { researched.push("grok"); return { text: "", sources: [] }; }) as unknown as Ai["grok"],
      fetch: (async () => { researched.push("fetch"); throw new Error("no network while paused"); }) as unknown as typeof fetch };
    const digestBefore = await db.setting.count({ where: { key: { startsWith: "tg." } } });
    const logs: string[] = [];
    const log = { info: async (m: string) => { logs.push(m); }, warn: async (m: string) => { logs.push(`WARN ${m}`); }, error: async (m: string) => { logs.push(`ERR ${m}`); } } as unknown as import("../src/agents/types.js").TaskContext["log"];
    for (const run of [
      () => lab.runResearch({ now: NOW, ai: quiet, log }),
      () => lab.runLab({ now: NOW, ai: quiet, log }),
      () => lab.runLab({ now: NOW, ai: quiet, origin: "topic", topic: "anything", log }),
      () => lab.runUntil({ target: 5, now: NOW, ai: quiet, log }),
      () => lab.runRetro({ now: NOW, ai: quiet, log }),
      () => lab.runCalibration({ now: NOW, ai: quiet, log }),
    ]) expect(await run()).toMatchObject({ skipped: expect.stringMatching(/staat stil/) });
    expect(calls).toEqual([]);
    expect(researched).toEqual([]);
    expect(logs).toEqual([]);
    expect(await db.cost.count({ where: { agentId: "scout" } })).toBe(0);
    expect(await db.ideaCandidate.count()).toBe(0);
    expect(await db.setting.count({ where: { key: { startsWith: "tg." } } })).toBe(digestBefore);
    expect((await getSetting<{ id: string; status: string }>(lab.UNTIL_KEY))).toMatchObject({ id: "live", status: "gestopt" });
    // The page says it plainly, with what waits for him.
    const v = JSON.parse(JSON.stringify(await lab.labView(NOW)));
    expect(v.pause).toMatchObject({ paused: true, since: "2026-12-25", line: "Ideeënlab staat stil sinds 25 dec (Jarne): kost nu €0. 0 voorstellen wachten op jouw antwoord." });
  });

  it("the research no longer fails when the day's cap is already spent: a normal end, not a task that gets retried", async () => {
    await db.cost.create({ data: { agentId: "scout", category: "claude_api", amountCents: 260, currency: "EUR", occurredAt: NOW } });
    expect(await lab.runResearch({ now: NOW, ai: fakeAi() })).toMatchObject({ skipped: expect.stringMatching(/daglimiet van het ideeënlab bereikt/) });
    expect(calls).toEqual([]);
  });

  it("paused: a run Jarne starts himself works within its own budget, counted from what was already spent that day", async () => {
    await bank();
    const { setSetting } = await import("../src/db.js");
    await setSetting(lab.LAB_KEY, { capCents: 0 });
    await db.cost.create({ data: { agentId: "scout", category: "claude_api", amountCents: 260, currency: "EUR", occurredAt: NOW } });
    const { ai } = roundAi();
    const r = await lab.runUntil({ manual: true, now: NOW, ai });
    expect(r).toMatchObject({ status: "klaar", passed: 1, target: 1, manual: true, budgetCents: 100, spentAtStart: 260 });
    expect(await db.idea.count()).toBe(1);
    // It stays paused afterwards, and its pitch waits on the page.
    const v = JSON.parse(JSON.stringify(await lab.labView(NOW)));
    expect(v.pause.paused).toBe(true);
    expect(v.openPitches).toHaveLength(1);
    expect(v.pause.line).toMatch(/1 voorstel wacht op jouw antwoord/);
    expect(v.spend.pitches).toMatchObject({ total: 1, open: 1 });
    expect(v.spend.sinceCents).toBeGreaterThan(260);
    expect(v.spend.days[0]).toMatchObject({ day: "2026-12-15" });
    // A tiny budget does not even start a round.
    const r2 = await lab.runUntil({ manual: true, budgetCents: 20, target: 3, now: NOW, ai });
    expect(r2).toMatchObject({ status: "gestopt", round: 0, reason: expect.stringMatching(/te weinig labbudget/) });
  });

  it("puzzle questions and entertainment videos already in the bank stay out of the panels and the generator", async () => {
    await bank();
    const gap = (url: string, what: string, sector: string, score: number) => db.ideaEvidence.create({ data: { url, what, payer: "vraag", amount: "vraagscore", source: "demand:stackexchange", kind: "demand-gap", sector, demand: "600 weergaven", answers: "nog geen enkel antwoord", demandScore: score } });
    await gap("https://puzzling.stackexchange.com/questions/139465/raid-shadow-legends", "Raid Shadow Legends", "puzzling", 45);
    await gap("https://gaming.stackexchange.com/questions/418831/x", "How to get the Skovos Sojourner achievement?", "gaming", 44);
    await gap("https://softwarerecs.stackexchange.com/questions/1/x", "Software to turn dashcam footage into a diagram?", "softwarerecs", 30);
    const trend = (url: string, what: string, source: string, answers: string | null) => db.ideaEvidence.create({ data: { url, what, payer: "trend", amount: "trendscore", source, kind: "trend", sector: "US", demand: "8.5M weergaven", answers, demandScore: 100 } });
    await trend("https://youtube.com/watch?v=OrifKP5qt3c", "A Brawlidays to Remember! (Brawl Stars Animation) — kanaal: Brawl Stars", "trend:youtube-trending", null);
    await trend("https://news.ycombinator.com/item?id=1", "Show HN: invoices from a photo", "trend:show-hn", null);
    const v = JSON.parse(JSON.stringify(await lab.labView(NOW)));
    expect(v.demand.top.map((g: { sector: string }) => g.sector)).toEqual(["softwarerecs"]);
    expect(v.trends.top.map((g: { source: string }) => g.source)).toEqual(["trend:show-hn"]);
    const { ai, prompts } = roundAi();
    await lab.runLab({ now: NOW, ai });
    const gen = prompts.find((p) => p.purpose.startsWith("idea_lab_generate"))!.prompt;
    expect(gen).not.toMatch(/Raid Shadow Legends|Skovos|Brawl/);
    expect(gen).toContain("Show HN: invoices from a photo");
  });
});
