// Ideas broad, not lawyers (Jarne, 23 Dec: "ik heb nooit gevraagd om iets met advocaten te doen; het mag zo breed mogelijk
// zijn"; "blijf nadenken totdat ze mij op zijn minst 5 ideeën geven die erdoor geraken"). Pure parts: markets, the plan
// per round, the diversity gates, the balance of the demand gaps, the "avoid" block from the last round, and the progress
// line of the keep-going mode.
import { describe, expect, it } from "vitest";
import {
  LEGAL_MARKET, MARKETS, MAX_LEGAL_PER_ROUND, MAX_PER_MARKET, MAX_LEGAL_GAP_SHARE, avoidBlock, balanceGaps, diversityGates, isLegal, marketOf,
  marketPlan, untilLine, untilSettings,
} from "../src/lib/ideaDiversity.js";
import { CRITIC_RUBRIC, SEED_LESSONS } from "../src/lib/ideaLab.js";
import { SE_SITES, SUBREDDITS, SUGGEST_SEEDS } from "../src/lib/demandGaps.js";
import { LENSES } from "../src/agents/ideaLab.js";

const c = (title: string, sector: string, buyer = "people", oneLiner = title) => ({ title, oneLiner, sector, buyer, market: "" });

describe("markets", () => {
  it("covers many clearly different buyer markets, legal only one of them", () => {
    expect(MARKETS.length).toBeGreaterThanOrEqual(15);
    for (const k of ["consumers", "creators", "small-business", "hobbies", "education", "travel", "health", "home", "games", "b2b-niche"]) {
      expect(MARKETS.map((m) => m.key), k).toContain(k);
    }
    expect(MARKETS.filter((m) => m.key === LEGAL_MARKET)).toHaveLength(1);
  });

  it("recognises legal ideas from any field, whatever market the model claims", () => {
    expect(isLegal(c("Deposition Clips", "video", "personal-injury law firms"))).toBe(true);
    expect(isLegal(c("Jury Explainer", "media", "trial attorneys"))).toBe(true);
    expect(isLegal({ ...c("Contract Visuals", "legal", "SMBs"), market: "small-business" })).toBe(true);
    expect(isLegal(c("Lawn Care Planner", "home", "homeowners"))).toBe(false);
    expect(isLegal(c("Contractor Proof Videos", "trades", "roofing contractors"))).toBe(false);
    expect(marketOf({ ...c("Deposition Clips", "video", "law firms"), market: "creators" })).toBe(LEGAL_MARKET);
    expect(marketOf({ ...c("Puppy Plans", "x"), market: "pets" })).toBe("pets");
    expect(marketOf(c("Sourdough Coach", "food", "home bakers"))).toBe("hobbies");
    expect(marketOf({ ...c("Thing", "x"), market: "nonsense" })).toBe("other");
  });
});

describe("the plan per round", () => {
  it("spreads the candidates over many markets with no legal slot, and rotates between rounds", () => {
    const a = marketPlan(20, 0);
    const b = marketPlan(20, 1);
    expect(a).toHaveLength(20);
    expect(new Set(a).size).toBeGreaterThanOrEqual(15);
    expect(a).not.toContain(LEGAL_MARKET);
    for (const m of new Set(a)) expect(a.filter((x) => x === m).length).toBeLessThanOrEqual(MAX_PER_MARKET);
    expect(b[0]).not.toBe(a[0]);
  });
});

describe("diversity gates", () => {
  it("lets at most one legal candidate through a round and caps each market", () => {
    const rows = [
      c("Crash Clips", "legal", "injury law firms"), c("Jury Boards", "legal", "trial lawyers"), c("Deposition Maps", "media", "litigation attorneys"),
      ...[1, 2, 3, 4].map((i) => ({ ...c(`Pet thing number ${i} ${"abcdefgh"[i]}xyz`, "pets", "dog owners", `pet idea ${i} alpha${i} beta${i}`), market: "pets" })),
      c("Sourdough Coach", "food", "home bakers"),
    ];
    const g = diversityGates(rows, []);
    expect(g[0]).toEqual([]);
    expect(g[1].join()).toMatch(/juridisch/);
    expect(g[2].join()).toMatch(/juridisch/);
    expect(g.slice(3, 6).every((x) => x.length === 0)).toBe(true);
    expect(g[6].join()).toMatch(/te veel in markt/);
    expect(g[7]).toEqual([]);
    expect(MAX_LEGAL_PER_ROUND).toBe(1);
  });

  it("refuses near-duplicates within a round and of earlier candidates (title plus one-liner)", () => {
    const rows = [
      c("Hidden Gem Guessr", "games", "players", "daily guess where a hidden road trip gem photo was taken"),
      c("Gem Guessr Daily", "games", "players", "daily guess where a hidden road trip gem photo was taken"),
      c("Sourdough Coach", "food", "home bakers", "photo feedback on your loaf crumb"),
    ];
    const past = [{ title: "Loaf Crumb Coach", oneLiner: "sourdough coach photo feedback on your loaf crumb" }];
    const g = diversityGates(rows, past);
    expect(g[0]).toEqual([]);
    expect(g[1].join()).toMatch(/bijna-dubbel/);
    expect(g[2].join()).toMatch(/lijkt op eerder/);
  });
});

describe("demand gaps in balance", () => {
  it("keeps legal gaps to a small share of what the generator sees", () => {
    const gaps = [
      ...Array.from({ length: 12 }, (_, i) => ({ what: `How do lawyers show a crash ${i}?`, sector: "r/Lawyertalk", url: `https://reddit.com/r/Lawyertalk/${i}` })),
      ...Array.from({ length: 10 }, (_, i) => ({ what: `How do I plan a garden ${i}?`, sector: "gardening", url: `https://gardening.stackexchange.com/q/${i}` })),
    ];
    const out = balanceGaps(gaps, 15);
    const legal = out.filter((g) => isLegal({ title: g.what, oneLiner: g.url, sector: g.sector ?? "", buyer: "" }));
    expect(out).toHaveLength(13);
    expect(legal.length).toBeLessThanOrEqual(Math.ceil(15 * MAX_LEGAL_GAP_SHARE));
    expect(out[0].what).toMatch(/lawyers/); // order kept for what survives
  });

  it("the demand sources look far beyond lawyers", () => {
    const legalSubs = SUBREDDITS.filter((s) => /law|legal/i.test(s));
    expect(legalSubs.length).toBeLessThanOrEqual(1);
    expect(SUBREDDITS.length).toBeGreaterThanOrEqual(20);
    expect(SE_SITES.filter((s) => s === "law").length).toBeLessThanOrEqual(1);
    expect(SUGGEST_SEEDS.filter((s) => /lawyer|jury|attorney|legal/i.test(s)).length).toBeLessThanOrEqual(1);
    expect(LENSES.filter((l) => /law firm|legal/i.test(l)).length).toBeLessThanOrEqual(1);
  });
});

describe("the bar is earning power, not lawyers", () => {
  it("the rubric and the Crash Explainer taste say the bar is about money, originality, low start cost and an own channel in any market", () => {
    expect(CRITIC_RUBRIC).toMatch(/not about lawyers/i);
    expect(CRITIC_RUBRIC).toMatch(/any market/i);
    const t = SEED_LESSONS.find((l) => l.key === "taste-like-crash-explainer")!.rule;
    expect(t).not.toMatch(/\(advocaten/);
    expect(t).toMatch(/elke markt/i);
    expect(SEED_LESSONS.find((l) => l.key === "taste-broad-markets")?.polarity).toBe("prefer");
  });
});

describe("feedback from the last round", () => {
  it("turns why the candidates failed into an avoid block for the next round", () => {
    const b = avoidBlock([
      { title: "Crash Clips 2", gates: ["te basic", "onbewezen vraag"], critic: "Al honderd studios doen dit." },
      { title: "Jury Boards", gates: ["te veel juridisch in één ronde (max 1)"], critic: null },
      { title: "Good One", gates: [], critic: "ok" },
    ]);
    expect(b).toMatch(/AVOID/);
    expect(b).toContain("Crash Clips 2");
    expect(b).toContain("Al honderd studios");
    expect(b).toMatch(/te basic 1x/);
    expect(b).not.toContain("Good One");
    expect(avoidBlock([])).toBe("");
  });
});

describe("keep going until N pass", () => {
  it("bounds target and rounds", () => {
    expect(untilSettings({})).toEqual({ target: 5, maxRounds: 12, capCents: 200 });
    expect(untilSettings({ target: 99, maxRounds: 99, capCents: 9999 })).toEqual({ target: 10, maxRounds: 20, capCents: 300 });
    expect(untilSettings({ target: 0, maxRounds: "x" })).toEqual({ target: 1, maxRounds: 12, capCents: 200 });
  });

  it("writes the progress line for the Ideeën page", () => {
    expect(untilLine({ status: "bezig", passed: 2, target: 5, round: 4, maxRounds: 12 })).toBe("Bezig: 2 van 5 ideeën door, ronde 4 van 12");
    expect(untilLine({ status: "klaar", passed: 5, target: 5, round: 7, maxRounds: 12 })).toBe("Klaar: 5 van 5 ideeën door na 7 rondes");
    expect(untilLine({ status: "gestopt", passed: 3, target: 5, round: 6, maxRounds: 12, reason: "dagbudget op" })).toBe("Gestopt na 6 rondes: 3 van 5 ideeën door (dagbudget op)");
  });
});

describe("generator in keep-going mode", () => {
  it("uses the stronger model with fewer, deeper candidates (23 Dec: 20 of 20 cheap-model candidates were 'te basic')", async () => {
    const { generatorPlan } = await import("../src/lib/ideaDiversity.js");
    expect(generatorPlan("until", 20)).toEqual({ tier: "mid", count: 8, effort: "high" });
    expect(generatorPlan("daily", 20)).toEqual({ tier: "cheap", count: 20, effort: "medium" });
    expect(generatorPlan("topic", 10)).toEqual({ tier: "cheap", count: 10, effort: "medium" });
  });
});

// 25 Dec: on 24 and 25 Dec a keep-going round paid its paid-pain research and the mid model's candidates (about €0.47)
// and was stopped "vóór de criticus": the candidates were thrown away unjudged.
describe("a round only starts when its whole cost fits; unjudged candidates are kept (25 Dec)", () => {
  it("the estimate is the dearest of the last 3 rounds measured today; a fallback when nothing was measured", async () => {
    const { roundEstimate, ROUND_FALLBACK_CENTS } = await import("../src/lib/ideaDiversity.js");
    expect(roundEstimate([])).toBe(ROUND_FALLBACK_CENTS);
    // The real day totals of 25 Dec after rounds 2-7 (the daily lab had spent 9 cents before the run).
    const day = [33.36, 58.59, 109.82, 132.02, 162.99, 212.35].map((spentCents) => ({ spentCents }));
    expect(roundEstimate(day, 9)).toBeCloseTo(49.36, 2);
    expect(roundEstimate(day.slice(0, 2), 9)).toBeCloseTo(25.23, 2);
    // A total that went down (a new day) is no cost.
    expect(roundEstimate([{ spentCents: 200 }, { spentCents: 30 }], 180)).toBe(20);
  });

  it("25 Dec: after round 7 (€2.12 of €2.40) round 8 does not start, so nothing is half paid", async () => {
    const { roundStop, roundEstimate } = await import("../src/lib/ideaDiversity.js");
    const day = [33.36, 58.59, 109.82, 132.02, 162.99, 212.35].map((spentCents) => ({ spentCents }));
    const why = roundStop({ spentCents: 212.35, capCents: 240, estimateCents: roundEstimate(day, 9) });
    expect(why).toMatch(/^te weinig labbudget over voor een hele ronde \(nog €0,28, een ronde kost ongeveer €0,49\)/);
    expect(roundStop({ spentCents: 100, capCents: 240, estimateCents: 50 })).toBeNull();
    expect(roundStop({ spentCents: 190, capCents: 240, estimateCents: 50 })).toBeNull();
  });

  it("an unjudged candidate: the new verdict, or the old rows of 24 and 25 Dec (rejected without gate, critic or score)", async () => {
    const { isUnjudged } = await import("../src/lib/ideaDiversity.js");
    expect(isUnjudged({ verdict: "unjudged", gates: [], critic: null, total: 0 })).toBe(true);
    expect(isUnjudged({ verdict: "rejected", gates: [], critic: null, total: 0 })).toBe(true);
    expect(isUnjudged({ verdict: "rejected", gates: ["te basic"], critic: "x", total: 4 })).toBe(false);
    expect(isUnjudged({ verdict: "rejected", gates: [], critic: "judged, not a finalist", total: 6.2 })).toBe(false);
    expect(isUnjudged({ verdict: "pitched", gates: [], critic: null, total: 0 })).toBe(false);
  });

  it("the round line: plain Dutch for a hard rule, and what was kept or carried", async () => {
    const { untilRoundLine } = await import("../src/lib/ideaDiversity.js");
    expect(untilRoundLine({ round: 7, candidates: 8, pitched: 0, gates: { "te basic": 5, "hard-printables": 2 } }))
      .toBe("Ronde 7: 8 kandidaten, 0 door · te basic 5×, harde regel: geen quiz of printable 2×");
    expect(untilRoundLine({ round: 8, candidates: 8, pitched: 0, gates: {}, unjudged: 8 })).toMatch(/8 nog niet beoordeeld \(budget op\): bewaard, de volgende run beoordeelt ze eerst/);
    expect(untilRoundLine({ round: 1, candidates: 8, pitched: 1, gates: { "te basic": 4 }, carried: 8 })).toMatch(/^Ronde 1: 8 kandidaten \(8 bewaard uit de vorige run, geen nieuwe bedacht\), 1 door/);
  });

  it("a run Jarne starts himself: one more idea, at most 3 rounds and €1 unless he says otherwise, never above €3", async () => {
    const { manualRun } = await import("../src/lib/ideaDiversity.js");
    expect(manualRun(null)).toEqual({ target: 1, maxRounds: 3, budgetCents: 100 });
    expect(manualRun({ budgetCents: 99999, target: 50, maxRounds: 99 })).toEqual({ target: 5, maxRounds: 6, budgetCents: 300 });
    expect(manualRun({ budgetCents: 1 }).budgetCents).toBe(20);
  });
});
