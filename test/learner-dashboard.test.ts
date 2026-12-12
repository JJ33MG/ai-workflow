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
  const reset = async () => { await db.journalEntry.deleteMany(); await db.lesson.deleteMany(); await db.marketSignal.deleteMany(); await db.setting.deleteMany({ where: { key: { startsWith: "learner." } } }); };
  afterAll(async () => { await reset(); delete g.window; delete g.document; delete g.Node; });

  it("shows activity, scoreboard, readiness, model, lessons, post-mortems, signals and advice", async () => {
    await syncAgents();
    await reset();
    const now = new Date();
    await db.journalEntry.create({ data: { key: "sig:d1", domain: "trade", kind: "signal", symbol: "X", label: "XCOIN", market: "solana", at: now, features: {}, score: 30, decision: "skip", reason: "overslaan (30): liquiditeit onder $25k −20", scoredAt: now, closedAt: now, ret: -0.2 } });
    await db.lesson.create({ data: { domain: "trade", key: "liq=<25k&market=solana", label: "Solana-coins + liquiditeit onder $25k", origin: "post-mortem", direction: "lose", status: "kept", n: 30, winRate: 0.1, median: -0.3, baseWinRate: 0.2, keptAt: now, testFrom: now } });
    await db.setting.create({ data: { key: "learner.postmortems", value: [{ at: now.toISOString(), kind: "nacht", trades: [{ id: "d1", label: "XCOIN", ret: -0.2, group: "verliezer", why: "te kleine coin", feature: "liq" }], lessons: [{ key: "liq=<25k", label: "liquiditeit onder $25k", direction: "lose", why: "rugpulls", accepted: true, group: "slechtste moment" }],
      worst: { why: "vijf kleine coins na elkaar", d7: null, d30: { days: 30, from: now.toISOString(), to: now.toISOString(), drop: 18, n: 6, losers: 6, picks: 22,
        trades: [{ id: "d1", label: "XCOIN", source: "fomo", market: "solana", side: "long", at: now.toISOString(), day: "2026-12-12", ret: -0.3, eur: -3 }],
        common: [{ key: "liq=<25k", label: "liquiditeit onder $25k", count: 6, share: 1, baseCount: 8, baseShare: 0.36 }] } },
      missed: { days: 30, skipped: 40, winners: 2, losers: 25, why: "goede wallets onderschat",
        top: [{ id: "m1", label: "MOONCOIN", source: "wallet", market: "solana", side: "long", at: now.toISOString(), day: "2026-12-12", ret: 1.2, eur: 12, score: 30, decision: "skip", reason: "overslaan (30): FOMO −12", by: "live", why: "te zwaar gestraft" }],
        distinguishing: [{ key: "src=wallet", label: "goede wallet", count: 2, share: 1, baseCount: 5, baseShare: 0.2 }] } }] } });
    await db.setting.create({ data: { key: "learner.model", value: { at: now.toISOString(), n: 500, ready: true, bias: 0, w: { "liq=>1M": 1, "liq=<25k": -1 }, test: { n: 100, baseWinRate: 0.3, baseMean: -0.02, enterN: 12, enterWinRate: 0.6, enterMean: 0.03, skipMean: -0.05, auc: 0.64 }, from: null, to: null } } });
    // Outside sources and the retro study (12 Dec).
    await db.marketSignal.create({ data: { uid: "news:https://n.test/1", source: "coindesk", kind: "news", coins: ["BTC"], value: { title: "Bitcoin surges to record high", link: "https://n.test/1", feed: "CoinDesk", sentiment: 1 }, at: now, knownAt: now } });
    await db.marketSignal.create({ data: { uid: `cg_trending:${now.toISOString()}`, source: "coingecko", kind: "cg_trending", coins: ["PEPE"], value: { items: [{ id: "pepe", name: "Pepe", symbol: "PEPE", rank: 30, pos: 1 }] }, at: now, knownAt: now } });
    await db.setting.create({ data: { key: "learner.sources", value: { coindesk: { at: now.toISOString(), ok: true, count: 25, okAt: now.toISOString() }, "dex-boosts-top": { at: now.toISOString(), ok: false, count: 0, error: "HTTP 503" } } } });
    await db.setting.create({ data: { key: "learner.retro", value: { at: now.toISOString(), days: 30, enough: true, skipped: 40, winners: 4, losers: 20, enriched: 3, pairs: { asked: 24, found: 20, errors: 0 },
      top: [{ id: "m1", label: "MOONCOIN", market: "solana", ret: 8, at: now.toISOString(), decision: "skip", score: 30, reason: "overslaan (30)", then: ["geboost op DexScreener"], now: ["website/socials: ja (1 website, 2 socials)"] }],
      then: [{ key: "dexboost=ja", label: "geboost op DexScreener", winners: 4, losers: 2, wShare: 1, lShare: 0.1, diff: 0.9, sure: true }],
      now: [{ key: "socials_nu=ja", label: "met website of socials (nu)", winners: 4, losers: 1, wShare: 1, lShare: 0.05, diff: 0.95, sure: true }],
      conclusion: "Bekend bij instap en vaker bij de gemiste winnaars: geboost op DexScreener.", candidates: [{ key: "dexboost=ja&market=solana", label: "geboost op DexScreener + Solana-coins", direction: "win", why: "retro-studie", accepted: true }],
      after: { measured: 12, candidates: 30, conclusion: "DexScreener-boost: 70% hoger na 1 uur, 20% daarvan nog hoger na 24 uur, 60% dumpt (n=10).",
        groups: [{ group: "DexScreener-boost", n: 10, up1: 7, median1: 0.12, n24: 10, median24: -0.4, keptRising: 2, dumped: 6, verdict: "x" }] } } } });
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
      "te kleine coin", "Laatste signalen en het eigen oordeel", "overslaan", "Beleggingsadviezen nagekeken", "Model getraind", "liquiditeit boven $1M",
      "Slechtste moment", "−€18,00", "vijf kleine coins na elkaar", "XCOIN", "Gemiste winnaars", "MOONCOIN", "overslaan (30): FOMO −12", "goede wallets onderschat", "goede wallet",
      "Bronnen: gratis buiteninformatie", "CoinDesk (nieuws)", "verbonden", "niet bereikbaar: HTTP 503", "Bitcoin surges to record high", "positief", "Nu trending op CoinGecko", "PEPE (#30)",
      "Retro-studie: wat hadden we kunnen weten?", "Bekend bij instap en vaker bij de gemiste winnaars", "geboost op DexScreener", "Pas nu bekend", "met website of socials (nu)", "Retro-studie gemiste winnaars",
      "Na het signaal: doorstijgen of dumpen?", "60% dumpt", "6 van 10", "Grok: X + hele web (xAI)", "Grok: 3 marktvragen + 1 onderzoeksvraag per dag, max €0,35/dag, X + hele web", "Ideeën van Grok (nog niet getest)", "wacht op xAI-sleutel", "Reddit r/CryptoMoonShots"]) expect(text).toContain(s);
    expect(text).not.toMatch(/undefined|NaN|Laden mislukt/);
  });
});
