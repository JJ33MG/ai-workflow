import { describe, expect, it } from "vitest";
import { SCHEDULE } from "../src/scheduler.js";

// 15 Dec: sending goes live; without a nightly lead search and drafting round the warm-up queue would run dry.
describe("Crash Explainer schedule", () => {
  it("searches leads and writes drafts every weekday night, before the US working day", () => {
    const leads = SCHEDULE.find((e) => e.agentId === "crash-explainer" && e.type === "gather_leads");
    const drafts = SCHEDULE.find((e) => e.agentId === "crash-explainer" && e.type === "draft_emails");
    expect(leads?.cron).toMatch(/ \* \* 1-5$/);
    expect(drafts?.cron).toMatch(/ \* \* 1-5$/);
    expect(Number(drafts!.cron.split(" ")[1])).toBeGreaterThanOrEqual(Number(leads!.cron.split(" ")[1]));
  });
});
