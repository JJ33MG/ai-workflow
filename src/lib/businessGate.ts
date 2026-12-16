// What may still run once Jarne stopped or parked a business (15 Dec, pitch "Opruimen"; status in src/businesses.ts).
// One gate for the scheduler, the worker and chat, so a restart, a stray enqueue or a chat request cannot bring a
// stopped business back. Nothing here deletes data or touches a shop: it only pauses agents and skips tasks.
import type { AgentDefinition } from "../agents/types.js";
import { businessById, isActiveBusiness, statusLine } from "../businesses.js";
import { db } from "../db.js";

/**
 * Tasks of company-wide agents that only serve one business (found in the code, 15 Dec). They are skipped while that
 * business is not active; the agent's other tasks keep working for the other businesses.
 * - seo_rewrite_all: rewrites Etsy titles and tags.
 * - meta_posts: the shop's posts on Facebook and Instagram (All You Can Wish).
 * - pinterest_pins: pins the shop's Etsy listings.
 * Since 16 Dec these three are archived (archive/src/agents/marketing.ts); the entries stay so a task still queued for
 * one is closed as skipped instead of failing for want of a handler.
 * The marketing review, its plays and their measuring skip stopped businesses themselves
 * (lib/marketing.ts marketedBusinesses, agents/marketing.ts), and AI visibility drops the shop's questions.
 */
export const SINGLE_BUSINESS_TASKS: Record<string, string> = {
  "marketing:seo_rewrite_all": "etsy-pod",
  "marketing:meta_posts": "etsy-pod",
  "marketing:pinterest_pins": "etsy-pod",
};

/** The business a task works for: the single business above, else the agent's own (null = company-wide). */
export function taskBusiness(agent: Pick<AgentDefinition, "id" | "businessId"> | undefined, agentId: string, type: string): string | null {
  return SINGLE_BUSINESS_TASKS[`${agentId}:${type}`] ?? agent?.businessId ?? null;
}

/** Null when the task may run; otherwise why not (Dutch, for logs and chat). */
export function blockedReason(agent: Pick<AgentDefinition, "id" | "businessId"> | undefined, agentId: string, type: string): string | null {
  const businessId = taskBusiness(agent, agentId, type);
  if (isActiveBusiness(businessId)) return null;
  const b = businessById(businessId)!;
  if (b.keepRunning?.includes(`${agentId}:${type}`)) return null;
  return `${b.name}: ${statusLine(b)}`;
}

/** Registered agents whose own business is stopped or parked. */
export function inactiveAgentIds(agents: Iterable<Pick<AgentDefinition, "id" | "businessId">>): string[] {
  return [...agents].filter((a) => a.businessId && !isActiveBusiness(a.businessId)).map((a) => a.id);
}

/**
 * At startup (idempotent): agents of a stopped or parked business are paused (enabled=false), and their waiting or
 * failed tasks that may not run any more are dismissed, so they neither run nor show up as problems. Rows and history
 * stay. Returns what changed.
 */
export async function pauseInactiveAgents(agents: Map<string, AgentDefinition>): Promise<{ paused: string[]; dismissed: number }> {
  const ids = inactiveAgentIds(agents.values());
  const paused: string[] = [];
  if (ids.length) {
    const on = await db.agent.findMany({ where: { id: { in: ids }, enabled: true }, select: { id: true } });
    if (on.length) {
      await db.agent.updateMany({ where: { id: { in: on.map((a) => a.id) } }, data: { enabled: false } });
      paused.push(...on.map((a) => a.id));
    }
  }
  const open = await db.task.findMany({
    where: { status: { in: ["pending", "failed", "escalated"] } },
    select: { id: true, agentId: true, type: true },
  });
  const blocked = open.filter((t) => blockedReason(agents.get(t.agentId), t.agentId, t.type));
  if (blocked.length) {
    await db.task.updateMany({
      where: { id: { in: blocked.map((t) => t.id) } },
      data: { status: "dismissed", finishedAt: new Date() },
    });
  }
  return { paused, dismissed: blocked.length };
}
