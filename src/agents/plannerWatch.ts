// Planner watch (Jarne, 24 Dec: "dit mag echt niet nog eens gebeuren"): task routify:planner_watch, every 5 minutes and
// right after every RoamGem stats sync. Reads RoamGem's `planner` block (setting routify.stats) and the Brain's own
// Claude errors, runs the pure rules of lib/plannerWatch.ts, and acts: one urgent() per incident, the RoamGem ads paused
// through the normal routify:ads_pause task with reason "planner down: credit", and after recovery the ads back on
// (routify:ads_start, which re-reads and verifies) only when this rule paused them. Also the early credit warning.
// No Claude call anywhere here: it must work exactly when the credit is gone. Safe to re-run (all state in settings).
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { toEurCents } from "../lib/money.js";
import { toDigest, urgent } from "../lib/notify.js";
import { enqueueOnce } from "../lib/tasks.js";
import { ADS_SETUP_KEY } from "../lib/roamgemAdsPlan.js";
import { LEAD_SETUP_KEY, type LeadSetup, leadRunning } from "../lib/roamgemLead.js";
import {
  PAUSE_REASON, ANTHROPIC_CREDIT_KEY, CREDIT_WARN_KEY, PLANNER_INCIDENT_KEY,
  creditEstimate, creditWarnText, planIncident, plannerChecks, shouldWarnCredit,
  type AdsState, type CreditEstimate, type CreditSetting, type Incident, type RoamgemPlanner,
} from "../lib/plannerWatch.js";
import type { HealthCheck } from "../lib/health.js";
import type { TaskContext } from "./types.js";

interface StatsWithPlanner { generatedAt?: string; planner?: RoamgemPlanner }

export interface WatchDeps {
  now: Date;
  getSetting: <T>(key: string) => Promise<T | null>;
  setSetting: (key: string, value: unknown) => Promise<void>;
  /** The Brain's latest credit error (log line) and latest successful Claude call (recorded cost). */
  brainSignals: () => Promise<{ creditErrorAt: Date | null; lastOkAt: Date | null }>;
  /** The Brain's Claude spend in EUR cents since a moment. */
  brainSpendSince: (since: Date) => Promise<number>;
  urgent: (text: string) => Promise<void>;
  digest: (line: string) => Promise<void>;
  enqueue: (type: string, payload: Record<string, unknown>) => Promise<void>;
}

export async function brainClaudeSignals(): Promise<{ creditErrorAt: Date | null; lastOkAt: Date | null }> {
  const [err, ok] = await Promise.all([
    db.log.findFirst({ where: { message: { contains: "credit balance is too low" } }, orderBy: { createdAt: "desc" }, select: { createdAt: true } }),
    db.cost.findFirst({ where: { category: "claude_api" }, orderBy: { occurredAt: "desc" }, select: { occurredAt: true } }),
  ]);
  return { creditErrorAt: err?.createdAt ?? null, lastOkAt: ok?.occurredAt ?? null };
}

export async function brainClaudeSpendSince(since: Date): Promise<number> {
  const rows = await db.cost.groupBy({ by: ["currency"], where: { category: "claude_api", occurredAt: { gte: since } }, _sum: { amountCents: true } });
  return rows.reduce((s, r) => s + toEurCents(r._sum.amountCents ?? 0, r.currency), 0);
}

export const realWatchDeps = (): WatchDeps => ({
  now: new Date(),
  getSetting,
  setSetting: async (k, v) => void (await setSetting(k, v)),
  brainSignals: brainClaudeSignals,
  brainSpendSince: brainClaudeSpendSince,
  urgent: (text) => urgent(text, { kind: "planner_credit" }),
  digest: (line) => toDigest("roamgem", line, { kind: "planner_watch", key: "planner-watch" }),
  enqueue: async (type, payload) => void (await enqueueOnce("routify", type, payload, { maxAttempts: type === "ads_start" ? 4 : 3 })),
});

async function estimateWith(deps: WatchDeps, roamgem: RoamgemPlanner | null): Promise<CreditEstimate | null> {
  const setting = await deps.getSetting<CreditSetting>(ANTHROPIC_CREDIT_KEY);
  if (!setting) return null;
  const [since, week] = await Promise.all([deps.brainSpendSince(new Date(setting.setAt)), deps.brainSpendSince(new Date(deps.now.getTime() - 7 * 86_400_000))]);
  return creditEstimate({ setting, now: deps.now, brainSinceEurCents: since, brain7dEurCents: week, roamgem, usdToEur: config.budget.usdToEur });
}

export async function runPlannerWatch(ctx: Pick<TaskContext, "log" | "taskId">, deps: WatchDeps = realWatchDeps()) {
  const stats = await deps.getSetting<StatsWithPlanner>("routify.stats");
  const roamgem = stats?.planner ?? null;
  const brain = await deps.brainSignals();
  const prev = await deps.getSetting<Incident>(PLANNER_INCIDENT_KEY);
  // 31 Dec: of the two campaigns, the one that runs (or that this rule paused) is the one to pause and resume.
  const lead = await deps.getSetting<LeadSetup>(LEAD_SETUP_KEY);
  const onLead = leadRunning(lead) || (lead?.status === "paused" && lead.note === PAUSE_REASON);
  const setup = onLead ? { status: lead!.status, note: lead!.note } : await deps.getSetting<AdsState>(ADS_SETUP_KEY);
  const ads = setup ? { status: setup.status, note: setup.note } : null;
  const { next, actions } = planIncident(prev, {
    now: deps.now, roamgem, roamgemAt: stats?.generatedAt ? new Date(stats.generatedAt) : null,
    brainCreditErrorAt: brain.creditErrorAt, brainLastOkAt: brain.lastOkAt,
  }, ads);
  // State first: a crash after this never sends the urgent twice (the next run sees "down" already).
  await deps.setSetting(PLANNER_INCIDENT_KEY, next);
  for (const a of actions) {
    if (a.kind === "urgent") {
      await ctx.log.error(`Planner-storing: ${a.text.split("\n")[0]}`, undefined, ctx.taskId);
      await deps.urgent(a.text).catch((err) => ctx.log.warn(`Planner-storing: Telegram niet gelukt (${(err as Error).message.slice(0, 160)})`, undefined, ctx.taskId));
    } else if (a.kind === "pause_ads") {
      await deps.enqueue("ads_pause", { reason: a.reason });
      await ctx.log.warn(`RoamGem-reclame wordt gepauzeerd: ${a.reason}`, undefined, ctx.taskId);
    } else if (a.kind === "resume_ads") {
      await (onLead ? deps.enqueue("ads_lead_resume", {}) : deps.enqueue("ads_start", { requestedAt: deps.now.toISOString(), by: "planner_watch" }));
      await ctx.log.info("RoamGem-reclame wordt weer aangezet: de planner werkt weer (alleen omdat deze regel ze pauzeerde)", undefined, ctx.taskId);
    } else if (a.kind === "digest") {
      await ctx.log.info(a.text, undefined, ctx.taskId);
      await deps.digest(a.text).catch(() => undefined);
    }
  }

  // Early warning: once per set balance, when the estimate covers fewer than 3 days.
  const estimate = await estimateWith(deps, roamgem);
  const warned = await deps.getSetting<{ setAt: string; at: string }>(CREDIT_WARN_KEY);
  if (estimate && shouldWarnCredit(estimate, warned)) {
    await deps.setSetting(CREDIT_WARN_KEY, { setAt: estimate.setAt, at: deps.now.toISOString() });
    await ctx.log.warn(`Anthropic-tegoed bijna op: geschat €${estimate.remainingEur.toFixed(2)} over`, undefined, ctx.taskId);
    await deps.urgent(creditWarnText(estimate)).catch(() => undefined);
  }
  return { status: next.status, actions: actions.map((a) => a.kind), estimate };
}

export interface PlannerWatchView {
  incident: Incident | null;
  planner: RoamgemPlanner | null;
  statsAt: string | null;
  credit: CreditSetting | null;
  estimate: CreditEstimate | null;
  checks: HealthCheck[];
}

/** For the RoamGem page, Systemen and GET /api/anthropic/credit. */
export async function plannerWatchView(deps: WatchDeps = realWatchDeps()): Promise<PlannerWatchView> {
  const stats = await deps.getSetting<StatsWithPlanner>("routify.stats");
  const roamgem = stats?.planner ?? null;
  const [incident, credit, estimate] = await Promise.all([
    deps.getSetting<Incident>(PLANNER_INCIDENT_KEY),
    deps.getSetting<CreditSetting>(ANTHROPIC_CREDIT_KEY),
    estimateWith(deps, roamgem),
  ]);
  const statsAt = stats?.generatedAt ?? null;
  return { incident, planner: roamgem, statsAt, credit, estimate, checks: plannerChecks({ incident, roamgem, roamgemAt: statsAt ? new Date(statsAt) : null, estimate, now: deps.now }) };
}

/** POST /api/anthropic/credit: the balance after a top-up (EUR). A new balance re-arms the low-credit warning. */
export function parseCreditBody(b: unknown, now = new Date()): CreditSetting | { error: string } {
  const o = (b ?? {}) as { balanceEur?: unknown; note?: unknown };
  const n = typeof o.balanceEur === "string" ? Number(o.balanceEur.replace(",", ".")) : o.balanceEur;
  if (typeof n !== "number" || !Number.isFinite(n) || n < 0 || n > 100_000) return { error: "balanceEur moet een bedrag tussen 0 en 100000 zijn" };
  return { balanceEur: Math.round(n * 100) / 100, setAt: now.toISOString(), ...(typeof o.note === "string" && o.note.trim() ? { note: o.note.trim().slice(0, 200) } : {}) };
}
