// Overleg (16 Dec), without a database: who hears whom (business and role tags, never a hand list), the settings bounds,
// the CEO's decision through the hard rules, and the schedule (night debate in 02:00-05:30 without collisions; the day
// tick only between 07:00 and 22:59, never in the quiet night).
import { describe, expect, it } from "vitest";
import { SCHEDULE } from "../src/scheduler.js";
import { ceoAgent } from "../src/agents/ceo.js";
import { DEFAULT_OVERLEG, audienceOf, gateDecision, overlegSettings, related, type CouncilMember } from "../src/lib/overleg.js";
import { clashes, expand, nightTimes } from "./scheduleHelper.js";

const m = (id: string, businessId: string | null, roles: string[]): CouncilMember => ({ id, name: id, businessId, roles });

describe("overleg relevance", () => {
  const all = [
    m("mkt-roam", "roadgem", ["marketing", "seo"]), m("mkt-crash", "crash-explainer", ["marketing", "seo"]), m("crash", "crash-explainer", ["outreach", "sales"]),
    m("yt-a", "whatif", ["youtube", "video"]), m("yt-b", "the-sticks", ["youtube", "video"]), m("clips", "clipping", ["video", "clips"]),
    m("invest", "beleggen", ["markets"]), m("learner", "copy-trade", ["markets", "trading"]), m("lone", "games", ["games"]),
    m("stopped-shop", "etsy-pod", ["marketing"]),
  ];
  it("relates agents of the same business or with a shared role tag, never itself", () => {
    expect(related(all[0], all[1])).toBe(true); // both marketing
    expect(related(all[1], all[2])).toBe(true); // same business
    expect(related(all[0], all[2])).toBe(false);
    expect(related(all[0], all[0])).toBe(false);
    expect(related(all[6], all[7])).toBe(true); // trader + radar
  });
  it("derives the audience from the metadata and leaves out a stopped business", () => {
    expect(audienceOf("mkt-roam", all)).toEqual(["mkt-crash"]); // etsy-pod is stopped (15 Dec)
    expect(audienceOf("crash", all)).toEqual(["mkt-crash"]);
    expect(audienceOf("yt-a", all).sort()).toEqual(["clips", "yt-b"]);
    expect(audienceOf("invest", all)).toEqual([]); // the learner's copy-trade is parked (Jarne 22 dec)
    expect(audienceOf("lone", all)).toEqual([]);
    expect(audienceOf("nobody", all)).toEqual([]);
  });
});

describe("overleg settings and the CEO's rules", () => {
  it("keeps settings within bounds (default €0.50 a day)", () => {
    expect(overlegSettings(null)).toEqual(DEFAULT_OVERLEG);
    expect(DEFAULT_OVERLEG.capCents).toBe(50);
    expect(overlegSettings({ capCents: 5000, maxThreads: 99, maxRounds: 9, tickSteps: 99, perAgentHour: 0, questionsPerDay: -3, pitchToTeam: false }))
      .toEqual({ capCents: 100, maxThreads: 6, maxRounds: 2, tickSteps: 10, perAgentHour: 1, questionsPerDay: 0, pitchToTeam: false });
    expect(overlegSettings({ capCents: "abc" }).capCents).toBe(50);
  });
  it("sends money, platforms, visible changes and risk to Jarne, whatever the model said", () => {
    const base = { summary: "s", reason: "r", forAgents: [] as string[] };
    expect(gateDecision({ ...base, category: "guidance", guidance: "Test korte titels organisch", needs: [] })).toEqual({ category: "guidance", needs: [] });
    expect(gateDecision({ ...base, category: "guidance", guidance: "Zet €5 per dag op Meta-advertenties", needs: [] }).category).toBe("jarne");
    expect(gateDecision({ ...base, category: "guidance", guidance: "x", needs: ["platform"] })).toEqual({ category: "jarne", needs: ["platform"] });
    expect(gateDecision({ ...base, category: "none", guidance: "", needs: ["money"] }).category).toBe("none");
    expect(gateDecision({ ...base, category: "jarne", guidance: "", needs: ["disagreement"] }).category).toBe("jarne");
  });
});

describe("overleg schedule", () => {
  const mine = SCHEDULE.filter((s) => s.agentId === "ceo" && s.type.startsWith("overleg"));
  it("has the night debate and the day tick, both handled by the CEO agent and not startable from chat", () => {
    expect(mine.map((s) => s.type).sort()).toEqual(["overleg", "overleg_tick"]);
    for (const s of mine) {
      expect(ceoAgent.handlers[s.type]).toBeTypeOf("function");
      expect(ceoAgent.chatTasks).not.toContain(s.type);
    }
  });
  it("debates at night between 02:00 and 05:30 without colliding with another job", () => {
    const night = mine.find((s) => s.type === "overleg")!;
    expect(nightTimes(night.cron), night.cron).toBe(true);
    expect(clashes(night, SCHEDULE)).toEqual([]);
  });
  it("ticks during the day only (07:00-22:59, never in the quiet night), at most every 20 minutes", () => {
    const tick = mine.find((s) => s.type === "overleg_tick")!;
    const [mm, hh] = tick.cron.split(" ");
    const hours = [...expand(hh, 0, 23)];
    expect(Math.min(...hours)).toBeGreaterThanOrEqual(7);
    expect(Math.max(...hours)).toBeLessThanOrEqual(22);
    expect(expand(mm, 0, 59).size).toBeLessThanOrEqual(3);
  });
});
