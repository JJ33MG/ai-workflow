// Beleggingsradar (crypto) on the shared learning loop, pure parts: the score split into its seven parts and recomputed
// with other weights (live weights give exactly the live score); its daily top 5 against bitcoin 7 and 30 days later
// (the existing signalCheck) as KPIs; which signals predicted a coin beating bitcoin (paper study); weight variants tested
// on the price history in two halves; the pick that may be proposed; the hard rules (never trading, never certain).
import { describe, expect, it } from "vitest";
import { agents } from "../src/agents/index.js";
import { SCHEDULE } from "../src/scheduler.js";
import { experimentGates } from "../src/lib/learningLoop.js";
import { type Snapshot, signalCheck } from "../src/lib/cryptoReport.js";
import { computeSignals } from "../src/lib/cryptoSignals.js";
import {
  INVEST_HARD_LESSONS, INVEST_KPIS, INVEST_LENSES, LIVE_WEIGHTS, PARTS, type WeightTest, edgeWith, freshOutcomes, investMetrics, investStudy, normalize, outcomeRows,
  pickCandidate, scoreWith, weightCandidates, weightTest,
} from "../src/lib/investLearning.js";
import { clashes, nightTimes } from "./scheduleHelper.js";

const day = (n: number) => new Date(Date.UTC(2026, 9, 1) + n * 86_400_000).toISOString().slice(0, 10);

/** A price path: steady trend `mu` per day with a wiggle of size `vol`. */
const path = (n: number, mu: number, vol: number, seed: number) => {
  const out = [100];
  for (let i = 1; i < n; i++) out.push(out[i - 1] * (1 + mu + vol * Math.sin(i * 1.7 + seed)));
  return out;
};

/** 60 daily snapshots of 8 coins: 4 calm risers (beat BTC) and 4 wild fallers; scores from the real signals. */
function history(): Snapshot[] {
  const n = 320;
  const btc = path(n, 0.001, 0.01, 0);
  const coins = ["A", "B", "C", "D", "E", "F", "G", "H"].map((b, k) => ({ product: `${b}-EUR`, closes: k < 4 ? path(n, 0.004, 0.005, k) : path(n, -0.002, 0.06, k) }));
  const snaps: Snapshot[] = [];
  for (let d = 260; d < n; d++) {
    const list = [{ product: "BTC-EUR", closes: btc }, ...coins].map((c) => {
      const { days: _d, ...s } = computeSignals(c.product, c.closes.slice(0, d + 1), btc.slice(0, d + 1));
      return { ...s, base: c.product.split("-")[0] };
    }).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
    snaps.push({ day: day(d), candleDay: day(d), at: `${day(d)}T07:00:00Z`, coins: list, top5: list.filter((c) => c.score != null).slice(0, 5).map((c) => c.product), portfolio: null });
  }
  return snaps;
}

describe("Beleggingsradar learning (pure)", () => {
  it("live weights give exactly the live score; other weights recompute it; weights normalise to 100", () => {
    const h = history();
    for (const c of h.at(-1)!.coins) expect(scoreWith(c, LIVE_WEIGHTS)).toBe(c.score);
    const onlyTrend = normalize({ ...Object.fromEntries(PARTS.map((p) => [p.key, 0])), trend200: 1 } as typeof LIVE_WEIGHTS);
    expect(onlyTrend.trend200).toBe(100);
    const up = h.at(-1)!.coins.find((c) => c.product === "A-EUR")!;
    expect(scoreWith(up, onlyTrend)).toBe(up.aboveMa200 ? 100 : 0);
    expect(Object.values(normalize({ ...LIVE_WEIGHTS, calm: 30 })).reduce((a, b) => a + b, 0)).toBe(100);
    expect(scoreWith({ ...up, vol30: null }, LIVE_WEIGHTS)).toBeNull();
  });

  it("the rescored top 5 with live weights matches the stored signalCheck; outcomes per coin-day against BTC", () => {
    const h = history();
    const sc = signalCheck(h, 7);
    const e = edgeWith(h, LIVE_WEIGHTS, 7);
    expect(e.checks).toBe(sc.total);
    expect(e.hits).toBe(sc.hits);
    expect(e.edge).toBeCloseTo((sc.avgEdge ?? 0) * 100, 6);
    const rows = outcomeRows(h, 7);
    expect(rows.every((r) => r.product !== "BTC-EUR")).toBe(true);
    expect(rows.filter((r) => r.day === h[0].day)).toHaveLength(8);
    expect(rows.find((r) => r.product === "A-EUR")?.beat).toBe(1);
  });

  it("KPIs: top 5 vs BTC after 7 and 30 days, score spread, paper vs live", () => {
    const h = history();
    const today = h.at(-1)!.day;
    const m = investMetrics(h, { weights: LIVE_WEIGHTS, since: null }, today);
    expect(Object.keys(m).sort()).toEqual(INVEST_KPIS.map((k) => k.key).sort());
    expect(m.checks_7d).toBe(24); // reports 31..7 days old
    expect(m.top5_hit_7d).toBeGreaterThan(50);
    expect(m.top5_hit_30d).not.toBeNull();
    expect(m.score_spread_7d).toBeGreaterThan(0);
    expect(m.paper_vs_live_7d).toBe(0);
    expect(investMetrics([], { weights: LIVE_WEIGHTS, since: null }, today)).toMatchObject({ checks_7d: 0, top5_hit_7d: null, paper_vs_live_7d: null });
  });

  it("paper study: which signals predicted beating BTC; tables per score group and the paper weights", () => {
    const h = history();
    const s = investStudy(h, h.at(-1)!.day, null, LIVE_WEIGHTS);
    expect(s.findings.find((f) => f.key === "calm")?.verdict).toBe("a");
    expect(s.groups.map((g) => g.title)).toEqual(["Per score-groep (7 dagen later)", "Score-gewichten: live en op papier"]);
    expect(freshOutcomes(h, h.at(-1)!.day)).toBe(7);
  });

  it("weight variants on the price history in two halves; a variant is picked only when it wins in both", () => {
    const n = 700;
    const btc = path(n, 0.001, 0.01, 0);
    const series = new Map([["BTC-EUR", btc], ["A-EUR", path(n, 0.003, 0.004, 1)], ["B-EUR", path(n, 0.002, 0.03, 2)], ["C-EUR", path(n, -0.001, 0.05, 3)], ["D-EUR", path(n, 0.0005, 0.02, 4)], ["E-EUR", path(n, 0.001, 0.008, 5)], ["F-EUR", path(n, 0, 0.04, 6)]]
      .map(([p, c]) => [p as string, (c as number[]).map((close, i) => ({ day: day(i), close }))]));
    const cands = weightCandidates(LIVE_WEIGHTS);
    expect(cands[0].key).toBe("paper");
    expect(cands).toHaveLength(1 + 2 * PARTS.length);
    const t = weightTest(series, cands, { days: 400, step: 7 })!;
    expect(t.rows).toHaveLength(cands.length);
    expect(t.half).toBeGreaterThanOrEqual(20);
    expect(t.rows.every((r) => r.is7 != null && r.oos7 != null)).toBe(true);
    const base = { steps: 60, half: 30, from: day(0), to: day(1), rows: [] } as WeightTest;
    const row = (key: string, is7: number, oos7: number, oosHit = 55) => ({ key, label: key, weights: LIVE_WEIGHTS, is7, oos7, oosHit, oos30: 0 });
    expect(pickCandidate({ ...base, rows: [row("paper", 0.5, 0.5), row("a", 0.9, 1.2), row("b", 1.5, 0.6)] })?.key).toBe("a");
    expect(pickCandidate({ ...base, rows: [row("paper", 0.5, 0.5), row("b", 0.4, 2)] })).toBeNull(); // loses the first half
    expect(pickCandidate({ ...base, half: 10, rows: [row("paper", 0.5, 0.5), row("a", 0.9, 1.2)] })).toBeNull(); // too few weeks
    expect(pickCandidate({ ...base, rows: [row("paper", 0.5, 0.5), row("a", 0.9, 1.2)] }, [JSON.stringify(LIVE_WEIGHTS)])).toBeNull(); // tried before
  });

  it("hard rules block trading, leverage and certainty", () => {
    const lessons = INVEST_HARD_LESSONS.map((l) => ({ ...l, status: "kept", support: 0, against: 0, origin: "seed" }));
    const o = { kpis: INVEST_KPIS, pastTitles: [], lessons };
    const base = { title: "t", hypothesis: "h", metric: "paper_vs_live_7d", durationDays: 28 };
    expect(experimentGates({ ...base, action: "Buy the top 5 every Monday" }, o).join()).toMatch(/hard-invest-no-trade/);
    expect(experimentGates({ ...base, action: "Use 3x leverage on the best coin" }, o).join()).toMatch(/hard-invest-no-trade/);
    expect(experimentGates({ ...base, action: "Momentum is a guaranteed winner" }, o).join()).toMatch(/hard-invest-honest/);
    expect(experimentGates({ ...base, action: "Alleen de papierscore met momentum 90 dagen dubbel zo zwaar" }, o)).toEqual([]);
    expect(INVEST_LENSES.length).toBeGreaterThanOrEqual(8);
  });

  it("runs on the invest agent at night without clashing, never as a chat task", () => {
    const a = agents.get("invest");
    const mine = SCHEDULE.filter((s) => s.agentId === "invest" && s.type.startsWith("learn_"));
    expect(mine.map((s) => s.type)).toEqual(["learn_daily", "learn_propose", "learn_retro"]);
    for (const s of mine) {
      expect(a?.handlers[s.type]).toBeTypeOf("function");
      expect(a?.chatTasks).not.toContain(s.type);
      expect(nightTimes(s.cron), s.cron).toBe(true);
      expect(clashes(s, SCHEDULE), s.cron).toEqual([]);
    }
  });
});
