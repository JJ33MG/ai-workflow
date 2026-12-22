// Beleggingsradar learns (Every agent learns, Jarne 15 Dec; docs/learning-agents/ROLLOUT.md step 4) on the shared loop
// (lib/learningLoop.ts), under the invest agent itself (its handlers learn_*), like Crash Explainer:
//   learn_daily    KPIs from its own daily crypto reports (top 5 vs bitcoin after 7 and 30 days, the existing signalCheck;
//                  score spread; paper weights vs live) -> scoreboard; Jarne's decisions on tests, due tests measured, the
//                  paper weights set or put back; one research lens (cheap web search, only returned URLs kept); the
//                  paper study (which signals predicted beating bitcoin, weight variants on the price history) as a doc
//   learn_propose  Wed+Sat: a weight variant that won in both halves of the price history (code, no model) -> the critic
//                  -> hard gates -> at most 1 proposal per run, 2 a week, to Jarne. Approved = only the paper score changes
//   learn_retro    Sun: the study's clear winners as lesson signals (only with 3+ new report outcomes that week), the
//                  loop's retro, one digest line
// It NEVER buys, sells or places orders, never changes the live score, the report or the backtest, and never presents a
// result as certain: no money moves. Its daily cap counts only its own calls (ownCostsOnly), not the radar's.
import { z } from "zod";
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { STABLECOINS } from "../integrations/coinbaseMarket.js";
import { dayOf } from "../lib/calendar.js";
import { BTC } from "../lib/cryptoBacktest.js";
import { isoWeek } from "../lib/economics.js";
import {
  INVEST_ABOUT, INVEST_AGENT, INVEST_HARD_LESSONS, INVEST_KPIS, INVEST_LENSES, LIVE_WEIGHTS, type PaperWeights, type Weights, freshOutcomes, investMetrics, investStudy,
  pickCandidate, sameWeights, weightCandidates, weightTest, weightsText,
} from "../lib/investLearning.js";
import {
  CRITIC_MIN, type LoopAgent, type LoopDeps, LoopCapReached, advanceExperiments, assertLoopCap, currentDoc, experimentGates, keepExperimenting, learnSignals, loadLoopSettings,
  loopGuidance, loopLessons, proposalsThisWeek, proposeExperiment, realLoopDeps, recordMetrics, registerLoopAgent, registerLoopExecutor, runLoopResearch, runLoopRetro,
  saveDoc, scoreboardOf, seedLoopLessons,
} from "../lib/learningLoop.js";
import { toDigest } from "../lib/notify.js";
import { type PaperStudy, findingSignals, sameStudy } from "../lib/paperStudy.js";
import { loadSeries, loadSnapshots } from "./investCrypto.js";
import type { TaskContext } from "./types.js";

export const INVEST_LOOP: LoopAgent = registerLoopAgent({
  id: INVEST_AGENT, businessId: "beleggen", name: "Beleggingsradar (crypto, op papier)", about: INVEST_ABOUT, kpis: INVEST_KPIS, lenses: INVEST_LENSES,
  hardLessons: INVEST_HARD_LESSONS, ownCostsOnly: true, roles: ["markets"],
});
registerLoopExecutor();

type Opts = { now?: Date; deps?: LoopDeps; log?: TaskContext["log"]; taskId?: string };
const DAY = 86_400_000;
/** Proposed weight tests waiting for Jarne or running: experiment id -> the weights it would put on paper. */
export const PENDING_KEY = `learn.${INVEST_AGENT}.pendingWeights`;
/** Every weighting ever proposed (JSON), so a rejected one is never proposed again. */
export const TRIED_KEY = `learn.${INVEST_AGENT}.triedWeights`;
type Pending = Record<string, { weights: Weights; label: string }>;

/** The paper weights now (the live ones until Jarne approved a test). */
export async function paperWeights(): Promise<PaperWeights> {
  return (await currentDoc<PaperWeights>(INVEST_LOOP.id, "weights"))?.body ?? { weights: LIVE_WEIGHTS, since: null, label: "zoals live" };
}

/**
 * Puts an approved, running test's weights on paper, and puts the earlier weights back when the test was dropped or
 * rejected. Only the paper score changes; the live score and the report never do.
 */
export async function syncPaperWeights(now: Date) {
  const pending = (await getSetting<Pending>(PENDING_KEY)) ?? {};
  const out = { set: 0, back: 0 };
  for (const [id, p] of Object.entries(pending)) {
    const e = await db.learnExperiment.findUnique({ where: { id }, select: { status: true, title: true } });
    const cur = await paperWeights();
    if (e?.status === "running" && cur.fromExperiment !== id) {
      await saveDoc(INVEST_LOOP.id, "weights", { weights: p.weights, since: dayOf(now), label: p.label, fromExperiment: id } satisfies PaperWeights, `op papier: ${p.label} (papiertest gestart)`);
      out.set++;
    } else if (!e || ["dropped", "rejected", "kept"].includes(e.status)) {
      if (e?.status === "dropped" && cur.fromExperiment === id) {
        // Back to the weights before this test (the newest version not set by it), as a new version.
        const prev = (await db.learnDoc.findMany({ where: { agentId: INVEST_LOOP.id, kind: "weights" }, orderBy: { version: "desc" } }))
          .find((d) => (d.body as unknown as PaperWeights).fromExperiment !== id);
        const body = (prev?.body as unknown as PaperWeights | undefined) ?? { weights: LIVE_WEIGHTS, since: null, label: "zoals live" };
        await saveDoc(INVEST_LOOP.id, "weights", { weights: body.weights, since: dayOf(now), label: body.label ?? "de vorige gewichten" } satisfies PaperWeights, `test niet behouden: terug naar ${body.label ?? "de vorige gewichten"}`);
        out.back++;
      }
      delete pending[id];
    }
  }
  await setSetting(PENDING_KEY, pending);
  return out;
}

/** The weight variants on the stored price history (no network): the coins of the radar, stablecoins left out. */
async function historyTest(paper: Weights, now: Date) {
  const universe = ((await getSetting<string[]>("invest.crypto.universe")) ?? [BTC, "ETH-EUR"]).filter((p) => !STABLECOINS.has(p.split("-")[0]));
  if (!universe.includes(BTC)) universe.push(BTC);
  const series = await loadSeries(universe, new Date(now.getTime() - 1000 * DAY).toISOString().slice(0, 10));
  return weightTest(series, weightCandidates(paper));
}

async function context(now: Date, study?: PaperStudy) {
  const board = await scoreboardOf(INVEST_LOOP, now);
  const paper = await paperWeights();
  const s = study ?? investStudy(await loadSnapshots(120), dayOf(now), null, paper.weights);
  return [
    `Our numbers (last 7 days vs 7 before):\n${board.map((k) => `- ${k.label}: ${k.last7 ?? "no data"} vs ${k.prev7 ?? "no data"}${k.changePct != null ? ` (${k.changePct}%)` : ""}`).join("\n")}`,
    `Paper study (${s.sample}):\n${s.findings.map((f) => `- ${f.question} ${f.a} ${f.valueA ?? "?"} vs ${f.b} ${f.valueB ?? "?"} (n ${f.nA}/${f.nB}): ${f.why}`).join("\n")}`,
    ...s.groups.map((g) => `${g.title} (${g.columns.join(" | ")}):\n${g.rows.map((r) => `- ${r.join(" | ")}`).join("\n") || "- none"}`),
    `Paper weights now: ${weightsText(paper.weights)}${paper.since ? ` (since ${paper.since})` : " (same as live)"}. Live weights: ${weightsText(LIVE_WEIGHTS)}.`,
    "Everything is on paper: the agent never trades, never changes the live score or the report, and never calls anything certain. " +
      "A test only changes the paper score's weights; it is measured on the following daily reports against the live score.",
  ].join("\n\n");
}

/** The daily step. Safe to re-run: metrics one per KPI per day, evidence one per URL, a study version only when it changed. */
export async function runInvestLearnDaily(o: Opts = {}) {
  const now = o.now ?? new Date();
  await seedLoopLessons(INVEST_LOOP);
  const today = dayOf(now);
  const history = await loadSnapshots(120);
  const recorded = await recordMetrics(INVEST_LOOP.id, investMetrics(history, await paperWeights(), today), { now, source: "CryptoSnapshot (signalCheck 7 en 30 dagen)" });
  const tests = await advanceExperiments(INVEST_LOOP.id, now);
  // Experiment without asking (Jarne, 22 Dec): always one test running. First a paper weight test (code-chosen, critic,
  // on paper only); when none is better on the price history, a prompt or sources test from its own numbers.
  let experiment: unknown = null;
  if (!(await db.learnExperiment.count({ where: { agentId: INVEST_LOOP.id, status: "running" } }))) {
    const p = await runInvestLearnPropose({ ...o, now });
    experiment = p.proposed.length ? { started: p.proposed[0], lever: "paper_trade" }
      : await keepExperimenting(INVEST_LOOP, { now, deps: o.deps, context: await context(now), log: o.log, taskId: o.taskId, levers: ["prompt", "sources"] });
  }
  const weights = await syncPaperWeights(now);
  const research = await runLoopResearch(INVEST_LOOP, { now, deps: o.deps, log: o.log, taskId: o.taskId });
  const paper = await paperWeights();
  const study = investStudy(history, today, await historyTest(paper.weights, now), paper.weights);
  const prev = await currentDoc<PaperStudy>(INVEST_LOOP.id, "study");
  const studyVersion = sameStudy(prev?.body, study) ? null : await saveDoc(INVEST_LOOP.id, "study", study, `papierstudie: ${study.sample}`);
  const result = { recorded, tests, experiment, weights, research: { lens: research.lens.slice(0, 80), added: research.added }, studyVersion, reports: history.length };
  await o.log?.info(`Beleggingsradar leert (op papier): ${recorded} KPI's, ${research.added} nieuw bewijs, tests ${JSON.stringify(tests)}${studyVersion ? `, papierstudie v${studyVersion}` : ""}`, result, o.taskId);
  return result;
}

const CriticSchema = z.object({ attack: z.string(), score: z.number(), verdict: z.enum(["pass", "fail"]) });

/**
 * Wednesday and Saturday: a weight variant chosen by code (better in both halves of the price history), attacked by the
 * critic, through the hard gates, to Jarne. At most one per run, two a week, never while another weight test is open.
 */
export async function runInvestLearnPropose(o: Opts = {}) {
  const now = o.now ?? new Date();
  const deps = o.deps ?? realLoopDeps;
  await seedLoopLessons(INVEST_LOOP);
  const s = await loadLoopSettings(INVEST_LOOP.id);
  if (s.proposalsPerWeek - (await proposalsThisWeek(INVEST_LOOP.id, now)) <= 0) return { proposed: [] as string[], skipped: "weeklimiet voorstellen bereikt" };
  if (Object.keys((await getSetting<Pending>(PENDING_KEY)) ?? {}).length) return { proposed: [] as string[], skipped: "er loopt al een gewichtentest" };
  const paper = await paperWeights();
  const test = await historyTest(paper.weights, now);
  const tried = (await getSetting<string[]>(TRIED_KEY)) ?? [];
  const cand = pickCandidate(test, tried);
  if (!cand || !test) {
    await o.log?.info("Beleggingsradar: geen gewichten die in beide helften van de koersgeschiedenis beter doen; niets voorgesteld", undefined, o.taskId);
    return { proposed: [] as string[], skipped: "geen betere gewichten op papier" };
  }
  const paperRow = test.rows.find((r) => r.key === "paper")!;
  await setSetting(TRIED_KEY, [...tried, JSON.stringify(cand.weights)].slice(-200));
  const e = {
    title: `Score op papier: ${cand.label}`,
    hypothesis: `Op de koersgeschiedenis (${test.steps} weken) deed de top 5 met deze gewichten het ${cand.oos7} %-punt per week beter dan BTC in de tweede helft (papier nu ${paperRow.oos7}), ` +
      `en ${cand.is7} tegen ${paperRow.is7} in de eerste helft. Op papier; geen zekerheid, geen advies.`,
    action: `Alleen de papierscore op het dashboard rekent 28 dagen met: ${weightsText(cand.weights)} (nu: ${weightsText(paper.weights)}). ` +
      "De live score, het dagrapport en de backtest blijven zoals ze zijn; er gaat geen geld om. Gemeten op de volgende dagrapporten tegen de live score.",
    metric: "paper_vs_live_7d", minLiftPct: 10, durationDays: 28, evidenceUrls: [] as string[], lever: "paper_trade" as const, variants: [weightsText(cand.weights)], lessonKey: `taste-weights-${cand.key}`.slice(0, 60),
    lessonRule: `Op papier voorspelden de gewichten "${cand.label}" beter dan de live score (geen zekerheid, geen advies).`,
  };
  const gates = experimentGates(e, { kpis: INVEST_LOOP.kpis, pastTitles: [], lessons: await loopLessons(INVEST_LOOP.id) });
  if (gates.length) {
    await o.log?.warn(`Beleggingsradar: voorstel "${e.title}" tegengehouden (${gates.join(", ")})`, undefined, o.taskId);
    return { proposed: [] as string[], skipped: gates.join(", ") };
  }
  try {
    await assertLoopCap(INVEST_LOOP.id, "de criticus", now, deps);
    const guide = await loopGuidance(INVEST_LOOP.id);
    const crit = await deps.json({ agentId: INVEST_LOOP.id, businessId: "beleggen", purpose: `${INVEST_LOOP.id}_critic`, model: config.models.cheap, effort: "medium", schema: CriticSchema, maxTokens: 2000,
      system: `You are the harsh critic of paper tests on a crypto scoring rule. Most backtest wins are noise or overfitting. Attack: too few weeks, one regime only, survivorship bias, a tiny gain, a change that only helps in one market phase.\n\n${guide.critic}`,
      prompt: `${(await context(now)).slice(0, 4000)}\n\nCandidate weights: ${weightsText(cand.weights)}\nHistory test: first half ${cand.is7} pp/week vs paper ${paperRow.is7}; second half ${cand.oos7} vs ${paperRow.oos7}; ` +
        `second half ahead of BTC ${cand.oosHit}% vs ${paperRow.oosHit}%; 30 days ${cand.oos30} vs ${paperRow.oos30}. ${test.half} weeks per half.\n\nGive attack (one Dutch sentence), score 0-10, verdict pass/fail.` });
    if (crit.verdict === "fail" || crit.score < CRITIC_MIN) {
      await o.log?.info(`Beleggingsradar: "${e.title}" verloor van de criticus (${crit.score}/10: ${crit.attack.slice(0, 200)})`, undefined, o.taskId);
      return { proposed: [] as string[], skipped: "verloor van de criticus" };
    }
    const exp = await proposeExperiment(INVEST_LOOP, { ...e, critic: crit.attack }, now, { deps });
    await setSetting(PENDING_KEY, { ...((await getSetting<Pending>(PENDING_KEY)) ?? {}), [exp.id]: { weights: cand.weights, label: cand.label } });
    await o.log?.info(`Beleggingsradar: test op papier voorgesteld: ${e.title}`, { weights: cand.weights, critic: crit.attack }, o.taskId);
    return { proposed: [e.title], candidates: test.rows.length };
  } catch (err) {
    if (!(err instanceof LoopCapReached)) throw err;
    await o.log?.warn(`Beleggingsradar: voorstel overgeslagen, ${err.message}`, undefined, o.taskId);
    return { proposed: [] as string[], skipped: err.message };
  }
}

/** Sunday: lessons from the study (only with 3+ new report outcomes this week), the loop's retro, one digest line. */
export async function runInvestLearnRetro(o: Opts = {}) {
  const now = o.now ?? new Date();
  await seedLoopLessons(INVEST_LOOP);
  const today = dayOf(now);
  const history = await loadSnapshots(120);
  const paper = await paperWeights();
  const study = investStudy(history, today, null, paper.weights);
  const fresh = freshOutcomes(history, today);
  // Without new outcomes the study holds last week's rows: no second vote from the same data.
  const signals = fresh >= 3 ? findingSignals(study.findings, `week ${isoWeek(now)}`) : [];
  const paperLessons = await learnSignals(INVEST_LOOP.id, signals, "paper", now);
  const r = await runLoopRetro(INVEST_LOOP, { now, deps: o.deps, context: await context(now, study), log: o.log, taskId: o.taskId });
  const m = investMetrics(history, paper, today);
  const kept = paperLessons.filter((x) => x.to === "kept").map((x) => x.key);
  const line = `Beleggingsradar leert (op papier): top 5 beter dan BTC na 7 d op ${m.top5_hit_7d ?? "?"}% van ${m.checks_7d ?? 0} dagen, gem. ${m.top5_edge_7d ?? "?"} pp; ` +
    `papiergewichten ${sameWeights(paper.weights, LIVE_WEIGHTS) ? "zoals live" : paper.label ?? "aangepast"}${kept.length || r.accepted.length ? `; nieuwe les: ${[...kept, ...r.accepted].join(", ")}` : ""}. Geen advies.`;
  await toDigest("beleggen", line, { kind: "invest_learning", key: `invest-learn-${isoWeek(now)}`, now });
  await o.log?.info(line, { ...r, paper: paperLessons, fresh }, o.taskId);
  return { ...r, paper: paperLessons, fresh };
}
