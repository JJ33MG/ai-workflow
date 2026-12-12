// The learning trader's dashboard section (Jarne, 12 Dec) rendered with a tiny stand-in DOM: every block shows, in
// Dutch, without "undefined" or "NaN", from the real report of the server (skipped without TEST_DATABASE_URL).
import { afterAll, describe, expect, it } from "vitest";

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

describe.skipIf(!url)("learning trader on the dashboard", async () => {
  const g = globalThis as Record<string, unknown>;
  const { db } = await import("../src/db.js");
  const { syncAgents } = await import("../src/agents/index.js");
  const { learnerReport } = await import("../src/agents/learnerView.js");
  const reset = async () => { await db.journalEntry.deleteMany(); await db.lesson.deleteMany(); await db.setting.deleteMany({ where: { key: { startsWith: "learner." } } }); };
  afterAll(async () => { await reset(); delete g.window; delete g.document; delete g.Node; });

  it("shows activity, scoreboard, readiness, model, lessons, post-mortems, signals and advice", async () => {
    await syncAgents();
    await reset();
    const now = new Date();
    await db.journalEntry.create({ data: { key: "sig:d1", domain: "trade", kind: "signal", symbol: "X", label: "XCOIN", market: "solana", at: now, features: {}, score: 30, decision: "skip", reason: "overslaan (30): liquiditeit onder $25k −20", scoredAt: now, closedAt: now, ret: -0.2 } });
    await db.lesson.create({ data: { domain: "trade", key: "liq=<25k&market=solana", label: "Solana-coins + liquiditeit onder $25k", origin: "post-mortem", direction: "lose", status: "kept", n: 30, winRate: 0.1, median: -0.3, baseWinRate: 0.2, keptAt: now, testFrom: now } });
    await db.setting.create({ data: { key: "learner.postmortems", value: [{ at: now.toISOString(), kind: "nacht", trades: [{ id: "d1", label: "XCOIN", ret: -0.2, group: "verliezer", why: "te kleine coin", feature: "liq" }], lessons: [{ key: "liq=<25k", label: "liquiditeit onder $25k", direction: "lose", why: "rugpulls", accepted: true }] }] } });
    await db.setting.create({ data: { key: "learner.model", value: { at: now.toISOString(), n: 500, ready: true, bias: 0, w: { "liq=>1M": 1, "liq=<25k": -1 }, test: { n: 100, baseWinRate: 0.3, baseMean: -0.02, enterN: 12, enterWinRate: 0.6, enterMean: 0.03, skipMean: -0.05, auc: 0.64 }, from: null, to: null } } });
    const report = JSON.parse(JSON.stringify(await learnerReport(now)));
    g.Node = FakeNode;
    g.document = { createElement: (t: string) => new FakeNode(t), createTextNode: (t: string) => new FakeNode("#text", t), getElementById: () => null };
    g.window = { AGENCY_PREVIEW: { api: async (path: string) => (path === "/api/learner" ? report : {}) } };
    // @ts-expect-error plain JS module without types
    const { learnerSection } = await import("../src/dashboard/js/learner.js");
    const box = learnerSection({ invest: true }) as unknown as FakeNode;
    await new Promise((r) => setTimeout(r, 20));
    const text = box.textContent;
    for (const s of ["Lerende trader (papier)", "Klaar voor de €100? 0 van 3 weken", "Lessen die standhouden (1)", "Solana-coins + liquiditeit onder $25k", "Post-mortems van vandaag",
      "te kleine coin", "Laatste signalen en het eigen oordeel", "overslaan", "Beleggingsadviezen nagekeken", "Model getraind", "liquiditeit boven $1M"]) expect(text).toContain(s);
    expect(text).not.toMatch(/undefined|NaN|Laden mislukt/);
  });
});
