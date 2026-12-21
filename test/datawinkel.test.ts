// The Datawinkel agent's pure parts (Jarne, 15 Dec): Store paging with 429 handling, price parsing, snapshot deltas,
// the revenue-band formula, clustering and concentration, flags, hard gates, lesson promotion and dropping, the weekly
// schedule, and that the agent only talks to Telegram through notify.ts.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  DW_SEED_LESSONS, type DataConcept, type StoreActor, clusterOf, crawlStore, dataGates, dwFeedbackSignals, dwSettings, dwVoteSignals, flagsOf, groupStats, marketMap,
  outcomeSignals, parseStoreItem, postMortem, primaryPrice, retryAfterMs, revenueBand, snapshotDelta, USER_AGENT,
} from "../src/lib/datawinkel.js";
import { type LessonLike, applySignals } from "../src/lib/ideaLab.js";
import { SCHEDULE } from "../src/scheduler.js";
import { agents } from "../src/agents/index.js";

const raw = (i: number, o: Record<string, unknown> = {}) => ({
  id: `id${i}`, title: `Actor ${i}`, name: `actor-${i}`, username: "maker", description: "", categories: ["PLACES"],
  currentPricingInfo: { pricingModel: "PAY_PER_EVENT", pricingPerEvent: { actorChargeEvents: { "apify-actor-start": { isOneTimeEvent: true, eventPriceUsd: 0.00005 }, result: { eventTitle: "Result", isPrimaryEvent: true, eventTieredPricingUsd: { FREE: { tieredEventPriceUsd: 0.003 }, GOLD: { tieredEventPriceUsd: 0.0015 } } } } } },
  stats: { totalUsers: 100, totalUsers7Days: 5, totalUsers30Days: 10, totalUsers90Days: 20, totalRuns: 1000, actorReviewRating: 4.5, actorReviewCount: 4 },
  ...o,
});
const page = (items: unknown[], total = 5000) => ({ ok: true, status: 200, headers: new Headers(), json: async () => ({ data: { total, items } }) }) as unknown as Response;
const actor = (o: Partial<StoreActor>): StoreActor => ({
  id: "x", username: "u", name: "n", title: "T", description: "", categories: [], pricingModel: "PAY_PER_EVENT", priceUsd: 0.002, priceUnit: "result",
  users7d: 0, users30d: 0, users90d: 0, totalUsers: 0, totalRuns: 0, rating: null, reviews: 0, verified: false, url: "https://apify.com/u/n", ...o,
});

describe("Store API", () => {
  it("reads the primary event's list price and skips the start event", () => {
    expect(primaryPrice(raw(1).currentPricingInfo)).toEqual({ model: "PAY_PER_EVENT", usd: 0.003, unit: "result" });
    expect(primaryPrice({ pricingModel: "PAY_PER_EVENT", pricingPerEvent: { actorChargeEvents: { "apify-actor-start": { isOneTimeEvent: true, eventPriceUsd: 0.00005 }, page: { eventTitle: "Page", eventPriceUsd: 0.01 } } } }))
      .toEqual({ model: "PAY_PER_EVENT", usd: 0.01, unit: "event" });
    expect(primaryPrice({ pricingModel: "FLAT_PRICE_PER_MONTH", pricePerUnitUsd: 25 })).toEqual({ model: "FLAT_PRICE_PER_MONTH", usd: 25, unit: "month" });
    expect(primaryPrice({ pricingModel: "FREE" })).toEqual({ model: "FREE", usd: null, unit: null });
    expect(primaryPrice(undefined).model).toBe("FREE");
  });

  it("parses an item to the compact form", () => {
    const a = parseStoreItem(raw(7, { url: "https://apify.com/maker/actor-7" }))!;
    expect(a).toMatchObject({ id: "id7", users30d: 10, users90d: 20, totalRuns: 1000, rating: 4.5, reviews: 4, priceUsd: 0.003, url: "https://apify.com/maker/actor-7" });
    expect(parseStoreItem({ title: "no id" })).toBeNull();
  });

  it("pages sequentially with a pause, identifies itself, and retries a 429 after Retry-After", async () => {
    const urls: string[] = [];
    const sleeps: number[] = [];
    let n = 0;
    const fetchFn = (async (url: string, init: RequestInit) => {
      urls.push(url);
      expect((init.headers as Record<string, string>)["User-Agent"]).toBe(USER_AGENT);
      n++;
      if (n === 2) return { ok: false, status: 429, headers: new Headers({ "retry-after": "7" }), json: async () => ({}) } as unknown as Response;
      const offset = Number(new URL(url).searchParams.get("offset"));
      return page(offset < 4 ? [raw(offset), raw(offset + 1)] : [raw(offset)]);
    }) as unknown as typeof fetch;
    const r = await crawlStore({ fetchFn, sleep: async (ms) => { sleeps.push(ms); }, limit: 2, delayMs: 1500, stopBelowUsers30d: 0 });
    expect(r.actors.map((a) => a.id)).toEqual(["id0", "id1", "id2", "id3", "id4"]);
    expect(r.retries).toBe(1);
    expect(r.pages).toBe(3);
    expect(r.total).toBe(5000);
    expect(sleeps).toEqual([1500, 7000, 1500]);
    expect(urls[1]).toBe(urls[2]);
    expect(urls[0]).toContain("sortBy=popularity");
    expect(r.stoppedBecause).toMatch(/einde/);
  });

  it("stops at the dead tail and gives up after too many 429s", async () => {
    const quiet = (i: number) => raw(i, { stats: { totalUsers30Days: 1 } });
    const fetchFn = (async (url: string) => {
      const offset = Number(new URL(url).searchParams.get("offset"));
      return page(offset === 0 ? [raw(0), raw(1)] : [quiet(2), quiet(3)]);
    }) as unknown as typeof fetch;
    const r = await crawlStore({ fetchFn, sleep: async () => {}, limit: 2, stopBelowUsers30d: 3 });
    expect(r.pages).toBe(2);
    expect(r.stoppedBecause).toMatch(/staart/);

    const always429 = (async () => ({ ok: false, status: 429, headers: new Headers(), json: async () => ({}) })) as unknown as typeof fetch;
    const sleeps: number[] = [];
    await expect(crawlStore({ fetchFn: always429, sleep: async (ms) => { sleeps.push(ms); }, maxRetries: 2 })).rejects.toThrow(/429/);
    expect(sleeps).toEqual([5000, 10000]);
  });

  it("reads Retry-After as seconds, capped", () => {
    expect(retryAfterMs("3", 1)).toBe(3000);
    expect(retryAfterMs("9999", 1)).toBe(120_000);
    expect(retryAfterMs(null, 42)).toBe(42);
  });
});

describe("numbers", () => {
  it("snapshot delta per Actor", () => {
    const t0 = new Date("2026-12-07T03:37:00Z");
    const t1 = new Date("2026-12-14T03:37:00Z");
    const d = snapshotDelta({ actorId: "a", users30d: 120, totalUsers: 900, totalRuns: 5000, takenAt: t1 }, { actorId: "a", users30d: 100, totalUsers: 850, totalRuns: 4300, takenAt: t0 });
    expect(d).toEqual({ users30dDelta: 20, newUsers: 50, runs: 700, days: 7, runsPer30d: 3000 });
    expect(snapshotDelta({ actorId: "a", users30d: 1, totalUsers: 1, totalRuns: 1, takenAt: t0 }, null)).toBeNull();
  });

  it("revenue band: users × usage × price × 0.8, capped per user, 0 when free", () => {
    expect(revenueBand({ users30d: 1000, priceUsd: 0.003, priceUnit: "result", pricingModel: "PAY_PER_EVENT" })).toMatchObject({ low: 240, high: 1200 });
    // $15 per event: capped at $2-10 per user a month
    expect(revenueBand({ users30d: 10, priceUsd: 15, priceUnit: "event", pricingModel: "PAY_PER_EVENT" })).toMatchObject({ low: 16, high: 80 });
    expect(revenueBand({ users30d: 100, priceUsd: 20, priceUnit: "month", pricingModel: "FLAT_PRICE_PER_MONTH" })).toMatchObject({ low: 320, high: 960 });
    expect(revenueBand({ users30d: 1000, priceUsd: null, priceUnit: null, pricingModel: "FREE" })).toMatchObject({ low: 0, high: 0 });
  });

  it("clusters by data source, most specific first", () => {
    expect(clusterOf({ title: "Google Maps Scraper", name: "crawler-google-places", description: "" })).toBe("google-maps");
    expect(clusterOf({ title: "Places Along a Route: Fuel, EV Chargers, Campsites", name: "route-corridor-places", description: "" })).toBe("places-geo-open");
    expect(clusterOf({ title: "Top Sights Near Any Place, Ranked by Wikipedia Interest", name: "top-sights-ranked", description: "" })).toBe("places-geo-open");
    expect(clusterOf({ title: "Tripadvisor Reviews Scraper", name: "tripadvisor-reviews", description: "" })).toBe("travel-hospitality");
    expect(clusterOf({ title: "PageSpeed Insights API", name: "pagespeed", description: "" })).not.toBe("places-geo-open");
    expect(clusterOf({ title: "Something", name: "thing", description: "Find any LinkedIn profile" })).toBe("linkedin");
    expect(clusterOf({ title: "Zzz", name: "zzz", description: "nothing" })).toBe("other");
  });

  it("concentration, median, momentum, growth and leaders of a group", () => {
    const list = [
      actor({ id: "a", users30d: 600, users90d: 1000, rating: 4.8, reviews: 50 }),
      actor({ id: "b", users30d: 300, users90d: 600, rating: 4.2, reviews: 3 }),
      actor({ id: "c", users30d: 60, users90d: 100, rating: 3, reviews: 9 }),
      actor({ id: "d", users30d: 30, users90d: 50, priceUsd: 0.006 }),
      actor({ id: "e", users30d: 10, users90d: 50, priceUsd: null, pricingModel: "FREE", priceUnit: null }),
    ];
    const s = groupStats("k", "K", list, new Map([["a", 400], ["b", 300]]));
    expect(s.users30d).toBe(1000);
    expect(s.top3Share).toBe(0.96);
    expect(s.medianUsers30d).toBe(60);
    expect(s.withTraction).toBe(3);
    expect(s.good).toBe(2);
    expect(s.momentum).toBe(0.556);
    expect(s.growth).toBe(0.286);
    expect(s.medianPricePer1000).toBe(2);
    expect(s.pricingModels).toEqual({ PAY_PER_EVENT: 4, FREE: 1 });
    expect(s.leaders.map((l) => l.id)).toEqual(["a", "b", "c", "d", "e"]);
    expect(s.avgRating).toBeCloseTo((4.8 * 50 + 4.2 * 3 + 3 * 9) / 62, 2);
  });

  it("flags: crowded, open niche, dying, growing", () => {
    const base = { actors: 10, good: 0, top3Share: 0.5, users30d: 500, users90d: 900, momentum: 0.55, growth: null };
    expect(flagsOf({ ...base, good: 6 })).toContain("crowded");
    expect(flagsOf({ ...base, actors: 50, top3Share: 0.8 })).toContain("crowded");
    expect(flagsOf(base)).toEqual(["open"]);
    expect(flagsOf({ ...base, users30d: 100 })).toEqual([]);
    expect(flagsOf({ ...base, momentum: 0.3 })).toContain("dying");
    expect(flagsOf({ ...base, growth: -0.25 })).toContain("dying");
    expect(flagsOf({ ...base, growth: 0.3 })).toContain("growing");
  });

  it("market map groups per cluster and per category, biggest first", () => {
    const m = marketMap([
      actor({ id: "1", title: "Instagram Scraper", users30d: 900, categories: ["SOCIAL_MEDIA", "SERVER_ACTOR"] }),
      actor({ id: "2", title: "OpenStreetMap POI", users30d: 40, categories: ["PLACES"] }),
    ], { total: 10 });
    expect(m.clusters.map((c) => c.key)).toEqual(["instagram", "places-geo-open"]);
    expect(m.categories.map((c) => c.key)).toEqual(["SOCIAL_MEDIA", "PLACES"]);
    expect(m.users30d).toBe(940);
    expect(m.formula).toMatch(/schatting/);
  });
});

describe("candidates", () => {
  const map = { clusters: [
    groupStats("places-geo-open", "geo", [actor({ id: "a", users30d: 400, users90d: 700 })]),
    groupStats("google-maps", "gm", Array.from({ length: 8 }, (_, i) => actor({ id: `g${i}`, users30d: 900, users90d: 1600, rating: 4.7, reviews: 20 }))),
    groupStats("finance-crypto", "fin", [actor({ id: "f", users30d: 50, users90d: 80 })]),
  ] };
  const ok: DataConcept = { title: "EV Charger Gaps Along Any Route", oneLiner: "Where a long drive has no fast charger for 150 km", cluster: "places-geo-open", source: "OpenStreetMap Overpass API",
    terms: "ODbL open data licence", buyer: "EV route planners", pricePer1000: 2, edge: "route geometry no other Actor does", advantage: "geometry and joining of open sources", buildDays: 2 };
  const lessons = DW_SEED_LESSONS.map((l) => ({ ...l, status: l.kind === "hard" ? "kept" : "candidate", support: 0, against: 0, origin: "seed" })) as LessonLike[];

  it("passes a legal, evidenced, open-data candidate", () => {
    expect(dataGates(ok, { map, lessons, pastTitles: [] })).toEqual([]);
  });

  it("fails personal data, login bypass, terms-hostile sites, no demand, crowded without an edge, repeats", () => {
    const g = (c: Partial<DataConcept>, pastTitles: string[] = []) => dataGates({ ...ok, ...c }, { map, lessons, pastTitles }).join(" | ");
    expect(g({ oneLiner: "Emails and phone numbers of hotel owners" })).toMatch(/persoonsgegevens/);
    expect(g({ terms: "uses a logged-in session to bypass the captcha" })).toMatch(/login|captcha/);
    expect(g({ source: "Google Maps listings" })).toMatch(/voorwaarden tegen scrapen/);
    expect(g({ cluster: "finance-crypto" })).toMatch(/te weinig vraag/);
    expect(g({ cluster: "google-maps", source: "official Places API", edge: "cheaper" })).toMatch(/druk cluster/);
    expect(g({ cluster: "nope" })).toMatch(/onbekend cluster/);
    expect(g({ terms: "" })).toMatch(/licentie/);
    expect(g({}, ["EV Charger Gaps Along Any Route"])).toMatch(/herhaling/);
  });

  // Jarne, 15 Dec: "then it's better to skip it": no Actor that needs paid API keys or credits for us to build or test.
  it("fails a candidate that needs a paid AI or search API, but not a free one or 'No API Key'", () => {
    const g = (c: Partial<DataConcept>) => dataGates({ ...ok, ...c }, { map, lessons, pastTitles: [] }).join(" | ");
    expect(g({ source: "OpenAI Responses API with web search" })).toMatch(/betaalde/);
    expect(g({ terms: "Perplexity Sonar API terms" })).toMatch(/betaalde/);
    expect(g({ source: "SerpApi Google results" })).toMatch(/betaalde/);
    expect(g({ title: "Top Sights API: Ranked Attractions from Wikipedia, No API Key" })).not.toMatch(/betaalde/);
    expect(g({})).not.toMatch(/betaalde/);
  });
});

describe("lessons", () => {
  const seeded = DW_SEED_LESSONS.map((l) => ({ ...l, status: l.kind === "hard" ? "kept" : "candidate", support: l.kind === "hard" ? 0 : 1, against: 0, origin: "seed" })) as LessonLike[];

  it("a new lesson is a candidate, kept after 2 supports, dropped when contradicted", () => {
    const s1 = dwFeedbackSignals("Er zijn al te veel concurrenten, te druk");
    expect(s1.map((s) => s.key)).toEqual(["taste-dw-avoid-crowded"]);
    let r = applySignals(seeded, s1, "votes");
    expect(r.lessons.find((l) => l.key === "taste-dw-avoid-crowded")!.status).toBe("candidate");
    r = applySignals(r.lessons, s1, "votes");
    expect(r.lessons.find((l) => l.key === "taste-dw-avoid-crowded")!.status).toBe("kept");
    const against = [{ ...s1[0], dir: "against" as const }];
    r = applySignals(r.lessons, [...against, ...against, ...against, ...against], "outcome");
    expect(r.lessons.find((l) => l.key === "taste-dw-avoid-crowded")!.status).toBe("dropped");
  });

  it("hard lessons never drop", () => {
    const r = applySignals(seeded, Array.from({ length: 5 }, () => ({ key: "hard-dw-personal", dir: "against" as const, why: "x" })), "retro");
    expect(r.lessons.find((l) => l.key === "hard-dw-personal")!.status).toBe("kept");
  });

  it("votes and outcomes become signals for the cluster", () => {
    expect(dwVoteSignals("build", { cluster: "places-geo-open" }).map((s) => `${s.key}:${s.dir}`)).toEqual(["taste-dw-prefer-places-geo-open:support", "taste-dw-avoid-places-geo-open:against"]);
    expect(dwVoteSignals("later", { cluster: "x" })).toEqual([]);
    expect(outcomeSignals({ slug: "a", cluster: "places-geo-open", pricePer1000: 3, users30d: 2, weeksLive: 2 })).toEqual([]);
    const o = outcomeSignals({ slug: "a", cluster: "places-geo-open", pricePer1000: 3, users30d: 2, weeksLive: 5 });
    expect(o.map((s) => `${s.key}:${s.dir}`)).toEqual(["taste-dw-prefer-places-geo-open:against", "taste-dw-price-mid:against"]);
  });
});

describe("post-mortem", () => {
  it("lists concrete fixes from the cluster's leaders", () => {
    const leaders = [
      actor({ id: "1", title: "OpenStreetMap POI Extractor", users30d: 30, categories: ["PLACES", "TRAVEL", "LEAD_GENERATION"] }),
      actor({ id: "2", title: "OpenStreetMap POI Finder", users30d: 20, categories: ["PLACES", "TRAVEL"] }),
    ];
    const map = marketMap(leaders);
    const p = postMortem({ slug: "route-corridor-places", title: "Places Along a Route: Fuel, EV Chargers, Campsites", description: "", pricePer1000: 9, readme: "# Hi\n\nText only.", categories: [], isPublic: false, users30d: null, rating: null, reviews: null }, map, leaders);
    const all = p.fixes.join("\n");
    expect(p.cluster).toBe("places-geo-open");
    expect(all).toMatch(/Nog niet publiek/);
    expect(all).toMatch(/"openstreetmap"/);
    expect(all).toMatch(/"poi"/);
    expect(all).toMatch(/boven de mediaan/);
    expect(all).toMatch(/PLACES, TRAVEL/);
    expect(all).not.toMatch(/LEAD_GENERATION/);
    expect(all).toMatch(/voorbeeld van de uitvoer/);
    expect(all).toMatch(/AI-agents/);
  });
});

describe("wiring", () => {
  it("settings stay within the cap", () => {
    expect(dwSettings(null)).toEqual({ capCents: 20, proposalsPerWeek: 2, candidates: 10 });
    expect(dwSettings({ capCents: 500, proposalsPerWeek: 9 })).toMatchObject({ capCents: 50, proposalsPerWeek: 2 });
  });

  it("the weekly jobs and the daily visibility check are scheduled and handled by the datawinkel agent (no chat tasks)", () => {
    const jobs = SCHEDULE.filter((s) => s.agentId === "datawinkel");
    expect(jobs.map((j) => `${j.type} ${j.cron}`)).toEqual(["store_snapshot 37 4 * * 1", "datawinkel_lab 47 6 * * 1", "store_visibility 43 7,13,19 * * *", "datawinkel_retro 53 5 * * 0"]);
    const a = agents.get("datawinkel")!;
    expect(a.businessId).toBe("apify-store");
    for (const j of jobs) expect(typeof a.handlers[j.type]).toBe("function");
    expect(a.chatTasks).toEqual([]);
  });

  it("sends nothing outside notify.ts and writes nothing to Apify", () => {
    for (const f of ["src/lib/datawinkel.ts", "src/lib/storeVisibility.ts", "src/agents/datawinkel.ts", "src/datawinkelRoutes.ts"]) {
      const src = readFileSync(f, "utf8");
      expect(src).not.toMatch(/lib\/telegram\.js|api\.telegram\.org|sendText|sendMedia/);
      expect(src).not.toMatch(/method:\s*"(POST|PUT|DELETE|PATCH)"/);
      expect(src).not.toMatch(/new Anthropic|@anthropic-ai\/sdk/);
    }
  });
});
