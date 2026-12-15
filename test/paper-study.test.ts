// Paper studies on our own numbers (Every agent learns, Jarne 15 Dec): a split of our own videos or e-mails in two groups,
// a verdict only with enough rows on both sides and a clear difference, and lesson signals from the verdict (the winning
// side supported, the losing side contradicted). No model, no network.
import { describe, expect, it } from "vitest";
import { type SplitDef, compareSplit, findingSignals, median, runSplits, sameStudy } from "../src/lib/paperStudy.js";

interface Row { q: boolean; v: number }
const split: SplitDef<Row> = { key: "question", question: "Titel als vraag?", a: "vraag", b: "geen vraag", side: (r) => (r.q ? "a" : "b"), ruleA: "Vraagtitels winnen.", ruleB: "Gewone titels winnen." };
const rows = (qs: number[], ns: number[]): Row[] => [...qs.map((v) => ({ q: true, v })), ...ns.map((v) => ({ q: false, v }))];

describe("paper study", () => {
  it("median of odd and even lists, null when empty", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 2, 3])).toBe(2.5);
    expect(median([])).toBeNull();
  });

  it("A wins with enough rows and a lift above the threshold (medians)", () => {
    const f = compareSplit(rows([100, 120, 90, 110], [50, 60, 40, 55]), split, (r) => r.v, { agg: "median", minN: 4, minLiftPct: 30 });
    expect(f).toMatchObject({ nA: 4, nB: 4, valueA: 105, valueB: 52.5, liftPct: 100, verdict: "a" });
  });

  it("B wins the other way round; too few rows or too small a gap is unclear", () => {
    expect(compareSplit(rows([10, 12, 9, 11], [50, 60, 40, 55]), split, (r) => r.v, { agg: "median", minN: 4, minLiftPct: 30 }).verdict).toBe("b");
    const few = compareSplit(rows([100, 120, 90], [50, 60, 40, 55]), split, (r) => r.v, { agg: "median", minN: 4, minLiftPct: 30 });
    expect(few.verdict).toBe("unclear");
    expect(few.why).toMatch(/te weinig/);
    expect(compareSplit(rows([100, 100, 100, 100], [90, 90, 90, 90]), split, (r) => r.v, { agg: "median", minN: 4, minLiftPct: 30 }).verdict).toBe("unclear");
  });

  it("rates (mean of 0/1) need a minimum number of events on the winning side", () => {
    const one = compareSplit(rows([1, 0, 0, 0], [0, 0, 0, 0]), split, (r) => r.v, { agg: "mean", minN: 4, minLiftPct: 50, minEvents: 2 });
    expect(one.verdict).toBe("unclear");
    const two = compareSplit(rows([1, 1, 0, 0], [0, 0, 0, 0]), split, (r) => r.v, { agg: "mean", minN: 4, minLiftPct: 50, minEvents: 2 });
    expect(two).toMatchObject({ verdict: "a", valueA: 0.5, valueB: 0, liftPct: null });
  });

  it("rows a split leaves out (side null) count on neither side", () => {
    const s: SplitDef<Row> = { ...split, side: (r) => (r.v > 1000 ? null : r.q ? "a" : "b") };
    expect(runSplits([...rows([100, 120, 90, 110], [50, 60, 40, 55]), { q: true, v: 5000 }], [s], (r) => r.v, { agg: "median", minN: 4, minLiftPct: 30 })[0].nA).toBe(4);
  });

  it("signals: the winner supported with its rule, the loser contradicted; unclear gives nothing", () => {
    const f = compareSplit(rows([100, 120, 90, 110], [50, 60, 40, 55]), split, (r) => r.v, { agg: "median", minN: 4, minLiftPct: 30 });
    expect(findingSignals([f], "week 51")).toEqual([
      { key: "taste-paper-question-a", dir: "support", rule: "Vraagtitels winnen.", polarity: "prefer", why: expect.stringMatching(/week 51/) },
      { key: "taste-paper-question-b", dir: "against", why: expect.stringMatching(/week 51/) },
    ]);
    expect(findingSignals([{ ...f, verdict: "unclear" }], "x")).toEqual([]);
  });

  it("two studies are the same when only the time differs", () => {
    const f = compareSplit(rows([100, 120, 90, 110], [50, 60, 40, 55]), split, (r) => r.v, { agg: "median", minN: 4, minLiftPct: 30 });
    const a = { at: "2026-12-15T00:00:00Z", sample: "8", metric: "views", findings: [f], groups: [] };
    expect(sameStudy(a, { ...a, at: "2026-12-16T00:00:00Z" })).toBe(true);
    expect(sameStudy(a, { ...a, sample: "9" })).toBe(false);
    expect(sameStudy(null, a)).toBe(false);
    // jsonb gives the keys back in another order
    const reordered = JSON.parse(JSON.stringify({ groups: a.groups, findings: a.findings.map((x) => Object.fromEntries(Object.entries(x).reverse())), metric: a.metric, sample: a.sample, at: "z" }));
    expect(sameStudy(a, reordered)).toBe(true);
  });
});
