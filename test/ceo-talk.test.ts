// Praat met de CEO (Jarne, 22 Dec): the pure rules. The streamed text never shows the plan block (not even half a
// marker); a broken plan block keeps the answer; reserved actions (money, stopping a business, real investing, the ads
// budget) are only advice whatever the model says; only allowed chatTasks run; a loop test needs the agent's own KPI;
// the model tier follows the daily budget; long threads fold into a summary; Claude's words reach the CEO as Claude's.
import { describe, expect, it } from "vitest";
import {
  PLAN_MARK, ceoSystemPrompt, classifyPlanItem, effortFor, formatContext, looksLikeCorrection, pickModel, planHistory, reportLine,
  reservedWhy, splitReply, titleFrom, toModelMessages, visibleText, type CeoContext, type ClassifyCtx,
} from "../src/lib/ceoTalk.js";

const ctx: ClassifyCtx = {
  startable: new Set(["marketing:marketing_review", "scout:think_about", "copytrade:live_request"]),
  agents: new Set(["marketing", "scout", "copytrade", "mkt-roadgem", "crash-explainer"]),
  loopKpis: new Map([["mkt-roadgem", ["visits", "trips"]]]),
  today: "2026-12-22",
};
const item = (o: Partial<{ owner: string; kind: string; title: string; what: string; due: string | null; metric: string | null; task: string | null }>) =>
  ({ owner: "marketing", kind: "taak", title: "Bekijk de cijfers", what: "", due: null, metric: null, task: null, ...o });

describe("streaming protocol", () => {
  it("shows only the answer, never the plan block or half a marker", () => {
    expect(visibleText("Hallo Jarne")).toBe("Hallo Jarne");
    expect(visibleText("Goed plan.\n@@PL")).toBe("Goed plan.\n");
    expect(visibleText("Goed plan.\n@")).toBe("Goed plan.\n");
    expect(visibleText(`Goed plan.\n${PLAN_MARK}\n{"plan":[]}`)).toBe("Goed plan.");
  });
  it("splits a finished reply into answer and a validated plan", () => {
    const r = splitReply(`Doen.\n${PLAN_MARK}\n\`\`\`json\n{"sources":[{"label":"omzet","from":"Overzicht"}],"plan":[{"owner":"scout","kind":"taak","title":"Denk na","what":"x","task":"think_about"}],"regel":{"rule":"Altijd eerst X","quote":"nee, eerst X"}}\n\`\`\``);
    expect(r.answer).toBe("Doen.");
    expect(r.extra.plan).toHaveLength(1);
    expect(r.extra.sources[0].from).toBe("Overzicht");
    expect(r.extra.regel?.rule).toBe("Altijd eerst X");
    expect(r.problem).toBeNull();
  });
  it("keeps the answer when the block is broken", () => {
    const r = splitReply(`Mijn mening.\n${PLAN_MARK}\n{"plan": [ {`);
    expect(r.answer).toBe("Mijn mening.");
    expect(r.extra.plan).toEqual([]);
    expect(r.problem).toBeTruthy();
    expect(splitReply("Zonder plan").extra.plan).toEqual([]);
  });
});

describe("plan items: what may run", () => {
  it("runs an allowed chatTask", () => {
    const p = classifyPlanItem(item({ task: "marketing_review" }), ctx);
    expect(p).toMatchObject({ kind: "taak", status: "voorstel", owner: "marketing" });
  });
  it("never runs a job outside chatTasks or an unsafe one, even if listed", () => {
    expect(classifyPlanItem(item({ task: "post_now" }), ctx).status).toBe("advies");
    expect(classifyPlanItem(item({ owner: "copytrade", task: "live_request", title: "Vraag live aan" }), ctx).status).toBe("advies");
  });
  it("keeps reserved actions as advice whatever kind the model chose", () => {
    for (const title of ["Stop het bedrijf Black Box", "Zet het advertentiebudget op €15 per dag", "Koop voor €2.000 aan ETF's met echt geld", "Abonnement op Ahrefs kopen", "Pauzeer het kanaal The Sticks"]) {
      const p = classifyPlanItem(item({ kind: "werklijst", owner: "claude", title }), ctx);
      expect(p.status, title).toBe("advies");
      expect(p.kind).toBe("advies");
    }
    expect(reservedWhy("Schrijf 5 nieuwe hooks voor What If")).toBeNull();
  });
  it("an experiment needs one of the agent's own KPIs, else it becomes Claude's work", () => {
    expect(classifyPlanItem(item({ owner: "mkt-roadgem", kind: "experiment", metric: "trips", title: "Nieuwe tekst boven de planner" }), ctx)).toMatchObject({ kind: "experiment", status: "voorstel" });
    expect(classifyPlanItem(item({ owner: "mkt-roadgem", kind: "experiment", metric: "omzet", title: "Test" }), ctx)).toMatchObject({ kind: "werklijst", owner: "claude" });
  });
  it("calendar needs a real future date; werklijst and claude stay with Claude; jarne gets no button", () => {
    expect(classifyPlanItem(item({ kind: "kalender", due: "2027-01-15", title: "Beslis over mailboxen" }), ctx)).toMatchObject({ kind: "kalender", due: "2027-01-15", status: "voorstel" });
    expect(classifyPlanItem(item({ kind: "kalender", due: "2020-01-01", title: "Oud" }), ctx).kind).toBe("werklijst");
    expect(classifyPlanItem(item({ owner: "Claude", kind: "werklijst", title: "Bouw een A/B-test" }), ctx)).toMatchObject({ owner: "claude", status: "voorstel" });
    expect(classifyPlanItem(item({ owner: "jarne", kind: "werklijst", title: "Bel de boekhouder" }), ctx).status).toBe("advies");
    expect(classifyPlanItem(item({ owner: "bestaat-niet", kind: "overleg", title: "Vraag" }), ctx).status).toBe("advies");
  });
});

describe("model, effort, history", () => {
  it("uses the top model while the budget allows, then mid, then none", () => {
    const m = { capCents: 500, top: "opus", mid: "sonnet" };
    expect(pickModel({ ...m, spentCents: 100 })).toEqual({ model: "opus", tier: "top" });
    expect(pickModel({ ...m, spentCents: 350 })).toEqual({ model: "sonnet", tier: "mid" });
    expect(pickModel({ ...m, spentCents: 460 })).toBeNull();
  });
  it("is quick by default and deep when asked", () => {
    expect(effortFor("Hoe gaat het met RoamGem?")).toBe("low");
    expect(effortFor("Denk goed na over de strategie voor Q1")).toBe("high");
  });
  it("folds old turns only when the thread is long", () => {
    const msgs = Array.from({ length: 25 }, (_, i) => ({ author: i % 2 ? "ceo" : "jarne", text: `m${i}` }));
    const r = planHistory(msgs, 0);
    expect(r.fold).toHaveLength(13);
    expect(r.recent).toHaveLength(12);
    expect(r.recent[11].text).toBe("m24");
    expect(planHistory(msgs.slice(0, 10), 0).fold).toHaveLength(0);
    expect(planHistory(msgs, 13).fold).toHaveLength(0);
  });
  it("builds alternating messages, Claude marked as Claude, starting and ending with the user side", () => {
    const m = toModelMessages("Eerder: besloten X.", [
      { author: "ceo", text: "Dag Jarne" }, { author: "jarne", text: "Hoi" }, { author: "claude", text: "Ik heb de cijfers nagekeken" }, { author: "ceo", text: "Eens met Claude" }, { author: "jarne", text: "En nu?" },
    ]);
    expect(m[0].role).toBe("user");
    expect(String(m[0].content)).toContain("Samenvatting");
    expect(m.at(-1)).toEqual({ role: "user", content: "En nu?" });
    expect(m.map((x) => x.role)).toEqual(["user", "assistant", "user", "assistant", "user"]);
    expect(String(m[2].content)).toContain("[Claude (de bouwer) schreef in dit gesprek]: Ik heb de cijfers nagekeken");
  });
});

describe("context and persona", () => {
  const c: CeoContext = {
    now: "maandag 22 december 2026 om 21:00",
    businesses: [{ name: "Crash Explainer", state: "Draait", detail: "20 mails per dag", revenueMonthCents: 0, costsMonthCents: 1234, salesMonth: 0, openProblems: 1 }],
    money: { revenueMonthCents: 1500, costsMonthCents: 9000, profitMonthCents: -7500 },
    todos: [{ title: "Zet het IČO op de juridische pagina", priority: "dringend", business: "RoamGem" }],
    improve: [], experiments: [{ agent: "What If-coach", title: "Upload om 17:00", metric: "views", until: "2027-01-05" }],
    lessons: [], werklijst: ["Rustige belegger: concreet portefeuilleplan"], calendar: [{ date: "2027-01-15", business: "crash-explainer", text: "Beslis over extra mailboxen" }],
    overleg: [], rules: [{ date: "2026-12-22", source: "claude.md", quote: "Paid ads only after RoamGem is really live" }],
    earlier: [{ title: "Black Box", summary: "Nieuw thema gezocht" }], openPlan: [], agents: [{ id: "scout", name: "Scout", jobs: ["think_about"], loopKpis: [] }], waitingOnJarne: 2,
  };
  it("names the source of every section and gives the numbers in euro", () => {
    const t = formatContext(c);
    expect(t).toContain("(bron: Overzicht/dashboard, deze maand)");
    expect(t).toContain("Crash Explainer: Draait. 20 mails per dag. Omzet €0,00, kosten €12,34, 0 verkopen, 1 problemen");
    expect(t).toContain("winst €-75,00");
    expect(t).toContain("[dringend] RoamGem: Zet het IČO");
    expect(t).toContain("2027-01-15 crash-explainer: Beslis over extra mailboxen");
    expect(t).toContain("## Verbeterlijst, open (bron: Verbeterlijst)\n- (niets)");
    expect(t).toContain("scout (Scout): jobs think_about");
  });
  it("speaks Dutch as a co-founder with an opinion, humour in moderation, and the plan protocol", () => {
    const s = ceoSystemPrompt("CTX", { today: "2026-12-22", correctionHint: true });
    expect(s).toMatch(/medeoprichter/);
    expect(s).toMatch(/droge grap/);
    expect(s).toMatch(/nooit bij slecht nieuws/);
    expect(s).toMatch(/oneens/);
    expect(s).toContain(PLAN_MARK);
    expect(s).toMatch(/lijkt een correctie/);
    expect(s).toMatch(/Claude \(de bouwer/);
    expect(s.endsWith("CTX")).toBe(true);
  });
  it("recognises corrections and writes short titles and reports", () => {
    expect(looksLikeCorrection("Nee, het moet zo: eerst de video tonen")).toBe(true);
    expect(looksLikeCorrection("Voortaan altijd in het Nederlands")).toBe(true);
    expect(looksLikeCorrection("Hoe staat RoamGem ervoor?")).toBe(false);
    expect(titleFrom("Wat doen we\nmet Black Box?")).toBe("Wat doen we met Black Box?");
    expect(reportLine({ owner: "claude", title: "Bouw X", status: "klaar", note: "commit abc" })).toBe('✅ Claude: "Bouw X" is klaar (commit abc).');
  });
});

describe("dashboard page helpers", async () => {
  const { splitLines, ownerLabel } = await import("../src/dashboard/js/ceoTalk.js");
  it("splits streamed NDJSON into whole events and keeps the unfinished rest", () => {
    const a = splitLines('{"type":"start"}\n{"type":"delta","text":"Ha"}\n{"type":"del');
    expect(a.events).toEqual([{ type: "start" }, { type: "delta", text: "Ha" }]);
    expect(a.rest).toBe('{"type":"del');
    expect(splitLines(`${a.rest}ta","text":"llo"}\n`).events).toEqual([{ type: "delta", text: "llo" }]);
    expect(splitLines("kapot\n\n").events).toEqual([]);
  });
  it("names Claude and Jarne plainly", () => {
    expect(ownerLabel("claude")).toBe("Claude");
    expect(ownerLabel("jarne")).toBe("Jij");
    expect(ownerLabel("mkt-roadgem")).toBe("mkt-roadgem");
  });
});
