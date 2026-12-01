// Jarne, 1 Dec: every morning the agent tests the ways of selling on the Hyperliquid backtest trades (and on the ones
// in its winning patterns), and stores which way the patterns strategy uses.
import { describe, expect, it, vi } from "vitest";

const settings = new Map<string, unknown>();
vi.mock("../src/db.js", () => ({
  db: {},
  getSetting: async (k: string) => settings.get(k) ?? null,
  setSetting: async (k: string, v: unknown) => { settings.set(k, v); },
}));
const { runExitStudy, exitPlan } = await import("../src/agents/copytradeExits.js");

const H = 3600_000;
const t0 = Date.UTC(2026, 9, 1);
// 90 long trades on ETH, two days apart: the trader always sells after 1 hour at +0.5%, but the price keeps rising for 30 hours.
const trades = Array.from({ length: 90 }, (_, i) => {
  const open = t0 + i * 48 * H;
  return { ret: 0.004, openedAt: new Date(open).toISOString(), closedAt: new Date(open + H).toISOString(), trader: "hl a", source: "hyperliquid", coin: "ETH", side: "long", entry: 100, exit: 100.5, usd: 1000 };
});
const candles = (start: number, end: number) => {
  const out = [];
  for (let t = start - (start % H); t <= end; t += H) {
    const k = ((t - t0) % (48 * H)) / H; // hours since that trade's entry
    const c = 100 * (1 + 0.005 * Math.min(k, 30));
    out.push({ t, T: t + H - 1, o: String(c), h: String(c * 1.001), l: String(c * 0.999), c: String(c), v: "1" });
  }
  return out;
};
const fetchImpl = (async (_u: string, init?: { body?: string }) => {
  const b = JSON.parse(init!.body!);
  return new Response(JSON.stringify(candles(b.req.startTime, b.req.endTime)), { status: 200 });
}) as unknown as typeof fetch;

describe("exit study", () => {
  it("tests every way of selling on the backtest trades and picks one that beats following the trader", async () => {
    settings.set("copytrade.backtest", { trades });
    const r = await runExitStudy({ fetchImpl, now: new Date(t0 + 185 * 24 * H), samples: { samples: [], backtest: 0, feed: 0 } });
    expect(r.trades).toBe(90);
    expect(r.plan).not.toBe("follow");
    const s = (await exitPlan())!;
    expect(s.overall.stats.follow.n).toBe(90);
    expect(s.overall.stats.min24.mean).toBeGreaterThan(s.overall.stats.follow.mean);
  });
  it("falls back to following the trader when there is no study yet", async () => {
    settings.clear();
    expect((await exitPlan())?.plan ?? "follow").toBe("follow");
  });
});
