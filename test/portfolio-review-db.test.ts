// The paper portfolio's own review against a real PostgreSQL (skipped without TEST_DATABASE_URL), with today's case:
// on 16 Dec at 13:15 UTC BROK was bought five times in the same second from five signals (score 100), it fell, the
// day-loss stop was hit and 9 positions were open of 5. The nightly post-mortem reports it as a system fault (fixed),
// learns the guard and the sizing rule (not a market lesson about BROK, not "take less risk"), feeds it to the prompt
// and shows it on the dashboard under "Fouten van de portefeuille". Paper only.
import { afterAll, beforeEach, describe, expect, it } from "vitest";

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
  get textContent(): string { return this.text + this.children.map((c) => c.textContent).join(" "); }
}

describe.skipIf(!url)("portfolio review in the nightly post-mortem", async () => {
  const g = globalThis as Record<string, unknown>;
  const { db, setSetting } = await import("../src/db.js");
  const { syncAgents } = await import("../src/agents/index.js");
  const { runPostmortem, loadPortfolioReview, runPortfolioReview } = await import("../src/agents/learnerPostmortem.js");
  const { learnerReport } = await import("../src/agents/learnerView.js");
  const { RISK_LESSON } = await import("../src/lib/portfolioReview.js");
  const now = new Date("2026-12-16T22:00:00Z");
  const at = new Date("2026-12-16T13:15:00.100Z");

  const reset = async () => {
    await db.paperTrade.deleteMany();
    await db.paperEquity.deleteMany();
    await db.journalEntry.deleteMany();
    await db.lesson.deleteMany();
    await db.setting.deleteMany({ where: { OR: [{ key: { startsWith: "learner." } }, { key: "paper.start" }] } });
  };
  beforeEach(async () => { await syncAgents(); await reset(); });
  afterAll(async () => { await reset(); delete g.window; delete g.document; delete g.Node; });

  const paper = (id: string, symbol: string, label: string, openedAt: Date, o: { stake: number; lastPx: number; score?: number }) => ({
    journalId: id, label, symbol, chain: "solana", source: "fomo", side: "long", stakeEur: o.stake, entryPx: 1, cost: 0.03, costBasis: "vast", score: o.score ?? 70,
    reason: "instappen", features: { runup: "eerste" }, exitRule: "follow", openedAt, best: 1, lastPx: o.lastPx, lastPxAt: now,
  });

  async function todaysCase() {
    await setSetting("paper.start", { at: "2026-12-12T00:00:00Z", startEur: 100, btcUsd: 90000 });
    await db.paperEquity.createMany({ data: [
      { hour: "2026-12-15T22", at: new Date("2026-12-15T22:30:00Z"), equityEur: 100, cashEur: 100, openEur: 0, open: 0 },
      { hour: "2026-12-16T12", at: new Date("2026-12-16T12:59:00Z"), equityEur: 100, cashEur: 86, openEur: 14, open: 4 },
    ] });
    const morning = new Date("2026-12-16T08:00:00Z");
    await db.paperTrade.createMany({ data: [
      paper("j-a", "AAA", "AAA", morning, { stake: 4, lastPx: 0.8 }),
      paper("j-b", "BBB", "BBB", new Date(morning.getTime() + 1800_000), { stake: 4, lastPx: 0.85 }),
      paper("j-c", "CCC", "CCC", new Date(morning.getTime() + 5400_000), { stake: 3, lastPx: 1.02 }),
      paper("j-d", "DDD", "DDD", new Date(morning.getTime() + 9000_000), { stake: 3, lastPx: 0.97 }),
      // Five signals from three traders, the same coin, within half a second: the race fixed in b0eaee5.
      ...[0, 80, 150, 300, 420].map((ms, i) => paper(`j-brok-${i}`, "BROKmint", "BROK", new Date(at.getTime() + ms), { stake: 5, lastPx: 0.705, score: 100 })),
    ] });
  }

  it("reports today's case as a system fault with numbers, learns the guard (no BROK market lesson) and feeds the prompt", async () => {
    const t0 = new Date();
    await todaysCase();
    // A few closed journal trades so the ordinary post-mortem asks too.
    await db.journalEntry.createMany({ data: [1, 2, 3].map((i) => ({ key: `sig:pr${i}`, domain: "trade", kind: "signal", market: "solana", symbol: `T${i}`, label: `T${i}`, trader: "u", side: "long",
      at: new Date(now.getTime() - 10 * 3600_000), closedAt: new Date(now.getTime() - 3600_000), ret: i === 1 ? 0.4 : -0.2, features: { market: "solana" } })) });
    let prompt = "";
    const r = await runPostmortem({ now, insights: null, ask: async (p) => { prompt = p; return { trades: [], lessons: [], portfolio: "Geen marktfout: een fout in het systeem kocht BROK vijf keer; de bewaking houdt dat nu tegen." }; } });
    expect(r.asked).toBe(true);
    expect(prompt).toMatch(/Fouten van de papieren portefeuille/);
    expect(prompt).toMatch(/\[systeemfout \(opgelost\)\] BROK 5× gekocht/);

    const review = (await loadPortfolioReview())!;
    const c = review.findings.find((f) => f.kind === "concentratie")!;
    expect(c).toMatchObject({ cause: "systeemfout (opgelost)", system: true, coins: ["BROK"], lessonStored: true });
    expect(c.numbers).toMatchObject({ positions: 5, stakeEur: 25, score: 100, signals: 5 });
    expect(c.numbers.share).toBeCloseTo(0.25, 2);
    expect(review.findings.find((f) => f.kind === "te_veel_open")!.numbers).toMatchObject({ open: 9, maxOpen: 5 });
    expect(review.findings.find((f) => f.kind === "dagverlies")!.facts.join(" ")).toMatch(/BROK \(5 posities\)/);
    expect(review.explanation).toMatch(/systeem/);

    // The risk lesson went into the lesson store as a post-mortem candidate; no market lesson about the bug.
    const lessons = await db.lesson.findMany();
    expect(lessons.find((l) => l.key === RISK_LESSON.guard)).toMatchObject({ domain: "portfolio", origin: "post-mortem", status: "candidate" });
    expect(lessons.filter((l) => l.domain === "trade" && /BROK|runup/.test(`${l.key} ${l.why}`))).toHaveLength(0);

    // Re-running is safe: no second lesson, no second log line for the same finding.
    await runPortfolioReview({ now });
    expect(await db.lesson.count({ where: { key: RISK_LESSON.guard } })).toBe(1);
    expect(await db.log.count({ where: { message: { contains: "BROK 5× gekocht" }, createdAt: { gte: t0 } } })).toBe(1);
  });

  it("shows the findings, their why and their lesson on the dashboard (folded)", async () => {
    await todaysCase();
    await runPortfolioReview({ now });
    const report = JSON.parse(JSON.stringify(await learnerReport(now)));
    expect(report.portfolio.findings.length).toBeGreaterThanOrEqual(3);
    g.Node = FakeNode;
    g.document = { createElement: (t: string) => new FakeNode(t), createTextNode: (t: string) => new FakeNode("#text", t), getElementById: () => null };
    g.window = { AGENCY_PREVIEW: { api: async (path: string) => (path === "/api/learner" ? report : {}) } };
    // @ts-expect-error plain JS module without types
    const { learnerSection } = await import("../src/dashboard/js/learner.js");
    const box = learnerSection() as unknown as FakeNode;
    await new Promise((r) => setTimeout(r, 20));
    const text = box.textContent;
    expect(text).toMatch(/Fouten van de portefeuille/);
    expect(text).toMatch(/\[systeemfout \(opgelost\)\]/);
    expect(text).toMatch(/Waarom fout:/);
    expect(text).toMatch(/Wat het voorkomt:/);
    expect(text).toMatch(/Les:\s+Elke instap één voor één getoetst/);
    expect(text).toMatch(/Inzet bij grote overtuiging/);
    expect(text).not.toMatch(/undefined|NaN/);
  });
});
