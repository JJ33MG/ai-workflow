// Outliers at other channels (16 Dec): the reference list (handles, ids, links; never guessed), the ratio to the channel's
// own median per format, the top outliers and title patterns per niche, the coach's prompt lines and evidence, the hook
// scorer's clean-up, the official API calls (key or bearer, batches of 50, googleapis only) and the night schedule.
import { describe, expect, it } from "vitest";
import * as yt from "../src/integrations/youtube.js";
import {
  channelRatios, cleanHookScores, coachOutlierLines, emptyRefs, hookPrompt, MIN_RATIO, nicheStudy, normalizeRefs, outlierEvidence, parseRef, parseRefList,
} from "../src/lib/ytOutliers.js";
import { SCHEDULE } from "../src/scheduler.js";
import { agents } from "../src/agents/index.js";
import { clashes, nightTimes } from "./scheduleHelper.js";

const NOW = new Date("2026-12-16T02:23:00Z");
const ago = (d: number) => new Date(NOW.getTime() - d * 86_400_000).toISOString();
const ID = "UC" + "a".repeat(22);

describe("reference channels", () => {
  it("takes handles, channel ids and channel links; refuses video links and junk", () => {
    expect(parseRef("@Veritasium")).toBe("@veritasium");
    expect(parseRef("https://www.youtube.com/@kurzgesagt/videos")).toBe("@kurzgesagt");
    expect(parseRef(`https://youtube.com/channel/${ID}`)).toBe(ID);
    expect(parseRef(ID)).toBe(ID);
    expect(parseRef("mentourpilot")).toBe("@mentourpilot");
    expect(parseRef("https://www.youtube.com/watch?v=abc")).toBeNull();
    expect(parseRef("two words")).toBeNull();
    expect(parseRef("")).toBeNull();
  });

  it("a list: no doubles, at most 12, keeps what the API confirmed", () => {
    const known = [{ input: "@a_chan", id: ID, title: "A", uploads: "UU1", verifiedAt: "x" }];
    const r = parseRefList("@a_chan\n@b_chan, @B_chan; https://youtube.com/watch?v=1", known);
    expect(r.refs).toEqual([{ ...known[0] }, { input: "@b_chan" }]);
    expect(r.refused).toEqual(["https://youtube.com/watch?v=1"]);
    const many = parseRefList(Array.from({ length: 14 }, (_, i) => `@chan${i}x`).join("\n"));
    expect(many.refs).toHaveLength(12);
    expect(many.refused).toHaveLength(2);
  });

  it("normalizes the stored setting: every niche, bad rows out", () => {
    expect(normalizeRefs(null)).toEqual(emptyRefs());
    const n = normalizeRefs({ whatif: ["@x_chan", { input: "@y_chan", id: ID }, { nope: 1 }, "@x_chan"], other: ["@z_chan"] });
    expect(n.whatif).toEqual([{ input: "@x_chan" }, { input: "@y_chan", id: ID }]);
    expect(Object.keys(n)).toEqual(["whatif", "the-sticks", "black-box-files", "routify"]);
  });
});

const short = (i: number, views: number, age = 10 + i) => ({ id: `s${i}`, title: `Short ${i}`, publishedAt: ago(age), seconds: 40, views });
const long = (i: number, views: number) => ({ id: `l${i}`, title: `Long ${i}`, publishedAt: ago(10 + i), seconds: 900, views });

describe("ratios", () => {
  it("against the channel's own median per format; young videos and thin formats left out", () => {
    const ch = { at: NOW.toISOString(), id: ID, title: "Chan", videos: [
      ...[1000, 1000, 1000, 1000, 1000, 20000].map((v, i) => short(i, v)), short(9, 999999, 1),
      ...[50000, 60000].map((v, i) => long(i, v)),
    ] };
    const r = channelRatios(ch, NOW);
    expect(r.medians).toEqual({ short: 1000 });
    expect(r.videos).toHaveLength(6);
    expect(r.videos.find((v) => v.id === "s5")).toMatchObject({ ratio: 20, median: 1000, format: "short", url: "https://www.youtube.com/watch?v=s5", channelTitle: "Chan" });
  });

  it("per niche: top outliers by ratio (from 3x), errors kept, title patterns on the ratio", () => {
    const a = { at: NOW.toISOString(), id: "A", title: "Big", videos: [...[1e5, 1e5, 1e5, 1e5, 1e5].map((v, i) => short(i, v)), { ...short(7, 4e5), title: "What if the Sun vanished?" }] };
    const b = { at: NOW.toISOString(), id: "B", title: "Small", videos: [...[100, 100, 100, 100, 100].map((v, i) => short(i, v)), { ...short(8, 1500), title: "Could you dig through Earth?" }] };
    const s = nicheStudy("whatif", [{ ch: a, id: "A", title: "Big" }, { ch: b, id: "B", title: "Small" }, { ch: null, id: "@gone", title: "@gone", error: "YouTube kent dit kanaal niet" }], NOW);
    expect(s.top.map((v) => [v.channelTitle, v.ratio])).toEqual([["Small", 15], ["Big", 4]]);
    expect(s.top.every((v) => v.ratio >= MIN_RATIO)).toBe(true);
    expect(s.channels.map((c) => [c.title, c.videos, c.medianShort, c.error ?? null])).toEqual([["Big", 6, 1e5, null], ["Small", 6, 100, null], ["@gone", 0, null, "YouTube kent dit kanaal niet"]]);
    expect(s.patterns.map((p) => p.key)).toEqual(["question", "title-short", "number", "short"]);
    expect(s.patterns.find((p) => p.key === "question")).toMatchObject({ nA: 2, verdict: "unclear" });
  });

  it("coach lines are hypotheses with ratio, title and channel; evidence only for 10x and more", () => {
    const ch = { at: NOW.toISOString(), id: "A", title: "Big", videos: [...[100, 100, 100, 100, 100].map((v, i) => short(i, v)), { ...short(7, 2000), title: "What if the Moon fell?" }, { ...short(8, 500), title: "Five" }] };
    const s = nicheStudy("whatif", [{ ch, id: "A", title: "Big" }], NOW);
    const lines = coachOutlierLines(s);
    expect(lines).toMatch(/hypotheses/);
    expect(lines).toMatch(/- 20x: "What if the Moon fell\?" \(Big, 2k views vs median 100, short/);
    expect(coachOutlierLines(null)).toBe("");
    const ev = outlierEvidence(s);
    expect(ev).toHaveLength(1);
    expect(ev[0]).toMatchObject({ url: "https://www.youtube.com/watch?v=s7", topic: "outlier" });
    expect(ev[0].claim).toMatch(/20x/);
  });
});

describe("hook scorer", () => {
  it("prompt carries the topic, the outliers and the learnings; scores clamped, sorted, capped, deduped", () => {
    const p = hookPrompt("the-sticks", "Finn loses a tooth", null, "Episodes with a twist get 2x views.");
    expect(p.prompt).toMatch(/Finn loses a tooth/);
    expect(p.prompt).toMatch(/twist get 2x/);
    expect(p.prompt).toMatch(/5 hooks and 10 titles/);
    expect(p.system).toMatch(/no misleading clickbait/);
    const c = cleanHookScores({
      hooks: [{ text: "A", score: 140, why: "w" }, { text: "a", score: 10, why: "" }, { text: "", score: 50, why: "" }, ...Array.from({ length: 6 }, (_, i) => ({ text: `H${i}`, score: i * 10, why: "" }))],
      titles: Array.from({ length: 12 }, (_, i) => ({ text: `T${i}`, score: -5 + i, why: "" })),
    });
    expect(c.hooks.map((h) => [h.text, h.score])).toEqual([["A", 100], ["H5", 50], ["H4", 40], ["H3", 30], ["H2", 20]]);
    expect(c.titles).toHaveLength(10);
    expect(c.titles[0]).toMatchObject({ text: "T11", score: 6 });
    expect(c.titles.at(-1)!.score).toBeGreaterThanOrEqual(0);
  });
});

describe("official YouTube Data API calls", () => {
  const fake = (pages: Record<string, unknown>) => {
    const urls: { url: URL; auth: string | null }[] = [];
    const f = (async (u: string, init?: RequestInit) => {
      const url = new URL(u);
      urls.push({ url, auth: (init?.headers as Record<string, string> | undefined)?.authorization ?? null });
      const body = pages[url.pathname.split("/").pop()!];
      return new Response(JSON.stringify(typeof body === "function" ? body(url) : body), { status: 200 });
    }) as typeof fetch;
    return { f, urls };
  };

  it("channel by handle with an API key; by id with a bearer token", async () => {
    const { f, urls } = fake({ channels: { items: [{ id: ID, snippet: { title: "Mentour" }, contentDetails: { relatedPlaylists: { uploads: "UU1" } }, statistics: { subscriberCount: "5", videoCount: "9" } }] } });
    expect(await yt.lookupChannel({ key: "k1" }, "@mentourpilot", f)).toEqual({ id: ID, title: "Mentour", uploads: "UU1", subscribers: 5, videos: 9 });
    await yt.lookupChannel({ token: "t1" }, ID, f);
    expect(urls[0].url.host).toBe("www.googleapis.com");
    expect(urls[0].url.searchParams.get("forHandle")).toBe("@mentourpilot");
    expect(urls[0].url.searchParams.get("key")).toBe("k1");
    expect(urls[0].auth).toBeNull();
    expect(urls[1].url.searchParams.get("id")).toBe(ID);
    expect(urls[1].url.searchParams.get("key")).toBeNull();
    expect(urls[1].auth).toBe("Bearer t1");
  });

  it("one uploads page; videos in batches of 50, hidden view counts left out", async () => {
    const { f, urls } = fake({
      playlistItems: { items: [{ contentDetails: { videoId: "v1" } }, { contentDetails: {} }] },
      videos: (u: URL) => ({ items: u.searchParams.get("id")!.split(",").map((id, i) => ({ id, snippet: { title: id, publishedAt: "2026-12-01T00:00:00Z" }, contentDetails: { duration: "PT45S" }, statistics: i === 0 ? {} : { viewCount: "7" } })) }),
    });
    expect(await yt.recentUploadIds({ key: "k" }, "UU1", 50, f)).toEqual(["v1"]);
    expect(urls[0].url.searchParams.get("maxResults")).toBe("50");
    const vids = await yt.publicVideos({ key: "k" }, Array.from({ length: 60 }, (_, i) => `v${i}`), f);
    expect(urls.filter((u) => u.url.pathname.endsWith("/videos"))).toHaveLength(2);
    expect(vids).toHaveLength(58);
    expect(vids[0]).toEqual({ id: "v1", title: "v1", publishedAt: "2026-12-01T00:00:00Z", seconds: 45, views: 7 });
  });

  it("a refusal says which call and why", async () => {
    const f = (async () => new Response(JSON.stringify({ error: { message: "quotaExceeded" } }), { status: 403 })) as unknown as typeof fetch;
    await expect(yt.lookupChannel({ key: "k" }, "@x_chan", f)).rejects.toThrow(/channels weigerde \(HTTP 403\): quotaExceeded/);
  });
});

describe("schedule", () => {
  it("youtube_outliers runs on the marketing agent at night, before the coaches, without a clash; never a chat task", () => {
    const s = SCHEDULE.filter((x) => x.type === "youtube_outliers");
    expect(s).toHaveLength(1);
    expect(s[0].agentId).toBe("marketing");
    expect(nightTimes(s[0].cron)).toBe(true);
    expect(clashes(s[0], SCHEDULE)).toEqual([]);
    const coach = SCHEDULE.find((x) => x.type === "coach_daily")!;
    const min = (c: string) => Number(c.split(" ")[1]) * 60 + Number(c.split(" ")[0]);
    expect(min(s[0].cron)).toBeLessThan(min(coach.cron));
    const m = agents.get("marketing")!;
    expect(m.handlers.youtube_outliers).toBeTypeOf("function");
    expect(m.taskInfo?.youtube_outliers).toBeTruthy();
    expect(m.chatTasks).not.toContain("youtube_outliers");
  });
});
