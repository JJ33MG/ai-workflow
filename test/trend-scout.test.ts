// Trend scouting (Jarne, 22 Dec): the parsers of the public trend sources, the score, the evidence rows, picking the
// best, and the collector over a fake network (no test reaches the internet): failures stay per source, a day's cache,
// sources switched off, YouTube only with read access and its key never in an error.
import { describe, expect, it } from "vitest";
import {
  SKIPPED_TREND_SOURCES, parseHnHits, parseProductHuntFeed, parseRedditTop, parseYoutubePopular, pickTrends, signalText, toTrendEvidence, trendLine, trendScore,
  type TrendItem,
} from "../src/lib/trendScout.js";
import { collectTrends, trendCache } from "../src/integrations/trendSources.js";
import { TFIX, trendFetch } from "./trendFixtures.js";

const NOW = new Date("2026-12-22T12:00:00Z");

describe("trend parsers", () => {
  it("Product Hunt's Atom feed: title, link, tagline, position, age", () => {
    const items = parseProductHuntFeed(TFIX.ph, NOW);
    expect(items).toHaveLength(2);
    expect(items[0]).toMatchObject({ source: "producthunt", title: "Clipwise & Co", url: "https://www.producthunt.com/products/clipwise", rank: 1, detail: "Turn depositions into short video exhibits" });
    expect(items[0].ageHours).toBeCloseTo(6, 0);
    expect(parseProductHuntFeed("<html>not a feed</html>", NOW)).toEqual([]);
    expect(parseProductHuntFeed(undefined as unknown as string, NOW)).toEqual([]);
  });

  it("HN front page and Show HN: discussion link, points, comments, linked site", () => {
    const front = parseHnHits(TFIX.hnFront, "hn-front", NOW);
    expect(front[0]).toMatchObject({ source: "hn-front", url: "https://news.ycombinator.com/item?id=901", points: 420, comments: 180, detail: "link: example.com", rank: 1 });
    expect(front[0].ageHours).toBeCloseTo(4, 0);
    expect(parseHnHits({ nope: 1 }, "show-hn", NOW)).toEqual([]);
    expect(parseHnHits(TFIX.showHn, "show-hn", NOW)[0].topic).toBe("Show HN");
  });

  it("Reddit top of the day: drops stickied, NSFW and mod posts", () => {
    const items = parseRedditTop(TFIX.reddit, "SideProject", NOW);
    expect(items.map((i) => i.title)).toEqual(["I made $4k in a month selling court animation templates"]);
    expect(items[0]).toMatchObject({ topic: "r/SideProject", points: 950, comments: 210, url: "https://www.reddit.com/r/SideProject/comments/a1/x/" });
    expect(parseRedditTop(null, "x", NOW)).toEqual([]);
  });

  it("YouTube mostPopular: views, channel and age", () => {
    const items = parseYoutubePopular(TFIX.youtube, "US", NOW);
    expect(items[0]).toMatchObject({ source: "youtube-trending", url: "https://www.youtube.com/watch?v=vid1", views: 2_400_000, detail: "kanaal: Faceless Facts", topic: "US" });
    expect(parseYoutubePopular({ items: [{ id: 5 }] }, "US", NOW)).toEqual([]);
  });
});

describe("trend score and rows", () => {
  const item = (over: Partial<TrendItem>): TrendItem => ({ source: "hn-front", title: "t", url: "https://news.ycombinator.com/item?id=1", detail: "", points: 100, comments: 10, views: null, rank: 1, ageHours: 10, topic: "voorpagina", postedAt: null, ...over });

  it("faster rising scores higher; the score stays 0-100", () => {
    expect(trendScore(item({ points: 300, ageHours: 3 }))).toBeGreaterThan(trendScore(item({ points: 300, ageHours: 48 })));
    expect(trendScore(item({ points: 1e9, comments: 1e9, ageHours: 1 }))).toBe(100);
    expect(trendScore(item({ points: 0, comments: 0 }))).toBe(0);
    expect(trendScore(item({ source: "producthunt", points: null, comments: null, rank: 1 }))).toBeGreaterThan(trendScore(item({ source: "producthunt", points: null, comments: null, rank: 10 })));
  });

  it("the signal always has a number and the row is kind trend", () => {
    const t = parseHnHits(TFIX.hnFront, "hn-front", NOW)[0];
    expect(signalText(t)).toMatch(/Hacker News voorpagina #1 · 420 punten · 180 reacties · 105 punten\/uur · 4 u oud/);
    const e = toTrendEvidence(t)!;
    expect(e).toMatchObject({ kind: "trend", source: "trend:hn-front", url: "https://news.ycombinator.com/item?id=901", answers: null });
    expect(e.demandScore).toBe(trendScore(t));
    expect(e.amount).toMatch(/^trendscore \d+\/100/);
    expect(trendLine({ what: e.what, demand: e.demand, demandScore: e.demandScore, url: e.url })).toContain("TRENDING:");
    expect(toTrendEvidence(item({ url: "not a url" }))).toBeNull();
  });

  it("picking: no known URLs, no near-duplicate titles, a minimum score, a cap per source", () => {
    const names = ["Rust compiler rewrite", "Solar panel marketplace", "Legal deposition summaries", "Dentist booking robot", "Trucking invoice parser", "Wedding video editor", "Roofing estimate app", "Pet insurance quotes"];
    const many = names.map((t, i) => item({ title: t, url: `https://news.ycombinator.com/item?id=${i}`, points: 500 - i }));
    const picked = pickTrends([...many, item({ title: "Rust compiler rewrite!", url: "https://news.ycombinator.com/item?id=99" }), item({ title: "weak", url: "https://x.com/a", points: 1, comments: 0, ageHours: 100 })],
      { known: new Set(["https://news.ycombinator.com/item?id=1"]), perSource: 4 });
    expect(picked).toHaveLength(4);
    expect(picked.map((p) => p.url)).not.toContain("https://news.ycombinator.com/item?id=1");
    expect(picked.some((p) => p.title === "weak")).toBe(false);
  });

  it("the skipped sources say why (TikTok, Instagram, Exploding Topics, Indie Hackers, Acquire, Flippa)", () => {
    expect(SKIPPED_TREND_SOURCES.map((s) => s.name)).toEqual(["TikTok Creative Center", "Instagram", "Exploding Topics", "Indie Hackers", "Acquire.com", "Flippa"]);
    for (const s of SKIPPED_TREND_SOURCES) expect(s.why.length).toBeGreaterThan(10);
  });
});

describe("collecting trends (fake network)", () => {
  it("reads every source, reports per source, and never sends the YouTube key in an error", async () => {
    const seen: string[] = [];
    const r = await collectTrends({ fetch: trendFetch({ seen }), now: NOW, youtube: { key: "SECRET123" }, sleep: async () => {} });
    expect(r.status.producthunt).toMatchObject({ ok: true, found: 2 });
    expect(r.status["hn-front"]?.ok).toBe(true);
    expect(r.status["reddit-top"]).toMatchObject({ ok: true, calls: 5 });
    expect(r.status["youtube-trending"]).toMatchObject({ ok: true, calls: 2 });
    expect(seen.some((u) => u.includes("chart=mostPopular") && u.includes("regionCode=GB"))).toBe(true);
    // Only these hosts are ever asked.
    expect(new Set(seen.map((u) => new URL(u).hostname))).toEqual(new Set(["www.producthunt.com", "hn.algolia.com", "www.reddit.com", "www.googleapis.com"]));

    const bad = await collectTrends({ fetch: trendFetch({ refuse: ["googleapis", "reddit"] }), now: NOW, youtube: { key: "SECRET123" }, sleep: async () => {} });
    expect(bad.status["youtube-trending"]).toMatchObject({ ok: false, calls: 1 }); // a 429 stops the source
    expect(JSON.stringify(bad.status)).not.toContain("SECRET123");
    expect(bad.status["reddit-top"]?.ok).toBe(false);
    expect(bad.status["hn-front"]?.ok).toBe(true);
  });

  it("YouTube with a linked channel's token uses a Bearer header; without access it is reported, not fetched", async () => {
    const headers: string[] = [];
    const f = trendFetch({ headers });
    await collectTrends({ fetch: f, now: NOW, youtube: { token: "tok" }, sleep: async () => {}, off: ["producthunt", "hn-front", "show-hn", "reddit-top"] });
    expect(headers).toContain("Bearer tok");
    const seen: string[] = [];
    const r = await collectTrends({ fetch: trendFetch({ seen }), now: NOW, youtube: null, sleep: async () => {} });
    expect(r.status["youtube-trending"]).toMatchObject({ ok: false, calls: 0 });
    expect(seen.some((u) => u.includes("googleapis"))).toBe(false);
  });

  it("a day's cache: the second run asks nothing; switched-off sources are not asked", async () => {
    const store = {};
    const seen: string[] = [];
    await collectTrends({ fetch: trendFetch({ seen }), now: NOW, cache: trendCache(store, NOW), sleep: async () => {} });
    const asked = seen.length;
    const r = await collectTrends({ fetch: trendFetch({ seen }), now: new Date(NOW.getTime() + 3600_000), cache: trendCache(store, new Date(NOW.getTime() + 3600_000)), sleep: async () => {} });
    expect(seen.length).toBe(asked);
    expect(r.status.producthunt?.cached).toBe(1);
    const seen2: string[] = [];
    await collectTrends({ fetch: trendFetch({ seen: seen2 }), now: NOW, off: ["reddit-top", "producthunt"], sleep: async () => {} });
    expect(seen2.some((u) => u.includes("reddit") || u.includes("producthunt"))).toBe(false);
  });
});
