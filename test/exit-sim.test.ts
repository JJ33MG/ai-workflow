// Jarne, 1 Dec: how and when to sell matters as much as what to buy. Each exit way is simulated on the same trades,
// on hourly candles from after the entry only, and the patterns strategy uses the one that does best in both halves.
import { describe, expect, it } from "vitest";
import { EXITS, chooseExit, planExit, simulateExit } from "../src/lib/exitSim.js";

const H = 3600_000;
const t0 = Date.UTC(2026, 10, 1);
const path = (closes: number[], wick = 0.002) => closes.map((c, i) => ({ t: t0 + (i + 1) * H, o: c, h: c * (1 + wick), l: c * (1 - wick), c }));
const trade = (o: Partial<{ side: string; entry: number; exit: number; openedAt: Date; closedAt: Date }> = {}) =>
  ({ side: "long", entry: 100, exit: 101, openedAt: new Date(t0), closedAt: new Date(t0 + 2 * H), ...o });

describe("exit simulation", () => {
  it("follow: the trader's own exit", () => {
    expect(simulateExit("follow", trade(), path([100, 101]))).toBeCloseTo(0.01, 5);
  });
  it("take profit and stop loss: hits the first one reached, stop first when both fall in one hour", () => {
    expect(simulateExit("tp_sl", trade(), path([101, 102, 104, 90]))).toBeCloseTo(EXITS.tp_sl.tp!, 5);
    expect(simulateExit("tp_sl", trade(), path([99, 97, 104]))).toBeCloseTo(EXITS.tp_sl.sl!, 5);
    const both = [{ t: t0 + H, o: 100, h: 110, l: 90, c: 100 }];
    expect(simulateExit("tp_sl", trade(), both)).toBeCloseTo(EXITS.tp_sl.sl!, 5);
  });
  it("a short wins when the price falls", () => {
    expect(simulateExit("tp_sl", trade({ side: "short" }), path([99, 98, 96]))).toBeCloseTo(EXITS.tp_sl.tp!, 5);
  });
  it("trailing stop locks in part of a rise", () => {
    const r = simulateExit("trail", trade(), path([102, 105, 108, 104, 100], 0));
    expect(r).toBeCloseTo(108 * (1 - EXITS.trail.trail!) / 100 - 1, 5);
  });
  it("hold at least a day: exits at the later of the trader's exit and 24 hours", () => {
    const closes = Array.from({ length: 30 }, (_, i) => 100 + i);
    expect(simulateExit("min24", trade(), path(closes))).toBeCloseTo(path(closes)[23].c / 100 - 1, 5);
  });
  it("never looks at a candle from before the entry, and gives null without price data", () => {
    const early = [{ t: t0 - H, o: 50, h: 200, l: 10, c: 50 }, ...path([100.5, 101])];
    expect(simulateExit("tp_sl", trade(), early)).toBeCloseTo(0.01, 5); // runs out of candles: last close
    expect(simulateExit("trail", trade(), [])).toBeNull();
  });
  it("chooses another exit only when it beats following the trader in the older AND the newest trades", () => {
    const rows = (follow: number[], other: number[]) => follow.map((f, i) => ({ follow: f, tp_sl: other[i], trail: -1, min24: -1, max4: -1 }));
    expect(chooseExit(rows(Array(60).fill(0.01), Array(60).fill(0.02))).plan).toBe("tp_sl");
    const mixed = rows(Array(60).fill(0.01), [...Array(40).fill(0.03), ...Array(20).fill(0)]);
    expect(chooseExit(mixed).plan).toBe("follow");
    expect(chooseExit(rows(Array(10).fill(0.01), Array(10).fill(0.5))).plan).toBe("follow"); // too few
  });
  it("tells a live paper position when to close under the chosen plan", () => {
    const p = { side: "long", entry: 100, openedAt: new Date(t0) };
    expect(planExit("follow", p, 120, new Date(t0 + H), { traderClosed: true }).close).toBe(true);
    expect(planExit("min24", p, 120, new Date(t0 + H), { traderClosed: true }).close).toBe(false);
    expect(planExit("min24", p, 120, new Date(t0 + 25 * H), { traderClosed: true }).close).toBe(true);
    expect(planExit("tp_sl", p, 100 * (1 + EXITS.tp_sl.tp!), new Date(t0 + H), {})).toMatchObject({ close: true, reason: "winstdoel bereikt" });
    const t = planExit("trail", p, 110, new Date(t0 + H), { best: 100 });
    expect(t).toMatchObject({ close: false, best: 110 });
    expect(planExit("trail", p, 110 * (1 - EXITS.trail.trail!) - 0.01, new Date(t0 + 2 * H), { best: 110 }).close).toBe(true);
  });
});
