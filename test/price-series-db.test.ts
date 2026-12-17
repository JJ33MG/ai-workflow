// Price series per coin against a real PostgreSQL (skipped without TEST_DATABASE_URL), 17 Dec: the exit study keeps
// candles per coin (with the range they cover), asks only what is missing, studies every closed trade it has candles
// for (not only the newest 400), and the nightly lever experiment cuts its paths from the same store. Paper only: no
// trades, no network (fake candles).
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { Candle } from "../src/lib/marketContext.js";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("price series per coin", async () => {
  const { db, getSetting, setSetting } = await import("../src/db.js");
  const { runPaperExitStudy, loadPaperExits } = await import("../src/agents/paperExitStudy.js");
  const { loadSeries, storeStats } = await import("../src/agents/priceStore.js");
  const { loadReplayTrades } = await import("../src/agents/learnerLevers.js");
  const { resetJournalCache } = await import("../src/agents/learnerJournal.js");

  const H = 3600_000;
  const DAY = 86_400_000;
  const NOW = new Date("2026-12-17T05:47:00Z");
  const PFX = "PXS";
  const reset = async () => {
    await db.journalEntry.deleteMany({ where: { domain: "trade" } });
    await db.priceSeries.deleteMany();
    await db.setting.deleteMany({ where: { key: { in: ["learner.paperExits", "learner.paperExits.noData", "learner.exitPaths", "learner.model", "learner.activity"] } } });
    resetJournalCache();
  };
  beforeEach(reset);
  afterAll(reset);

  /** `n` closed trades spread over `coins` Solana coins and the last 40 days, each sold after 10 hours. */
  const journal = async (n: number, coins: number, from = 0, now = NOW) => {
    const rows = Array.from({ length: n }, (_, k) => {
      const i = from + k;
      const at = new Date(now.getTime() - 12 * H - ((i * 7919) % (40 * 24)) * H);
      return {
        key: `sig:${PFX}${i}`, domain: "trade", kind: "signal", source: "fomo", market: "solana", symbol: `${PFX}C${i % coins}`, label: `C${i}`, trader: "t", side: "long", at, features: {},
        score: 60, decision: "enter", reason: "x", scoredAt: at, entryPrice: 1.03, closedAt: new Date(at.getTime() + 10 * H), exitPrice: 0.9, ret: (0.9 * 0.97) / 1.03 - 1,
      };
    });
    await db.journalEntry.createMany({ data: rows });
  };
  const wave = (t: number) => 1 + Math.sin(t / H / 5) / 5;
  const fake = (asked: { sym: string; start: number; end: number }[]) => async (_chain: string, sym: string, start: Date, end: Date) => {
    asked.push({ sym, start: start.getTime(), end: end.getTime() });
    const out: Candle[] = [];
    for (let t = Math.ceil(start.getTime() / H) * H; t <= end.getTime(); t += H) out.push({ t, o: wave(t), h: wave(t) * 1.02, l: wave(t) * 0.98, c: wave(t) });
    return out;
  };

  it("studies every closed trade (not only the newest 400) and asks nothing again the next morning", async () => {
    await journal(900, 30);
    await setSetting("learner.exitPaths", { old: { at: 0, candles: [] } });
    const asked: { sym: string; start: number; end: number }[] = [];
    const r = await runPaperExitStudy({ now: NOW, candles: fake(asked) });
    expect(new Set(asked.map((a) => a.sym)).size).toBe(30);
    expect(r.trades).toBe(900);
    expect(r.available).toBe(900);
    expect((await loadPaperExits())!.available).toBe(900);
    const act = await getSetting<{ last: Record<string, { summary: string }> }>("learner.activity");
    expect(act!.last.paper_exits.summary).toMatch(/op 900 van 900 gesloten trades/);
    expect((await loadSeries()).size).toBe(30);

    // The next morning: everything is covered, no coin is asked, all 900 are studied again.
    const again: typeof asked = [];
    const r2 = await runPaperExitStudy({ now: new Date(NOW.getTime() + H), candles: fake(again) });
    expect(again).toHaveLength(0);
    expect(r2.trades).toBe(900);
    // The old per-trade cache is gone.
    expect(await db.setting.findUnique({ where: { key: "learner.exitPaths" } })).toBeNull();
  });

  it("a day later asks only the coins with newly closed trades, and only from the end of what it has", async () => {
    await journal(60, 6);
    await runPaperExitStudy({ now: NOW, candles: fake([]) });
    const before = await loadSeries();
    const next = new Date(NOW.getTime() + DAY);
    // Two new trades on coin 0 and coin 1, closed this night.
    const at = new Date(next.getTime() - 15 * H);
    await db.journalEntry.createMany({ data: [0, 1].map((c) => ({ key: `sig:${PFX}new${c}`, domain: "trade", kind: "signal", source: "fomo", market: "solana", symbol: `${PFX}C${c}`, label: "N", trader: "t", side: "long", at, features: {},
      entryPrice: 1.03, closedAt: new Date(at.getTime() + 10 * H), exitPrice: 0.9, ret: -0.15 })) });
    const asked: { sym: string; start: number; end: number }[] = [];
    const r = await runPaperExitStudy({ now: next, candles: fake(asked) });
    expect(asked.map((a) => a.sym).sort()).toEqual([`${PFX}C0`, `${PFX}C1`]);
    for (const a of asked) expect(a.start).toBe(before.get(`solana|${a.sym}`)!.to - 2 * H);
    expect(r.trades).toBe(62);
  });

  it("keeps the store bounded: candles older than the window and its margin are pruned", async () => {
    await journal(30, 3);
    await runPaperExitStudy({ now: NOW, candles: fake([]) });
    const later = new Date(NOW.getTime() + 30 * DAY);
    await runPaperExitStudy({ now: later, candles: fake([]) });
    const s = await loadSeries();
    for (const x of s.values()) expect(x.candles[0].t).toBeGreaterThanOrEqual(later.getTime() - 53 * DAY);
    const st = await storeStats();
    expect(st.coins).toBe(s.size);
    expect(st.candles).toBe([...s.values()].reduce((a, x) => a + x.candles.length, 0));
  });

  it("the nightly lever experiment gets the same path as the exit study, from the store", async () => {
    await journal(40, 4);
    await setSetting("learner.model", { at: new Date().toISOString(), n: 500, ready: true, bias: 0.3, w: {}, test: null, from: null, to: null });
    await runPaperExitStudy({ now: NOW, candles: fake([]) });
    const trades = await loadReplayTrades(NOW, 45);
    expect(trades).toHaveLength(40);
    expect(trades.every((t) => t.path && t.path.candles.length > 0)).toBe(true);
    const t = trades[0];
    expect(t.path!.entry).toBeCloseTo(1.03 / 1.03, 6);
    expect(t.path!.traderPx).toBe(0.9);
    expect(t.path!.candles[0].t).toBeGreaterThanOrEqual(t.at.getTime() - H);
  });
});
