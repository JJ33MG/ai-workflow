import type { AgentLogger } from "../lib/logger.js";

export interface TaskContext {
  taskId?: string;
  log: AgentLogger;
  /** Aborted when the task's timeout passes (lib/tasks.ts); a handler may pass it on to fetch or stop its loop. */
  signal?: AbortSignal;
}

export type TaskHandler = (payload: Record<string, unknown>, ctx: TaskContext) => Promise<unknown>;

export interface AgentDefinition {
  id: string;
  name: string;
  phase: number;
  /** The business it works for (see src/businesses.ts); null = company-wide. */
  businessId: string | null;
  description: string;
  /** Integrations the agent needs, by health-check id (see lib/health.ts). */
  dependsOn: string[];
  handlers: Record<string, TaskHandler>;
  /** Plain-language description of each task type, keyed like `handlers`. */
  taskInfo: Record<string, string>;
  /** Tasks the agent may start itself when asked in chat. Anything that spends money is left out. */
  chatTasks: string[];
  /** Tries per task type when it differs from the default (e.g. 1 for work that costs money each try). */
  maxAttempts?: Record<string, number>;
  /**
   * Only learns and proposes (Every agent learns, 15 Dec: e.g. a YouTube coach): its runs are not the business's work, so
   * the derived status (lib/liveStatus.ts) ignores it; the business is not "running" because it learned, nor "paused"
   * because its coach is off.
   */
  learningOnly?: boolean;
}
