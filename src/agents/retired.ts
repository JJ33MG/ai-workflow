import type { AgentDefinition } from "./types.js";

// Agents that were stopped (Jarne, 12 Dec: eBay dropped). Their rows stay for old logs and costs, but they are no
// longer listed in the briefing or on the dashboard. 2 Jan: the investment radar and the robo-investor, replaced by `belegger`.
export const RETIRED_AGENTS = new Set(["ebay", "invest", "robo"]);

/**
 * Agents whose code moved to archive/ (16 Dec) because their business is stopped. They keep their id, name and
 * business here, without any task, so their history (costs, logs, the paused row on the dashboard) still counts for
 * that business. A task that is still queued for one is skipped by the business gate. To bring one back: move its file
 * back from archive/ and register it in agents/index.ts instead of this entry (archive/README.md).
 */
export const ARCHIVED_AGENTS: AgentDefinition[] = [
  {
    // archive/src/agents/etsyDigital.ts: digital downloads for the Etsy shop (stopped 15 Dec).
    id: "etsy-digital",
    name: "Download-agent",
    phase: 1,
    businessId: "etsy-pod",
    description: "Maakte digitale downloads voor de Etsy-winkel (gestopt 15 dec; de code staat in archive/).",
    dependsOn: [],
    handlers: {},
    taskInfo: {},
    chatTasks: [],
  },
];
