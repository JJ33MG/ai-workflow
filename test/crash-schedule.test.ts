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

  // 15 Dec review: the auto-pause on bounces and complaints is blind unless the inboxes are read by themselves.
  it("reads bounces, complaints and replies by itself at least every 30 minutes", () => {
    const inbox = SCHEDULE.find((e) => e.agentId === "crash-explainer" && e.type === "process_inbox");
    expect(inbox).toBeDefined();
    const step = Number(inbox!.cron.split(" ")[0].split("/")[1]);
    expect(step).toBeGreaterThan(0);
    expect(step).toBeLessThanOrEqual(30);
    expect(inbox!.cron.split(" ").slice(1).join(" ")).toBe("* * * *");
  });

  // 22 Dec: a steady, free source of product failure leads: a weekday PF pass after the injury search, before the PF drafts.
  it("looks for product failure leads every weekday night between the injury search and the PF drafts", () => {
    const at = (type: string) => SCHEDULE.find((e) => e.agentId === "crash-explainer" && e.type === type)!;
    const minutes = (c: string) => Number(c.split(" ")[1]) * 60 + Number(c.split(" ")[0]);
    const pf = at("pf_gather_osm");
    expect(pf.cron).toMatch(/ \* \* 1-5$/);
    expect(minutes(pf.cron)).toBeGreaterThan(minutes(at("gather_leads").cron));
    expect(minutes(pf.cron)).toBeLessThan(minutes(at("pf_draft_emails").cron));
    expect(SCHEDULE.filter((e) => e.cron === pf.cron)).toHaveLength(1);
  });
});
