// The time machine (Jarne's video idea, 16 Dec): the odds of a paper entry, replayed from the coin's own past price
// paths (block bootstrap, nothing after the entry), the stake that loses a fixed paper budget at the stop, and the weekly
// study of whether high odds really did better. Pure: no database, no network. Paper only.
import { describe, expect, it } from "vitest";
import { rng } from "../src/lib/leverReplay.js";
import { type Bar, bracketText, oddsStudy, riskSize, simulateOdds, studyLine, timeMachineLine, tmSettings } from "../src/lib/timeMachine.js";

const H = 3600_000;
const T0 = Date.UTC(2026, 10, 1);

/** A simple random walk in log space: steps of ±d, highs and lows at the ends of each step. */
function walk(n: number, d: number, start = T0, step = H): Bar[] {
  const out: Bar[] = [];
  let px = 100;
  for (let i = 0; i < n; i++) {
    const next = px * Math.exp(i % 2 ? -d : d);
    out.push({ t: start + i * step, o: px, h: Math.max(px, next), l: Math.min(px, next), c: next });
    px = next;
  }
  return out;
}

/** Exact odds of a ±1 random walk (p = ½) hitting +a before −b within `steps` steps, by dynamic programming. */
function exact(a: number, b: number, steps: number) {
  let dist = new Map<number, number>([[0, 1]]);
  let up = 0, down = 0;
  for (let s = 0; s < steps; s++) {
    const next = new Map<number, number>();
    for (const [x, p] of dist) {
      for (const y of [x + 1, x - 1]) {
        if (y >= a) up += p / 2;
        else if (y <= -b) down += p / 2;
        else next.set(y, (next.get(y) ?? 0) + p / 2);
      }
    }
    dist = next;
  }
  return { up, down, neither: 1 - up - down };
}

describe("simulateOdds", () => {
  const d = 0.01;
  const hist = walk(400, d);
  const entry = { at: T0 + 400 * H, price: 123, side: "long" as const };
  const tp = Math.exp(3 * d) - 1;
  const sl = 1 - Math.exp(-2 * d);

  it("matches the exact odds of a simple random walk (second method)", () => {
    for (const horizon of [4, 10, 25]) {
      const o = simulateOdds({ history: hist, entry, takeProfit: tp, stopLoss: sl, horizon, n: 20_000, rng: rng(7), block: 1, cycle: 1 })!;
      const e = exact(3, 2, horizon);
      expect(o.pTakeProfit).toBeCloseTo(e.up, 1);
      expect(Math.abs(o.pTakeProfit - e.up)).toBeLessThan(0.015);
      expect(Math.abs(o.pStop - e.down)).toBeLessThan(0.015);
      expect(Math.abs(o.pNeither - e.neither)).toBeLessThan(0.015);
      expect(o.pTakeProfit + o.pStop + o.pNeither).toBeCloseTo(1, 9);
    }
  });

  it("over a long horizon gives the gambler's-ruin odds b/(a+b)", () => {
    const o = simulateOdds({ history: hist, entry, takeProfit: tp, stopLoss: sl, horizon: 400, n: 20_000, rng: rng(3), block: 1, cycle: 1 })!;
    expect(Math.abs(o.pTakeProfit - 2 / 5)).toBeLessThan(0.015);
    expect(o.pNeither).toBeLessThan(0.005);
  });

  it("a short takes profit on the way down", () => {
    const o = simulateOdds({ history: hist, entry: { ...entry, side: "short" }, takeProfit: 1 - Math.exp(-3 * d), stopLoss: Math.exp(2 * d) - 1, horizon: 400, n: 20_000, rng: rng(5), block: 1, cycle: 1 })!;
    expect(Math.abs(o.pTakeProfit - 2 / 5)).toBeLessThan(0.015);
  });

  it("is deterministic with a seeded rng, and defaults to 2,000 paths", () => {
    const o = { history: hist, entry, takeProfit: tp, stopLoss: sl, horizon: 12, block: 1, cycle: 1 };
    const a = simulateOdds({ ...o, rng: rng(42) })!;
    const b = simulateOdds({ ...o, rng: rng(42) })!;
    expect(a).toEqual(b);
    expect(a.n).toBe(2000);
    const c = simulateOdds({ ...o, rng: rng(43) })!;
    expect(c.pTakeProfit).not.toBe(a.pTakeProfit);
  });

  it("never looks ahead: candles from the entry on are ignored", () => {
    const wild = [...hist, ...Array.from({ length: 200 }, (_, i) => ({ t: entry.at + i * H, o: 1, h: 100, l: 1, c: 100 }))];
    const a = simulateOdds({ history: hist, entry, takeProfit: tp, stopLoss: sl, horizon: 12, rng: rng(1) });
    const b = simulateOdds({ history: wild, entry, takeProfit: tp, stopLoss: sl, horizon: 12, rng: rng(1) });
    expect(b).toEqual(a);
    // A candle that is still open at the entry is not used either.
    const half = simulateOdds({ history: hist, entry: { ...entry, at: entry.at - H / 2 }, takeProfit: tp, stopLoss: sl, horizon: 12, rng: rng(1) })!;
    expect(half.bars).toBe(hist.length - 1);
  });

  it("samples the same time of day: a move that only happens at 10:00 UTC is found from a 10:00 entry", () => {
    const days = 20;
    const bars: Bar[] = [];
    let px = 100;
    for (let i = 0; i < days * 24; i++) {
      const t = T0 + i * H;
      const up = new Date(t).getUTCHours() === 10;
      const next = up ? px * 1.05 : px;
      bars.push({ t, o: px, h: next, l: px, c: next });
      px = next;
    }
    const at = T0 + days * 24 * H + 10 * H; // the first simulated hour starts at 10:00
    const aligned = simulateOdds({ history: bars, entry: { at, price: 1, side: "long" }, takeProfit: 0.04, stopLoss: 0.5, horizon: 1, rng: rng(9) })!;
    expect(aligned.pTakeProfit).toBe(1);
    const off = simulateOdds({ history: bars, entry: { at: at + 3 * H, price: 1, side: "long" }, takeProfit: 0.04, stopLoss: 0.5, horizon: 1, rng: rng(9) })!;
    expect(off.pTakeProfit).toBe(0);
  });

  it("counts the stop first when one candle touches both (the careful assumption)", () => {
    const bars: Bar[] = Array.from({ length: 100 }, (_, i) => ({ t: T0 + i * H, o: 100, h: 110, l: 90, c: 100 }));
    const o = simulateOdds({ history: bars, entry: { at: T0 + 100 * H, price: 1, side: "long" }, takeProfit: 0.05, stopLoss: 0.05, horizon: 3, rng: rng(2), cycle: 1 })!;
    expect(o.pStop).toBe(1);
    expect(o.medianResult).toBeCloseTo(-0.05, 9);
  });

  it("reports the median result and the median end move", () => {
    const bars: Bar[] = Array.from({ length: 100 }, (_, i) => ({ t: T0 + i * H, o: 100 * 1.01 ** i, h: 100 * 1.01 ** (i + 1), l: 100 * 1.01 ** i, c: 100 * 1.01 ** (i + 1) }));
    const o = simulateOdds({ history: bars, entry: { at: T0 + 100 * H, price: 1, side: "long" }, takeProfit: 0.5, stopLoss: 0.5, horizon: 10, rng: rng(2), cycle: 1 })!;
    expect(o.pNeither).toBe(1);
    expect(o.medianEnd).toBeCloseTo(1.01 ** 10 - 1, 9);
    expect(o.medianResult).toBeCloseTo(1.01 ** 10 - 1, 9);
  });

  it("returns null with too little history or a gap-ridden history", () => {
    expect(simulateOdds({ history: walk(20, 0.01), entry, takeProfit: tp, stopLoss: sl, horizon: 10, rng: rng(1) })).toBeNull();
    const gappy = walk(400, 0.01).filter((_, i) => i % 3 !== 0);
    expect(simulateOdds({ history: gappy, entry, takeProfit: tp, stopLoss: sl, horizon: 10, rng: rng(1), block: 24 })).toBeNull();
    expect(simulateOdds({ history: hist, entry, takeProfit: 0, stopLoss: sl, horizon: 10, rng: rng(1) })).toBeNull();
  });
});

describe("riskSize", () => {
  it("loses exactly the budget at the stop, costs included", () => {
    const r = riskSize({ budgetEur: 5, side: "long", stopLoss: 0.1, cost: 0, caps: [] });
    expect(r.stakeEur).toBe(50);
    expect(r.lossAtStopEur).toBe(5);
    expect(r.capped).toBeNull();
    const c = riskSize({ budgetEur: 5, side: "long", stopLoss: 0.1, cost: 0.01, caps: [] });
    // Long: (0.9 · 0.99) / 1.01 − 1 ≈ −11.78% at the stop
    expect(c.stakeEur).toBeCloseTo(5 / (1 - (0.9 * 0.99) / 1.01), 1);
    expect(c.lossAtStopEur).toBeCloseTo(5, 1);
    const s = riskSize({ budgetEur: 5, side: "short", stopLoss: 0.1, cost: 0, caps: [] });
    expect(s.stakeEur).toBe(50);
  });

  it("never goes above the existing caps", () => {
    const r = riskSize({ budgetEur: 5, side: "long", stopLoss: 0.015, cost: 0.001, caps: [10, 40] });
    expect(r.stakeEur).toBe(10);
    expect(r.capped).toBe(10);
    expect(r.lossAtStopEur).toBeLessThan(5);
    const wide = riskSize({ budgetEur: 5, side: "long", stopLoss: 0.6, cost: 0.03, caps: [10] });
    expect(wide.stakeEur).toBeLessThan(10);
    expect(wide.capped).toBeNull();
  });

  it("settings stay within bounds (default €5 and 2,000 paths)", () => {
    expect(tmSettings(null)).toEqual({ budgetEur: 5, n: 2000 });
    expect(tmSettings({ budgetEur: 500, n: 5 })).toEqual({ budgetEur: 50, n: 200 });
    expect(tmSettings({ budgetEur: "x" })).toEqual({ budgetEur: 5, n: 2000 });
  });
});

describe("the weekly study", () => {
  const at = (i: number) => new Date(T0 + i * H);
  it("compares the high-odds third with the low-odds third, after costs", () => {
    const rows = Array.from({ length: 60 }, (_, i) => ({ group: "hl", pTp: i / 60, ret: i >= 40 ? 0.02 : i < 20 ? -0.01 : 0.001, closedAt: at(i) }));
    const s = oddsStudy(rows);
    const g = s.groups.find((x) => x.group === "alle")!;
    expect(g.n).toBe(60);
    expect(g.high.n).toBe(20);
    expect(g.low.n).toBe(20);
    expect(g.high.winRate).toBe(1);
    expect(g.low.winRate).toBe(0);
    expect(g.high.avgRet).toBeCloseTo(0.02, 9);
    expect(g.verdict).toBe("beter");
    expect(s.groups.find((x) => x.group === "hl")!.n).toBe(60);
    expect(studyLine(s)).toMatch(/hoge kans/);
  });

  it("says so when there are too few closed trades, and when high odds did not do better", () => {
    const few = oddsStudy([{ group: "hl", pTp: 0.5, ret: 0.1, closedAt: at(1) }]);
    expect(few.groups[0].verdict).toBe("te weinig");
    const flip = oddsStudy(Array.from({ length: 60 }, (_, i) => ({ group: "brain", pTp: i / 60, ret: i >= 40 ? -0.02 : 0.02, closedAt: at(i) })));
    expect(flip.groups[0].verdict).toBe("slechter");
    expect(studyLine(flip)).toMatch(/niet beter|slechter/);
  });
});

describe("text", () => {
  it("one summary line per strategy, and the bracket in words", () => {
    expect(timeMachineLine({ n: 4, avgTp: 0.423, closed: 3, wins: 2, avgRet: 0.012 })).toBe("Tijdmachine: gemiddelde kans op winstdoel 42% · uitkomst tot nu toe 2 van 3 gesloten met winst, gemiddeld +1,2%");
    expect(timeMachineLine({ n: 2, avgTp: 0.3, closed: 0, wins: 0, avgRet: null })).toBe("Tijdmachine: gemiddelde kans op winstdoel 30% · uitkomst tot nu toe nog geen trade gesloten");
    expect(timeMachineLine({ n: 0, avgTp: null, closed: 0, wins: 0, avgRet: null })).toBe("Tijdmachine: nog geen trade doorgerekend");
    expect(bracketText({ tp: 0.03, sl: 0.015, horizon: 72, interval: "1h" })).toBe("winstdoel +3% / stop −1,5% binnen 72 uur");
    expect(bracketText({ tp: 0.2, sl: 0.08, horizon: 30, interval: "1d" })).toBe("winstdoel +20% / stop −8% binnen 30 dagen");
  });
});

describe("schedule", async () => {
  const { SCHEDULE } = await import("../src/scheduler.js");
  const { clashes } = await import("./scheduleHelper.js");
  it("the half-hourly marking and the Sunday study run on their own minute", () => {
    const mine = SCHEDULE.filter((s) => s.agentId === "learner" && s.type.startsWith("timemachine"));
    expect(mine.map((s) => s.type).sort()).toEqual(["timemachine", "timemachine_study"]);
    for (const s of mine.filter((x) => /^\d+ \d+ /.test(x.cron))) expect(clashes(s, SCHEDULE), s.cron).toEqual([]);
  });
});
