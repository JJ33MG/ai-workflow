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
  const { noteXWarnings, paperDaily, paperEnter, paperEnterUnqueued, paperMark, paperRestart, paperView, RESTART_KEY } = await import("../src/agents/paperPortfolio.js");
  const { exitRuleFor, runPaperExitStudy } = await import("../src/agents/paperExitStudy.js");
  const { onTrade } = await import("../src/agents/copytrade.js");

  const PFX = "PPT";
  const reset = async () => {
    await db.paperTrade.deleteMany();
    await db.paperEquity.deleteMany();
    await db.paperDay.deleteMany();
    await db.marketSignal.deleteMany({ where: { uid: { startsWith: PFX } } });
    await db.lesson.deleteMany({ where: { OR: [{ key: "systeem=scam_exit" }, { key: "systeem=een_positie_per_munt" }, { key: "voorloop6u=200%+", origin: "post-mortem" }] } });
    await db.journalEntry.deleteMany({ where: { OR: [{ symbol: { startsWith: PFX } }, { key: { startsWith: `sig:${PFX}` } }] } });
    await db.copyPosition.deleteMany({ where: { tokenAddress: { startsWith: PFX } } });
    await db.copyAlert.deleteMany({ where: { tokenAddress: { startsWith: PFX } } });
    await db.setting.deleteMany({ where: { key: { in: ["paper.start", "learner.model", "learner.paperExits", "learner.journalStart", "copytrade.wallets", "copytrade.context", "copytrade.patterns", "paper.restart"] } } });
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
    const warn = (uid: string, ticker: string, knownAt: Date, reason = "dev sold everything") => db.marketSignal.create({ data: { uid: `${PFX}${uid}`, source: "x", kind: "x_warning", coins: [ticker], value: { ticker, contract: null, reason, url: "https://x.com/s/status/1" }, at: knownAt, knownAt } });
    await warn("w7", "COIN7", at(-60));
    // Known only after the signal: not used for this entry.
    await warn("w8", "COIN8", at(30));
    // Known more than 24 hours earlier and no scam or rug call: no longer counts (a scam call counts for 7 days, 21 Dec).
    await warn("w9", "COIN9", at(-25 * 60), "chart looks weak");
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
    const note = await paperEnter({ journalId: "j-q", label: "JUP", symbol: `${PFX}Q`, chain: "solana", source: "wallet", side: "long", priceUsd: 2, at: at(0), score: 70, reason: "instappen (70): x", features: {}, safety: clean }, { quote });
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

  // 21 Dec (Jarne): the in-process queue of 16 Dec does not hold across two processes (a deploy overlaps the old and the
  // new server for a moment). The final check and the insert run under one database lock.
  it("parallel entries without the in-process queue (two servers) still open one position per coin and never more than allowed", async () => {
    const one = (j: string, sym: string) => paperEnterUnqueued({ journalId: j, label: sym, symbol: `${PFX}${sym}`, chain: "hyperliquid", source: "hyperliquid", side: "long", priceUsd: 1, at: at(5), score: 99, reason: "x", features: {} });
    const notes = await Promise.all(["a", "b", "c", "d", "e"].map((j) => one(`u-${j}`, "BROK2")));
    expect(await db.paperTrade.count({ where: { symbol: `${PFX}BROK2` } })).toBe(1);
    expect(notes.filter((n) => n.startsWith("papier: gekocht"))).toHaveLength(1);
    await Promise.all([1, 2, 3, 4, 5, 6, 7].map((i) => one(`v-${i}`, `P${i}`)));
    expect(await db.paperTrade.count({ where: { closedAt: null } })).toBe(5);
  });

  it("double-checks every entry: a scam call on X in the last 7 days, a confirmed research warning or our own scam exit blocks it; without a safety check half the stake", async () => {
    const mk = (uid: string, kind: string, coins: string[], value: object, knownAt: Date) => db.marketSignal.create({ data: { uid: `${PFX}${uid}`, source: kind === "x_warning" ? "x" : "claude-web", kind, coins, value, at: knownAt, knownAt } });
    const sig = (n: string, o: Partial<{ safety: SafetyReport | null; chain: string }> = {}) => ({ journalId: `dc-${n}`, label: n, symbol: `${PFX}${n}MINT0000000000000000000`, chain: o.chain ?? "solana", source: "fomo", side: "long", priceUsd: 1, at: at(10), score: 99, reason: "x", features: {}, safety: o.safety === undefined ? clean : o.safety ?? undefined });
    // A scam call three days old: older than the 24-hour rule, still a scam call.
    await mk("s1", "x_warning", ["SCAMA"], { ticker: "SCAMA", contract: null, reason: "Another scam by the dev, rugged", url: "https://x.com/a/status/1" }, at(-3 * 24 * 60));
    expect(await paperEnter(sig("SCAMA"))).toMatch(/^papier: niet \(scam-\/rugmelding op X/);
    // A plain warning (no scam words) older than 24 hours no longer blocks.
    await mk("s2", "x_warning", ["MEH"], { ticker: "MEH", contract: null, reason: "looks overextended", url: null }, at(-3 * 24 * 60));
    expect(await paperEnter(sig("MEH"))).toMatch(/^papier: gekocht/);
    // A warning our own research confirmed with two sites.
    await mk("s3", "research_confirmed", [`${PFX}RESMINT0000000000000000000`.toLowerCase(), "RES"], { claim: "team drained the LP", type: "warning", confirmed: true }, at(-60));
    expect(await paperEnter(sig("RES"))).toMatch(/^papier: niet \(bevestigde waarschuwing uit eigen onderzoek/);
    // We sold this coin before on scam evidence: never again.
    await db.paperTrade.create({ data: { journalId: "dc-old", label: "AGAIN", symbol: `${PFX}AGAINMINT0000000000000000000`, chain: "solana", source: "fomo", side: "long", stakeEur: 2, entryPx: 1, cost: 0.03, costBasis: "vast", score: 80, reason: "x", features: {}, exitRule: "follow", openedAt: at(-600), closedAt: at(-300), exitPx: 0.1, exitReason: "scambewijs: rug (koers bevestigt (-90%))", pnlEur: -1.8, soldShare: 1, realizedEur: -1.8 } });
    expect(await paperEnter(sig("AGAIN"))).toMatch(/^papier: niet \(eerder verkocht op scambewijs/);
    // The safety check could not run: half the stake, and the log says why.
    const since = new Date();
    const full = (await db.paperTrade.findFirstOrThrow({ where: { label: "MEH" } })).stakeEur;
    const half = await paperEnter(sig("NOCHK", { safety: null }));
    expect(half).toMatch(/^papier: gekocht €2\.\d\d$/);
    expect(Number(half.slice(-4))).toBeLessThanOrEqual(full / 2 + 0.01);
    expect(await db.log.count({ where: { agentId: "learner", message: { contains: "NOCHK: veiligheidscheck kon niet lopen, halve inzet" }, createdAt: { gte: since } } })).toBe(1);
    // Hyperliquid has no token safety check: full stake.
    expect(Number((await paperEnter(sig("HLX", { safety: null, chain: "hyperliquid" }))).slice(-4))).toBeGreaterThan(4.5);
  });

  it("sells on credible scam evidence at the next mark (a scam call the price confirms), not on a lone call while the price holds; sells when the pool is empty", async () => {
    for (const n of [1, 2, 3]) await learnSignal(signal(n));
    const rows = await db.paperTrade.findMany({ orderBy: { openedAt: "asc" } });
    const warn = (label: string, url: string) => ({ ticker: label, contract: null, reason: "Another scam by the dev. rug incoming", url, postedAt: at(20) });
    await noteXWarnings([warn("COIN1", "https://x.com/a/status/9"), warn("COIN2", "https://x.com/a/status/8")], at(25));
    const px: Record<string, { priceUsd: number; liquidityUsd: number }> = {
      [rows[0].symbol.toLowerCase()]: { priceUsd: 0.09, liquidityUsd: 50_000 }, // −91% with a scam call: sell
      [rows[1].symbol.toLowerCase()]: { priceUsd: 1.05, liquidityUsd: 50_000 }, // a lone call, price holds: keep
      [rows[2].symbol.toLowerCase()]: { priceUsd: 0.98, liquidityUsd: 300 }, // pool drained: sell
    };
    const r = await paperMark({ prices: async (_c, a) => new Map(a.map((x) => [x.toLowerCase(), px[x.toLowerCase()]])), btc: async () => 100_000, now: at(40) });
    expect(r).toMatchObject({ closed: 2 });
    const after = await db.paperTrade.findMany({ orderBy: { openedAt: "asc" } });
    expect(after[0].closedAt).not.toBeNull();
    expect(after[0].exitReason).toMatch(/^scambewijs: Another scam by the dev\. rug incoming \(koers bevestigt \(-9\d%\)\)$/);
    expect(after[0].exitPx).toBe(0.09);
    // The same cost model as every sale: 3% on each side.
    expect(after[0].pnlEur).toBeCloseTo(5 * ((0.09 * 0.97) / 1.03 - 1), 6);
    expect(after[1].closedAt).toBeNull();
    expect(after[2].exitReason).toMatch(/^liquiditeit ingestort/);
  });

  it("dead positions (−80% or worse) do not block new trades", async () => {
    for (let i = 1; i <= 5; i++) await learnSignal(signal(i));
    expect(await learnSignal(signal(6))).toMatch(/papier: niet \(al 5 posities open\)/);
    await db.paperTrade.updateMany({ where: { label: { in: ["COIN1", "COIN2"] } }, data: { lastPx: 0.1 } });
    expect(await learnSignal(signal(7))).toMatch(/papier: gekocht/);
    expect(await db.paperTrade.count({ where: { closedAt: null } })).toBe(6);
  });

  it("the one-time restart of 21 Dec closes the dead scam-warned positions at their value, keeps the series, records the post-mortem and lessons, and runs once", async () => {
    const R = new Date("2026-12-21T16:00:00Z");
    const brok = (j: string, ms: number) => db.paperTrade.create({ data: {
      journalId: j, label: "BROK", symbol: `${PFX}BROKMINT0000000000000000000`, chain: "solana", source: "fomo", side: "long", stakeEur: 5, entryPx: 1, cost: 0.03, costBasis: "vast", score: 100, reason: "instappen (100)",
      features: { voorloop6u: "200%+" }, exitRule: "ladder", openedAt: new Date(Date.parse("2026-12-16T13:15:20Z") + ms), lastPx: 0.092, lastPxAt: R, best: 1,
      xWarnings: [{ at: "2026-12-18T00:33:00.000Z", knownAt: "2026-12-18T01:14:26.907Z", reason: "Another scam by @tetsuoai . $Brok up ya asssss", url: "https://x.com/t/status/1" }],
    } });
    for (let i = 0; i < 5; i++) await brok(`rs-${i}`, i * 20);
    await db.paperTrade.create({ data: { journalId: "rs-ok", label: "FINE", symbol: `${PFX}FINE`, chain: "hyperliquid", source: "hyperliquid", side: "long", stakeEur: 3, entryPx: 1, cost: 0.001, costBasis: "hyperliquid", score: 80, reason: "x", features: {}, exitRule: "follow", openedAt: new Date("2026-12-20T10:00:00Z"), lastPx: 1.1 } });
    await setSetting("paper.start", { at: "2026-12-12T00:00:00.000Z", startEur: 100, btcUsd: 100_000 });
    const before = await paperView(R);
    // The value series goes on: yesterday evening's value was what it is now (the BROK loss is days old).
    await db.paperEquity.create({ data: { hour: "2026-12-20T21", at: new Date("2026-12-20T21:00:00Z"), equityEur: before.equityEur, cashEur: before.cashEur, openEur: before.openEur, open: before.open.length, btcUsd: 95_000 } });
    const r = await paperRestart(R);
    expect(r.positions).toHaveLength(5);
    const after = await paperView(R);
    // Closed at their own value: the equity does not jump, the cash gets the ~€2 back, nothing is reset to €100.
    expect(after.equityEur).toBeCloseTo(before.equityEur, 2);
    expect(after.cashEur).toBeCloseTo(before.cashEur + before.open.filter((o) => o.label === "BROK").reduce((a, o) => a + o.stakeEur + (o.pnlEur ?? 0), 0), 1);
    expect(after.startEur).toBe(100);
    expect(after.open.map((o) => o.label)).toEqual(["FINE"]);
    const closed = await db.paperTrade.findMany({ where: { label: "BROK" } });
    for (const c of closed) expect(c.exitReason).toBe("scamwaarschuwing op X (18 dec), gesloten op 21 dec na review");
    // The post-mortem is on the dashboard and the lessons are in the store.
    expect(after.restart).toMatchObject({ day: "2026-12-21", closed: 5 });
    expect(after.restart!.equityEur).toBeCloseTo(after.equityEur, 2);
    expect(after.restart!.mistakes.map((m: { title: string }) => m.title).join(" ")).toMatch(/5× gekocht.*niet verkocht/s);
    expect(await db.lesson.findUnique({ where: { domain_key: { domain: "portfolio", key: "systeem=scam_exit" } } })).toMatchObject({ origin: "post-mortem", status: "candidate" });
    expect(await db.lesson.findUnique({ where: { domain_key: { domain: "trade", key: "voorloop6u=200%+" } } })).toMatchObject({ direction: "lose" });
    // Once: a second run changes nothing; the next entry may open again.
    expect((await paperRestart(new Date(R.getTime() + 60_000))).positions).toHaveLength(5);
    expect(await db.paperTrade.count({ where: { closedAt: null } })).toBe(1);
    expect(await paperEnter({ journalId: "rs-new", label: "NEWC", symbol: `${PFX}NEWC`, chain: "hyperliquid", source: "hyperliquid", side: "long", priceUsd: 1, at: new Date(R.getTime() + 120_000), score: 90, reason: "x", features: {} })).toMatch(/^papier: gekocht/);
    expect(await db.setting.findUnique({ where: { key: RESTART_KEY } })).not.toBeNull();
    // The dashboard (Beleggen) shows the restart and the post-mortem.
    g.Node = FakeNode;
    g.document = { createElement: (t: string) => new FakeNode(t), createElementNS: (_n: string, t: string) => new FakeNode(t), createTextNode: (t: string) => new FakeNode("#text", t), getElementById: () => null };
    // @ts-expect-error plain JS module without types
    const { restartBlock } = await import("../src/dashboard/js/paperPortfolio.js");
    const shown = (restartBlock(JSON.parse(JSON.stringify(after.restart))) as unknown as FakeNode).textContent;
    for (const t of ["Herstart op", "5 dode posities gesloten", "Post-mortem", "BROK 5× gekocht", "niet verkocht na een scammelding op X (18 dec)", "Waarom fout", "Opgelost", "Les in de test"]) expect(shown).toContain(t);
    expect(shown).not.toMatch(/undefined|NaN/);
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
