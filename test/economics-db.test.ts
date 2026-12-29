// Costs vs. revenue per business from the database, and the Monday 08:40 task that puts stop candidates in the morning
// digest (one line per business per week, never stopping anything). Needs the test database (TEST_DATABASE_URL).
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

// Monday 14 Dec 2026, 08:40 Prague.
const NOW = new Date("2026-12-14T07:40:00Z");
const WEDNESDAYS = ["2026-11-11", "2026-11-18", "2026-11-25", "2026-12-02", "2026-12-09"];

describe.skipIf(!url)("economics (lib/economics.ts) with database", async () => {
  const { db } = await import("../src/db.js");
  const { syncAgents } = await import("../src/agents/index.js");
  const { loadEconomics, weeklyEconomicsTask } = await import("../src/lib/economics.js");
  const { SCHEDULE } = await import("../src/scheduler.js");
  const { agents } = await import("../src/agents/index.js");

  const digestLines = async () =>
    (await db.setting.findMany({ where: { key: { startsWith: "tg.dig." } } })).map((r) => (r.value as { line: string }).line);

  beforeAll(syncAgents);
  beforeEach(async () => {
    await db.cost.deleteMany();
    await db.sale.deleteMany();
    await db.setting.deleteMany({ where: { OR: [{ key: { startsWith: "tg." } }, { key: "economics.weekly" }] } });
  });

  it("sums recorded costs and sales per business through the agent's businessId, company-wide agents under 'algemeen'", async () => {
    for (const d of WEDNESDAYS) {
      await db.cost.create({ data: { agentId: "scout", businessId: "games", category: "claude_api", amountCents: 80, currency: "EUR", occurredAt: new Date(`${d}T12:00:00Z`) } });
      await db.cost.create({ data: { agentId: "marketing", category: "grok_imagine", amountCents: 10, currency: "EUR", occurredAt: new Date(`${d}T12:00:00Z`) } });
    }
    await db.cost.create({ data: { agentId: "etsy-pod", category: "etsy_fee", amountCents: 18, currency: "EUR", occurredAt: new Date("2026-12-09T12:00:00Z") } });
    await db.sale.create({ data: { agentId: "etsy-pod", source: "etsy", externalId: "r1", amountCents: 2500, currency: "EUR", occurredAt: new Date("2026-12-10T12:00:00Z") } });

    const e = await loadEconomics(NOW, 8);
    expect(e.weeks).toHaveLength(8);
    const by = Object.fromEntries(e.businesses.map((b) => [b.id, b]));
    expect(by.games.verdict).toBe("stopkandidaat");
    expect(by.games.last4.costs).toBe(320);
    expect(by.games.totals.costs).toBe(400);
    expect(by["etsy-pod"].verdict).toBe("gestopt"); // stopped by Jarne (15 Dec): no verdict to decide on, numbers stay
    const w50 = by["etsy-pod"].weeks.find((w) => w.week === "2026-W50")!;
    expect(w50).toMatchObject({ revenue: 2500, net: 2482, costs: { other: 18, total: 18 } });
    expect(by.algemeen.verdict).toBe("algemeen");
    expect(by.algemeen.weeks.find((w) => w.week === "2026-W50")!.costs.imagine).toBe(10);
    // Businesses without recorded money stay empty: nothing invented.
    expect(by["black-box-files"].totals).toEqual({ costs: 0, revenue: 0, net: 0 });
  });

  it("a cost recorded with a business counts for that business, also when a company-wide agent spent it", async () => {
    const { recordCost } = await import("../src/lib/budget.js");
    const t = new Date("2026-12-09T12:00:00Z");
    await recordCost({ agentId: "marketing", category: "grok_imagine", amountCents: 30, currency: "EUR", businessId: "black-box-files", occurredAt: t });
    // The video library's name for The Sticks is stored as the business id.
    await recordCost({ agentId: "marketing", category: "claude_api", amountCents: 4, currency: "EUR", businessId: "the-sticks", occurredAt: t });
    // Unknown: stored without a business, so it stays with the agent ('algemeen' for marketing).
    await recordCost({ agentId: "marketing", category: "claude_api", amountCents: 2, currency: "EUR", businessId: "nope", occurredAt: t });
    await recordCost({ agentId: "marketing", category: "claude_api", amountCents: 1, currency: "EUR", occurredAt: t });

    const rows = await db.cost.findMany({ orderBy: { amountCents: "desc" }, select: { businessId: true } });
    expect(rows.map((r) => r.businessId)).toEqual(["black-box-files", "cartoon-content", null, null]);

    const e = await loadEconomics(NOW, 8);
    const by = Object.fromEntries(e.businesses.map((b) => [b.id, b]));
    expect(by["black-box-files"].totals.costs).toBe(30);
    expect(by["black-box-files"].weeks.find((w) => w.week === "2026-W50")!.costs.imagine).toBe(30);
    expect(by["cartoon-content"].totals.costs).toBe(4);
    expect(by.algemeen.totals.costs).toBe(3);
  });

  it("a business's first recorded cost also counts when it came from a company-wide agent (how long it has been running)", async () => {
    // What If has no liveSince: first money 20 Nov is under 30 days before NOW, so it is an investment, not a stop candidate.
    for (const d of ["2026-11-20", "2026-11-25", "2026-12-02", "2026-12-09"]) {
      await db.cost.create({ data: { agentId: "marketing", businessId: "whatif", category: "claude_api", amountCents: 50, currency: "EUR", occurredAt: new Date(`${d}T12:00:00Z`) } });
    }
    const e = await loadEconomics(NOW, 8);
    const w = e.businesses.find((b) => b.id === "whatif")!;
    expect(w.last4.costs).toBe(200);
    expect(w.verdict).toBe("investering");
    expect(w.reason).toContain("Pas 23 dagen bezig");
  });

  it("the weekly task puts one line per stop candidate in the digest, once per week, and stops nothing", async () => {
    for (const d of WEDNESDAYS) await db.cost.create({ data: { agentId: "scout", businessId: "games", category: "claude_api", amountCents: 80, currency: "EUR", occurredAt: new Date(`${d}T12:00:00Z`) } });
    const enabledBefore = (await db.agent.findUnique({ where: { id: "crash-explainer" } }))!.enabled;

    const first = await weeklyEconomicsTask(NOW);
    expect(first).toMatchObject({ week: "2026-W50", stopCandidates: ["games"], queued: ["games"] });
    expect(await digestLines()).toEqual(["Stopkandidaat: Browsergames (CrazyGames) kostte €3,20 in 4 weken, €0 opbrengst"]);

    // Re-run before the digest: still one line.
    expect((await weeklyEconomicsTask(NOW)).queued).toEqual([]);
    expect(await digestLines()).toHaveLength(1);

    // The digest went out (queue emptied); a later re-run the same week adds nothing to the evening digest.
    await db.setting.deleteMany({ where: { key: { startsWith: "tg.dig." } } });
    await weeklyEconomicsTask(new Date("2026-12-14T15:00:00Z"));
    expect(await digestLines()).toEqual([]);

    // Next Monday it is a new week and the line comes back.
    await db.cost.create({ data: { agentId: "scout", businessId: "games", category: "claude_api", amountCents: 80, currency: "EUR", occurredAt: new Date("2026-12-16T12:00:00Z") } });
    expect((await weeklyEconomicsTask(new Date("2026-12-21T07:40:00Z"))).week).toBe("2026-W51");
    expect(await digestLines()).toHaveLength(1);

    expect((await db.agent.findUnique({ where: { id: "crash-explainer" } }))!.enabled).toBe(enabledBefore);
  });

  it("the dashboard page shows the table in Dutch, from the server's report, without undefined or NaN", async () => {
    for (const d of WEDNESDAYS) await db.cost.create({ data: { agentId: "scout", businessId: "games", category: "claude_api", amountCents: 80, currency: "EUR", occurredAt: new Date(`${d}T12:00:00Z`) } });
    await db.sale.create({ data: { agentId: "etsy-pod", source: "etsy", externalId: "r2", amountCents: 2500, currency: "EUR", occurredAt: new Date("2026-12-10T12:00:00Z") } });
    const report = JSON.parse(JSON.stringify(await loadEconomics(NOW, 8)));
    class FakeNode {
      children: FakeNode[] = [];
      className = "";
      constructor(public tag: string, public text = "") {}
      append(...xs: FakeNode[]) { this.children.push(...xs); }
      setAttribute() {}
      addEventListener() {}
      get textContent(): string { return this.text + this.children.map((c) => c.textContent).join(" "); }
    }
    const g = globalThis as Record<string, unknown>;
    g.Node = FakeNode;
    g.document = { createElement: (t: string) => new FakeNode(t), createTextNode: (t: string) => new FakeNode("#text", t) };
    try {
      // @ts-expect-error plain ES module without types
      const { economicsView } = await import("../src/dashboard/js/economics.js");
      const text = (economicsView(report) as FakeNode[]).map((n) => n.textContent).join(" ");
      expect(text).toContain("Stopkandidaat");
      expect(text).toContain("Browsergames (CrazyGames)");
      expect(text).toContain("Verdient");
      expect(text).toContain("Claude API");
      expect(text).toContain("wk 50");
      expect(text).not.toMatch(/undefined|NaN/);
    } finally {
      delete g.Node;
      delete g.document;
    }
  });

  it("is scheduled on Monday 08:40, before the 08:45 morning digest, with a handler", () => {
    const s = SCHEDULE.find((x) => x.type === "economics_weekly")!;
    expect(s).toMatchObject({ cron: "40 8 * * 1", agentId: "ceo" });
    expect(agents.get("ceo")!.handlers.economics_weekly).toBeTypeOf("function");
  });
});
