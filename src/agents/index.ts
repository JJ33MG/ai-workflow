import { db } from "../db.js";
import { pauseInactiveAgents } from "../lib/businessGate.js";
import { ceoAgent } from "./ceo.js";
import { copyTradeAgent } from "./copytrade.js";
import { debugAgent } from "./debug.js";
import { etsyPodAgent } from "./etsyPod.js";
import { kdpColoringAgent } from "./kdpColoring.js";
import { marketingAgent } from "./marketing.js";
import { routifyAgent } from "./routify.js";
import { investAgent } from "./invest.js";
import { roboAgent } from "./robo.js";
import { appScoutAgent } from "./appScout.js";
import { barrierAgent } from "./barrier.js";
import { vastgoedAgent } from "./vastgoed.js";
import { researcherAgent } from "./researcher.js";
import { scoutAgent } from "./scout.js";
import { clippingAgent } from "./clipping.js";
import { learnerAgent } from "./learner.js";
import { swingAgent } from "./swing.js";
import { crashExplainerAgent } from "./crashExplainer.js";
import { plotflightAgent } from "./plotflight.js";
import { datawinkelAgent } from "./datawinkel.js";
import { roamgemGrowthAgent } from "./roamgemGrowth.js";
import { youtubeCoachAgents } from "./youtubeCoach.js";
import { siteMarketingAgents } from "./siteMarketing.js";
import { selfImproveAgent } from "./selfImprove.js";
import { ARCHIVED_AGENTS } from "./retired.js";
import type { AgentDefinition } from "./types.js";

// ARCHIVED_AGENTS: history only (no tasks), their code is in archive/ (16 Dec); see agents/retired.ts.
export const agents = new Map<string, AgentDefinition>(
  [ceoAgent, etsyPodAgent, ...ARCHIVED_AGENTS, kdpColoringAgent, marketingAgent, routifyAgent, scoutAgent, appScoutAgent, researcherAgent, barrierAgent, vastgoedAgent, copyTradeAgent, learnerAgent, swingAgent, investAgent, roboAgent, clippingAgent, crashExplainerAgent, plotflightAgent, datawinkelAgent, roamgemGrowthAgent, ...youtubeCoachAgents, ...siteMarketingAgents, selfImproveAgent, debugAgent].map((a) => [a.id, a]),
);

/**
 * Make sure every registered agent has a row (logs and costs reference it), and that the agents of a business Jarne
 * stopped or parked stay paused (15 Dec; runs at every start, so a restart cannot bring them back).
 */
export async function syncAgents(): Promise<void> {
  for (const a of agents.values()) {
    await db.agent.upsert({
      where: { id: a.id },
      create: { id: a.id, name: a.name, phase: a.phase },
      update: { name: a.name, phase: a.phase },
    });
  }
  const r = await pauseInactiveAgents(agents);
  if (r.paused.length || r.dismissed) console.log(`Stopped/parked businesses: paused ${r.paused.join(", ") || "none"}, ${r.dismissed} open task(s) dismissed`);
}
