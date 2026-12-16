// Review fixes (16 Dec): a deploy never runs a pay-per-try task twice, a hanging handler times out, short ticks have
// their own lane, and old done tasks and info logs are cleaned up at night.
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("task queue (database)", async () => {
  const { db } = await import("../src/db.js");
  const { agents, syncAgents } = await import("../src/agents/index.js");
  const { enqueue, requeueInterrupted, runPendingTasks, isFastLane, taskTimeoutMs, pruneOld } = await import("../src/lib/tasks.js");
  const AGENT = "routify";

  beforeAll(syncAgents);
  beforeEach(async () => {
    await db.task.deleteMany({ where: { agentId: AGENT } });
    await db.log.deleteMany({ where: { agentId: AGENT } });
  });

  const withHandlers = (handlers: Record<string, () => Promise<unknown>>) => {
    const map = new Map(agents);
    map.set(AGENT, { ...agents.get(AGENT)!, handlers });
    return map;
  };

  it("a task that may only be tried once is marked failed after a deploy, not run again", async () => {
    const once = await db.task.create({ data: { agentId: AGENT, type: "upload", status: "running", attempts: 1, maxAttempts: 1 } });
    const twice = await db.task.create({ data: { agentId: AGENT, type: "sync", status: "running", attempts: 1, maxAttempts: 3 } });
    expect(await requeueInterrupted()).toEqual({ requeued: 1, failed: 1 });
    expect(await db.task.findUniqueOrThrow({ where: { id: once.id } })).toMatchObject({ status: "failed", error: "onderbroken door een deploy" });
    expect(await db.task.findUniqueOrThrow({ where: { id: twice.id } })).toMatchObject({ status: "pending", attempts: 0 });
  });

  it("a short scheduled tick cut off by a deploy is dropped quietly: the next tick takes over, nothing to show Jarne", async () => {
    const tick = await db.task.create({ data: { agentId: "copytrade", type: "hl_poll", status: "running", attempts: 1, maxAttempts: 1 } });
    try {
      expect(await requeueInterrupted()).toEqual({ requeued: 0, failed: 0 });
      expect(await db.task.findUniqueOrThrow({ where: { id: tick.id } })).toMatchObject({ status: "dismissed" });
    } finally {
      await db.task.delete({ where: { id: tick.id } });
    }
  });

  it("a hanging handler fails at its timeout, and its late finish does not overwrite that", async () => {
    let finishLate!: () => void;
    const map = withHandlers({ hang: () => new Promise<void>((r) => { finishLate = r; }) });
    const t = await enqueue(AGENT, "hang", {}, { maxAttempts: 1 });
    await runPendingTasks(map, 10, "all", { timeoutMs: 50 });
    const after = await db.task.findUniqueOrThrow({ where: { id: t.id } });
    expect(after.status).toBe("failed");
    expect(after.error).toMatch(/Time-out/);
    finishLate();
    await new Promise((r) => setTimeout(r, 50));
    expect((await db.task.findUniqueOrThrow({ where: { id: t.id } })).status).toBe("failed");
  });

  it("short ticks run in their own lane and never wait behind a long job", async () => {
    expect(isFastLane("ceo", "telegram_tick")).toBe(true);
    expect(isFastLane("crash-explainer", "send_tick")).toBe(true);
    expect(isFastLane("crash-explainer", "process_inbox")).toBe(true);
    expect(isFastLane("marketing", "video_autopost")).toBe(true);
    expect(isFastLane("crash-explainer", "gather_leads")).toBe(false);
    expect(taskTimeoutMs("marketing", "seo_rewrite_all")).toBe(15 * 60_000);
    expect(taskTimeoutMs("crash-explainer", "gather_leads")).toBeGreaterThan(15 * 60_000);
    expect(taskTimeoutMs("clipping", "clip_make")).toBeGreaterThan(15 * 60_000);

    const ran: string[] = [];
    const map = new Map(agents);
    map.set("ceo", { ...agents.get("ceo")!, handlers: { telegram_tick: async () => { ran.push("tick"); } } });
    map.set(AGENT, { ...agents.get(AGENT)!, handlers: { long: async () => { ran.push("long"); } } });
    await db.task.deleteMany({ where: { agentId: "ceo", type: "telegram_tick" } });
    const long = await enqueue(AGENT, "long");
    const tick = await enqueue("ceo", "telegram_tick");
    expect(await runPendingTasks(map, 10, "fast")).toBe(1);
    expect(ran).toEqual(["tick"]);
    expect((await db.task.findUniqueOrThrow({ where: { id: long.id } })).status).toBe("pending");
    expect(await runPendingTasks(map, 10, "slow")).toBe(1);
    expect(ran).toEqual(["tick", "long"]);
    await db.task.deleteMany({ where: { id: tick.id } });
  });

  it("deletes done tasks older than 30 days and info logs older than 60, keeping errors and each job's last run", async () => {
    const old = new Date(Date.now() - 40 * 86_400_000);
    const veryOld = new Date(Date.now() - 70 * 86_400_000);
    const mk = (type: string, finishedAt: Date, status = "done") => db.task.create({ data: { agentId: AGENT, type, status, finishedAt } });
    const gone = await mk("sync_stats", veryOld);
    const lastOfJob = await mk("sync_stats", old);
    const monthly = await mk("community_prize", veryOld);
    const failed = await mk("sync_stats", veryOld, "escalated");
    const fresh = await mk("video_plans", new Date());
    const info = await db.log.create({ data: { agentId: AGENT, level: "info", message: "old", createdAt: veryOld } });
    const warn = await db.log.create({ data: { agentId: AGENT, level: "warn", message: "old warn", createdAt: veryOld } });
    const err = await db.log.create({ data: { agentId: AGENT, level: "error", message: "old error", createdAt: veryOld } });
    const recentInfo = await db.log.create({ data: { agentId: AGENT, level: "info", message: "recent", createdAt: old } });

    const r = await pruneOld();
    expect(r.tasks).toBeGreaterThanOrEqual(1);
    const ids = new Set((await db.task.findMany({ where: { agentId: AGENT } })).map((t) => t.id));
    expect(ids.has(gone.id)).toBe(false);
    for (const keep of [lastOfJob, monthly, failed, fresh]) expect(ids.has(keep.id)).toBe(true);
    const logs = new Set((await db.log.findMany({ where: { agentId: AGENT } })).map((l) => l.id));
    expect(logs.has(info.id)).toBe(false);
    for (const keep of [warn, err, recentInfo]) expect(logs.has(keep.id)).toBe(true);
  });
});

describe("retention job and the debug agent's stuck check", async () => {
  const { agents } = await import("../src/agents/index.js");
  const { SCHEDULE } = await import("../src/scheduler.js");
  const { clashes, nightTimes } = await import("./scheduleHelper.js");
  const { isStuck } = await import("../src/agents/debug.js");

  it("runs once a night between 02:00 and 05:30 without clashing, never from chat", () => {
    const mine = SCHEDULE.filter((s) => s.agentId === "debug" && s.type === "retention");
    expect(mine).toHaveLength(1);
    expect(nightTimes(mine[0].cron), mine[0].cron).toBe(true);
    expect(clashes(mine[0], SCHEDULE)).toEqual([]);
    expect(agents.get("debug")?.handlers.retention).toBeTypeOf("function");
    expect(agents.get("debug")?.chatTasks).not.toContain("retention");
  });

  it("a long job inside its own timeout is not called stuck; past it (plus a margin) it is", () => {
    const now = Date.now();
    const ago = (min: number) => new Date(now - min * 60_000);
    expect(isStuck({ agentId: "crash-explainer", type: "gather_leads", updatedAt: ago(60) }, now)).toBe(false);
    expect(isStuck({ agentId: "crash-explainer", type: "gather_leads", updatedAt: ago(200) }, now)).toBe(true);
    expect(isStuck({ agentId: "marketing", type: "seo_rewrite_all", updatedAt: ago(25) }, now)).toBe(false);
    expect(isStuck({ agentId: "marketing", type: "seo_rewrite_all", updatedAt: ago(31) }, now)).toBe(true);
  });
});
