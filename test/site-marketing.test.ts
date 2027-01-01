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
  CHANNEL_KPIS, EXPERIMENT_HINTS, MKT_HARD_LESSONS, MKT_KEEP_RUNNING, NUMBERS_FROM, PLOTFLIGHT_ORDERS_SETTING, aboutFor, channelMetrics, hostOf, plotflightNumbers, hardLessonsFor, RANKING_ENV, SHARED_STRATEGY, autonomyOf, cleanStrategy, jarneTodo, kpisFor, lensesFor, marketingSchedule, proposalGates,
  shapeProposal, siteBusinesses, type Candidate, type MarketingStrategy,
} from "../src/lib/siteMarketing.js";
import { ORDERS_KEY } from "../src/plotflightHost.js";
import { rankTodos } from "../src/dashboard/js/todoPriority.js";
import { clashes, nightTimes } from "./scheduleHelper.js";

const NOW = new Date("2026-12-16T02:03:00Z");

describe("one strategist per business with a site", () => {
  it("derives RoamGem, Crash Explainer, PlotFlight (live 25 Dec) and the Datawinkel listing from src/businesses.ts", () => {
    const list = siteBusinesses(BUSINESSES, []);
    expect(list.map((s) => [s.agentId, s.businessId, s.site.kind])).toEqual([
      ["mkt-apify-store", "apify-store", "store-listing"], ["mkt-crash-explainer", "crash-explainer", "website"],
      ["mkt-plotflight", "plotflight", "website"], ["mkt-roadgem", "roadgem", "website"],
    ]);
    const pf = list.find((s) => s.businessId === "plotflight");
    expect(pf?.site).toEqual({ kind: "website", url: "https://plotflight.com", moneyPaths: ["/order", "/nl/bestellen"] });
    expect(hostOf(pf!.site)).toBe("plotflight.com");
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
    const [apify, crash, pf, rg] = ["apify-store", "crash-explainer", "plotflight", "roadgem"].map(sb);
    expect(kpisFor(rg).map((k) => k.key)).toEqual(["seo_score", "seo_basics_ok_pct", "seo_broken_links", "seo_sitemap_pages", "seo_money_link_pct", "seo_site_issues",
      "bing_clicks_7d", "bing_impressions_7d", "bing_ctr_28d_pct", "bing_avg_position", "users_new_7d", "trips_7d", "plus_members",
      "search_visits_7d", "search_trips_7d", "social_visits_7d", "social_trips_7d", "visit_trip_pct_7d"]);
    expect(kpisFor(crash).map((k) => k.key)).toContain("orders_30d");
    expect(kpisFor(apify).map((k) => k.key)).toEqual(["seo_score", "seo_basics_ok_pct", "seo_keyword_pct", "listings_public", "users_30d", "runs_total"]);
    // PlotFlight: the same technical SEO and Bing numbers, then only numbers that exist today (its own orders setting).
    expect(kpisFor(pf).map((k) => k.key)).toEqual(["seo_score", "seo_basics_ok_pct", "seo_broken_links", "seo_sitemap_pages", "seo_money_link_pct", "seo_site_issues",
      "bing_clicks_7d", "bing_impressions_7d", "bing_ctr_28d_pct", "bing_avg_position", "orders_30d", "paid_orders_30d", "previews_30d"]);
    expect(kpisFor(pf).filter((k) => /orders|previews/.test(k.key)).every((k) => /PlotFlight/.test(k.label))).toBe(true);
    expect(NUMBERS_FROM.plotflight).toBeUndefined(); // no other agent measures them: read straight from plotflight.orders
    expect(lensesFor(pf).join(" ")).toMatch(/land listing video/i);
    expect(aboutFor(pf)).toMatch(/plotflight\.com/);
    expect(aboutFor(pf)).toMatch(/\/order/);
    for (const s of [apify, crash, pf, rg]) {
      const ls = lensesFor(s);
      expect(ls.length).toBeGreaterThanOrEqual(8);
      expect(ls.length).toBeLessThanOrEqual(12);
    }
    expect(lensesFor(crash).join(" ")).toMatch(/accident reconstruction animation/i);
    expect(lensesFor(apify).join(" ")).toMatch(/Apify Store/);
  });
});

describe("PlotFlight's own numbers (setting plotflight.orders)", () => {
  const at = (daysAgo: number) => new Date(NOW.getTime() - daysAgo * 86_400_000).toISOString();
  const o = (over: Record<string, unknown>) => ({ package: "land", email: "buyer@landco.com", status: "new", at: at(1), ...over });
  it("counts real orders, paid ones and free previews of the last 30 days; never our own example.com checks or refused requests", () => {
    expect(plotflightNumbers([
      o({}), o({ package: "home", status: "paid" }), o({ package: "bundle10", status: "delivered", at: at(29) }),
      o({ email: "check@example.com" }), o({ email: "Check@EXAMPLE.com", status: "paid" }), o({ package: "preview", email: "e2e@example.com" }),
      o({ status: "refused" }), o({ status: "test" }), o({ package: "preview", status: "test" }), o({ at: at(31) }), o({ at: "not a date" }),
      o({ package: "preview" }), o({ package: "preview", at: at(3) }), o({ package: "preview", at: at(40) }),
    ], NOW)).toEqual({ orders_30d: 3, paid_orders_30d: 2, previews_30d: 2 });
  });
  it("reads the setting the order form writes", () => expect(PLOTFLIGHT_ORDERS_SETTING).toBe(ORDERS_KEY));
  it("no orders yet is an honest 0; a setting that is not a list gives no numbers", () => {
    expect(plotflightNumbers([], NOW)).toEqual({ orders_30d: 0, paid_orders_30d: 0, previews_30d: 0 });
    expect(plotflightNumbers(null, NOW)).toEqual({ orders_30d: 0, paid_orders_30d: 0, previews_30d: 0 });
    expect(plotflightNumbers({ nope: 1 }, NOW)).toEqual({ orders_30d: null, paid_orders_30d: null, previews_30d: null });
  });
});

describe("hard rules", () => {
  const avoid = (text: string) => MKT_HARD_LESSONS.filter((l) => l.kind === "hard" && l.polarity === "avoid" && l.pattern && new RegExp(l.pattern, "i").test(text)).map((l) => l.key);
  it("block bought links, link schemes, cloaking and keyword stuffing, fake reviews", () => {
    for (const t of ["Buy backlinks from a PBN", "keyword stuffing in the footer", "cloaking for Googlebot", "post fake reviews", "hidden text with keywords", "comment spam on forums"]) expect(avoid(t), t).not.toEqual([]);
    expect(avoid("Rewrite the title to name the route and the cost")).toEqual([]);
  });
  it("PlotFlight never claims drone footage or more than the data proves", () => {
    const pf = hardLessonsFor(sb("plotflight"));
    const hit = (t: string) => pf.filter((l) => l.polarity === "avoid" && l.pattern && new RegExp(l.pattern, "i").test(t)).map((l) => l.key);
    for (const t of ["Real drone footage of your land", "Filmed by drone in 4K", "A survey-grade boundary video", "Guaranteed buildable lot"]) expect(hit(t), t).toContain("hard-mkt-pf-honest");
    expect(hit("Land listing video without a drone, from official map data")).toEqual([]);
    expect(hit("The drone video alternative for vacant land")).toEqual([]);
    expect(hit("post fake reviews")).toContain("hard-mkt-no-fake");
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
    // PlotFlight's strategist only ever proposes for plotflight.com itself.
    const pfTitle = { current: "", proposed: "Land listing video without a drone | PlotFlight", metric: "orders_30d" };
    expect(proposalGates(cand({ page: "https://plotflight.com/pricing", ...pfTitle }), ctx("plotflight"))).toEqual([]);
    for (const page of ["https://roamgem.com/costs", "https://plotflight.com.evil.io/pricing", "https://evil.io/?u=plotflight.com", "http://127.0.0.1/admin"])
      expect(proposalGates(cand({ page, ...pfTitle }), ctx("plotflight")), page).toContain("pagina niet op de eigen site");
    expect(proposalGates(cand({ page: "https://plotflight.com/pricing", ...pfTitle, metric: "trips_7d" }), ctx("plotflight"))).toContain('onbekende KPI "trips_7d"');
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
    expect(autonomyOf("plotflight", cand())).toBe("after-check");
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
    expect(TODO_PROVIDERS.filter((p) => p.module === "siteMarketing").map((p) => p.business)).toEqual(["crash-explainer", "plotflight", "roadgem"]);
  });

  // Plain to-do wording (Jarne, 22 Dec): the title says what he does, where and with what; To-do priority: a level on each.
  it("says concretely what to do and where, with a level: the key in Railway, then the site in Bing, then only Google", async () => {
    const noKey = (await jarneTodo("plotflight", {}))[0];
    expect(noKey).toMatchObject({ id: "seo-ranking-plotflight", section: "marketing", priority: "later", impact: 0, link: "https://www.bing.com/webmasters" });
    expect(noKey.title).toMatch(/Railway/);
    expect(noKey.title).toMatch(/service ai-workflow → Variables → BING_WEBMASTER_API_KEY/);
    expect(noKey.title).toMatch(/plotflight\.com/);
    // The key is there, but Bing does not know the site: that is the step, and it blocks every search number.
    const notInBing = { ok: false, error: "plotflight.com staat niet in Bing Webmaster Tools van deze sleutel (2 site(s) gevonden)" };
    const add = (await jarneTodo("plotflight", { BING_WEBMASTER_API_KEY: "x" }, undefined, notInBing))[0];
    expect(add).toMatchObject({ id: "seo-ranking-plotflight", priority: "deze-week", impact: 1, link: "https://www.bing.com/webmasters" });
    expect(add.title).toMatch(/^Voeg plotflight\.com toe in Bing Webmaster Tools/);
    expect(add.title).toMatch(/bing\.com\/webmasters/);
    expect(add.detail).toMatch(/BingSiteAuth\.xml/);
    expect(add.detail).toMatch(/Claude/);
    // Another Bing error (a timeout) is not Jarne's step.
    const other = (await jarneTodo("plotflight", { BING_WEBMASTER_API_KEY: "x" }, undefined, { ok: false, error: "GetUserSites: HTTP 500" }))[0];
    expect(other.title).toMatch(/Google Search Console/);
    const runs = (await jarneTodo("plotflight", { BING_WEBMASTER_API_KEY: "x" }, undefined, { ok: true, error: null }))[0];
    expect(runs.title).toMatch(/Google Search Console.*Bing loopt al/);
    expect(runs).toMatchObject({ priority: "later", impact: 0 });
    for (const it of [noKey, add, other, runs]) {
      expect(it.title).not.toMatch(/^Voorstel/);
      expect(it.title).not.toMatch(/seo-ranking|mkt-|strateeg/);
      expect(["dringend", "deze-week", "later"]).toContain(it.priority);
    }
    expect(rankTodos([noKey, { ...add, id: "b" }]).map((x) => x.id)).toEqual(["b", "seo-ranking-plotflight"]);
  });
});

describe("agents and night schedule", () => {
  it("one agent per site, learning only, no chat tasks, three night jobs each between 02:00 and 05:30 and a free day check at 11 and 17 (Jarne, 21 Dec), without clashes", () => {
    const list = siteBusinesses();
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
    expect(marketingSchedule(siteBusinesses(BUSINESSES, [])).length).toBe(16);
    expect(activeSchedule().filter((x) => x.agentId.startsWith("mkt-")).length).toBe(16);
  });

  it("the three first strategists keep their hours; PlotFlight gets its own free ones (02:18, 02:23 and 02:28 belong to clipzss)", () => {
    const of = (id: string) => SCHEDULE.filter((x) => x.agentId === id).map((x) => x.cron);
    expect(of("mkt-apify-store")).toEqual(["3 2 * * *", "33 2 * * 3,6", "18 3 * * 0", "3 11,17 * * *"]);
    expect(of("mkt-crash-explainer")).toEqual(["8 2 * * *", "38 2 * * 3,6", "23 3 * * 0", "8 11,17 * * *"]);
    expect(of("mkt-roadgem")).toEqual(["13 2 * * *", "43 2 * * 3,6", "28 3 * * 0", "13 11,17 * * *"]);
    expect(of("mkt-plotflight")).toEqual(["48 2 * * *", "58 2 * * 3,6", "8 3 * * 0", "48 11,17 * * *"]);
    expect(SCHEDULE.find((x) => x.agentId === "mkt-plotflight" && x.type === "mkt_daily")?.label).toMatch(/02:48.*plotflight\.com/);
  });

  it("no strategist's job starts at the same minute as ANY other scheduled job, also with many more sites", () => {
    // Those in the steady lane (31 Dec, 1 Jan) hold up nobody: not counted.
    const others = SCHEDULE.filter((x) => !x.agentId.startsWith("mkt-") && !["researcher", "barrier"].includes(x.agentId) && x.type !== "learn_round");
    const extra = (n: number): BusinessDefinition[] => Array.from({ length: n }, (_, i) => ({ id: `shop-${i}`, name: `Shop ${i}`, kind: "Shop", description: "x", phase: 5, channels: [], targetCents: [0, 0] as [number, number], plan: "", site: { kind: "website" as const, url: `https://shop${i}.example` } }));
    for (const n of [0, 1, 2, 5]) {
      // new businesses first in the list: the existing ones must not move, and nobody may clash
      const sites = siteBusinesses([...extra(n), ...BUSINESSES], []);
      const mkt = marketingSchedule(sites, others);
      const all = [...others, ...mkt];
      expect(mkt.length, `${n} extra`).toBe(sites.length * 4);
      for (const x of mkt) {
        expect(clashes(x, all), `${n} extra: ${x.agentId}:${x.type} ${x.cron}`).toEqual([]);
        if (x.type !== "mkt_check") expect(nightTimes(x.cron), x.cron).toBe(true);
      }
      expect(mkt.filter((x) => x.agentId === "mkt-roadgem").map((x) => x.cron)).toEqual(["13 2 * * *", "43 2 * * 3,6", "28 3 * * 0", "13 11,17 * * *"]);
      expect(mkt.filter((x) => x.agentId === "mkt-plotflight")[0].cron).toBe("48 2 * * *");
      expect(new Set(mkt.map((x) => `${x.agentId}:${x.type}`)).size).toBe(mkt.length);
    }
    // A home slot that another job took meanwhile is not kept: the strategist moves to a free minute.
    const taken = [...others, { cron: "48 2 * * *", agentId: "someone", type: "new_job", label: "", staleAfterMin: 60 }];
    const moved = marketingSchedule(siteBusinesses(BUSINESSES, []), taken);
    expect(moved.length).toBe(16);
    for (const x of moved) expect(clashes(x, [...taken, ...moved]), x.cron).toEqual([]);
    expect(moved.find((x) => x.agentId === "mkt-plotflight" && x.type === "mkt_daily")?.cron).not.toBe("48 2 * * *");
    expect(moved.filter((x) => x.agentId === "mkt-roadgem")[0].cron).toBe("13 2 * * *");
    // Without the other jobs it knows nothing to avoid: the scheduler always passes them (SCHEDULE above proves it).
    expect(SCHEDULE.filter((x) => x.agentId.startsWith("mkt-"))).toEqual(marketingSchedule(siteBusinesses(), others));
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
