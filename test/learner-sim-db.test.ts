// "Wat als je had ingezet?" (Jarne, 12 Dec) from the database, and the block on the dashboard rendered with a tiny
// stand-in DOM: three lines, KPI cards, winners and losers, histogram, the note, in Dutch without "undefined" or "NaN".
import { afterAll, describe, expect, it } from "vitest";
import { makeSamples } from "./learnerSamples.js";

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
  all(tag: string): FakeNode[] { return [...(this.tag === tag ? [this] : []), ...this.children.flatMap((c) => c.all(tag))]; }
}

const NOW = new Date("2026-12-07T12:00:00Z");

describe.skipIf(!url)("wat als je had ingezet (database and dashboard)", async () => {
  const g = globalThis as Record<string, unknown>;
  const { db } = await import("../src/db.js");
  const { learnerSim } = await import("../src/agents/learnerSim.js");
  const reset = async () => { await db.journalEntry.deleteMany(); await db.cryptoCandle.deleteMany({ where: { product: "BTC-EUR" } }); };
  afterAll(async () => { await reset(); delete g.window; delete g.document; delete g.Node; });

  it("computes the three lines from the journal and the stored BTC closes, and the block shows them", async () => {
    await reset();
    const samples = makeSamples(800, 11);
    await db.journalEntry.createMany({
      data: samples.map((s, i) => ({ key: `hist:t${i}`, domain: "trade", kind: "history", source: "hyperliquid", market: "hyperliquid", symbol: `C${i % 13}`, label: `COIN${i % 13}`,
        trader: s.trader, side: s.f.side, at: s.openedAt, features: s.f, closedAt: s.closedAt, ret: s.ret })),
    });
    // A live signal scored before it closed, and one whose score came only after (must not count as a pick).
    const at = new Date(NOW.getTime() - 86_400_000);
    await db.journalEntry.create({ data: { key: "sig:live1", domain: "trade", kind: "signal", source: "fomo", market: "solana", symbol: "MOON", label: "MOON", trader: "u1", at, features: { market: "solana" },
      score: 72, decision: "enter", reason: "instappen (72): liquiditeit boven $1M +14", scoredAt: at, closedAt: new Date(at.getTime() + 3600_000), ret: 1.4 } });
    await db.journalEntry.create({ data: { key: "sig:late", domain: "trade", kind: "signal", source: "fomo", market: "solana", symbol: "LATE", label: "LATE", trader: "u2", at, features: { market: "solana" },
      score: 90, decision: "enter", reason: "instappen (90)", scoredAt: new Date(at.getTime() + 7200_000), closedAt: new Date(at.getTime() + 3600_000), ret: 3 } });
    // Still open: never counted.
    await db.journalEntry.create({ data: { key: "sig:open", domain: "trade", kind: "signal", symbol: "OPEN", at, features: {}, score: 80, decision: "enter", scoredAt: at } });
    for (let d = 0; d < 40; d++) {
      const day = new Date(NOW.getTime() - (39 - d) * 86_400_000).toISOString().slice(0, 10);
      await db.cryptoCandle.create({ data: { product: "BTC-EUR", day, open: 1, high: 1, low: 1, close: 80_000 + d * 500, volume: 1 } });
    }

    const r = await learnerSim({ stake: 10, days: 30, now: NOW });
    expect(r.picks.enough).toBe(true);
    expect(r.picks.live).toBe(1);
    expect(r.all.n).toBe(r.picks.total);
    expect(r.all.invested).toBe(10 * r.all.n);
    expect(r.brain!.n).toBeGreaterThan(0);
    expect(r.winners[0]).toMatchObject({ label: "MOON", by: "live", eur: 14 });
    expect(r.winners.some((w) => w.label === "LATE")).toBe(false);
    // LATE is in copy-everything (it is a journaled trade), but its late score is ignored; it gets a walk-forward one.
    // BTC gets the trader's money (stake × his trades), so the two compare like for like.
    expect(r.btcBasis).toBe("brain");
    expect(r.btc!.invested).toBe(10 * r.brain!.n);
    expect(r.btc!.profit).toBeGreaterThan(0);
    expect(r.series).toHaveLength(30);
    expect(r.histogram.all.reduce((a, b) => a + b, 0)).toBe(r.all.n);

    g.Node = FakeNode;
    g.document = { createElement: (t: string) => new FakeNode(t), createElementNS: (_: string, t: string) => new FakeNode(t), createTextNode: (t: string) => new FakeNode("#text", t), getElementById: () => null };
    const asked: string[] = [];
    const data = JSON.parse(JSON.stringify(r));
    g.window = { AGENCY_PREVIEW: { api: async (path: string) => { asked.push(path); return data; } } };
    // @ts-expect-error plain JS module without types
    const { learnerSimSection } = await import("../src/dashboard/js/learnerSim.js");
    const box = learnerSimSection() as unknown as FakeNode;
    await new Promise((res) => setTimeout(res, 20));
    expect(asked).toEqual(["/api/learner/sim?stake=10&days=30"]);
    const text = box.textContent;
    for (const s of ["Wat als je had ingezet?", "Inzet per trade (€)", "7 dagen", "30 dagen", "90 dagen", "Keuzes van de trader", "Alles blind kopiëren", "Gewoon BTC",
      "Winst / verlies", "Slechtste moment", "Aantal trades", "Winstpercentage", "Beste keuzes (top 10)", "Slechtste keuzes (top 10)", "MOON", "Hoe de rendementen verdeeld zijn",
      "Op papier, na kosten. De keuzes zijn getoetst op trades die de trader op dat moment nog niet kende. Geen garantie voor later."]) expect(text).toContain(s);
    expect(text).not.toMatch(/undefined|NaN|Infinity|Laden mislukt/);
    expect(text).toContain("in BTC op dag 1, evenveel als de trader inzette");
    // The chart is in % (comparable lines), with compact labels that fit in the left margin.
    const svg = box.all("svg")[0];
    const labels = svg.all("text").filter((t) => t.attrs["text-anchor"] === "end" && /%$/.test(t.text)).map((t) => t.text);
    expect(labels.length).toBeGreaterThanOrEqual(3);
    for (const l of labels) expect(l).toMatch(/^(0|[+−]\d+(,\d+)?)%$/);
    expect(labels).toContain("0%");
    const left = Number(svg.all("line").find((l) => l.attrs.class === "lt-zero")!.attrs.x1);
    const longest = Math.max(...labels.map((l) => l.length));
    expect(left).toBeGreaterThanOrEqual(10 + longest * 7);
    // @ts-expect-error plain JS module without types
    const { axisPct } = await import("../src/dashboard/js/learnerSim.js");
    expect([axisPct(-0.3, 0.1), axisPct(0.1, 0.1), axisPct(0, 0.1), axisPct(0.025, 0.025), axisPct(-0.005, 0.0025)]).toEqual(["−30%", "+10%", "0%", "+2,5%", "−0,5%"]);
    expect(box.all("path").filter((p) => /^line /.test(p.attrs.class ?? ""))).toHaveLength(3);
    expect(box.all("rect").filter((p) => /lt-bar/.test(p.attrs.class ?? ""))).toHaveLength(12);
  });

  it("shows the honest message when there are too few out-of-sample judgments", async () => {
    await reset();
    const at = new Date(NOW.getTime() - 86_400_000);
    await db.journalEntry.create({ data: { key: "sig:one", domain: "trade", kind: "signal", symbol: "ONE", at, features: {}, closedAt: new Date(at.getTime() + 60_000), ret: 0.1 } });
    const r = await learnerSim({ stake: 10, days: 7, now: NOW });
    expect(r.picks.enough).toBe(false);
    expect(r.brain).toBeNull();
    expect(r.btc).toBeNull();
    const data = JSON.parse(JSON.stringify(r));
    g.window = { AGENCY_PREVIEW: { api: async () => data } };
    // @ts-expect-error plain JS module without types
    const { learnerSimSection } = await import("../src/dashboard/js/learnerSim.js");
    const box = learnerSimSection() as unknown as FakeNode;
    await new Promise((res) => setTimeout(res, 20));
    expect(box.textContent).toContain("Te weinig trades die de trader vooraf");
    expect(box.textContent).not.toMatch(/undefined|NaN|Infinity/);
  });
});
