// Experiment without asking (Jarne, 22 Dec) and Autonomy widened (his answer to the checklist, 22 Dec): the boundary
// between "start it yourself" and "Jarne first" (needsJarne), the levers per agent, the bounded variants (upload hour,
// mail A/B arm) and the Overleg rule that a conclusion ends in an experiment or action with a date, never in "first measure".
import { describe, expect, it } from "vitest";
import {
  LEVERS, armOf, conclusionOk, kpiStuck, hasDate, leverIssues, leversFor, mailVariantLine, measureOnly, needsJarne, shiftedSlots, variantIssues, withNextStep,
} from "../src/lib/experiments.js";

const ctx = { approvalLimitCents: 2000 };
const base = { agentId: "yt-whatif", businessId: "whatif", title: "x", hypothesis: "", action: "" };
type E = Parameters<typeof needsJarne>[0];
const reasons = (e: Partial<E>, c: Parameters<typeof needsJarne>[1] = ctx) => needsJarne({ ...base, ...e } as E, c).reasons.join(" | ");

describe("needsJarne: Jarne's boundary of 22 Dec", () => {
  it("starts on its own: titles, hooks, upload hours, mail copy, page texts on any site, prompts, sources, paper trades", () => {
    const own: Partial<E>[] = [
      { lever: "upload_hour", title: "Upload om 15:00 in plaats van 12:45", variants: ["15:00"] },
      { lever: "title", title: "Vraagtitels", action: "Titels als ja/nee-vraag", variants: ["What if the Moon vanished?"] },
      { agentId: "crash-explainer", businessId: "crash-explainer", lever: "mail_subject", title: "Onderwerp met staat", variants: ["Texas truck cases"] },
      { agentId: "crash-explainer", businessId: "crash-explainer", lever: "mail_copy", title: "Prijs in de tweede zin", action: "Mention the $390 in the second sentence" },
      { agentId: "mkt-roadgem", businessId: "roadgem", lever: "page_text", title: "Redesign the homepage hero" },
      { agentId: "mkt-crash-explainer", businessId: "crash-explainer", lever: "page_text", title: "New H1 on the offer page" },
      { agentId: "ceo", businessId: null, lever: "prompt", title: "Kortere digestregels" },
      { agentId: "invest", businessId: "beleggen", lever: "paper_trade", title: "Momentum zwaarder op papier", action: "Only the paper score changes" },
    ];
    for (const e of own) expect(needsJarne({ ...base, ...e } as E, ctx).needs, e.title).toBe(false);
  });

  it("no longer asks: a new account or platform, a new mail target group, a new channel, posts on YouTube and Instagram", () => {
    expect(reasons({ title: "Open a new TikTok account", lever: "prompt" })).toBe("");
    expect(reasons({ agentId: "crash-explainer", businessId: "crash-explainer", lever: "mail_copy", title: "Mail a new target group: insurers" })).toBe("");
    expect(reasons({ title: "Nieuw kanaal starten voor lange video's" })).toBe("");
    expect(reasons({ lever: "post", title: "Extra Short op Instagram" })).toBe("");
  });

  it("still waits: spending above €20, paid ads without his budget, stopping a business or channel, real trading", () => {
    expect(reasons({ title: "Stock footage", paid: true, dailyBudgetCents: 500, durationDays: 7 })).toMatch(/€35.00 boven de uitgavelimiet van €20.00/);
    expect(reasons({ title: "Stock footage", paid: true, dailyBudgetCents: 100, durationDays: 7 })).toBe("");
    expect(reasons({ title: "Meta ads for the planner", paid: true, dailyBudgetCents: 200, durationDays: 7 })).toMatch(/advertenties/);
    expect(reasons({ title: "Meta ads for the planner", paid: true, dailyBudgetCents: 200, durationDays: 7 }, { approvalLimitCents: 2000, adsBudgetCents: 5000 })).toBe("");
    expect(reasons({ title: "Stop the channel The Sticks" })).toMatch(/stoppen/);
    expect(reasons({ title: "Pauzeer het kanaal Black Box" })).toMatch(/stoppen/);
    expect(reasons({ agentId: "invest", lever: "paper_trade", title: "Buy crypto with real money" })).toMatch(/echt geld/);
  });

  it("what a platform's terms forbid is blocked, not sent to Jarne; other ban risk the agent judges itself", () => {
    const f = (title: string) => needsJarne({ ...base, title } as E, ctx);
    for (const t of ["Buy followers for social proof", "Use a purchased email list of lawyers", "Cold email via Brevo", "Post the same video again every day", "Fake reviews on the listing"]) {
      expect(f(t).forbidden, t).toHaveLength(1);
      expect(f(t).needs, t).toBe(false);
    }
    expect(f("Raise the daily send limit to 80")).toMatchObject({ forbidden: [], needs: false });
    expect(f("Shorter hook").forbidden).toEqual([]);
  });

  it("says what must hold when it goes ahead: flawless site changes, Claude double-checks every video, a small spend by a work block", () => {
    expect(needsJarne({ ...base, lever: "page_text", agentId: "mkt-roadgem", businessId: "roadgem", title: "x" }, ctx).conditions.join()).toMatch(/tests groen.*screenshots.*live check.*terugdraaien/);
    expect(needsJarne({ ...base, lever: "hook", title: "x" }, ctx).conditions.join()).toMatch(/dubbel gecheckt/);
    expect(needsJarne({ ...base, title: "x", paid: true, dailyBudgetCents: 100, durationDays: 7 }, ctx).conditions.join()).toMatch(/binnen de limiet/);
  });

  it("lever gates are separate from Jarne: unknown or foreign levers are refused", () => {
    expect(leverIssues("yt-whatif", "teleport")[0]).toMatch(/onbekende hefboom/);
    expect(leverIssues("yt-whatif", "mail_subject")[0]).toMatch(/hoort niet bij deze agent/);
    expect(leverIssues("crash-explainer", "mail_subject")).toEqual([]);
  });
});

describe("levers and variants", () => {
  it("every agent has prompt and sources; YouTube coaches move upload hours by themselves, titles need a work block", () => {
    for (const id of ["ceo", "debug", "self-improve", "yt-whatif", "crash-explainer", "clipping", "roamgem-growth", "mkt-roadgem", "invest"]) {
      expect(leversFor(id)).toEqual(expect.arrayContaining(["prompt", "sources"]));
    }
    expect(LEVERS.upload_hour.execution).toBe("auto");
    expect(LEVERS.mail_subject.execution).toBe("auto");
    expect(LEVERS.title.execution).toBe("manual");
    expect(LEVERS.page_text.execution).toBe("manual");
  });

  // 22 Dec: mkt-roadgem had 0 tests: its SEO numbers sat at 100% / 0 broken links and it could only change page texts.
  it("RoamGem's marketer also tests the reel captions (a work block, checked like a video); a KPI at its limit is stuck", () => {
    expect(leversFor("mkt-roadgem")).toEqual(expect.arrayContaining(["page_text", "caption"]));
    expect(leversFor("mkt-crash-explainer")).not.toContain("caption");
    expect(LEVERS.caption.execution).toBe("manual");
    expect(needsJarne({ agentId: "mkt-roadgem", businessId: "roadgem", lever: "caption", title: "Vraag als eerste regel" }, { approvalLimitCents: 2000 })).toMatchObject({ needs: false });
    expect(kpiStuck({ better: "up", max: 100 }, 100)).toBe(true);
    expect(kpiStuck({ better: "up", max: 100 }, 77)).toBe(false);
    expect(kpiStuck({ better: "up" }, 4164)).toBe(false);
    expect(kpiStuck({ better: "down" }, 0)).toBe(true);
    expect(kpiStuck({ better: "down" }, null)).toBe(false);
  });

  it("an upload hour is one HH:MM between 07:00 and 23:00, moving the nearest slot at most 3 hours and never next to another slot", () => {
    expect(variantIssues("upload_hour", ["15:00"])).toEqual([]);
    expect(variantIssues("upload_hour", ["3pm"])).toHaveLength(1);
    expect(variantIssues("upload_hour", ["04:00"])[0]).toMatch(/07:00/);
    const whatif: [number, number][] = [[12, 45], [17, 30], [20, 30]];
    expect(shiftedSlots(whatif, "14:00")).toEqual([[14, 0], [17, 30], [20, 30]]);
    expect(shiftedSlots(whatif, "19:45")).toEqual([[12, 45], [17, 30], [19, 45]]);
    expect(shiftedSlots([[12, 0], [13, 0]], "12:20")).toBeNull(); // would sit 40 minutes from the other slot
    expect(shiftedSlots([[19, 45]], "21:30")).toEqual([[21, 30]]);
    expect(shiftedSlots([[19, 45]], "08:00")).toBeNull();
  });

  it("the A/B arm is stable per lead and splits roughly in half; the test arm gets one extra prompt line", () => {
    const arms = Array.from({ length: 400 }, (_, i) => armOf("exp1", `lead${i}`));
    // Ids that differ only in an even character (same parity of odd char codes) still land in both arms: a plain FNV
    // "% 2" would put all of these on one side.
    const twins = ["cmxylbwta0000uimsseharpcj", "cmxylbwth0001uimselqbh3lw", "cmxylbwtb0002uimsxxxxxxxx", "cmxylbwtd0004uimsyyyyyyyy"];
    expect(new Set(Array.from({ length: 8 }, (_, n) => twins.map((t) => armOf(`e${n}`, t)).join())).size).toBeGreaterThan(1);
    expect(new Set(twins.flatMap((t) => Array.from({ length: 8 }, (_, n) => armOf(`e${n}`, t))))).toEqual(new Set(["test", "control"]));
    expect(armOf("exp1", "lead7")).toBe(armOf("exp1", "lead7"));
    const tests = arms.filter((a) => a === "test").length;
    expect(tests).toBeGreaterThan(160);
    expect(tests).toBeLessThan(240);
    expect(mailVariantLine("mail_subject", "Houston truck cases")).toMatch(/Subject line.*every rule above still applies.*Houston/);
  });
});

describe("Overleg: a conclusion ends in an experiment or an action with a date", () => {
  const now = new Date("2026-12-22T21:00:00Z");
  it("recognises dates, actions and 'first measure'", () => {
    expect(hasDate("tot 2026-12-29")).toBe(true);
    expect(hasDate("tot 29 dec")).toBe(true);
    expect(hasDate("binnen 7 dagen")).toBe(true);
    expect(hasDate("later")).toBe(false);
    expect(measureOnly("Eerst meten, geen eigen data.")).toBe(true);
    expect(measureOnly("Geen data: test 7 dagen korte titels")).toBe(false);
    expect(conclusionOk("Test korte titels tot 2026-12-29 op views.")).toBe(true);
    expect(conclusionOk("Eerst meten tot 2026-12-29.")).toBe(false);
    expect(conclusionOk("Test korte titels.")).toBe(false);
  });

  it("'first measure' alone becomes the experiment that makes the data, with a start and a result date", () => {
    const r = withNextStep({ category: "none", summary: "Te vroeg.", guidance: "Eerst meten, geen eigen data." }, { now, topic: "Korte titels" });
    expect(r.fixed).toBe(true);
    expect(r.category).toBe("guidance");
    expect(r.guidance).toMatch(/start uiterlijk 2026-12-23 zelf een test van 7 dagen/);
    expect(r.guidance).toMatch(/uitslag en volgende stap op 2026-12-30/);
    expect(r.guidance).not.toMatch(/Eerst meten/);
    expect(conclusionOk(r.guidance)).toBe(true);
  });

  it("a dated action stays as it is; an undated one gets the date; Jarne's escalations are untouched", () => {
    const ok = withNextStep({ category: "guidance", summary: "s", guidance: "Test korte titels tot 2026-12-29." }, { now, topic: "t" });
    expect(ok).toMatchObject({ fixed: false, guidance: "Test korte titels tot 2026-12-29." });
    const undated = withNextStep({ category: "guidance", summary: "s", guidance: "Test korte titels organisch." }, { now, topic: "t" });
    expect(undated.guidance).toMatch(/^Test korte titels organisch\. Experiment:/);
    expect(undated.guidance.length).toBeLessThanOrEqual(500);
    const j = withNextStep({ category: "jarne", summary: "s", guidance: "TikTok openen." }, { now, topic: "t" });
    expect(j).toMatchObject({ category: "jarne", guidance: "TikTok openen.", fixed: false });
  });
});
