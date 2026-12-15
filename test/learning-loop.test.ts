// The shared learning loop's pure rules: settings bounds (cap max €0.50), KPI trends, the experiment flow, hard gates
// for proposals (exact budget for paid tests, known KPI), and the keep/drop verdict.
import { describe, expect, it } from "vitest";
import { DEFAULT_LOOP, MAX_PAID_TEST_CENTS, canMove, experimentGates, kpiTrend, lensFor, loopSettings, verdictOf } from "../src/lib/learningLoop.js";

const kpis = [{ key: "views", label: "Views", better: "up" as const }, { key: "cpi", label: "CPI", better: "down" as const }];

describe("learning loop (pure)", () => {
  it("keeps settings within bounds: default €0.15, cap never above €0.50, at most 2 proposals a week", () => {
    expect(loopSettings(null)).toEqual(DEFAULT_LOOP);
    expect(DEFAULT_LOOP.capCents).toBe(15);
    expect(loopSettings({ capCents: 500, proposalsPerWeek: 9 })).toEqual({ capCents: 50, proposalsPerWeek: 2 });
    expect(loopSettings({ capCents: -3, proposalsPerWeek: "x" })).toEqual({ capCents: 0, proposalsPerWeek: 2 });
    expect(loopSettings({ capCents: "" })).toEqual(DEFAULT_LOOP);
  });

  it("compares the last 7 days with the 7 before, in the KPI's good direction", () => {
    const pts = [...Array(14)].map((_, i) => ({ day: `2026-12-${String(i + 2).padStart(2, "0")}`, value: i < 7 ? 100 : 150 }));
    const up = kpiTrend(pts, "up", "2026-12-15");
    expect(up.last7).toBe(150);
    expect(up.prev7).toBe(100);
    expect(up.changePct).toBe(50);
    expect(up.good).toBe(true);
    expect(kpiTrend(pts, "down", "2026-12-15").good).toBe(false);
    expect(kpiTrend([], "up", "2026-12-15")).toMatchObject({ latest: null, changePct: null, good: null });
  });

  it("only allows the flow proposed -> approved -> running -> measured -> kept/dropped (or rejected)", () => {
    expect(canMove("proposed", "approved")).toBe(true);
    expect(canMove("proposed", "running")).toBe(false);
    expect(canMove("approved", "running")).toBe(true);
    expect(canMove("running", "kept")).toBe(false);
    expect(canMove("measured", "dropped")).toBe(true);
    expect(canMove("kept", "running")).toBe(false);
  });

  it("gates proposals: known KPI, 3-42 days, a paid test needs an exact budget under the maximum, no twins, no hard-rule hits", () => {
    const base = { title: "Question hooks in the first second", hypothesis: "h", action: "Open every Short on the question", metric: "views", durationDays: 14 };
    const o = { kpis, pastTitles: [], lessons: [] };
    expect(experimentGates(base, o)).toEqual([]);
    expect(experimentGates({ ...base, metric: "likes" }, o)[0]).toMatch(/onbekende KPI/);
    expect(experimentGates({ ...base, durationDays: 90 }, o)[0]).toMatch(/duur/);
    expect(experimentGates({ ...base, paid: true }, o)[0]).toMatch(/exact dagbudget/);
    expect(experimentGates({ ...base, paid: true, dailyBudgetCents: 500 }, o)).toEqual([]);
    expect(experimentGates({ ...base, paid: true, dailyBudgetCents: MAX_PAID_TEST_CENTS }, o)[0]).toMatch(/budget boven/);
    expect(experimentGates({ ...base, dailyBudgetCents: 500 }, o)[0]).toMatch(/organische/);
    expect(experimentGates(base, { ...o, pastTitles: ["Question hooks in the first second!"] })[0]).toMatch(/eerdere test/);
    const hard = { key: "hard-x", rule: "geen TikTok", kind: "hard", polarity: "avoid", pattern: "\\btiktok\\b", status: "kept", origin: "seed", support: 0, against: 0, why: null };
    expect(experimentGates({ ...base, action: "Post on TikTok" }, { ...o, lessons: [hard] })[0]).toMatch(/hard-x/);
  });

  it("keeps a test only when it beats the baseline by the threshold in the good direction", () => {
    expect(verdictOf({ baseline: 100, result: 125, better: "up", minLiftPct: 20 })).toMatchObject({ verdict: "kept", liftPct: 25 });
    expect(verdictOf({ baseline: 100, result: 110, better: "up", minLiftPct: 20 }).verdict).toBe("dropped");
    expect(verdictOf({ baseline: 2, result: 1.5, better: "down", minLiftPct: 10 })).toMatchObject({ verdict: "kept", liftPct: -25 });
    expect(verdictOf({ baseline: 100, result: null, better: "up", minLiftPct: 10 }).verdict).toBe("dropped");
    expect(verdictOf({ baseline: 0, result: 5, better: "up", minLiftPct: 10 }).verdict).toBe("kept");
  });

  it("rotates the research lens by day", () => {
    const l = ["a", "b", "c"];
    const d = new Date("2026-12-15T05:00:00Z");
    expect(lensFor(l, d)).not.toBe(lensFor(l, new Date(d.getTime() + 86_400_000)));
    expect(lensFor([], d)).toBe("");
  });
});
