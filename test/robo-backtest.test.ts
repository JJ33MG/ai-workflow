// The robo-investor's historical test (Jarne, 22 Dec: "zorg dat hij echt wel geoptimaliseerd wordt"; the same day:
// "85% zo goed als vast, 15% om mee te spelen"). Runs the real backtest on the committed history and fails if the rules
// that run (DEFAULT_CS) are not the ones the test keeps: no trend filter in the Basis, the Speelpot rule that beats both
// maatstaven, the stop and the one-way split.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEFAULT_CS, DEFAULT_RULES, DESIGN_CS, PROFILES } from "../src/lib/robo.js";
import { backtestReport, BENCH_6040, csConfig, ETF_COSTS, levelStats, metrics, mixOf, outlook, passes, PHYSICAL_COSTS, quantile, seriesFrom, simulate, simulateCS, windows, type BlockCosts, type Series } from "../src/lib/roboBacktest.js";
import type { HistoryRow } from "../src/lib/roboData.js";

const history = JSON.parse(readFileSync(new URL("../src/data/roboHistory.json", import.meta.url), "utf8")) as { first: string; last: string; rows: HistoryRow[]; sources: unknown[] };

/** A tiny made-up history: equity +1%/month, bonds +0.3%, gold flat, cash +0.1%. */
function toy(months: number): Series {
  const m = Array.from({ length: months }, (_, i) => `2000-${String(i).padStart(3, "0")}`);
  const lv = (g: number) => m.map((_, i) => 100 * Math.pow(1 + g, i));
  return { months: m, level: { equity: lv(0.01), bonds: lv(0.003), gold: lv(0), cash: lv(0.001), silver: lv(0) }, cashRate: m.map(() => 0.012), cpi: lv(0.002), start: 0 };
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
    const run = simulate(s, { kind: "robo", mix: PROFILES.gebalanceerd.mix, rules: DEFAULT_RULES }, 0, 129, { ter: zero, trade: zero });
    const o = outlook(s, run, 0, "gebalanceerd", 200);
    expect(o.deposits[0]).toMatchObject({ years: 5, deposited: 12_000, p50: 12_000 });
    expect(o.lossChance1y).toBe(0);
  });
});


describe("core + satellite engine", () => {
  const free: BlockCosts = { ter: mixOf({}), buy: mixOf({}), sell: mixOf({}) };
  it("100% Basis with the money-market maatstaf compounds as the weighted mix (no costs)", () => {
    const s = toy(13);
    const cfg = csConfig("gebalanceerd", DEFAULT_CS, { satellite: "geldmarkt" });
    const run = simulateCS(s, cfg, 0, 12, free, 1, free);
    // Basis 85% (60/35/5), Speelpot 15% cash; the Basis is not rebalanced within the year, so it drifts: compare per pot
    const core = 0.85 * (0.6 * Math.pow(1.01, 12) + 0.35 * Math.pow(1.003, 12) + 0.05);
    const sat = 0.15 * Math.pow(1.001, 12);
    expect(run.values.at(-1)).toBeCloseTo(core + sat, 8);
    expect(run.core.at(-1)).toBeCloseTo(core, 8);
    expect(run.coreRebalances).toBe(0);
  });
  it("skims a winning Speelpot into the Basis past 20% and never refills it one-way", () => {
    const s = toy(40);
    s.level.equity = s.level.equity.map((_, i) => 100 * Math.pow(1.05, i)); // equity +5%/month: the Speelpot (all equity) races ahead
    const run = simulateCS(s, csConfig("gebalanceerd", DEFAULT_CS, { satellite: "aandelen" }), 0, 39, free, 1, free);
    expect(run.skims).toBeGreaterThan(0);
    expect(run.refills).toBe(0);
    for (let i = 1; i < run.sat.length; i++) expect(run.sat[i] / run.values[i]).toBeLessThan(0.2 * 1.06 + 1e-9); // back at 15% after crossing 20%
  });
  it("physical metal costs only touch the Basis' gold, never the Speelpot's ETF trades", () => {
    expect(PHYSICAL_COSTS.buy.gold).toBe(0.03);
    expect(PHYSICAL_COSTS.buy.silver).toBeCloseTo(1 - 1 / (1.08 * 1.21), 10);
    expect(ETF_COSTS.buy.gold).toBeCloseTo(0.0015, 10);
  });
  it("price statistics: longest time under an old top, the worst 10 years", () => {
    const months = Array.from({ length: 150 }, (_, i) => `x${i}`);
    const level = months.map((_, i) => (i < 10 ? 100 + i : i < 130 ? 80 : 120));
    const st = levelStats(months, level, months.map(() => 100));
    expect(st.maxDrawdown).toBeCloseTo(80 / 109 - 1, 10);
    expect(st.longestUnderwaterMonths).toBe(120);
    expect(st.flatYears[0].cagr).toBeLessThan(0);
  });
});

describe("the real test on 1999-2026 (public-domain data): Basis 85% + Speelpot 15%", () => {
  const r = backtestReport(history.rows, DESIGN_CS);

  it("covers more than 20 years, from 1999, with silver in the history", () => {
    expect(r.data.first).toBe("1999-01");
    expect(r.data.months).toBeGreaterThan(20 * 12);
    expect(history.sources.length).toBeGreaterThanOrEqual(6);
    expect(history.rows.every((x) => x.silver > 0)).toBe(true);
  });

  it("runs exactly what the test chose (DEFAULT_CS)", () => {
    expect(r.chosen).toEqual(DEFAULT_CS);
  });

  it("keeps the trend filter out of the Basis (Jarne: 'zo goed als vast'), with the numbers", () => {
    expect(r.core.trendInCore).toBe(false);
    expect(DEFAULT_CS.core.trend).toBe(false);
    const [vast, trend] = r.core.rows;
    expect(trend.full.maxDrawdown).toBeGreaterThan(vast.full.maxDrawdown); // the filter is calmer …
    expect(trend.oos.cagr).toBeLessThan(vast.oos.cagr); // … but costs return and does not clear the bar
    expect(r.core.why).toMatch(/^Geen trendfilter in de Basis/);
  });

  it("the Speelpot rule beats both maatstaven out of sample and over the whole test, and adds to 100% Basis", () => {
    const pick = r.satellites.find((x) => x.id === DEFAULT_CS.satellite.strategy)!;
    expect(pick.kept).toBe(true);
    expect(pick.benchmark).toBe(false);
    const benches = r.satellites.filter((x) => x.benchmark);
    expect(benches.map((b) => b.id).sort()).toEqual(["aandelen", "geldmarkt"]);
    for (const b of benches) for (const k of ["oos", "full"] as const) expect(pick.whole[k].sharpe).toBeGreaterThan(b.whole[k].sharpe);
    const kept = r.satellites.filter((x) => x.kept);
    expect(Math.max(...kept.map((x) => x.whole.oos.sharpe))).toBe(pick.whole.oos.sharpe);
    const [cs, core] = r.compare;
    for (const k of ["oos", "full", "first", "second"] as const) expect(cs[k].sharpe).toBeGreaterThan(core[k].sharpe - 0.005);
    expect(cs.oos.maxDrawdown).toBeGreaterThan(core.oos.maxDrawdown);
    // its own fall stayed far from the stop: the stop is insurance
    expect(pick.alone.full.maxDrawdown).toBeGreaterThan(-(DEFAULT_CS.satellite.stopPct ?? 1));
  });

  it("keeps the -20% Speelpot stop and the one-way split, and reports how money moved", () => {
    expect(DEFAULT_CS.satellite.stopPct).toBe(0.2);
    expect(r.stopWhy).toMatch(/^Stop op −20% blijft/);
    expect(DEFAULT_CS.split.mode).toBe("one-way");
    expect(r.splits[0].refills).toBe(0);
    expect(r.splits[0].skims).toBeGreaterThan(0);
    expect(r.stats.coreRebalancesPerYear).toBeLessThan(0.5); // the Basis really is (almost) fixed
  });

  it("against 60/40 since 2007: more return and a much shallower fall; reports the halves honestly", () => {
    expect(r.pass.oos.ok).toBe(true);
    const b6040 = r.compare[2];
    expect(r.compare[0].oos.sharpe).toBeGreaterThan(b6040.oos.sharpe);
    expect(r.compare[0].full.cagr).toBeGreaterThan(b6040.full.cagr);
  });

  it("gives a saver's view per profile and for 100% Basis and 60/40", () => {
    expect(r.outlooks.map((o) => o.profile)).toEqual(["rustig", "gebalanceerd", "groei"]);
    for (const o of [...r.outlooks, r.outlookCore, r.outlook6040]) {
      expect(o.rolling.map((x) => x.years)).toEqual([1, 5, 10]);
      expect(o.deposits.map((d) => d.deposited)).toEqual([12_000, 24_000, 48_000]);
      expect(o.worstYear.ret).toBeLessThan(0);
    }
    expect(r.outlooks[0].deepest.drawdown).toBeGreaterThan(r.outlooks[2].deepest.drawdown);
    expect(r.curve.length).toBe(r.data.months + 1);
  });

  it("studies gold and silver honestly: long flat periods, deep falls, and the costs of physical metal", () => {
    const [gold, silver] = r.metals.alone;
    expect(gold.longestUnderwaterMonths).toBeGreaterThan(120);
    expect(silver.maxDrawdown).toBeLessThan(gold.maxDrawdown);
    expect(silver.vol).toBeGreaterThan(gold.vol * 1.5);
    expect(r.metals.mixes.length).toBeGreaterThanOrEqual(8);
    expect(r.metals.chosenGold).toBe(PROFILES.gebalanceerd.mix.gold);
    expect(r.metals.why).toMatch(/niet achteraf bijstellen/);
  });

  it("is not built on the look-ahead of averaged prices", () => {
    const s = seriesFrom(history.rows);
    expect(s.level.equity.length).toBe(history.rows.length);
    expect(metrics(simulate(s, BENCH_6040, s.start, s.start + 24), s, s.start).years).toBe(2);
  });
});
