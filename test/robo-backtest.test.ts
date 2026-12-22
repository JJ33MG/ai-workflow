// The robo-investor's historical test (Jarne, 22 Dec: "zorg dat hij echt wel geoptimaliseerd wordt"). Runs the real
// backtest on the committed history and fails if the rules that run (DEFAULT_RULES) are not the ones the test keeps,
// or if the pass criteria of the design stop holding out of sample.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEFAULT_RULES, DESIGN_RULES, PROFILES } from "../src/lib/robo.js";
import { backtestReport, BENCH_6040, metrics, outlook, passes, quantile, seriesFrom, simulate, windows, type Series } from "../src/lib/roboBacktest.js";
import type { HistoryRow } from "../src/lib/roboData.js";

const history = JSON.parse(readFileSync(new URL("../src/data/roboHistory.json", import.meta.url), "utf8")) as { first: string; last: string; rows: HistoryRow[]; sources: unknown[] };

/** A tiny made-up history: equity +1%/month, bonds +0.3%, gold flat, cash +0.1%. */
function toy(months: number): Series {
  const m = Array.from({ length: months }, (_, i) => `2000-${String(i).padStart(3, "0")}`);
  const lv = (g: number) => m.map((_, i) => 100 * Math.pow(1 + g, i));
  return { months: m, level: { equity: lv(0.01), bonds: lv(0.003), gold: lv(0), cash: lv(0.001) }, cashRate: m.map(() => 0.012), cpi: lv(0.002), start: 0 };
}

describe("backtest engine", () => {
  it("compounds a fixed mix with running costs", () => {
    const s = toy(13);
    const run = simulate(s, BENCH_6040, 0, 12, { ter: { equity: 0, bonds: 0, gold: 0, cash: 0 }, trade: { equity: 0, bonds: 0, gold: 0, cash: 0 } });
    expect(run.values.at(-1)).toBeCloseTo(Math.pow(1 + 0.6 * 0.01 + 0.4 * 0.003, 12), 6);
    const m = metrics(run, s, 0);
    expect(m.maxDrawdown).toBe(0);
    expect(m.cagr).toBeCloseTo(Math.pow(1.0072, 12) - 1, 6);
  });
  it("splits the history in halves and computes quantiles", () => {
    const w = windows(toy(100));
    expect(w.first.to).toBe(w.second.from);
    expect(quantile([1, 2, 3, 4, 5], 0.5)).toBe(3);
    expect(quantile([0, 10], 0.1)).toBeCloseTo(1, 10);
  });
  it("the design's pass test: at most 1 pp less return and a drawdown 25% shallower", () => {
    const base = { cagr: 0.08, maxDrawdown: -0.2 } as Parameters<typeof passes>[0];
    expect(passes({ ...base, cagr: 0.075, maxDrawdown: -0.14 }, base).ok).toBe(true);
    expect(passes({ ...base, cagr: 0.065, maxDrawdown: -0.1 }, base).ok).toBe(false);
    expect(passes({ ...base, maxDrawdown: -0.16 }, base).ok).toBe(false);
  });
  it("a deposit plan over flat returns gives back exactly what went in", () => {
    const s = toy(130);
    s.level.equity = s.level.equity.map(() => 100);
    s.level.bonds = s.level.equity; s.level.gold = s.level.equity; s.level.cash = s.level.equity;
    const zero = { equity: 0, bonds: 0, gold: 0, cash: 0 };
    const run = simulate(s, { kind: "robo", profile: "gebalanceerd", rules: DEFAULT_RULES }, 0, 129, { ter: zero, trade: zero });
    const o = outlook(s, run, 0, "gebalanceerd", 200);
    expect(o.deposits[0]).toMatchObject({ years: 5, deposited: 12_000, p50: 12_000 });
    expect(o.lossChance1y).toBe(0);
  });
});

describe("the real test on 1999-2026 (public-domain data)", () => {
  const r = backtestReport(history.rows, DESIGN_RULES);

  it("covers more than 20 years, from February 1999", () => {
    expect(r.data.first).toBe("1999-01");
    expect(r.data.months).toBeGreaterThan(20 * 12);
    expect(history.sources.length).toBeGreaterThanOrEqual(5);
  });

  it("keeps exactly the rules that run: trend filter on, volatility target and drawdown stop off", () => {
    expect(r.rules.map((x) => [x.rule, x.keep])).toEqual([["trend", true], ["vol", false], ["drawdown", false]]);
    expect(r.chosen.trend.on).toBe(DEFAULT_RULES.trend.on);
    expect(r.chosen.vol.on).toBe(DEFAULT_RULES.vol.on);
    expect(r.chosen.drawdown.on).toBe(DEFAULT_RULES.drawdown.on);
    expect({ ...r.chosen.trend, on: true }).toEqual({ ...DEFAULT_RULES.trend, on: true });
    expect(r.chosen.bandPp).toBe(DEFAULT_RULES.bandPp);
  });

  it("passes the design's criteria out of sample (since 2007) and over the whole test, and says it fails 2013-2026", () => {
    expect(r.pass.oos.ok).toBe(true);
    expect(r.pass.full.ok).toBe(true);
    expect(r.pass.second.ok).toBe(false); // no deep fall in that half: reported, not hidden
    const [b6040] = r.benchmarks;
    expect(r.robo.oos.sharpe).toBeGreaterThan(b6040.oos.sharpe);
    expect(r.robo.oos.maxDrawdown).toBeGreaterThan(b6040.oos.maxDrawdown);
  });

  it("gives a saver's view per profile: rolling returns, worst year, deepest fall, deposit plans", () => {
    expect(r.outlooks.map((o) => o.profile)).toEqual(["rustig", "gebalanceerd", "groei"]);
    for (const o of r.outlooks) {
      expect(o.rolling.map((x) => x.years)).toEqual([1, 5, 10]);
      for (const x of o.rolling) expect(x.nominal.p10).toBeLessThanOrEqual(x.nominal.p90);
      expect(o.deposits.map((d) => d.deposited)).toEqual([12_000, 24_000, 48_000]);
      expect(o.worstYear.ret).toBeLessThan(0);
      expect(o.inflationPerYear).toBeGreaterThan(0.015);
    }
    // calmer profile = shallower worst fall
    expect(r.outlooks[0].deepest.drawdown).toBeGreaterThan(r.outlooks[2].deepest.drawdown);
    expect(r.curve.length).toBe(r.data.months + 1);
    expect(PROFILES[r.profile].label).toBe("Gebalanceerd");
  });

  it("is not built on the look-ahead of averaged prices: the extra month of delay is in", () => {
    const lag0 = r.sensitivity.find((x) => /zonder extra maand/.test(x.name))!;
    expect(lag0.note).toMatch(/flatteert/);
    const s = seriesFrom(history.rows);
    expect(s.level.equity.length).toBe(history.rows.length);
  });
});
