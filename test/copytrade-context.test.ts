// Jarne, 1 Dec: the market context comes from free public data and is refreshed every hour, incrementally.
import { describe, expect, it, vi } from "vitest";

const settings = new Map<string, unknown>();
vi.mock("../src/db.js", () => ({
  getSetting: async (k: string) => settings.get(k) ?? null,
  setSetting: async (k: string, v: unknown) => { settings.set(k, v); },
}));
const { refreshContext, loadContext } = await import("../src/agents/copytradeContext.js");

const H = 3600_000;
const now = new Date(Date.UTC(2026, 11, 1, 12));
function fakeFetch(calls: string[]) {
  return (async (url: string, init?: { body?: string }) => {
    const body = init?.body ? JSON.parse(init.body) : null;
    calls.push(body ? `${body.type}:${body.coin ?? body.req?.coin ?? ""}` : String(url));
    const json = (v: unknown) => new Response(JSON.stringify(v), { status: 200 });
    if (String(url).includes("alternative.me")) return json({ data: [{ value: "30", timestamp: String(Math.floor((now.getTime() - 86_400_000) / 1000)) }] });
    if (body.type === "candleSnapshot") return json(Array.from({ length: 30 }, (_, i) => ({ t: now.getTime() - (30 - i) * H, o: "100", h: "101", l: "99", c: String(100 + i), v: "1" })));
    if (body.type === "fundingHistory") return json([{ coin: body.coin, fundingRate: "0.0001", premium: "0", time: Math.max(body.startTime, now.getTime() - 2 * H) }]);
    return json([]);
  }) as unknown as typeof fetch;
}

describe("copy-trade market context", () => {
  it("stores BTC candles, the Fear & Greed history and funding for the coins it follows", async () => {
    const calls: string[] = [];
    const r = await refreshContext({ fetchImpl: fakeFetch(calls), now, coins: ["ETH", "SOL"] });
    expect(r).toMatchObject({ btc: 30, fng: 1, coins: 2 });
    const ctx = (await loadContext())!;
    expect(ctx.btc).toHaveLength(30);
    expect(ctx.funding!.ETH[0].r).toBe(0.0001);
    expect(calls.filter((c) => c.startsWith("fundingHistory"))).toEqual(["fundingHistory:ETH", "fundingHistory:SOL"]);
  });
  it("fetches funding only from where it stopped last time and keeps what it had", async () => {
    const calls: string[] = [];
    await refreshContext({ fetchImpl: fakeFetch(calls), now: new Date(now.getTime() + 3 * H), coins: ["ETH"] });
    const ctx = (await loadContext())!;
    expect(ctx.funding!.ETH.length).toBe(2);
    expect(ctx.funding!.SOL.length).toBe(1);
  });
});

describe("copy-trade market context: polite to Hyperliquid (1 Dec)", () => {
  it("skips builder markets (names with a colon) and waits and retries once when Hyperliquid says too many requests", async () => {
    settings.clear();
    let first = true;
    const calls: string[] = [];
    const base = fakeFetch(calls);
    const f = (async (url: string, init?: { body?: string }) => {
      const body = init?.body ? JSON.parse(init.body) : null;
      if (body?.type === "fundingHistory" && body.coin === "ETH" && first) { first = false; return new Response("", { status: 429 }); }
      return base(url, init);
    }) as unknown as typeof fetch;
    const r = await refreshContext({ fetchImpl: f, now, coins: ["ETH", "xyz:MSTR", "para:PAPER"], retryMs: 1 });
    expect(r.errors).toEqual([]);
    expect(r.coins).toBe(1);
    expect(calls.filter((c) => c.startsWith("fundingHistory"))).toEqual(["fundingHistory:ETH"]);
  });
});
