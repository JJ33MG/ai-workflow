// Young channels that take off (29 Dec): who counts, the numbers per channel, and the merge of several runs.
import { describe, expect, it } from "vitest";
import { examplesFor, mergeNewcomers, newcomer, NICHE_QUERIES, nightQueries, withAutoRefs, youngOnes } from "../src/lib/ytNewcomers.js";
import { channelProfiles, searchChannelIds } from "../src/integrations/youtube.js";
import { clashes, nightTimes } from "./scheduleHelper.js";
import { SCHEDULE } from "../src/scheduler.js";

const NOW = new Date("2026-12-29T14:00:00Z");
const ago = (d: number) => new Date(NOW.getTime() - d * 86_400_000).toISOString();
const ch = (id: string, age: number, views: number, videos = 10) => ({ id, title: id, uploads: `UU${id}`, subscribers: 100, videos, createdAt: ago(age), views, country: null, about: "" });
const vid = (id: string, d: number, views: number, seconds = 600) => ({ id, title: id, publishedAt: ago(d), seconds, views });

describe("young channels", () => {
  it("only young channels that people already watch, fastest first", () => {
    expect(youngOnes([ch("old", 400, 9e6), ch("slow", 100, 50_000), ch("fast", 10, 40_000), ch("unseen", 10, 500), ch("one", 5, 90_000, 1)], NOW).map((c) => c.id)).toEqual(["fast", "slow"]);
  });
  it("counts the last 14 days, the format, the median and how much hangs on one hit", () => {
    const n = newcomer(ch("a", 30, 100_000), [vid("x", 2, 8000), vid("y", 10, 1000), vid("z", 20, 1000, 30)], ["q"], NOW)!;
    expect(n).toMatchObject({ views14: 9000, uploads14: 2, format: "long", medianViews: 1000, topShare: 80, ageDays: 30 });
    expect(newcomer(ch("b", 30, 1), [], [], NOW)).toBeNull();
  });
  it("many busy Shorts channels never push the long-form ones out of the list", () => {
    const short = Array.from({ length: 260 }, (_, i) => newcomer(ch(`s${i}`, 30, 9e6), [vid("x", 2, 9e6, 30)], ["q"], NOW)!);
    const long = newcomer(ch("l", 30, 50_000), [vid("y", 2, 20_000)], ["q"], NOW)!;
    const m = mergeNewcomers(short, [long], NOW);
    expect(m.some((c) => c.id === "l")).toBe(true);
    expect(m).toHaveLength(201);
  });
  it("adds runs together and replaces a channel found again", () => {
    const one = newcomer(ch("a", 30, 100_000), [vid("x", 2, 10)], ["q1"], NOW)!;
    const again = newcomer(ch("a", 31, 200_000), [vid("x", 3, 99)], ["q2"], NOW)!;
    const m = mergeNewcomers([one, { ...one, id: "gone", readAt: ago(60) }], [again], NOW);
    expect(m).toHaveLength(1);
    expect(m[0]).toMatchObject({ views14: 99, foundBy: ["q1", "q2"] });
  });
  it("asks the official API: most viewed since the date, each channel once", async () => {
    const urls: string[] = [];
    const f = (async (u: string) => { urls.push(u); return new Response(JSON.stringify(u.includes("/search") ? { items: [{ snippet: { channelId: "A" } }, { snippet: { channelId: "A" } }] }
      : { items: [{ id: "A", snippet: { title: "A", publishedAt: ago(9) }, contentDetails: { relatedPlaylists: { uploads: "UUA" } }, statistics: { viewCount: "7" } }] })); }) as unknown as typeof fetch;
    expect(await searchChannelIds({ key: "k" }, "maps", new Date(ago(14)), "medium", f)).toEqual(["A"]);
    expect(urls[0]).toMatch(/order=viewCount.*publishedAfter=2026-12-15.*videoDuration=medium/);
    expect((await channelProfiles({ key: "k" }, ["A"], f))[0]).toMatchObject({ id: "A", views: 7, createdAt: ago(9) });
  });
});

const steady = (id: string, views = 9000, q = "history documentary") => newcomer(ch(id, 30, 100_000), [1, 4, 8, 12, 20].map((d) => vid(`${id}${d}`, d, views, 1500)), [q], NOW)!;

describe("examples for our own channels", () => {
  it("steadily watched, active, right format and niche; one lucky hit is no example", () => {
    const hit = newcomer(ch("hit", 30, 100_000), [vid("h", 1, 90_000), ...[2, 3, 4, 5].map((d) => vid(`p${d}`, d, 5000))], ["history documentary"], NOW)!;
    const l = [steady("ok"), steady("weak", 140), steady("other", 9000, "cooking"), hit];
    expect(examplesFor("black-box-files", l).map((c) => c.id)).toEqual(["ok"]);
    expect(examplesFor("whatif", l)).toEqual([]);
  });
  it("Jarne's own channels always stay; the automatic ones are renewed", () => {
    const r = withAutoRefs([{ input: "@mine" }, { input: "old", id: "old", auto: "x" }], Array.from({ length: 12 }, (_, i) => steady(`c${i}`)), NOW);
    expect(r[0].input).toBe("@mine");
    expect(r).toHaveLength(9);
    expect(r.some((x) => x.input === "old")).toBe(false);
  });
  it("every query gets its turn; the night job clashes with nothing", () => {
    const seen = new Set(Array.from({ length: 10 }, (_, d) => nightQueries("whatif", new Date(NOW.getTime() + d * 86_400_000))).flat());
    expect([...seen].sort()).toEqual([...NICHE_QUERIES.whatif.queries].sort());
    const job = SCHEDULE.find((x) => x.type === "youtube_learn")!;
    expect(nightTimes(job.cron)).toBe(true);
    expect(clashes(job, SCHEDULE)).toEqual([]);
  });
});
