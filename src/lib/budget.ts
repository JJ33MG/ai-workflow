import { config } from "../config.js";
import { db } from "../db.js";
import { costBusinessId } from "./costBusiness.js";
import { startOfDay, toEurCents } from "./money.js";

export class BudgetExceededError extends Error {
  constructor(spentCents: number, capCents: number) {
    super(`Daily API budget reached: spent ${Math.round(spentCents)} of ${capCents} EUR cents`);
    this.name = "BudgetExceededError";
  }
}

export async function apiSpendTodayCents(now = new Date()): Promise<number> {
  const rows = await db.cost.findMany({
    where: { category: { in: ["claude_api", "grok_api", "grok_x", "openai_api", "perplexity_api", "grok_imagine"] }, occurredAt: { gte: startOfDay(now, config.timezone) } },
    select: { amountCents: true, currency: true },
  });
  return rows.reduce((sum, r) => sum + toEurCents(r.amountCents, r.currency), 0);
}

/** Throws before a Claude call if today's API spend has hit the hard cap. */
export async function assertApiBudget(): Promise<void> {
  const spent = await apiSpendTodayCents();
  if (spent >= config.budget.dailyApiCapCents) {
    throw new BudgetExceededError(spent, config.budget.dailyApiCapCents);
  }
}

export async function recordCost(input: {
  agentId: string;
  category: string;
  amountCents: number;
  currency: string;
  note?: string;
  data?: unknown;
  /** When it was spent (default: now); a job that knows its own "now" passes it. */
  occurredAt?: Date;
  /**
   * The business it was spent for, when the caller knows it for sure (e.g. a video of one channel). Older names
   * (the-sticks, routify …) are mapped; an unknown one is stored as none. Without it the agent's business counts.
   */
  businessId?: string | null;
}): Promise<void> {
  const { businessId, ...rest } = input;
  await db.cost.create({
    data: { ...rest, data: input.data === undefined ? undefined : (input.data as object), businessId: costBusinessId(businessId) },
  });
}
