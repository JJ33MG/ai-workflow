// Crash Explainer learns (Every agent learns, Jarne 15 Dec; docs/learning-agents/ROLLOUT.md step 3) on the shared loop
// (lib/learningLoop.ts), like roamgem-growth, under the crash-explainer agent itself (its handlers learn_*):
//   learn_daily    KPIs from our own sent e-mails, replies, bounces, opt-outs, complaints and orders -> scoreboard; Jarne's
//                  decisions on tests, due tests measured; one research lens (cheap web search, only returned URLs kept);
//                  the paper study (subject line, firm type, send hour; segments per country, state, domain) as a doc
//   learn_propose  Tue+Fri: generator -> hard gates -> critic -> at most 1 test per run, 2 a week, to Jarne
//   learn_retro    Sun: the study's clear winners and segment lessons as signals (only with 20+ new e-mails that week),
//                  the loop's retro, one digest line
// It proposes; it never sends, never touches drafts, the volume, the warm-up, the country table or any setting. Its daily
// cap counts only its own calls (ownCostsOnly), not the drafting.
import { db } from "../db.js";
import { isoWeek } from "../lib/economics.js";
import { AGENT_ID, BUSINESS_ID, PF_SOURCE } from "../lib/crashExplainer.js";
import { CRASH_ABOUT, CRASH_HARD_LESSONS, CRASH_KPIS, CRASH_LENSES, crashGroupSignals, crashMetrics, crashRows, crashStudy } from "../lib/crashLearning.js";
import { tickSampleAb } from "../lib/crashAbTest.js";
import { loadSendingConfig } from "../lib/crashSending.js";
import {
  type LoopAgent, type LoopDeps, advanceExperiments, currentDoc, keepExperimenting, learnSignals, recordMetrics, registerLoopAgent, registerLoopExecutor,
  runLoopProposals, runLoopResearch, runLoopRetro, saveDoc, scoreboardOf, seedLoopLessons,
} from "../lib/learningLoop.js";
import { toDigest } from "../lib/notify.js";
import { type PaperStudy, findingSignals, sameStudy } from "../lib/paperStudy.js";
import type { TaskContext } from "./types.js";

export const CRASH_LOOP: LoopAgent = registerLoopAgent({
  id: AGENT_ID, businessId: BUSINESS_ID, name: "Crash Explainer", about: CRASH_ABOUT, kpis: CRASH_KPIS, lenses: CRASH_LENSES, hardLessons: CRASH_HARD_LESSONS, ownCostsOnly: true, roles: ["outreach", "sales"],
});
registerLoopExecutor();

type Opts = { now?: Date; deps?: LoopDeps; log?: TaskContext["log"]; taskId?: string };
const DAY = 86_400_000;

/** Our own numbers of the last 120 days, read only. */
async function load(now: Date) {
  const since = new Date(now.getTime() - 120 * DAY);
  const emails = await db.crashEmail.findMany({ where: { sentAt: { gte: since, lte: now }, lead: { source: { not: PF_SOURCE } } }, include: { lead: true } });   // 22 Dec: injury mails only
  const events = emails.length ? await db.crashSendEvent.findMany({ where: { emailId: { in: emails.map((e) => e.id) }, kind: { in: ["reply", "hard_bounce", "soft_bounce", "unsubscribe", "complaint"] } }, select: { emailId: true, kind: true } }) : [];
  const orders = await db.crashOrder.findMany({ where: { createdAt: { gte: since, lte: now } }, select: { email: true, createdAt: true, status: true } });
  return { rows: crashRows(emails, events, orders), orders };
}

async function context(now: Date) {
  const { rows } = await load(now);
  const board = await scoreboardOf(CRASH_LOOP, now);
  const study = crashStudy(rows, now);
  const c = await loadSendingConfig();
  const recent = [...rows].sort((a, b) => b.sentAt.getTime() - a.sentAt.getTime()).slice(0, 12)
    .map((r) => `- "${r.subject.slice(0, 90)}" to a ${r.firmType} firm in ${r.state ?? "?"}, ${r.country}: ${r.replied ? "replied" : r.bounced ? "bounced" : r.unsub ? "opted out" : "no reply yet"}`);
  return [
    `Our numbers (last 7 days vs 7 before):\n${board.map((k) => `- ${k.label}: ${k.last7 ?? "no data"} vs ${k.prev7 ?? "no data"}${k.changePct != null ? ` (${k.changePct}%)` : ""}`).join("\n")}`,
    `Paper study (${study.sample}):\n${study.findings.map((f) => `- ${f.question} ${f.a} ${f.valueA ?? "?"} vs ${f.b} ${f.valueB ?? "?"} (n ${f.nA}/${f.nB}): ${f.why}`).join("\n")}`,
    ...study.groups.map((g) => `${g.title} (${g.columns.join(" | ")}):\n${g.rows.map((r) => `- ${r.join(" | ")}`).join("\n") || "- none"}`),
    `Latest e-mails:\n${recent.join("\n") || "- none sent yet"}`,
    `Fixed by Jarne (never part of a test): warm-up ${c.startPerMailbox} to ${c.capPerMailbox} per mailbox over ${c.rampDays} days, the country table, the automatic pauses.`,
    "Tests are about subject line and first line variants, which demo to show, which states or firm types to look for first, and the send window inside the recipient's working hours. " +
      "A test is a proposal: Jarne applies it; the agent never sends or changes drafts or settings.",
  ].join("\n\n");
}

/** The daily step. Safe to re-run: metrics one per KPI per day, evidence one per URL, a study version only when it changed. */
export async function runCrashLearnDaily(o: Opts = {}) {
  const now = o.now ?? new Date();
  await seedLoopLessons(CRASH_LOOP);
  const { rows, orders } = await load(now);
  const recorded = await recordMetrics(CRASH_LOOP.id, crashMetrics(rows, orders, now), { now, source: "CrashEmail, CrashSendEvent, CrashOrder" });
  const tests = await advanceExperiments(CRASH_LOOP.id, now);
  // 22 Dec: the first-e-mail A/B (lib/crashAb.ts) is this agent's running test; it is closed by its own rule, not the KPI.
  const ab = await tickSampleAb(now);
  // Experiment without asking (Jarne, 22 Dec): always one test running; a subject or copy test is carried out by the
  // drafting itself on half of the new leads (lib/crashExplainer.ts draftEmails), inside every existing check.
  const experiment = await keepExperimenting(CRASH_LOOP, { now, deps: o.deps, context: await context(now), log: o.log, taskId: o.taskId });
  const research = await runLoopResearch(CRASH_LOOP, { now, deps: o.deps, log: o.log, taskId: o.taskId });
  const study = crashStudy(rows, now);
  const prev = await currentDoc<PaperStudy>(CRASH_LOOP.id, "study");
  const studyVersion = sameStudy(prev?.body, study) ? null : await saveDoc(CRASH_LOOP.id, "study", study, `papierstudie: ${study.sample}`);
  const result = { recorded, tests, ab, experiment, research: { lens: research.lens.slice(0, 80), added: research.added }, studyVersion, sent: rows.length };
  await o.log?.info(`Crash Explainer leert: ${recorded} KPI's, ${research.added} nieuw bewijs, tests ${JSON.stringify(tests)}${studyVersion ? `, papierstudie v${studyVersion}` : ""}`, result, o.taskId);
  return result;
}

/** Tuesday and Friday: at most one test proposal per run, two a week, to Jarne with its evidence. */
export async function runCrashLearnPropose(o: Opts = {}) {
  const now = o.now ?? new Date();
  return runLoopProposals(CRASH_LOOP, { now, deps: o.deps, context: await context(now), log: o.log, taskId: o.taskId });
}

/** Sunday: lessons from the study and the segments (only with 20+ new e-mails this week), the loop's retro, one digest line. */
export async function runCrashLearnRetro(o: Opts = {}) {
  const now = o.now ?? new Date();
  await seedLoopLessons(CRASH_LOOP);
  const { rows, orders } = await load(now);
  const fresh = rows.filter((r) => now.getTime() - r.sentAt.getTime() <= 7 * DAY).length;
  const week = `week ${isoWeek(now)}`;
  // Without new e-mails the study holds last week's rows: no second vote from the same data.
  const signals = fresh >= 20 ? [...findingSignals(crashStudy(rows, now).findings, week), ...crashGroupSignals(rows, now, week)] : [];
  const paper = await learnSignals(CRASH_LOOP.id, signals, "paper", now);
  const r = await runLoopRetro(CRASH_LOOP, { now, deps: o.deps, context: await context(now), log: o.log, taskId: o.taskId });
  const m = crashMetrics(rows, orders, now);
  const pick = (k: string) => m[k];
  const running = await db.learnExperiment.count({ where: { agentId: CRASH_LOOP.id, status: "running" } });
  const kept = paper.filter((x) => x.to === "kept").map((x) => x.key);
  const line = `Crash Explainer leert: ${pick("sent_7d") ?? 0} mails (7 d), antwoord ${pick("reply_pct_14d") ?? "?"}%, bounce ${pick("bounce_pct_14d") ?? "?"}%; ` +
    `${running} test(s) lopen${kept.length || r.accepted.length ? `; nieuwe les: ${[...kept, ...r.accepted].join(", ")}` : ""}`;
  await toDigest("focus", line, { kind: "crash_learning", key: `crash-learn-${isoWeek(now)}`, now });
  await o.log?.info(line, { ...r, paper, fresh }, o.taskId);
  return { ...r, paper, fresh };
}
