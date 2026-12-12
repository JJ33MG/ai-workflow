// "Wat als je had ingezet?" (Jarne, 12 Dec): the learning trader's picks, copying everything and plain BTC, with a stake
// per trade over the last 7/30/90 days. The picks are only ever judged out-of-sample: a live score given before the
// outcome was known, or a walk-forward model trained on trades that had closed before the trade was opened.
import { describe, expect, it } from "vitest";
import { BIG_WIN, BUCKETS, MIN_JUDGED, type SimTrade, coinLabel, judgeOutOfSample, missedWinners, parseSimParams, simulate, worstMoment } from "../src/lib/learnerSim.js";
import { makeSamples } from "./learnerSamples.js";

const DAY = 86_400_000;
const NOW = new Date("2026-12-07T12:00:00Z");

/** The synthetic journal as sim trades (history kind, no live score). */
const fromSamples = (n = 800, seed = 11): SimTrade[] =>
  makeSamples(n, seed).map((s, i) => ({ id: `h${i}`, at: s.openedAt, closedAt: s.closedAt, ret: s.ret, label: `COIN${i % 13}`, source: "hyperliquid", market: "hyperliquid", side: s.f.side, trader: s.trader, f: s.f }));

const trade = (id: string, daysAgo: number, ret: number, extra: Partial<SimTrade> = {}): SimTrade => {
  const closedAt = new Date(NOW.getTime() - daysAgo * DAY);
  return { id, at: new Date(closedAt.getTime() - 3600_000), closedAt, ret, label: id.toUpperCase(), source: "fomo", market: "solana", side: "long", trader: "t", f: { market: "solana" }, ...extra };
};
const live = (decision: string, scoredAt: Date, reason = `${decision === "enter" ? "instappen" : "overslaan"} (70): liquiditeit boven $1M +12`) => ({ decision, score: decision === "enter" ? 70 : 30, reason, scoredAt });

describe("parameters", () => {
  it("defaults to €10 over 30 days and accepts 7/30/90 days and €1–1000", () => {
    expect(parseSimParams({})).toEqual({ ok: true, stake: 10, days: 30 });
    expect(parseSimParams({ stake: "250", days: "90" })).toEqual({ ok: true, stake: 250, days: 90 });
    expect(parseSimParams({ stake: "2,5", days: "7" })).toEqual({ ok: true, stake: 2.5, days: 7 });
  });
  it("refuses anything else with a Dutch message", () => {
    for (const q of [{ days: "14" }, { stake: "0" }, { stake: "1001" }, { stake: "abc" }, { days: "x" }]) {
      const r = parseSimParams(q);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error).toMatch(/inzet|dagen/);
    }
  });
});

describe("the three lines", () => {
  it("adds up the stake per trade after costs, per day, with drawdown, best and worst", () => {
    const s = (d: string) => new Date(NOW.getTime() - Number(d) * DAY);
    const trades = [
      trade("a", 5, 0.2, { live: live("enter", s("5.1")) }),
      trade("b", 4, -0.5, { live: live("skip", s("4.1")) }),
      trade("c", 3, -0.1, { live: live("enter", s("3.1")) }),
      trade("d", 2, 0.6, { live: live("enter", s("2.1")) }),
      trade("old", 40, 5), // outside the 30 days
    ];
    const r = simulate({ trades, btc: [], stake: 10, days: 30, now: NOW, minJudged: 1 });
    expect(r.days).toBe(30);
    expect(r.series).toHaveLength(30);
    expect(r.series.at(-1)!.day).toBe("2026-12-07");
    // Copy everything: 2 − 5 − 1 + 6 = +2 on €40.
    expect(r.all.n).toBe(4);
    expect(r.all.invested).toBe(40);
    expect(r.all.profit).toBeCloseTo(2);
    expect(r.all.pct).toBeCloseTo(0.05);
    expect(r.all.winRate).toBeCloseTo(0.5);
    // Running total 2, −3, −4, 2: the worst fall from the top (2) is to −4.
    expect(r.all.maxDrawdown).toBeCloseTo(6);
    expect(r.all.best).toMatchObject({ label: "D", ret: 0.6 });
    expect(r.all.best!.eur).toBeCloseTo(6);
    expect(r.all.worst).toMatchObject({ label: "B", ret: -0.5 });
    // The picks: a, c, d → 2 − 1 + 6 = +7 on €30.
    expect(r.picks.enough).toBe(true);
    expect(r.brain!.n).toBe(3);
    expect(r.brain!.profit).toBeCloseTo(7);
    expect(r.brain!.maxDrawdown).toBeCloseTo(1);
    // The chart compares returns, not euros: profit on the money each line had put in so far.
    expect(r.series.at(-1)!.brain).toBeCloseTo(7 / 30);
    expect(r.series.at(-1)!.all).toBeCloseTo(2 / 40);
    expect(r.series.at(-1)!.brainEur).toBeCloseTo(7);
    expect(r.series.at(-1)!.allEur).toBeCloseTo(2);
    // After a (+2) and b (−5): −3 on €20 for copying everything; the trader only had a in: +2 on €10.
    const mid = r.series.find((p) => p.day === "2026-12-03")!;
    expect(mid.all).toBeCloseTo(-0.15);
    expect(mid.allEur).toBeCloseTo(-3);
    expect(mid.brain).toBeCloseTo(0.2);
    // Nothing closed yet: nothing put in, 0%.
    const before = r.series.find((p) => p.day === "2026-12-01")!;
    expect(before.all).toBe(0);
    expect(before.brain).toBe(0);
    expect(r.winners.map((w) => w.label)).toEqual(["D", "A"]);
    expect(r.losers.map((w) => w.label)).toEqual(["C"]);
    expect(r.winners[0]).toMatchObject({ source: "fomo", by: "live" });
    expect(r.winners[0].reason).toMatch(/instappen/);
    expect(r.winners[0].eur).toBeCloseTo(6);
  });

  it("puts every return in its bucket, for the picks and for copying everything", () => {
    const at = (d: number) => new Date(NOW.getTime() - d * DAY - 7200_000);
    const rets = [-0.8, -0.5, -0.2, -0.1, -0.05, 0, 0.05, 0.1, 0.5, 0.9];
    const trades = rets.map((x, i) => trade(`t${i}`, 1, x, { live: live(i % 2 ? "enter" : "skip", at(1)) }));
    const r = simulate({ trades, btc: [], stake: 10, days: 7, now: NOW, minJudged: 1 });
    expect(BUCKETS).toHaveLength(6);
    expect(r.histogram.all).toEqual([1, 2, 2, 2, 2, 1]);
    // Odd indices: −0.5, −0.1, 0, 0.1, 0.9
    expect(r.histogram.brain).toEqual([0, 1, 1, 1, 1, 1]);
  });

  it("puts the same total money in BTC at the start of the period, from the daily closes", () => {
    const trades = [trade("a", 3, 0.1), trade("b", 2, 0.1)];
    const btc = [{ day: "2026-11-30", close: 80_000 }, { day: "2026-12-01", close: 100_000 }, { day: "2026-12-03", close: 90_000 }, { day: "2026-12-06", close: 110_000 }];
    const r = simulate({ trades, btc, stake: 50, days: 7, now: NOW });
    // The period starts on 1 Dec; BTC is bought at the close of the day before (30 Nov, €80k).
    // Too few judged trades for a trader line: BTC gets the money of copying everything, and says so.
    expect(r.brain).toBeNull();
    expect(r.btcBasis).toBe("all");
    expect(r.btc!.invested).toBe(100);
    expect(r.btc!.profit).toBeCloseTo(100 * (110 / 80 - 1));
    // The chart line is BTC's own change since the start, whatever the amount.
    expect(r.series.find((p) => p.day === "2026-12-02")!.btc).toBeCloseTo(100 / 80 - 1);
    expect(r.series.find((p) => p.day === "2026-12-04")!.btc).toBeCloseTo(90 / 80 - 1);
    expect(r.series.find((p) => p.day === "2026-12-04")!.btcEur).toBeCloseTo(100 * (90 / 80 - 1));
    expect(r.btc!.maxDrawdown).toBeCloseTo(100 * (100 / 80 - 90 / 80));
    expect(r.btc!.n).toBe(1);
  });

  it("puts in BTC the same money the trader put in, not the money of copying everything", () => {
    const s = (d: number) => new Date(NOW.getTime() - d * DAY);
    const trades = [
      trade("a", 3, 0.1, { live: live("enter", s(3.1)) }),
      trade("b", 2, 0.1, { live: live("skip", s(2.1)) }),
      trade("c", 2, -0.1, { live: live("skip", s(2.1)) }),
    ];
    const btc = [{ day: "2026-11-30", close: 80_000 }, { day: "2026-12-06", close: 60_000 }];
    const r = simulate({ trades, btc, stake: 50, days: 7, now: NOW, minJudged: 1 });
    expect(r.brain!.invested).toBe(50);
    expect(r.all.invested).toBe(150);
    expect(r.btcBasis).toBe("brain");
    expect(r.btc!.invested).toBe(50);
    expect(r.btc!.profit).toBeCloseTo(50 * (60 / 80 - 1));
    expect(r.series.at(-1)!.btc).toBeCloseTo(-0.25);
  });

  it("says so when there is no BTC price instead of drawing a flat line", () => {
    const r = simulate({ trades: [trade("a", 1, 0.1)], btc: [], stake: 10, days: 7, now: NOW });
    expect(r.btc).toBeNull();
    expect(r.notes.join(" ")).toMatch(/BTC/);
  });
});

describe("out-of-sample only", () => {
  it("ignores a live score given after the outcome was known", () => {
    const t = trade("late", 1, 0.5);
    t.live = live("enter", new Date(t.closedAt.getTime() + 60_000));
    const r = simulate({ trades: [t], btc: [], stake: 10, days: 7, now: NOW, minJudged: 1 });
    expect(r.picks.live).toBe(0);
    expect(r.picks.judged).toBe(0);
    expect(r.brain).toBeNull();
  });

  it("says there is too little out-of-sample data instead of inventing a line", () => {
    const trades = Array.from({ length: 5 }, (_, i) => trade(`x${i}`, 1, 0.1));
    const r = simulate({ trades, btc: [], stake: 10, days: 7, now: NOW });
    expect(r.picks.enough).toBe(false);
    expect(r.brain).toBeNull();
    expect(r.histogram.brain).toBeNull();
    expect(r.picks.note).toMatch(/te weinig/i);
    expect(r.all.n).toBe(5);
  });

  it("judges the older journal walk-forward: only trades closed before the trade opened are learnt from", () => {
    const trades = fromSamples();
    const r = simulate({ trades, btc: [], stake: 10, days: 30, now: NOW });
    expect(r.picks.walkForward).toBeGreaterThanOrEqual(MIN_JUDGED);
    expect(r.picks.enough).toBe(true);
    expect(r.brain!.n).toBeGreaterThan(0);
    expect(r.brain!.n).toBeLessThan(r.all.n);
    // The model learnt that good form wins; its picks beat copying everything.
    expect(r.brain!.winRate!).toBeGreaterThan(r.all.winRate!);
  });

  it("never learns from the trade it judges, nor from any trade that closed after it opened", () => {
    const trades = fromSamples();
    const anchor = new Date(NOW.getTime() - 30 * DAY);
    const inPeriod = trades.filter((t) => t.closedAt.getTime() >= anchor.getTime());
    for (const x of [inPeriod[0], inPeriod[40], inPeriod[200], inPeriod.at(-1)!]) {
      const before = judgeOutOfSample(trades, [x], anchor).get(x.id);
      expect(before).not.toBeNull();
      // Every outcome that was not yet known when x opened (its own included) turned upside down.
      const flipped = trades.map((t) => (t.closedAt.getTime() > x.at.getTime() ? { ...t, ret: -t.ret } : t));
      const after = judgeOutOfSample(flipped, [flipped.find((t) => t.id === x.id)!], anchor).get(x.id);
      expect(after).toEqual(before);
    }
  });

  it("prefers a live score and uses walk-forward only where the live model was not ready", () => {
    const trades = fromSamples();
    const last = trades[trades.length - 1];
    last.live = live("skip", last.at);
    const prev = trades[trades.length - 2];
    prev.live = live("doubt", prev.at, "nog te weinig gesloten trades om te leren (12 van de 100)");
    const r = simulate({ trades, btc: [], stake: 10, days: 30, now: NOW });
    expect(r.picks.live).toBe(1);
    expect(r.picks.judged).toBe(r.picks.live + r.picks.walkForward);
  });
});

describe("the coin's name", () => {
  it("uses the token's name, else the Hyperliquid coin or a short token address, else says the coin is unknown", () => {
    expect(coinLabel({ label: "BONK", symbol: "DezX…", market: "solana" })).toBe("BONK");
    expect(coinLabel({ label: null, symbol: "ETH", market: "hyperliquid" })).toBe("ETH");
    expect(coinLabel({ label: null, symbol: "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263", market: "solana" })).toBe("DezX…B263");
    expect(coinLabel({ label: null, symbol: "0x6982508145454ce325ddbe47a25d4ec3d2311933", market: "evm" })).toBe("0x6982…1933");
    // Old backfilled rows: the symbol was the chain or the coin kind; the coin itself is not known.
    expect(coinLabel({ label: null, symbol: "solana", market: "solana" })).toBe("onbekende coin (solana)");
    expect(coinLabel({ label: null, symbol: "evm", market: "evm" })).toBe("onbekende coin (evm)");
    expect(coinLabel({ label: null, symbol: "ander", market: "hyperliquid" })).toBe("onbekende coin (hyperliquid)");
    expect(coinLabel({ label: "", symbol: "?", market: null })).toBe("onbekende coin");
  });
});

describe("the worst moment (Jarne, 12 Dec: why did it happen?)", () => {
  const s = (d: number) => new Date(NOW.getTime() - d * DAY);
  const small = { market: "solana", liq: "<25k" };
  const big = { market: "solana", liq: ">1M" };
  // Running total at €10: +2, −1, −5, −4, −6, −1. The biggest fall: from +2 (after a) to −6 (after e) = €8, trades b..e.
  const trades = [
    trade("a", 6, 0.2, { live: live("enter", s(6.1)), f: big }),
    trade("b", 5, -0.3, { live: live("enter", s(5.1)), f: small }),
    trade("c", 4, -0.4, { live: live("enter", s(4.1)), f: small }),
    trade("d", 3, 0.1, { live: live("enter", s(3.1)), f: big }),
    trade("e", 2, -0.2, { live: live("enter", s(2.1)), f: small }),
    trade("f", 1, 0.5, { live: live("enter", s(1.1)), f: big }),
    trade("skipped", 3.5, -0.9, { live: live("skip", s(3.6)), f: small }),
  ];

  it("finds the biggest fall of the trader's own picks, the trades in it and what they had in common", () => {
    const w = worstMoment({ trades, stake: 10, days: 7, now: NOW, minJudged: 1 })!;
    expect(w.drop).toBeCloseTo(8);
    expect(w.n).toBe(4);
    expect(w.picks).toBe(6);
    expect(w.losers).toBe(3);
    // The biggest losses first; the skipped trade was never the trader's.
    expect(w.trades.map((t) => t.label)).toEqual(["C", "B", "E", "D"]);
    expect(w.from).toBe(trades[1].closedAt.toISOString());
    expect(w.to).toBe(trades[4].closedAt.toISOString());
    // 3 of the 4 had liquidity under $25k, against 3 of all 6 picks.
    expect(w.common[0]).toMatchObject({ key: "liq=<25k", count: 3, share: 0.75, baseCount: 3, baseShare: 0.5 });
    expect(w.common.some((c) => c.key === "market=solana")).toBe(false);
  });

  it("has nothing to say without a fall or without enough out-of-sample judgments", () => {
    expect(worstMoment({ trades: trades.filter((t) => t.ret > 0), stake: 10, days: 7, now: NOW, minJudged: 1 })).toBeNull();
    expect(worstMoment({ trades, stake: 10, days: 7, now: NOW })).toBeNull();
  });
});

describe("missed winners (Jarne, 12 Dec: catch the big winners it skips)", () => {
  const s = (d: number) => new Date(NOW.getTime() - d * DAY);
  const wallet = { market: "solana", src: "wallet" };
  const fomo = { market: "solana", src: "fomo" };
  const trades = [
    trade("w1", 3, 0.8, { live: live("skip", s(3.1), "overslaan (30): FOMO −12"), f: wallet }),
    trade("w2", 2, 0.6, { live: live("doubt", s(2.1), "twijfel (50): liquiditeit onder $25k −5"), f: wallet }),
    trade("small", 2, 0.2, { live: live("skip", s(2.1)), f: wallet }),
    trade("l1", 3, -0.3, { live: live("skip", s(3.1)), f: fomo }),
    trade("l2", 3, -0.4, { live: live("skip", s(3.1)), f: fomo }),
    trade("l3", 2, -0.2, { live: live("skip", s(2.1)), f: fomo }),
    trade("l4", 1, -0.1, { live: live("doubt", s(1.1)), f: wallet }),
    trade("taken", 1, 0.9, { live: live("enter", s(1.1)), f: wallet }),
    trade("unjudged", 1, 2.0, { f: wallet }),
  ];

  it("lists the skipped trades that closed above +50% after costs, with the model's reason, and what set them apart", () => {
    expect(BIG_WIN).toBe(0.5);
    const m = missedWinners({ trades, days: 7, now: NOW, minJudged: 1 })!;
    expect(m.top.map((t) => t.label)).toEqual(["W1", "W2"]);
    expect(m.top[0]).toMatchObject({ decision: "skip", reason: "overslaan (30): FOMO −12", by: "live" });
    expect(m.skipped).toBe(7);
    expect(m.winners).toBe(2);
    expect(m.losers).toBe(4);
    // Both skipped winners came from a good wallet, against 1 of the 4 skipped losers.
    expect(m.distinguishing[0]).toMatchObject({ key: "src=wallet", count: 2, share: 1, baseCount: 1, baseShare: 0.25 });
  });

  it("says nothing without enough out-of-sample judgments, and an empty list when nothing big was missed", () => {
    expect(missedWinners({ trades, days: 7, now: NOW })).toBeNull();
    const m = missedWinners({ trades: trades.filter((t) => t.ret < 0.5), days: 7, now: NOW, minJudged: 1 })!;
    expect(m.top).toEqual([]);
    expect(m.distinguishing).toEqual([]);
  });
});
