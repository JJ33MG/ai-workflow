// Evidence-first generation for the keep-going mode (23 Dec, after ~14 rounds and ~190 candidates with 0 passing):
// first find where professional buyers already pay a lot for a result that is slow, expensive or bad today, then build
// candidates from exactly that proof. Pure parts: themes and their cap, the research question, which found items are
// kept (real URL, a big enough price, what is bad now), and the generator prompt (payment items primary, the level of
// the passing anchors, the citation rule, the last rounds' failures).
import { describe, expect, it } from "vitest";
import {
  ANCHOR_KEYS, MIN_PAYMENTS_FOR_EVIDENCE_FIRST, PAID_PAIN_ANGLES, PAID_PAIN_MAX_LOOKUPS, type PaidPainItem, acceptPaidPain, evidenceFirstPrompt, levelAnchors,
  paidEnough, paidPainQuestion, paidPainThemes, paymentLine, themeKey,
} from "../src/lib/ideaPaidPain.js";
import { CALIBRATION_SET } from "../src/lib/ideaCalibration.js";
import { LEGAL_MARKET, marketPlan } from "../src/lib/ideaDiversity.js";
import { evidenceText } from "../src/lib/ideaLab.js";

describe("paid-pain research: themes and cap", () => {
  it("never more than 3 lookups a round, from the round's market plan, never legal, each market once", () => {
    for (let round = 1; round <= 20; round++) {
      const plan = marketPlan(8, round);
      const t = paidPainThemes(plan, round, new Map(), new Set());
      expect(t.length).toBeLessThanOrEqual(PAID_PAIN_MAX_LOOKUPS);
      expect(t.length).toBe(3);
      expect(t.every((x) => plan.includes(x.market))).toBe(true);
      expect(t.some((x) => x.market === LEGAL_MARKET)).toBe(false);
      expect(new Set(t.map((x) => x.market)).size).toBe(t.length);
    }
    expect(PAID_PAIN_MAX_LOOKUPS).toBe(3);
    // A larger max is clamped to the cap.
    expect(paidPainThemes(marketPlan(8, 1), 1, new Map(), new Set(), 9)).toHaveLength(3);
  });

  it("rotates: markets with the least payment proof in the bank first, angles change per round, recent themes are skipped", () => {
    const plan = marketPlan(8, 3);
    const rich = new Map(plan.slice(0, 3).map((m) => [m, 10]));
    const t = paidPainThemes(plan, 3, rich, new Set());
    expect(t.map((x) => x.market)).toEqual(plan.slice(3, 6));
    const a = paidPainThemes(plan, 3, new Map(), new Set()).map((x) => x.angle);
    const b = paidPainThemes(plan, 4, new Map(), new Set()).map((x) => x.angle);
    expect(a).not.toEqual(b);
    const recent = new Set(paidPainThemes(plan, 3, new Map(), new Set()).map(themeKey));
    const again = paidPainThemes(plan, 3, new Map(), recent);
    expect(again.some((x) => recent.has(themeKey(x)))).toBe(false);
    expect(again).toHaveLength(3);
    expect(PAID_PAIN_ANGLES.length).toBeGreaterThanOrEqual(5);
  });

  it("the question asks for professional buyers paying $300+/job or $100+/month for a result that is bad today, with URLs", () => {
    const q = paidPainQuestion({ market: "trades", angle: PAID_PAIN_ANGLES[0] });
    expect(q).toMatch(/\$300\+/);
    expect(q).toMatch(/\$100\+/);
    expect(q).toMatch(/slow, expensive or bad/);
    expect(q).toMatch(/URL/);
    expect(q).toMatch(/contractors/); // the market's own words
  });
});

describe("paid-pain items: what is kept", () => {
  const sources = new Map([[0, new Set(["https://fiverr.com/pro/roof-3d"])], [1, new Set(["https://g2.com/categories/field-service"])]]);
  const themes = [{ market: "trades", angle: PAID_PAIN_ANGLES[0] }, { market: "b2b-niche", angle: PAID_PAIN_ANGLES[2] }];
  const it0: PaidPainItem = { theme: 0, url: "https://www.fiverr.com/pro/roof-3d?ref=x", what: "3D roof renders from drone photos", payer: "roofing contractors", amount: "$450 per job", volume: "1,200 reviews", badNow: "5-day turnaround and buyers complain about revisions" };

  it("paidEnough: $300+ per job or $100+ a month", () => {
    expect(paidEnough("$450 per job")).toBe(true);
    expect(paidEnough("$1.2k per project")).toBe(true);
    expect(paidEnough("$149/month")).toBe(true);
    expect(paidEnough("$120 per month per seat")).toBe(true);
    expect(paidEnough("$99/mo")).toBe(false);
    expect(paidEnough("$250 per video")).toBe(false);
    expect(paidEnough("€2,000 retainer")).toBe(true);
    expect(paidEnough("many sales")).toBe(false);
  });

  it("keeps only URLs that theme's search returned, with a big enough price and what is bad today; each URL once, market from the theme", () => {
    const kept = acceptPaidPain([
      it0,
      { ...it0, what: "duplicate" },
      { ...it0, theme: 1, url: "https://fiverr.com/pro/roof-3d" }, // not theme 1's source
      { theme: 1, url: "https://invented.example/x", what: "made up", payer: "x", amount: "$900", volume: "", badNow: "slow and expensive today" },
      { theme: 1, url: "https://g2.com/categories/field-service", what: "Field service software", payer: "HVAC firms", amount: "$59/month", volume: "", badNow: "clunky" },
      { theme: 1, url: "https://g2.com/categories/field-service", what: "Field service scheduling software", payer: "HVAC firms", amount: "$199/month per tech", volume: "430 reviews", badNow: "" },
    ], sources, themes);
    expect(kept).toHaveLength(1);
    expect(kept[0]).toMatchObject({ url: "https://fiverr.com/pro/roof-3d", market: "trades", payer: "roofing contractors", amount: "$450 per job", badNow: expect.stringMatching(/turnaround/) });
  });

  it("a payment item reads as paid pain for the generator and the critic", () => {
    const line = paymentLine({ url: "https://fiverr.com/pro/roof-3d", what: "3D roof renders", payer: "roofing contractors", amount: "$450 per job", demand: "1,200 reviews", answers: "5-day turnaround", sector: "trades" });
    expect(line).toMatch(/PAID PAIN/);
    expect(line).toContain("roofing contractors");
    expect(line).toContain("$450 per job");
    expect(line).toContain("bad today: 5-day turnaround");
    expect(line).toContain("https://fiverr.com/pro/roof-3d");
    expect(evidenceText({ url: "u", what: "w", payer: "p", amount: "$500", kind: "payment", answers: "slow" })).toMatch(/PAID PAIN.*bad today: slow/);
    // Money and demand-gap lines are unchanged.
    expect(evidenceText({ url: "u", what: "w", payer: "p", amount: "$5" })).toBe("w | payer: p | $5 | u");
  });
});

describe("the evidence-first generator prompt", () => {
  const payments = [
    { url: "https://fiverr.com/pro/roof-3d", what: "3D roof renders from drone photos", payer: "roofing contractors", amount: "$450 per job", demand: "1,200 reviews", answers: "5-day turnaround", sector: "trades" },
    { url: "https://g2.com/categories/field-service", what: "HVAC maintenance report software", payer: "HVAC firms", amount: "$199/month", demand: "430 reviews", answers: "reports look generic", sector: "trades" },
  ];
  const prompt = evidenceFirstPrompt({
    payments, demandGroups: [{ market: "trades", gaps: [{ url: "https://reddit.com/r/hvac/1", what: "how do I show customers what's wrong", kind: "demand-gap", demand: "300 upvotes", answers: "none", payer: "", amount: "" }] }],
    trends: "", advantages: "- a video pipeline", plan: marketPlan(8, 2), count: 8,
    avoid: "AVOID (the previous rounds' candidates failed): - \"Piano Tuning Drift Cards\": te basic", past: ["Piano Tuning Drift Cards"],
  });

  it("puts the payment items first, as the primary input", () => {
    expect(prompt.indexOf("PAID PAIN")).toBeGreaterThanOrEqual(0);
    expect(prompt.indexOf("PAID PAIN")).toBeLessThan(prompt.indexOf("DEMAND GAPS"));
    for (const p of payments) expect(prompt).toContain(p.url);
    expect(prompt).toContain("bad today: 5-day turnaround");
  });

  it("states the build rule and the citation rule", () => {
    expect(prompt).toMatch(/same buyer, same paid result/i);
    expect(prompt).toMatch(/faster, cheaper or better/);
    expect(prompt).toMatch(/evidenceUrls/);
    expect(prompt).toMatch(/exactly as listed/);
    expect(prompt).toMatch(/demandUrls.*only when.*fits/i);
    expect(prompt).toMatch(/At most ONE candidate in the whole round may be about lawyers/);
    expect(prompt).toMatch(/mechanism = /);
    expect(prompt).toMatch(/Write 8 /);
  });

  it("shows the three passing anchors as the LEVEL, with why each passes, and the failures to avoid", () => {
    expect(prompt).toMatch(/LEVEL/);
    for (const t of ["Crash Explainer", "Datawinkel", "Hidden Gem Guessr"]) expect(prompt).toContain(t);
    expect(prompt).toContain("AVOID");
    expect(prompt).toContain("Piano Tuning Drift Cards");
  });

  it("the anchors are the calibration set's passing items", () => {
    expect(ANCHOR_KEYS).toEqual(["crash-explainer", "apify-store", "gem-guessr"]);
    for (const k of ANCHOR_KEYS) expect(CALIBRATION_SET.find((i) => i.key === k)?.expect).toBe("pass");
    const lines = levelAnchors().split("\n");
    expect(lines).toHaveLength(3);
    for (const l of lines) expect(l).toMatch(/why it passes: .{20,}/);
  });

  it("falls back to the gap-first prompt below the minimum of payment items", () => {
    expect(MIN_PAYMENTS_FOR_EVIDENCE_FIRST).toBeGreaterThanOrEqual(2);
  });
});

// 25 Dec: 30 of ~56 candidates in rounds 2-7 were "te basic". Read from the critic's reasons: a different deliverable than
// the cited proof (Cognism's price for a company feed), a feature of software the buyer already has, small social-content
// subscriptions, public data relisted, converters, invented prices; two more fell on the word "quiz" as a side feature.
describe("the generator is told which shapes were called basic (25 Dec)", () => {
  it("both generator prompts carry the shapes and the words that fail automatically", async () => {
    const { BASIC_SHAPES, basicShapesBlock } = await import("../src/lib/ideaPaidPain.js");
    expect(BASIC_SHAPES.length).toBeGreaterThanOrEqual(6);
    const block = basicShapesBlock();
    for (const w of ["DIFFERENT DELIVERABLE", "FEATURE, NOT A PRODUCT", "SOCIAL-CONTENT SUBSCRIPTION", "PUBLIC DATA RELISTED", "CONVERTER", "INVENTED PRICE", "AUTOMATIC FAIL", "quiz"]) expect(block, w).toContain(w);
    const prompt = evidenceFirstPrompt({ payments: [{ url: "https://a.com/x", what: "3D renders", payer: "roofers", amount: "$400 per job", kind: "payment", sector: "trades" }],
      demandGroups: [], trends: "", advantages: "- x", plan: marketPlan(8, 1), count: 8, past: [] });
    expect(prompt).toContain(block);
    expect(prompt).toMatch(/same KIND of deliverable/);
  });

  it("every word of that list really is a hard rule's pattern (the note never invents a ban, the rules stay the source)", async () => {
    const { SEED_LESSONS } = await import("../src/lib/ideaLab.js");
    const res = SEED_LESSONS.filter((l) => l.kind === "hard" && l.pattern).map((l) => new RegExp(l.pattern!, "i"));
    for (const w of ["quiz", "template", "printable", "spreadsheet", "poster", "t-shirt", "mug", "Notion", "Canva", "Etsy", "eBay", "dropshipping", "Fiverr", "Upwork", "sheet music", "3D print", "PDF-to-Excel"]) {
      expect(res.some((re) => re.test(w)), w).toBe(true);
    }
  });
});
