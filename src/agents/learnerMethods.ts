// The learning trader's mini-brain for new methods (Jarne, 16 Dec: "een mini-brein ... dat zichzelf constant verbetert").
// Once a day it proposes ONE new method (a rule over what is known at entry) from its research (confirmed findings only),
// from colleagues in Overleg, or from its own gaps (candidate lessons near the threshold), and runs it on paper for 7 days
// next to the current setup (shadow scoring on signals after it was proposed, so on unseen data). Kept only when it beats
// the baseline after costs; a kept method goes into the walk-forward lesson test (origin "methode"), never into the live
// rules by itself. Methods only choose which signals; they never touch bet sizes, so a large, well-evidenced paper bet
// stays possible (calculated risk). No Claude calls, no money, nothing posted.
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { isKnownFeatureValue } from "../lib/copytradePatterns.js";
import { lessonLabel } from "../lib/lessons.js";
import { agentLogger } from "../lib/logger.js";
import { colleagueFeed, shareToCouncil } from "../lib/overleg.js";
import {
  type MethodIdea, type MethodTrial, type ShadowSample, RESEARCH_CONFIRMED, TRIAL_DAYS, chooseMethod, ideasFromNote, judgeTrial, shadowScore,
} from "../lib/traderResearch.js";
import { LEARNER_ID, recordRun } from "./learnerActivity.js";
import { proposeLessons } from "./learnerLessons.js";
import { testableKey } from "./learnerResearch.js";

export const METHODS_KEY = "learner.methods";
const DAY = 86_400_000;
/** At most this many methods on trial at once. */
export const MAX_RUNNING = 3;
/** Rules worth trying even before any research: its own blind spots. */
const OWN_GAPS: MethodIdea[] = [
  { key: "onderzoek=waarschuwing", mode: "skip_when", origin: "eigen gat", why: "niet instappen bij een bevestigde waarschuwing uit eigen webonderzoek" },
  { key: "xwaarschuwing=ja", mode: "skip_when", origin: "eigen gat", why: "niet instappen bij een waarschuwing op X" },
  { key: "onderzoek=positief", mode: "add_when", origin: "eigen gat", why: "ook instappen bij bevestigd positief nieuws uit eigen webonderzoek" },
];

const dayIn = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: config.timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
export const loadTrials = async () => ((await getSetting<{ trials?: MethodTrial[] }>(METHODS_KEY))?.trials ?? []);
const known = (k: string) => isKnownFeatureValue(k);
const methodLabel = (t: Pick<MethodTrial, "key" | "mode">) => `${t.mode === "skip_when" ? "niet instappen bij" : "ook instappen bij"} ${lessonLabel(t.key)}`;

/** The closed signals of a trial window, with the trader's own decision and the result after costs. */
async function trialSamples(t: MethodTrial): Promise<ShadowSample[]> {
  const rows = await db.journalEntry.findMany({
    where: { domain: "trade", kind: "signal", decision: { not: null }, at: { gte: new Date(t.startedAt), lt: new Date(t.endsAt) }, closedAt: { not: null }, ret: { not: null } },
    select: { features: true, decision: true, ret: true },
  });
  return rows.map((r) => ({ features: (r.features ?? {}) as Record<string, string>, decision: r.decision, ret: r.ret ?? 0 }));
}

/** Where tomorrow's method comes from: confirmed research, colleagues' notes, its own gaps (candidate lessons). */
async function methodIdeas(now: Date): Promise<MethodIdea[]> {
  const ideas: MethodIdea[] = [];
  const found = await db.marketSignal.findMany({ where: { kind: RESEARCH_CONFIRMED, knownAt: { gte: new Date(now.getTime() - 7 * DAY), lte: now } }, orderBy: { knownAt: "desc" }, take: 30, select: { value: true } });
  for (const f of found) {
    const v = f.value as { claim?: string; type?: string; testableAs?: string | null; sources?: string[] };
    const t = testableKey(v.testableAs);
    if (!t) continue;
    const skip = t.dir ? t.dir === "lose" : v.type === "warning";
    ideas.push({ key: t.key, mode: skip ? "skip_when" : "add_when", origin: "onderzoek", why: `${v.claim ?? ""} (2 bronnen: ${(v.sources ?? []).slice(0, 2).join(" ; ")})` });
  }
  for (const n of await colleagueFeed(LEARNER_ID, now, 20).catch(() => [])) {
    for (const i of ideasFromNote(n.text, known)) ideas.push({ ...i, origin: "collega", why: `van collega ${n.fromName}: ${n.text.slice(0, 200)}` });
  }
  const cands = await db.lesson.findMany({ where: { domain: "trade", status: "candidate" }, orderBy: { n: "desc" }, take: 10, select: { key: true, direction: true, label: true, n: true } });
  for (const c of cands) ideas.push({ key: c.key, mode: c.direction === "lose" ? "skip_when" : "add_when", origin: "eigen gat", why: `kandidaat-les nog niet beslist (${c.n} trades): ${c.label}` });
  ideas.push(...OWN_GAPS);
  return ideas;
}

/** The daily job: judge the trials that ended, then start at most one new method. Safe to re-run (one start per day). */
export async function runMethods(deps: { now?: Date; taskId?: string } = {}) {
  const now = deps.now ?? new Date();
  const log = agentLogger(LEARNER_ID);
  const trials = await loadTrials();
  const decided: MethodTrial[] = [];
  for (const t of trials) {
    if (t.status !== "running" || Date.parse(t.endsAt) > now.getTime()) continue;
    const result = shadowScore(await trialSamples(t), t.key, t.mode);
    const j = judgeTrial(result, Boolean(t.extended));
    t.result = result;
    t.verdict = j.verdict;
    if (j.status === "extend") { t.extended = true; t.endsAt = new Date(Date.parse(t.endsAt) + TRIAL_DAYS * DAY).toISOString(); continue; }
    t.status = j.status;
    t.decidedAt = now.toISOString();
    decided.push(t);
    if (t.status === "kept") {
      await proposeLessons("trade", [{ key: t.key, direction: t.mode === "skip_when" ? "lose" : "win", testFrom: new Date(t.startedAt), why: `Methode op papier beter dan nu: ${j.verdict}` }], "methode");
    }
    await shareToCouncil({ agentId: LEARNER_ID, now, importance: t.status === "kept" ? 3 : 1, dedupeKey: `method:${LEARNER_ID}:${t.id}:${t.status}`,
      topic: `Methode ${t.status === "kept" ? "behouden" : "losgelaten"}: ${t.label}`, text: `${t.label} (${t.origin}): ${j.verdict}`,
      links: [{ type: "experiment", event: t.status, agentId: LEARNER_ID, ref: t.id, label: t.label.slice(0, 120) }] });
  }

  let started: MethodTrial | null = null;
  const today = dayIn(now);
  const running = trials.filter((t) => t.status === "running").length;
  if (!trials.some((t) => dayIn(new Date(t.startedAt)) === today) && running < MAX_RUNNING) {
    const idea = chooseMethod(await methodIdeas(now), trials, now, known);
    if (idea) {
      started = { id: `m${now.getTime().toString(36)}`, key: idea.key, mode: idea.mode, label: methodLabel(idea), origin: idea.origin, why: idea.why.slice(0, 400),
        startedAt: now.toISOString(), endsAt: new Date(now.getTime() + TRIAL_DAYS * DAY).toISOString(), status: "running" };
      trials.push(started);
    }
  }
  // Keep the last 60 trials (the scoreboard).
  await setSetting(METHODS_KEY, { trials: trials.slice(-60) });
  const kept = decided.filter((t) => t.status === "kept");
  const summary = `Nieuwe methodes: ${started ? `gestart: ${started.label} (${started.origin}, 7 dagen op papier naast de huidige aanpak)` : "vandaag geen nieuwe"}` +
    `${decided.length ? `; beslist: ${decided.map((t) => `${t.label}: ${t.status === "kept" ? "behouden" : "losgelaten"}`).join(", ")}` : ""}; ${trials.filter((t) => t.status === "running").length} in de test`;
  await recordRun("methods", summary, now);
  if (started || decided.length) await log.info(summary, { kept: kept.map((t) => t.key) }, deps.taskId);
  return { started, decided, running: trials.filter((t) => t.status === "running").length };
}

/** The scoreboard of tried methods (newest first). */
export async function methodsView() {
  const trials = await loadTrials();
  return {
    counts: { running: trials.filter((t) => t.status === "running").length, kept: trials.filter((t) => t.status === "kept").length, dropped: trials.filter((t) => t.status === "dropped").length },
    trials: [...trials].reverse().slice(0, 20).map((t) => ({ label: t.label, key: t.key, mode: t.mode, origin: t.origin, why: t.why, status: t.status, startedAt: t.startedAt, endsAt: t.endsAt, verdict: t.verdict ?? null, result: t.result ?? null })),
  };
}
