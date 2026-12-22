// The marketing & SEO strategist per business (Jarne, 15 Dec: "elke website op zijn eigen manier pushen ... de SEO altijd
// blijven upgraden"), pure parts: one strategist per business with a site, derived from src/businesses.ts (a new one
// appears without edits, a stopped one is marked so the gate pauses it), KPIs and lenses per kind, the hard rules, the
// proposal gates and the autonomy rule, the strategy cleaner, Jarne's to-do item, and the night schedule (no clashes).
import { describe, expect, it } from "vitest";
import { agents } from "../src/agents/index.js";
import { BUSINESSES, type BusinessDefinition } from "../src/businesses.js";
import { blockedReason } from "../src/lib/businessGate.js";
import { TODO_PROVIDERS } from "../src/lib/jarneTodo.js";
import { activeSchedule, SCHEDULE } from "../src/scheduler.js";
import {
  CHANNEL_KPIS, EXPERIMENT_HINTS, MKT_HARD_LESSONS, MKT_KEEP_RUNNING, MKT_SLOTS, channelMetrics, hardLessonsFor, RANKING_ENV, SHARED_STRATEGY, autonomyOf, cleanStrategy, jarneTodo, kpisFor, lensesFor, marketingSchedule, proposalGates,
  shapeProposal, siteBusinesses, type Candidate, type MarketingStrategy,
} from "../src/lib/siteMarketing.js";
import { clashes, nightTimes } from "./scheduleHelper.js";

const NOW = new Date("2026-12-16T02:03:00Z");

describe("one strategist per business with a site", () => {
  it("derives RoamGem, Crash Explainer and the Datawinkel listing from src/businesses.ts", () => {
    const list = siteBusinesses(BUSINESSES, []);
    expect(list.map((s) => [s.agentId, s.businessId, s.site.kind])).toEqual([
      ["mkt-apify-store", "apify-store", "store-listing"], ["mkt-crash-explainer", "crash-explainer", "website"], ["mkt-roadgem", "roadgem", "website"],
    ]);
    expect(list.find((s) => s.businessId === "roadgem")?.site.url).toBe("https://roamgem.com");
    expect(list.every((s) => s.active)).toBe(true);
  });

  it("a new business with a site appears without other edits; a stopped one is kept but marked, and the gate pauses it", () => {
    const extra: BusinessDefinition = { id: "new-shop", name: "New Shop", kind: "Shop", description: "x", phase: 5, channels: [], targetCents: [0, 0], plan: "", site: { kind: "website", url: "https://newshop.example" } };
    const stopped: BusinessDefinition = { ...extra, id: "old-shop", name: "Old Shop", status: "stopped", site: { kind: "website", url: "https://oldshop.example" } };
    const list = siteBusinesses([...BUSINESSES, extra, stopped], []);
    expect(list.find((s) => s.businessId === "new-shop")).toMatchObject({ agentId: "mkt-new-shop", active: true });
    expect(list.find((s) => s.businessId === "old-shop")).toMatchObject({ active: false });
    expect(kpisFor(list.find((s) => s.businessId === "new-shop")!).map((k) => k.key)).toContain("seo_score");
    expect(lensesFor(list.find((s) => s.businessId === "new-shop")!).length).toBeGreaterThanOrEqual(8);
    // the real gate: a stopped business's jobs are skipped
    expect(blockedReason({ id: "mkt-ebay", businessId: "ebay" }, "mkt-ebay", "mkt_daily")).toMatch(/eBay/);
  });

  it("a game gets a strategist only once games.json names a public page", () => {
    expect(siteBusinesses(BUSINESSES, [{ slug: "dewlines", status: "ready" }]).some((s) => s.businessId === "games")).toBe(false);
    const g = siteBusinesses(BUSINESSES, [{ slug: "dewlines", publicUrl: "https://www.crazygames.com/game/dewlines" }, { slug: "x", publicUrl: "javascript:alert(1)" }]).find((s) => s.businessId === "games");
    expect(g?.site).toEqual({ kind: "website", url: "https://www.crazygames.com/game/dewlines", pages: ["https://www.crazygames.com/game/dewlines"] });
  });

  it("YouTube channels keep their coaches; RoamGem's strategy stays with its growth strategist", () => {
    expect(siteBusinesses(BUSINESSES, []).some((s) => ["whatif", "cartoon-content", "black-box-files"].includes(s.businessId))).toBe(false);
    expect(SHARED_STRATEGY).toEqual({ roadgem: "roamgem-growth" });
  });

  it("KPIs: technical SEO plus the business's own numbers; a listing has its own", () => {
    const [apify, crash, rg] = siteBusinesses(BUSINESSES, []);
    expect(kpisFor(rg).map((k) => k.key)).toEqual(["seo_score", "seo_basics_ok_pct", "seo_broken_links", "seo_sitemap_pages", "seo_money_link_pct", "seo_site_issues",
      "bing_clicks_7d", "bing_impressions_7d", "bing_ctr_28d_pct", "bing_avg_position", "users_new_7d", "trips_7d", "plus_members",
      "search_visits_7d", "search_trips_7d", "social_visits_7d", "social_trips_7d", "visit_trip_pct_7d"]);
    expect(kpisFor(crash).map((k) => k.key)).toContain("orders_30d");
    expect(kpisFor(apify).map((k) => k.key)).toEqual(["seo_score", "seo_basics_ok_pct", "seo_keyword_pct", "listings_public", "users_30d", "runs_total"]);
    for (const s of [apify, crash, rg]) {
      const ls = lensesFor(s);
      expect(ls.length).toBeGreaterThanOrEqual(8);
      expect(ls.length).toBeLessThanOrEqual(12);
    }
    expect(lensesFor(crash).join(" ")).toMatch(/accident reconstruction animation/i);
    expect(lensesFor(apify).join(" ")).toMatch(/Apify Store/);
  });
});

describe("hard rules", () => {
  const avoid = (text: string) => MKT_HARD_LESSONS.filter((l) => l.kind === "hard" && l.polarity === "avoid" && l.pattern && new RegExp(l.pattern, "i").test(text)).map((l) => l.key);
  it("block bought links, link schemes, cloaking and keyword stuffing, fake reviews", () => {
    for (const t of ["Buy backlinks from a PBN", "keyword stuffing in the footer", "cloaking for Googlebot", "post fake reviews", "hidden text with keywords", "comment spam on forums"]) expect(avoid(t), t).not.toEqual([]);
    expect(avoid("Rewrite the title to name the route and the cost")).toEqual([]);
  });
});

const sb = (id: string) => siteBusinesses(BUSINESSES, []).find((s) => s.businessId === id)!;
const cand = (over: Partial<Candidate> = {}): Candidate => ({
  kind: "title", page: "https://roamgem.com/costs", current: "What does the drive cost? Tolls, vignettes and fuel | RoamGem", proposed: "Road trip costs in Europe: tolls, vignettes, fuel | RoamGem",
  targetQuery: "road trip costs europe", why: "Names the query people type.", metric: "seo_basics_ok_pct", size: "small", evidenceUrls: [], lessonKey: "taste-query-first-title", lessonRule: "Titels met de zoekvraag vooraan.", ...over,
});

describe("proposal gates", () => {
  const ctx = (id = "roadgem") => ({ sb: sb(id), kpis: kpisFor(sb(id)), open: [] as { kind: string; page: string | null; proposed: string }[], lessons: MKT_HARD_LESSONS.map((l) => ({ ...l, status: "kept", support: 0, against: 0, origin: "seed" })) });
  it("passes a good title rewrite on its own site", () => expect(proposalGates(cand(), ctx())).toEqual([]));
  it("blocks other hosts, bad lengths, no change, unknown kinds and KPIs, duplicates and hard-rule hits", () => {
    expect(proposalGates(cand({ page: "https://evil.io/costs" }), ctx())).toContain("pagina niet op de eigen site");
    expect(proposalGates(cand({ proposed: "Costs" }), ctx())).toContain("titel moet 20 tot 65 tekens zijn");
    expect(proposalGates(cand({ kind: "meta-description", proposed: "Too short." }), ctx())).toContain("meta description moet 70 tot 160 tekens zijn");
    expect(proposalGates(cand({ proposed: cand().current }), ctx())).toContain("verandert niets");
    expect(proposalGates(cand({ kind: "teleport" }), ctx())).toContain("onbekende soort voorstel");
    expect(proposalGates(cand({ metric: "vibes" }), ctx())).toContain('onbekende KPI "vibes"');
    expect(proposalGates(cand({ kind: "new-page", page: "", targetQuery: "" }), ctx())).toContain("nieuwe pagina zonder zoekvraag");
    expect(proposalGates(cand({ kind: "readme" }), ctx())).toContain("past niet bij een website");
    expect(proposalGates(cand({ kind: "title", page: "https://apify.com/waypoint-data/top-sights-ranked" }), ctx("apify-store"))).toContain("past niet bij een store-listing");
    const c = ctx();
    c.open = [{ kind: "title", page: "https://roamgem.com/costs", proposed: "Road trip costs in Europe: tolls, vignettes and fuel | RoamGem" }];
    expect(proposalGates(cand(), c)).toContain("lijkt op een open voorstel");
    expect(proposalGates(cand({ kind: "content", proposed: "Add a block and buy backlinks from a PBN to push it" }), ctx()).some((g) => g.startsWith("botst met hard-mkt-"))).toBe(true);
  });
  it("a listing's README rewrite passes on the Store page", () => {
    expect(proposalGates(cand({ kind: "readme", page: "https://apify.com/waypoint-data/top-sights-ranked", current: "", proposed: "## Use cases\n- Travel apps", metric: "seo_keyword_pct" }), ctx("apify-store"))).toEqual([]);
  });
});

describe("autonomy (CLAUDE.md, Autonomy widened 22 Dec): every visible change on every site and listing after the check, none to Jarne", () => {
  it("is after-check for every business and kind", () => {
    expect(autonomyOf("roadgem", cand())).toBe("after-check");
    expect(autonomyOf("roadgem", cand({ kind: "new-page", size: "big" }))).toBe("after-check");
    expect(autonomyOf("roadgem", cand({ kind: "technical", size: "small" }))).toBe("after-check");
    expect(autonomyOf("roadgem", cand({ size: "big" }))).toBe("after-check");
    expect(autonomyOf("crash-explainer", cand())).toBe("after-check");
    expect(autonomyOf("apify-store", cand({ kind: "readme" }))).toBe("after-check");
  });
  it("shapes a stored proposal: approved by itself after the check, on every site", () => {
    const a = shapeProposal(cand(), { id: "mkt-roadgem~a1", agentId: "mkt-roadgem", businessId: "roadgem", critic: "ok", score: 7, now: NOW, bankUrls: new Set() });
    expect(a).toMatchObject({ status: "approved", autonomy: "after-check", approvedBy: "autonomie (na controle)", metric: "seo_basics_ok_pct", lessonKey: "taste-query-first-title" });
    const b = shapeProposal(cand({ lessonKey: "no-prefix", evidenceUrls: ["https://a.example/x?utm_source=1", "https://made.up/y"] }), { id: "mkt-crash-explainer~b1", agentId: "mkt-crash-explainer", businessId: "crash-explainer", critic: "", score: 6, now: NOW, bankUrls: new Set(["https://a.example/x"]) });
    expect(b).toMatchObject({ status: "approved", autonomy: "after-check", approvedBy: "autonomie (na controle)", approvedAt: NOW.toISOString(), lessonKey: "taste-no-prefix", evidenceUrls: ["https://a.example/x"] });
  });
});

describe("strategy", () => {
  it("keeps only sources from the evidence bank, KPIs it knows and sane lengths; channels ranked", () => {
    const raw: MarketingStrategy = {
      summary: "s".repeat(2000), buyers: [{ who: "Injury firms", need: "clear video", where: "Google, legal directories" }], positioning: "Illustrative, fast, cheap.",
      channels: [{ name: "SEO", rank: 2, why: "w", kpi: "seo_score" }, { name: "Cold e-mail", rank: 1, why: "w", kpi: "made_up" }],
      seo: { targetQueries: ["accident reconstruction animation", "  "], pageIdeas: ["Rear-end crash animation"], technical: ["Add a sitemap"] },
      nextSteps: ["a"], openQuestions: ["q"], sources: ["https://evidence.example/a?utm_source=x", "https://invented.example/b"],
    };
    const c = cleanStrategy(raw, { bankUrls: new Set(["https://evidence.example/a"]), kpis: kpisFor(sb("crash-explainer")) });
    expect(c.summary.length).toBeLessThanOrEqual(1200);
    expect(c.channels.map((x) => [x.name, x.kpi])).toEqual([["Cold e-mail", ""], ["SEO", "seo_score"]]);
    expect(c.seo.targetQueries).toEqual(["accident reconstruction animation"]);
    expect(c.sources).toEqual(["https://evidence.example/a"]);
  });
});

describe("Jarne's to-do: real ranking data is his call (a new platform)", () => {
  it("one item per website: Bing's key asked for, then Google Search Console (not built) stays; no item for a store listing", async () => {
    const items = await jarneTodo("roadgem", {});
    expect(items).toHaveLength(1);
    expect(items[0].id).toBe("seo-ranking-roadgem");
    expect(items[0].title).toMatch(/Search Console|Bing/);
    expect(items[0].detail).toMatch(/gratis/);
    expect(await jarneTodo("roadgem", { [RANKING_ENV[0]]: "x" })).toEqual([]);
    expect((await jarneTodo("roadgem", { [RANKING_ENV[1]]: "x" }))[0].detail).toMatch(/sleutel gevonden als BING_WEBMASTER_API_KEY/);
    expect(await jarneTodo("apify-store", {})).toEqual([]);
    expect(TODO_PROVIDERS.filter((p) => p.module === "siteMarketing").map((p) => p.business)).toEqual(["crash-explainer", "roadgem"]);
  });
});

describe("agents and night schedule", () => {
  it("one agent per site, learning only, no chat tasks, three night jobs each between 02:00 and 05:30 and a free day check at 11 and 17 (Jarne, 21 Dec), without clashes", () => {
    const list = siteBusinesses();
    expect(MKT_SLOTS.length).toBeGreaterThanOrEqual(list.length);
    for (const s of list) {
      const a = agents.get(s.agentId);
      expect(a?.businessId).toBe(s.businessId);
      expect(a?.chatTasks).toEqual([]);
      expect(a?.learningOnly).toBe(true);
      const mine = SCHEDULE.filter((x) => x.agentId === s.agentId);
      expect(mine.map((x) => x.type)).toEqual(["mkt_daily", "mkt_propose", "mkt_retro", "mkt_check"]);
      for (const x of mine) {
        expect(a?.handlers[x.type]).toBeTypeOf("function");
        if (x.type === "mkt_check") expect(x.cron).toMatch(/^\d+ 11,17 \* \* \*$/);
        else expect(nightTimes(x.cron), x.cron).toBe(true);
        expect(clashes(x, SCHEDULE), x.cron).toEqual([]);
      }
    }
    expect(marketingSchedule(siteBusinesses(BUSINESSES, [])).length).toBe(12);
    expect(activeSchedule().filter((x) => x.agentId.startsWith("mkt-")).length).toBe(12);
  });
});

// 22 Dec (werklijst): mkt-roadgem ran 0 experiments; its KPIs were SEO numbers at their ceiling, nothing a test could move.
describe("RoamGem's marketer measures what its tests move", () => {
  const RG = siteBusinesses(BUSINESSES, []).find((s) => s.businessId === "roadgem")!;
  const CE = siteBusinesses(BUSINESSES, []).find((s) => s.businessId === "crash-explainer")!;

  it("adds visits and trips per source from RoamGem's /api/stats; the SEO percentages carry their ceiling", () => {
    const keys = kpisFor(RG).map((k) => k.key);
    expect(keys).toEqual(expect.arrayContaining(CHANNEL_KPIS.map((k) => k.key)));
    expect(kpisFor(CE).map((k) => k.key)).not.toContain("search_visits_7d");
    expect(kpisFor(RG).find((k) => k.key === "seo_basics_ok_pct")?.max).toBe(100);
    expect(MKT_KEEP_RUNNING).toBeGreaterThanOrEqual(3);
    expect(EXPERIMENT_HINTS.roadgem).toMatch(/\/plan/);
  });

  it("channelMetrics sums first-touch visits and trips per kind of source; stale or missing stats give nulls", () => {
    const stats = { generatedAt: NOW.toISOString(), channels: { last7d: {
      google: { visits: 30, trips: 3 }, bing: { visits: 5, trips: 1 }, chatgpt: { visits: 2, trips: 0 },
      instagram: { visits: 20, trips: 1 }, youtube: { visits: 10, trips: 2 }, direct: { visits: 33, trips: 13 },
    } } };
    expect(channelMetrics(stats, NOW)).toEqual({ search_visits_7d: 37, search_trips_7d: 4, social_visits_7d: 30, social_trips_7d: 3, visit_trip_pct_7d: 20 });
    expect(channelMetrics({ ...stats, generatedAt: "2026-12-01T00:00:00Z" }, NOW).search_visits_7d).toBeNull();
    expect(channelMetrics(null, NOW).visit_trip_pct_7d).toBeNull();
    expect(channelMetrics({ generatedAt: NOW.toISOString(), channels: { last7d: {} } }, NOW)).toMatchObject({ search_visits_7d: 0, visit_trip_pct_7d: null });
  });

  it("its no-spend rule names the separate ads test within Jarne's €168 and keeps the marketer itself at €0", () => {
    const own = hardLessonsFor(RG).find((l) => l.key === "hard-loop-no-spend");
    expect(own?.kind).toBe("hard");
    expect(own?.rule).toMatch(/nooit zelf geld uit/);
    expect(own?.rule).toMatch(/€168/);
    expect(own?.rule).toMatch(/reclame-agent/);
    expect(hardLessonsFor(CE).some((l) => l.key === "hard-loop-no-spend")).toBe(false);
  });
});
