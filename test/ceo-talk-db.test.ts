// Praat met de CEO (Jarne, 22 Dec) against a real PostgreSQL (skipped without TEST_DATABASE_URL), with the model faked:
// a thread is created, named from Jarne's first words, renamed; the answer streams in pieces without the plan block; the
// plan items are stored (allowed job, calendar point, work for Claude, reserved advice) and "Verdeel" hands them out once;
// a finished job and Claude's own item report back in the thread; a correction becomes a rule proposal Jarne confirms;
// Claude writes in the thread without a model call and the CEO sees it as Claude's; the budget stops the top model;
// Claude's inbox; the HTTP API streams NDJSON.
import type { AddressInfo } from "node:net";
import express from "express";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("praat met de CEO (DB)", async () => {
  const { db, getSetting, setSetting } = await import("../src/db.js");
  const T = await import("../src/ceoTalk.js");
  const { PLAN_MARK } = await import("../src/lib/ceoTalk.js");
  const { ceoTalkRoutes } = await import("../src/ceoTalkRoutes.js");
  type Deps = import("../src/ceoTalk.js").CeoDeps;

  const seen: { system: string; messages: unknown[]; model?: string; effort?: string }[] = [];
  let reply = "";
  let spent = 0;
  const ctx = { now: "nu", businesses: [], money: null, todos: [], improve: [], experiments: [], lessons: [], werklijst: [], calendar: [], overleg: [], rules: [], earlier: [], openPlan: [], agents: [], waitingOnJarne: 0 };
  const deps: Deps = {
    stream: (async (o: { system: string; messages: unknown[]; model?: string; effort?: string; onText: (d: string) => void }) => {
      seen.push({ system: o.system, messages: o.messages, model: o.model, effort: o.effort });
      for (let i = 0; i < reply.length; i += 7) o.onText(reply.slice(i, i + 7));
      return { text: reply, model: o.model ?? "x", costUsdCents: 9 };
    }) as Deps["stream"],
    summarize: async () => "samenvatting",
    context: async () => ctx,
    spentCents: async () => spent,
    now: () => new Date(),
  };

  const plan = (items: unknown[], regel?: unknown) => `${PLAN_MARK}\n${JSON.stringify({ sources: [{ label: "omzet", from: "Overzicht" }], plan: items, ...(regel ? { regel } : {}) })}`;

  beforeEach(async () => {
    await db.ceoThread.deleteMany({});
    await db.ceoRule.deleteMany({});
    await db.task.deleteMany({ where: { agentId: "ceo" } });
    await db.agent.upsert({ where: { id: "ceo" }, create: { id: "ceo", name: "CEO", phase: 1 }, update: {} });
    await setSetting("calendar.entries", []);
    seen.length = 0;
    spent = 0;
  });
  afterAll(async () => {
    await db.ceoThread.deleteMany({});
    await db.ceoRule.deleteMany({});
  });

  it("streams an answer, stores the plan, hands it out once and reports back", async () => {
    const t = await T.createThread();
    reply = `Eerlijk? Ik zou eerst de briefing draaien.\n${plan([
      { owner: "ceo", kind: "taak", title: "Maak de briefing", what: "met de cijfers", task: "briefing" },
      { owner: "claude", kind: "werklijst", title: "Bouw een A/B-test voor de mail", what: "twee onderwerpregels", due: "2027-01-05", metric: "reacties per 100" },
      { owner: "crash-explainer", kind: "kalender", title: "Beslis over 2 extra mailboxen", due: "2027-01-15" },
      { owner: "claude", kind: "werklijst", title: "Koop voor €2.000 ETF's met echt geld" },
    ])}`;
    const deltas: string[] = [];
    const out = await T.talk(t.id, "Wat moeten we deze week doen?", { onDelta: (d) => deltas.push(d) }, deps);
    expect(deltas.join("")).toBe("Eerlijk? Ik zou eerst de briefing draaien.\n");
    expect(deltas.join("")).not.toContain("@@");
    expect(out.message.text).toBe("Eerlijk? Ik zou eerst de briefing draaien.");
    expect(out.message.sources).toEqual([{ label: "omzet", from: "Overzicht" }]);
    expect(out.tasks.map((x) => [x.kind, x.status])).toEqual([["taak", "voorstel"], ["werklijst", "voorstel"], ["kalender", "voorstel"], ["advies", "advies"]]);
    expect(seen[0].effort).toBe("low");
    expect((await db.ceoThread.findUnique({ where: { id: t.id } }))!.title).toBe("Wat moeten we deze week doen?");

    const done = await T.dispatchMessage(out.message.id);
    expect(done.map((x) => x.status)).toEqual(["bezig", "bezig", "klaar"]);
    const job = await db.task.findFirst({ where: { agentId: "ceo", type: "briefing" } });
    expect(job).toBeTruthy();
    expect((await getSetting<{ date: string; text: string }[]>("calendar.entries"))![0]).toMatchObject({ date: "2027-01-15" });
    // tapping again changes nothing
    expect(await T.dispatchMessage(out.message.id)).toEqual([]);
    expect(await db.task.count({ where: { agentId: "ceo", type: "briefing" } })).toBe(1);
    // the advice never runs
    const advice = out.tasks[3];
    expect((await T.dispatchTask(advice.id)).status).toBe("advies");

    await db.task.update({ where: { id: job!.id }, data: { status: "done" } });
    await T.followUp(t.id);
    await T.followUp(t.id);
    const claudeTask = done[1];
    await T.setTaskStatus(claudeTask.id, "klaar", "commit abc123");
    const view = await T.threadView(t.id);
    const reports = view!.messages.filter((m) => m.author === "system").map((m) => m.text);
    expect(reports).toHaveLength(2);
    expect(reports[0]).toMatch(/^✅ ceo: "Maak de briefing" is klaar/);
    expect(reports[1]).toContain("Claude");
    expect(reports[1]).toContain("commit abc123");
  });

  it("offers a correction as a rule, Claude reads along, the budget switches model", async () => {
    const t = await T.createThread("Video's");
    reply = `Begrepen, eerst de proefvideo.\n${plan([], { rule: "Een nieuw kanaalconcept gaat eerst als proefvideo van 30-60 s naar Jarne", quote: "nee, eerst een kleine proefvideo", section: "Black Box repurposed" })}`;
    const a = await T.talk(t.id, "Nee, het moet zo: eerst een kleine proefvideo", {}, deps);
    expect(seen[0].system).toMatch(/lijkt een correctie/);
    expect(a.rule).toMatchObject({ status: "voorstel" });
    await T.setRuleStatus(a.rule!.id, "bevestigd");

    await T.postMessage(t.id, "claude", "Ik heb de proefvideo al klaarstaan in de bibliotheek.");
    await expect(T.postMessage(t.id, "ceo", "nep")).rejects.toThrow();
    spent = 350; // 70% of the €5 cap: the mid model
    reply = "Mooi, dan kijken we die eerst.";
    await T.talk(t.id, "Wat vind jij?", {}, deps);
    const last = seen.at(-1)!;
    expect(last.model).not.toBe(seen[0].model);
    const user = JSON.stringify(last.messages);
    expect(user).toContain("[Claude (de bouwer) schreef in dit gesprek]: Ik heb de proefvideo al klaarstaan");

    spent = 480;
    const c = await T.talk(t.id, "Nog iets?", {}, deps);
    expect(c.message.author).toBe("system");
    expect(c.message.text).toMatch(/dagbudget/);

    const box = await T.inbox(new Date(Date.now() - 60_000));
    expect(box.messages.some((m) => m.author === "jarne" && m.text.includes("proefvideo"))).toBe(true);
    expect(box.rulesToAdd).toHaveLength(1);
    expect(box.messages.some((m) => m.author === "claude")).toBe(false);
  });

  it("builds the real context fresh and compact, with earlier threads and open plans", async () => {
    const t = await T.createThread("Oud gesprek");
    reply = `Plan staat.\n${plan([{ owner: "claude", kind: "werklijst", title: "Bouw de exportknop" }])}`;
    await T.talk(t.id, "Wat bouwen we?", {}, deps);
    const now = await T.createThread("Nieuw");
    const c = await T.gatherContext(now.id, "RoamGem advertenties", new Date());
    expect(c.businesses.length).toBeGreaterThan(0);
    expect(c.earlier[0]).toMatchObject({ title: "Oud gesprek", summary: "Plan staat." });
    expect(c.openPlan[0]).toMatchObject({ owner: "claude", title: "Bouw de exportknop" });
    const { formatContext } = await import("../src/lib/ceoTalk.js");
    expect(formatContext(c).length).toBeLessThan(24_000);
  }, 60_000);

  it("gives the CEO the RoamGem ads test and real visitors per channel (23 Dec)", async () => {
    const ch = (trips: number, visits = trips * 3, signups = 0) => ({ visits, signups, trips, purchases: 0, revenueCents: 0 });
    await setSetting("routify.stats", {
      generatedAt: new Date().toISOString(), users: { total: 3, last7d: 2 }, trips: { total: 50, last7d: 40 }, plus: 0,
      affiliateClicks: { last7d: 4, byPartner: {} }, community: { pending: 0, approved: 0 }, ownTraffic: { trips7d: 12, visits7d: 30 },
      people: { counts: { real: 2, team: 1, test: 0 }, list: [{ since: "2026-12-22", kind: "real" }, { since: "2026-12-21", kind: "real" }, { since: "2026-11-01", kind: "team" }] },
      channels: { last7d: { facebook: ch(5, 40, 1), google: ch(2), unknown: ch(30) }, last30d: { facebook: ch(5, 40, 1), google: ch(3), unknown: ch(60) },
        campaigns30d: [{ source: "facebook", medium: "paid", campaign: "roamgem-test-jan", content: "garda-b", ...ch(4, 35, 1) }] },
    });
    await setSetting("roamgem.ads.state", {
      checkedAt: new Date().toISOString(), status: "ok", settings: { dailyEur: 8, days: 21, start: "2026-12-22" }, totalBudgetEur: 168, day: 2,
      spendEur: 11.4, todayEur: 3.2, impressions: 2400, linkClicks: 52, ctrPct: 2.17, cpcEur: 0.22, costPerTripEur: 2.85,
      results: { visits: 35, trips: 4, signups: 1, purchases: 0, revenueCents: 0 }, adsets: [], days: [], alerted: [],
      ads: [{ id: "1", name: "app-garda-b", adsetId: "s", adsetName: "s", spendEur: 6.1, impressions: 1300, linkClicks: 30, ctrPct: 2.3, cpcEur: 0.2, costPerTripEur: 2, visits: 20, trips: 3, signups: 1, purchases: 0, revenueCents: 0, status: "ACTIVE" }],
      findings: [],
    });
    await setSetting("roamgem.ads.setup", { status: "active" });
    const t = await T.createThread("Reclame");
    // a fresh context, not the 3-minute cache of the test above
    const c = await T.gatherContext(t.id, "Hoe doen de advertenties het?", new Date(Date.now() + 10 * 60_000));
    const { formatContext } = await import("../src/lib/ceoTalk.js");
    const text = formatContext(c);
    expect(text).toContain("RoamGem: reclametest en echte bezoekers");
    expect(text).toMatch(/Reclametest Meta: AAN \(campagne loopt\).*Dag 2 van 21/);
    expect(text).toContain("€11,40 uitgegeven van €168,00");
    expect(text).toMatch(/via de reclame: 35 bezoeken, 4 trips, 1 accounts/);
    expect(text).toMatch(/Advertentie app-garda-b: €6,10, 1300 vertoningen, 30 kliks/);
    expect(text).toMatch(/Echte bezoekers.*: 7 trips deze week, 8 in 30 dagen, waarvan 4 via betaalde reclame/);
    expect(text).toContain("Per kanaal, 7 dagen: facebook 5 trips/40 bezoeken/1 accounts, google 2 trips/6 bezoeken.");
    expect(text).not.toMatch(/unknown \d+ trips/);
    expect(text).toContain("12 trips van onze eigen scripts");
    expect(text).toContain("## De Brain zelf");
  }, 60_000);

  it("never doubles a retried question, answers one at a time, and says when the plan is being written", async () => {
    const t = await T.createThread();
    reply = `Eerste.\n${plan([])}`;
    const phases: string[] = [];
    await T.talk(t.id, "Zelfde vraag", { onPhase: (p) => phases.push(p) }, deps);
    expect(phases).toEqual(["plan"]);
    // the answer got lost and Jarne asks the same again: a new answer, the question not stored twice
    await db.ceoMessage.deleteMany({ where: { threadId: t.id, author: "ceo" } });
    reply = "Tweede.";
    await T.talk(t.id, "Zelfde vraag", {}, deps);
    const msgs = await db.ceoMessage.findMany({ where: { threadId: t.id }, orderBy: { createdAt: "asc" } });
    expect(msgs.map((m) => [m.author, m.text])).toEqual([["jarne", "Zelfde vraag"], ["ceo", "Tweede."]]);
    // a second question while the first is still being answered is refused, and the view says it is answering
    let release!: () => void;
    const slow: Deps = { ...deps, stream: (async (o: { onText: (d: string) => void }) => { o.onText("Even"); await new Promise<void>((r) => { release = r; }); return { text: "Even geduld.", model: "x", costUsdCents: 1 }; }) as Deps["stream"] };
    const first = T.talk(t.id, "Lange vraag", {}, slow);
    await new Promise((r) => setTimeout(r, 200));
    expect((await T.threadView(t.id))!.answering).toBe(true);
    await expect(T.talk(t.id, "Nog iets", {}, deps)).rejects.toBeInstanceOf(T.CeoBusyError);
    release();
    await first;
    expect((await T.threadView(t.id))!.answering).toBe(false);
  });

  it("serves the page API and streams NDJSON", async () => {
    const app = express();
    app.use(express.json());
    ceoTalkRoutes(app, (_q, _s, next) => next(), { pingMs: 30 });
    // the routes use the real deps: swap the model only
    const real = { ...T.realDeps };
    Object.assign(T.realDeps, { stream: deps.stream, context: deps.context, spentCents: deps.spentCents });
    const prevKey = process.env.ANTHROPIC_API_KEY;
    process.env.ANTHROPIC_API_KEY = "test";
    const server = app.listen(0);
    try {
      const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
      const t = await (await fetch(`${base}/api/ceo/threads`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" })).json();
      await fetch(`${base}/api/ceo/threads/${t.id}/title`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: "Q1-plan" }) });
      reply = "Kort antwoord, met een knipoog.";
      // a slow first word: the stream keeps the connection alive with pings
      const fast = T.realDeps.stream;
      T.realDeps.stream = (async (o: Parameters<Deps["stream"]>[0]) => { await new Promise((r) => setTimeout(r, 120)); return fast(o); }) as Deps["stream"];
      const res = await fetch(`${base}/api/ceo/threads/${t.id}/messages`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: "Hoi" }) });
      expect(res.headers.get("content-type")).toMatch(/ndjson/);
      const lines = (await res.text()).trim().split("\n").map((l) => JSON.parse(l));
      T.realDeps.stream = fast;
      expect(res.headers.get("cache-control")).toMatch(/no-cache/);
      expect(res.headers.get("x-accel-buffering")).toBe("no");
      expect(lines.find((l) => l.type !== "ping").type).toBe("start");
      expect(lines.filter((l) => l.type === "ping").length).toBeGreaterThan(0);
      expect(lines.filter((l) => l.type === "delta").map((l) => l.text).join("")).toBe("Kort antwoord, met een knipoog.");
      expect(lines.at(-1).type).toBe("done");
      const list = await (await fetch(`${base}/api/ceo/threads`)).json();
      expect(list.threads[0]).toMatchObject({ title: "Q1-plan", messages: 2 });
      const claude = await fetch(`${base}/api/ceo/threads/${t.id}/messages`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ author: "claude", text: "Aanvulling" }) });
      expect((await claude.json()).message.author).toBe("claude");
      const box = await (await fetch(`${base}/api/ceo/inbox?since=${encodeURIComponent(new Date(Date.now() - 60_000).toISOString())}`)).json();
      expect(box.messages.length).toBeGreaterThanOrEqual(2);
      expect((await (await fetch(`${base}/api/ceo/summary`)).json()).last.title).toBe("Q1-plan");
      expect((await fetch(`${base}/api/ceo/threads/nope`)).status).toBe(400);
    } finally {
      server.close();
      Object.assign(T.realDeps, real);
      process.env.ANTHROPIC_API_KEY = prevKey;
    }
  });
});
