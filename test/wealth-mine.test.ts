// His own side in the database (gaps 1, 3, 11 and 17, 2 Jan): kept, compared, and never in a log, a message or a prompt.
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const { db, getSetting, setSetting } = await import("../src/db.js");
const W = await import("../src/agents/wealth.js");
const M = await import("../src/agents/wealthMine.js");
const { REFRESH_KEY } = await import("../src/agents/wealthRefresh.js");
const now = new Date("2027-02-01T07:00:00Z"), VWCE = "etf:IE00BK5BQT80";
const full = { fixedCosts: 1000, buffer: 6000, debts: [], monthly: 777, years: 20, maxFallPct: 45, reaction: "wait", residency: "CZ", startCapital: 4321 };
const q = (v: number, currency = "EUR") => ({ value: v, currency, at: now.toISOString(), offTopPct: -5, monthPct: 0, yearPct: 0 });
const clear = async () => { await db.wealthTrade.deleteMany(); await db.wealthFact.deleteMany(); await db.wealthReport.deleteMany(); await db.setting.deleteMany({ where: { key: { startsWith: "wealth." } } }); };

describe.skipIf(!url)("his own side", () => {
  beforeEach(async () => { await clear(); await W.seedWealth(); await setSetting(W.PRICES_KEY, { at: now.toISOString(), list: { "VWCE.DE": q(150), "EURUSD=X": q(1.2, "USD"), MSFT: q(480, "USD") }, world: { month: "2026-12", ratio: 1.02 } }); });
  afterAll(clear);
  const buy = (o = {}) => M.addTrade({ asset: VWCE, side: "buy", date: "2026-01-15", units: "10", amountEur: "1000", ...o }, now);

  it("prices what he bought, counts it in his mix, and never counts the same thing twice", async () => {
    await buy(); await buy({ asset: "stock:MSFT", units: 1, amountEur: 300 });
    await setSetting(W.COINS_KEY, { at: now.toISOString(), totalEur: 90, holdings: [{ asset: "BTC", valueEur: 90 }] });
    const h = await W.holdingsOf({ holdings: [{ name: "VWCE bij DEGIRO", kind: "world", valueEur: 1500 }, { name: "Spaarfonds", kind: "cash", valueEur: 100 }] });
    expect(h.map((x) => [x.kind, x.valueEur])).toEqual([["world", 1500], ["stocks", 400], ["cash", 100], ["btc", 90]]);
    await expect(buy({ side: "sell", units: 11, date: "2026-02-01" })).rejects.toThrow(/meer dan je had/); expect(await db.wealthTrade.count()).toBe(2);
    await buy({ side: "sell", units: 5, amountEur: 600, date: "2026-02-01" }); await expect(M.dropTrade((await M.tradesNow())[0].id)).rejects.toThrow();
  });
  it("shows result, a class with its reason, and no class before his answers are in", async () => {
    await buy(); let v = (await W.wealthView(now)).mine; expect(v.result).toMatchObject({ paidInEur: 1000, valueEur: 1500 }); expect(v.result!.worldEur).toBeGreaterThan(900); expect(v.held[0].judged).toBeNull(); expect(v.stress.find((s) => s.id === "eq40")!.eur).toBeCloseTo(-600, 6);
    await setSetting(W.PROFILE_KEY, full); v = (await W.wealthView(now)).mine; expect(v.held[0].judged!.class).toBe("hold"); expect(v.capital!.leftEur).toBe(4321);
  });
  it("one plan a month, compared with the last; gone when his answers are gone", async () => {
    expect(await M.savePlan(now)).toBeNull(); await setSetting(W.PROFILE_KEY, full); const a = await M.savePlan(new Date("2027-01-01T07:00:00Z")); expect(a!.lines.reduce((n, l) => n + l.eur, 0)).toBe(777);
    expect((await M.savePlan(now))!.same).toBe(true); expect(await M.savePlan(now, true)).toBeNull(); expect(await db.wealthReport.count({ where: { kind: "plan" } })).toBe(2); expect((await W.wealthView(now)).reports).toEqual([]);
    await setSetting(W.PROFILE_KEY, {}); await M.savePlan(now); expect((await W.wealthView(now)).plan).toBeNull();
  });
  it("a report keeps his numbers apart: never in the prompt, the public part, a log or the evening line", async () => {
    await setSetting(W.PROFILE_KEY, full); await buy({ amountEur: "1234,56" }); const said: string[] = [], log = { info: async (m: string) => void said.push(m), warn: async (m: string) => void said.push(m) };
    const json = vi.fn(async (_: { prompt: string }) => ({ summary: "Rustig. Goed.", markets: "x", economy: "x", stocks: "x", crypto: "x", gold: "x", conclusions: ["x"] }));
    await W.makeReport({ log } as never, { web: vi.fn(), json } as never, now, "quarter"); const r = (await db.wealthReport.findFirst({ where: { kind: "quarter" } }))!, own = await M.ownPage("2027-02");
    expect(own).toMatchObject({ totalEur: 1500, result: { paidInEur: 1234.56 } }); expect(own!.net.map((n) => n.land)).toEqual(["CZ", "BE"]); expect(own!.ahead[0].final).toBeLessThan(own!.ahead[2].final);
    for (const text of [JSON.stringify(json.mock.calls), JSON.stringify(r.body), said.join()]) for (const secret of [/1\.?234[,.]56/, /(?<![\d.,])777(?![\d])/, /4\.?321(?!\d)/, /(?<![\d.,])1\.?500(?!\d)/]) expect(text).not.toMatch(secret);
    await db.wealthReport.updateMany({ where: { kind: "own" }, data: { period: "2026-02" } }); await M.saveOwnPage("year", now); expect((await M.ownPage("2027-02"))!.since).toMatchObject({ totalEur: 1500, paidInEur: 1234.56 });
  });
  it("follows what he chooses, and says when it is below his price", async () => {
    await M.follow({ asset: VWCE, entry: "160,5", reason: "na een daling" }, now); await M.follow({ asset: "stock:MSFT" }, now); await expect(M.follow({ asset: "stock:XXX" }, now)).rejects.toThrow();
    const l = (await W.wealthView(now)).watch; expect(l[0]).toMatchObject({ price: 150, entryAt: 160.5, below: true, reason: "na een daling" }); expect(l[1].below).toBeNull(); await M.unfollow(VWCE); expect(await getSetting(M.WATCH_KEY)).toHaveLength(1);
  });
  it("the first report comes as soon as there are figures, in place of one round", async () => {
    await setSetting(REFRESH_KEY, { at: now.toISOString(), failed: [] }); await db.wealthReport.create({ data: { kind: "scan", period: "2027-01-02", body: { at: now.toISOString(), v: W.SCAN_V, rows: [], failed: [] } } }); await setSetting(W.STATE_KEY, { rounds: 0, tried: [], alerted: {}, lastNews: "2027-01-31" });
    const web = vi.fn(), json = vi.fn(async () => ({ summary: "Rustig.", markets: "x", economy: "x", stocks: "x", crypto: "x", gold: "x", conclusions: [] })); expect(await W.learnRound({}, { web, json } as never, now)).toMatchObject({ kind: "month" }); expect(web).not.toHaveBeenCalled(); expect(json).toHaveBeenCalledTimes(1);
  });
});
describe("months from daily prices", () => {
  it("takes the last day of every finished month, also when a month starts on a Sunday", async () => {
    const { monthEnds } = await import("../src/integrations/markets.js"), d = (s: string, adj: number) => ({ t: Date.parse(`${s}T05:00:00Z`) / 1000, close: adj, adj });
    expect(monthEnds({ days: [d("2026-01-30", 1), d("2026-02-02", 2), d("2026-02-27", 3), d("2026-03-02", 4)] } as never, new Date("2026-03-05"))).toEqual({ "2026-01": 1, "2026-02": 3 });
  });
});
