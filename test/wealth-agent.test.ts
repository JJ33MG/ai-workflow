// The new investment agent (Jarne, 2 Jan): his amounts never reach a model, a figure changes only on two sources, no advice before
// the questions are answered.
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const { db, setSetting } = await import("../src/db.js");
const W = await import("../src/agents/wealth.js");
const { UNIVERSE } = await import("../src/lib/wealthUniverse.js");
const now = new Date("2027-02-03T10:00:00Z");
const clear = async () => { await db.wealthFact.deleteMany(); await db.wealthReport.deleteMany(); await db.setting.deleteMany({ where: { key: { startsWith: "wealth." } } }); };
const ME = { netIncome: 31337, fixedCosts: 1234, buffer: 7777, debts: [], monthly: 456, years: 25, maxFallPct: 45, reaction: "buy" as const, residency: "CZ" as const, jobSure: "sure" as const, holdings: [{ name: "Mijn fonds", kind: "world" as const, valueEur: 98765 }] };
const stock = (symbol: string, score: number) => ({ symbol, name: `${symbol} Corp`, sector: "tech", themes: [], at: "", priceAt: now.toISOString(), source: "", figures: { growth5: 9 }, valuation: { price: 100, currency: "USD", base: 130, bear: 80, bull: 170, entry: 100, dividendYieldPct: 0, fcfYieldPct: 5 }, score: { score, parts: [], critical: [], confidence: "High", verdict: "Attractive at current valuation", action: "Consider a position" } });
const scan = (rows: object[]) => db.wealthReport.create({ data: { kind: "scan", period: "2027-02-01", body: { at: now.toISOString(), rows, failed: [] } as object } });

describe.skipIf(!url)("the investment agent", () => {
  beforeEach(clear); afterAll(clear);
  it("takes its first research in once, every figure with a source", async () => {
    expect(await W.seedWealth()).toBeGreaterThan(1000);
    expect(await W.seedWealth()).toBe(0);
    const facts = await W.wealthFacts();
    for (const fs of Object.values(facts)) for (const f of Object.values(fs)) expect(f.url).toMatch(/^https?:\/\//);
    expect(facts["etf:IE00BK5BQT80"].ter_pct).toMatchObject({ value: 0.14, value2: 0.14 });
    expect(W.symbolsOf().length).toBe(new Set(W.symbolsOf()).size);
    expect(W.symbolsOf().length).toBeGreaterThan(UNIVERSE.length + 30);
  });
  it("replaces a figure only when two different sites agree", async () => {
    await W.seedWealth();
    const deps = (a: string, b: string, other = "https://b.eu/2") => ({ web: vi.fn(async (o: { purpose: string }) => ({ text: o.purpose, sources: [{ url: o.purpose.endsWith("1") ? "https://a.eu/1" : other }] })), json: vi.fn(async (o: { prompt: string }) => { const one = o.prompt.includes("wealth_search_1"); return { found: true, value: one ? a : b, period: "2027", publisher: "x", url: one ? "https://a.eu/1" : other }; }) }) as never;
    const r = (await W.lookupRound({}, deps("0.33", "0.33"), now)) as { asset: string; field: string; verdict: string };
    expect((await W.wealthFacts())[r.asset][r.field]).toMatchObject(r.verdict === "confirmed" ? { value: 0.33, value2: 0.33 } : {});
    const held = await W.wealthFacts(), same = (await W.lookupRound({}, deps("0.9", "0.9", "https://a.eu/2"), now)) as { asset: string; field: string; verdict: string };
    expect(same.verdict).toBe("one source");
    expect((await W.wealthFacts())[same.asset][same.field]).toEqual(held[same.asset][same.field]);
  });
  it("keeps a committee's point only with a page that was really found, and refuses a one-sided case", async () => {
    await scan([stock("AAA", 80), stock("BBB", 60)]);
    const good = { text: "goed", url: "https://a.eu/1" }, made = { text: "verzonnen", url: "https://nergens.eu" };
    const deps = (bear: object[]) => ({ web: vi.fn(async () => ({ text: "n", sources: [{ url: "https://a.eu/1" }] })), json: vi.fn(async () => ({ business: "b", thesis: "t", bull: [good, made], bear, permanent: made, catalysts: [], wrongWhen: ["x"], newer: [], stance: "same", why: "w" })) }) as never;
    expect(await W.committeeRound({}, deps([made]), now)).toMatchObject({ symbol: "AAA", kept: false });
    expect(await W.committeeRound({}, deps([good]), now)).toMatchObject({ symbol: "AAA", kept: true });
    const c = (await db.wealthFact.findFirst({ where: { field: "committee" } }))!.data as unknown as { bull: object[]; permanent: { url: string } };
    expect(c.bull).toEqual([good]); expect(c.permanent.url).toBe("");
    expect(await W.committeeRound({}, deps([good]), now)).toMatchObject({ symbol: "BBB" });
  });
  it("never lets his own amounts reach a model, a log or a message", async () => {
    await W.seedWealth(); await setSetting(W.PROFILE_KEY, ME); await scan([stock("AAA", 80)]);
    await setSetting(W.PRICES_KEY, { at: now.toISOString(), list: { ACWI: { value: 1, currency: "USD", at: now.toISOString(), offTopPct: -25, monthPct: -5, yearPct: 0 } } });
    const said: string[] = [], log = { info: async (m: string) => void said.push(m), warn: async (m: string) => void said.push(m), error: async (m: string) => void said.push(m) };
    const story = { summary: "Rustig.", markets: "m", economy: "e", stocks: "s", crypto: "c", gold: "g", conclusions: ["niets"] };
    const deps = { web: async (o: object) => { said.push(JSON.stringify(o)); return { text: "", sources: [] }; }, json: async (o: { purpose: string }) => { said.push(JSON.stringify(o)); return o.purpose === "wealth_report" ? story : o.purpose === "wealth_news_read" ? { items: [] } : { found: false, value: "", period: "", publisher: "", url: "", bull: [], bear: [], permanent: { text: "", url: "" }, catalysts: [], newer: [], wrongWhen: [], verdict: "wait", short: "", forIt: [], against: [], alternative: "", wouldChange: "" }; } } as never;
    const ctx = { log, taskId: "t" } as never;
    await W.newsRound(ctx, deps, now); await W.lookupRound(ctx, deps, now); await W.committeeRound(ctx, deps, now); await W.opinion("Is AAA Corp nu een goed idee?", ctx, deps, now); await W.makeReport(ctx, deps, now);
    expect(said.length).toBeGreaterThan(6);
    for (const n of ["31337", "1234", "7777", "98765", "Mijn fonds"]) expect(said.join("\n")).not.toContain(n);
    expect(JSON.stringify((await db.wealthReport.findFirst({ where: { kind: "month" } }))!.body)).not.toMatch(/31337|98765|7777/);
  });
  it("gives personal advice only once the eight needed answers are there", async () => {
    await setSetting(W.PROFILE_KEY, { ...ME, residency: undefined });
    expect((await W.wealthView(now)).advice).toBeNull();
    await setSetting(W.PROFILE_KEY, ME);
    const v = await W.wealthView(now);
    expect(v.advice!.fallPct).toBeLessThanOrEqual(45);
    expect(v.models).toHaveLength(16); expect(v.funds.length).toBeGreaterThan(30); expect(v.themes).toHaveLength(23);
  });
  it("makes the month's report, the quarter's in April and the year's in January", () => {
    expect(["2027-01-01", "2027-02-01", "2027-04-01"].map((d) => W.reportKind(new Date(d)))).toEqual(["year", "month", "quarter"]);
  });
  it("one dead quote does not stop the rest, a dead source does", async () => {
    const get = vi.fn(async (s: string) => { if (s === "ACWI") throw new Error("weg"); return { name: s, symbol: s, price: { value: 90, currency: "EUR", at: now.toISOString() }, days: [{ t: now.getTime() / 1000 - 40 * 86400, close: 100, adj: 100 }] }; }) as never;
    expect(await W.refreshPrices({}, get, now, 0)).toMatchObject({ failed: 1 });
    await expect(W.refreshPrices({}, (async () => { throw new Error("weg"); }) as never, now, 0)).rejects.toThrow(/koersen/);
  });
});
