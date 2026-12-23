// Refresh on view (Jarne, 23 Dec: "dat ik zo goed als elke refresh altijd nieuwe gegevens zie"): when a page with numbers
// is read and its source is older than its max age (lib/freshPolicy.ts), its read-only job is queued in the background,
// once. Never blocks the request, never twice at once (enqueueOnce + the task table), never more often than the policy
// (also after a failure), YouTube within its quota share, never for a stopped/parked business or a paused agent. No
// Telegram message, no Claude call: only the listed read-only jobs.
import { agents } from "../agents/index.js";
import { db } from "../db.js";
import { blockedReason } from "./businessGate.js";
import { enqueueOnce } from "./tasks.js";
import { FRESH_SOURCES, type FreshInfo, type FreshSource, type SourceState, dueForRefresh, freshInfo, youtubeRunCap } from "./freshPolicy.js";

/** The task table's view of each source's job (one small query per source). */
export async function sourceStates(sources: FreshSource[] = FRESH_SOURCES, now = new Date()): Promise<Map<string, SourceState>> {
  const since24h = new Date(now.getTime() - 24 * 3_600_000);
  const out = new Map<string, SourceState>();
  await Promise.all(sources.map(async (s) => {
    const where = { agentId: s.agentId, type: s.type };
    const [ok, failed, last, inFlight, runs24h] = await Promise.all([
      db.task.findFirst({ where: { ...where, status: "done" }, orderBy: { finishedAt: "desc" }, select: { finishedAt: true, updatedAt: true } }),
      db.task.findFirst({ where: { ...where, status: { in: ["failed", "escalated"] } }, orderBy: { updatedAt: "desc" }, select: { updatedAt: true, error: true } }),
      db.task.findFirst({ where, orderBy: { createdAt: "desc" }, select: { createdAt: true } }),
      db.task.count({ where: { ...where, status: { in: ["pending", "running"] } } }),
      db.task.count({ where: { ...where, createdAt: { gte: since24h } } }),
    ]);
    out.set(s.id, {
      okAt: (ok?.finishedAt ?? ok?.updatedAt)?.toISOString() ?? null,
      failedAt: failed?.updatedAt.toISOString() ?? null,
      error: failed?.error?.slice(0, 200) ?? null,
      triedAt: last?.createdAt.toISOString() ?? null,
      inFlight: inFlight > 0,
      runs24h,
    });
  }));
  return out;
}

/** Channels per Google project of the linked YouTube channels (for the quota cap). */
async function youtubeCap(): Promise<number> {
  const { linkedChannels } = await import("../agents/youtubeUpload.js");
  const per = new Map<number, number>();
  for (const c of await linkedChannels()) per.set(c.project, (per.get(c.project) ?? 0) + 1);
  return youtubeRunCap([...per.values()]);
}

function runnable(s: FreshSource): boolean {
  const agent = agents.get(s.agentId);
  return Boolean(agent?.handlers[s.type]) && !blockedReason(agent, s.agentId, s.type);
}

// A page is often read several times in a row (the dashboard polls, Jarne clicks around): look at the task table at most
// every 20 seconds per source in this process.
const lastLook = new Map<string, number>();
const LOOK_EVERY_MS = 20_000;

export interface RefreshDeps {
  states: (sources: FreshSource[], now: Date) => Promise<Map<string, SourceState>>;
  enabled: (agentId: string) => Promise<boolean>;
  enqueue: (agentId: string, type: string) => Promise<unknown>;
  youtubeCap: () => Promise<number>;
  runnable: (s: FreshSource) => boolean;
}

const realDeps: RefreshDeps = {
  states: sourceStates,
  enabled: async (agentId) => (await db.agent.findUnique({ where: { id: agentId }, select: { enabled: true } }))?.enabled ?? false,
  enqueue: (agentId, type) => enqueueOnce(agentId, type, {}, { maxAttempts: 1 }),
  youtubeCap,
  runnable,
};

/** Queue the refresh of every listed source that is too old. Returns the ids it queued. */
export async function refreshStale(ids: string[], now = new Date(), deps: RefreshDeps = realDeps): Promise<string[]> {
  const sources = FRESH_SOURCES.filter((s) => ids.includes(s.id) && deps.runnable(s)).filter((s) => {
    const t = lastLook.get(s.id) ?? 0;
    if (now.getTime() - t < LOOK_EVERY_MS) return false;
    lastLook.set(s.id, now.getTime());
    return true;
  });
  if (!sources.length) return [];
  const states = await deps.states(sources, now);
  const queued: string[] = [];
  for (const s of sources) {
    const st = states.get(s.id);
    if (!st) continue;
    const runCap = s.id === "youtube" ? await deps.youtubeCap() : undefined;
    if (!dueForRefresh(s, st, now, { runCap }).due) continue;
    if (!(await deps.enabled(s.agentId))) continue;
    await deps.enqueue(s.agentId, s.type);
    queued.push(s.id);
  }
  return queued;
}

/** Fire and forget from a route: the request never waits and never fails because of it. */
export function kickRefresh(ids: string[]): void {
  refreshStale(ids).catch((err) => console.error("[fresh] refresh on view:", (err as Error).message));
}

/** For a page: per source the last good fetch, a later failure (shown as "laatste poging mislukt om HH:MM"), refreshing. */
export async function freshnessView(ids?: string[], now = new Date()): Promise<Record<string, FreshInfo>> {
  const sources = FRESH_SOURCES.filter((s) => !ids || ids.includes(s.id));
  const states = await sourceStates(sources, now);
  return Object.fromEntries(sources.map((s) => [s.id, freshInfo(s, states.get(s.id)!)]));
}

/** Reset the per-process look timer (tests). */
export const resetFreshLooks = () => lastLook.clear();
