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

  it("serves the page API and streams NDJSON", async () => {
    const app = express();
    app.use(express.json());
    ceoTalkRoutes(app, (_q, _s, next) => next());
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
      const res = await fetch(`${base}/api/ceo/threads/${t.id}/messages`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: "Hoi" }) });
      expect(res.headers.get("content-type")).toMatch(/ndjson/);
      const lines = (await res.text()).trim().split("\n").map((l) => JSON.parse(l));
      expect(lines[0].type).toBe("start");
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
