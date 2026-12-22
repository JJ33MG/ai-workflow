// The Verbeterlijst, pure parts (Jarne, 17 Dec: "improve yourself, don't ask"): findings from every store with numbers, a
// fix, the autonomy class and its rule, the revenue impact; dedupe, auto-close and reopen; ranking by revenue then effort;
// the auto-start plan (re-run only what passes by itself, never posting/sending/paid jobs, never a blocked agent, Jarne's
// items only once); "Wat zei Jarne al?" over the real CLAUDE.md; the night and evening slots.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SCHEDULE } from "../src/scheduler.js";
import type { Incident } from "../src/lib/opsLearning.js";
import {
  type Finding, RULES, checkFindings, crashFindings, digestLine, calibrationFindings, experimentFindings, failureFindings, ideaLabFindings, improverMetrics, kpiFindings, liveFindings,
  parseClaudeRules, parseDay, parseWerklijst, planAutoStart, precedentLine, proposalFindings, rankItems, reconcile, searchPrecedents, seoFindings, tokens,
} from "../src/lib/selfImprove.js";
import { clashes } from "./scheduleHelper.js";

const NOW = new Date("2026-12-17T04:43:00Z");
const H = 3_600_000;
const at = (h: number) => new Date(NOW.getTime() - h * H);

const ROAMGEM = { agentId: "mkt-roadgem", businessId: "roadgem", name: "RoamGem", kind: "website" as const, url: "https://roamgem.com", auditAt: "2026-12-17T01:08:00Z", queued: 2,
  summary: { checked: 25, score: 61, topIssues: [{ code: "h1-missing", count: 25 }, { code: "thin-html", count: 25 }, { code: "jsonld-missing", count: 25 }, { code: "no-money-link", count: 23 }, { code: "title-long", count: 20 }, { code: "description-long", count: 5 }] } };
const CRASH = { agentId: "mkt-crash-explainer", businessId: "crash-explainer", name: "Crash Explainer", kind: "website" as const, url: "https://crashexplainer.com", auditAt: null, queued: 0,
  summary: { checked: 1, score: 92, topIssues: [{ code: "title-long", count: 1 }], siteIssues: [{ code: "broken-links", detail: "2" }] } };
const STORE = { agentId: "mkt-apify-store", businessId: "apify-store", name: "Datawinkel", kind: "store-listing" as const, url: "https://apify.com/x", auditAt: null, queued: 0,
  summary: { checked: 2, score: 80, topIssues: [{ code: "readme-example", count: 2 }, { code: "jsonld-missing", count: 1 }] } };

describe("Verbeterlijst: findings", () => {
  it("SEO: every issue on every site and Store listing is 'zelf' (Autonomy widened, 22 Dec), with the most specific rule", () => {
    const f = seoFindings([ROAMGEM, CRASH, STORE]);
    const by = (k: string) => f.find((x) => x.key === k)!;
    expect(by("seo:mkt-roadgem:h1-missing")).toMatchObject({ autonomy: "zelf", rule: RULES.roamgemSeo, impact: "high", businessId: "roadgem" });
    expect(by("seo:mkt-roadgem:thin-html")).toMatchObject({ impact: "high", effort: 3 });
    expect(by("seo:mkt-roadgem:no-money-link").impact).toBe("high"); // bumped: it blocks buying
    expect(by("seo:mkt-roadgem:jsonld-missing").impact).toBe("medium");
    expect(by("seo:mkt-roadgem:description-long").impact).toBe("low");
    expect(by("seo:mkt-roadgem:h1-missing").problem).toContain("25 van 25");
    expect(by("seo:mkt-roadgem:h1-missing").fix).toContain("2 goedgekeurd");
    expect(by("seo:mkt-crash-explainer:title-long")).toMatchObject({ autonomy: "zelf", rule: RULES.visible });
    expect(by("seo:mkt-crash-explainer:broken-links")).toMatchObject({ autonomy: "zelf", rule: RULES.selfFix });
    expect(by("seo:mkt-apify-store:readme-example")).toMatchObject({ autonomy: "zelf", rule: RULES.visible });
    expect(by("seo:mkt-apify-store:jsonld-missing")).toMatchObject({ autonomy: "zelf", rule: RULES.visible }); // a listing is not our website, but visible
    expect(f.every((x) => x.autonomy === "zelf")).toBe(true);
    expect(seoFindings([{ ...ROAMGEM, summary: null }])).toEqual([]);
  });

  it("approved proposals without doneAt become 'zelf' items with their age; done ones do not", () => {
    const base = { agentId: "mkt-roadgem", businessId: "roadgem", business: "RoamGem", page: "https://roamgem.com/costs/a", proposed: "Amsterdam to Innsbruck by car: costs", createdAt: "2026-12-16T02:00:00Z", approvedBy: "autonomie (na controle)" };
    const f = proposalFindings([
      { ...base, id: "mkt-roadgem~1", kind: "h1", status: "approved", autonomy: "after-check", approvedAt: "2026-12-16T02:00:00Z", doneAt: null },
      { ...base, id: "mkt-roadgem~2", kind: "title", status: "approved", autonomy: "jarne", approvedAt: "2026-12-14T02:00:00Z", doneAt: null },
      { ...base, id: "mkt-roadgem~3", kind: "h1", status: "done", autonomy: "after-check", approvedAt: "2026-12-14T02:00:00Z", doneAt: "2026-12-15T00:00:00Z" },
    ], NOW);
    expect(f.map((x) => x.key)).toEqual(["proposal:mkt-roadgem~1", "proposal:mkt-roadgem~2"]);
    expect(f[0]).toMatchObject({ autonomy: "zelf", impact: "medium", effort: 1 });
    expect(f[0].problem).toContain("al 1 dag(en)");
    expect(f[1]).toMatchObject({ autonomy: "zelf", impact: "high" });
    expect(f[1].rule).toContain("Jarne keurde dit voorstel goed");
    expect(f[0].fix).toContain("/api/marketing/proposals/mkt-roadgem~1/done");
  });

  it("a paid test waiting to start is Jarne's (spending)", () => {
    const f = experimentFindings([{ id: "e1", agentId: "roamgem-growth", businessId: "roadgem", title: "TikTok ads €5/dag", status: "approved", paid: true, budgetCents: 3500, approvedAt: at(50) }, { id: "e2", agentId: "x", businessId: null, title: "y", status: "approved", paid: false, budgetCents: null, approvedAt: null }], NOW);
    expect(f).toHaveLength(1);
    expect(f[0]).toMatchObject({ autonomy: "jarne", rule: RULES.spend });
  });

  const inc = (key: string, hoursAgo: number, error: string, fixed = false): Incident => {
    const [agentId, type] = key.split(":");
    return { key, agentId, type, at: at(hoursAgo), status: fixed ? "done" : "failed", error, fixedAt: fixed ? at(hoursAgo - 1) : null, fixHours: fixed ? 1 : null, how: fixed ? "retry" : null };
  };
  const agents = { routify: { businessId: "roadgem", name: "RoamGem", active: true }, learner: { businessId: "trader", name: "Trader", active: true }, "etsy-pod": { businessId: "etsy", name: "Etsy", active: false } };

  it("repeated failures: 2+ in 7 days, transient errors marked, stopped businesses skipped, two clean runs after the last failure close it", () => {
    const incidents = [
      inc("routify:sync_stats", 30, "fetch failed: ECONNRESET"), inc("routify:sync_stats", 5, "Time-out na 15 min"),
      inc("learner:paper_exits", 20, "Time-out na 15 min", true), inc("learner:paper_exits", 10, "Time-out na 15 min"),
      inc("etsy-pod:sync_sales", 10, "Etsy 401"), inc("etsy-pod:sync_sales", 9, "Etsy 401"),
      inc("routify:video_plans", 3, "TypeError: x is undefined"), inc("routify:video_plans", 2, "TypeError: x is undefined"),
      inc("routify:old", 200, "boom"), inc("routify:old", 190, "boom"),
    ];
    const f = failureFindings({ incidents, clean: [], agents }, NOW);
    expect(f.map((x) => x.key).sort()).toEqual(["failure:learner:paper_exits", "failure:routify:sync_stats", "failure:routify:video_plans"]);
    const sync = f.find((x) => x.key === "failure:routify:sync_stats")!;
    expect(sync).toMatchObject({ autonomy: "zelf", impact: "high", businessId: "roadgem" });
    expect(sync.data).toMatchObject({ transient: true, agentId: "routify", type: "sync_stats", count: 2 });
    expect(f.find((x) => x.key === "failure:routify:video_plans")!.data).toMatchObject({ transient: false });
    expect(f.find((x) => x.key === "failure:learner:paper_exits")!.impact).toBe("low");
    const closed = failureFindings({ incidents, clean: [{ key: "routify:sync_stats", at: at(4) }, { key: "routify:sync_stats", at: at(2) }], agents }, NOW);
    expect(closed.map((x) => x.key)).not.toContain("failure:routify:sync_stats");
  });

  it("checks: warn/error only; a login or key is Jarne's, the rest 'zelf'; the live check's mismatches and a stale check", () => {
    const f = checkFindings([
      { id: "youtube", name: "YouTube", status: "error", detail: "Token verlopen: opnieuw koppelen" },
      { id: "worker", name: "Takenwachtrij", status: "warn", detail: "Een taak loopt al 2 uur" },
      { id: "db", name: "Database", status: "ok", detail: "ok" },
    ]);
    expect(f.map((x) => [x.key, x.autonomy, x.impact])).toEqual([["check:youtube", "jarne", "high"], ["check:worker", "zelf", "medium"]]);
    // 19 Dec: waiting decisions are Jarne's own approvals, already on Telegram and in the digest; no work item for them.
    expect(checkFindings([{ id: "approvals", name: "Beslissingen", status: "warn", detail: "3 beslissing(en) wachten al langer dan een dag" }])).toEqual([]);
    const l = liveFindings({ at: "2026-12-14T07:31:00Z", mismatches: ["The Sticks: live maar 7 dagen geen video"] }, NOW);
    expect(l.map((x) => x.key)).toEqual(["live:the-sticks-live-maar-7-dagen-geen-video", "live:stale"]);
    expect(l[1].data).toEqual({ rerun: { agentId: "ceo", type: "live_check" } });
    expect(liveFindings(null, NOW)).toEqual([]);
  });

  it("KPIs: only worse by 15%+ week over week; money KPIs weigh more", () => {
    const k = (key: string, label: string, changePct: number, good: boolean) => ({ agentId: "roamgem-growth", agentName: "Groei", businessId: "roadgem", key, label, better: "up" as const, last7: 10, prev7: 20, changePct, good });
    const f = kpiFindings([k("users_new_7d", "Nieuwe gebruikers", -50, false), k("evidence", "Bewijs", -20, false), k("x", "X", -10, false), k("y", "Y", 40, true)]);
    expect(f.map((x) => [x.key, x.impact])).toEqual([["kpi:roamgem-growth:users_new_7d", "high"], ["kpi:roamgem-growth:evidence", "low"]]);
    expect(f[0].problem).toContain("-50%");
  });

  it("idea lab days with 0 passing ideas; Crash Explainer paused (ban risk is the agents' own call since 22 Dec) and mails without answers, all 'zelf'", () => {
    expect(ideaLabFindings([{ day: "2026-12-17", candidates: 20, passed: 0 }, { day: "2026-12-16", candidates: 18, passed: 2 }])[0]).toMatchObject({ key: "idealab:zero-pass", autonomy: "zelf" });
    expect(ideaLabFindings([{ day: "2026-12-16", candidates: 18, passed: 2 }])).toEqual([]);
    // 19 Dec: old empty days after a fixed critic are no current problem; only when the latest lab day is empty too.
    expect(ideaLabFindings([{ day: "2026-12-16", candidates: 26, passed: 0 }, { day: "2026-12-17", candidates: 20, passed: 0 }, { day: "2026-12-19", candidates: 20, passed: 2 }])).toEqual([]);
    // The critic's weekly calibration (18 Dec): a miss is a work item for Claude (the rubric is code), not for Jarne.
    const cal = calibrationFindings({ at: "2026-12-20T04:53:00Z", ok: false, misses: ["Crash Explainer zou moeten slagen maar faalt (te lokaal)"], positives: { passed: 3, of: 4 }, negatives: { failed: 8, of: 8 } });
    expect(cal[0]).toMatchObject({ key: "idealab:calibration", source: "idealab", autonomy: "zelf", impact: "high" });
    expect(cal[0].problem).toContain("Crash Explainer zou moeten slagen");
    expect(calibrationFindings({ at: "2026-12-20T04:53:00Z", ok: true, misses: [], positives: { passed: 4, of: 4 }, negatives: { failed: 8, of: 8 } })).toEqual([]);
    expect(calibrationFindings(null)).toEqual([]);
    const base = { gateOk: true, reasons: [], paused: [], globalPause: null, sent14: 17, replies: 0, orders14: 0 };
    expect(crashFindings({ ...base })).toEqual([expect.objectContaining({ key: "crash:no-replies", autonomy: "zelf", impact: "high" })]);
    expect(crashFindings({ ...base, sent14: 5 })).toEqual([]);
    const bounce = crashFindings({ ...base, sent14: 0, gateOk: false, reasons: ["jarne@crashexplainer.com gepauzeerd: 3 bounces in 7 dagen"] });
    expect(bounce[0]).toMatchObject({ key: "crash:sending-paused", autonomy: "zelf", rule: RULES.account });
    expect(crashFindings({ ...base, sent14: 0, gateOk: false, reasons: ["geen concepten klaar"] })[0].autonomy).toBe("zelf");
    expect(crashFindings(null)).toEqual([]);
  });
});

describe("Verbeterlijst: reconcile, rank, metrics", () => {
  const f = (key: string, extra: Partial<Finding> = {}): Finding => ({ key, source: "seo", businessId: null, title: key, problem: "p", fix: "f", autonomy: "zelf", rule: "r", impact: "medium", impactWhy: "w", effort: 2, ...extra });

  it("new -> open, still there -> refreshed, done but back -> reopened, dropped stays dropped, gone -> closed", () => {
    const r = reconcile([{ key: "a", status: "open" }, { key: "b", status: "done" }, { key: "c", status: "dropped" }, { key: "d", status: "doing" }, { key: "e", status: "open" }], [f("a"), f("b"), f("c"), f("new"), f("new")]);
    expect(r.upserts.map((u) => [u.key, u.status, u.isNew, u.reopened])).toEqual([["a", "open", false, false], ["b", "open", false, true], ["c", "dropped", false, false], ["new", "open", true, false]]);
    expect(r.closed.sort()).toEqual(["d", "e"]);
  });

  it("ranks by revenue impact, then the smaller effort, then the oldest", () => {
    const i = (key: string, impact: Finding["impact"], effort: 1 | 2 | 3, h: number) => ({ key, impact, effort, firstSeen: at(h) });
    expect(rankItems([i("a", "low", 1, 1), i("b", "high", 3, 1), i("c", "high", 1, 1), i("d", "high", 1, 9), i("e", "medium", 1, 1)]).map((x) => x.key)).toEqual(["d", "c", "b", "e", "a"]);
  });

  it("scoreboard: found, fixed within 48 h, open over 7 days, open, open 'zelf', auto-started; and the digest line", () => {
    const items = [
      { status: "done" as const, firstSeen: at(30), doneAt: at(2), autonomy: "zelf" as const, autoStartedAt: at(20) },
      { status: "done" as const, firstSeen: at(100), doneAt: at(2), autonomy: "zelf" as const },
      { status: "open" as const, firstSeen: at(200), doneAt: null, autonomy: "jarne" as const },
      { status: "doing" as const, firstSeen: at(1), doneAt: null, autonomy: "zelf" as const },
    ];
    expect(improverMetrics(items, NOW)).toEqual({ items_found_7d: 3, fixed_48h_7d: 1, open_over_7d: 1, open_items: 2, open_zelf: 1, auto_started_7d: 1 });
    expect(digestLine({ solved: 3, created: 2, started: 1, open: 9, openZelf: 7, top: "RoamGem: geen h1" })).toBe("Brain verbeterde zichzelf: 3 opgelost, 2 nieuw, 1 vanzelf gestart; 9 open (7 zelf te doen). Bovenaan: RoamGem: geen h1");
  });
});

describe("Verbeterlijst: auto-start", () => {
  const ctx = (o: Partial<Parameters<typeof planAutoStart>[1]> = {}) => ({ askedJarne: false, autoStarted: false, blocked: () => null, maxAttempts: () => undefined, running: () => false, ...o });
  const item = (o: Record<string, unknown> = {}) => ({ autonomy: "zelf" as const, source: "failure" as const, status: "open" as const, data: { agentId: "routify", type: "sync_stats", transient: true }, ...o });

  it("a transient failure is re-run once; a code bug goes to the work block", () => {
    expect(planAutoStart(item(), ctx())).toEqual({ kind: "rerun", agentId: "routify", type: "sync_stats" });
    expect(planAutoStart(item(), ctx({ autoStarted: true })).kind).toBe("none");
    expect(planAutoStart(item({ data: { agentId: "routify", type: "sync_stats", transient: false } }), ctx()).kind).toBe("workblock");
    expect(planAutoStart(item({ source: "seo", data: {} }), ctx()).kind).toBe("workblock");
    expect(planAutoStart(item({ source: "live", data: { rerun: { agentId: "ceo", type: "live_check" } } }), ctx())).toEqual({ kind: "rerun", agentId: "ceo", type: "live_check" });
  });

  it("never posts, sends, uploads or pays per try; never a stopped business or paused agent; never twice at once", () => {
    for (const type of ["video_autopost", "send_tick", "youtube_upload", "clip_make_ig", "paper_order"]) expect(planAutoStart(item({ data: { agentId: "marketing", type, transient: true } }), ctx()).kind).toBe("workblock");
    expect(planAutoStart(item(), ctx({ maxAttempts: () => 1 })).kind).toBe("workblock");
    expect(planAutoStart(item(), ctx({ blocked: () => "Etsy gestopt" }))).toEqual({ kind: "none", why: "Etsy gestopt" });
    expect(planAutoStart(item(), ctx({ running: () => true })).kind).toBe("none");
    expect(planAutoStart(item({ status: "doing" }), ctx()).kind).toBe("none");
  });

  it("Jarne's items go to him once", () => {
    expect(planAutoStart(item({ autonomy: "jarne" }), ctx())).toEqual({ kind: "jarne" });
    expect(planAutoStart(item({ autonomy: "jarne" }), ctx({ askedJarne: true })).kind).toBe("none");
  });
});

describe("Wat zei Jarne al?", () => {
  const md = readFileSync("CLAUDE.md", "utf8");
  const docs = parseClaudeRules(md, NOW);

  it("parses the dated rules of the real CLAUDE.md, one doc per sentence, with the rule's name", () => {
    expect(parseDay("Jarne, 12 Dec", NOW)).toBe("2026-12-12");
    expect(parseDay("akkoord Jarne 9 dec", NOW)).toBe("2026-12-09");
    expect(parseDay("geen datum", NOW)).toBeNull();
    expect(docs.length).toBeGreaterThan(30);
    expect(docs.some((d) => d.ref === "Autonomy" && d.date === "2026-12-12")).toBe(true);
    expect(docs.some((d) => d.ref?.startsWith("Improve yourself") && d.date === "2026-12-17")).toBe(true);
    const w = parseWerklijst("- [x] Kostenpagina's live (10 dec, akkoord Jarne)\n- [ ] Wacht op Jarne: repo maken\nkop", NOW);
    expect(w).toEqual([{ source: "werklijst", date: "2026-12-10", quote: "Kostenpagina's live (10 dec, akkoord Jarne)", ref: "afgewerkt" }, { source: "werklijst", date: null, quote: "Wacht op Jarne: repo maken", ref: "open" }]);
  });

  it("splits long rules into sentence-sized passages, each with the rule's name and date, never cut", () => {
    const long = `- Rule X (Jarne, 9 Dec: "zo"): ${Array.from({ length: 12 }, (_, i) => `clause number ${i} about topic${i} with some words`).join("; ")}. Second sentence about zebras.`;
    const p = parseClaudeRules(long, NOW);
    expect(p.length).toBeGreaterThan(2);
    for (const d of p) {
      expect(d.quote.length).toBeLessThanOrEqual(400);
      expect(d.quote.endsWith("…")).toBe(false);
      expect(d.quote.startsWith("Rule X (Jarne, 9 Dec")).toBe(true);
      expect(d).toMatchObject({ ref: "Rule X", date: "2026-12-09" });
    }
    expect(p.some((d) => /topic11/.test(d.quote))).toBe(true);
    expect(p.find((d) => /zebras/.test(d.quote))!.quote).toBe("Rule X (Jarne, 9 Dec): Second sentence about zebras.");
    // The real file: no passage of a dated rule is cut any more.
    for (const d of docs) expect(d.quote.endsWith("…")).toBe(false);
  });

  it("the best-matching passage wins and its quote holds the matched words", () => {
    const [top] = searchPrecedents("small RoamGem text fixes and new RoamGem SEO pages", docs, { k: 1 });
    expect(top.ref).toBe("Autonomy");
    expect(precedentLine(top, 200)).toMatch(/small RoamGem fixes and text improvements; new RoamGem SEO pages/);
    const [seo] = searchPrecedents("RoamGem SEO pages without approval", docs, { k: 1 });
    expect(seo.quote).toMatch(/RoamGem SEO pages/);
  });

  it("finds his rule for a question, with date and quote; nothing for noise", () => {
    expect(tokens("De RoamGem-pagina's")).toEqual(["roamgem", "pagina"]);
    const hits = searchPrecedents("new RoamGem SEO pages small text fixes without approval", docs, { k: 3 });
    expect(hits[0].quote).toMatch(/RoamGem/);
    expect(hits.some((h) => h.ref === "Autonomy" || h.ref === "Marketing and SEO per business")).toBe(true);
    expect(searchPrecedents("zzzqqq blorp", docs)).toEqual([]);
    expect(precedentLine({ date: "2026-12-12", source: "claude.md", quote: "Autonomy: small RoamGem fixes" })).toBe("Jarne zei eerder (2026-12-12, claude.md): Autonomy: small RoamGem fixes");
  });
});

describe("Verbeterlijst: schedule", () => {
  it("05:43, 12:43 (refresh only) and 20:43 Prague, never at the same minute as another job", () => {
    const own = SCHEDULE.filter((s) => s.agentId === "self-improve");
    expect(own.map((s) => [s.type, s.cron])).toEqual([["improve_scan", "43 5 * * *"], ["improve_midday", "43 12 * * *"], ["improve_evening", "43 20 * * *"]]);
    for (const e of own) expect(clashes(e, SCHEDULE)).toEqual([]);
  });
});

describe("Verbeterlijst: Jarne's earlier yes answers it", () => {
  it("a Jarne-approved proposal of the same kind is still named as the reason, with the date", () => {
    const f = seoFindings([{ ...CRASH, jarneApproved: [{ kind: "title", at: "2026-12-16T09:00:00Z" }] }]);
    const t = f.find((x) => x.key === "seo:mkt-crash-explainer:title-long")!;
    expect(t.autonomy).toBe("zelf");
    expect(t.rule).toContain("Jarne keurde op 2026-12-16 een voorstel van deze soort (title) goed");
    const other = seoFindings([{ ...CRASH, jarneApproved: [{ kind: "h1", at: null }] }]).find((x) => x.key === "seo:mkt-crash-explainer:title-long")!;
    expect(other).toMatchObject({ autonomy: "zelf", rule: RULES.visible }); // no matching yes: the 22 Dec widening is the reason
  });
});
