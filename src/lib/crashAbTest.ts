// The database side of the first-e-mail A/B (rules and texts in lib/crashAb.ts; Verbeterlijst crash:no-replies, 22 Dec).
//   ensureSampleAb   records the test once on the crash agent's learning loop (running, measured by its own rule)
//   sampleAbView     the numbers per arm for the Crash Explainer page: sent, sent 3+ days ago, replies (first mail or its
//                    follow-up), positive replies (CrashSendEvent detail "tone:positive"), orders from the same domain
//   concludeSampleAb closes it once the rule decides: B won -> "kept" (every new lead gets B), A won -> "dropped"
//                    (every new lead gets A); the lesson gets one outcome signal either way
// It never sends, never touches a draft, the volume, the warm-up or any setting; the drafting reads the test.
import { db } from "../db.js";
import { type AbArm, type AbDecision, type AbRow, type ArmStats, SAMPLE_AB, TONE_PREFIX, abDecision, abStats, armOfExperimentArm, sampleAbExperiment } from "./crashAb.js";
import { crashRows } from "./crashLearning.js";
import { learnSignals } from "./learningLoop.js";

export const sampleAbRow = () => db.learnExperiment.findFirst({ where: { agentId: SAMPLE_AB.agentId, lessonKey: SAMPLE_AB.lessonKey }, orderBy: { proposedAt: "asc" } });

/** Starts the test once (re-runnable: an existing row, running or closed, is returned as it is). */
export async function ensureSampleAb(now = new Date()) {
  return (await sampleAbRow()) ?? db.learnExperiment.create({ data: sampleAbExperiment(now) });
}

/** One row per first e-mail of the test with what came back on it or on its follow-up. */
async function abRows(experimentId: string): Promise<AbRow[]> {
  const firsts = await db.crashEmail.findMany({ where: { kind: "first", experimentArm: { startsWith: `${experimentId}:` }, sentAt: { not: null } }, include: { lead: true } });
  if (!firsts.length) return [];
  const ids = firsts.map((e) => e.id);
  const follow = await db.crashEmail.findMany({ where: { followsId: { in: ids } }, select: { id: true, followsId: true } });
  const toFirst = new Map<string, string>([...ids.map((i) => [i, i] as [string, string]), ...follow.map((f) => [f.id, f.followsId!] as [string, string])]);
  const events = await db.crashSendEvent.findMany({ where: { emailId: { in: [...toFirst.keys()] }, kind: { in: ["reply", "hard_bounce", "soft_bounce", "unsubscribe", "complaint"] } }, select: { emailId: true, kind: true, detail: true } });
  const orders = await db.crashOrder.findMany({ where: { createdAt: { gte: new Date(Math.min(...firsts.map((e) => e.sentAt!.getTime()))) } }, select: { email: true, createdAt: true, status: true } });
  const onFirst = events.map((e) => ({ ...e, emailId: toFirst.get(e.emailId!) ?? null }));
  const positive = new Set(onFirst.filter((e) => e.kind === "reply" && e.detail === `${TONE_PREFIX}positive`).map((e) => e.emailId));
  const armById = new Map(firsts.map((e) => [e.id, armOfExperimentArm(e.experimentArm)]));
  return crashRows(firsts, onFirst, orders)
    .filter((r) => armById.get(r.id))
    .map((r) => ({ arm: armById.get(r.id)!, sentAt: r.sentAt, replied: r.replied, positive: positive.has(r.id), ordered: r.ordered }));
}

export interface SampleAbView {
  exists: boolean; id?: string; status?: string; title: string; startedAt?: Date | null; verdict?: string | null;
  variants: { A: string; B: string }; minPerArm: number; extendTo: number;
  arms: Record<AbArm, ArmStats>; decision: AbDecision; conditions: string[];
}

export async function sampleAbView(now = new Date()): Promise<SampleAbView> {
  const e = await sampleAbRow();
  const arms = abStats(e ? await abRows(e.id) : [], now);
  return {
    exists: !!e, id: e?.id, status: e?.status, title: SAMPLE_AB.title, startedAt: e?.startedAt ?? null, verdict: e?.verdict ?? null,
    variants: { A: "v2: huidige mail (hun moment bij de adjuster, de demo die past, $390 in 72 uur)", B: "v3: gratis preview-still uit hun eigen zaak binnen 24 uur vooraan (eerste zaak, betalen alleen als ze verder willen)" },
    minPerArm: SAMPLE_AB.minPerArm, extendTo: SAMPLE_AB.extendTo, arms, decision: abDecision(arms),
    conditions: (e?.conditions as string[] | null) ?? (sampleAbExperiment(now).conditions as string[]),
  };
}

/** Closes the running test when the rule decides (re-runnable: a closed test is left alone). */
export async function concludeSampleAb(now = new Date()): Promise<{ concluded: boolean; winner?: AbArm; why: string }> {
  const e = await sampleAbRow();
  if (!e || e.status !== "running") return { concluded: false, why: e ? `test staat op ${e.status}` : "geen test" };
  const arms = abStats(await abRows(e.id), now);
  const d = abDecision(arms);
  if (!d.done || !d.winner) return { concluded: false, why: d.why };
  const kept = d.winner === "B";
  const liftPct = arms.A.per100 ? Math.round(((arms.B.per100 ?? 0) - arms.A.per100) / arms.A.per100 * 1000) / 10 : null;
  await db.learnExperiment.update({ where: { id: e.id }, data: {
    status: kept ? "kept" : "dropped", measuredAt: now, baseline: arms.A.per100, result: arms.B.per100, liftPct,
    verdict: `${d.why}; vanaf nu krijgt elke nieuwe lead ${kept ? "B (v3)" : "A (v2)"}`.slice(0, 300),
  } });
  await learnSignals(SAMPLE_AB.agentId, [{ key: SAMPLE_AB.lessonKey, dir: kept ? "support" : "against", ...(kept ? { rule: e.lessonRule ?? "", polarity: "prefer" as const } : {}), why: `test "${e.title.slice(0, 60)}": ${d.why}`.slice(0, 300) }], "outcome", now);
  return { concluded: true, winner: d.winner, why: d.why };
}

/** The daily step and the start of every drafting run: start the test if needed, close it once decided. */
export async function tickSampleAb(now = new Date()) {
  await ensureSampleAb(now);
  return concludeSampleAb(now);
}
