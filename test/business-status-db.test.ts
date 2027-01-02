// Jarne, 15 Dec (pitch "Opruimen"): stopped and parked businesses with the database. Their agents are paused at every
// start (a restart cannot bring them back), their open tasks closed without running, chat cannot start them, the
// dashboard shows them apart with the reason, and the economics and the briefing stop nagging. History stays.
import { beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const log = { info: async () => {}, warn: async () => {}, error: async () => {} };

describe.skipIf(!url)("stopped and parked businesses (database)", async () => {
  const { db } = await import("../src/db.js");
  const { agents, syncAgents } = await import("../src/agents/index.js");
  const { enqueue, runPendingTasks } = await import("../src/lib/tasks.js");
  type Def = NonNullable<ReturnType<typeof agents.get>>;

  beforeEach(async () => {
    for (const t of ["task", "log", "sale", "cost", "approval", "chatMessage", "marketingPlay"] as const) {
      await (db[t] as { deleteMany: () => Promise<unknown> }).deleteMany();
    }
    await db.setting.deleteMany({ where: { OR: [{ key: { startsWith: "tg." } }, { key: "economics.weekly" }, { key: "plan.status" }, { key: "autonomy" }] } });
    await syncAgents();
    await db.agent.updateMany({ data: { enabled: true } }); // as a pause/resume tap or an old row could leave them
  });

  it("pauses the shop's and the books' agents at every start, idempotently, and leaves the rest running", async () => {
    await syncAgents();
    const rows = Object.fromEntries((await db.agent.findMany()).map((a) => [a.id, a.enabled]));
    expect(rows).toMatchObject({ "etsy-pod": false, clipping: false, "etsy-digital": false, "kdp-coloring": false, copytrade: false, learner: false, swing: false });
    for (const id of ["invest", "marketing", "routify", "ceo", "scout", "debug"]) expect(rows[id], id).toBe(true);
    const { pauseInactiveAgents } = await import("../src/lib/businessGate.js");
    expect(await pauseInactiveAgents(agents)).toEqual({ paused: [], dismissed: 0 });
  });

  it("closes open tasks that may no longer run, but keeps the order handling and every other business's work", async () => {
    await db.agent.updateMany({ data: { enabled: true } });
    const mk = (agentId: string, type: string, status = "pending") => db.task.create({ data: { agentId, type, status } });
    const gone = [await mk("etsy-pod", "create_listings"), await mk("kdp-coloring", "create_book", "escalated"), await mk("marketing", "meta_posts", "failed"), await mk("etsy-digital", "create_digital")];
    const kept = [await mk("etsy-pod", "sync_sales"), await mk("marketing", "youtube_sync"), await mk("invest", "radar_scan"), await mk("etsy-pod", "maintenance", "done")];
    await syncAgents();
    for (const t of gone) expect((await db.task.findUniqueOrThrow({ where: { id: t.id } })).status, t.type).toBe("dismissed");
    expect((await db.task.findMany({ where: { id: { in: kept.map((t) => t.id) } } })).map((t) => t.status).sort()).toEqual(["done", "pending", "pending", "pending"]);
    expect(await db.task.count()).toBe(8); // nothing deleted
  });

  it("the worker closes a stray task of a stopped business without running it, and still runs an order sync", async () => {
    const ran: string[] = [];
    const spy = (agentId: string, types: string[]) => ({
      ...(agents.get(agentId) as Def),
      handlers: Object.fromEntries(types.map((t) => [t, async () => { ran.push(`${agentId}:${t}`); return "ok"; }])),
    });
    const map = new Map(agents);
    map.set("etsy-pod", spy("etsy-pod", ["maintenance", "sync_sales"]));
    map.set("marketing", spy("marketing", ["meta_posts", "youtube_sync"]));
    const skipped = [await enqueue("etsy-pod", "maintenance"), await enqueue("marketing", "meta_posts")];
    await enqueue("etsy-pod", "sync_sales");
    await enqueue("marketing", "youtube_sync");
    await runPendingTasks(map);
    expect(ran.sort()).toEqual(["etsy-pod:sync_sales", "marketing:youtube_sync"]);
    for (const t of skipped) {
      const row = await db.task.findUniqueOrThrow({ where: { id: t.id } });
      expect(row.status).toBe("done");
      expect((row.result as { skipped: string }).skipped).toMatch(/^Etsy-winkel: Gestopt sinds 15 dec/);
    }
  });

  it("chat cannot start a job of a stopped or parked business", async () => {
    const { toolsFor } = await import("../src/chat.js");
    const start = toolsFor("ceo").find((t) => t.definition.name === "start_task")!;
    expect(start.definition.description).not.toMatch(/etsy-pod:create_listings|kdp-coloring:create_book|marketing:meta_posts|etsy-digital:create_digital/);
    await expect(start.run({ agent: "etsy-pod", task: "create_listings" })).rejects.toThrow(/Not allowed/);
    await expect(start.run({ agent: "kdp-coloring", task: "create_book" })).rejects.toThrow(/Not allowed/);
    await expect(start.run({ agent: "marketing", task: "meta_posts" })).rejects.toThrow(/Not allowed/);
    await expect(start.run({ agent: "marketing", task: "marketing_review" })).resolves.toContain("Queued");
    await expect(start.run({ agent: "etsy-pod", task: "sync_sales" })).resolves.toContain("Queued");
  });

  it("the dashboard shows them apart with the reason, keeps their history, and the briefing leaves their agents out", async () => {
    const { buildDashboard } = await import("../src/dashboard.js");
    const { collectBriefingData } = await import("../src/agents/ceo.js");
    await db.sale.create({ data: { agentId: "etsy-pod", source: "etsy", externalId: "h1", amountCents: 1799, currency: "EUR", occurredAt: new Date() } });
    const d = await buildDashboard();
    const by = Object.fromEntries(d.businesses.map((b) => [b.id, b]));
    expect(by["etsy-pod"]).toMatchObject({ stage: "stopped", status: "stopped", statusSince: "2026-12-15", revenueMonth: 1799 });
    expect(by["etsy-pod"].statusLine).toMatch(/^Gestopt sinds 15 dec: Jarne 15 dec: /);
    expect(by["kdp-coloring"]).toMatchObject({ stage: "parked", status: "parked" });
    expect(by.dropshipping.stage).toBe("stopped");
    expect(by.ebay.stage).toBe("stopped");
    expect(by.roadgem.stage).not.toMatch(/stopped|parked/);
    const etsyAgent = d.agents.find((a) => a.id === "etsy-pod")!;
    expect(etsyAgent).toMatchObject({ health: "paused", severity: "off" });
    expect(etsyAgent.reason).toMatch(/^Etsy-winkel: Gestopt/);
    expect(d.brain.nodes.find((n) => n.id === "biz:etsy-pod")!.status).toMatchObject({ state: "off", label: "Gestopt" });
    expect(d.brain.nodes.find((n) => n.id === "biz:kdp-coloring")!.status).toMatchObject({ state: "parked", label: "Geparkeerd" });
    // Jarne's open shop steps are no longer to do; finished ones stay finished.
    const plan = Object.fromEntries(d.plan.map((p) => [p.id, p.status]));
    // 31 Dec: the plan no longer holds steps of stopped businesses
    expect(plan).toMatchObject({ core: "done", "rg-first": "doing" });
    expect(plan["etsy-sale"]).toBeUndefined();
    expect(d.routify.items.find((i) => i.id === "j-etsyads")!.stopped).toMatch(/^Gestopt sinds 15 dec/);
    expect(d.routify.items.filter((i) => i.business === "roamgem").every((i) => !i.stopped)).toBe(true);

    const brief = await collectBriefingData();
    const ids = brief.agents.map((a) => a.id);
    expect(ids).not.toContain("etsy-pod");
    expect(ids).not.toContain("kdp-coloring");
    expect(ids).not.toContain("learner"); // parked with the copytrader (Jarne 22 dec)
    expect(ids).toContain("belegger");
    // The copytrader shows as parked everywhere, with Jarne's reason (22 dec), and its open to-do is no longer to do.
    expect(by["copy-trade"]).toMatchObject({ stage: "parked", status: "parked", statusSince: "2026-12-22" });
    expect(by["copy-trade"].statusLine).toMatch(/^Geparkeerd sinds 22 dec: Jarne 22 dec: geparkeerd als geldbeheerder/);
    expect(d.brain.nodes.find((n) => n.id === "biz:copy-trade")!.status).toMatchObject({ state: "parked", label: "Geparkeerd" });
    expect(d.routify.items.find((i) => i.id === "j-copytrade")!.stopped).toMatch(/^Geparkeerd sinds 22 dec/);
  });

  it("economics keep the numbers of a stopped business but never make it a stop candidate in the digest", async () => {
    const { loadEconomics, weeklyEconomicsTask } = await import("../src/lib/economics.js");
    const NOW = new Date("2026-12-14T07:40:00Z");
    for (const d of ["2026-11-11", "2026-11-18", "2026-11-25", "2026-12-02", "2026-12-09"]) {
      await db.cost.create({ data: { agentId: "etsy-pod", category: "claude_api", amountCents: 60, currency: "EUR", occurredAt: new Date(`${d}T12:00:00Z`) } });
      await db.cost.create({ data: { agentId: "scout", businessId: "games", category: "claude_api", amountCents: 60, currency: "EUR", occurredAt: new Date(`${d}T12:00:00Z`) } });
    }
    const e = await loadEconomics(NOW, 4);
    const by = Object.fromEntries(e.businesses.map((b) => [b.id, b]));
    expect(by["etsy-pod"]).toMatchObject({ verdict: "gestopt", last4: { costs: 240 } });
    expect(by.games.verdict).toBe("stopkandidaat");
    const r = await weeklyEconomicsTask(NOW);
    expect(r.stopCandidates).toEqual(["games"]);
    const lines = (await db.setting.findMany({ where: { key: { startsWith: "tg.dig." } } })).map((s) => JSON.stringify(s.value));
    expect(lines.some((l) => l.includes("Etsy"))).toBe(false);
  });

  it("nothing of the shop goes online by itself any more, and its marketing plays stop", async () => {
    const { isAuto } = await import("../src/lib/autonomy.js");
    expect(await isAuto("etsy-pod", "instagram")).toBe(false);
    expect(await isAuto("routify", "instagram")).toBe(true);
    const play = await db.marketingPlay.create({
      data: { businessId: "etsy-pod", tactic: "etsy_niche_focus", title: "Meer verpleegkunde", why: "x", status: "proposed", input: { niches: ["nurses"] } },
    });
    const r = await agents.get("marketing")!.handlers.run_play({ playId: play.id }, { log });
    expect(r).toMatchObject({ skipped: expect.stringMatching(/^Gestopt sinds 15 dec/) });
    expect((await db.marketingPlay.findUniqueOrThrow({ where: { id: play.id } })).status).toBe("skipped");
    const running = await db.marketingPlay.create({
      data: { businessId: "etsy-pod", tactic: "etsy_seo_refresh", title: "SEO", why: "x", status: "running", startedAt: new Date("2026-11-01"), baseline: { target: [], control: [], previous: [] } },
    });
    expect(await agents.get("marketing")!.handlers.measure_plays({}, { log })).toEqual({ measured: 0 });
    expect((await db.marketingPlay.findUniqueOrThrow({ where: { id: running.id } })).status).toBe("running");
  });
});
