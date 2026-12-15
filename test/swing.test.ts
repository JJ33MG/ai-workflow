// The swing test on paper (Jarne, 15 Dec): the engine (no look-ahead, an exit plan for every position and honoured,
// rotation into BTC, sizing and caps), the levers (only kept when better on what the choice never saw), and a source
// check that nothing in the swing code can reach an order or trading endpoint. Pure; the jobs are in swing-db.test.ts.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { rng, searchLevers, type Metrics, type Pair } from "../src/lib/leverReplay.js";
import { BTC, type Bar, COST, DEFAULT_PARAMS, MAX_SHARE, Market, type SwingParams, addDays, emptyState, holdBtc, runSwing, signalsAt, stepDay, tradeReview, warmup } from "../src/lib/swing.js";
import { SWING_DEFAULTS, SWING_LEVERS, SWING_RULES, foldCheck, paramsOf, runSwingExperiment, swingWithDefaults } from "../src/lib/swingLevers.js";

const D0 = "2024-01-01";

/** Daily bars: a random walk with a drift that changes every 120 days, per coin (deterministic). */
function walk(seed: number, n: number, vol = 0.035, startPx = 100): Bar[] {
  const r = rng(seed);
  let px = startPx;
  const out: Bar[] = [];
  for (let i = 0; i < n; i++) {
    const drift = Math.sin((i / 120) * Math.PI + seed) * 0.006;
    const ret = drift + (r() - 0.5) * 2 * vol;
    const o = px, c = px * (1 + ret);
    const h = Math.max(o, c) * (1 + r() * vol * 0.6), l = Math.min(o, c) * (1 - r() * vol * 0.6);
    out.push({ day: addDays(D0, i), o, h, l, c });
    px = c;
  }
  return out;
}
function market(n = 900, coins = 10): Market {
  const s = new Map<string, Bar[]>([[BTC, walk(1, n, 0.025, 40000)]]);
  for (let k = 0; k < coins; k++) s.set(`C${k}`, walk(10 + k, n, 0.04 + (k % 3) * 0.01, 10 + k));
  return new Market(s);
}
const loose: SwingParams = { ...DEFAULT_PARAMS, rs: "uit", regime: "uit", maSlow: 100, maFast: 20 };

describe("swing engine", () => {
  it("indicators and signals never read a later bar (no look-ahead)", () => {
    const m = market();
    const cut = addDays(D0, 600);
    // Same past, a wild different future after the cut.
    const future = new Map([...m.series].map(([c, bars]) => [c, bars.map((b) => (b.day > cut ? { ...b, o: b.o * 3, h: b.h * 5, l: b.l * 0.2, c: b.c * 0.1 } : b))]));
    const m2 = new Market(future);
    for (const day of [addDays(D0, 300), addDays(D0, 450), cut]) expect(signalsAt(m2, day, loose, new Set())).toEqual(signalsAt(m, day, loose, new Set()));
    const a = runSwing(m, loose, { from: addDays(D0, 200), to: addDays(cut, 1) });
    const b = runSwing(m2, loose, { from: addDays(D0, 200), to: addDays(cut, 1) });
    expect(b.curve).toEqual(a.curve);
    expect(b.trades).toEqual(a.trades);
    expect(a.metrics.n).toBeGreaterThan(5);
    // And a window never reads a bar from its end on: the full run up to the cut is the same as the cut run.
    const full = runSwing(m, loose, { from: addDays(D0, 200), to: addDays(D0, 900) });
    expect(full.curve.slice(0, a.curve.length)).toEqual(a.curve);
  });

  it("fills at the next open, after the signal day", () => {
    const m = market();
    const r = runSwing(m, loose, { from: addDays(D0, 200), to: addDays(D0, 900) });
    for (const t of r.trades) {
      expect(t.openDay > t.signalDay).toBe(true);
      expect(t.entry).toBe(m.bar(t.coin, t.openDay)!.o);
    }
  });

  it("every position has its whole exit plan at entry, and the plan is honoured", () => {
    const m = market();
    const st = emptyState();
    const seen = new Map<string, { stop: number }>();
    for (const day of m.days.filter((d) => d >= addDays(D0, 200))) {
      const before = new Map(st.positions.map((p) => [p.id, p.stop]));
      const ev = stepDay(m, st, day, loose);
      for (const p of ev.filled) {
        expect(p.plan.stop0).toBeLessThan(p.entry);
        expect(p.plan.stop0).toBeGreaterThan(0);
        expect(p.plan.tp).toBeGreaterThan(p.entry);
        expect(p.plan.timeDay).toBe(addDays(p.openDay, loose.timeDays));
        expect(p.plan.text).toHaveLength(4);
        expect(p.plan.text.join(" ")).not.toMatch(/undefined|NaN/);
      }
      for (const p of st.positions) {
        // The stop never goes down, the time stop is never passed, the stop is never left standing under a low.
        if (before.has(p.id)) expect(p.stop).toBeGreaterThanOrEqual(before.get(p.id)!);
        expect(day < p.plan.timeDay).toBe(true);
        seen.set(p.id, { stop: p.stop });
      }
      for (const c of ev.closed) {
        const bar = m.bar(c.coin, day)!;
        if (!/tijdstop/.test(c.exitReason) && /stop/.test(c.exitReason)) {
          expect(bar.l).toBeLessThanOrEqual(before.get(c.id) ?? c.plan.stop0);
          expect(c.sales.at(-1)!.px).toBeLessThanOrEqual(before.get(c.id) ?? c.plan.stop0);
        }
        expect(tradeReview(c).honoured).toBe(true);
        expect(c.closeDay <= c.plan.timeDay).toBe(true);
      }
    }
    expect(seen.size).toBeGreaterThan(5);
  });

  it("realised profits rotate into BTC by the chosen share, and the BTC holding is part of the value", () => {
    const m = market();
    const w = { from: addDays(D0, 200), to: addDays(D0, 900) };
    const none = runSwing(m, { ...loose, rotate: 0 }, w);
    const half = runSwing(m, { ...loose, rotate: 0.5 }, w);
    expect(none.state.btcUnits).toBe(0);
    expect(none.metrics.rotatedEur).toBe(0);
    expect(half.state.btcUnits).toBeGreaterThan(0);
    const profits = [...half.trades, ...half.state.positions].flatMap((t) => t.sales).filter((s) => s.pnlEur > 0).reduce((a, s) => a + s.pnlEur, 0);
    expect(half.metrics.rotatedEur).toBeGreaterThan(0);
    expect(half.metrics.rotatedEur).toBeLessThanOrEqual(profits * 0.5 + 0.5);
    expect(half.metrics.btcEur).toBeGreaterThan(0);
    // A single profitable close: exactly the share goes in, bought at that day's BTC close after the cost.
    const st = emptyState();
    const day = addDays(D0, 400);
    const bar = m.bar("C1", day)!;
    st.positions.push({ id: "x", coin: "C1", setup: "uitbraak", signalDay: day, openDay: addDays(day, -10), entry: bar.l * 0.5, stakeEur: 10, cost: COST,
      plan: { stop0: bar.l * 0.1, risk: bar.l * 0.4, tp: null, timeDay: day, trail: "atr4", text: [] }, stop: bar.l * 0.1, best: bar.l, tpDone: false, soldShare: 0, realizedEur: 0, fundingEur: 0, feesEur: 0, rotatedEur: 0, lastPx: bar.l, hi: bar.l, lo: bar.l, features: {}, reason: "", sales: [] });
    st.cash = 90;
    const ev = stepDay(m, st, day, { ...loose, rotate: 0.5, maxPos: 1 });
    expect(ev.closed[0].exitReason).toMatch(/tijdstop/);
    const pnl = ev.closed[0].sales[0].pnlEur;
    expect(st.rotatedEur).toBeCloseTo(pnl * 0.5, 1);
    expect(st.btcUnits).toBeCloseTo((st.rotatedEur * (1 - COST)) / m.bar(BTC, day)!.c, 8);
  });

  it("sizes by risk: a stop-out costs about the risk share, never more than the cap, never more than the open slots", () => {
    const m = market();
    for (const riskPct of [0.005, 0.01, 0.02]) {
      for (const maxPos of [3, 5]) {
        const st = emptyState();
        for (const day of m.days.filter((d) => d >= addDays(D0, 200))) {
          const eq = st.lastEquity;
          const ev = stepDay(m, st, day, { ...loose, riskPct, maxPos });
          expect(st.positions.length).toBeLessThanOrEqual(maxPos);
          expect(st.pending.length).toBeLessThanOrEqual(maxPos - st.positions.length);
          for (const p of ev.filled) {
            expect(p.stakeEur).toBeLessThanOrEqual(eq * MAX_SHARE + 0.01);
            const lossAtStop = p.stakeEur * (1 - ((p.plan.stop0 * (1 - COST)) / (p.entry * (1 + COST))));
            expect(lossAtStop).toBeLessThanOrEqual(eq * riskPct + 0.02);
          }
        }
      }
    }
  });

  it("BTC holding and the replay are after costs; costs and funding are counted", () => {
    const m = market();
    const w = { from: addDays(D0, 200), to: addDays(D0, 900) };
    const r = runSwing(m, loose, w);
    expect(r.metrics.feesEur).toBeGreaterThan(0);
    const h = holdBtc(m, w)!;
    const b0 = m.bar(BTC, w.from)!.o, b1 = m.bar(BTC, addDays(D0, 899))!.c;
    expect(h.retPct).toBeCloseTo((b1 / b0) * (1 - COST) ** 2 - 1, 3);
    expect(warmup(DEFAULT_PARAMS)).toBeGreaterThanOrEqual(200);
  });
});

describe("swing levers", () => {
  const m = (n: number, extra: Partial<Metrics> = {}): Metrics => ({ n: 20, netEur: n, winRate: 0.5, maxDdEur: 5, approx: 0, byDay: {}, ...extra });
  const days = Array.from({ length: 30 }, (_, i) => addDays(D0, i));
  const byDay = (f: (i: number) => number) => Object.fromEntries(days.map((d, i) => [d, f(i)]));

  it("registry: defaults are among the values and are today's parameters", () => {
    for (const d of SWING_LEVERS) expect(d.values).toContain(SWING_DEFAULTS[d.key]);
    expect(paramsOf(SWING_DEFAULTS)).toEqual(DEFAULT_PARAMS);
    expect(swingWithDefaults({ maxPos: 99, rotate: 0.25 })).toEqual({ ...SWING_DEFAULTS, rotate: 0.25 });
  });

  it("a value is kept only when it is better on the newest part its choice never saw", () => {
    const defs = [{ key: "a" as const, values: [1, 2, 3], text: String }];
    const cur: Pair = { sel: m(5, { byDay: byDay(() => 0.1) }), conf: m(5, { byDay: byDay(() => 0.1) }) };
    // 2: better on the older part, worse on the newest: never kept. 3: better on both, steadily: kept.
    const pairs: Record<number, Pair> = {
      1: cur,
      2: { sel: m(20, { byDay: byDay(() => 0.5) }), conf: m(1, { byDay: byDay(() => -0.1) }) },
      3: { sel: m(15, { byDay: byDay(() => 0.4) }), conf: m(20, { byDay: byDay((i) => 0.6 + (i % 3) * 0.05) }) },
    };
    const one = (values: number[]) => searchLevers([{ ...defs[0], values }], { a: 1 }, (v) => pairs[Number(v.a)], { to: Date.now(), confDays: days, seed: 1, combos: 0, lockDays: 28, rules: SWING_RULES.judge, extra: (c, x) => foldCheck(c, x, days) });
    expect(one([1, 2]).promote).toBeNull();
    expect(one([1, 2]).levers[0].verdict).toMatch(/niet op de nieuwste/);
    expect(one([1, 3]).promote).toMatchObject({ key: "a", from: 1, to: 3 });
    // Better overall but ahead in only one of the three folds: not kept.
    pairs[3] = { sel: m(15), conf: m(20, { byDay: byDay((i) => (i < 10 ? 3 : -0.05)) }) };
    expect(one([1, 3]).promote).toBeNull();
    // Too few trades in the newest part: not kept.
    pairs[3] = { sel: m(15), conf: m(20, { n: 3, byDay: byDay(() => 1) }) };
    expect(one([1, 3]).levers[0].verdict).toMatch(/te weinig trades/);
    // Locked after a change in the last 28 days.
    pairs[3] = { sel: m(15), conf: m(20, { byDay: byDay((i) => 0.6 + (i % 3) * 0.05) }) };
    const locked = searchLevers([{ ...defs[0], values: [1, 3] }], { a: 1 }, (v) => pairs[Number(v.a)], { to: Date.now(), confDays: days, seed: 1, combos: 0, lockDays: 28, lastChange: { a: new Date().toISOString() } });
    expect(locked.promote).toBeNull();
  });

  it("the experiment on daily candles is deterministic and never promotes what failed the newest third", () => {
    const mk = market(900, 8);
    const x = runSwingExperiment(mk, SWING_DEFAULTS, { to: addDays(D0, 900), days: 540, combos: 4, seed: 3, now: new Date("2026-12-15T00:00:00Z") });
    expect(x.levers).toHaveLength(SWING_LEVERS.length);
    expect(runSwingExperiment(mk, SWING_DEFAULTS, { to: addDays(D0, 900), days: 540, combos: 4, seed: 3, now: new Date("2026-12-15T00:00:00Z") })).toEqual(x);
    if (x.promote) {
      const l = x.levers.find((y) => y.key === x.promote!.key)!;
      const c = l.candidates.find((y) => y.value === x.promote!.to)!;
      expect(c.passes).toBe(true);
      expect(c.conf.netEur).toBeGreaterThan(l.cur.conf.netEur);
      expect(c.conf.n).toBeGreaterThanOrEqual(SWING_RULES.judge.minTrades);
    }
    for (const l of x.levers) for (const c of l.candidates) if (c.passes) expect(c.conf.netEur).toBeGreaterThan(l.cur.conf.netEur);
  });
});

describe("paper only", () => {
  it("nothing in the swing code can reach an order, swap or trading endpoint", () => {
    const files = ["src/lib/swing.ts", "src/lib/swingLevers.ts", "src/agents/swing.ts", "src/agents/swingPaper.ts", "src/agents/swingLearn.ts", "src/agents/swingView.ts", "src/agents/swingActivity.ts", "src/dashboard/js/swing.js"];
    for (const f of files) {
      const src = readFileSync(f, "utf8");
      expect(src, f).not.toMatch(/hyperliquidTrade|ExchangeClient|HL_API_PRIVATE_KEY|integrations\/(jupiter|coinbase|solana)\.js|\/exchange\b|placeOrder|createOrder|quoteRoundTrip|copytradeLive|liveTrade/i);
      for (const m of src.matchAll(/from "([^"]+)"/g)) expect(m[1], f).not.toMatch(/Trade\.js$|live/i);
    }
    // The only outside call: Hyperliquid's public candles (info endpoint, read-only).
    const paper = readFileSync("src/agents/swingPaper.ts", "utf8");
    expect([...paper.matchAll(/from "\.\.\/integrations\/([^"]+)"/g)].map((x) => x[1])).toEqual(["hyperliquid.js"]);
    expect(paper).toMatch(/import \{ fetchHlCandles \} from "\.\.\/integrations\/hyperliquid\.js"/);
  });
});
