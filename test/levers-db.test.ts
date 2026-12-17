// The self-improvement loop against a real PostgreSQL (skipped without TEST_DATABASE_URL): the nightly job changes at
// most one lever on paper with its numbers, locks it for a week, undoes a change after a worse week, the paper trading
// uses the values, and the dashboard shows it all. Paper only; no Claude or Grok calls.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { ReplayTrade } from "../src/lib/leverReplay.js";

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

const H = 3600_000;
const DAY = 86_400_000;
const T0 = new Date("2026-11-01T00:00:00Z");
const NOW = new Date(T0.getTime() + 45 * DAY);

/** Trades every 2 hours, sold after an hour; scores 50-74 in turn; `ret` by score. */
function journal(ret: (score: number, i: number) => number): ReplayTrade[] {
  return Array.from({ length: 45 * 12 }, (_, i) => {
    const at = new Date(T0.getTime() + i * 2 * H);
    const score = 50 + ((i * 7) % 25);
    return { id: `j${i}`, at, closedAt: new Date(at.getTime() + H), ret: ret(score, i), symbol: `C${i}`, source: "fomo", market: "solana", side: "long", f: {}, score };
  });
}
const steady = (s: number, i: number) => (s >= 55 && s < 60 ? 0.3 : s >= 60 ? (i % 2 ? 0.2 : -0.22) : -0.3);

describe.skipIf(!url)("self-improvement loop (levers)", async () => {
  const g = globalThis as Record<string, unknown>;
  const { db, setSetting, getSetting } = await import("../src/db.js");
  const { currentLevers, leversView, loadLeverState, loadReplayTrades, runLevers } = await import("../src/agents/learnerLevers.js");
  const { saveSeries } = await import("../src/agents/priceStore.js");
  const { learnSignal } = await import("../src/agents/learnerBrain.js");
  const { resetJournalCache } = await import("../src/agents/learnerJournal.js");
  const { paperEnter } = await import("../src/agents/paperPortfolio.js");

  const PFX = "LVR";
  const reset = async () => {
    await db.paperTrade.deleteMany();
    await db.journalEntry.deleteMany({ where: { OR: [{ symbol: { startsWith: PFX } }, { key: { startsWith: `sig:${PFX}` } }, { key: { startsWith: PFX } }] } });
    await db.copyPosition.deleteMany({ where: { tokenAddress: { startsWith: PFX } } });
    await db.priceSeries.deleteMany({ where: { symbol: { startsWith: PFX } } });
    await db.setting.deleteMany({ where: { key: { in: ["learner.levers", "learner.exitPaths", "learner.paperExits", "learner.model", "paper.start", "learner.journalStart", "learner.activity"] } } });
    resetJournalCache();
  };
  beforeEach(reset);
  afterAll(async () => { await reset(); delete g.window; delete g.document; delete g.Node; });

  it("changes one lever with its numbers, tells the morning digest once, and locks it for a week", async () => {
    const sent: string[] = [];
    const r = await runLevers({ now: NOW, trades: journal(steady), send: async (l) => { sent.push(l); } });
    expect(r.changed).toHaveLength(1);
    expect(r.promote).toMatchObject({ key: "enterAt", from: 60, to: 55 });
    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatch(/^Zelfverbetering \(papier\): Instapscore: score 60\+ → score 55\+/);
    expect((await currentLevers()).enterAt).toBe(55);
    const st = await loadLeverState();
    expect(st.changes[0]).toMatchObject({ kind: "promote", key: "enterAt", from: 60, to: 55 });
    expect(st.changes[0].after!.netEur).toBeGreaterThan(st.changes[0].before!.netEur);
    // The next night: the lever is locked, nothing else passes, nothing is sent.
    const r2 = await runLevers({ now: new Date(NOW.getTime() + DAY), trades: journal(steady), send: async (l) => { sent.push(l); } });
    expect(r2.changed).toHaveLength(0);
    expect(sent).toHaveLength(1);
    expect((await loadLeverState()).changes[0].effect).toBeTruthy();
    const activity = await getSetting<{ last: Record<string, { summary: string }> }>("learner.activity");
    expect(activity!.last.levers.summary).toMatch(/Hefbomen getest op/);
  });

  it("undoes a change after a week that went worse", async () => {
    const at = new Date(NOW.getTime() - 8 * DAY).toISOString();
    await setSetting("learner.levers", { values: { enterAt: 65 }, changes: [{ at, key: "enterAt", from: 60, to: 65, kind: "promote", before: null, after: null, verdict: "test" }], lastChange: { enterAt: at }, last: null });
    // Scores 60-64 win: leaving them out (65+) was worse.
    const sent: string[] = [];
    const r = await runLevers({ now: NOW, trades: journal((s, i) => (s >= 60 && s < 65 ? 0.3 : i % 2 ? 0.1 : -0.12)), send: async (l) => { sent.push(l); } });
    expect(r.changed[0]).toMatch(/teruggedraaid/);
    expect((await currentLevers()).enterAt).toBe(60);
    const st = await loadLeverState();
    expect(st.changes[0]).toMatchObject({ reviewedAt: NOW.toISOString(), review: { worse: true } });
    expect(st.changes[1]).toMatchObject({ kind: "revert", from: 65, to: 60 });
    expect(sent).toHaveLength(1);
  });

  it("uses the exit study's choice for selling until the loop sets its own", async () => {
    await setSetting("learner.paperExits", { at: NOW.toISOString(), trades: 0, coins: 0, groups: {}, errors: [], plan: { fomo: { rule: "trail", basis: "fomo" }, wallet: { rule: "follow", basis: "wallet" }, hyperliquid: { rule: "follow", basis: "hyperliquid" } } });
    expect((await currentLevers()).exitFomo).toBe("trail");
    await setSetting("learner.levers", { values: { exitFomo: "ladder" }, changes: [], lastChange: {}, last: null });
    expect((await currentLevers()).exitFomo).toBe("ladder");
    const view = await leversView();
    expect(view.levers.find((l) => l.key === "exitFomo")!.origin).toMatch(/zelfverbetering/);
    expect(view.levers.find((l) => l.key === "exitWallet")!.origin).toMatch(/verkoopstudie/);
  });

  it("replays journal rows with the score they had before the outcome and their price path from the coin's candles", async () => {
    const now = new Date();
    const at = new Date(now.getTime() - 3 * DAY);
    const e = await db.journalEntry.create({ data: { key: `${PFX}1`, domain: "trade", kind: "signal", source: "fomo", market: "solana", symbol: `${PFX}A`, label: "ACOIN", at, features: { liq: "25k-100k" },
      score: 62, decision: "enter", reason: "instappen (62)", scoredAt: at, closedAt: new Date(at.getTime() + H), ret: 0.4, entryPrice: 1.03, exitPrice: 1.4 } });
    // Scored only after it closed: that is no judgment without knowing the outcome.
    await db.journalEntry.create({ data: { key: `${PFX}2`, domain: "trade", kind: "signal", source: "fomo", market: "solana", symbol: `${PFX}B`, at, features: {},
      score: 90, decision: "enter", reason: "instappen (90)", scoredAt: new Date(at.getTime() + 2 * H), closedAt: new Date(at.getTime() + H), ret: 0.4 } });
    await saveSeries(`solana|${PFX}A`, { from: at.getTime() - H, to: at.getTime() + 2 * H, candles: [{ t: at.getTime(), o: 1, h: 1.5, l: 0.9, c: 1.4 }] });
    const trades = (await loadReplayTrades(now, 10)).filter((t) => t.symbol.includes("COIN") || t.id === e.id || t.f.liq);
    const a = trades.find((t) => t.id === e.id)!;
    expect(a.score).toBe(62);
    expect(a.path!).toMatchObject({ entry: 1, traderPx: 1.4, cost: 0.03, candles: [{ t: at.getTime(), o: 1, h: 1.5, l: 0.9, c: 1.4 }] });
    const all = await loadReplayTrades(now, 10);
    expect(all.find((t) => t.ret === 0.4 && t.id !== e.id)!.score).toBeNull();
    // The other coin has no candles: no path.
    expect(all.find((t) => t.ret === 0.4 && t.id !== e.id)!.path).toBeNull();
  });

  it("the paper trading follows the levers: cut-off, sources and trades per day", async () => {
    await setSetting("learner.model", { at: new Date().toISOString(), n: 500, ready: true, bias: 0.3, w: {}, test: null, from: null, to: null }); // score 57
    const sig = (n: number, source = "fomo") => ({ eventId: `${PFX}${n}`, chain: "solana", side: "long", symbol: `${PFX}TOK${n}`, label: `COIN${n}`, trader: "t1", traderKey: "t1", source,
      priceUsd: 1, at: new Date(Date.now() - (10 - n) * 60_000), features: { market: "solana", src: source }, info: {} });
    expect(await learnSignal(sig(1), { paper: async () => "papier: x" })).toBeNull();
    await setSetting("learner.levers", { values: { enterAt: 55, sources: "zonder_wallet", maxPerDay: 5, maxOpen: 8 }, changes: [], lastChange: {}, last: null });
    expect(await learnSignal(sig(2), { paper: async () => "papier: x" })).toMatch(/gekocht/);
    expect(await learnSignal(sig(3, "wallet"), { paper: async () => "papier: x" })).toMatch(/hefboom|bron niet gevolgd/);
    const row = await db.journalEntry.findUnique({ where: { key: `sig:${PFX}3` } });
    expect(row).toMatchObject({ decision: "skip", score: 57 });
    expect(row!.reason).toMatch(/^overslaan: hefboom/);
    // Five paper trades today, the sixth waits for tomorrow.
    const notes: string[] = [];
    for (let n = 4; n <= 9; n++) {
      notes.push(await paperEnter({ journalId: `${PFX}j${n}`, label: `C${n}`, symbol: `${PFX}P${n}`, chain: "hyperliquid", source: "hyperliquid", side: "long", priceUsd: 1, at: new Date(), score: 57, reason: "x", features: {} }));
    }
    expect(notes.filter((x) => x.startsWith("papier: gekocht"))).toHaveLength(5);
    expect(notes.at(-1)).toMatch(/per dag/);
  });

  it("shows the levers, the last test and the changes on the learner page", async () => {
    await runLevers({ now: NOW, trades: journal(steady), send: async () => undefined });
    const { learnerReport } = await import("../src/agents/learnerView.js");
    const report = JSON.parse(JSON.stringify(await learnerReport(new Date())));
    expect(report.levers.levers).toHaveLength(16);
    expect(report.activity.next).toHaveProperty("levers");
    const { SCHEDULE } = await import("../src/scheduler.js");
    expect(SCHEDULE.find((x) => x.agentId === "learner" && x.type === "levers")!.cron).toBe("51 3 * * *");
    g.Node = FakeNode;
    g.document = { createElement: (t: string) => new FakeNode(t), createTextNode: (t: string) => new FakeNode("#text", t), getElementById: () => null };
    g.window = { AGENCY_PREVIEW: { api: async (path: string) => (path === "/api/learner" ? report : {}) } };
    // @ts-expect-error plain JS module without types
    const { learnerSection } = await import("../src/dashboard/js/learner.js");
    const box = learnerSection() as unknown as FakeNode;
    await new Promise((r) => setTimeout(r, 20));
    const text = box.textContent;
    expect(text).toContain("Zelfverbetering: hefbomen (papier)");
    expect(text).toContain("Instapscore");
    expect(text).toContain("score 55+");
    expect(text).toContain("Zelfverbetering (hefbomen)");
    expect(text).not.toMatch(/undefined|NaN|\[object Object\]/);
  });
});
