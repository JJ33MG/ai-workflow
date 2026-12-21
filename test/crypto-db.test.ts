// The daily crypto job against a real PostgreSQL (skipped without TEST_DATABASE_URL): backfill, then incremental,
// snapshot per day, one message, and the weekly backtest. Coinbase is mocked (the sandbox cannot reach it).
import { beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("crypto daily job", async () => {
  const { db } = await import("../src/db.js");
  const { cryptoDaily, cryptoBacktest, loadSnapshots, loadBacktest } = await import("../src/agents/investCrypto.js");
  const logged: string[] = [];
  const log = { info: async (m: string) => { logged.push(m); }, warn: async (m: string) => { logged.push(m); }, error: async (m: string) => { logged.push(m); } };

  const DAY = 86_400_000;
  /** Fake Coinbase: BTC rises slowly, SOL faster, ETH falls; days after "now" do not exist yet. */
  const market = (now: Date, calls: string[]) => ({
    sleep: async () => undefined,
    fetchImpl: (async (u: string) => {
      calls.push(u);
      if (u.includes("/products?")) {
        return new Response(JSON.stringify({ products: ["BTC", "ETH", "SOL", "USDC"].map((b, i) => ({ product_id: `${b}-EUR`, price: "1", approximate_quote_24h_volume: String(1e9 - i), status: "online", base_currency_id: b, quote_currency_id: "EUR" })) }));
      }
      const product = decodeURIComponent(u.split("/products/")[1].split("/")[0]);
      const q = new URL(u).searchParams;
      const rate = product === "SOL-EUR" ? 0.003 : product === "ETH-EUR" ? -0.001 : 0.001;
      const candles = [];
      const origin = Date.UTC(2022, 11, 1) / 1000;
      for (let t = Number(q.get("start")); t <= Number(q.get("end")) && t * 1000 < now.getTime() - DAY + 1; t += 86_400) {
        if (t < origin) continue;
        const close = 100 * (1 + rate) ** ((t - origin) / 86_400);
        candles.unshift({ start: String(t), low: String(close), high: String(close), open: String(close), close: String(close), volume: "1" });
      }
      return new Response(JSON.stringify({ candles }));
    }) as typeof fetch,
  });

  beforeEach(async () => {
    await db.cryptoCandle.deleteMany();
    await db.cryptoSnapshot.deleteMany();
    await db.setting.deleteMany({ where: { key: { startsWith: "invest.crypto." } } });
  });

  it("backfills once, then only fetches the new days, keeps one snapshot per day and sends one message", async () => {
    const sent: string[] = [];
    const calls: string[] = [];
    const now = new Date("2026-12-08T07:13:00Z");
    const portfolio = async () => ({ totalEur: 500, holdings: [{ asset: "SOL", amount: 2, valueEur: 500, costEur: 400 }] });
    const r = await cryptoDaily({}, { log }, { market: market(now, calls), now, portfolio, send: async (t) => { sent.push(t); } });
    expect(r.coins).toBe(3); // USDC left out
    const btc = await db.cryptoCandle.count({ where: { product: "BTC-EUR" } });
    expect(btc).toBeGreaterThan(1400);
    expect((await db.cryptoCandle.findFirst({ where: { product: "BTC-EUR" }, orderBy: { day: "desc" } }))!.day).toBe("2026-12-07");
    expect(sent).toHaveLength(1);
    expect(sent[0]).toContain("Coinbase €500");
    expect(sent[0]).toContain("top SOL");
    expect(sent[0].split("\n")).toHaveLength(1); // one short digest line (12 Dec)

    // Next day: only a few days per coin are fetched again.
    const calls2: string[] = [];
    const next = new Date("2026-12-09T07:13:00Z");
    await cryptoDaily({}, { log }, { market: market(next, calls2), now: next, portfolio, send: async (t) => { sent.push(t); } });
    expect(calls2.filter((u) => u.includes("/candles")).length).toBe(3);
    expect((await db.cryptoCandle.findFirst({ where: { product: "BTC-EUR" }, orderBy: { day: "desc" } }))!.day).toBe("2026-12-08");
    const snaps = await loadSnapshots();
    expect(snaps.map((s) => s.day)).toEqual(["2026-12-08", "2026-12-09"]);
    expect(sent[1]).toContain("sinds gisteren +€0");

    const b = await cryptoBacktest({}, { log }, { send: async (t) => { sent.push(t); }, now: next });
    expect(b).toMatchObject({ coins: 3, strategies: 6 });
    expect((await loadBacktest())!.full[0].strategy).toBe("btc_hold");
    expect(sent[2]).toContain("Crypto-backtest");
  });

  // Jarne, 21 Dec ("minstens 2-3 keer per dag"): crypto_refresh at 13:18 and 19:18 renews today's snapshot (his Coinbase
  // value too) without a digest line; the morning line keeps its one moment.
  it("the quiet refresh renews today's snapshot without a digest line", async () => {
    const sent: string[] = [];
    const morning = new Date("2026-12-08T07:13:00Z");
    let value = 500;
    const portfolio = async () => ({ totalEur: value, holdings: [{ asset: "SOL", amount: 2, valueEur: value, costEur: 400 }] });
    await cryptoDaily({}, { log }, { market: market(morning, []), now: morning, portfolio, send: async (t) => { sent.push(t); } });
    expect(sent).toHaveLength(1);
    value = 620;
    const noon = new Date("2026-12-08T12:18:00Z");
    const r = await cryptoDaily({ quiet: true }, { log }, { market: market(noon, []), now: noon, portfolio, send: async (t) => { sent.push(t); } });
    expect(r.coins).toBe(3);
    expect(sent).toHaveLength(1); // no second line
    const snaps = await loadSnapshots();
    expect(snaps).toHaveLength(1);
    expect(snaps[0].at).toBe(noon.toISOString());
    expect(snaps[0].portfolio?.totalEur).toBe(620);
  });

  it("without history the backtest says so instead of guessing", async () => {
    expect(await cryptoBacktest({}, { log }, { send: async () => undefined })).toEqual({ skipped: "te weinig geschiedenis" });
  });
});
