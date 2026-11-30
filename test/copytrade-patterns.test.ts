// Jarne, 30 Nov: the agent looks at every closed trade (wins and losses), finds why some win and some lose, and
// only patterns that also hold on the newest trades count. Real trades later follow only confirmed winning patterns.
import { describe, expect, it } from "vitest";
import { type Sample, chainFeatures, feedSamples, findPatterns, hlFeatures, matchRules, sampleHour, traderMark } from "../src/lib/copytradePatterns.js";

const day = (i: number) => new Date(Date.UTC(2026, 10, 1) + i * 3600_000 * 7);
// 300 trades over time: liquidity > $1M wins steadily, < $25k loses (rug-like), the rest is noise around zero.
function samples(): Sample[] {
  const out: Sample[] = [];
  for (let i = 0; i < 300; i++) {
    const liq = ["<25k", "25k-100k", ">1M"][i % 3];
    const ret = liq === ">1M" ? (i % 5 === 0 ? -0.05 : 0.08) : liq === "<25k" ? (i % 6 === 0 ? 0.1 : -0.6) : (i % 2 ? 0.05 : -0.05);
    out.push({ ret, openedAt: day(i), closedAt: new Date(day(i).getTime() + 600_000), trader: `t${i % 7}`, f: { market: "solana", liq } });
  }
  return out;
}

describe("pattern finder", () => {
  it("finds a winning and a losing pattern that hold on the newest trades", () => {
    const r = findPatterns(samples());
    expect(r.total).toBe(300);
    const win = r.patterns.find((p) => p.key === "liq=>1M&market=solana")!;
    expect(win.verdict).toBe("win");
    expect(win.confirmed).toBe(true);
    expect(win.n).toBe(100);
    expect(win.check.n).toBeGreaterThanOrEqual(30);
    const lose = r.patterns.find((p) => p.key === "liq=<25k&market=solana")!;
    expect(lose.verdict).toBe("lose");
    expect(lose.confirmed).toBe(true);
    expect(lose.explain).toMatch(/verlies/);
    expect(r.rules.take).toContain("liq=>1M&market=solana");
    expect(r.rules.avoid).toContain("liq=<25k&market=solana");
    // noise is never a rule
    expect(r.rules.take.concat(r.rules.avoid)).not.toContain("liq=25k-100k&market=solana");
  });

  it("does not trust a pattern carried by one lucky trade", () => {
    const s = samples().map((x) => (x.f.liq === "25k-100k" ? { ...x, ret: -0.02 } : x));
    s[1] = { ...s[1], ret: 50 }; // one moonshot in an otherwise losing group
    const p = findPatterns(s).patterns.find((x) => x.key === "liq=25k-100k&market=solana")!;
    expect(p.verdict).not.toBe("win");
  });

  it("does not confirm a pattern that only worked in the old trades", () => {
    const s = samples().map((x, i) => (x.f.liq === ">1M" && i >= 200 ? { ...x, ret: -0.1 } : x));
    const p = findPatterns(s).patterns.find((x) => x.key === "liq=>1M&market=solana")!;
    expect(p.confirmed).toBe(false);
    expect(findPatterns(s).rules.take).not.toContain("liq=>1M&market=solana");
  });

  it("never makes a rule of a pattern without a market, or of one that is nearly every trade", () => {
    const r = findPatterns(samples());
    expect(r.patterns.find((p) => p.key === "liq=>1M")!.rule).toBe(false); // no market named
    expect(r.rules.take.every((k) => k.includes("market="))).toBe(true);
    // 290 of 300 trades share a feature: confirmed or not, that is no choice
    const wide = samples().map((x, i) => ({ ...x, ret: i % 30 ? 0.05 : -0.05, f: { ...x.f, day: i % 30 ? "week" : "weekend" } }));
    expect(findPatterns(wide).patterns.find((p) => p.key === "day=week&market=solana")?.rule ?? false).toBe(false);
  });

  it("says when there is too little data instead of guessing", () => {
    const r = findPatterns(samples().slice(0, 40));
    expect(r.rules.take).toEqual([]);
    expect(r.enough).toBe(false);
  });

  it("finds combinations of two features", () => {
    const s = samples().map((x, i) => ({ ...x, f: { ...x.f, side: i % 2 ? "long" : "short" } }));
    const r = findPatterns(s);
    expect(r.patterns.some((p) => p.dims.length === 2)).toBe(true);
  });

  it("takes a trade only in a confirmed winning pattern and never in a losing one", () => {
    const rules = { take: ["liq=>1M", "market=hyperliquid&side=short"], avoid: ["hour=nacht"] };
    expect(matchRules({ liq: ">1M", hour: "middag" }, rules).take).toBe(true);
    expect(matchRules({ liq: ">1M", hour: "nacht" }, rules).take).toBe(false);
    expect(matchRules({ market: "hyperliquid", side: "long" }, rules).take).toBe(false);
    expect(matchRules({ market: "hyperliquid", side: "short" }, rules)).toEqual({ take: true, matched: ["market=hyperliquid&side=short"], avoided: [] });
  });

  it("buckets the hour in Prague time and a trader's record from earlier trades only", () => {
    expect(sampleHour(new Date("2026-11-30T23:30:00Z"))).toBe("nacht"); // 00:30 in Prague
    expect(sampleHour(new Date("2026-11-30T10:00:00Z"))).toBe("ochtend");
    expect(traderMark([0.1, 0.2])).toBe("nieuw");
    expect(traderMark([0.1, 0.2, -0.05, 0.1, 0.1])).toBe("plus");
    expect(traderMark([-0.1, -0.2, 0.05, -0.1, -0.1])).toBe("min");
  });
});

describe("samples from the feed", () => {
  const at = (m: number) => new Date(Date.UTC(2026, 10, 30, 10, m));
  it("pairs a trader's buy and sell with what was known when buying, after costs", () => {
    const s = feedSamples([
      { userId: "a", side: "buy", tokenAddress: "T", chain: "solana", priceUsd: 1, liquidityUsd: 2_000_000, ageHours: 0.5, receivedAt: at(0) },
      { userId: "b", side: "buy", tokenAddress: "t", chain: "solana", priceUsd: 1.5, liquidityUsd: 2_000_000, receivedAt: at(5) },
      { userId: "b", side: "sell", tokenAddress: "T", chain: "solana", priceUsd: 3, receivedAt: at(9) },
      { userId: "a", side: "sell", tokenAddress: "T", chain: "solana", priceUsd: 2, receivedAt: at(20) },
    ], 0);
    expect(s).toHaveLength(2);
    const b = s.find((x) => x.trader === "b")!;
    expect(b.ret).toBeCloseTo(1);
    expect(b.f).toEqual({ market: "solana", liq: ">1M", crowd: "2", runup: "30%+" });
    expect(s.find((x) => x.trader === "a")!.f).toMatchObject({ crowd: "alleen", runup: "eerste", age: "<1u" });
  });
  it("labels chains and Hyperliquid coins", () => {
    expect(chainFeatures({ chain: "base", buyers: 1, runUp: null }).market).toBe("evm");
    expect(hlFeatures("btc", "short")).toEqual({ market: "hyperliquid", side: "short", coin: "groot" });
  });
});
