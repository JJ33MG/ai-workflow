// The time machine against a real PostgreSQL (skipped without TEST_DATABASE_URL): every new paper entry (patterns,
// Hyperliquid, the learning trader, the €100 paper portfolio and the swing test) gets odds from history before its
// entry and a risk-based size, without any change to the trade itself; the weekly study and its evidence line; the
// Copy-trade page shows a line per strategy and the per-trade odds. Paper only: no order endpoint is ever touched.
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

class FakeNode {
  children: FakeNode[] = [];
  attrs: Record<string, string> = {};
  className = "";
  constructor(public tag: string, public text = "") {}
  append(...xs: FakeNode[]) { this.children.push(...xs); }
  replaceChildren(...xs: FakeNode[]) { this.children = xs; }
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  addEventListener() {}
  get textContent(): string { return this.text + this.children.map((c) => c.textContent).join(" "); }
}

const H = 3600_000;
const DAY = 86_400_000;
const NOW = new Date("2026-12-16T12:00:00Z");

/** A noisy hourly walk ending just before `end` (deterministic). */
function hourly(end: number, hours: number) {
  const out: { t: number; o: number; h: number; l: number; c: number }[] = [];
  let px = 100, x = 1;
  const start = Math.floor(end / H) * H - hours * H;
  for (let i = 0; i < hours + 48; i++) {
    x = (x * 16807) % 2147483647;
    const next = px * (1 + ((x / 2147483647) - 0.5) * 0.02);
    out.push({ t: start + i * H, o: px, h: Math.max(px, next) * 1.002, l: Math.min(px, next) * 0.998, c: next });
    px = next;
  }
  return out;
}

describe.skipIf(!url)("time machine", async () => {
  const g = globalThis as Record<string, unknown>;
  const { db, setSetting } = await import("../src/db.js");
  const { markTimeMachine, runTimeMachineStudy, timeMachineView, copyBracket, swingBracket } = await import("../src/agents/timeMachine.js");
  const { timeMachineEvidence } = await import("../src/agents/timeMachineEvidence.js");

  const reset = async () => {
    await db.copyPosition.deleteMany({ where: { handle: { startsWith: "tm-" } } });
    await db.paperTrade.deleteMany({ where: { journalId: { startsWith: "tm-" } } });
    await db.swingTrade.deleteMany({ where: { id: { startsWith: "TMC-" } } });
    await db.swingCandle.deleteMany({ where: { coin: "TMC" } });
    await db.setting.deleteMany({ where: { key: { startsWith: "timemachine." } } });
  };
  beforeEach(reset);
  afterAll(async () => { await reset(); delete g.window; delete g.document; delete g.Node; });

  const copy = (o: { strategy: string; at: Date; closed?: { exit: number } }) => db.copyPosition.create({
    data: { strategy: o.strategy, userId: "u1", handle: `tm-${o.strategy}`, token: "ETH", tokenAddress: "ETH", chain: "hyperliquid", side: "long", source: "hyperliquid",
      stakeEur: 10, entryPrice: 100, openedAt: o.at, lastPrice: 100, ...(o.closed ? { exitPrice: o.closed.exit, closedAt: new Date(o.at.getTime() + 5 * H), exitReason: "trader sloot" } : {}) },
  });

  it("writes odds and a risk-based size on every new paper entry, from history before the entry only, and changes nothing else", async () => {
    const at = new Date(NOW.getTime() - 2 * H);
    const p1 = await copy({ strategy: "patterns", at });
    const p2 = await copy({ strategy: "hl", at: new Date(at.getTime() - H) });
    const other = await copy({ strategy: "top10", at }); // a stopped memecoin strategy: not looked at
    await db.paperTrade.create({ data: { journalId: "tm-j1", label: "ETH", symbol: "ETH", chain: "hyperliquid", source: "hyperliquid", side: "long", stakeEur: 3, entryPx: 100, cost: 0.001, costBasis: "hyperliquid",
      score: 70, reason: "x", features: {}, exitRule: "follow", openedAt: at } });
    for (let i = 0; i < 400; i++) {
      const day = new Date(Date.parse("2025-11-01T00:00:00Z") + i * DAY).toISOString().slice(0, 10);
      const c = 100 * (1 + 0.1 * Math.sin(i / 9));
      await db.swingCandle.create({ data: { coin: "TMC", day, open: c, high: c * 1.03, low: c * 0.97, close: c * (1 + 0.01 * Math.cos(i)) } });
    }
    await db.swingTrade.create({ data: { id: "TMC-2026-12-06", coin: "TMC", setup: "uitbraak", signalDay: "2026-12-05", openDay: "2026-12-06", entryPx: 100, stakeEur: 20,
      plan: { stop0: 90, risk: 10, tp: 130, timeDay: "2027-01-05", trail: "atr4", text: [] }, stop: 90, lastPx: 100, features: {}, reason: "x" } });

    const asked: { sym: string; end: number }[] = [];
    const candles = async (_chain: string, sym: string, _s: Date, end: Date) => {
      asked.push({ sym, end: end.getTime() });
      // Wild candles after the entry must not matter: the history is cut at the entry.
      return [...hourly(end.getTime(), 24 * 40), { t: end.getTime() + H, o: 1, h: 1000, l: 0.5, c: 1000 }];
    };
    const before = await db.copyPosition.findUnique({ where: { id: p1.id } });
    const r = await markTimeMachine({ now: NOW, candles });
    expect(r.marked).toBeGreaterThanOrEqual(4);
    const eth = asked.filter((x) => x.sym === "ETH");
    expect(eth).toHaveLength(1); // ETH asked once for every entry on it, up to the latest entry
    expect(eth[0].end).toBe(at.getTime());

    const a = (await db.copyPosition.findUnique({ where: { id: p1.id } }))!;
    const tm = a.timeMachine as { odds: { pTakeProfit: number; pStop: number; pNeither: number; n: number }; size: { stakeEur: number; lossAtStopEur: number; capped: boolean }; text: string };
    expect(tm.odds.n).toBe(2000);
    expect(tm.odds.pTakeProfit + tm.odds.pStop + tm.odds.pNeither).toBeCloseTo(1, 9);
    expect(tm.text).toBe("winstdoel +3% / stop −1,5% binnen 72 uur");
    // €5 at a 1.5% stop would be ~€300: capped at the €10 copy-trade stake.
    expect(tm.size.stakeEur).toBe(10);
    expect(tm.size.capped).toBe(true);
    // Observe only: the trade itself is untouched.
    expect({ ...a, timeMachine: null }).toEqual({ ...before, timeMachine: null });
    expect((await db.copyPosition.findUnique({ where: { id: other.id } }))!.timeMachine).toBeNull();
    expect((await db.copyPosition.findUnique({ where: { id: p2.id } }))!.timeMachine).not.toBeNull();

    const paper = (await db.paperTrade.findUnique({ where: { journalId: "tm-j1" } }))!;
    expect(paper.stakeEur).toBe(3);
    expect((paper.timeMachine as { odds: unknown }).odds).not.toBeNull();
    const sw = (await db.swingTrade.findUnique({ where: { id: "TMC-2026-12-06" } }))!;
    const st = sw.timeMachine as { interval: string; bracket: { tp: number; sl: number; horizon: number }; odds: unknown; size: { stakeEur: number; lossAtStopEur: number } };
    expect(st.interval).toBe("1d");
    expect(st.bracket.tp).toBeCloseTo(0.3, 9);
    expect(st.bracket.sl).toBeCloseTo(0.1, 9);
    expect(st.bracket.horizon).toBe(30);
    expect(st.odds).not.toBeNull();
    // €5 at a 10% stop plus costs would be about €48; the swing cap (35% of the portfolio) can make it smaller.
    expect(st.size.stakeEur).toBeGreaterThan(0);
    expect(st.size.lossAtStopEur).toBeLessThanOrEqual(5.01);
    if (!(st.size as { capped?: boolean }).capped) expect(st.size.lossAtStopEur).toBeCloseTo(5, 1);

    // Safe to re-run: nothing new to do.
    expect((await markTimeMachine({ now: NOW, candles })).marked).toBe(0);
  });

  it("tries again next run when the candles cannot be fetched, and marks too-short histories as skipped", async () => {
    const p = await copy({ strategy: "brain", at: new Date(NOW.getTime() - H) });
    const r1 = await markTimeMachine({ now: NOW, candles: async () => { throw new Error("HTTP 503"); } });
    expect(r1.marked).toBe(0);
    expect(r1.errors[0]).toMatch(/503/);
    const r2 = await markTimeMachine({ now: NOW, candles: async (_c, _s, _a, end) => hourly(end.getTime(), 10) });
    expect(r2.marked).toBe(1);
    const tm = (await db.copyPosition.findUnique({ where: { id: p.id } }))!.timeMachine as { odds: unknown; skipped: string };
    expect(tm.odds).toBeNull();
    expect(tm.skipped).toMatch(/te weinig koersgeschiedenis/);
  });

  it("the weekly study compares high and low odds after costs and hands its line to the learning agents", async () => {
    expect(await timeMachineEvidence()).toBeNull();
    for (let i = 0; i < 36; i++) {
      const p = await copy({ strategy: "hl", at: new Date(NOW.getTime() - (40 - i) * DAY), closed: { exit: i >= 24 ? 104 : i < 12 ? 97 : 100 } });
      await db.copyPosition.update({ where: { id: p.id }, data: { timeMachine: { v: 1, at: NOW.toISOString(), method: "x", interval: "1h", basis: "b", bracket: { tp: 0.03, sl: 0.015, horizon: 72, interval: "1h" }, text: "winstdoel +3% / stop −1,5% binnen 72 uur",
        odds: { n: 2000, pTakeProfit: i / 40, pStop: 0.5, pNeither: 0.5 - i / 40, medianResult: 0, medianEnd: 0, bars: 900, starts: 30 }, size: { budgetEur: 5, stakeEur: 10, lossAtStopEur: 0.2, capEur: 10, capped: true } } } });
    }
    const r = await runTimeMachineStudy({ now: NOW });
    expect(r.n).toBeGreaterThanOrEqual(36);
    expect(r.groups.find((x) => x.group === "hl")!.verdict).toBe("beter");
    expect(await timeMachineEvidence("hl")).toMatch(/deden het beter.*bewijs, geen regel/);
    expect(await timeMachineEvidence()).toMatch(/Tijdmachine-studie/);
    expect(await timeMachineEvidence("swing")).toBeNull();

    const v = await timeMachineView(NOW);
    const hl = v.strategies.find((s) => s.group === "hl")!;
    expect(hl.line).toMatch(/^Tijdmachine: gemiddelde kans op winstdoel 44% · uitkomst tot nu toe 12 van 36 gesloten met winst/);
    expect(v.trades.filter((t) => t.group === "hl").length).toBe(36);
    expect(v.study?.line).toMatch(/hoge kans/);

    // The Copy-trade page: one line per strategy, the study, and folded the odds per trade; no "undefined" or "NaN".
    g.Node = FakeNode;
    g.document = { createElement: (t: string) => new FakeNode(t), createTextNode: (t: string) => new FakeNode("#text", t), getElementById: () => null };
    g.window = { AGENCY_PREVIEW: { api: async () => ({}) } };
    // @ts-expect-error plain JS module without types
    const { timeMachineBlock } = await import("../src/dashboard/js/copytrade.js");
    const box = timeMachineBlock(JSON.parse(JSON.stringify(v))) as FakeNode;
    const text = box.textContent;
    expect(text).toMatch(/Tijdmachine: gemiddelde kans op winstdoel 44%/);
    expect(text).toMatch(/Tijdmachine per trade \(\d+\)/);
    expect(text).toMatch(/winstdoel \+3% \/ stop −1,5% binnen 72 uur/);
    expect(text).not.toMatch(/undefined|NaN/);
    expect(timeMachineBlock(null)).toBeNull();
  });

  it("brackets: the strategy's own take-profit and stop where it has one", () => {
    expect(copyBracket("smart", "solana", null)).toMatchObject({ tp: 0.4, sl: 0.2, hours: 48 });
    expect(copyBracket("patterns", "hyperliquid", "tp_sl").basis).toBe("het verkoopplan van de strategie");
    expect(copyBracket("brain", "solana", null)).toMatchObject({ tp: 1, sl: 0.3, hours: 168 });
    expect(swingBracket({ entryPx: 100, openDay: "2026-12-01", plan: { stop0: 95, risk: 5, tp: null, timeDay: "2027-12-01" } }).tp).toBeCloseTo(0.15, 9);
    expect(swingBracket({ entryPx: 100, openDay: "2026-12-01", plan: { stop0: 95, risk: 5, tp: null, timeDay: "2027-12-01" } }).hours).toBe(120 * 24);
  });

  it("the budget is a setting", async () => {
    await setSetting("timemachine.settings", { budgetEur: 1 });
    const at = new Date(NOW.getTime() - H);
    const p = await copy({ strategy: "hl", at });
    await markTimeMachine({ now: NOW, candles: async (_c, _s, _a, end) => hourly(end.getTime(), 24 * 30) });
    const tm = (await db.copyPosition.findUnique({ where: { id: p.id } }))!.timeMachine as { size: { budgetEur: number; stakeEur: number; capped: boolean } };
    expect(tm.size.budgetEur).toBe(1);
    // €1 at −1.5% plus costs ≈ €58: still capped at €10.
    expect(tm.size.stakeEur).toBe(10);
  });
});
