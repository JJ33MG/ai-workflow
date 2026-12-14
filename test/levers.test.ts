// The self-improvement loop of the learning trader (Jarne, 14 Dec): the levers, the walk-forward replay of the paper
// portfolio, the luck check and the promotion rule. Pure functions only (the nightly job is in levers-db.test.ts).
import { describe, expect, it } from "vitest";
import { DEFAULT_VALUES, LEVERS, candidatesOf, entryBlock, exitParamsOf, exitRuleOf, limitsOf, sellsWithTrader, withDefaults } from "../src/lib/levers.js";
import { type Change, type ReplayTrade, RULES, compareSince, exitOf, judgeCandidate, luckCheck, replay, reviewDue, rng, runExperiment } from "../src/lib/leverReplay.js";
import { planPaperExit, simulatePaperExit, simulatePaperExitAt, RULE_PARAMS } from "../src/lib/paperExits.js";
import { paperGate, stakeFor } from "../src/lib/paperPortfolio.js";

const H = 3600_000;
const DAY = 86_400_000;
const T0 = new Date("2026-11-01T00:00:00Z");

describe("levers registry", () => {
  it("every lever has its default among 3-4 values (2-4 candidates) and unknown stored values fall back", () => {
    for (const d of LEVERS) {
      expect(d.values).toContain(d.def);
      expect(candidatesOf(d.key, d.def).length).toBeGreaterThanOrEqual(2);
      expect(candidatesOf(d.key, d.def).length).toBeLessThanOrEqual(4);
      expect(d.text(d.def)).not.toMatch(/undefined|NaN/);
    }
    expect(withDefaults({ enterAt: 65, maxOpen: 999, sources: "alles" })).toEqual({ ...DEFAULT_VALUES, enterAt: 65 });
    expect(withDefaults(null)).toEqual(DEFAULT_VALUES);
  });

  it("the defaults are today's paper settings", () => {
    const l = limitsOf(DEFAULT_VALUES);
    expect(l).toMatchObject({ maxStake: 5, maxShare: 0.05, maxOpen: 5, dayLossEur: 10, maxPerDay: 0 });
    expect(stakeFor(99, 100, l)).toBe(stakeFor(99, 100));
    expect(exitParamsOf(DEFAULT_VALUES, "solana")).toMatchObject({ ...RULE_PARAMS.chain, sl: 0, maxHoldH: 168 });
    expect(exitParamsOf({ ...DEFAULT_VALUES, sl: 0.3, tp: 2 }, "hyperliquid")).toMatchObject({ tp: 0.2, sl: 0.03 });
    expect(exitRuleOf({ ...DEFAULT_VALUES, exitHl: "trail" }, "hyperliquid")).toBe("trail");
    expect(exitRuleOf({ ...DEFAULT_VALUES, exitWallet: "ladder" }, "historie")).toBe("follow");
    expect(sellsWithTrader(DEFAULT_VALUES, "fomo")).toBe(true);
    expect(sellsWithTrader({ ...DEFAULT_VALUES, maxHold: 24 }, "fomo")).toBe(false);
  });

  it("filters on source, market regime and coin safety read only entry features", () => {
    const t = (source: string, f: Record<string, string>, market = "solana") => ({ source, market, f });
    expect(entryBlock(DEFAULT_VALUES, t("fomo", { btc: "af", veilig: "let_op" }))).toBeNull();
    expect(entryBlock(DEFAULT_VALUES, t("fomo", { veilig: "gevaar" }))).toMatch(/rode vlag/);
    expect(entryBlock({ ...DEFAULT_VALUES, sources: "zonder_hl" }, t("hyperliquid", {}, "hyperliquid"))).toMatch(/bron/);
    expect(entryBlock({ ...DEFAULT_VALUES, sources: "zonder_hl" }, t("historie", {}))).toBeNull();
    expect(entryBlock({ ...DEFAULT_VALUES, regime: "btc_af" }, t("fomo", { btc: "af" }))).toMatch(/BTC/);
    expect(entryBlock({ ...DEFAULT_VALUES, regime: "hebzucht" }, t("fomo", { stemming: "hebzucht" }))).toMatch(/hebzucht/);
    expect(entryBlock({ ...DEFAULT_VALUES, safety: "streng" }, t("fomo", { veilig: "let_op" }))).toMatch(/waarschuwingen/);
    expect(entryBlock({ ...DEFAULT_VALUES, safety: "alleen_schoon" }, t("fomo", {}))).toMatch(/schone/);
    expect(entryBlock({ ...DEFAULT_VALUES, safety: "alleen_schoon" }, t("hyperliquid", {}, "hyperliquid"))).toBeNull();
  });

  it("the paper gate knows a limit of trades per day", () => {
    const s = { open: 0, dayResultEur: 0, cashEur: 100, stakeEur: 2, already: false, openedToday: 5 };
    expect(paperGate(s)).toBeNull();
    expect(paperGate(s, { ...limitsOf(DEFAULT_VALUES), maxPerDay: 5 })).toMatch(/per dag/);
    expect(paperGate({ ...s, open: 3 }, { ...limitsOf(DEFAULT_VALUES), maxOpen: 3 })).toMatch(/3 posities/);
  });
});

describe("stop-loss and holding limit", () => {
  const p = { ...RULE_PARAMS.chain, sl: 0.3, maxHoldH: 24 };
  const c = (h: number, o: number, hi: number, lo: number, cl: number) => ({ t: T0.getTime() + h * H, o, h: hi, l: lo, c: cl });
  const trade = { side: "long", entry: 1, openedAt: T0, traderAt: new Date(T0.getTime() + 100 * H), traderPx: 2 };

  it("sells everything at the stop-loss, before the trader, at the stop or the worse open", () => {
    const r = simulatePaperExitAt("follow", p, trade, [c(0, 1, 1.1, 0.9, 1), c(1, 0.8, 0.85, 0.6, 0.65)], 0);
    expect(r!.ret).toBeCloseTo(-0.3);
    expect(r!.at).toBe(T0.getTime() + 2 * H);
    expect(simulatePaperExit("follow", p, trade, [c(0, 1, 1.1, 0.9, 1), c(1, 0.5, 0.55, 0.4, 0.45)], 0)).toBeCloseTo(-0.5);
  });

  it("closes at the holding limit at the last price, and without the levers nothing changes", () => {
    const candles = Array.from({ length: 30 }, (_, i) => c(i, 1 + i / 100, 1.01 + i / 100, 0.99 + i / 100, 1 + i / 100));
    const r = simulatePaperExitAt("follow", p, trade, candles, 0)!;
    expect(r.ret).toBeCloseTo(0.23);
    expect(r.at).toBe(T0.getTime() + 24 * H);
    expect(simulatePaperExit("follow", RULE_PARAMS.chain, trade, candles, 0)).toBeCloseTo(1);
  });

  it("the live plan applies the same stop-loss and holding limit", () => {
    const s = { side: "long", entry: 1, openedAt: T0 };
    expect(planPaperExit("follow", p, s, 0.69, new Date(T0.getTime() + H), false)).toMatchObject({ action: "close", reason: "stop-loss (−30%)" });
    expect(planPaperExit("follow", p, s, 1.2, new Date(T0.getTime() + 25 * H), false)).toMatchObject({ action: "close", reason: "max 1 dag" });
    expect(planPaperExit("follow", RULE_PARAMS.chain, s, 0.5, new Date(T0.getTime() + 25 * H), false).action).toBe("none");
  });
});

/** Trades every 2 hours over `days`, each sold an hour later; `ret` decides its outcome from its score and time. */
function journal(days: number, ret: (score: number, at: Date, i: number) => number, o: { score?: (i: number) => number; source?: (i: number) => string } = {}): ReplayTrade[] {
  const r = rng(7);
  const out: ReplayTrade[] = [];
  for (let i = 0; i < days * 12; i++) {
    const at = new Date(T0.getTime() + i * 2 * H);
    const score = o.score ? o.score(i) : 50 + Math.floor(r() * 25);
    out.push({ id: `t${i}`, at, closedAt: new Date(at.getTime() + H), ret: ret(score, at, i), symbol: `C${i}`, source: o.source ? o.source(i) : "fomo", market: "solana", side: "long", f: {}, score });
  }
  return out;
}

describe("walk-forward replay of the paper portfolio", () => {
  it("takes only scores at the cut-off, stakes by confidence, and counts profit, win rate and drawdown in €", () => {
    const trades = journal(2, (s) => (s >= 65 ? 0.5 : -0.5), { score: (i) => (i % 2 ? 70 : 60) });
    const m = replay(trades, DEFAULT_VALUES, { from: T0.getTime(), to: T0.getTime() + 2 * DAY });
    expect(m.n).toBe(24);
    expect(m.winRate).toBeCloseTo(0.5);
    // score 70 → €3 × +50%, score 60 → €2 × −50%: +€0.50 per pair
    expect(m.netEur).toBeCloseTo(6);
    expect(m.maxDdEur).toBeCloseTo(1);
    const higher = replay(trades, { ...DEFAULT_VALUES, enterAt: 65 }, { from: T0.getTime(), to: T0.getTime() + 2 * DAY });
    expect(higher).toMatchObject({ n: 12, netEur: 18, maxDdEur: 0 });
  });

  it("respects open positions, the daily loss stop and trades per day in time order", () => {
    // Five trades at once, each sold after 10 hours, all losing 100%: the 6th waits for a free slot; after €10 lost no more today.
    const at = (h: number) => new Date(T0.getTime() + h * H);
    const t = (i: number, h: number, ret: number, hold = 10): ReplayTrade => ({ id: `x${i}`, at: at(h), closedAt: at(h + hold), ret, symbol: `X${i}`, source: "fomo", market: "solana", side: "long", f: {}, score: 99 });
    const trades = [0, 1, 2, 3, 4].map((i) => t(i, 1, -1)).concat([t(5, 2, 0.1), t(6, 12, 0.1), t(7, 13, 0.1, 1)]);
    const m = replay(trades, DEFAULT_VALUES, { from: 0, to: at(48).getTime() });
    // 5 × −€5 = −€25 by 11:00, so the trades at 12:00 and 13:00 are stopped by the daily loss limit.
    expect(m.n).toBe(5);
    expect(m.netEur).toBe(-25);
    const wide = replay(trades, { ...DEFAULT_VALUES, dayLoss: 20, maxOpen: 12 }, { from: 0, to: at(48).getTime() });
    expect(wide.n).toBe(6);
    const perDay = replay(trades, { ...DEFAULT_VALUES, maxPerDay: 5, maxOpen: 12, dayLoss: 20 }, { from: 0, to: at(48).getTime() });
    expect(perDay.n).toBe(5);
  });

  it("never uses an outcome after the purge moment for the older part", () => {
    const trades = journal(2, () => 0.2);
    const split = T0.getTime() + DAY;
    const a = replay(trades, DEFAULT_VALUES, { from: T0.getTime(), to: split, purgeAt: split });
    // Changing a trade opened before the split but sold after it changes nothing in the older part.
    const late = trades.map((t) => (t.at.getTime() === split - 2 * H ? { ...t, closedAt: new Date(split + H), ret: 50 } : t));
    expect(replay(late, DEFAULT_VALUES, { from: T0.getTime(), to: split, purgeAt: split })).toEqual(a);
  });

  it("sells by the chosen way on the price path, and with the trader when no path is known", () => {
    const t = journal(1, () => 0.1)[0];
    const candles = [0, 1, 2].map((h) => ({ t: t.at.getTime() + h * H, o: 1, h: 1, l: h === 1 ? 0.5 : 1, c: 1 }));
    const withPath = { ...t, path: { side: "long", entry: 1, traderAt: t.closedAt.getTime() + 5 * H, traderPx: 1.1, cost: 0, candles } };
    expect(exitOf(t, { ...DEFAULT_VALUES, sl: 0.3 })).toMatchObject({ ret: 0.1, approx: true });
    expect(exitOf(withPath, { ...DEFAULT_VALUES, sl: 0.3 }).ret).toBeCloseTo(-0.3);
    expect(exitOf(withPath, DEFAULT_VALUES)).toMatchObject({ ret: 0.1, approx: false });
  });
});

describe("against luck and the promotion rule", () => {
  const days = Array.from({ length: 15 }, (_, i) => `2026-11-${String(i + 1).padStart(2, "0")}`);
  it("passes a steady edge and fails noise or too few days", () => {
    const r = rng(3);
    const cur = Object.fromEntries(days.map((d) => [d, r() * 2 - 1]));
    const better = Object.fromEntries(days.map((d) => [d, cur[d] + 1 + r() * 0.2]));
    const noise = Object.fromEntries(days.map((d) => [d, cur[d] + (r() * 2 - 1)]));
    expect(luckCheck(better, cur, days, 0.05 / 15).pass).toBe(true);
    expect(luckCheck(noise, cur, days, 0.05 / 15).pass).toBe(false);
    expect(luckCheck({ a: 5 }, {}, ["a", "b"], 0.05).pass).toBe(false);
  });

  it("asks for more profit on the unseen part, no deeper fall, 30 trades and no luck", () => {
    const m = (netEur: number, n = 40, maxDdEur = 5) => ({ n, netEur, winRate: 0.5, maxDdEur, approx: 0, byDay: {} });
    const cur = { sel: m(1), conf: m(1) };
    const luck = { days: 15, meanEur: 1, z: 5, need: 3, bootLowEur: 0.5, pass: true };
    expect(judgeCandidate(cur, { sel: m(0), conf: m(9) }, luck).passes).toBe(false);
    expect(judgeCandidate(cur, { sel: m(5), conf: m(9, 29) }, luck).verdict).toMatch(/te weinig/);
    expect(judgeCandidate(cur, { sel: m(5), conf: m(0) }, luck).verdict).toMatch(/niet op de nieuwste/);
    expect(judgeCandidate(cur, { sel: m(5), conf: m(9, 40, 8) }, luck).verdict).toMatch(/diepere daling/);
    expect(judgeCandidate(cur, { sel: m(5), conf: m(9) }, { ...luck, pass: false }).verdict).toMatch(/toeval/);
    expect(judgeCandidate(cur, { sel: m(5), conf: m(9, 40, 7.25) }, luck).passes).toBe(true);
  });
});

describe("the nightly experiment", () => {
  const NOW = new Date(T0.getTime() + 45 * DAY);
  // Scores 55-59 win steadily; 60+ are a coin flip after costs (deterministic per trade).
  const steady = (s: number, _at: Date, i: number) => (s >= 55 && s < 60 ? 0.3 : s >= 60 ? (i % 2 ? 0.2 : -0.22) : -0.3);

  it("promotes a lower cut-off that wins on the older trades and again on the newest ones", () => {
    const x = runExperiment(journal(45, steady), DEFAULT_VALUES, { now: NOW, days: 45, combos: 6 });
    expect(x.trades).toBeGreaterThan(400);
    expect(x.promote).toMatchObject({ key: "enterAt", from: 60, to: 55 });
    expect(x.promote!.after.netEur).toBeGreaterThan(x.promote!.before.netEur);
    const lever = x.levers.find((l) => l.key === "enterAt")!;
    expect(lever.candidates.filter((c) => c.chosen)).toHaveLength(1);
    expect(x.combos.length).toBeLessThanOrEqual(5);
    // Deterministic: the same night gives the same result.
    expect(runExperiment(journal(45, steady), DEFAULT_VALUES, { now: NOW, days: 45, combos: 6 })).toEqual(x);
  });

  it("does not promote what only worked on the older trades (overfitting) nor a lever changed this week", () => {
    const split = T0.getTime() + 30 * DAY;
    const fading = (s: number, at: Date, i: number) => (s >= 55 && s < 60 ? (at.getTime() < split ? 0.3 : -0.3) : steady(s, at, i));
    const x = runExperiment(journal(45, fading), DEFAULT_VALUES, { now: NOW, days: 45, combos: 0 });
    expect(x.promote).toBeNull();
    expect(x.levers.find((l) => l.key === "enterAt")!.verdict).toMatch(/niet op de nieuwste/);
    const locked = runExperiment(journal(45, steady), DEFAULT_VALUES, { now: NOW, days: 45, combos: 0, lastChange: { enterAt: new Date(NOW.getTime() - 2 * DAY).toISOString() } });
    expect(locked.promote).toBeNull();
    expect(locked.levers.find((l) => l.key === "enterAt")!.verdict).toMatch(/veranderde/);
  });

  it("exit levers wait for price paths and the source lever finds a losing source", () => {
    const src = (i: number) => (i % 3 === 0 ? "hyperliquid" : "fomo");
    const x = runExperiment(journal(45, (s, at, i) => (s < 60 ? -0.3 : src(i) === "hyperliquid" ? -0.15 : 0.12), { source: src }), DEFAULT_VALUES, { now: NOW, days: 45, combos: 0 });
    expect(x.levers.find((l) => l.key === "sl")!.verdict).toMatch(/koersverloop/);
    expect(x.promote).toMatchObject({ key: "sources", to: "zonder_hl" });
  });

  it("reviews a change after a week and says when the new value did worse", () => {
    const trades = journal(45, steady);
    const c: Change = { at: new Date(NOW.getTime() - 8 * DAY).toISOString(), key: "enterAt", from: 60, to: 65, kind: "promote", before: null, after: null, verdict: "" };
    expect(reviewDue(c, NOW)).toBe(true);
    expect(reviewDue({ ...c, reviewedAt: NOW.toISOString() }, NOW)).toBe(false);
    const r = compareSince(trades, { ...DEFAULT_VALUES, enterAt: 65 }, c, new Date(Date.parse(c.at) + RULES.lockDays * DAY));
    expect(r.worse).toBe(r.newV.netEur < r.oldV.netEur);
    const good: Change = { ...c, from: 65, to: 55 };
    expect(compareSince(trades, DEFAULT_VALUES, good, NOW).worse).toBe(false);
  });
});
