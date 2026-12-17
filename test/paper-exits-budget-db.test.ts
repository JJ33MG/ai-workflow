// 17 Dec: learner:paper_exits failed with "Time-out na 15 min". The journal had 4282 closed trades in 45 days, the 400
// stored price paths cover only the newest, so every morning the study asks for its full 60 coins, one GeckoTerminal coin
// being two calls (about 30 a minute allowed) with waits of 20-60 s on each 429. The study now has a time budget for
// asking (it stops starting new coins and studies with what it has), paces GeckoTerminal under its limit, asks
// Hyperliquid first, never waits on a 429 past its budget, and does not ask again for a week about coins without data.
// Against a real PostgreSQL (skipped without TEST_DATABASE_URL). Paper only: no trades, no network (fake candles).
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { Candle } from "../src/lib/marketContext.js";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("paper exit study stays within its time", async () => {
  const { db } = await import("../src/db.js");
  const { runPaperExitStudy } = await import("../src/agents/paperExitStudy.js");

  const H = 3600_000;
  const NOW = new Date("2026-12-17T05:47:00Z");
  const KEYS = ["learner.paperExits", "learner.paperExits.noData", "learner.exitPaths"];
  const reset = async () => {
    await db.journalEntry.deleteMany({ where: { domain: "trade" } });
    await db.setting.deleteMany({ where: { key: { in: KEYS } } });
    await db.priceSeries.deleteMany();
  };
  beforeEach(reset);
  afterAll(reset);

  /** One closed trade per coin: `chain` coins named PXB<chain><i>. */
  const journal = async (n: number, market: "solana" | "hyperliquid", from = 0) => {
    const rows = Array.from({ length: n }, (_, k) => {
      const i = from + k;
      const at = new Date(NOW.getTime() - (2 + (i % 30)) * 24 * H);
      return {
        key: `sig:PXB${market}${i}`, domain: "trade", kind: "signal", source: market === "hyperliquid" ? "hyperliquid" : "fomo", market,
        symbol: `PXB${market}${i}`, label: `C${i}`, trader: "t", side: "long", at, features: {}, entryPrice: 1.03,
        closedAt: new Date(at.getTime() + 10 * H), exitPrice: 0.9, ret: (0.9 * 0.97) / 1.03 - 1,
      };
    });
    await db.journalEntry.createMany({ data: rows });
  };
  const flat = (start: Date, end: Date): Candle[] => {
    const out: Candle[] = [];
    for (let t = start.getTime(); t <= end.getTime(); t += H) out.push({ t, o: 1, h: 1, l: 1, c: 1 });
    return out;
  };

  it("stops asking for coins when its time budget is used up, and still finishes the study", async () => {
    await journal(60, "solana");
    let clock = 0;
    const asked: string[] = [];
    // Every GeckoTerminal coin takes 20 s here (two calls and a 429 wait): 60 coins would take 20 min.
    const candles = async (_chain: string, sym: string, start: Date, end: Date) => { asked.push(sym); clock += 20_000; return flat(start, end); };
    const r = await runPaperExitStudy({ now: NOW, candles, budgetMs: 5 * 60_000, clock: () => clock, sleep: async (ms) => { clock += ms; } });
    expect(asked.length).toBeLessThanOrEqual(16);
    expect(asked.length).toBeGreaterThan(5);
    expect(clock).toBeLessThanOrEqual(5 * 60_000 + 20_000);
    expect(r.coins).toBe(asked.length);
    expect(r.errors.join(" ")).toMatch(/tijd op/);
    expect(await db.setting.findUnique({ where: { key: "learner.paperExits" } })).not.toBeNull();
    // The next morning the coins kept from this run are not asked again: the rest is.
    const again: string[] = [];
    clock = 0;
    await runPaperExitStudy({ now: NOW, candles: async (_c, sym, s, e) => { again.push(sym); clock += 20_000; return flat(s, e); }, budgetMs: 5 * 60_000, clock: () => clock, sleep: async (ms) => { clock += ms; } });
    expect(again.some((s) => asked.includes(s))).toBe(false);
  });

  it("asks Hyperliquid first and paces GeckoTerminal under its limit", async () => {
    await journal(3, "solana");
    await journal(3, "hyperliquid");
    const order: string[] = [];
    const pauses: number[] = [];
    await runPaperExitStudy({ now: NOW, candles: async (chain, _s, s, e) => { order.push(chain); return flat(s, e); }, pauseMs: 4_500, hlPauseMs: 500, sleep: async (ms) => { pauses.push(ms); } });
    expect(order).toEqual(["hyperliquid", "hyperliquid", "hyperliquid", "solana", "solana", "solana"]);
    expect(pauses).toEqual([500, 500, 500, 4_500, 4_500, 4_500]);
  });

  it("does not ask again for a week about a coin that had no candles", async () => {
    await journal(2, "solana");
    const asked: string[] = [];
    const none = async (_c: string, sym: string) => { asked.push(sym); return [] as Candle[]; };
    await runPaperExitStudy({ now: NOW, candles: none });
    expect(asked).toHaveLength(2);
    await runPaperExitStudy({ now: new Date(NOW.getTime() + 24 * H), candles: none });
    expect(asked).toHaveLength(2);
    await runPaperExitStudy({ now: new Date(NOW.getTime() + 8 * 24 * H), candles: none });
    expect(asked).toHaveLength(4);
  });
});
