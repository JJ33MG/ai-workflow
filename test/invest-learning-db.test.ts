// Beleggingsradar learning against a real PostgreSQL (skipped without TEST_DATABASE_URL), Claude faked: the KPIs come from
// its own daily crypto reports (top 5 vs bitcoin), the study and the weight variants from the stored prices; the daily cap
// counts only the loop's own calls; a weight variant that wins in both halves goes to Jarne (critic first); approved, only
// the paper weights change (never the live score, the reports or a holding) and a dropped test puts them back; the Sunday
// retro learns only from new outcomes; the dashboard API shows it all.
import type { AddressInfo } from "node:net";
import express from "express";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const A = "invest";
const N = 1000;
const day = (n: number) => new Date(Date.UTC(2024, 0, 1) + n * 86_400_000).toISOString().slice(0, 10);
const NOW = new Date(Date.UTC(2024, 0, 1) + N * 86_400_000 + 3 * 3600_000); // the night after the last closed day

const steady = (mu: number, seed: number) => Array.from({ length: N }, (_, i) => 100 * Math.exp(mu * i) * (1 + 0.01 * Math.sin(i * 1.7 + seed)));
const cyc = (period: number, seed: number) => Array.from({ length: N }, (_, i) => 100 * (1 + 0.6 * Math.sin((2 * Math.PI * i) / period + seed)) * (1 + 0.01 * Math.sin(i * 1.3 + seed)));
/** Two steady risers, a flat coin and four coins in long waves (where the golden cross comes late). */
const SPECS: [string, number[]][] = [["BTC-EUR", steady(0.0008, 0)], ["A-EUR", steady(0.0015, 1)], ["B-EUR", steady(0.0012, 2)], ["C-EUR", cyc(170, 0)], ["D-EUR", cyc(190, 1.5)], ["E-EUR", cyc(150, 3)], ["F-EUR", cyc(210, 4.5)], ["G-EUR", steady(0, 7)]];

describe.skipIf(!url)("Beleggingsradar learning (DB)", async () => {
  const { db, getSetting, setSetting } = await import("../src/db.js");
  const il = await import("../src/agents/investLearning.js");
  const { LIVE_WEIGHTS } = await import("../src/lib/investLearning.js");
  const { computeSignals } = await import("../src/lib/cryptoSignals.js");
  const { spentToday } = await import("../src/lib/learningLoop.js");
  const { learningRoutes } = await import("../src/learningRoutes.js");
  type Deps = import("../src/lib/learningLoop.js").LoopDeps;

  const calls: { purpose: string; prompt: string }[] = [];
  let verdict: "pass" | "fail" = "pass";
  const deps = (cents = 1): Deps => ({
    research: (async (o: { purpose: string; prompt: string }) => {
      calls.push(o);
      await db.cost.create({ data: { agentId: A, category: "claude_api", amountCents: cents, currency: "EUR", note: o.purpose, occurredAt: NOW } });
      return { text: "Crypto time-series momentum works over 1-4 weeks.", sources: [{ url: "https://example.org/crypto-momentum", title: "M" }] };
    }) as unknown as Deps["research"],
    json: (async (o: { purpose: string; prompt: string }) => {
      calls.push(o);
      await db.cost.create({ data: { agentId: A, category: "claude_api", amountCents: cents, currency: "EUR", note: o.purpose, occurredAt: NOW } });
      if (o.purpose.endsWith("_extract")) return { items: [{ url: "https://example.org/crypto-momentum", claim: "Crypto momentum works over 1-4 weeks.", numbers: "1-4 weeks", dated: "2024", topic: "momentum" }] };
      if (o.purpose.endsWith("_critic")) return { attack: "Vier golvende munten zijn geen markt.", score: verdict === "pass" ? 7 : 3, verdict };
      if (o.purpose.endsWith("_retro")) return { lessons: [], generatorNotes: "g", criticNotes: "c", summary: "Trend werkt." };
      if (o.purpose.endsWith("_design")) return { experiments: [] }; // Experiment without asking (22 Dec): nothing designed here
      throw new Error(`unexpected ${o.purpose}`);
    }) as unknown as Deps["json"],
  });

  async function seedMarket() {
    for (const [p, closes] of SPECS) {
      await db.cryptoCandle.createMany({ data: closes.map((c, i) => ({ product: p, day: day(i), open: c, high: c, low: c, close: c, volume: 1 })) });
    }
    await setSetting("invest.crypto.universe", SPECS.map(([p]) => p));
    const btc = SPECS[0][1];
    for (let d = N - 60; d < N; d++) {
      const coins = SPECS.map(([p, closes]) => {
        const { days: _d, ...s } = computeSignals(p, closes.slice(0, d + 1), btc.slice(0, d + 1));
        return { ...s, base: p.split("-")[0] };
      }).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
      const snap = { day: day(d + 1), candleDay: day(d), at: `${day(d + 1)}T07:13:00Z`, coins, top5: coins.filter((c) => c.score != null).slice(0, 5).map((c) => c.product), portfolio: null };
      await db.cryptoSnapshot.create({ data: { day: snap.day, data: snap as object } });
    }
  }
  const snapshots = async () => (await db.cryptoSnapshot.findMany({ orderBy: { day: "asc" } })).map((s) => JSON.stringify(s.data));

  const reset = async () => {
    calls.length = 0;
    verdict = "pass";
    for (const m of [db.learnEvidence, db.learnExperiment, db.learnLesson, db.learnMetric, db.learnDoc] as unknown as { deleteMany: (a: unknown) => Promise<unknown> }[]) await m.deleteMany({ where: { agentId: A } });
    await db.cryptoCandle.deleteMany();
    await db.cryptoSnapshot.deleteMany();
    await db.cost.deleteMany({ where: { agentId: A } });
    await db.approval.deleteMany({ where: { agentId: A, kind: "learning_experiment" } });
    await db.setting.deleteMany({ where: { OR: [{ key: { startsWith: `learn.${A}` } }, { key: { startsWith: "tg." } }, { key: { startsWith: "invest.crypto." } }] } });
    await db.agent.upsert({ where: { id: A }, create: { id: A, name: "Beleggingsradar", phase: 1 }, update: {} });
  };
  beforeEach(reset);
  afterAll(reset);

  it("daily: KPIs from the reports, the study with the weight test; the radar's own spend does not count against the cap", async () => {
    await seedMarket();
    await db.cost.create({ data: { agentId: A, category: "claude_api", amountCents: 40, currency: "EUR", note: "beleggingsradar uitleggen", occurredAt: NOW } });
    const r = await il.runInvestLearnDaily({ now: NOW, deps: deps() });
    expect(r.reports).toBe(60);
    expect(r.recorded).toBe(7);
    expect(r.research.added).toBe(1);
    expect(r.studyVersion).toBe(1);
    // Experiment without asking (22 Dec): with no test running, the daily step starts a paper weight test (critic: 1 call).
    expect(r.experiment).toMatchObject({ lever: "paper_trade" });
    expect(await spentToday(A, NOW)).toBe(3);
    const m = Object.fromEntries((await db.learnMetric.findMany({ where: { agentId: A } })).map((x) => [x.kpi, x.value]));
    expect(m.checks_7d).toBeGreaterThan(20);
    expect(m.paper_vs_live_7d).toBe(0);
    const study = (await db.learnDoc.findFirstOrThrow({ where: { agentId: A, kind: "study" } })).body as { groups: { title: string; rows: string[][] }[] };
    expect(study.groups.map((g) => g.title)).toEqual(expect.arrayContaining(["Per score-groep (7 dagen later)", "Score-gewichten: live en op papier"]));
    expect(study.groups[2].title).toMatch(/^Gewichten getest op de koersgeschiedenis \(104 weken/);
    expect(await db.learnLesson.count({ where: { agentId: A, key: { startsWith: "hard-invest-" } } })).toBe(4);
    // At its own cap no model step runs.
    await db.cost.create({ data: { agentId: A, category: "claude_api", amountCents: 20, currency: "EUR", note: `${A}_x`, occurredAt: NOW } });
    calls.length = 0;
    expect((await il.runInvestLearnDaily({ now: NOW, deps: deps() })).studyVersion).toBeNull();
    expect(calls).toEqual([]);
  });

  it("propose -> starts on paper by itself -> only the paper weights change; dropped puts them back; nothing else moves", async () => {
    await seedMarket();
    const before = await snapshots();
    const p = await il.runInvestLearnPropose({ now: NOW, deps: deps() });
    expect(p.proposed).toEqual(["Score op papier: zonder 50-daags boven 200-daags"]);
    const exp = await db.learnExperiment.findFirstOrThrow({ where: { agentId: A } });
    expect(exp.action).toMatch(/er gaat geen geld om/);
    expect(exp.metric).toBe("paper_vs_live_7d");
    // A paper test is inside Jarne's boundary (22 Dec): running at once, no approval.
    expect(exp).toMatchObject({ status: "running", autonomous: true, lever: "paper_trade", execution: "auto" });
    expect(await db.approval.count({ where: { agentId: A, kind: "learning_experiment" } })).toBe(0);
    // A second run while that test is open proposes nothing.
    expect((await il.runInvestLearnPropose({ now: NOW, deps: deps() })).skipped).toBe("er loopt al een gewichtentest");
    expect((await il.paperWeights()).weights).toEqual(LIVE_WEIGHTS);
    // The daily step puts the weights on paper.
    await il.runInvestLearnDaily({ now: NOW, deps: deps() });
    const paper = await il.paperWeights();
    expect(paper.weights.golden).toBe(0);
    expect(paper.fromExperiment).toBe(exp.id);
    expect(await snapshots()).toEqual(before);
    // Measured after 28 days without beating the live score: dropped, the live weights come back on paper.
    await db.learnExperiment.update({ where: { id: exp.id }, data: { measureAfter: NOW } });
    await il.runInvestLearnDaily({ now: new Date(NOW.getTime() + 60_000), deps: deps() });
    expect((await db.learnExperiment.findUniqueOrThrow({ where: { id: exp.id } })).status).toBe("dropped");
    expect((await il.paperWeights()).weights).toEqual(LIVE_WEIGHTS);
    expect(await getSetting(il.PENDING_KEY)).toEqual({});
    expect(await snapshots()).toEqual(before);
    // The same weights are never proposed again.
    const again = await il.runInvestLearnPropose({ now: new Date(NOW.getTime() + 8 * 86_400_000), deps: deps() });
    expect(again.proposed).not.toContain("Score op papier: zonder 50-daags boven 200-daags");
  });

  it("propose: the critic can stop it; nothing goes on paper then", async () => {
    await seedMarket();
    verdict = "fail";
    expect((await il.runInvestLearnPropose({ now: NOW, deps: deps() })).skipped).toBe("verloor van de criticus");
    expect(await db.learnExperiment.count({ where: { agentId: A } })).toBe(0);
    await db.setting.deleteMany({ where: { key: il.TRIED_KEY } });
    verdict = "pass";
    expect((await il.paperWeights()).weights).toEqual(LIVE_WEIGHTS);
    expect(await getSetting(il.PENDING_KEY)).toBeNull();
  });

  it("retro: study lessons with new outcomes, one digest line that says it is no advice", async () => {
    await seedMarket();
    const r = await il.runInvestLearnRetro({ now: NOW, deps: deps() });
    expect(r.fresh).toBe(7);
    const digest = await db.setting.findMany({ where: { key: { contains: "invest-learn-" } } });
    expect(JSON.stringify(digest[0]?.value)).toMatch(/Beleggingsradar leert \(op papier\).*Geen advies/);
  });

  it("retro without reports learns nothing", async () => {
    const r = await il.runInvestLearnRetro({ now: NOW, deps: deps() });
    expect(r.fresh).toBe(0);
    expect(r.paper).toEqual([]);
  });

  it("dashboard API: scoreboard of 7 KPIs and the study with the weight tables", async () => {
    await seedMarket();
    await il.runInvestLearnDaily({ now: NOW, deps: deps() });
    const app = express();
    learningRoutes(app, (_req, _res, next) => next());
    const server = app.listen(0);
    try {
      const v = (await (await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/learning/${A}`)).json()) as { agent: { name: string }; scoreboard: unknown[]; study: { body: { groups: { title: string }[] } } };
      expect(v.agent.name).toBe("Beleggingsradar (crypto, op papier)");
      expect(v.scoreboard).toHaveLength(7);
      expect(v.study.body.groups).toHaveLength(3);
    } finally {
      server.close();
    }
  });
});
