// The RoamGem growth strategist's pure parts: KPIs from the numbers the Brain already reads, the strategy kept safe
// (sources only from the bank, exactly the €0/€5/€20 scenarios), the Markdown export, the seed, the hard rules,
// and its place in the agents and the schedule (never a chat task, never spending).
import { describe, expect, it } from "vitest";
import { agents } from "../src/agents/index.js";
import { SCHEDULE } from "../src/scheduler.js";
import { experimentGates } from "../src/lib/learningLoop.js";
import { GROWTH_HARD_LESSONS, GROWTH_KPIS, GROWTH_LENSES, SEED_EVIDENCE, SEED_STRATEGY, StrategySchema, cleanStrategy, growthMetrics, strategyMarkdown, topVideos } from "../src/lib/roamgemGrowth.js";

const yt = { channels: [
  { business: "the-sticks", title: "The Sticks", subscribers: 99, list: [{ views: 5000, day: 900 }] },
  { business: "routify", title: "RoamGem", subscribers: 41, list: [
    { title: "Do you need a vignette in Norway?", views: 237, day: 30, avgPercent: 40, traffic: [{ source: "SHORTS", views: 190, share: 95 }, { source: "YT_SEARCH", views: 10, share: 5 }] },
    { title: "Famous or hidden?", views: 280, day: 2, avgPercent: 30 },
    { title: "Tuscany with kids", views: 82, day: null },
  ] },
] };
const social = { pages: [{ business: "routify", instagram: { followers: 12, posts: [{ day: 5 }, { day: 7 }, { day: null }] }, facebook: { followers: 3 } }, { business: "clipping", instagram: { followers: 900, posts: [{ day: 400 }] } }] };
const app = { users: { total: 9, last7d: 4 }, trips: { total: 20, last7d: 6 }, plus: 1, affiliateClicks: { last7d: 3 } };

describe("RoamGem growth (pure)", () => {
  it("reads every KPI from RoamGem's own sources only, null where a source is missing", () => {
    const m = growthMetrics(app, yt, social);
    expect(m).toEqual({ users_new_7d: 4, trips_7d: 6, plus_members: 1, affiliate_clicks_7d: 3, yt_views_day: 32, yt_avg_view_pct: 34.6, yt_shorts_feed_pct: 95, yt_subscribers: 41, ig_views_day: 12, social_followers: 15 });
    expect(Object.keys(m).sort()).toEqual(GROWTH_KPIS.map((k) => k.key).sort());
    const none = growthMetrics(null, null, null);
    expect(Object.values(none).every((v) => v === null)).toBe(true);
  });

  it("lists the top videos with % watched and Shorts-feed share", () => {
    expect(topVideos(yt)[0]).toBe("Famous or hidden?: 280 views, 30% watched");
    expect(topVideos(yt)[1]).toMatch(/Shorts feed 95%/);
  });

  it("cleans a strategy: sources only from the bank, exactly €0/€5/€20, channel shares to 100", () => {
    const raw = { ...SEED_STRATEGY,
      budgets: [{ eurPerDay: 5, plan: "Meta", expected: "x", measure: "y" }, { eurPerDay: 100, plan: "huge", expected: "", measure: "" }],
      channels: [{ name: "A", role: "r", sharePct: 30, kpi: "yt_views_day", why: "w" }, { name: "B", role: "r", sharePct: 30, kpi: "users_new_7d", why: "w" }],
      sources: ["https://made.up/x", "https://www.appsflyer.com/a?utm_source=z"] };
    const prev = { ...SEED_STRATEGY, sources: [] };
    const c = cleanStrategy(raw, { bankUrls: new Set(["https://appsflyer.com/a"]), prev });
    expect(c.sources).toEqual(["https://appsflyer.com/a"]);
    expect(c.budgets.map((b) => b.eurPerDay)).toEqual([0, 5, 20]);
    expect(c.budgets[1].plan).toBe("Meta");
    expect(c.budgets[0].plan).toBe(SEED_STRATEGY.budgets[0].plan);
    expect(c.channels.map((x) => x.sharePct)).toEqual([50, 50]);
  });

  it("the seed strategy is valid, has the three scenarios and cites only its seed evidence", () => {
    expect(StrategySchema.safeParse(SEED_STRATEGY).success).toBe(true);
    expect(SEED_STRATEGY.budgets.map((b) => b.eurPerDay)).toEqual([0, 5, 20]);
    expect(SEED_STRATEGY.sources).toHaveLength(SEED_EVIDENCE.length);
    expect(SEED_STRATEGY.channels.reduce((a, c) => a + c.sharePct, 0)).toBe(100);
    expect(GROWTH_LENSES.length).toBeGreaterThanOrEqual(10);
  });

  it("exports Markdown with every section", () => {
    const md = strategyMarkdown(SEED_STRATEGY, { version: 3, at: "2026-12-20T05:00:00Z", reason: "test", evidence: [{ url: "https://x.org/a", claim: "C", numbers: "1" }] });
    for (const s of ["Doelgroepen", "Positionering", "Kanaalmix", "Budgetscenario's", "Creatieve invalshoeken", "Testplan (2 weken)", "Bronnen", "Bewijsbank"]) expect(md).toContain(`## ${s}`);
    expect(md).toContain("| €20 |");
    expect(md).toContain("Versie 3, 2026-12-20");
  });

  it("hard rules block fake engagement and cold DMs in proposals", () => {
    const lessons = GROWTH_HARD_LESSONS.map((l) => ({ ...l, status: "kept", support: 0, against: 0, origin: "seed" }));
    const o = { kpis: GROWTH_KPIS, pastTitles: [], lessons };
    const base = { title: "t", hypothesis: "h", metric: "yt_views_day", durationDays: 14 };
    expect(experimentGates({ ...base, action: "Buy views for the best Short" }, o).join()).toMatch(/hard-rg-no-fake/);
    expect(experimentGates({ ...base, action: "Mass DM campervan owners" }, o).join()).toMatch(/hard-rg-no-cold-dm/);
    expect(experimentGates({ ...base, action: "Open every Short on a yes/no question" }, o)).toEqual([]);
  });

  it("is registered, scheduled daily, twice a week and weekly, and has no chat tasks", () => {
    const a = agents.get("roamgem-growth");
    expect(a?.businessId).toBe("roadgem");
    expect(a?.chatTasks).toEqual([]);
    const types = SCHEDULE.filter((s) => s.agentId === "roamgem-growth").map((s) => `${s.type} ${s.cron}`);
    expect(types).toEqual(["growth_daily 23 5 * * *", "growth_propose 13 6 * * 1,4", "growth_retro 33 6 * * 0"]);
    for (const t of ["growth_daily", "growth_propose", "growth_retro"]) expect(a?.handlers[t]).toBeTypeOf("function");
  });
});
