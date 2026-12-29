// The nightly PlotFlight finder: on a free minute, in the long lane, never started from the chat (it costs money).
import { describe, expect, it } from "vitest";
import { plotflightAgent } from "../src/agents/plotflight.js";
import { LONG_LANE, taskTimeoutMs } from "../src/lib/tasks.js";
import { SCHEDULE } from "../src/scheduler.js";
import { clashes } from "./scheduleHelper.js";

describe("PlotFlight finder: schedule", () => {
  const e = SCHEDULE.find((x) => x.agentId === "plotflight" && x.type === "find_prospects");
  it("runs on weekday nights, on a minute no other job starts in, before Crash Explainer's search", () => {
    expect(e?.cron).toBe("23 1 * * 1-5");
    expect(clashes(e!, SCHEDULE)).toEqual([]);
  });
  it("runs beside the short jobs, once, and never from the chat", () => {
    expect(LONG_LANE.has("plotflight:find_prospects")).toBe(true);
    expect(taskTimeoutMs("plotflight", "find_prospects")).toBe(60 * 60_000);
    expect(plotflightAgent.maxAttempts?.find_prospects).toBe(1);
    expect(plotflightAgent.chatTasks).not.toContain("find_prospects");
    expect(plotflightAgent.taskInfo?.find_prospects).toBeTruthy();
  });
});
