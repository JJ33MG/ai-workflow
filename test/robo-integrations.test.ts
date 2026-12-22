// Trading 212 demo client and the robo's price sources, with fake fetches: nothing here touches the network.
import { describe, expect, it } from "vitest";
import { assertDemo, demoCreds, t212Demo, tickerFor, T212_DEMO_BASE } from "../src/integrations/trading212.js";
import { metalQuotes, monthEndCloses, parseStooq } from "../src/integrations/roboQuotes.js";

describe("Trading 212 demo client", () => {
  const creds = { key: "KEY123", secret: "SECRET456" };
  it("only talks to the demo host", () => {
    expect(() => assertDemo("https://live.trading212.com/api/v0")).toThrow(/alleen de demo/);
    expect(() => assertDemo(T212_DEMO_BASE)).not.toThrow();
    expect(() => t212Demo(creds, fetch, "https://live.trading212.com/api/v0")).toThrow();
  });
  it("reads the key from two Railway variables, or stays on paper", () => {
    expect(demoCreds({})).toBeNull();
    expect(demoCreds({ T212_DEMO_API_KEY: "a", T212_DEMO_API_SECRET: "b" })).toEqual({ key: "a", secret: "b" });
  });
  it("sends Basic key:secret, posts a market order as given (negative = sell), and never repeats the key in an error", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const ok = (async (u: string, init: RequestInit) => {
      calls.push({ url: u, init });
      return new Response(JSON.stringify({ id: 7, ticker: "VWCEd_EQ", quantity: -1.5, status: "NEW" }), { status: 200 });
    }) as unknown as typeof fetch;
    const b = t212Demo(creds, ok);
    await b.marketOrder("VWCEd_EQ", -1.5);
    expect(calls[0].url).toBe("https://demo.trading212.com/api/v0/equity/orders/market");
    expect((calls[0].init.headers as Record<string, string>).authorization).toBe(`Basic ${Buffer.from("KEY123:SECRET456").toString("base64")}`);
    expect(JSON.parse(String(calls[0].init.body))).toEqual({ ticker: "VWCEd_EQ", quantity: -1.5 });
    const bad = (async () => new Response("bad key KEY123 SECRET456", { status: 401 })) as unknown as typeof fetch;
    const err = await t212Demo(creds, bad).positions().catch((e: Error & { status: number }) => e);
    expect((err as { status: number }).status).toBe(401);
    expect((err as Error).message).not.toMatch(/KEY123|SECRET456/);
  });
  it("finds the euro line of an ISIN", () => {
    const ins = [{ ticker: "VWRA_US", isin: "IE00BK5BQT80", currencyCode: "USD", name: "x" }, { ticker: "VWCEd_EQ", isin: "IE00BK5BQT80", currencyCode: "EUR", name: "x" }];
    expect(tickerFor(ins, "IE00BK5BQT80")).toBe("VWCEd_EQ");
    expect(tickerFor(ins, "nope")).toBeNull();
  });
});

describe("price sources", () => {
  it("parses Stooq's quote CSV and refuses N/D", () => {
    expect(parseStooq("Symbol,Date,Time,Open,High,Low,Close,Volume\nVWCE.DE,2026-12-22,17:35:12,140,141,139,140.5,1000\n", "VWCE.DE")).toEqual({ price: 140.5, at: "2026-12-22T17:35:12.000Z", source: "Stooq VWCE.DE" });
    expect(parseStooq("Symbol,Date,Time,Open,High,Low,Close,Volume\nX.DE,N/D,N/D,N/D,N/D,N/D,N/D,N/D\n", "X.DE")).toBeNull();
  });
  it("keeps the last close of each finished month only", () => {
    const d = (s: string) => Date.parse(`${s}T16:00:00Z`);
    const t = [d("2026-10-30"), d("2026-10-31"), d("2026-11-27"), d("2026-11-30"), d("2026-12-21")];
    expect(monthEndCloses(t, [1, 2, 3, 4, 5], new Date("2026-12-22T12:00:00Z"))).toEqual([2, 4]);
  });
  it("values physical gold in euro per gram from two places (Yahoo future + EURUSD, Stooq spot + EURUSD)", async () => {
    const chart = (price: number) => JSON.stringify({ chart: { result: [{ timestamp: [1_766_400_000], indicators: { quote: [{ close: [price] }] } }] } });
    const fake = (async (u: string) => {
      if (u.includes("GC%3DF") || u.includes("GC=F")) return new Response(chart(4300), { status: 200 });
      if (u.includes("EURUSD")) return new Response(chart(1.16), { status: 200 });
      if (u.includes("xauusd")) return new Response("Symbol,Date,Time,Open,High,Low,Close,Volume\nXAUUSD,2026-12-22,16:00:00,1,1,1,4290,0\n", { status: 200 });
      if (u.includes("eurusd")) return new Response("Symbol,Date,Time,Open,High,Low,Close,Volume\nEURUSD,2026-12-22,16:00:00,1,1,1,1.16,0\n", { status: 200 });
      return new Response("", { status: 404 });
    }) as unknown as typeof fetch;
    const [a, b] = await metalQuotes("gold", fake);
    expect(b!.price).toBeCloseTo(4290 / 1.16 / 31.1034768, 6);
    expect(b!.source).toBe("Stooq XAUUSD");
    expect(a!.price).toBeCloseTo(4300 / 1.16 / 31.1034768, 6);
    expect(a!.source).toBe("Yahoo GC=F");
  });
});
