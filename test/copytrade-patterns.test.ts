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
      { userId: "a", side: "buy", tokenAddress: "T", token: "BONK", chain: "solana", priceUsd: 1, liquidityUsd: 2_000_000, ageHours: 0.5, receivedAt: at(0) },
      { userId: "b", side: "buy", tokenAddress: "t", chain: "solana", priceUsd: 1.5, liquidityUsd: 2_000_000, receivedAt: at(5) },
      { userId: "b", side: "sell", tokenAddress: "T", chain: "solana", priceUsd: 3, receivedAt: at(9) },
      { userId: "a", side: "sell", tokenAddress: "T", chain: "solana", priceUsd: 2, receivedAt: at(20) },
    ], 0);
    expect(s).toHaveLength(2);
    const b = s.find((x) => x.trader === "b")!;
    expect(b.ret).toBeCloseTo(1);
    expect(b.f).toEqual({ market: "solana", liq: ">1M", crowd: "2", runup: "30%+" });
    expect(s.find((x) => x.trader === "a")!.f).toMatchObject({ crowd: "alleen", runup: "eerste", age: "<1u" });
    // The coin itself goes along for the journal, never as a feature.
    expect(s.find((x) => x.trader === "a")).toMatchObject({ symbol: "T", label: "BONK" });
    expect(s.find((x) => x.trader === "b")!.label).toBeUndefined();
  });
  it("labels chains and Hyperliquid coins", () => {
    expect(chainFeatures({ chain: "base", buyers: 1, runUp: null }).market).toBe("evm");
    expect(hlFeatures("btc", "short")).toEqual({ market: "hyperliquid", side: "short", coin: "groot" });
  });
});

// Jarne, 1 Dec: every check looks for new patterns AND re-checks every rule found before; nothing is kept on habit.
import { trackRules } from "../src/lib/copytradePatterns.js";

describe("trackRules: a memory of every rule, re-checked each run", () => {
  const p = (key: string, o: Partial<{ rule: boolean; verdict: "win" | "lose" | "unclear"; n: number; winRate: number; eurPer10: number }> = {}) =>
    ({ key, label: key, rule: true, verdict: "win" as const, n: 100, winRate: 0.7, eurPer10: 0.5, ...o });
  it("marks a rule new the first time, keeps counting it while it holds", () => {
    const a = trackRules({}, [p("market=hyperliquid&hour=avond")], "2026-12-01T07:55:00Z");
    expect(a.changes.new).toEqual(["market=hyperliquid&hour=avond"]);
    const b = trackRules(a.history, [p("market=hyperliquid&hour=avond", { n: 120, winRate: 0.75 })], "2026-12-01T19:45:00Z");
    expect(b.changes.new).toEqual([]);
    const h = b.history["market=hyperliquid&hour=avond"];
    expect(h).toMatchObject({ active: true, runs: 2, heldRuns: 2, firstSeen: "2026-12-01T07:55:00Z", n: 120, winRate: 0.75 });
  });
  it("drops a rule that no longer holds on the newest data, with its current numbers, and brings it back if it returns", () => {
    const a = trackRules({}, [p("x=1&market=solana")], "t1");
    const b = trackRules(a.history, [p("x=1&market=solana", { rule: false, verdict: "unclear", winRate: 0.5 })], "t2");
    expect(b.changes.dropped).toEqual(["x=1&market=solana"]);
    expect(b.history["x=1&market=solana"]).toMatchObject({ active: false, runs: 2, heldRuns: 1, winRate: 0.5, lastStatus: "geen duidelijk verschil meer" });
    const c = trackRules(b.history, [p("x=1&market=solana")], "t3");
    expect(c.changes.back).toEqual(["x=1&market=solana"]);
    expect(c.history["x=1&market=solana"].active).toBe(true);
  });
  it("says when an old rule has too few trades left to check", () => {
    const a = trackRules({}, [p("y=2&market=solana")], "t1");
    const b = trackRules(a.history, [], "t2");
    expect(b.history["y=2&market=solana"]).toMatchObject({ active: false, lastStatus: "te weinig trades om te controleren" });
  });
  it("adds the real paper results of the trades taken under each rule", () => {
    const a = trackRules({}, [p("z=3&market=hyperliquid")], "t1", { "z=3&market=hyperliquid": [0.1, -0.05, 0.2] });
    expect(a.history["z=3&market=hyperliquid"].paper).toEqual({ n: 3, wins: 2, eur: 2.5 });
  });
});

describe("pattern finder, deeper (Jarne, 1 Dec: high win rate)", () => {
  // Only the combination of three features wins: hyperliquid + evening + long. Each pair alone is mixed.
  function three(): Sample[] {
    const out: Sample[] = [];
    for (let i = 0; i < 960; i++) {
      const hour = i % 2 ? "avond" : "ochtend";
      const side = Math.floor(i / 2) % 2 ? "long" : "short";
      const coin = Math.floor(i / 4) % 2 ? "groot" : "ander";
      const hit = hour === "avond" && side === "long" && coin === "groot";
      const ret = hit ? (i % 10 === 0 ? -0.02 : 0.06) : (i % 2 ? 0.01 : -0.012);
      out.push({ ret, openedAt: day(i), closedAt: new Date(day(i).getTime() + 600_000), trader: `t${i % 9}`, f: { market: "hyperliquid", hour, side, coin } });
    }
    return out;
  }
  it("finds a pattern of three features", () => {
    const r = findPatterns(three());
    const p = r.patterns.find((x) => x.dims.length === 4 || x.dims.length === 3);
    expect(r.patterns.some((x) => x.key.split("&").length >= 3 && x.rule && x.verdict === "win")).toBe(true);
    expect(p).toBeTruthy();
  });
  it("makes no winning rule that wins less than 60% of the time", () => {
    const r = findPatterns(three());
    for (const key of r.rules.take) expect(r.patterns.find((x) => x.key === key)!.winRate).toBeGreaterThanOrEqual(0.6);
  });
});

import { traderFeatures } from "../src/lib/copytradePatterns.js";
import { pairHlFills } from "../src/lib/copytradeSources.js";

describe("trader features (Jarne, 1 Dec): conviction and form", () => {
  const at = new Date(Date.UTC(2026, 10, 20));
  const prior = (rets: number[], usd = 1000) => rets.map((ret, i) => ({ ret, usd, closedAt: new Date(at.getTime() - (rets.length - i) * 3600_000) }));
  it("calls a stake big, normal or small against the trader's own usual stake", () => {
    expect(traderFeatures(prior([0.1, 0.1, 0.1, 0.1, 0.1]), 3000, at).inzet).toBe("groot");
    expect(traderFeatures(prior([0.1, 0.1, 0.1, 0.1, 0.1]), 1000, at).inzet).toBe("normaal");
    expect(traderFeatures(prior([0.1, 0.1, 0.1, 0.1, 0.1]), 300, at).inzet).toBe("klein");
    expect(traderFeatures(prior([0.1, 0.1]), 3000, at).inzet).toBeUndefined(); // too little history
  });
  it("calls the trader's form from his last 10 closed trades before this one", () => {
    expect(traderFeatures(prior([0.1, 0.1, 0.1, 0.1, -0.1, 0.1]), undefined, at).vorm).toBe("goed");
    expect(traderFeatures(prior([-0.1, -0.1, -0.1, 0.1, -0.1]), undefined, at).vorm).toBe("slecht");
    const later = [{ ret: -0.5, usd: 1000, closedAt: new Date(at.getTime() + 3600_000) }];
    expect(traderFeatures([...prior([0.1, 0.1, 0.1, 0.1, 0.1]), ...later], undefined, at).vorm).toBe("goed"); // the future does not count
  });
  it("keeps the entry, exit and size of each Hyperliquid trade for the exit test", () => {
    const t = (min: number) => new Date(at.getTime() + min * 60_000);
    const trades = pairHlFills([
      { coin: "ETH", px: 100, sz: 2, time: t(0), dir: "Open Long", tid: "1" },
      { coin: "ETH", px: 110, sz: 2, time: t(60), dir: "Close Long", tid: "2" },
    ]);
    expect(trades[0]).toMatchObject({ entry: 100, exit: 110, usd: 200, side: "long" });
  });
});

describe("pattern finder against luck (Jarne, 1 Dec)", () => {
  // Pure noise: 8 random yes/no features, wins and losses at random. Any rule found here is luck.
  function noise(seed: number): Sample[] {
    let x = seed;
    const rnd = () => ((x = (x * 1103515245 + 12345) % 2147483648) / 2147483648);
    return Array.from({ length: 1500 }, (_, i) => {
      const f: Record<string, string> = { market: "hyperliquid" };
      for (let k = 0; k < 8; k++) f[`k${k}`] = rnd() < 0.5 ? "a" : "b";
      return { ret: rnd() < 0.6 ? 0.02 : -0.025, openedAt: day(i), closedAt: new Date(day(i).getTime() + 600_000), trader: `t${i % 9}`, f };
    });
  }
  it("finds no rules in pure noise, however many combinations it tries", () => {
    for (const seed of [1, 7, 42, 2026]) {
      const r = findPatterns(noise(seed));
      expect(r.rules.take, `seed ${seed}`).toEqual([]);
      expect(r.rules.avoid, `seed ${seed}`).toEqual([]);
    }
  });
  it("still finds a real edge, and says how many groups it tested", () => {
    const r = findPatterns(samples());
    expect(r.rules.take).toContain("liq=>1M&market=solana");
    expect(r.tested).toBeGreaterThan(1);
  });
});
