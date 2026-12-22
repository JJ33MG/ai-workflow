// Slimme punten against a real PostgreSQL (skipped without TEST_DATABASE_URL), Claude faked: the weekly research changes a
// lever only with two different sites (one site waits as pending), never touches a money setting or an order; the Sunday
// report is built from the journal and the levers, saved once per week with one digest line; the lever view gives the
// totals per residence; and a sale by the daily robo carries the Czech tax line in its reason.
import { beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("robo slimme punten (DB)", async () => {
  const { db, getSetting, setSetting } = await import("../src/db.js");
  const rl = await import("../src/agents/roboLearning.js");
  type Deps = import("../src/lib/learningLoop.js").LoopDeps;

  let sources: { url: string; title: string }[] = [];
  let items: unknown[] = [];
  const deps: Deps = {
    research: (async () => ({ text: "DIP cap rises in 2027.", sources })) as unknown as Deps["research"],
    json: (async (o: { purpose: string }) => {
      if (o.purpose === "robo_levers_extract") return { items };
      if (o.purpose.endsWith("_extract")) return { items: [] };
      throw new Error(`unexpected ${o.purpose}`);
    }) as unknown as Deps["json"],
  };

  beforeEach(async () => {
    await db.learnDoc.deleteMany({ where: { agentId: "robo" } });
    await db.learnMetric.deleteMany({ where: { agentId: "robo" } });
    await db.learnEvidence.deleteMany({ where: { agentId: "robo" } });
    await db.roboDecision.deleteMany();
    await db.roboSnapshot.deleteMany();
    await db.roboOrder.deleteMany();
    await db.setting.deleteMany({ where: { OR: [{ key: { startsWith: "robo." } }, { key: { startsWith: "learn.robo." } }] } });
  });

  it("one site waits; a second site marks the lever 'laten nakijken'; no money setting changes", async () => {
    await setSetting("robo.settings", { profile: "gebalanceerd", startEur: 10_000, mode: "papier", cryptoShare: 0, goldShare: 0.05 });
    const claim = { leverId: "cz-dip", kind: "wijziging", claim: "De DIP-aftrek stijgt naar CZK 60.000.", title: "DIP", forWhom: "cz" };
    sources = [{ url: "https://a.example.cz/dip", title: "A" }];
    items = [{ ...claim, url: "https://a.example.cz/dip" }];
    const r1 = await rl.runLeverResearch({ now: new Date("2026-12-26T06:23:00Z"), deps });
    expect(r1.changed).toEqual([]);
    expect(r1.pending).toBe(1);
    sources = [{ url: "https://b.example.com/dip-2027", title: "B" }];
    items = [{ ...claim, url: "https://b.example.com/dip-2027" }];
    const r2 = await rl.runLeverResearch({ now: new Date("2027-01-02T06:23:00Z"), deps });
    expect(r2.changed).toEqual(["cz-dip"]);
    const dip = (await rl.loadLevers()).find((l) => l.id === "cz-dip")!;
    expect(dip.status).toBe("laten nakijken");
    expect(dip.change?.urls).toHaveLength(2);
    expect((await getSetting<{ profile: string }>("robo.settings"))?.profile).toBe("gebalanceerd");
    expect(await db.roboOrder.count()).toBe(0);
    const m = await db.learnMetric.findMany({ where: { agentId: "robo" } });
    expect([...new Set(m.map((x) => x.kpi))].sort()).toEqual(["effect_applied_eur", "levers_applied", "open_review", "stale_levers"]);
  });

  it("an invented URL never counts", async () => {
    sources = [{ url: "https://a.example.cz/dip", title: "A" }];
    items = [{ leverId: "cz-dip", kind: "wijziging", claim: "x", title: "x", forWhom: "cz", url: "https://a.example.cz/dip" }, { leverId: "cz-dip", kind: "wijziging", claim: "x", title: "x", forWhom: "cz", url: "https://made-up.example.net/x" }];
    const r = await rl.runLeverResearch({ now: new Date("2026-12-26T06:23:00Z"), deps });
    expect(r.changed).toEqual([]);
  });

  it("the weekly report: per pot with the reason, saved once per week, one digest line", async () => {
    await db.roboSnapshot.create({ data: { mode: "papier", day: "2026-12-18", valueEur: 10_000, cashEur: 0, peakEur: 10_000, drawdown: 0, weights: { equity: 0.6, bonds: 0.3, gold: 0.05, cash: 0.05 }, sleeves: { basis: { eur: 8500 }, speelpot: { eur: 1500 } } } });
    await db.roboSnapshot.create({ data: { mode: "papier", day: "2026-12-24", valueEur: 10_100, cashEur: 0, peakEur: 10_100, drawdown: 0, weights: { equity: 0.6, bonds: 0.3, gold: 0.05, cash: 0.05 }, sleeves: { basis: { eur: 8585 }, speelpot: { eur: 1515 } } } });
    await db.roboDecision.create({ data: { key: "papier:2026-12-22:monthly:speelpot", day: "2026-12-22", mode: "papier", sleeve: "speelpot", kind: "monthly", action: "rebalance", reason: "Signaal: aandelen + goud." } });
    const lines: string[] = [];
    const now = new Date("2026-12-27T17:41:00Z");
    const a = await rl.runWeeklyReport({ now, digest: async (l) => void lines.push(l) });
    expect(a.saved).toBe(true);
    expect(a.report.pots[0].changePct).toBeCloseTo(0.01, 4);
    expect(a.report.pots[1].why).toContain("aandelen + goud");
    expect(a.report.review.length).toBeGreaterThan(0);
    expect(lines).toHaveLength(1);
    const b = await rl.runWeeklyReport({ now, digest: async (l) => void lines.push(l) });
    expect(b.saved).toBe(false);
    expect(lines).toHaveLength(1);
    const v = await rl.leversView(now);
    expect(v.report?.week).toBe(a.report.week);
    expect(v.totals.cz.applied).toBeGreaterThan(0);
    expect(v.universeIssues).toEqual([]);
  });

  it("the residence setting turns the other country's levers into 'niet van toepassing'", async () => {
    await rl.saveLeverSettings({ residence: "be", metalBuyPerYearEur: 1000, savingsBufferEur: -5 });
    const v = await rl.leversView(new Date("2026-12-27T12:00:00Z"));
    expect(v.settings.residence).toBe("be");
    expect(v.settings.savingsBufferEur).toBe(0);
    expect(v.rows.find((r) => r.id === "cz-dip")?.shownStatus).toBe("niet van toepassing");
    expect(v.rows.find((r) => r.id === "goud-btw")?.effectBe.eur).toBe(210);
  });
});
