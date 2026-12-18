import { describe, expect, it } from "vitest";
import { SCHEDULE } from "../src/scheduler.js";
import { ABOUT_JARNE, DAILY_FOCUS, IDEA_AUDIENCE_RULE, WEEKLY_FOCUS, asNewBusiness } from "../src/agents/scout.js";

describe("Scout: from 30 Nov only new business ideas, every day (Jarne)", () => {
  // 15 Dec: the idea lab replaces the 08:00 run: research at night, the lab before breakfast, a retro on Sunday.
  it("runs the idea lab daily (research, lab) and its retro weekly; the weekly Brain review no longer sends ideas", () => {
    const scout = SCHEDULE.filter((s) => s.agentId === "scout");
    expect(scout.map((s) => [s.type, s.cron])).toEqual([["idea_research", "17 4 * * *"], ["idea_lab", "37 6 * * *"], ["idea_retro", "23 5 * * 0"], ["idea_calibrate", "53 5 * * 0"]]);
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

  // Jarne, 5 Dec: ideas must be websites/web apps like RoamGem that run themselves, never "you approach customers".
  it("asks for self-running websites like RoamGem, with paying users, found without outreach by Jarne", () => {
    expect(DAILY_FOCUS).toMatch(/websites? or web apps?/i);
    expect(DAILY_FOCUS).toMatch(/RoamGem/);
    expect(DAILY_FOCUS).toMatch(/no cold (email|outreach)/i);
    expect(DAILY_FOCUS).toMatch(/paying users/i);
  });
});

// Jarne, 15 Dec: "Waarom geef je mij ideeën over België?" Ideas are always broad and international, English-first.
describe("Scout: ideas are broad and international, English-first (Jarne, 15 Dec)", () => {
  it("states the international, English-first rule in the daily and weekly focus and in what the model is told about Jarne", () => {
    for (const text of [DAILY_FOCUS, WEEKLY_FOCUS, ABOUT_JARNE, IDEA_AUDIENCE_RULE]) {
      expect(text).toMatch(/international/i);
      expect(text).toMatch(/English/);
    }
    expect(IDEA_AUDIENCE_RULE).toMatch(/never .*Belgium/i);
  });

  it("no longer steers the model to Belgium, Flanders or one small country", () => {
    for (const text of [DAILY_FOCUS, WEEKLY_FOCUS, ABOUT_JARNE]) {
      expect(text).not.toMatch(/Belgian|startable from Prague|Flemish|Vlaams/i);
    }
  });
});
