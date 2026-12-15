// The swing test on paper against a real PostgreSQL (skipped without TEST_DATABASE_URL): the daily run caches the
// candles, decides each new closed day exactly as the replay does, keeps the value and the positions with their exit
// plan, sends one digest line a day, and the weekly levers and retro run; the dashboard shows the three side by side.
// Paper only: the candles come from a fake, nothing goes out.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { rng } from "../src/lib/leverReplay.js";
import type { Candle } from "../src/lib/marketContext.js";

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
  getBoundingClientRect() { return { left: 0, width: 640 }; }
  set textContent(t: string) { this.text = t; }
  get textContent(): string { return this.text + this.children.map((c) => c.textContent).join(" "); }
}

const DAY = 86_400_000;
const T0 = Date.parse("2024-06-01T00:00:00Z");
const N = 760;

function walk(seed: number, vol: number, startPx: number): Candle[] {
  const r = rng(seed);
  let px = startPx;
  return Array.from({ length: N }, (_, i) => {
    const ret = Math.sin((i / 120) * Math.PI + seed) * 0.006 + (r() - 0.5) * 2 * vol;
    const o = px, c = px * (1 + ret);
    px = c;
    return { t: T0 + i * DAY, o, h: Math.max(o, c) * (1 + r() * vol * 0.6), l: Math.min(o, c) * (1 - r() * vol * 0.6), c };
  });
}
const DATA = new Map<string, Candle[]>([["BTC", walk(1, 0.025, 40000)], ...Array.from({ length: 8 }, (_, k) => [["ETH", "SOL", "XRP", "DOGE", "AVAX", "LINK", "LTC", "BCH"][k], walk(10 + k, 0.045, 10 + k)] as [string, Candle[]])]);
const candles = async (coin: string, from: Date, to: Date) => {
  const d = DATA.get(coin);
  if (!d) throw new Error("onbekende coin");
  return d.filter((c) => c.t >= from.getTime() && c.t <= to.getTime());
};
const at = (i: number) => new Date(T0 + i * DAY + 2 * 3600_000); // 02:00 UTC on day i: day i-1 is the last closed one

describe.skipIf(!url)("swing test on paper", async () => {
  const g = globalThis as Record<string, unknown>;
  const { db, setSetting, getSetting } = await import("../src/db.js");
  const { swingDaily, loadSwingMarket, loadSwingPaper } = await import("../src/agents/swingPaper.js");
  const { runSwingLevers, runSwingRetro, currentSwingLevers } = await import("../src/agents/swingLearn.js");
  const { swingReport } = await import("../src/agents/swingView.js");
  const { runSwing } = await import("../src/lib/swing.js");
  const { paramsOf } = await import("../src/lib/swingLevers.js");

  const reset = async () => {
    await db.swingCandle.deleteMany();
    await db.swingTrade.deleteMany();
    await db.swingEquity.deleteMany();
    await db.paperEquity.deleteMany();
    await db.paperTrade.deleteMany();
    await db.lesson.deleteMany({ where: { domain: "swing" } });
    await db.setting.deleteMany({ where: { key: { in: ["swing.paper", "swing.replay", "swing.levers", "swing.postmortems", "swing.activity", "paper.start"] } } });
  };
  const { syncAgents } = await import("../src/agents/index.js");
  await syncAgents();
  beforeEach(reset);
  afterAll(async () => { await reset(); delete g.window; delete g.document; delete g.Node; });

  it("starts at the last close, decides each new day exactly like the replay, and keeps every plan", async () => {
    // Looser filters so the synthetic market trades; the live run reads them like any lever value.
    await setSetting("swing.levers", { values: { rs: "uit", regime: "uit", maSlow: 100, maFast: 20 }, changes: [], lastChange: {}, last: null });
    const sent: string[] = [];
    const send = async (l: string) => { sent.push(l); };
    const first = await swingDaily({ now: at(600), candles, pauseMs: 0, send });
    expect(first.processed).toBe(1);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatch(/^Swing \(papier\) €100,00 \(\+0,0%, 0 open\) · lerende trader – · BTC/);
    const again = await swingDaily({ now: at(600), candles, pauseMs: 0, send });
    expect(again.processed).toBe(0);
    expect(sent).toHaveLength(1);
    for (let i = 601; i <= 680; i++) await swingDaily({ now: at(i), candles, pauseMs: 0, send: async () => undefined });
    // A missed day is caught up: two days at once.
    await swingDaily({ now: at(682), candles, pauseMs: 0, send: async () => undefined });
    const paper = (await loadSwingPaper())!;
    expect(paper.lastDay).toBe(new Date(T0 + 681 * DAY).toISOString().slice(0, 10));
    expect(await db.swingCandle.count()).toBe(9 * 682);

    // The live portfolio is the replay of the same days from the same start: same machine, no look-ahead.
    const m = await loadSwingMarket(paper.universe);
    const run = runSwing(m, paramsOf(await currentSwingLevers()), { from: paper.start.day, to: new Date(T0 + 682 * DAY).toISOString().slice(0, 10) });
    const eq = await db.swingEquity.findMany({ orderBy: { day: "asc" } });
    expect(eq.map((e) => ({ day: e.day, equity: e.equityEur }))).toEqual(run.curve);
    const trades = await db.swingTrade.findMany();
    expect(trades.length).toBe(run.trades.length + run.state.positions.length);
    expect(trades.length).toBeGreaterThan(2);
    for (const t of trades) {
      const plan = t.plan as { stop0: number; timeDay: string; text: string[] };
      expect(plan.stop0).toBeLessThan(t.entryPx);
      expect(plan.text).toHaveLength(4);
      if (t.closeDay) expect(t.closeDay <= plan.timeDay).toBe(true);
    }
    const replay = await getSetting<{ metrics: { n: number }; btc: unknown }>("swing.replay");
    expect(replay!.metrics.n).toBeGreaterThan(0);
    expect(replay!.btc).toBeTruthy();
  }, 180_000);

  it("weekly levers and retro run on the cached candles and the page shows the three side by side", async () => {
    await setSetting("swing.levers", { values: { rs: "uit", regime: "uit", maSlow: 100, maFast: 20 }, changes: [], lastChange: {}, last: null });
    await setSetting("paper.start", { at: new Date(T0 + 590 * DAY).toISOString(), startEur: 100, btcUsd: null });
    for (let i = 595; i <= 700; i += 5) await db.paperEquity.create({ data: { hour: new Date(T0 + i * DAY + 20 * 3600_000).toISOString().slice(0, 13), at: new Date(T0 + i * DAY + 20 * 3600_000), equityEur: 100 + (i - 595) / 20, cashEur: 90, openEur: 10, open: 1, btcUsd: null } });
    for (let i = 600; i <= 690; i++) await swingDaily({ now: at(i), candles, pauseMs: 0, send: async () => undefined });
    const lv = await runSwingLevers({ now: at(690), send: async () => undefined });
    expect(Array.isArray(lv.changed)).toBe(true);
    const st = await getSetting<{ last: { levers: unknown[] } }>("swing.levers");
    expect(st!.last.levers).toHaveLength(13);
    const pm = await runSwingRetro({ now: at(690) });
    expect(pm!.notes.length).toBeGreaterThan(0);
    expect(pm!.lessons).toBeTruthy();

    const report = JSON.parse(JSON.stringify(await swingReport(at(690))));
    expect(report.comparison.lines.map((l: { label: string }) => l.label)).toEqual(["Lerende trader (papier)", "Swing (papier)", "Gewoon BTC houden"]);
    expect(report.comparison.lines[0].retPct).not.toBeNull();
    expect(report.comparison.series.length).toBeGreaterThan(50);
    expect(report.replay.since).toBeTruthy();

    g.Node = FakeNode;
    g.document = { createElement: (t: string) => new FakeNode(t), createElementNS: (_: string, t: string) => new FakeNode(t), createTextNode: (t: string) => new FakeNode("#text", t), getElementById: () => null };
    g.window = { AGENCY_PREVIEW: { api: async (path: string) => (path === "/api/swing" ? report : {}) } };
    // @ts-expect-error plain JS module without types
    const { swingSection } = await import("../src/dashboard/js/swing.js");
    const box = swingSection() as unknown as FakeNode;
    await new Promise((r) => setTimeout(r, 20));
    const text = box.textContent;
    expect(text).toContain("Swing-test (papier) naast de lerende trader");
    expect(text).toContain("Naast elkaar sinds");
    expect(text).toContain("Gewoon BTC houden");
    expect(text).toContain("Terugblik");
    expect(text).toContain("Zelfverbetering: hefbomen van de swing-test");
    if (report.open.length) expect(text).toContain("stop-loss");
    expect(text).not.toMatch(/undefined|NaN|\[object Object\]|Laden mislukt/);

    const { SCHEDULE } = await import("../src/scheduler.js");
    expect(SCHEDULE.find((x) => x.agentId === "swing" && x.type === "swing_daily")!.cron).toBe("21 3 * * *");
    expect(SCHEDULE.find((x) => x.agentId === "swing" && x.type === "swing_levers")!.cron).toBe("21 4 * * 0");
    const { agents } = await import("../src/agents/index.js");
    expect(Object.keys(agents.get("swing")!.handlers).sort()).toEqual(["swing_daily", "swing_levers", "swing_retro"]);
  }, 180_000);
});
