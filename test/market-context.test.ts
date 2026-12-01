// Jarne, 1 Dec: the copy-trade agent also looks at the market around each trade, from free public data
// (Hyperliquid candles and funding, the Fear & Greed index): no account, no key, no money.
import { describe, expect, it } from "vitest";
import { contextFeatures, fngBucket, fundingSide, parseCandles, parseFng, parseFunding } from "../src/lib/marketContext.js";

const H = 3600_000;
const t0 = Date.UTC(2026, 10, 1);
const candles = (closes: number[]) => closes.map((c, i) => ({ t: t0 + i * H, o: c, h: c * 1.001, l: c * 0.999, c }));

describe("market context", () => {
  it("reads Hyperliquid candles, funding history and the Fear & Greed series", () => {
    expect(parseCandles([{ t: t0, T: t0 + H - 1, o: "100", h: "101", l: "99", c: "100.5", v: "3" }])).toEqual([{ t: t0, o: 100, h: 101, l: 99, c: 100.5 }]);
    expect(parseFunding([{ coin: "BTC", fundingRate: "0.0000125", premium: "0", time: t0 }])).toEqual([{ t: t0, r: 0.0000125 }]);
    expect(parseFng({ data: [{ value: "22", timestamp: String(t0 / 1000) }] })).toEqual([{ t: t0, v: 22 }]);
    expect(parseCandles("nonsense")).toEqual([]);
  });
  it("calls BTC's last 24 hours up, down or flat, and calm or wild", () => {
    const up = candles(Array.from({ length: 30 }, (_, i) => 100 + i * 0.2)); // +5% in 24h, steady
    expect(contextFeatures({ btc: up }, new Date(t0 + 29 * H))).toMatchObject({ btc: "op", vol: "rustig" });
    const down = candles(Array.from({ length: 30 }, (_, i) => 100 - i * 0.2));
    expect(contextFeatures({ btc: down }, new Date(t0 + 29 * H)).btc).toBe("af");
    const wild = candles(Array.from({ length: 30 }, (_, i) => (i % 2 ? 103 : 100)));
    expect(contextFeatures({ btc: wild }, new Date(t0 + 29 * H))).toMatchObject({ btc: "vlak", vol: "wild" });
  });
  it("uses only data from before the trade (no peeking ahead)", () => {
    const c = candles(Array.from({ length: 60 }, (_, i) => (i < 30 ? 100 : 200)));
    expect(contextFeatures({ btc: c }, new Date(t0 + 29 * H)).btc).toBe("vlak");
    expect(contextFeatures({ btc: c }, new Date(t0 + 2 * H)).btc).toBeUndefined(); // less than a day before it
  });
  it("names the market mood and whether the trade's side pays funding", () => {
    expect(fngBucket(20)).toBe("angst");
    expect(fngBucket(50)).toBe("neutraal");
    expect(fngBucket(80)).toBe("hebzucht");
    expect(fundingSide("long", 0.0001)).toBe("betaalt");
    expect(fundingSide("short", 0.0001)).toBe("ontvangt");
    expect(fundingSide("long", 0.000001)).toBe("nul");
    const f = contextFeatures({ btc: [], fng: [{ t: t0 - 86_400_000, v: 70 }], funding: { ETH: [{ t: t0 - H, r: -0.0002 }] } }, new Date(t0), { coin: "ETH", side: "long" });
    expect(f).toMatchObject({ stemming: "hebzucht", funding: "ontvangt" });
  });
});
