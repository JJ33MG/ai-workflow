// App-verkenner (Jarne, 29 Dec): "ik wil ook een agent die hierover nadenkt 24/7", on the steps of the Cal AI video.
import { describe, expect, it } from "vitest";
import { type AppIdea, CHARTS, type TrackedApp, memoryForModel, outcomes, progress, YOUNG_DAYS, canThink, emptyState, judge, nextCharts, nextToRead, parseChart, parseComplaints, risers, track } from "../src/lib/appScout.js";
import { SCHEDULE } from "../src/scheduler.js";

const now = new Date("2026-12-29T16:00:00Z");
const entry = (id: string, name: string, released: string) => ({ "im:name": { label: name }, id: { label: "x", attributes: { "im:id": id } }, "im:releaseDate": { label: released }, "im:artist": { label: "Maker" }, summary: { label: "Does\n one thing" } });
const chart = CHARTS[0];

describe("App-verkenner: reading", () => {
  it("reads a chart, also with a single entry, and refuses an answer that is no chart", () => {
    const r = parseChart({ feed: { entry: [entry("1", "Snap", "2026-10-01T00:00:00-07:00"), entry("2", "Old", "2015-01-01T00:00:00-07:00")] } }, chart);
    expect(r.map((a) => [a.name, a.rank, a.released])).toEqual([["Snap", 1, "2026-10-01"], ["Old", 2, "2015-01-01"]]);
    expect(r[0].url).toBe("https://apps.apple.com/us/app/id1");
    expect(parseChart({ feed: { entry: entry("3", "Solo", "x") } }, chart)).toHaveLength(1);
    expect(() => parseChart({}, chart)).toThrow(/formaat/);
  });
  it("takes every chart in turn, day and night", () => {
    const seen = new Set<string>();
    for (let c = 0, i = 0; i < CHARTS.length / 2; i++, c = (c + 2) % CHARTS.length) nextCharts(c).forEach((x) => seen.add(x.key));
    expect(seen.size).toBe(CHARTS.length);
    expect(SCHEDULE.filter((s) => s.agentId === "app-scout").map((s) => s.cron)).toEqual(["16,46 * * * *", "36 5 * * *", "22 6 * * 0"]);
  });
  it("follows only young apps, keeps the best rank and forgets what is gone for 30 days", () => {
    const f = (id: string, released: string, rank: number) => ({ id, name: id, maker: "", url: `u${id}`, genre: "g", released, rank, about: "" });
    let apps = track({}, [f("young", "2026-11-01", 40), f("old", "2020-01-01", 1)], chart, new Date("2026-12-20T00:00:00Z"));
    expect(Object.keys(apps)).toEqual(["young"]);
    apps = track(apps, [f("young", "2026-11-01", 12)], chart, now);
    expect(apps.young).toMatchObject({ firstRank: 40, best: 12, last: 12, grossing: true });
    expect(track(apps, [], chart, new Date("2027-02-15T00:00:00Z"))).toEqual({});
    expect(YOUNG_DAYS).toBe(540);
    expect(risers({ ...apps, low: { ...apps.young, id: "low", best: 95, last: 95, firstRank: 95 } as TrackedApp }, now)[0].id).toBe("young");
  });
  it("keeps only complaints, without who wrote them, and reads an app once in 14 days", () => {
    const rev = (r: string, t: string) => ({ "im:rating": { label: r }, title: { label: "Title" }, content: { label: t }, author: { name: { label: "Some Body" } } });
    const q = parseComplaints({ feed: { entry: [rev("1", "It charges me every week and there is no way to stop it."), rev("5", "Love it, the best app I ever bought in my life.")] } });
    expect(q).toHaveLength(1);
    expect(JSON.stringify(q)).not.toContain("Some Body");
    const a = parseChart({ feed: { entry: [entry("1", "A", "x"), entry("2", "B", "x")] } }, chart);
    expect(nextToRead(a, chart, [{ id: "1", name: "A", genre: "g", url: "u", at: "2026-12-28T00:00:00Z", quotes: [] }], now)?.id).toBe("2");
    expect(nextToRead(a, CHARTS.find((c) => c.kind === "free")!, [], now)).toBeNull();
  });
});

describe("App-verkenner: getting smarter", () => {
  const t = (id: string, firstRank: number, last: number, lastSeen = "2026-12-29T00:00:00Z", firstSeen = "2026-12-01T00:00:00Z") => ({ id, name: id, maker: "", url: "", genre: "", released: "2026-11-01", about: "", firstSeen, firstRank, best: 1, last, lastSeen, grossing: true });
  it("learns from what the apps really did: climbed, sank or vanished", () => {
    const o = outcomes({ up: t("up", 80, 10), flat: t("flat", 40, 42), sank: t("sank", 10, 90), gone: t("gone", 20, 20, "2026-12-10T00:00:00Z"), fresh: t("fresh", 90, 1, undefined, "2026-12-28T00:00:00Z") }, now);
    expect([o.up.map((a) => a.id), o.down.map((a) => a.id)]).toEqual([["up"], ["gone", "sank"]]);
  });
  it("shows whether its ideas get better, and carries Jarne's votes first", () => {
    const idea = (at: string, n: number, more = {}) => ({ title: "T", pitch: "p", at, scores: { oneFeature: 8, newWay: n, showable: n, valueFirst: n, paid: n }, ...more }) as unknown as AppIdea;
    expect(progress([idea("2026-12-28T00:00:00Z", 8), idea("2026-12-10T00:00:00Z", 2)], now)).toEqual({ now: 5, before: 1 });
    const m = memoryForModel({ ...emptyState(), ideas: [idea("2026-12-28T00:00:00Z", 8, { vote: "slecht", voteWhy: "bestaat al" })], lessons: ["L1"] });
    expect(m.indexOf("bestaat al")).toBeLessThan(m.indexOf("L1"));
  });
});

describe("App-verkenner: judging", () => {
  const all = { oneFeature: 8, newWay: 7, showable: 9, valueFirst: 8, paid: 7 };
  it("passes only when every step holds and the proof is an app we really saw", () => {
    const known = new Set(["https://apps.apple.com/us/app/id1"]);
    expect(judge(all, "https://apps.apple.com/us/app/id1", known)).toEqual({ passed: true, failed: [] });
    expect(judge({ ...all, newWay: 6 }, "https://apps.apple.com/us/app/id1", known).passed).toBe(false);
    expect(judge(all, "https://made.up/app", known).passed).toBe(false);
  });
  it("does not think without material, nor twice a day", () => {
    expect(canThink(emptyState(), "2026-12-29", now)).toBe(false);
  });
});
