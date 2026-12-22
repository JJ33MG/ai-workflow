// Jarne's feedback on the idea lab (22 Dec) against a real PostgreSQL (skipped without TEST_DATABASE_URL), Claude faked:
// feedback is stored per idea or general (API), a vote with it goes through the vote path, the Amazon "no" is seeded once,
// "Jarne wil / wil niet" is rebuilt (model, or his words when the cap is reached) and reaches the generator, the critic and
// the taste judge; his "nee" joins the calibration; jarneSaid finds it; open pitches can be re-sent; and in the Overleg an
// agent with nothing relevant stays silent (a pitch nobody had anything to say about goes on unrevised).
import type { AddressInfo } from "node:net";
import express from "express";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const NOW = new Date("2026-12-22T09:00:00Z");
const EV = "https://gisteo.com/insurance-video-production";

describe.skipIf(!url)("idea feedback (DB)", async () => {
  const { db, getSetting, setSetting } = await import("../src/db.js");
  const lab = await import("../src/agents/ideaLab.js");
  const votes = await import("../src/lib/ideaVotes.js");
  const { jarneCorpus } = await import("../src/lib/jarneSaid.js");
  const { ideaLabRoutes } = await import("../src/ideaLabRoutes.js");
  const O = await import("../src/lib/overleg.js");
  type Ai = import("../src/agents/ideaLab.js").Ai;

  const prompts: { purpose: string; system: string; prompt: string }[] = [];
  const fakeAi = (over: Record<string, unknown> = {}): Ai => ({
    grokOn: () => false,
    grok: (async () => ({ text: "", sources: [] })) as unknown as Ai["grok"],
    research: (async () => ({ text: "", sources: [] })) as unknown as Ai["research"],
    json: (async (o: { purpose: string; system: string; prompt: string }) => {
      prompts.push({ purpose: o.purpose, system: o.system, prompt: o.prompt });
      await db.cost.create({ data: { agentId: "scout", category: "claude_api", amountCents: 1, currency: "EUR", note: o.purpose, occurredAt: NOW } });
      if (o.purpose in over) return over[o.purpose];
      if (o.purpose === "idea_lab_feedback") return { wants: ["B2B-diensten voor professionele kopers (advocaten, verzekeraars)"], wantsNot: ["Geen Amazon-verkoop of Amazon-merkcontent", "Geen goedkope consumentenproducten"] };
      if (o.purpose.startsWith("idea_lab_generate")) return { candidates: [] };
      if (o.purpose.startsWith("idea_lab_calibrate")) return { reviews: [] };
      throw new Error(`unexpected ${o.purpose}`);
    }) as unknown as Ai["json"],
  });

  const reset = async () => {
    prompts.length = 0;
    await db.ideaFeedback.deleteMany();
    await db.ideaCandidate.deleteMany();
    await db.ideaEvidence.deleteMany();
    await db.idea.deleteMany();
    await db.councilThread.deleteMany({});
    await db.cost.deleteMany({ where: { OR: [{ agentId: "scout" }, { agentId: "ceo", note: { startsWith: "overleg_" } }] } });
    await db.setting.deleteMany({ where: { OR: [{ key: { startsWith: "ideas." } }, { key: { startsWith: "tg." } }, { key: O.OVERLEG_KEY }] } });
    await db.task.deleteMany({ where: { agentId: "scout" } });
    for (const id of ["scout", "ceo"]) await db.agent.upsert({ where: { id }, create: { id, name: id, phase: 1 }, update: {} });
  };
  beforeEach(reset);
  afterAll(reset);

  const newIdea = (title: string, o: Record<string, unknown> = {}) => db.idea.create({ data: { kind: "new_business", origin: "pitch", title, summary: `${title} summary`, whyNow: "", money: "$490 per video", cost: "€0", effort: "laag", firstStep: "", risks: "", body: `💡 ${title}`, ...o } });

  const server = async () => {
    const app = express();
    app.use(express.json());
    ideaLabRoutes(app, (_q, _s, next) => next());
    const s = app.listen(0);
    const base = `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
    const post = async (path: string, body: unknown) => { const r = await fetch(`${base}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); return { status: r.status, body: await r.json() }; };
    const get = async (path: string) => { const r = await fetch(`${base}${path}`); return { status: r.status, body: await r.json() }; };
    return { s, post, get };
  };

  it("stores feedback per idea and in general through the API; a vote goes through the vote path; the steering task is queued once", async () => {
    const idea = await newIdea("Pet Memorial Clips");
    const { s, post, get } = await server();
    try {
      const r = await post(`/api/idea-lab/ideas/${idea.id}/feedback`, { text: "Te basic, voor particulieren van $12", vote: "no", source: "voice" });
      expect(r.status).toBe(200);
      expect(r.body.message).toMatch(/nee/);
      const after = await db.idea.findUniqueOrThrow({ where: { id: idea.id } });
      expect(after).toMatchObject({ status: "no", feedback: "Te basic, voor particulieren van $12" });
      expect(after.decidedAt).not.toBeNull();
      expect((await post(`/api/idea-lab/ideas/${idea.id}/feedback`, { text: "x", vote: "maybe" })).status).toBe(400);
      expect((await post("/api/idea-lab/ideas/nope/feedback", { text: "x" })).status).toBe(404);
      expect((await post("/api/idea-lab/feedback", { text: "Meer B2B voor advocatenkantoren" })).status).toBe(200);
      expect((await post("/api/idea-lab/feedback", { text: " " })).status).toBe(400);
      const g = await get(`/api/idea-lab/ideas/${idea.id}/feedback`);
      expect(g.body.idea.title).toBe("Pet Memorial Clips");
      expect(g.body.feedback).toEqual([expect.objectContaining({ text: "Te basic, voor particulieren van $12", vote: "no", source: "voice" })]);
      const all = await db.ideaFeedback.findMany();
      expect(all.map((f) => f.ideaId)).toEqual(expect.arrayContaining([idea.id, null]));
      expect(await db.task.count({ where: { agentId: "scout", type: votes.STEER_TASK, status: "pending" } })).toBe(1);
    } finally { s.close(); }
  });

  it("seeds Jarne's Amazon 'no' and his 22 Dec 'ideas from search demand, cheap to start' once (idempotent)", async () => {
    expect(await votes.seedFeedback()).toBe(2);
    expect(await votes.seedFeedback()).toBe(0);
    const rows = await db.ideaFeedback.findMany({ where: { source: "seed" }, orderBy: { createdAt: "asc" } });
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ ideaId: null, text: "Geen Amazon-verkoop of Amazon-merkcontent" });
    expect(rows[1]).toMatchObject({ ideaId: null, vote: null });
    expect(rows[1].text).toMatch(/te duur om te starten.*uit zoekvraag komen/);
  });

  it("rebuilds 'Jarne wil / wil niet' and puts it, with his newest words, into the generator's, the critic's and the taste judge's prompts", async () => {
    const idea = await newIdea("Pet Memorial Clips");
    await votes.recordFeedback({ ideaId: idea.id, text: "Te basic, voor particulieren", vote: "no", source: "dashboard", now: NOW });
    const steer = await lab.rebuildSteer({ now: NOW, ai: fakeAi() });
    expect(steer).toMatchObject({ by: "model", basedOn: 3 }); // his words + the Amazon seed + the 22 Dec search-demand seed
    expect(steer!.wantsNot).toContain("Geen Amazon-verkoop of Amazon-merkcontent");
    // Not stale: no second model call.
    prompts.length = 0;
    await lab.rebuildSteer({ now: NOW, ai: fakeAi() });
    expect(prompts).toHaveLength(0);
    const g = await lab.currentGuidance();
    for (const t of [g.generator, g.critic]) {
      expect(t).toMatch(/HIGHEST WEIGHT/);
      expect(t).toMatch(/Jarne wil niet:\n- Geen Amazon/);
      expect(t).toMatch(/over "Pet Memorial Clips" \(NEE\): Te basic, voor particulieren/);
      // After the hard rules.
      expect(t.indexOf("Hard rules")).toBeLessThan(t.indexOf("HIGHEST WEIGHT"));
    }
    // A daily run: the generator gets it (its candidates are empty here, so no critic call).
    await lab.runLab({ now: NOW, ai: fakeAi(), team: false });
    const gen = prompts.find((p) => p.purpose === "idea_lab_generate_daily")!;
    expect(gen.system).toMatch(/Jarne wil:\n- B2B-diensten/);
  });

  it("without a model (daily cap reached) his words steer as they are", async () => {
    await setSetting(lab.LAB_KEY, { capCents: 0 });
    await votes.recordFeedback({ text: "Geen apps voor consumenten", source: "voice", now: NOW });
    const steer = await lab.rebuildSteer({ now: NOW, ai: fakeAi() });
    expect(steer?.by).toBe("rules");
    expect(steer?.wantsNot).toEqual(expect.arrayContaining(["Geen apps voor consumenten", "Geen Amazon-verkoop of Amazon-merkcontent"]));
    expect(prompts).toHaveLength(0);
  });

  it("the critic's prompt carries his steering, and his 'nee' joins the calibration as a held-out must-fail item", async () => {
    await db.ideaEvidence.create({ data: { url: EV, what: "insurance explainer", payer: "insurers", amount: "$3,500", source: "claude-web" } });
    const idea = await newIdea("Pet Memorial Clips");
    await db.ideaCandidate.create({ data: { day: "2026-12-21", runId: "r1", origin: "daily", title: "Pet Memorial Clips", verdict: "pitched", ideaId: idea.id, scores: {}, total: 7, gates: [],
      concept: { title: "Pet Memorial Clips", oneLiner: "Memorial videos", sells: "a video", buyer: "pet owners", price: "$12", firstBuyers: "SEO", advantage: "video", whyNotObvious: "x", sector: "pets", evidenceUrls: [EV] } } });
    await votes.recordFeedback({ ideaId: idea.id, text: "Te basic: goedkoop voor particulieren", vote: "no", source: "dashboard", now: NOW });
    const items = await lab.feedbackCalibration();
    expect(items).toEqual([expect.objectContaining({ key: `jarne-no-${idea.id}`, expect: "fail", anchor: false })]);
    expect(items[0].evidence).toEqual([expect.objectContaining({ url: EV, amount: "$3,500" })]);
    const { CALIBRATION_SET } = await import("../src/lib/ideaCalibration.js");
    const r = await lab.runCalibration({ now: NOW, ai: fakeAi() });
    const cal = prompts.find((p) => p.purpose === "idea_lab_calibrate_current")!;
    expect(cal.system).toMatch(/Jarne wil niet/);
    expect(cal.prompt).toMatch(new RegExp(`#${CALIBRATION_SET.length} \\{[^\\n]*"title":"Pet Memorial Clips"`));
    // Unreviewed by the fake critic: the must-fail item counts as rejected (ok); the must-pass ones miss.
    expect("misses" in r && !!r.misses?.some((x) => x.includes("Pet Memorial Clips"))).toBe(false);
    const v = await lab.labView(NOW);
    expect(v.calibrationSet.some((i) => i.key === `jarne-no-${idea.id}`)).toBe(true);
    expect(v.feedback.byIdea[idea.id]).toEqual([expect.objectContaining({ vote: "no", text: "Te basic: goedkoop voor particulieren" })]);
    expect(v.feedback.general.map((f) => f.text)).toContain("Geen Amazon-verkoop of Amazon-merkcontent");
  });

  it("jarneSaid finds his feedback", async () => {
    const idea = await newIdea("Claim Walkthrough Videos");
    await votes.recordFeedback({ ideaId: idea.id, text: "Sterk: verzekeraars betalen veel voor uitlegvideo's", vote: "build", source: "dashboard", now: NOW });
    await votes.seedFeedback();
    const docs = await jarneCorpus(NOW, { fresh: true, root: "/nonexistent" });
    const quotes = docs.map((d) => d.quote);
    expect(quotes).toContain(`Jarne over idee "Claim Walkthrough Videos" (build): Sterk: verzekeraars betalen veel voor uitlegvideo's`);
    expect(quotes).toContain("Jarne over het Ideeënlab: Geen Amazon-verkoop of Amazon-merkcontent");
  });

  it("repairs a pitch whose stored text was the reviser's note, from the team thread's original pitch", async () => {
    const pitch = "💡 Repair Me\n\nHet idee\nKorte clips.\n\nWat we verkopen en aan wie (prijs)\n$2.400.";
    const i = await newIdea("Repair Me", { body: "Revised pitch in Dutch keeping the strong parts." });
    const ok = await newIdea("Fine One", { body: `💡 Fine One\n\nHet idee\nX.\n\nWat we verkopen en aan wie (prijs)\nY.` });
    const th = await db.councilThread.create({ data: { topic: "Pitch: Repair Me", kind: "pitch", participants: [], pendingFor: [], audience: [], businessIds: [], finisher: "idea_lab",
      payload: { pitch: { title: "Repair Me", body: pitch } }, decision: { summary: "Eerst 1 sample en 10 gesprekken." } } });
    expect(await lab.repairPitchBodies()).toBe(1);
    expect((await db.idea.findUniqueOrThrow({ where: { id: i.id } })).body).toBe(`${pitch}\n\nHet team: Eerst 1 sample en 10 gesprekken.`);
    expect((await db.idea.findUniqueOrThrow({ where: { id: ok.id } })).body).toContain("Fine One");
    expect(await lab.repairPitchBodies()).toBe(0);
    await db.councilThread.delete({ where: { id: th.id } });
  });

  it("lists the open pitches with the dashboard link and sends nothing to Telegram (22 Dec)", async () => {
    const a = await newIdea("Open A");
    await newIdea("Decided B", { status: "no" });
    await newIdea("Short card C", { origin: "daily" });
    const r = await lab.resendOpenPitches(NOW);
    expect(r).toMatchObject({ count: 1, titles: ["Open A"] });
    expect(r.link).toMatch(/\/dashboard\/#ideas$/);
    expect(await getSetting(`tg.out.idea.${a.id}`)).toBeNull();
  });

  it("Overleg: a reviewer with nothing relevant stays silent; with no reviews the pitch goes on without a revision call", async () => {
    const got: { plan: string; fromTeam: boolean; summary: string }[] = [];
    O.registerPitchFinisher("fb-test", async (_t, r) => { got.push(r); return "door"; });
    const calls: string[] = [];
    const deps = { json: (async (o: { purpose: string }) => {
      calls.push(o.purpose);
      if (o.purpose === "overleg_review") return { relevant: false, opinion: "", improvements: [], verdict: "doubt" };
      throw new Error(`unexpected ${o.purpose}`);
    }) as never };
    const p = await O.openPitch({ from: "scout", topic: "Tuinieren", plan: "Plan.", finisher: "fb-test", payload: {}, reviewers: ["ceo"], now: NOW });
    await setSetting(O.OVERLEG_KEY, { questionsPerDay: 0 });
    await O.runOverlegTick({ now: NOW, deps });
    await O.runOverlegTick({ now: NOW, deps });
    const t = await db.councilThread.findUniqueOrThrow({ where: { id: p.id }, include: { messages: true } });
    expect(t.messages.map((m) => m.role)).toEqual(["pitch"]);
    expect(calls).toEqual(["overleg_review"]);
    expect(got).toEqual([expect.objectContaining({ plan: "Plan.", fromTeam: false, summary: expect.stringMatching(/Niemand in het team/) })]);
    expect(t.status).toBe("decided");
  });
});
