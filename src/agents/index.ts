import { db } from "../db.js";
import { ceoAgent } from "./ceo.js";
import { copyTradeAgent } from "./copytrade.js";
import { debugAgent } from "./debug.js";
import { etsyDigitalAgent } from "./etsyDigital.js";
import { etsyPodAgent } from "./etsyPod.js";
import { kdpColoringAgent } from "./kdpColoring.js";
import { marketingAgent } from "./marketing.js";
import { routifyAgent } from "./routify.js";
import { investAgent } from "./invest.js";
import { scoutAgent } from "./scout.js";
import { clippingAgent } from "./clipping.js";
import { learnerAgent } from "./learner.js";
import type { AgentDefinition } from "./types.js";

export const agents = new Map<string, AgentDefinition>(
  [ceoAgent, etsyPodAgent, etsyDigitalAgent, kdpColoringAgent, marketingAgent, routifyAgent, scoutAgent, copyTradeAgent, learnerAgent, investAgent, clippingAgent, debugAgent].map((a) => [a.id, a]),
);

/** Make sure every registered agent has a row (logs and costs reference it). */
export async function syncAgents(): Promise<void> {
  for (const a of agents.values()) {
    await db.agent.upsert({
      where: { id: a.id },
      create: { id: a.id, name: a.name, phase: a.phase },
      update: { name: a.name, phase: a.phase },
    });
  }
}
