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
