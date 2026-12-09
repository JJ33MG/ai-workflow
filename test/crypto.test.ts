// Crypto daily report (Jarne, 9 Dec): parsing Coinbase's public data, the signals and score, the backtest, the
// streaks and the Telegram text. Never trades; tests use synthetic series and mocked responses.
import { describe, expect, it } from "vitest";
import { fetchDailyCandles, parseCandles, parseProducts, pickUniverse } from "../src/integrations/coinbaseMarket.js";
import { BTC, type Series, backtest, buildPanel, cagr, maxDrawdown, run, runDca, runMa200Sleeves, strategies } from "../src/lib/cryptoBacktest.js";
import { type Snapshot, type SnapshotCoin, formatBacktest, formatDaily, streaks, watchlist } from "../src/lib/cryptoReport.js";
import { computeSignals, rank, ret, scoreOf, sma, volatility } from "../src/lib/cryptoSignals.js";

const day = (i: number) => new Date(Date.UTC(2022, 0, 1) + i * 86_400_000).toISOString().slice(0, 10);
const seriesOf = (closes: number[]) => closes.map((close, i) => ({ day: day(i), close }));
const growth = (n: number, daily: number, start = 100) => Array.from({ length: n }, (_, i) => start * (1 + daily) ** i);

describe("coinbase public market data", () => {
  it("keeps online EUR spot products, biggest euro volume first", () => {
    const json = { products: [
      { product_id: "BTC-EUR", price: "80000", volume_24h: "100", approximate_quote_24h_volume: "8000000", price_percentage_change_24h: "-1.5", status: "online", is_disabled: false, base_currency_id: "BTC", quote_currency_id: "EUR" },
      { product_id: "SOL-EUR", price: "150", volume_24h: "100000", status: "online", base_currency_id: "SOL", quote_currency_id: "EUR" },
      { product_id: "BTC-USD", price: "90000", approximate_quote_24h_volume: "9e9", status: "online" },
      { product_id: "OLD-EUR", price: "1", approximate_quote_24h_volume: "9e9", status: "delisted" },
      { product_id: "OFF-EUR", price: "1", approximate_quote_24h_volume: "9e9", status: "online", trading_disabled: true },
      { product_id: "BAD-EUR", price: "abc" },
      null,
    ] };
    const p = parseProducts(json);
    expect(p.map((x) => x.productId)).toEqual(["SOL-EUR", "BTC-EUR"]);
    expect(p[0].volumeEur).toBe(15_000_000); // base volume x price when the quote volume is missing
    expect(p[1].change24h).toBeCloseTo(-0.015);
    expect(parseProducts({})).toEqual([]);
    expect(parseProducts(null)).toEqual([]);
  });

  it("always follows BTC, ETH and what Jarne holds, never stablecoins", () => {
    const mk = (id: string, v: number) => ({ productId: id, base: id.split("-")[0], quote: "EUR", price: 1, volumeEur: v, change24h: null });
    const products = [mk("USDC-EUR", 1e9), mk("SOL-EUR", 5e8), mk("XRP-EUR", 4e8), mk("BTC-EUR", 3e8), mk("ETH-EUR", 2e8), mk("PEPE-EUR", 1)];
    expect(pickUniverse(products, ["pepe", "USDC"], 4)).toEqual(["BTC-EUR", "ETH-EUR", "SOL-EUR", "XRP-EUR", "PEPE-EUR"]);
  });

  it("parses candles in the documented object form and the older array form, oldest first, one per day", () => {
    const t = Date.UTC(2026, 11, 7) / 1000;
    const docs = { candles: [
      { start: String(t + 86_400), low: "9", high: "12", open: "10", close: "11", volume: "5" },
      { start: String(t), low: "8", high: "11", open: "9", close: "10", volume: "4" },
      { start: "x", close: "1" },
      { start: String(t - 86_400), close: "0" },
    ] };
    expect(parseCandles(docs)).toEqual([
      { day: "2026-12-07", open: 9, high: 11, low: 8, close: 10, volume: 4 },
      { day: "2026-12-08", open: 10, high: 12, low: 9, close: 11, volume: 5 },
    ]);
    expect(parseCandles({ candles: [[t, "8", "11", "9", "10", "4"]] })).toEqual([{ day: "2026-12-07", open: 9, high: 11, low: 8, close: 10, volume: 4 }]);
    expect(parseCandles({ error: "x" })).toEqual([]);
  });

  it("pages history in windows under 350 candles and retries a 429", async () => {
    const urls: string[] = [];
    let first = true;
    const fetchImpl = (async (url: string) => {
      urls.push(url);
      if (first) { first = false; return new Response("slow down", { status: 429 }); }
      const u = new URL(url);
      const s = Number(u.searchParams.get("start")), e = Number(u.searchParams.get("end"));
      const candles = [];
      for (let x = s; x <= e; x += 86_400) candles.unshift({ start: String(x), low: "1", high: "1", open: "1", close: "1", volume: "1" });
      return new Response(JSON.stringify({ candles }), { status: 200 });
    }) as typeof fetch;
    const got = await fetchDailyCandles("BTC-EUR", "2025-01-01", "2026-12-08", { fetchImpl, sleep: async () => undefined });
    expect(got.length).toBe(707);
    expect(got[0].day).toBe("2025-01-01");
    expect(got.at(-1)!.day).toBe("2026-12-08");
    expect(urls.length).toBe(4); // one retry + 3 windows of up to 300 days
    expect(urls[1]).toContain("/market/products/BTC-EUR/candles?granularity=ONE_DAY");
    for (const u of urls.slice(1)) {
      const q = new URL(u).searchParams;
      expect((Number(q.get("end")) - Number(q.get("start")) + 1) / 86_400).toBeLessThanOrEqual(350);
    }
  });
});

describe("crypto signals", () => {
  it("computes returns, averages and volatility", () => {
    const c = [100, 110, 121];
    expect(ret(c, 1)).toBeCloseTo(0.1);
    expect(ret(c, 2)).toBeCloseTo(0.21);
    expect(ret(c, 3)).toBeNull();
    expect(sma(c, 2)).toBeCloseTo(115.5);
    expect(volatility(growth(40, 0.01), 30)).toBeCloseTo(0, 6); // steady growth: no swings
    const zig = Array.from({ length: 40 }, (_, i) => (i % 2 ? 110 : 100));
    expect(volatility(zig, 30)!).toBeGreaterThan(1.5);
  });

  it("a steady riser above its averages scores high; a long fall scores low; too short has no score", () => {
    const btc = growth(400, 0.001);
    const up = computeSignals("UP-EUR", growth(400, 0.004), btc);
    expect(up.aboveMa200).toBe(true);
    expect(up.ma50AboveMa200).toBe(true);
    expect(up.fromHigh1y).toBeCloseTo(0);
    expect(up.rsBtc30!).toBeGreaterThan(0);
    expect(up.score!).toBeGreaterThanOrEqual(85);
    const down = computeSignals("DOWN-EUR", growth(400, -0.004), btc);
    expect(down.aboveMa200).toBe(false);
    expect(down.score!).toBeLessThan(35);
    const young = computeSignals("NEW-EUR", growth(120, 0.01), btc);
    expect(young.score).toBeNull();
    expect(young.r90).not.toBeNull();
    expect(rank([young, down, up]).map((s) => s.product)).toEqual(["UP-EUR", "DOWN-EUR", "NEW-EUR"]);
  });

  it("the score is the documented sum", () => {
    // Trend 20+10+10, momentum: r90 +25% -> 7.5, rs 0 -> 7.5; risk: 40% under top -> 7.5, vol 95% -> 7.5.
    expect(scoreOf({ r1: 0, r7: 0, r30: 0, r90: 0.25, vsMa50: 0.01, vsMa200: 0.1, aboveMa200: true, ma50AboveMa200: true, fromHigh1y: -0.4, vol30: 0.95, rsBtc30: 0 })).toBe(70);
  });
});

describe("crypto backtest", () => {
  it("measures drawdown and yearly growth", () => {
    expect(maxDrawdown([1, 2, 1, 3, 1.5])).toBeCloseTo(-0.5);
    expect(cagr(1, 2, 365)).toBeCloseTo(1);
    expect(cagr(1, 2, 10)).toBeNull();
  });

  it("trades at the next close with fees, never on the day of the signal", () => {
    // Day 0..2 flat, then BTC doubles on day 3. Buy-and-hold decides on day 0, buys at the close of day 1.
    const panel = buildPanel(new Map([[BTC, seriesOf([100, 100, 100, 200])]]));
    const r = run(panel, strategies.btcHold(), 0, 3, 0.006);
    expect(r.values[0]).toBe(1);
    expect(r.values[1]).toBeCloseTo(0.994);
    expect(r.values[3]).toBeCloseTo(1.988);
    expect(r.trades).toBe(1);
    // A rule that sees the jump on day 3 cannot profit from it: there is no day 4 to trade on.
    const late = run(panel, { id: "x", name: "x", decide: (_p, i) => (i === 3 ? new Map([[BTC, 1]]) : null) }, 0, 3);
    expect(late.values.at(-1)).toBe(1);
  });

  it("the MA200 rule goes to cash after a crash and DCA invests from cash", () => {
    const closes = [...growth(300, 0.003), ...growth(100, -0.01, 100 * 1.003 ** 299)];
    const panel = buildPanel(new Map([[BTC, seriesOf(closes)]]));
    const hold = run(panel, strategies.btcHold(), 199, closes.length - 1);
    const ma = run(panel, strategies.btcMa200(), 199, closes.length - 1);
    expect(ma.values.at(-1)!).toBeGreaterThan(hold.values.at(-1)!);
    expect(ma.trades).toBe(2); // in at the start, out once
    // Per coin: a coin that does not exist yet keeps its half in cash.
    const two = buildPanel(new Map([[BTC, seriesOf(closes)], ["NEW-EUR", seriesOf(closes).slice(390)]]));
    const sleeves = runMa200Sleeves(two, 199, closes.length - 1);
    expect(sleeves.values[0]).toBeCloseTo(1);
    expect(sleeves.trades).toBe(2);
    expect(sleeves.values.at(-1)!).toBeCloseTo(0.5 + ma.values.at(-1)! / 2, 2);
    const dca = runDca(panel, 0, 70);
    expect(dca.trades).toBe(11);
    expect(dca.values[0]).toBeCloseTo(1 - 0.006 / 11);
  });

  it("reports every rule over the whole period and the last 12 months, and says when it is too short", () => {
    const series: Series = new Map([
      [BTC, seriesOf(growth(800, 0.001))],
      ["ETH-EUR", seriesOf(growth(800, 0.0015))],
      ["SOL-EUR", seriesOf([...Array(300).fill(null), ...growth(500, -0.002)]).filter((r) => r.close != null) as { day: string; close: number }[]],
    ]);
    const r = backtest(series, new Date("2026-12-09T08:00:00Z"))!;
    expect(r.full.map((m) => m.strategy)).toEqual(["btc_hold", "equal_weight", "btc_ma200", "basket_ma200", "top3_score", "btc_dca"]);
    expect(r.full[0].startDay).toBe(day(199));
    expect(r.last12m[0].startDay).toBe(day(800 - 366));
    expect(r.full[0].monthsBeatBtc).toBeNull();
    expect(r.full.find((m) => m.strategy === "top3_score")!.trades).toBeGreaterThan(0);
    for (const m of [...r.full, ...r.last12m]) expect(Number.isFinite(m.endValue)).toBe(true);
    const text = formatBacktest(r);
    expect(text).toContain("Laatste 12 maanden apart");
    expect(text).toContain("niets automatisch gekocht");
    expect(backtest(new Map([[BTC, seriesOf(growth(100, 0.01))]]))).toBeNull();
  });
});

const coin = (product: string, score: number | null, close: number, o: Partial<SnapshotCoin> = {}): SnapshotCoin => ({
  product, base: product.split("-")[0], close, score, r1: 0.01, r7: 0.02, r30: 0.1, r90: 0.2, vsMa50: 0.05, vsMa200: 0.1,
  aboveMa200: true, ma50AboveMa200: true, fromHigh1y: -0.25, vol30: 0.7, rsBtc30: 0.05, ...o,
});
const snap = (d: string, top: [string, number][], o: Partial<Snapshot> = {}): Snapshot => ({
  day: d, candleDay: d, at: `${d}T07:13:00Z`, portfolio: null,
  coins: top.map(([p, c], i) => coin(p, 90 - i, c)), top5: top.slice(0, 5).map(([p]) => p), ...o,
});

describe("crypto snapshots and message", () => {
  const h = [
    snap("2026-12-06", [["SOL-EUR", 100], ["BTC-EUR", 80000], ["ETH-EUR", 3000], ["XRP-EUR", 2], ["ADA-EUR", 1]]),
    snap("2026-12-07", [["SOL-EUR", 104], ["BTC-EUR", 81000], ["ETH-EUR", 3100], ["DOGE-EUR", 0.3], ["XRP-EUR", 2.1]]),
    snap("2026-12-08", [["SOL-EUR", 110], ["ETH-EUR", 3200], ["BTC-EUR", 82000], ["DOGE-EUR", 0.33], ["LINK-EUR", 20]]),
  ];

  it("counts days in a row in the top 5 and the move since entering", () => {
    const s = new Map(streaks(h).map((x) => [x.base, x]));
    expect(s.get("SOL")).toMatchObject({ days: 3, sinceDay: "2026-12-06", closeAtEntry: 100 });
    expect(s.get("SOL")!.changeSince).toBeCloseTo(0.1);
    expect(s.get("DOGE")).toMatchObject({ days: 2, sinceDay: "2026-12-07" });
    expect(s.get("LINK")).toMatchObject({ days: 1 });
    expect(watchlist(h).map((x) => x.base)).toEqual(["SOL", "ETH", "BTC"]);
    expect(streaks([])).toEqual([]);
  });

  it("one short Dutch message: portfolio, market, top 5, watchlist and the reminder", () => {
    const today = { ...h[2], portfolio: { totalEur: 1100, holdings: [{ asset: "BTC", amount: 0.01, valueEur: 820, costEur: 700 }, { asset: "ETH", amount: 0.0875, valueEur: 280, costEur: 300 }] } };
    const prev = { ...h[1], portfolio: { totalEur: 1000, holdings: [] } };
    const text = formatDaily(today, prev, watchlist([h[0], h[1], today]));
    expect(text).toContain("Jouw Coinbase: €1.100");
    expect(text).toContain("sinds gisteren +€100 (+10%)");
    expect(text).toContain("t.o.v. aankoop +€100 (+10%)");
    expect(text).toContain("BTC €82.000");
    expect(text).toContain("1. SOL · score 90");
    expect(text).toContain("nieuw: LINK");
    expect(text).toContain("• SOL: 3 dagen, sinds 6 dec: +10%");
    expect(text).toContain("niets automatisch gekocht");
    expect(text).not.toMatch(/\n\n\n/);
    expect(text.length).toBeLessThan(3500);
    expect(formatDaily({ ...h[0], portfolioError: "401" }, null, [])).toContain("Coinbase lezen lukte niet: 401");
    expect(formatDaily(h[0], null, [])).toContain("Nog geen munt 3 dagen op rij");
  });
});
