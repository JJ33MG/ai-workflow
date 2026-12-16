// The paper portfolio of €100 against a real PostgreSQL (skipped without TEST_DATABASE_URL): it follows only the
// learning trader's own "instappen", never a coin with a red flag, within its limits and real costs; it sells by the
// chosen way (the trader's sell as fallback), keeps an hourly value, sends one message a day and shows it all on the
// dashboard. The exit study and the entry checks (safety, run-up, good wallets) are tested here too. Paper only.
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { SafetyReport } from "../src/lib/tokenSafety.js";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

class FakeNode {
  children: FakeNode[] = [];
  attrs: Record<string, string> = {};
  className = "";
  constructor(public tag: string, public text = "") {}
  append(...xs: FakeNode[]) { this.children.push(...xs); }
  replaceChildren(...xs: FakeNode[]) { this.children = xs; }
  setAttribute(k: string, v: string) { this.attrs[k] = v; }
  addEventListener() {}
  set textContent(t: string) { this.text = t; }
  get textContent(): string { return this.text + this.children.map((c) => c.textContent).join(" "); }
}

const clean: SafetyReport = { source: "rugcheck", honeypot: null, mintable: false, freezable: false, ownerCanChange: null, buyTax: null, sellTax: null, holders: 5000, top10: 0.2, lpLocked: 1, dangers: [] };

describe.skipIf(!url)("paper portfolio of €100", async () => {
  const g = globalThis as Record<string, unknown>;
  const { db, setSetting } = await import("../src/db.js");
  const { learnSignal } = await import("../src/agents/learnerBrain.js");
  const { resetJournalCache } = await import("../src/agents/learnerJournal.js");
  const { noteXWarnings, paperDaily, paperEnter, paperMark, paperView } = await import("../src/agents/paperPortfolio.js");
  const { exitRuleFor, runPaperExitStudy } = await import("../src/agents/paperExitStudy.js");
  const { onTrade } = await import("../src/agents/copytrade.js");

  const PFX = "PPT";
  const reset = async () => {
    await db.paperTrade.deleteMany();
    await db.paperEquity.deleteMany();
    await db.paperDay.deleteMany();
    await db.marketSignal.deleteMany({ where: { kind: "x_warning", uid: { startsWith: PFX } } });
    await db.journalEntry.deleteMany({ where: { OR: [{ symbol: { startsWith: PFX } }, { key: { startsWith: `sig:${PFX}` } }] } });
    await db.copyPosition.deleteMany({ where: { tokenAddress: { startsWith: PFX } } });
    await db.copyAlert.deleteMany({ where: { tokenAddress: { startsWith: PFX } } });
    await db.setting.deleteMany({ where: { key: { in: ["paper.start", "learner.model", "learner.paperExits", "learner.journalStart", "copytrade.wallets", "copytrade.context", "copytrade.patterns"] } } });
    resetJournalCache();
  };
  beforeEach(async () => {
    await reset();
    // A model that says "instappen" (score 99) to everything, so the portfolio's own rules are what is tested.
    await setSetting("learner.model", { at: new Date().toISOString(), n: 500, ready: true, bias: 5, w: {}, test: null, from: null, to: null });
  });
  afterAll(async () => { await reset(); delete g.window; delete g.document; delete g.Node; });

  const T0 = new Date("2026-12-14T09:00:00Z");
  const at = (min: number) => new Date(T0.getTime() + min * 60_000);
  const signal = (n: number, o: Partial<{ chain: string; source: string; safety: SafetyReport | null; at: Date; price: number }> = {}) => ({
    eventId: `${PFX}${n}`, chain: o.chain ?? "solana", side: "long", symbol: `${PFX}TOK${n}`, label: `COIN${n}`, trader: "t1", traderKey: "t1", source: o.source ?? "fomo",
    priceUsd: o.price ?? 1, at: o.at ?? at(n), features: { market: "solana", src: o.source ?? "fomo" }, info: { safety: o.safety === undefined ? clean : o.safety },
  });

  it("never enters a coin with a red flag, and logs why", async () => {
    const note = await learnSignal(signal(1, { safety: { ...clean, mintable: true } }));
    expect(note).toBe("brein: niet, veiligheid (mint-autoriteit staat nog aan)");
    const e = await db.journalEntry.findUniqueOrThrow({ where: { key: `sig:${PFX}1` } });
    expect(e.decision).toBe("skip");
    expect(e.reason).toMatch(/^overslaan: veiligheid \(mint-autoriteit staat nog aan\); instappen \(99\)/);
    expect(await db.paperTrade.count()).toBe(0);
    expect(await db.log.count({ where: { agentId: "learner", message: { contains: "nooit bij een rode vlag" } } })).toBeGreaterThan(0);
  });

  it("follows each own instappen within the limits: stake by confidence, 5 open at most, one per coin", async () => {
    const since = new Date();
    for (let i = 1; i <= 6; i++) await learnSignal(signal(i));
    const trades = await db.paperTrade.findMany({ orderBy: { openedAt: "asc" } });
    expect(trades).toHaveLength(5);
    expect(trades[0]).toMatchObject({ label: "COIN1", chain: "solana", source: "fomo", stakeEur: 5, score: 99, costBasis: "vast", cost: 0.03, exitRule: "follow" });
    expect(trades[0].reason).toMatch(/^instappen \(99\)/);
    expect(trades[0].features).toMatchObject({ safety: { source: "rugcheck" } });
    expect(await db.log.count({ where: { agentId: "learner", message: { contains: "COIN6 niet gekocht (al 5 posities open)" }, createdAt: { gte: since } } })).toBe(1);
    // The same coin again while it is open: no second position.
    expect(await paperEnter({ journalId: "other", label: "COIN1", symbol: `${PFX}TOK1`, chain: "solana", source: "fomo", side: "long", priceUsd: 1, at: at(30), score: 80, reason: "x", features: {} })).toBe("papier: niet (zit er al in)");
  });

  // 16 Dec: three traders bought BROK in the same second; five parallel entries all passed the checks before any was
  // stored, so the portfolio held 9 positions (limit 5) with €25 in one coin.
  it("entries that arrive at the same moment are handled one by one: one position per coin, never more than 5 open", async () => {
    const same = (j: string) => paperEnter({ journalId: j, label: "BROK", symbol: `${PFX}BROK`, chain: "hyperliquid", source: "hyperliquid", side: "long", priceUsd: 1, at: at(5), score: 99, reason: "x", features: {} });
    const many = (i: number) => paperEnter({ journalId: `m${i}`, label: `M${i}`, symbol: `${PFX}M${i}`, chain: "hyperliquid", source: "hyperliquid", side: "long", priceUsd: 1, at: at(5), score: 99, reason: "x", features: {} });
    await Promise.all([same("b1"), same("b2"), same("b3"), same("b4"), same("b5")]);
    expect(await db.paperTrade.count({ where: { symbol: `${PFX}BROK` } })).toBe(1);
    await Promise.all([1, 2, 3, 4, 5, 6, 7, 8].map(many));
    expect(await db.paperTrade.count({ where: { closedAt: null } })).toBe(5);
  });

  it("never buys a coin with a warning on X known in the last 24 hours, and only notes a warning on an open position", async () => {
    const warn = (uid: string, ticker: string, knownAt: Date) => db.marketSignal.create({ data: { uid: `${PFX}${uid}`, source: "x", kind: "x_warning", coins: [ticker], value: { ticker, contract: null, reason: "dev sold everything", url: "https://x.com/s/status/1" }, at: knownAt, knownAt } });
    await warn("w7", "COIN7", at(-60));
    // Known only after the signal: not used for this entry.
    await warn("w8", "COIN8", at(30));
    // Known more than 24 hours earlier: no longer counts.
    await warn("w9", "COIN9", at(-25 * 60));
    expect(await learnSignal(signal(7))).toMatch(/papier: niet \(waarschuwing op X in de laatste 24 uur: dev sold everything\)/);
    expect(await db.paperTrade.count({ where: { label: "COIN7" } })).toBe(0);
    expect(await db.log.count({ where: { agentId: "learner", message: { contains: "COIN7 niet gekocht (waarschuwing op X" } } })).toBeGreaterThan(0);
    await learnSignal(signal(8));
    await learnSignal(signal(9));
    expect(await db.paperTrade.count({ where: { label: { in: ["COIN8", "COIN9"] } } })).toBe(2);
    // A warning about an open position: noted (shown on the dashboard), never a forced sell.
    const w = { ticker: "COIN8", contract: null, reason: "team dump", url: "https://x.com/s/status/2", postedAt: at(40) };
    expect(await noteXWarnings([w], at(45))).toBe(1);
    expect(await noteXWarnings([w], at(46))).toBe(0);
    const p = await db.paperTrade.findFirstOrThrow({ where: { label: "COIN8" } });
    expect(p.closedAt).toBeNull();
    expect(p.xWarnings).toEqual([{ at: at(40).toISOString(), knownAt: at(45).toISOString(), reason: "team dump", url: "https://x.com/s/status/2" }]);
    const view = await paperView(at(50));
    expect(view.open.find((o) => o.label === "COIN8")?.xWarnings).toHaveLength(1);
  });

  it("uses Jupiter's quote for a Solana coin's costs, and stops for the day after losing €10", async () => {
    const quote = vi.fn(async () => ({ roundTrip: 0.03, buyImpact: 0.01, sellImpact: 0.012, route: ["Raydium"], usd: 4 }));
    const note = await paperEnter({ journalId: "j-q", label: "JUP", symbol: `${PFX}Q`, chain: "solana", source: "wallet", side: "long", priceUsd: 2, at: at(0), score: 70, reason: "instappen (70): x", features: {} }, { quote });
    expect(note).toBe("papier: gekocht €3.00");
    const t = await db.paperTrade.findUniqueOrThrow({ where: { journalId: "j-q" } });
    expect(t.cost).toBeCloseTo(0.025, 9);
    expect(t).toMatchObject({ costBasis: "jupiter", slippage: { roundTrip: 0.03, route: ["Raydium"] } });
    expect((quote.mock.calls[0] as unknown[])[1]).toBeCloseTo(3 / 0.92, 6);
    await db.paperTrade.update({ where: { id: t.id }, data: { closedAt: at(5), pnlEur: -10, exitPx: 0, exitReason: "test" } });
    const refused = await paperEnter({ journalId: "j-r", label: "LOSS", symbol: `${PFX}R`, chain: "hyperliquid", source: "hyperliquid", side: "short", priceUsd: 2, at: at(10), score: 70, reason: "x", features: {} });
    expect(refused).toMatch(/^papier: niet \(daglimiet/);
  });

  it("sells by the chosen way: half at +100% on the ladder, the rest when the trader sells at his price; the hour's value is kept", async () => {
    await learnSignal(signal(1));
    const t = await db.paperTrade.findFirstOrThrow();
    await db.paperTrade.update({ where: { id: t.id }, data: { exitRule: "ladder" } });
    const prices = (px: number) => async (_c: string, a: string[]) => new Map(a.map((x) => [x.toLowerCase(), { priceUsd: px, liquidityUsd: 1e6 }]));
    const r1 = await paperMark({ prices: prices(2.2), btc: async () => 100_000, now: at(60) });
    expect(r1).toMatchObject({ open: 1, sold: 1, closed: 0 });
    const half = await db.paperTrade.findFirstOrThrow();
    expect(half.soldShare).toBe(0.5);
    expect(half.realizedEur).toBeCloseTo(2.5 * ((2.2 * 0.97) / 1.03 - 1), 6);
    // The trader sells at 1.5; the market is at 1.4 by the time of the next mark: the rest goes at his price.
    await db.journalEntry.update({ where: { id: t.journalId }, data: { closedAt: at(90), exitPrice: 1.5, exitReason: "trader verkocht", ret: 0.4 } });
    const r2 = await paperMark({ prices: prices(1.4), btc: async () => 101_000, now: at(95) });
    expect(r2).toMatchObject({ open: 0, closed: 1 });
    const done = await db.paperTrade.findFirstOrThrow();
    expect(done).toMatchObject({ exitReason: "trader verkocht", exitPx: 1.5, soldShare: 1 });
    expect(done.pnlEur).toBeCloseTo(half.realizedEur + 2.5 * ((1.5 * 0.97) / 1.03 - 1), 6);
    const eq = await db.paperEquity.findMany({ orderBy: { at: "asc" } });
    expect(eq.map((e) => e.hour)).toEqual(["2026-12-14T10"]);
    expect(eq[0].equityEur).toBeCloseTo(100 + done.pnlEur!, 2);
    expect(eq[0].btcUsd).toBe(101_000);
  });

  it("sends one short digest line a day, and the dashboard shows the portfolio", async () => {
    await learnSignal(signal(1));
    await learnSignal(signal(2, { chain: "base", safety: null }));
    await paperMark({ prices: async (_c, a) => new Map(a.map((x) => [x.toLowerCase(), { priceUsd: 1.1, liquidityUsd: 1e6 }])), btc: async () => 100_000, now: at(30) });
    const send = vi.fn(async () => {});
    const r = await paperDaily({ now: at(600), send });
    expect(r.sent).toBe(true);
    expect(send).toHaveBeenCalledTimes(1);
    const text = (send.mock.calls[0] as unknown as string[])[0];
    expect(text).toContain("Papier €100: nu €");
    expect(text).toContain("2 open");
    expect(text.split("\n")).toHaveLength(1); // one short digest line (12 Dec)
    expect(text).not.toMatch(/undefined|NaN/);
    expect((await paperDaily({ now: at(610), send })).sent).toBe(false);
    expect(send).toHaveBeenCalledTimes(1);
    expect(await db.paperDay.count()).toBe(1);

    const view = JSON.parse(JSON.stringify(await paperView(at(620))));
    expect(view).toMatchObject({ startEur: 100, open: [{ label: "COIN2" }, { label: "COIN1" }] });
    g.Node = FakeNode;
    g.document = { createElement: (t: string) => new FakeNode(t), createElementNS: (_n: string, t: string) => new FakeNode(t), createTextNode: (t: string) => new FakeNode("#text", t), getElementById: () => null };
    g.window = { AGENCY_PREVIEW: { api: async (path: string) => (path === "/api/learner/paper" ? view : {}) } };
    // @ts-expect-error plain JS module without types
    const { paperSection } = await import("../src/dashboard/js/paperPortfolio.js");
    const box = paperSection() as unknown as FakeNode;
    await new Promise((res) => setTimeout(res, 20));
    const shown = box.textContent;
    for (const s of ["Papieren portefeuille €100", "Waarde nu", "Sinds de start", "BTC in dezelfde tijd", "Open posities", "2 van 5", "COIN1", "Solana", "Base", "score 99",
      "Waarom gekocht", "De grenzen", "Hoogstens 5 posities", "Verkoopmanieren getest", "Nooit gekocht: rode vlag", "check: schoon"]) expect(shown).toContain(s);
    expect(shown).not.toMatch(/undefined|NaN|Laden mislukt/);
  });

  it("tests the ways of selling on the journal and picks per source what held on the newest trades", async () => {
    const H = 3600_000;
    const rows = Array.from({ length: 45 }, (_, i) => ({
      key: `sig:${PFX}x${i}`, domain: "trade", kind: "signal", source: "fomo", market: "solana", symbol: `${PFX}C${i % 5}`, label: `C${i % 5}`, trader: "t", side: "long",
      at: new Date(T0.getTime() - (50 - i) * 12 * H), features: {}, entryPrice: 1.03, closedAt: new Date(T0.getTime() - (50 - i) * 12 * H + 10 * H), exitPrice: 0.7, ret: (0.7 * 0.97) / 1.03 - 1,
    }));
    // The study reads every closed trade of the journal: start from an empty one (as the learner tests do).
    await db.journalEntry.deleteMany({ where: { domain: "trade" } });
    await db.journalEntry.createMany({ data: rows });
    // Every coin spikes to 2.5 in the second hour and then falls back to 0.7, where the trader sells.
    const candles = async (_c: string, _s: string, start: Date) => Array.from({ length: 1000 }, (_, k) => {
      const t = start.getTime() + k * H;
      return { t, o: 1, h: 1, l: 1, c: 1 };
    });
    const spike = async (c: string, s: string, start: Date, end: Date) => {
      const base = await candles(c, s, start);
      const opens = rows.filter((r) => r.symbol === s).map((r) => r.at.getTime());
      return base.filter((x) => x.t <= end.getTime()).map((x) => {
        const since = opens.map((o) => x.t - o).filter((d) => d >= 0).sort((a, b) => a - b)[0];
        const px = since === H ? 2.5 : since != null && since > H && since < 10 * H ? 0.9 : 1;
        return { t: x.t, o: px, h: px, l: px, c: px };
      });
    };
    const r = await runPaperExitStudy({ now: T0, candles: spike });
    expect(r.trades).toBe(45);
    expect(r.plan.fomo.rule).not.toBe("follow");
    expect(["ladder", "ladder_trail", "trail"]).toContain(r.plan.fomo.rule);
    expect(r.plan.fomo.basis).toBe("fomo");
    expect(await exitRuleFor("fomo")).toBe(r.plan.fomo.rule);
    expect(await exitRuleFor("hyperliquid")).toBe("follow");
    const view = await paperView(T0);
    expect(view.exits?.groups.find((x) => x.group === "fomo")?.rules).toHaveLength(5);
  });

  it("adds the safety check, the run-up before our entry and the good wallets buying with it as features at entry", async () => {
    await setSetting("copytrade.wallets", [{ id: "w1", address: "a", handle: "W1", source: "kolscan", quality: {}, good: true, veryGood: false, checkedAt: "" }]);
    const TOK = `${PFX}EC`;
    const prices = async (_c: string, a: string[]) => new Map(a.map((x) => [x.toLowerCase(), { priceUsd: 1, liquidityUsd: 300_000, ageHours: 30, change1h: 45, change6h: 260, symbol: "ECHO" }]));
    const trade = (id: string, userId: string) => ({ eventId: `${PFX}${id}`, userId, handle: userId, side: "buy" as const, token: `${TOK.slice(0, 4)}…`, tokenAddress: TOK, chain: "solana", ts: new Date() });
    const safety = vi.fn(async () => ({ ...clean, top10: 0.65 }));
    await onTrade(trade("e1", "w1"), { prices, now: at(0), live: null, source: "wallet", safety });
    await onTrade(trade("e2", "u9"), { prices, now: at(20), live: null, safety });
    const e = await db.journalEntry.findUniqueOrThrow({ where: { key: `sig:${PFX}e2` } });
    expect(e.features).toMatchObject({ veilig: "schoon", top10: "60-80%", lp: "vast", houders: "1000+", voorloop: "20-100%", voorloop6u: "200%+", goedekopers: "1" });
    expect(e.label).toBe("ECHO");
    expect(e.info).toMatchObject({ goodBuyers: 1, change1h: 45, safety: { source: "rugcheck" } });
    expect(safety).toHaveBeenCalledWith("solana", TOK);
  });
});
