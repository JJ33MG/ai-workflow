// Qualifying: the times are real drives, the grid is right, saved once and gone after the race.
import { describe, expect, it } from "vitest";
const B = "../productions/games/snow-rally/src/";
const { makeTrack } = (await import(B + "track.js")) as any, { courseOf, ORDER } = (await import(B + "courses.js")) as any, P = (await import(B + "physics.js")) as any, Q = (await import(B + "qualify.js")) as any, C = (await import(B + "career.js")) as any, { openSave } = (await import(B + "save.js")) as any;

describe("qualifying", { timeout: 60000 }, () => {
  it("ends after one lap or after about half a minute of our reference driver, on a free straight piece of road", () => {
    for (const k of ORDER) {
      const T = makeTrack(courseOf(k)), R = P.referenceRun(T), end = Q.qualyEnd(T, R.time);
      if (T.loop) expect(end).toBe(T.marks.line + T.loop); else { expect(end).toBeLessThan(T.finish * 0.55); expect(T.gaps.some((g: any) => end > g.a - 60 && end < g.b + 130)).toBe(false); }
      const times = Q.qualyRuns(T, R.time, 7, "beginner").map((r: any) => r.time); expect(Math.min(...times)).toBeGreaterThan(28); expect(Math.max(...times)).toBeLessThan(75);
    }
  });
  it("gives every driver the time of a real drive, the same every time, faster on a higher level", () => {
    const T = makeTrack(courseOf("canyon")), ref = P.referenceRun(T).time, sum = (l: any[]) => l.reduce((a, x) => a + x.time, 0), at = (lv: string) => { const r = C.nextRace({ ...C.newCareer(5, lv), calendar: ["canyon"] }); return Q.qualyRuns(T, ref, r.seed, lv, r.drivers); };
    const a = at("beginner"), p = at("professional"); expect(at("beginner")).toEqual(a); expect(sum(p)).toBeLessThan(sum(at("amateur"))); expect(sum(at("amateur"))).toBeLessThan(sum(a));
    for (const r of a) { expect(r.at.every((t: number, i: number) => !i || t >= r.at[i - 1])).toBe(true); expect(Q.timeAt(r, Q.qualyEnd(T, ref), T.start)).toBeCloseTo(r.time, 0); }
  });
  it("orders the grid by time; skipping means last", () => {
    const runs = [{ id: "a", time: 50 }, { id: "b", time: 40 }, { id: "c", time: 60 }, { id: "d", time: 45 }];
    expect(Q.gridOf(runs, 47)).toEqual({ order: ["b", "d", "player", "a", "c"], times: [40, 45, 47, 50, 60] }); expect(Q.gridOf(runs, null).order[4]).toBe("player"); expect(Q.gridOf(runs, 39).order[0]).toBe("player");
    expect(Q.placesOf(Q.gridOf(runs, 47), ["a", "b", "c", "d"])).toEqual({ player: 3, rivals: [4, 1, 5, 2] });
  });
  it("puts the cars on the road in that order, on every course, apart from each other", () => {
    for (const k of ORDER) { const T = makeTrack(courseOf(k)); for (let me = 1; me <= 5; me++) {
      const rest = [1, 2, 3, 4, 5].filter((x) => x !== me), list = P.makeRivals(T, 90, 1, "amateur", 4, [], { player: me, rivals: rest }), all = [...list.map((a: any, i: number) => ({ s: a.s, d: a.d, at: rest[i] })), { s: T.start, d: 2.1, at: me }].sort((a, b) => b.s - a.s);
      expect(all.map((a) => a.at)).toEqual([1, 2, 3, 4, 5]); expect(all[4].s).toBeGreaterThan(2); for (let i = 1; i < 5; i++) expect(Math.hypot(all[i - 1].s - all[i].s, all[i - 1].d - all[i].d)).toBeGreaterThan(5);
    } }
  });
  it("is saved at once, only once, survives closing and is gone after the race", () => {
    const m = new Map<string, string>(), io = { load: (k: string, d: any) => (m.has(k) ? JSON.parse(m.get(k)!) : d), save: (k: string, v: any) => void m.set(k, JSON.stringify(v)) }, open = () => openSave(io, { local: (k: string) => m.get(k) ?? null });
    let app = open(); app.start("beginner"); const r = app.nextRace(), ids = r.drivers.map((d: any) => d.id), grid = { order: [ids[0], "player", ids[1], ids[2], ids[3]], times: [40, 41, 42, 43, 44] }; expect(r.grid).toBeNull();
    app.setGrid(grid); app = open(); expect(app.nextRace().grid).toEqual(grid); app.setGrid({ order: ["player", ...ids], times: [1, 40, 42, 43, 44] }); expect(app.nextRace().grid).toEqual(grid);
    app.finishRace({ course: r.course, medal: null, cars: ["player", ...ids].map((who, i) => ({ who, place: i + 1, time: 90 + i, crashes: 0 })) }); expect(app.career.results.length).toBe(1); app.proceed(); app = open(); expect(app.nextRace().grid).toBeNull();
  });
  it("ignores a broken grid in a save, the season stays", () => {
    const c = C.newCareer(3, "amateur"); for (const grid of [1, {}, { round: 0, order: ["x"] }, { round: 0, order: ["player", "player", "player", "player", "player"], times: [] }, { round: 4, order: C.nextRace(c).drivers.map((d: any) => d.id).concat("player"), times: [] }]) { const k = C.cleanCareer({ ...c, grid }); expect(k).not.toBeNull(); expect(C.nextRace(k).grid).toBeNull(); }
  });
});
