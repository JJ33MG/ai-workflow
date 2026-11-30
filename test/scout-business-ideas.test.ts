import { describe, expect, it } from "vitest";
import { SCHEDULE } from "../src/scheduler.js";
import { DAILY_FOCUS, asNewBusiness } from "../src/agents/scout.js";

describe("Scout: from 30 Nov only new business ideas, every day (Jarne)", () => {
  it("runs every morning at 08:00, and the weekly Brain review no longer sends ideas", () => {
    const scout = SCHEDULE.filter((s) => s.agentId === "scout");
    expect(scout.map((s) => [s.type, s.cron])).toEqual([["daily_ideas", "0 8 * * *"]]);
  });

  it("files every daily idea as a new business, whatever kind the model picked", () => {
    expect(asNewBusiness({ kind: "grow", title: "x" })).toEqual({ kind: "new_business", title: "x" });
    expect(asNewBusiness({ kind: "brain", title: "y" }).kind).toBe("new_business");
  });

  it("asks for three different businesses that have nothing to do with what already runs", () => {
    expect(DAILY_FOCUS).toMatch(/three new businesses/i);
    expect(DAILY_FOCUS).toMatch(/nothing to do with/i);
    expect(DAILY_FOCUS).not.toMatch(/OPTIMIZE/);
  });
});
