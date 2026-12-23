// The robo's price check may only compare listings of the SAME fund (Jarne, 21 Dec: "alles altijd dubbel checken").
// 23 Dec: the Basis stayed in cash because the bond "Xetra line" X03G.DE was a different fund (Xtrackers II Germany
// Government Bond, LU0643975161) and its price was 25,6% away from XGLE.MI (LU0290355717); and the gold check listing
// 4GLD.F was not reachable. These tests pin the symbols per ISIN and the fallbacks of the check source.
import { describe, expect, it } from "vitest";
import { checkQuote } from "../src/integrations/roboQuotes.js";
import { LISTINGS, NOT_OUR_FUNDS, UNIVERSE } from "../src/lib/robo.js";

/** The expected data table: ISIN, Xetra line (+ other spellings), check listings on other exchanges. */
const EXPECTED = [
  { asset: "equity", isin: "IE00BK5BQT80", symbol: "VWCE.DE", aliases: [], check: ["VWCE.MI"] },
  { asset: "bonds", isin: "LU0290355717", symbol: "XGLE.DE", aliases: ["DBXN.DE"], check: ["XGLE.MI", "DBXN.SG"] },
  { asset: "gold", isin: "DE000A0S9GB0", symbol: "4GLD.DE", aliases: [], check: ["4GLD.SG", "4GLD.F", "4GLD.BE"] },
  { asset: "cash", isin: "LU0290358497", symbol: "XEON.DE", aliases: [], check: ["XEON.MI"] },
] as const;

describe("robo universe: every price source is a listing of the same ISIN", () => {
  it("pins ISIN, Xetra line and check listings per block", () => {
    for (const e of EXPECTED) {
      const u = UNIVERSE[e.asset];
      expect({ isin: u.isin, symbol: u.symbol, aliases: u.aliases, check: u.checkSymbols }).toEqual({ isin: e.isin, symbol: e.symbol, aliases: [...e.aliases], check: [...e.check] });
    }
  });

  it("every symbol used is a documented listing of that ISIN, with a source", () => {
    for (const u of Object.values(UNIVERSE)) {
      const known = LISTINGS[u.isin];
      expect(known, u.isin).toBeTruthy();
      for (const s of [u.symbol, ...u.aliases, ...u.checkSymbols]) {
        const l = known.find((x) => x.symbol === s);
        expect(l, `${s} is no listing of ${u.isin}`).toBeTruthy();
        expect(l!.source.length).toBeGreaterThan(5);
      }
    }
  });

  it("a symbol belongs to one ISIN only, and look-alike funds are never used", () => {
    const owner = new Map<string, string>();
    for (const [isin, ls] of Object.entries(LISTINGS)) for (const l of ls) {
      expect(owner.get(l.symbol), `${l.symbol} under two ISINs`).toBeUndefined();
      owner.set(l.symbol, isin);
    }
    const used = Object.values(UNIVERSE).flatMap((u) => [u.symbol, ...u.aliases, ...u.checkSymbols]);
    for (const bad of Object.keys(NOT_OUR_FUNDS)) expect(used).not.toContain(bad);
    expect(used).not.toContain("X03G.DE");
  });

  it("the check listings are on other exchanges than the Xetra line (a true second place)", () => {
    for (const u of Object.values(UNIVERSE)) {
      expect(u.checkSymbols.length).toBeGreaterThan(0);
      for (const c of u.checkSymbols) {
        expect(c.endsWith(".DE"), c).toBe(false);
        expect([u.symbol, ...u.aliases]).not.toContain(c);
      }
    }
  });
});

describe("robo quotes: fallbacks never drop the second source", () => {
  const day = 86_400_000;
  const chart = (price: number, ageDays: number) => ({ chart: { result: [{ meta: { currency: "EUR" }, timestamp: [Math.floor((Date.now() - ageDays * day) / 1000)], indicators: { quote: [{ close: [price] }] } }] } });
  /** Fake network: Stooq says N/D; Yahoo answers per symbol from the table, 404 otherwise. */
  const net = (yahoo: Record<string, { price: number; age: number }>, calls: string[] = []) =>
    (async (input: string | URL | Request) => {
      const url = String(input);
      calls.push(url);
      if (url.includes("stooq.com")) return new Response("Symbol,Date,Time,Open,High,Low,Close,Volume\nXGLE.DE,N/D,N/D,N/D,N/D,N/D,N/D,N/D\n");
      const sym = decodeURIComponent(url.split("/chart/")[1]?.split("?")[0] ?? "");
      const q = yahoo[sym];
      return q ? new Response(JSON.stringify(chart(q.price, q.age))) : new Response("not found", { status: 404 });
    }) as typeof fetch;

  it("check: Stooq empty, first other listing dead, takes the next listing of the same fund", async () => {
    const q = await checkQuote("4GLD.DE", ["4GLD.SG", "4GLD.F", "4GLD.BE"], net({ "4GLD.F": { price: 120.5, age: 0 }, "4GLD.BE": { price: 999, age: 0 } }));
    expect(q?.source).toBe("Yahoo 4GLD.F");
    expect(q?.price).toBe(120.5);
  });

  it("check: skips a stale listing for a fresh one, takes the first fresh one (no shopping for agreement)", async () => {
    const q = await checkQuote("XGLE.DE", ["XGLE.MI", "DBXN.SG"], net({ "XGLE.MI": { price: 220, age: 20 }, "DBXN.SG": { price: 221, age: 0 } }));
    expect(q?.source).toBe("Yahoo DBXN.SG");
  });

  it("check: only stale listings → the stale quote comes back (the check then says how old); none → null", async () => {
    const q = await checkQuote("XGLE.DE", ["XGLE.MI"], net({ "XGLE.MI": { price: 220, age: 20 } }));
    expect(q?.source).toBe("Yahoo XGLE.MI");
    expect(await checkQuote("XGLE.DE", ["XGLE.MI"], net({}))).toBeNull();
  });
});

describe("robo quotes diagnostic (GET /api/robo/quotes-check): what every source answered, read-only", async () => {
  const { quotesDiagnostic } = await import("../src/integrations/roboQuotes.js");
  const day = 86_400_000;
  const chart = (price: number, ageDays = 0) => JSON.stringify({ chart: { result: [{ meta: { currency: "EUR" }, timestamp: [Math.floor((Date.now() - ageDays * day) / 1000)], indicators: { quote: [{ close: [price] }] } }] } });
  const today = new Date().toISOString().slice(0, 10);
  const fake = (async (input: string | URL | Request) => {
    const url = String(input);
    if (url.includes("stooq.com")) {
      if (url.includes("s=xauusd")) return new Response(`Symbol,Date,Time,Open,High,Low,Close,Volume\nXAUUSD,${today},16:00:00,1,1,1,4300,0\n`);
      if (url.includes("s=eurusd")) return new Response(`Symbol,Date,Time,Open,High,Low,Close,Volume\nEURUSD,${today},16:00:00,1,1,1,1.16,0\n`);
      return new Response("Symbol,Date,Time,Open,High,Low,Close,Volume\nX,N/D,N/D,N/D,N/D,N/D,N/D,N/D\n");
    }
    const sym = decodeURIComponent(url.split("/chart/")[1]?.split("?")[0] ?? "");
    const prices: Record<string, number> = { "VWCE.DE": 140, "VWCE.MI": 140.2, "XGLE.DE": 220, "XGLE.MI": 220.5, "XEON.DE": 148, "XEON.MI": 148.1, "4GLD.DE": 119.5, "GC=F": 4310, "EURUSD=X": 1.16 };
    if (sym === "4GLD.SG") return new Response("forbidden", { status: 403 });
    return prices[sym] != null ? new Response(chart(prices[sym])) : new Response("not found", { status: 404 });
  }) as typeof fetch;

  it("lists main, Stooq and each check listing per instrument, with the error, and the verdict of the real check", async () => {
    const d = await quotesDiagnostic(fake);
    expect(d.instruments.map((i) => i.asset)).toEqual(["equity", "bonds", "gold", "cash"]);
    const gold = d.instruments.find((i) => i.asset === "gold")!;
    expect(gold.main[0]).toMatchObject({ symbol: "4GLD.DE", price: 119.5 });
    expect(gold.stooq).toMatchObject({ symbol: "4GLD.DE", error: expect.stringMatching(/geen koers/) });
    expect(gold.listings.map((l) => [l.symbol, l.price ?? l.error])).toEqual([["4GLD.SG", "HTTP 403"], ["4GLD.F", "HTTP 404"], ["4GLD.BE", "HTTP 404"]]);
    expect(gold.gram!.parts.map((p) => p.symbol)).toEqual(["GC=F", "EURUSD=X", "xauusd", "eurusd"]);
    expect(gold.gram!.quotes[1]?.price).toBeCloseTo(4300 / 1.16 / 31.1034768, 4);
    expect(gold.verdict).toMatchObject({ ok: true, via: "goud per gram (Stooq XAUUSD)" });
    const bonds = d.instruments.find((i) => i.asset === "bonds")!;
    expect(bonds.verdict).toMatchObject({ ok: true, via: "Yahoo XGLE.MI" });
    expect(bonds.gram).toBeUndefined();
  });
});
