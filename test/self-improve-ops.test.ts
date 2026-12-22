// 22 Dec (audit): the Verbeterlijst missed obvious problems the audit found by hand. Six pure finders, each tested here.
import { describe, expect, it } from "vitest";
import {
  checkFailureFindings, crashPipelineFindings, cutOffJsonFindings, quietChannelFindings, traderIdleFindings, uploadWarningFindings,
} from "../src/lib/selfImprove.js";

const NOW = new Date("2026-12-22T12:00:00Z");
const ago = (h: number) => new Date(NOW.getTime() - h * 3600_000).toISOString();

describe("Verbeterlijst: posting and checks", () => {
  it("a channel whose toggle is on but posted nothing for more than 2 days", () => {
    const f = quietChannelFindings([
      { business: "clipping", label: "clipzss", platform: "instagram", auto: true, paused: false, lastPostAt: ago(80) },
      { business: "whatif", label: "What If", platform: "youtube", auto: true, paused: false, lastPostAt: ago(5) },
      { business: "routify", label: "RoamGem", platform: "instagram", auto: true, paused: true, lastPostAt: null },
      { business: "the-sticks", label: "The Sticks", platform: "youtube", auto: false, paused: false, lastPostAt: null },
    ], NOW);
    expect(f.map((x) => x.key)).toEqual(["post:quiet:clipping:instagram"]);
    expect(f[0]).toMatchObject({ autonomy: "zelf", problem: expect.stringMatching(/3 dagen/) });
  });

  it("the same video-check failure reason repeating", () => {
    const ev = (title: string, reason: string, h: number) => ({ title, reasons: [reason], at: ago(h), outcome: "jarne" });
    const f = checkFailureFindings([
      ev("Reel 1", "tekst: noemt 20% korting die niet in de bronnen staat", 3), ev("Reel 2", "tekst: noemt 25% korting die niet in de bronnen staat", 10),
      ev("Reel 3", "tekst: noemt 20% korting die niet in de bronnen staat", 30), ev("Short 9", "te stil: -19.72 LUFS (moet tussen -18 en -11)", 4),
      ev("Old", "tekst: noemt 20% korting die niet in de bronnen staat", 24 * 9),
    ], NOW);
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ autonomy: "zelf", data: { count: 3 } });
    expect(f[0].problem).toMatch(/Reel 1/);
  });

  it("repeated warnings in upload results; a thumbnail refused with 403 is Jarne's (channel verification)", () => {
    const f = uploadWarningFindings([
      { message: "Op YouTube (RoamGem): A → u (thumbnail lukte niet: Thumbnail weigerde (HTTP 403): forbidden; zet hem met de hand in Studio).", at: ago(2) },
      { message: "Op YouTube (RoamGem): B → u (thumbnail lukte niet: Thumbnail weigerde (HTTP 403): forbidden; zet hem met de hand in Studio).", at: ago(20) },
      { message: "Op YouTube (What If): C → u, met thumbnail (vertalen lukte niet; alleen Engels).", at: ago(3) },
      { message: "Op YouTube (What If): D → u, met thumbnail (vertalen lukte niet; alleen Engels).", at: ago(5) },
      { message: "Op YouTube (What If): E → u, met thumbnail.", at: ago(5) },
    ], NOW);
    const thumb = f.find((x) => /thumbnail/i.test(x.key))!;
    expect(thumb).toMatchObject({ autonomy: "jarne", data: { count: 2 } });
    expect(thumb.fix).toMatch(/verifi/i);
    expect(f.find((x) => /vertalen/.test(x.key))).toMatchObject({ autonomy: "zelf" });
    expect(f).toHaveLength(2);
  });

  it("a learning job failing on cut-off JSON", () => {
    const f = cutOffJsonFindings([
      { agentId: "mkt-roadgem", type: "mkt_daily", error: "Claude's answer was cut off at max_tokens twice (mkt-roadgem_extract)", at: ago(5) },
      { agentId: "mkt-roadgem", type: "mkt_daily", error: "Unterminated string in JSON at position 1696", at: ago(30) },
      { agentId: "copytrade", type: "poll", error: "fetch failed", at: ago(2) },
    ], NOW);
    expect(f.map((x) => x.key)).toEqual(["failure:cutoff:mkt-roadgem:mkt_daily"]);
    expect(f[0]).toMatchObject({ autonomy: "zelf", fix: expect.stringMatching(/maxTokens/) });
  });
});

describe("Verbeterlijst: trader and Crash Explainer", () => {
  it("the paper trader with no entry for more than 24 hours", () => {
    expect(traderIdleFindings({ lastEntryAt: ago(30), openPositions: 2 }, NOW)).toEqual([expect.objectContaining({ key: "trader:idle", autonomy: "zelf" })]);
    expect(traderIdleFindings({ lastEntryAt: ago(5), openPositions: 2 }, NOW)).toEqual([]);
    expect(traderIdleFindings({ lastEntryAt: null, openPositions: 0 }, NOW)).toHaveLength(1);
  });

  it("leads for fewer than 2 days of sending, and drafts held after their rewrite", () => {
    const f = crashPipelineFindings({ dailyBudget: 20, approvedWaiting: 10, newLeads: 15, heldDrafts: 3 });
    expect(f.map((x) => x.key)).toEqual(["crash:leads-low", "crash:held-drafts"]);
    expect(f[0].problem).toMatch(/25/);
    expect(crashPipelineFindings({ dailyBudget: 20, approvedWaiting: 30, newLeads: 20, heldDrafts: 0 })).toEqual([]);
    expect(crashPipelineFindings({ dailyBudget: 0, approvedWaiting: 0, newLeads: 0, heldDrafts: 0 })).toEqual([]);
  });
});
