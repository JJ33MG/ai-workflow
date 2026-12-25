// Ideas from search demand (Jarne, 22 Dec): the free demand-gap research. Parsers for every source, the gap score
// (demand times what is missing), picking and the evidence rows, and the collector with a fake network: one source
// that refuses (429) stops only itself, the cache saves a second call, and the API key never leaks into an error.
import { describe, expect, it } from "vitest";
import {
  type DemandGap, SE_SITES, SUBREDDITS, SUGGEST_SEEDS, answeredness, clusterGaps, decodeEntities, demandScore, demandSection, demandUrls, gapScore,
  ideaDemand, parseBingKeywords, parseHnAsk, parseRedditSearch, parseStackExchange, parseSuggestions, parseWikiSearch, parseWikiViews, pickGaps,
  slice, startCostText, toEvidence, topicTerm,
} from "../src/lib/demandGaps.js";
import { collectDemand, objectCache } from "../src/integrations/demandSources.js";
import { FIX, fakeFetch } from "./demandFixtures.js";

const NOW = new Date("2026-12-22T05:00:00Z");

describe("parsers", () => {
  it("Stack Exchange: unanswered questions with views, votes and answers; titles unescaped; answered ones dropped", () => {
    const g = parseStackExchange(FIX.se, "softwarerecs");
    expect(g).toHaveLength(1);
    expect(g[0]).toMatchObject({ source: "stackexchange", query: 'Software to turn dashcam footage into a "diagram" for insurance claims?', views: 2400, votes: 12, answers: 0, topic: "softwarerecs", askedAt: "2025-10-09" });
    expect(parseStackExchange({ nope: 1 }, "x")).toEqual([]);
    expect(decodeEntities("a &amp; b &#39;c&#39; &#x27;d&#x27;")).toBe("a & b 'c' 'd'");
  });

  it("Reddit: only requests for help or a tool, with upvotes and replies", () => {
    const g = parseRedditSearch(FIX.reddit, "Insurance");
    expect(g.map((x) => x.query)).toEqual(["Is there a tool that makes accident diagrams from police reports?"]);
    expect(g[0]).toMatchObject({ url: "https://www.reddit.com/r/Insurance/comments/abc/x/", votes: 40, answers: 2, topic: "r/Insurance" });
    expect(parseRedditSearch(null, "x")).toEqual([]);
  });

  it("Hacker News: Ask HN questions only, prefix removed", () => {
    expect(parseHnAsk(FIX.hn)).toEqual([expect.objectContaining({ query: "How do you explain a product defect to a jury?", url: "https://news.ycombinator.com/item?id=123", votes: 30, answers: 4 })]);
  });

  it("suggestions: ranked, without the stem itself and without two-word stubs, linked to the public search page", () => {
    const g = parseSuggestions(FIX.suggest("is there a tool that"), "is there a tool that", "google");
    expect(g.map((x) => [x.query, x.rank, x.of])).toEqual([["is there a tool that converts police reports to diagrams", 1, 2], ["is there a tool that animates accidents", 2, 2]]);
    expect(g[0].url).toBe("https://www.google.com/search?q=is%20there%20a%20tool%20that%20converts%20police%20reports%20to%20diagrams");
    expect(g[0].answers).toBeNull();
    expect(parseSuggestions({}, "x", "bing")).toEqual([]);
  });

  it("Bing keywords, Wikipedia title and views", () => {
    expect(parseBingKeywords(FIX.bing).get("is there a tool that converts police reports to diagrams")).toBe(3000);
    expect(parseWikiSearch(FIX.wikiSearch)).toBe("Traffic collision reconstruction");
    expect(parseWikiViews(FIX.wikiViews)).toBe(1000);
    expect(parseWikiViews({ items: [] })).toBeNull();
    expect(topicTerm("Is there a tool that makes accident diagrams from police reports?")).toBe("makes accident diagrams from");
  });

  it("request URLs: the official endpoints, past year / 60 days, rotating seed slices", () => {
    expect(demandUrls.stackexchange("law", NOW)).toMatch(/^https:\/\/api\.stackexchange\.com\/2\.3\/questions\/no-answers\?.*site=law.*fromdate=\d+/);
    expect(demandUrls.hn(NOW)).toMatch(/tags=ask_hn/);
    expect(demandUrls.wikiViews("Traffic collision reconstruction", NOW)).toMatch(/Traffic_collision_reconstruction\/daily\/20261121\/20261221$/);
    expect(slice(["a", "b", "c"], 0, 2)).toEqual(["a", "b"]);
    expect(slice(["a", "b", "c"], 1, 2)).toEqual(["c", "a"]);
    expect(SE_SITES.length && SUBREDDITS.length && SUGGEST_SEEDS.length).toBeTruthy();
  });
});

const gap = (over: Partial<DemandGap>): DemandGap => ({ source: "stackexchange", query: "q", url: "https://x.com/q", views: null, votes: null, answers: 0, rank: null, of: null, searches: null, pageviews: null, similar: 0, topic: "t", askedAt: null, ...over });

describe("scoring", () => {
  it("more views, votes and searches = more demand; an unanswered question beats a well-answered one", () => {
    expect(demandScore(gap({ views: 5000, votes: 20 }))).toBeGreaterThan(demandScore(gap({ views: 50, votes: 1 })));
    expect(demandScore(gap({ source: "google-suggest", rank: 1, of: 8, answers: null }))).toBeGreaterThan(demandScore(gap({ source: "google-suggest", rank: 8, of: 8, answers: null })));
    expect(answeredness(gap({ answers: 0 }))).toBe(0);
    expect(answeredness(gap({ source: "reddit", answers: 50 }))).toBe(1);
    expect(gapScore(gap({ views: 3000, answers: 0 }))).toBeGreaterThan(gapScore(gap({ views: 3000, answers: 5 })));
    expect(demandScore(gap({ views: 1e9, votes: 1e9, searches: 1e9, pageviews: 1e9, similar: 50, rank: 1, of: 1 }))).toBe(100);
  });

  it("questions asked again and again count as more demand", () => {
    const xs = clusterGaps([gap({ query: "tool for accident diagrams from police reports" }), gap({ query: "accident diagrams from police reports tool?", url: "https://x.com/2" }), gap({ query: "tax on crypto", url: "https://x.com/3" })]);
    expect(xs.map((x) => x.similar)).toEqual([1, 1, 0]);
  });

  it("picks the best new gaps: no known URL, no duplicate question, a minimum score, at most N per source", () => {
    const gaps = [
      gap({ query: "A", url: "https://x.com/a", views: 5000 }), gap({ query: "a", url: "https://x.com/a2", views: 4000 }),
      gap({ query: "B", url: "https://x.com/b", views: 3000 }), gap({ query: "C", url: "https://x.com/c", views: 1 }),
      gap({ query: "D", url: "https://x.com/d", views: 9000 }),
    ];
    const out = pickGaps(gaps, { known: new Set(["https://x.com/d"]), perSource: 2 });
    expect(out.map((g) => g.query)).toEqual(["A", "B"]);
  });

  it("an evidence row of kind demand-gap: the question, the demand in words, what answers exist, a score", () => {
    const e = toEvidence(gap({ query: "How to animate a crash?", url: "https://law.stackexchange.com/q/9?utm_source=x", views: 2400, votes: 12, topic: "law" }))!;
    expect(e).toMatchObject({ kind: "demand-gap", url: "https://law.stackexchange.com/q/9", what: "How to animate a crash?", answers: "nog geen enkel antwoord", source: "demand:stackexchange" });
    expect(e.demand).toMatch(/2\.4k weergaven · 12 stemmen/);
    expect(e.amount).toMatch(/^vraagscore \d+\/100/);
    expect(e.demandScore).toBeGreaterThan(30);
    expect(toEvidence(gap({ url: "not a url" }))).toBeNull();
  });

  it("the pitch block shows each gap with its demand and answers, and the start cost", () => {
    const d = ideaDemand([{ url: "https://x.com/q", what: "How to animate a crash?", demand: "2.4k weergaven", answers: "nog geen enkel antwoord", demandScore: 60, source: "demand:stackexchange" }], { oneOffEur: 0, monthlyEur: 15, note: "domein + hosting" });
    const t = demandSection(d);
    expect(t).toMatch(/Zoekvraag/);
    expect(t).toContain('"How to animate a crash?": 2.4k weergaven; nu: nog geen enkel antwoord');
    expect(t).toContain("€0 eenmalig + €15/maand vóór de eerste verkoop (domein + hosting)");
    expect(startCostText(null)).toBe("onbekend");
  });

  it("the pitch block also says how the first customers are reached (Jarne, 22 Dec: our one mailbox is the bottleneck)", () => {
    const d = ideaDemand([], null, { kind: "community", usesMailbox: false, note: "r/geoguessr" });
    expect(d.firstChannel).toEqual({ kind: "community", usesMailbox: false, note: "r/geoguessr" });
    expect(demandSection(d)).toMatch(/📣 Eerste klanten: .*communities.*eigen kanaal, niet via onze mailbox \(r\/geoguessr\)/);
    expect(ideaDemand([], null).firstChannel).toBeNull();
  });
});

describe("collectDemand (fake network)", () => {
  it("asks every source once per seed, enriches the best few, and returns gaps from all of them", async () => {
    const seen: string[] = [];
    const r = await collectDemand({ fetch: fakeFetch({ seen }), now: NOW, cursor: 0, bingKey: "SECRET", sleep: async () => {}, plan: { seSites: 1, subreddits: 1, seeds: 1, enrich: 3 } });
    expect(Object.keys(r.status).sort()).toEqual(["bing-keywords", "bing-suggest", "google-suggest", "hn", "reddit", "stackexchange", "wikipedia"]);
    expect(Object.values(r.status).every((s) => s!.ok)).toBe(true);
    const by = (s: string) => r.gaps.filter((g) => g.source === s).length;
    expect([by("stackexchange"), by("reddit"), by("hn"), by("google-suggest"), by("bing-suggest")]).toEqual([1, 1, 1, 2, 2]);
    expect(r.gaps.some((g) => g.pageviews === 1000)).toBe(true);
    expect(r.gaps.some((g) => g.searches === 3000)).toBe(true);
    expect(seen.filter((u) => u.includes("ssl.bing.com")).every((u) => u.includes("GetRelatedKeywords"))).toBe(true);
  });

  it("a source that refuses (429) stops only itself; the key never shows in an error; switched-off sources are not asked", async () => {
    const seen: string[] = [];
    const r = await collectDemand({ fetch: fakeFetch({ refuse: ["reddit.com", "ssl.bing.com"], seen }), now: NOW, cursor: 0, bingKey: "SECRET", off: ["google-suggest"], sleep: async () => {}, plan: { subreddits: 3, seeds: 1 } });
    expect(r.status.reddit).toMatchObject({ ok: false, calls: 1 });
    expect(r.status.reddit!.error).toMatch(/429/);
    expect(seen.filter((u) => u.includes("reddit.com"))).toHaveLength(1);
    expect(r.status.stackexchange!.ok).toBe(true);
    expect(r.status["google-suggest"]).toBeUndefined();
    expect(seen.some((u) => u.includes("suggestqueries.google.com"))).toBe(false);
    expect(JSON.stringify(r.status)).not.toContain("SECRET");
  });

  it("the cache answers a request made in the last day without a second call", async () => {
    const store = {};
    const seen1: string[] = [];
    await collectDemand({ fetch: fakeFetch({ seen: seen1 }), now: NOW, cursor: 0, cache: objectCache(store, NOW), off: ["wikipedia"], sleep: async () => {}, plan: { seSites: 1, subreddits: 1, seeds: 1 } });
    const seen2: string[] = [];
    const r2 = await collectDemand({ fetch: fakeFetch({ seen: seen2 }), now: new Date(NOW.getTime() + 3600_000), cursor: 0, cache: objectCache(store, new Date(NOW.getTime() + 3600_000)), off: ["wikipedia"], sleep: async () => {}, plan: { seSites: 1, subreddits: 1, seeds: 1 } });
    expect(seen1.length).toBe(5);
    expect(seen2).toEqual([]);
    expect(r2.status.stackexchange).toMatchObject({ cached: 1, found: 1 });
    const later = new Date(NOW.getTime() + 25 * 3600_000);
    expect(objectCache(store, later).get("se:softwarerecs")).toBeNull();
  });
});

// 25 Dec: the Zoekvraag panel's top gaps were puzzle and game questions ("Raid Shadow Legends", "Cryptic chess puzzle from
// video game", a gaming achievement) and curiosity questions ("How safe is rice horchata?"): no business demand.
describe("business demand, not pastime questions (25 Dec)", () => {
  const se = (o: Partial<DemandGap>): DemandGap => ({ source: "stackexchange", query: "q", url: "https://x.stackexchange.com/q/1", views: 600, votes: 15, answers: 0, rank: null, of: null, searches: null, pageviews: null, similar: 0, topic: "softwarerecs", askedAt: null, ...o });

  it("a puzzle or game Q&A site is never a demand gap, however many views", async () => {
    const { isNoiseGap, NOISE_SE_SITES, MARKET_SOURCES } = await import("../src/lib/demandGaps.js");
    const raid = se({ query: "Raid Shadow Legends", url: "https://puzzling.stackexchange.com/questions/139465/raid-shadow-legends", topic: "puzzling", views: 594000 });
    const game = se({ query: "How to get the Skovos Sojourner / No Island Unturned achievement?", url: "https://gaming.stackexchange.com/questions/418831/x", topic: "gaming", views: 1300 });
    expect(isNoiseGap(raid)).toBe(true);
    expect(gapScore(raid)).toBe(0);
    expect(gapScore(game)).toBe(0);
    const tool = se({ query: "Software to turn dashcam footage into a diagram for insurance claims?", url: "https://softwarerecs.stackexchange.com/q/9" });
    expect(pickGaps([raid, game, tool]).map((g) => g.topic)).toEqual(["softwarerecs"]);
    // No market's targeted research asks on such a site.
    for (const m of Object.values(MARKET_SOURCES)) for (const s of m.se) expect(NOISE_SE_SITES as readonly string[], s).not.toContain(s);
    for (const s of SE_SITES) expect(NOISE_SE_SITES as readonly string[]).not.toContain(s);
  });

  it("rows already in the bank are recognised by their URL or sector (the panel and the generator leave them out)", async () => {
    const { isNoiseGap } = await import("../src/lib/demandGaps.js");
    expect(isNoiseGap({ url: "https://puzzling.stackexchange.com/questions/141371/cryptic-chess-puzzle-from-video-game", sector: "puzzling", source: "demand:stackexchange" })).toBe(true);
    expect(isNoiseGap({ url: "https://travel.stackexchange.com/questions/203499/x", sector: "travel", source: "demand:stackexchange" })).toBe(false);
    expect(isNoiseGap({ url: "https://www.reddit.com/r/gaming/comments/1/x", sector: "r/gaming", source: "demand:reddit" })).toBe(false);
  });

  it("a curiosity question counts for half; a how-to or a request for a tool counts in full", async () => {
    const { helpSignal } = await import("../src/lib/demandGaps.js");
    const horchata = se({ query: "How safe is rice horchata?", topic: "cooking", url: "https://cooking.stackexchange.com/q/1" });
    const stamp = se({ query: 'Refusal of Entry stamp with code "b." from Germany', topic: "travel", url: "https://travel.stackexchange.com/q/2" });
    const howto = se({ query: "How do I track sourdough starter feeding across several jars?", topic: "cooking", url: "https://cooking.stackexchange.com/q/3" });
    expect(helpSignal(horchata)).toBe(false);
    expect(helpSignal(stamp)).toBe(false);
    expect(helpSignal(howto)).toBe(true);
    expect(helpSignal(se({ query: "Anything", topic: "softwarerecs" }))).toBe(true);
    expect(gapScore(horchata)).toBe(Math.round(gapScore(howto) / 2));
    expect(pickGaps([horchata, howto]).map((g) => g.query)[0]).toBe(howto.query);
  });
});
