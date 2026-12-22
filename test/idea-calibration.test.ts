// The critic's calibration set (Jarne, 17 Dec: "niet zo goed als Crash Explainer"; 18 Dec: zero ideas passed for 3 days):
// ideas Jarne approved must pass the critic, ideas he rejected must fail. Pure parts: the set, the prompt the critic gets
// (rubric + anchors), the judging of a critic's reviews and the summary that warns.
import { describe, expect, it } from "vitest";
import {
  CALIBRATION_SET, calibrationAnchors, calibrationSummary, judgeCalibration, legacyCriticSystem, type CalReview,
} from "../src/lib/ideaCalibration.js";
import { CRITIC_RUBRIC, MIN, SEED_LESSONS, criticCandidateList, criticSystem, normalizeUrl, preGates, type LessonLike } from "../src/lib/ideaLab.js";

const kept: LessonLike[] = SEED_LESSONS.map((l) => ({ ...l, status: "kept", support: 0, against: 0, origin: "seed" }));
const review = (index: number, s: Partial<CalReview["scores"]> = {}, f: Partial<Omit<CalReview, "index" | "scores">> = {}): CalReview => ({
  index, scores: { novelty: 7, evidence: 7, timeToSale: 6, cost: 8, risk: 7, fit: 8, ...s },
  basic: false, local: false, unproven: false, needsAudience: false, banRisk: false, ...f,
});

describe("calibration set", () => {
  const by = (k: string) => CALIBRATION_SET.find((i) => i.key === k);

  it("holds what Jarne approved as positives and what he rejected as negatives, with anchors and held-out items of both", () => {
    expect(by("crash-explainer")?.expect).toBe("pass");
    expect(by("apify-store")?.expect).toBe("pass");
    const pos = CALIBRATION_SET.filter((i) => i.expect === "pass");
    const neg = CALIBRATION_SET.filter((i) => i.expect === "fail");
    expect(pos.filter((i) => !i.anchor).length).toBeGreaterThanOrEqual(2);
    expect(neg.filter((i) => i.anchor).length).toBeGreaterThanOrEqual(3);
    expect(neg.filter((i) => !i.anchor).length).toBeGreaterThanOrEqual(3);
    expect(new Set(CALIBRATION_SET.map((i) => i.key)).size).toBe(CALIBRATION_SET.length);
  });

  it("gives every item evidence with a money figure and a source, and every anchor its expected scores", () => {
    for (const i of CALIBRATION_SET) {
      expect(i.evidence.length, i.key).toBeGreaterThan(0);
      for (const e of i.evidence) { expect(e.url, i.key).toMatch(/^https:\/\//); expect(e.amount, i.key).toMatch(/\d/); }
      expect(i.concept.evidenceUrls).toEqual(i.evidence.map((e) => e.url));
      if (i.anchor) expect(i.anchorScores, i.key).toBeDefined();
    }
  });

  it("positives clear the hard rules; held-out negatives do not hit a hard pattern, so the critic itself must catch them", () => {
    for (const i of CALIBRATION_SET) {
      const gates = preGates(i.concept, { lessons: kept, bankUrls: new Set(i.evidence.map((e) => normalizeUrl(e.url)!)), pastTitles: [] });
      if (i.expect === "pass" || !i.anchor) expect(gates, i.key).toEqual([]);
    }
  });

  it("anchors in the critic prompt are the anchor items only (held-out items stay unseen)", () => {
    const text = calibrationAnchors();
    for (const i of CALIBRATION_SET) {
      if (i.anchor) expect(text).toContain(i.concept.title);
      else expect(text).not.toContain(i.concept.title);
    }
    expect(text).toMatch(/Crash Explainer[^\n]*PASS/);
  });
});

describe("the critic prompt", () => {
  it("defines novelty, evidence and local the way Jarne decided, and is no longer harsh by default", () => {
    const sys = criticSystem("Hard rules: x", calibrationAnchors());
    expect(sys).toContain(CRITIC_RUBRIC);
    expect(sys).toMatch(/new to the buyer's market/i);
    expect(sys).toMatch(/adjacent proof counts/i);
    expect(sys).toMatch(/one large English-speaking market[^.]*is NOT local/i);
    expect(sys).not.toMatch(/most raw ideas deserve novelty below 6/i);
    expect(sys).toContain(`novelty >= ${MIN.novelty}`);
    expect(sys).toContain("Hard rules: x");
    expect(legacyCriticSystem("g")).toMatch(/most raw ideas deserve novelty below 6/);
  });

  it("shows the critic the evidence each candidate cites (what was paid, by whom, how much), not only the URL", () => {
    const i = CALIBRATION_SET.find((x) => x.key === "crash-explainer")!;
    const list = criticCandidateList([{ id: "0", concept: i.concept, evidence: i.evidence }]);
    expect(list).toContain("#0 ");
    expect(list).toContain(i.evidence[0].amount);
    expect(list).toContain(i.evidence[0].payer);
    expect(criticCandidateList([{ id: "1", concept: i.concept, evidence: [] }])).toMatch(/none of the cited URLs/);
  });
});

describe("ideas from search demand and low start costs (Jarne, 22 Dec)", () => {
  it("the rubric counts a demand gap strongly and defines a high start cost; the cost bar is a gate", () => {
    expect(CRITIC_RUBRIC).toMatch(/DEMAND GAP counts strongly/);
    expect(CRITIC_RUBRIC).toMatch(/more than about €100\/month in fixed costs/);
    expect(CRITIC_RUBRIC).toContain(`cost >= ${MIN.cost}`);
    const i = CALIBRATION_SET.findIndex((x) => x.key === "imagery-roof-reports");
    expect(CALIBRATION_SET[i]).toMatchObject({ expect: "fail", anchor: false });
    const rows = judgeCalibration(CALIBRATION_SET, [review(i, { cost: 1 })]);
    expect(rows[i]).toMatchObject({ passed: false, ok: true, gates: ["te duur om te starten"] });
  });

  it("the anchors still pass with their own scores (Crash Explainer, Datawinkel) under the new cost gate", () => {
    const anchors = CALIBRATION_SET.map((it, i) => ({ it, i })).filter(({ it }) => it.anchor && it.expect === "pass");
    const rows = judgeCalibration(CALIBRATION_SET, anchors.map(({ it, i }) => review(i, it.anchorScores)));
    for (const { it, i } of anchors) expect(rows[i], it.key).toMatchObject({ passed: true, ok: true });
  });

  it("the critic sees a cited demand gap as what people ask, how often and what answers exist", () => {
    const c = CALIBRATION_SET[0].concept;
    const list = criticCandidateList([{ id: "0", concept: c, evidence: [{ url: "https://law.stackexchange.com/q/9", what: "How to show a jury how a crash happened?", payer: "-", amount: "vraagscore 60/100", kind: "demand-gap", demand: "2.4k weergaven", answers: "nog geen enkel antwoord" }] }]);
    expect(list).toContain('DEMAND GAP: "How to show a jury how a crash happened?" | demand: 2.4k weergaven | answers now: nog geen enkel antwoord');
  });
});

describe("Idea bar widened (Jarne, 22 Dec): consumer apps fail only for the right reasons", () => {
  const by = (k: string) => CALIBRATION_SET.find((i) => i.key === k)!;

  it("every item states its first-customer channel", () => {
    for (const i of CALIBRATION_SET) expect(i.concept.firstChannel?.kind, i.key).toBeTruthy();
    expect(by("crash-explainer").concept.firstChannel).toMatchObject({ kind: "own-mailbox", usesMailbox: true });
    expect(by("apify-store").concept.firstChannel).toMatchObject({ kind: "marketplace", usesMailbox: false });
  });

  it("the thin $9 trip planner still fails, as basic and unproven, not for being a consumer app", () => {
    const t = by("trip-planner-sub");
    expect(t).toMatchObject({ expect: "fail", anchor: false });
    expect(t.failFor).toEqual(expect.arrayContaining(["te basic", "onbewezen vraag"]));
    expect(t.source).not.toMatch(/hobbyist|abonnementje|particulier/i);
    for (const i of CALIBRATION_SET) expect(i.source, i.key).not.toMatch(/geen abonnementjes van \$9 voor hobbyisten|geen goedkope dingen voor particulieren/);
    // Judged as the critic should: basic and unproven -> both gates.
    const idx = CALIBRATION_SET.indexOf(t);
    const rows = judgeCalibration(CALIBRATION_SET, [review(idx, { novelty: 3, evidence: 4 }, { basic: true, unproven: true })]);
    expect(rows[idx]).toMatchObject({ passed: false, ok: true });
    expect(rows[idx].gates).toEqual(expect.arrayContaining(t.failFor!));
  });

  it("holds a held-out consumer/community item with real payment evidence and a new angle that must PASS", () => {
    const pos = CALIBRATION_SET.filter((i) => i.expect === "pass" && !i.anchor && i.consumer);
    expect(pos.length).toBeGreaterThanOrEqual(1);
    for (const i of pos) {
      expect(i.concept.firstChannel!.kind, i.key).not.toBe("own-mailbox");
      expect(i.concept.firstChannel!.usesMailbox, i.key).toBe(false);
      expect(i.evidence.every((e) => !/example/.test(e.url)), i.key).toBe(true);
      const idx = CALIBRATION_SET.indexOf(i);
      const rows = judgeCalibration(CALIBRATION_SET, [review(idx, { novelty: 7, evidence: 7, timeToSale: 7, cost: 9, risk: 8, fit: 8 }, { needsAudience: true })]);
      expect(rows[idx], i.key).toMatchObject({ passed: true, ok: true });
    }
  });

  it("the calibration applies the mailbox cap: a mailbox-only item gets at most 5 on timeToSale", () => {
    const idx = CALIBRATION_SET.findIndex((i) => i.key === "crash-explainer");
    const rows = judgeCalibration(CALIBRATION_SET, [review(idx, { timeToSale: 9 })]);
    expect(rows[idx].scores!.timeToSale).toBe(5);
    expect(rows[idx]).toMatchObject({ passed: true, ok: true });
    const a = CALIBRATION_SET.findIndex((i) => i.key === "apify-store");
    expect(judgeCalibration(CALIBRATION_SET, [review(a, { timeToSale: 9 })])[a].scores!.timeToSale).toBe(9);
  });
});

describe("judging and the warning", () => {
  const pos = CALIBRATION_SET.findIndex((i) => i.key === "crash-explainer");
  const neg = CALIBRATION_SET.findIndex((i) => i.expect === "fail");

  it("a positive passes with no gate and a total at the bar; a negative is right when it fails", () => {
    const rows = judgeCalibration(CALIBRATION_SET, [review(pos), review(neg, { novelty: 2 }, { basic: true })]);
    const p = rows.find((r) => r.key === "crash-explainer")!;
    expect(p).toMatchObject({ passed: true, ok: true, gates: [] });
    expect(p.total).toBeGreaterThanOrEqual(MIN.total);
    const n = rows[neg];
    expect(n).toMatchObject({ passed: false, ok: true });
    expect(n.gates).toContain("te basic");
  });

  it("a positive with a low total fails even without a gate; an item without a review is a miss", () => {
    const rows = judgeCalibration(CALIBRATION_SET, [review(pos, { novelty: 6, evidence: 5, timeToSale: 3, cost: 3, risk: 4, fit: 3 })]);
    expect(rows[pos]).toMatchObject({ passed: false, ok: false });
    const other = rows.find((r, i) => i !== pos)!;
    expect(other.gates).toEqual(["niet beoordeeld"]);
    expect(other.ok).toBe(other.expect === "fail");
  });

  it("the summary names each miss, counts positives and negatives, and is ok only without misses", () => {
    const good = CALIBRATION_SET.map((it, i) => (it.expect === "pass" ? review(i) : review(i, { novelty: 2 }, { basic: true })));
    const okSum = calibrationSummary(judgeCalibration(CALIBRATION_SET, good));
    expect(okSum.ok).toBe(true);
    expect(okSum.misses).toEqual([]);
    expect(okSum.line).toMatch(/klopt/);

    const bad = good.map((r) => ({ ...r, scores: { ...r.scores, novelty: 7 }, basic: false, unproven: false }));
    bad[pos] = review(pos, { novelty: 4 }, { local: true });
    const s = calibrationSummary(judgeCalibration(CALIBRATION_SET, bad));
    expect(s.ok).toBe(false);
    expect(s.positives).toEqual({ passed: CALIBRATION_SET.filter((i) => i.expect === "pass").length - 1, of: CALIBRATION_SET.filter((i) => i.expect === "pass").length });
    expect(s.misses.find((m) => m.startsWith("Crash Explainer"))).toMatch(/te basic.*te lokaal/);
    expect(s.misses.some((m) => /zou falen maar haalt/.test(m))).toBe(true);
    expect(s.line).toMatch(/criticus zit ernaast/);
  });
});
