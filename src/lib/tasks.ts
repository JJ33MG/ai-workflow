import type { AgentDefinition } from "../agents/types.js";
import { db } from "../db.js";
import { blockedReason } from "./businessGate.js";
import { agentLogger } from "./logger.js";

export async function enqueue(
  agentId: string,
  type: string,
  payload: Record<string, unknown> = {},
  opts: { runAfter?: Date; maxAttempts?: number } = {},
) {
  return db.task.create({
    data: { agentId, type, payload: payload as object, runAfter: opts.runAfter, maxAttempts: opts.maxAttempts },
  });
}

/** Enqueue unless the same job is already waiting or running (used by cron). */
export async function enqueueOnce(agentId: string, type: string, payload: Record<string, unknown> = {}, opts: { maxAttempts?: number } = {}) {
  const existing = await db.task.findFirst({
    where: { agentId, type, status: { in: ["pending", "running"] } },
  });
  return existing ?? enqueue(agentId, type, payload, opts);
}

/**
 * On startup nothing can be running yet: a task still marked running was cut off by the restart (usually a deploy).
 * It goes back in the queue without counting the interrupted try, except a task that may be tried only once (it costs
 * money or acts outside each try, review 16 Dec): that one is marked failed, so it never runs a second time by itself.
 */
/**
 * Short read-only ticks the scheduler starts again within minutes. One cut off by a deploy is dropped quietly (Jarne,
 * 16 Dec: they filled "Wat misging" after every deploy); the next tick does the same work. Nothing here spends, posts
 * or sends.
 */
export const SCHEDULED_TICKS = new Set([
  "copytrade:hl_poll",
  "copytrade:wallet_poll",
  "learner:sources_fast",
  "learner:sources_news",
  "learner:sources_social",
  "learner:sources_x",
  "learner:paper_mark",
  // Fresh on every refresh (23 Dec): read-only number refreshes; the next round (10/30 minutes or a view) does the same.
  "routify:sync_stats",
  "routify:ads_read",
  // Reads followers and views only; the next round (2 hours, or a look at the page) does the same (30 Dec).
  "marketing:social_stats",
  // The next tick, 20 minutes later, goes on (31 Dec, lib/steady.ts).
  "researcher:improve_round",
  "barrier:barrier_round",
  "vastgoed:learn_round",
  "belegger:learn_round",
]);
const tickPairs = () => [...SCHEDULED_TICKS].map((k) => { const [agentId, type] = k.split(":"); return { agentId, type }; });

export async function requeueInterrupted(): Promise<{ requeued: number; failed: number }> {
  await db.task.updateMany({
    where: { status: "running", OR: tickPairs() },
    data: { status: "dismissed", error: "onderbroken door een deploy; de volgende ronde neemt het over" },
  });
  const failed = await db.task.updateMany({
    where: { status: "running", maxAttempts: { lte: 1 } },
    data: { status: "failed", error: "onderbroken door een deploy" },
  });
  const res = await db.task.updateMany({
    where: { status: "running", attempts: { gt: 0 } },
    data: { status: "pending", attempts: { decrement: 1 }, runAfter: new Date() },
  });
  return { requeued: res.count, failed: failed.count };
}

// Review (16 Dec): one serial worker with no timeout let a hanging job stop everything. Every handler now races a
// timeout, and short ticks (under a minute by design) run in a lane of their own.
export const DEFAULT_TIMEOUT_MIN = 15;
const FAST_TIMEOUT_MIN = 5;
/** Known long jobs (minutes); everything else gets DEFAULT_TIMEOUT_MIN. */
export const TASK_TIMEOUT_MIN: Record<string, number> = {
  "clipping:clip_make": 90,
  "clipping:clip_make_ig": 90,
  "clipping:clip_prefetch": 60,
  "crash-explainer:gather_leads": 150,
  "crash-explainer:gather_sites": 180,
  "crash-explainer:pf_gather_sites": 120,
  "crash-explainer:pf_gather_osm": 120,
  "datawinkel:store_snapshot": 60,
  "marketing:youtube_upload": 30,
  "marketing:video_publish": 30,
  "plotflight:find_prospects": 60,
  "scout:idea_until": 120,
  "researcher:improve_round": 25,
  "researcher:research": 25,
  "vastgoed:learn_round": 25,
  "belegger:learn_round": 30,
  "belegger:companies": 30,
  "belegger:market_refresh": 20,
  "belegger:month_report": 25,
};
/** 23 Dec: long crawls and renders (an hour or more) run in a lane of their own, so a 2.5-hour lead crawl never holds up
 * the number refreshes or anything else in the normal lane. */
export const LONG_LANE = new Set(Object.entries(TASK_TIMEOUT_MIN).filter(([, min]) => min >= 60).map(([k]) => k));
/** Always at work, in a lane of their own (31 Dec). */
export const STEADY_LANE = new Set(["researcher:improve_round", "researcher:research", "barrier:barrier_round", "vastgoed:learn_round", "belegger:learn_round"]);
/** Short ticks: never behind a long job. */
export const FAST_LANE = new Set([
  "ceo:telegram_tick",
  "crash-explainer:send_tick",
  "crash-explainer:process_inbox",
  "marketing:video_autopost",
  "copytrade:wallet_poll",
  "copytrade:hl_poll",
  "learner:paper_mark",
]);
export const isFastLane = (agentId: string, type: string) => FAST_LANE.has(`${agentId}:${type}`);
export function taskTimeoutMs(agentId: string, type: string): number {
  const key = `${agentId}:${type}`;
  return (TASK_TIMEOUT_MIN[key] ?? (FAST_LANE.has(key) ? FAST_TIMEOUT_MIN : DEFAULT_TIMEOUT_MIN)) * 60_000;
}
export type Lane = "all" | "fast" | "slow" | "long" | "steady";
const pairs = (set: Set<string>) => [...set].map((k) => { const [agentId, type] = k.split(":"); return { agentId, type }; });
const fastPairs = () => pairs(FAST_LANE);
const longPairs = () => pairs(LONG_LANE);
const steadyPairs = () => pairs(STEADY_LANE);
/** The lane a task runs in. */
export function laneOf(agentId: string, type: string): "fast" | "slow" | "long" | "steady" {
  const key = `${agentId}:${type}`;
  return FAST_LANE.has(key) ? "fast" : LONG_LANE.has(key) ? "long" : STEADY_LANE.has(key) ? "steady" : "slow";
}

/** 23 Dec: long tasks run side by side (up to `max`), each started by one tick; a tick while all slots are busy does
 * nothing. Claiming stays atomic in runPendingTasks, so two slots never take the same task. */
export const LONG_LANE_CONCURRENCY = 3;
export function longLaneTicker(runOne: () => Promise<unknown>, max = LONG_LANE_CONCURRENCY): () => void {
  let running = 0;
  return () => {
    if (running >= max) return;
    running++;
    runOne()
      .catch((err) => console.error("[worker:long] error:", err))
      .finally(() => { running--; });
  };
}

/** The task the slow lane is on right now (read by the health check: a long task is not a stopped worker). */
export const currentTask: { since: Date | null; label: string | null } = { since: null, label: null };

export async function runPendingTasks(agents: Map<string, AgentDefinition>, limit = 10, lane: Lane = "all", o: { timeoutMs?: number } = {}): Promise<number> {
  const laneWhere = lane === "fast" ? { OR: fastPairs() } : lane === "long" ? { OR: longPairs() } : lane === "steady" ? { OR: steadyPairs() } : lane === "slow" ? { NOT: { OR: [...fastPairs(), ...longPairs(), ...steadyPairs()] } } : {};
  const due = await db.task.findMany({
    where: { status: "pending", runAfter: { lte: new Date() }, ...laneWhere },
    orderBy: { runAfter: "asc" },
    take: limit,
  });
  let ran = 0;
  for (const task of due) {
    // Claim atomically so two workers never run the same task.
    const claimed = await db.task.updateMany({
      where: { id: task.id, status: "pending" },
      data: { status: "running", attempts: { increment: 1 } },
    });
    if (claimed.count !== 1) continue;
    const track = lane === "slow" || lane === "all";
    if (track) {
      currentTask.since = new Date();
      currentTask.label = `${task.agentId}:${task.type}`;
    }
    try {
      await runTask(agents, task.id, task.agentId, task.type, task.payload as Record<string, unknown>, o.timeoutMs ?? taskTimeoutMs(task.agentId, task.type));
    } finally {
      if (track) {
        currentTask.since = null;
        currentTask.label = null;
      }
    }
    ran++;
  }
  return ran;
}

async function runTask(
  agents: Map<string, AgentDefinition>,
  taskId: string,
  agentId: string,
  type: string,
  payload: Record<string, unknown>,
  timeoutMs: number,
) {
  const log = agentLogger(agentId);
  const agent = agents.get(agentId);
  const handler = agent?.handlers[type];
  // Jarne stopped or parked its business (15 Dec): a task that still got queued (chat, a button, an approval, another
  // agent) is closed without running, also when its code is archived (16 Dec: no handler any more). Nothing outside is touched.
  const blocked = blockedReason(agent, agentId, type);
  if (blocked) {
    await db.task.update({ where: { id: taskId }, data: { status: "done", result: { skipped: blocked }, error: null, finishedAt: new Date() } });
    await log.info(`${type} overgeslagen: ${blocked}`, undefined, taskId);
    return;
  }
  if (!handler) {
    await db.task.update({
      where: { id: taskId },
      data: { status: "escalated", error: `No handler for ${agentId}:${type}`, finishedAt: new Date() },
    });
    await log.error(`No handler for task type "${type}"`, undefined, taskId);
    return;
  }

  await db.agent.update({ where: { id: agentId }, data: { status: "running" } });
  const ctrl = new AbortController();
  let timer: NodeJS.Timeout | undefined;
  try {
    const run = handler(payload, { taskId, log, signal: ctrl.signal });
    run.catch(() => undefined); // after a timeout its late failure has nowhere to go
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        ctrl.abort();
        reject(new Error(`Time-out na ${Math.round(timeoutMs / 6000) / 10} min (de taak kan op de achtergrond nog doorlopen)`));
      }, timeoutMs);
    });
    const result = await Promise.race([run, timeout]);
    // Only while still running: a task already failed (timeout, debug agent) is not turned back into done.
    await db.task.updateMany({
      where: { id: taskId, status: "running" },
      data: { status: "done", result: toJson(result), error: null, finishedAt: new Date() },
    });
    await db.agent.update({
      where: { id: agentId },
      data: { status: "idle", lastRunAt: new Date(), lastError: null },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await db.task.updateMany({ where: { id: taskId, status: "running" }, data: { status: "failed", error: message } });
    await db.agent.update({
      where: { id: agentId },
      data: { status: "error", lastRunAt: new Date(), lastError: message },
    });
    await log.error(`Task ${type} failed: ${message}`, err, taskId);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Retention (review, 16 Dec; nightly debug:retention): done tasks older than 30 days and info logs older than 60 days.
 * Kept: every failed/escalated task, warnings and errors, and the last done run of each job (the dashboard reads it
 * for "last success" and staleness, also of monthly jobs). Every other reader of tasks and logs looks back at most
 * 30 days (dashboard 14 days, briefing 24 hours, learner feed 7 days).
 */
export async function pruneOld(now = new Date()): Promise<{ tasks: number; logs: number }> {
  const taskCutoff = new Date(now.getTime() - 30 * 86_400_000);
  const logCutoff = new Date(now.getTime() - 60 * 86_400_000);
  const tasks = await db.$executeRaw`
    DELETE FROM "Task" t
    WHERE t."status" = 'done' AND COALESCE(t."finishedAt", t."updatedAt") < ${taskCutoff}
      AND EXISTS (
        SELECT 1 FROM "Task" n
        WHERE n."agentId" = t."agentId" AND n."type" = t."type" AND n."status" = 'done'
          AND (COALESCE(n."finishedAt", n."updatedAt"), n."id") > (COALESCE(t."finishedAt", t."updatedAt"), t."id")
      )`;
  const logs = await db.log.deleteMany({ where: { level: "info", createdAt: { lt: logCutoff } } });
  return { tasks, logs: logs.count };
}

function toJson(value: unknown) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}
