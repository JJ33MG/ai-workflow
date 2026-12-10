// Which signals were right (Jarne's werklijst, 10 Dec): the top 5 of each report, a week later, against just holding bitcoin.
import { describe, expect, it } from "vitest";
import { signalCheck, type Snapshot } from "../src/lib/cryptoReport.js";

const snap = (day: string, top5: string[], closes: Record<string, number>): Snapshot => ({
  day, candleDay: day, at: `${day}T07:00:00Z`, top5, portfolio: null,
  coins: Object.entries(closes).map(([product, close]) => ({ product, base: product.split("-")[0], close, score: 1 }) as never),
});

describe("signalCheck", () => {
  it("compares each top 5 with bitcoin over the next 7 days, only for days a week old", () => {
    const h = [
      snap("2026-12-01", ["A-EUR", "B-EUR"], { "A-EUR": 10, "B-EUR": 10, "BTC-EUR": 100 }),
      snap("2026-12-02", ["A-EUR"], { "A-EUR": 10, "B-EUR": 10, "BTC-EUR": 100 }),
      snap("2026-12-08", ["B-EUR"], { "A-EUR": 12, "B-EUR": 9, "BTC-EUR": 105 }),
      snap("2026-12-09", ["B-EUR"], { "A-EUR": 9, "B-EUR": 9, "BTC-EUR": 110 }),
    ];
    const r = signalCheck(h, 7);
    expect(r.checks.map((c) => c.day)).toEqual(["2026-12-01", "2026-12-02"]);
    // 1 Dec: A +20%, B -10% -> +5%; bitcoin +5% (8 Dec) -> not better
    expect(r.checks[0].top5Ret).toBeCloseTo(0.05);
    expect(r.checks[0].btcRet).toBeCloseTo(0.05);
    expect(r.checks[0].beat).toBe(false);
    // 2 Dec: A to 9 Dec -10%, bitcoin +10%
    expect(r.checks[1].top5Ret).toBeCloseTo(-0.1);
    expect(r.checks[1].beat).toBe(false);
    expect(r.hits).toBe(0);
    expect(r.total).toBe(2);
  });

  it("says when there is nothing a week old yet", () => {
    const r = signalCheck([snap("2026-12-10", ["A-EUR"], { "A-EUR": 1, "BTC-EUR": 1 })], 7);
    expect(r.total).toBe(0);
    expect(r.firstResultDay).toBe("2026-12-17");
  });
});
