import { describe, expect, it } from "vitest";
import { due, END, enrol, type Enrolled, follow, lengthFor, maybeYoung, nextTopics, oddsView, type QuickChannel, quickChannel, quickMedian, quickResults, rate, results, TOPICS, verdict, window } from "../src/lib/ytOdds.js";

const NOW = new Date("2026-12-30T08:24:00Z"), AFTER = new Date(`${END}T09:00:00Z`);
const ago = (d: number, from = NOW) => new Date(from.getTime() - d * 86_400_000).toISOString();
const prof = (age: number, videos = 5, views = 0) => ({ id: "c", title: "c", uploads: "UU", subscribers: 5, videos, createdAt: ago(age), views, country: null, about: "" });
const vid = (id: string, d: number, seconds = 900, views = 1) => ({ id, title: id, publishedAt: ago(d), seconds, views });
const en = (id: string, topic: string, median: number | null, over: Partial<Enrolled> = {}): Enrolled => ({ id, topic, title: id, startAt: ago(20), enrolledAt: ago(0), videoIds: ["v"], fits: true, ...(median == null ? {} : { result: { at: ago(0), median, gone: 0 } }), ...over });

describe("who joins the study", () => {
  it("does not look at views; an older channel with few videos may still be new", () => {
    expect(maybeYoung([prof(30, 500), prof(900, 8), prof(900, 400)], NOW)).toHaveLength(2);
  });
  it("starts counting at the first long video, keeps only the window's long uploads", () => {
    const e = enrol(prof(900, 5), "maps", [vid("a", 1), vid("b", 3), vid("c", 8), vid("d", 40), vid("s", 4, 50)], true, NOW)!;
    expect(e.videoIds.sort()).toEqual(["b", "c"]);
    expect(e.startAt).toBe(ago(40));
    expect(enrol(prof(900), "maps", [vid("b", 3), vid("d", 200)], true, NOW)).toBeNull();      // long at it already
    expect(enrol(prof(900, 400), "maps", [vid("b", 3)], false, NOW)).toBeNull();               // start out of sight, old channel
    expect(enrol(prof(30), "maps", [vid("a", 1)], true, NOW)).toBeNull();                      // nothing in the window
  });
  it("samples fresh uploads, in turn, both lengths", () => {
    const w = window(NOW);
    expect([w.after.toISOString(), w.before.toISOString()]).toEqual([ago(9), ago(2)]);
    expect([0, 1, 2, 3].map((i) => lengthFor(i, 0))).toEqual(["medium", "long", "medium", "long"]);
    expect(lengthFor(0, 1)).toBe("long");
    expect(nextTopics({ battles: { at: ago(0), n: 1 } }).map((t) => t.id)).not.toContain("battles");
    expect(TOPICS.flatMap((t) => t.queries).some((q) => /explained|documentary/.test(q))).toBe(false);
  });
});

describe("the outcome", () => {
  it("is due after 30 days; a deleted video counts as nobody watched", () => {
    const c = en("a", "maps", null, { enrolledAt: ago(30), videoIds: ["x", "gone", "y"] });
    expect(due([c, en("b", "maps", null, { enrolledAt: ago(29) }), en("d", "maps", 5, { enrolledAt: ago(40) })], NOW).map((x) => x.id)).toEqual(["a"]);
    expect(follow(c, new Map([["x", 9000], ["y", 100]]), NOW).result).toMatchObject({ median: 100, gone: 1 });
  });
  it("a channel four times as easy to find weighs a quarter", () => {
    const r = rate([en("busy", "maps", 9000, { videoIds: ["1", "2", "3", "4"] }), en("calm", "maps", 10)]);
    expect(r.p).toBeCloseTo(0.2);
    expect(r.nEff).toBeCloseTo(1.5625 / 1.0625);
  });
});

const study = (share: (topic: string, i: number) => boolean, n = 100) => TOPICS.flatMap((t) => Array.from({ length: n }, (_, i) => en(`${t.id}${i}`, t.id, share(t.id, i) ? 20_000 : 10)));
describe("the verdict", () => {
  it("says nothing and shows no score before the end, or while a channel is unread", () => {
    const list = study((t) => t === "maps");
    expect(verdict(list, NOW)).toEqual({ state: "loopt", ids: [] });
    expect(JSON.stringify(oddsView({ startedAt: "", at: ago(0), channels: list, runs: {} }, NOW))).not.toMatch(/pct|low|high|median/);
    expect(verdict([...list, en("open", "maps", null)], AFTER).state).toBe("loopt");
  });
  it("names a clear winner, calls a small lead a tie, and refuses too few channels", () => {
    expect(verdict(study((t, i) => i < (t === "maps" ? 45 : 10)), AFTER)).toEqual({ state: "winnaar", ids: ["maps"] });
    expect(verdict(study((t, i) => i < (t === "maps" ? 18 : 10)), AFTER).state).toBe("gelijkspel");
    expect(verdict(study((t) => t === "maps", 30), AFTER).state).toBe("te weinig");
    expect(oddsView({ startedAt: "", at: ago(0), channels: study((t, i) => i < (t === "maps" ? 45 : 10)), runs: {} }, AFTER)).toMatchObject({ state: "winnaar", winners: ["Landen en kaarten"] });
  });
  it("almost never crowns a subject by luck when all are equal", () => {
    let seed = 7; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    let false_ = 0;
    for (let i = 0; i < 200; i++) if (verdict(study(() => rnd() < 0.1, 70), AFTER).state === "winnaar") false_++;
    expect(false_).toBeLessThanOrEqual(10);
  });
  it("leaves unfit and doubtful channels out of the score, but counts the doubtful ones", () => {
    const r = results([en("a", "maps", 9000), en("b", "maps", 1, { fits: null }), en("c", "maps", 1, { fits: false })]).find((x) => x.id === "maps")!;
    expect(r).toMatchObject({ enrolled: 1, unclear: 1, pct: 100 });
  });
});

describe("the quick look", () => {
  const q = (id: string, topic: string, views: number[], fits: boolean | null = true): QuickChannel => ({ id, topic, title: id, subscribers: 1, startAt: ago(60), startKnown: true, fits, videos: views.map((v, i) => ({ title: "t", days: 20 + i, seconds: 900, views: v })) });
  it("keeps young channels whatever their views, and judges settled videos only", () => {
    const c = quickChannel(prof(900), "heists", [vid("a", 3, 900, 9e6), vid("b", 20, 900, 4), vid("c", 30, 900, 8), vid("d", 40, 900, 6), vid("s", 20, 50, 1e6)], true, NOW)!;
    expect(c.videos).toHaveLength(4);
    expect(quickMedian(c)).toBe(6);
    expect(quickMedian({ ...c, videos: c.videos.slice(1) })).toBeNull();
    expect(quickChannel(prof(900), "heists", [vid("a", 3), vid("z", 300)], true, NOW)).toBeNull();
  });
  it("counts who works out of who could be judged", () => {
    const r = quickResults([q("a", "heists", [9000, 9000, 1]), q("b", "heists", [1, 2, 3]), q("c", "heists", [9000, 9000, 9000], null), q("d", "heists", [9000])]).find((x) => x.id === "heists")!;
    expect(r).toMatchObject({ found: 4, fits: 3, n: 2, works: 1, pct: 50 });
  });
});
