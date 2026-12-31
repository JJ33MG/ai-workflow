// Reads what lib/gaps.ts needs from what the Brain already stores (no model, no cost).
import { BUSINESSES, isActiveBusiness } from "../businesses.js";
import { db, updateSetting } from "../db.js";
import { type Gap, findGaps } from "../lib/gaps.js";

const KNOWN_KEY = "gaps.jobsKnownSince";

export async function readGaps(now = new Date()): Promise<Gap[]> {
  const { activeSchedule } = await import("../scheduler.js");
  const on = new Set((await db.agent.findMany({ where: { enabled: true }, select: { id: true } })).map((a) => a.id));
  // One job can stand in the schedule twice (two times of day): the widest limit counts.
  const jobs = new Map<string, { key: string; label: string; staleAfterMin: number }>();
  for (const s of activeSchedule()) {
    const key = `${s.agentId}:${s.type}`, had = jobs.get(key);
    if (on.has(s.agentId)) jobs.set(key, { key, label: s.label, staleAfterMin: Math.max(s.staleAfterMin, had?.staleAfterMin ?? 0) });
  }
  // A new job gets its full time before it can count as silent.
  const known = await updateSetting<Record<string, string>>(KNOWN_KEY, (k) => Object.fromEntries([...jobs.keys()].map((key) => [key, k?.[key] ?? now.toISOString()])));
  const done = await db.task.groupBy({ by: ["agentId", "type"], where: { status: "done" }, _max: { finishedAt: true } });
  const last = new Map(done.map((d) => [`${d.agentId}:${d.type}`, d._max.finishedAt]));
  const waiting = await db.task.findMany({ where: { status: "pending", runAfter: { lt: new Date(now.getTime() - 2 * 3_600_000) } }, select: { agentId: true, type: true, runAfter: true }, take: 200 });
  const work = await db.improveItem.findMany({ where: { status: { in: ["open", "doing"] }, autonomy: "zelf", NOT: { source: "gap" } }, select: { key: true, title: true, impact: true, status: true, firstSeen: true, statusNote: true } });
  const chains = await (await import("../moneyChain.js")).readChains(now);
  return findGaps({
    now,
    jobs: [...jobs.values()].map((j) => ({ ...j, lastDone: last.get(j.key) ?? null, knownSince: new Date(known[j.key]) })),
    waiting: waiting.map((w) => ({ key: `${w.agentId}:${w.type}`, since: w.runAfter })),
    work: work.map((w) => ({ key: w.key, title: w.title, impact: w.impact, status: w.status, since: w.firstSeen, cameBack: /kwam terug/.test(w.statusNote ?? "") })),
    unmeasured: chains.filter((c) => !c.noEuro && isActiveBusiness(c.businessId)).map((c) => ({ businessId: c.businessId, name: c.name, steps: c.steps.filter((s) => s.value === null).map((s) => s.label) })).filter((c) => c.steps.length),
    chainless: BUSINESSES.filter((b) => isActiveBusiness(b.id) && !chains.some((c) => c.businessId === b.id)).map((b) => ({ businessId: b.id, name: b.name })),
  });
}
