// CEO and Debug learn (Every agent learns, Jarne 15 Dec; docs/learning-agents/ROLLOUT.md step 5) on the shared loop
// (lib/learningLoop.ts), under the ceo and debug agents themselves (their handlers learn_*), like clipping and invest:
//   learn_daily    KPIs from what the Brain already stores (Debug: the task table; CEO: the Telegram log and the approvals;
//                  no new calls) -> scoreboard; Jarne's decisions on tests, due tests measured; the post-mortem: one lesson
//                  candidate per repeated failure pattern, voted only once per new incident; the post-mortem tables as a
//                  doc; research only once a week (Wednesday), the rest is our own incidents
//   learn_propose  Mon+Thu: generator -> hard gates -> critic -> at most 1 internal test per run, 2 a week, to Jarne
//                  (retry policy, digest ordering, alert thresholds); an approved test is implemented by a work block
//   learn_retro    Sun: the loop's retro, one digest line
// It never changes a setting, a retry policy or a threshold itself, never spends and never posts. Its daily cap counts
// only its own calls (ownCostsOnly), not the briefing, the Overleg or the diagnoses.
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { isoWeek } from "../lib/economics.js";
import {
  type LoopAgent, type LoopDeps, advanceExperiments, currentDoc, keepExperimenting, learnSignals, recordMetrics, registerLoopAgent, registerLoopExecutor,
  runLoopProposals, runLoopResearch, runLoopRetro, saveDoc, scoreboardOf, seedLoopLessons,
} from "../lib/learningLoop.js";
import { loadPolicy, telegramEvents, toDigest } from "../lib/notify.js";
import {
  CEO_ABOUT, CEO_AGENT, CEO_HARD_LESSONS, CEO_KPIS, CEO_LENSES, type CeoInput, DEBUG_ABOUT, DEBUG_AGENT, DEBUG_HARD_LESSONS, DEBUG_KPIS, DEBUG_LENSES,
  type DoneRun, type Pattern, ceoMetrics, ceoPatterns, ceoStudy, debugMetrics, debugStudy, failurePatterns, incidentsOf, newSignals,
} from "../lib/opsLearning.js";
import { type PaperStudy, sameStudy } from "../lib/paperStudy.js";
import type { TaskContext } from "./types.js";

// The CEO keeps no role tags (lib/overleg.ts: shares do not flood it); its about starts with the Overleg's own description.
export const CEO_LOOP: LoopAgent = registerLoopAgent({
  id: CEO_AGENT, businessId: null, name: "CEO-agent", about: CEO_ABOUT, kpis: CEO_KPIS, lenses: CEO_LENSES, hardLessons: CEO_HARD_LESSONS, ownCostsOnly: true, roles: [],
});
export const DEBUG_LOOP: LoopAgent = registerLoopAgent({
  id: DEBUG_AGENT, businessId: null, name: "Debug-agent", about: DEBUG_ABOUT, kpis: DEBUG_KPIS, lenses: DEBUG_LENSES, hardLessons: DEBUG_HARD_LESSONS, ownCostsOnly: true, roles: ["ops"],
});
registerLoopExecutor();

type Opts = { now?: Date; deps?: LoopDeps; log?: TaskContext["log"]; taskId?: string };
const DAY = 86_400_000;
/** Research is little: one lens a week (Wednesday, Prague); every other night is a post-mortem on our own incidents. */
export const RESEARCH_WEEKDAY = "Wed";
const weekday = (d: Date) => new Intl.DateTimeFormat("en-US", { timeZone: config.timezone, weekday: "short" }).format(d);
const seenKey = (id: string) => `learn.${id}.postmortem`;

/** Incidents of the last 30 days (deploy noise left out by incidentsOf) with their fixes. Read only. */
async function loadIncidents(now: Date) {
  const tasks = await db.task.findMany({
    where: { createdAt: { gte: new Date(now.getTime() - 30 * DAY), lte: now }, OR: [
      { status: { in: ["failed", "escalated"] } }, { status: "done", attempts: { gt: 1 } }, { status: "dismissed", error: { not: null } },
    ] },
    select: { agentId: true, type: true, status: true, attempts: true, error: true, createdAt: true, updatedAt: true, finishedAt: true },
  });
  const done: DoneRun[] = [];
  for (const t of tasks.filter((x) => x.status === "failed" || x.status === "escalated")) {
    const d = await db.task.findFirst({ where: { agentId: t.agentId, type: t.type, status: "done", createdAt: { gt: t.createdAt } }, orderBy: { createdAt: "asc" }, select: { agentId: true, type: true, createdAt: true, finishedAt: true } });
    if (d) done.push(d);
  }
  return incidentsOf(tasks, done);
}

async function ceoInput(now: Date): Promise<CeoInput> {
  const [events, policy, approvals, incidents] = await Promise.all([
    telegramEvents(), loadPolicy(),
    db.approval.findMany({ where: { OR: [{ createdAt: { gte: new Date(now.getTime() - 30 * DAY) } }, { status: "pending" }] }, select: { kind: true, status: true, createdAt: true, decidedAt: true } }),
    loadIncidents(now),
  ]);
  return { events, cap: policy.dailyCap, approvals: approvals.filter((a) => a.createdAt <= now), now, tz: config.timezone, incidents };
}

interface Side {
  loop: LoopAgent;
  source: string;
  digest: string;
  read: (now: Date) => Promise<{ metrics: Record<string, number | null>; patterns: Pattern[]; study: PaperStudy }>;
  fixed: string;
}

const SIDES: Record<"ceo" | "debug", Side> = {
  debug: {
    loop: DEBUG_LOOP, source: "Task (incidenten, deploy-onderbrekingen niet meegeteld)", digest: "Debug leert",
    read: async (now) => {
      const inc = await loadIncidents(now);
      return { metrics: debugMetrics(inc, now), patterns: failurePatterns(inc, now), study: debugStudy(inc, now) };
    },
    fixed: "Fixed (never part of a test): the daily Claude budget, approvals, the tasks that order, pay, post or e-mail (never retried more). " +
      "Tests are internal and about: backoff and maxAttempts per task type that is safe to re-run, which errors are not retried (quota, auth, 4xx), " +
      "stuck-task timeouts, how escalations are grouped in the digest, alert thresholds, fixing the cause of a repeated failure. " +
      "A test is a proposal: after Jarne approves, a work block implements it in code. The agent changes nothing itself, hides no error and posts nothing.",
  },
  ceo: {
    loop: CEO_LOOP, source: "telegram-logboek, Approval, Task", digest: "CEO leert",
    read: async (now) => {
      const i = await ceoInput(now);
      return { metrics: ceoMetrics(i), patterns: ceoPatterns(i), study: ceoStudy(i) };
    },
    fixed: "Fixed by Jarne (never part of a test): quiet hours 23:00-08:00, the daily cap of separate messages, the digests at 08:45 and 21:05 Prague, " +
      "approvals visual with media first, urgent only for money, account risk, a site down or a time-critical action. " +
      "Tests are internal and about: the order of the digest lines (decisions first or numbers first), grouping, which kinds go to the digest instead of a " +
      "separate message, a reminder line for waiting approvals inside the digest, shorter wording. A test is a proposal: after Jarne approves, a work block " +
      "implements it. The agent changes nothing itself and sends nothing extra.",
  },
};

async function context(side: Side, now: Date) {
  const { patterns, study } = await side.read(now);
  const board = await scoreboardOf(side.loop, now);
  return [
    `Our numbers (last 7 days vs 7 before):\n${board.map((k) => `- ${k.label}: ${k.last7 ?? "no data"} vs ${k.prev7 ?? "no data"}${k.changePct != null ? ` (${k.changePct}%)` : ""}`).join("\n")}`,
    `Post-mortem (${study.sample}):`,
    ...study.groups.map((g) => `${g.title} (${g.columns.join(" | ")}):\n${g.rows.map((r) => `- ${r.join(" | ")}`).join("\n") || "- none"}`),
    `Repeated patterns:\n${patterns.map((p) => `- ${p.rule}`).join("\n") || "- none"}`,
    side.fixed,
  ].join("\n\n");
}

/** The daily step. Safe to re-run: metrics one per KPI per day, one vote per new incident, a doc version only when it changed. */
async function daily(side: Side, o: Opts) {
  const now = o.now ?? new Date();
  const L = side.loop;
  await seedLoopLessons(L);
  const { metrics, patterns, study } = await side.read(now);
  const recorded = await recordMetrics(L.id, metrics, { now, source: side.source });
  const tests = await advanceExperiments(L.id, now);
  // Experiment without asking (Jarne, 22 Dec): always one test running, designed from its own numbers.
  const experiment = await keepExperimenting(L, { now, deps: o.deps, context: await context(side, now), log: o.log, taskId: o.taskId });
  // Post-mortem: one lesson candidate per repeated pattern, voted only when it has a new incident since the last vote.
  const pm = newSignals(patterns, (await getSetting<Record<string, string>>(seenKey(L.id))) ?? {});
  const lessons = await learnSignals(L.id, pm.signals, "postmortem", now);
  await setSetting(seenKey(L.id), pm.seen);
  const research = weekday(now) === RESEARCH_WEEKDAY ? await runLoopResearch(L, { now, deps: o.deps, log: o.log, taskId: o.taskId }) : null;
  const prev = await currentDoc<PaperStudy>(L.id, "study");
  const studyVersion = sameStudy(prev?.body, study) ? null : await saveDoc(L.id, "study", study, `post-mortem: ${study.sample}`);
  const result = { recorded, tests, experiment, patterns: patterns.length, votes: pm.signals.map((s) => s.key), lessons, research: research ? { lens: research.lens.slice(0, 80), added: research.added } : null, studyVersion };
  await o.log?.info(`${side.digest}: ${recorded} KPI's, ${patterns.length} herhaalde patronen (${pm.signals.length} nieuw)${research ? `, ${research.added} nieuw bewijs` : ""}${studyVersion ? `, post-mortem v${studyVersion}` : ""}`, result, o.taskId);
  return result;
}

async function retro(side: Side, o: Opts) {
  const now = o.now ?? new Date();
  const L = side.loop;
  await seedLoopLessons(L);
  const r = await runLoopRetro(L, { now, deps: o.deps, context: await context(side, now), log: o.log, taskId: o.taskId });
  const { metrics: m, patterns } = await side.read(now);
  const running = await db.learnExperiment.count({ where: { agentId: L.id, status: "running" } });
  const facts = side === SIDES.debug
    ? `${m.incidents_7d ?? 0} incidenten (7 d), hersteltijd ${m.fix_hours_median_14d ?? "?"} u, ${m.open_incidents ?? 0} open, ${patterns.length} herhaald`
    : `${m.tg_per_day ?? "?"} losse berichten per dag, ${m.tg_cap_days ?? 0} dag(en) aan de limiet, ${m.approvals_answered_pct ?? "?"}% goedkeuringen beantwoord, ${m.approvals_waiting_48h ?? 0} wachten 48 u+`;
  const line = `${side.digest}: ${facts}; ${running} test(s) lopen${r.accepted.length ? `; nieuwe les: ${r.accepted.join(", ")}` : ""}`;
  await toDigest("systeem", line, { kind: `${L.id}_learning`, key: `${L.id}-learn-${isoWeek(now)}`, now });
  await o.log?.info(line, r, o.taskId);
  return r;
}

export const runDebugLearnDaily = (o: Opts = {}) => daily(SIDES.debug, o);
export const runCeoLearnDaily = (o: Opts = {}) => daily(SIDES.ceo, o);
/** Monday and Thursday: at most one internal test per run, two a week, to Jarne with its evidence. */
export const runDebugLearnPropose = async (o: Opts = {}) => { const now = o.now ?? new Date(); return runLoopProposals(DEBUG_LOOP, { now, deps: o.deps, context: await context(SIDES.debug, now), log: o.log, taskId: o.taskId }); };
export const runCeoLearnPropose = async (o: Opts = {}) => { const now = o.now ?? new Date(); return runLoopProposals(CEO_LOOP, { now, deps: o.deps, context: await context(SIDES.ceo, now), log: o.log, taskId: o.taskId }); };
/** Sunday: the loop's retro and one digest line. */
export const runDebugLearnRetro = (o: Opts = {}) => retro(SIDES.debug, o);
export const runCeoLearnRetro = (o: Opts = {}) => retro(SIDES.ceo, o);
