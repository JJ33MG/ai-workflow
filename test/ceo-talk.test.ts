// Praat met de CEO (Jarne, 22 Dec): the pure rules. The streamed text never shows the plan block (not even half a
// marker); a broken plan block keeps the answer; reserved actions (money, stopping a business, real investing, the ads
// budget) are only advice whatever the model says; only allowed chatTasks run; a loop test needs the agent's own KPI;
// the model tier follows the daily budget; long threads fold into a summary; Claude's words reach the CEO as Claude's.
import { describe, expect, it } from "vitest";
import {
  PLAN_MARK, ceoSystemPrompt, classifyPlanItem, effortFor, formatContext, looksLikeCorrection, pickModel, planHistory, reportLine,
  reservedWhy, roamgemLines, splitReply, titleFrom, toModelMessages, visibleText, type CeoContext, type ClassifyCtx,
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

describe("RoamGem in the CEO's context (23 Dec)", () => {
  const ch = (trips: number, visits = 0, signups = 0) => ({ visits, signups, trips, purchases: 0, revenueCents: 0 });
  const stats = {
    generatedAt: "2026-12-23T17:10:00Z", users: { total: 7, last7d: 3 }, trips: { total: 64, last7d: 41 }, plus: 1,
    affiliateClicks: { last7d: 2, byPartner: {} }, community: { pending: 0, approved: 3 }, ownTraffic: { trips7d: 34, visits7d: 80 },
    people: { counts: { real: 1, team: 2, test: 4 }, list: [{ since: "2026-12-21", kind: "real" }, { since: "2026-12-20", kind: "test" }, { since: "2026-12-19", kind: "test", plus: true }, { since: "2026-12-10", kind: "test" }, { since: "2026-12-01", kind: "test" }, { since: "2026-11-20", kind: "team" }, { since: "2026-11-20", kind: "team" }] },
    channels: { last7d: { direct: ch(7, 20), facebook: ch(2, 30, 1), unknown: ch(32, 40) }, last30d: { direct: ch(9, 25), facebook: ch(2, 30, 1), unknown: ch(53, 60) },
      campaigns30d: [{ source: "facebook", medium: "paid", campaign: "roamgem-test-jan", content: "app-garda-b", ...ch(2, 30, 1) }] },
  };
  const NOW = new Date("2026-12-23T17:47:00Z");
  it("says plainly whether the Meta test runs, and gives real trips per channel without unknown or own traffic", () => {
    const ads = { status: "ok", checkedAt: "2026-12-23T17:32:00Z", settings: { dailyEur: 8, days: 21 }, totalBudgetEur: 168, day: 2, spendEur: 9.5, todayEur: 2, impressions: 1800,
      linkClicks: 40, ctrPct: 2.22, cpcEur: 0.24, costPerTripEur: 4.75, results: { visits: 30, trips: 2, signups: 1, purchases: 0, revenueCents: 0 },
      ads: [{ name: "app-garda-b", spendEur: 5, impressions: 900, linkClicks: 25, ctrPct: 2.8, trips: 2, signups: 1, status: "ACTIVE" }, { name: "tolls-croatia-b", spendEur: 4.5, impressions: 900, linkClicks: 15, ctrPct: 1.7, trips: 0, signups: 0, status: "PAUSED" }],
      findings: [{ action: "Pauzeer tolls-croatia-b: €15 zonder trip" }] };
    const lines = roamgemLines(stats, ads, "active", NOW);
    const all = lines.join("\n");
    expect(lines[0]).toMatch(/^Reclametest Meta: AAN \(campagne loopt\); cijfers van Meta gelezen 23 dec\.?,? 18:32\. Dag 2 van 21, €8\/dag\.$/);
    expect(all).toContain("€9,50 uitgegeven van €168,00 (vandaag €2,00), 1800 vertoningen, 40 linkkliks, CTR 2,22%");
    expect(all).toContain("Advertentie tolls-croatia-b [PAUSED]");
    expect(all).toContain("Stopregel van de reclamewachter: Pauzeer tolls-croatia-b");
    expect(all).toContain("9 trips deze week, 11 in 30 dagen, waarvan 2 via betaalde reclame (1 accounts); 1 echte gebruikers");
    expect(all).toContain("Per kanaal, 7 dagen: direct 7 trips/20 bezoeken, facebook 2 trips/30 bezoeken/1 accounts.");
    expect(all).not.toContain("unknown");
    expect(all).toContain("32 trips zonder bron (oude eigen tests), 34 trips van onze eigen scripts, 2 team- en 4 testaccounts");
  });
  it("says the test has not started, or is waiting on Meta, instead of staying silent", () => {
    const waiting = { status: "waiting", waitingFor: ["Meta Pixel"], day: null, spendEur: 0, impressions: 0, linkClicks: 0, ctrPct: null, cpcEur: null, costPerTripEur: null };
    expect(roamgemLines(null, waiting, null, NOW)).toEqual([
      "Reclametest Meta: niet gestart; wacht op Meta Pixel. Dag - van 21, €8/dag.",
      "RoamGem-cijfers: nog niet opgehaald (ROUTIFY_URL/ROUTIFY_STATS_TOKEN of eerste sync ontbreekt).",
    ]);
    expect(roamgemLines(stats, { ...waiting, status: "ok", spendEur: 30 }, "paused", NOW)[0]).toMatch(/^Reclametest Meta: GEPAUZEERD/);
  });
  it("puts RoamGem and the Brain's own state into the prompt, with their source", () => {
    const text = formatContext({ now: "nu", businesses: [], money: null, todos: [], improve: [], experiments: [], lessons: [], werklijst: [], calendar: [], overleg: [], rules: [], earlier: [], openPlan: [], agents: [], waitingOnJarne: 0,
      roamgem: roamgemLines(stats, null, null, NOW), health: { headline: "Draait, met waarschuwingen", problems: ["mail-agent send (wacht op Jarne): bounce"], approvals: ["Video RoamGem 44"] } });
    expect(text).toContain("## RoamGem: reclametest en echte bezoekers (bron: RoamGem-pagina, /api/stats en Meta Ads)");
    expect(text).toContain("- Per kanaal, 7 dagen: direct 7 trips");
    expect(text).toContain("- wacht op Jarne: Video RoamGem 44");
  });
});

describe("dashboard page helpers", async () => {
  const { splitLines, ownerLabel, frameBatcher, nearBottom, afterCut, failText } = await import("../src/dashboard/js/ceoTalk.js");
  it("splits a line that arrives in many small chunks, also with a multi-byte character cut in two", () => {
    const enc = new TextEncoder().encode('{"type":"delta","text":"één € later"}\n{"type":"done"}\n');
    const dec = new TextDecoder();
    let buf = "";
    const got: unknown[] = [];
    for (let i = 0; i < enc.length; i += 3) {
      buf += dec.decode(enc.slice(i, i + 3), { stream: true });
      const { events, rest } = splitLines(buf);
      buf = rest;
      got.push(...events);
    }
    expect(got).toEqual([{ type: "delta", text: "één € later" }, { type: "done" }]);
    expect(buf).toBe("");
  });
  it("paints the streamed answer at most once per frame, and at once on flush", () => {
    const painted: string[] = [];
    const frames: (() => void)[] = [];
    const b = frameBatcher((t: string) => painted.push(t), (fn: () => void) => frames.push(fn));
    b.push("a"); b.push("ab"); b.push("abc");
    expect(frames).toHaveLength(1);
    expect(painted).toEqual([]);
    frames.shift()!();
    expect(painted).toEqual(["abc"]);
    b.push("abcd");
    b.flush();
    expect(painted).toEqual(["abc", "abcd"]);
    frames.shift()!(); // the scheduled frame after a flush paints nothing twice
    expect(painted).toEqual(["abc", "abcd"]);
  });
  it("follows the answer only while Jarne is at the bottom", () => {
    expect(nearBottom({ scrollHeight: 2000, scrollTop: 1500, clientHeight: 450 })).toBe(true);
    expect(nearBottom({ scrollHeight: 2000, scrollTop: 600, clientHeight: 450 })).toBe(false);
  });
  it("after a lost connection tells answered, still answering, lost and never arrived apart", () => {
    const q = "Hoe gaat het?";
    const base = [{ author: "ceo", text: "oud" }, { author: "jarne", text: q }];
    expect(afterCut({ messages: [...base, { author: "ceo", text: "goed" }] }, q)).toBe("answered");
    expect(afterCut({ messages: [...base, { author: "system", text: "budget op" }] }, q)).toBe("answered");
    expect(afterCut({ messages: base, answering: true }, q)).toBe("waiting");
    expect(afterCut({ messages: base, answering: false }, q)).toBe("lost");
    expect(afterCut({ messages: [{ author: "ceo", text: "oud" }] }, q)).toBe("unsent");
    expect(afterCut(null, q)).toBe("unsent");
  });
  it("never shows a proxy's HTML error page as the reason", () => {
    expect(failText(502, {})).toMatch(/even niet bereikbaar \(502\)/);
    expect(failText(400, { error: "Gesprek niet gevonden" })).toBe("Gesprek niet gevonden");
    expect(failText(500, {})).toBe("Verzoek mislukt (500)");
  });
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
