// Nordlight Rally (productions/games/snow-rally): the pure logic behind the daily stage, the medals and the ghost.
import { describe, expect, it } from "vitest";
// @ts-expect-error plain JavaScript module of the game, no types
import * as L from "../productions/games/snow-rally/src/logic.js";
// @ts-expect-error plain JavaScript module of the game, no types
import { makeTrack } from "../productions/games/snow-rally/src/track.js";
// @ts-expect-error plain JavaScript module of the game, no types
import * as P from "../productions/games/snow-rally/src/physics.js";
// @ts-expect-error plain JavaScript module of the game, no types
import { race } from "../productions/games/snow-rally/tools/sim.mjs";
// @ts-expect-error plain JavaScript module of the game, no types
import { COURSES, ORDER, WORLDS, courseOf } from "../productions/games/snow-rally/src/courses.js";
// @ts-expect-error plain JavaScript module of the game, no types
import { ram, races } from "../productions/games/snow-rally/tools/solid.mjs";

describe("snow rally: daily stage", () => {
  it("is the same all day (UTC) and new the next day", () => {
    const a = new Date("2026-12-30T00:00:01Z"), b = new Date("2026-12-30T23:59:59Z"), c = new Date("2026-12-31T00:00:00Z");
    expect(L.dailySeed(a)).toBe(L.dailySeed(b));
    expect(L.dailySeed(c)).not.toBe(L.dailySeed(b));
    expect(L.untilNextDay(b)).toBe(1000);
    expect(L.stageName(L.dailySeed(a))).toBe(L.stageName(L.dailySeed(b)));
  });
  it("can be driven to the finish without a crash in 60 to 100 seconds, in snow and desert", () => { // the whole month: tools/ref.mjs
    for (let d = 1; d <= 6; d++) {
      const r = P.dailyTrack(L.dailySeed(new Date(Date.UTC(2027, 0, d))), d % 2 ? "snow" : "desert", makeTrack).ref;
      expect(r.done, `day ${d}`).toBe(true);
      expect(r.crashes, `day ${d}`).toBe(0);
      expect(r.time, `day ${d}`).toBeGreaterThan(60);
      expect(r.time, `day ${d}`).toBeLessThan(100);
    }
  }, 60_000);
});

describe("snow rally: medals", () => {
  const m = L.medalTimes(80);
  it("gives gold, silver, bronze or nothing", () => {
    expect(m).toEqual({ gold: 87.2, silver: 92.8, bronze: 100 });
    expect([87.2, 87.21, 92.81, 100.01].map((t) => L.medalFor(t, m))).toEqual(["gold", "silver", "bronze", null]);
    expect(L.medalFor(0, m)).toBeNull();
  });
  it("names the next medal and what is missing", () => {
    expect(L.nextMedal(94.8, m)).toEqual({ medal: "silver", missing: 2 });
    expect(L.nextMedal(120, m).medal).toBe("bronze");
    expect(L.nextMedal(80, m)).toBeNull();
  });
  it("writes times without rounding into 60 seconds", () => {
    expect(L.formatTime(59.999)).toBe("1:00.00");
    expect(L.formatTime(87.128)).toBe("1:27.13");
    expect(L.formatDelta(-0.4)).toBe("−0.40");
  });
});

describe("snow rally: ghost", () => {
  const rec = new L.GhostRecorder();
  for (let i = 1; i <= 600; i++) rec.push(i / 60, i * 0.5, 1.5, 0, 0.1); // 30 m/s for 10 s
  const g = JSON.parse(JSON.stringify(rec.pack(10)));
  it("plays back the recorded run", () => {
    expect(L.validGhost(g)).toBe(true);
    const p = L.ghostAt(g, 5);
    expect(p.s).toBeCloseTo(150, 0); expect(p.d).toBeCloseTo(1.5); expect(p.yaw).toBeCloseTo(0.1);
    expect(L.ghostAt(g, 99).s).toBeCloseTo(300, 0);
    expect(L.ghostTimeAt(g, 150)).toBeCloseTo(5, 1);
    expect(L.ghostTimeAt(g, 9999)).toBeNull();
  });
  it("keeps the faster run and refuses broken saves", () => {
    const slow = { ...g, time: 12 };
    expect(L.betterGhost(g, slow)).toBe(g); expect(L.betterGhost(slow, g)).toBe(g); expect(L.betterGhost(null, slow)).toBe(slow);
    for (const bad of [null, {}, { v: 1, time: 5, data: [1, 2, 3] }, { v: 2, time: 5, data: g.data }]) expect(L.validGhost(bad)).toBe(false);
  });
});

describe("snow rally: crashes", () => {
  const T = makeTrack({ seed: 29 });
  /** A car on the road that meets something at `speed` m/s under `angle` (0 = along it, PI/2 = head on). */
  const meet = (speed: number, angle: number, kind = "rock") => {
    P.resetField(T, "amateur");
    const c = P.makeCar(T, 300, 0);
    c.vx = Math.sin(c.h) * speed; c.vz = Math.cos(c.h) * speed; c.speed = speed;
    const a = c.h + Math.PI + (Math.PI / 2 - angle);
    return { c, grade: P.impact(c, Math.sin(a), Math.cos(a), kind) };
  };
  it("grades by speed and angle: the same speed scrapes along or crashes head on", () => {
    expect(P.crashGrade(36, 0.1)).toBe("scrape");
    expect(P.crashGrade(36, 0.35)).toBe("hit");
    expect(P.crashGrade(36, Math.PI / 2)).toBe("crash");
    expect(P.crashGrade(5, Math.PI / 2)).toBe("scrape");
    expect(P.crashGrade(12, Math.PI / 2)).toBe("hit");
  });
  it("a scrape costs a little speed, a hit a lot, and neither puts you back on the road", () => {
    const s = meet(30, 0.12), h = meet(30, 0.4);
    expect([s.grade, h.grade]).toEqual(["scrape", "hit"]);
    const v = (c: { vx: number; vz: number }) => Math.hypot(c.vx, c.vz);
    expect(v(s.c)).toBeGreaterThan(27); expect(v(h.c)).toBeLessThan(26); expect(v(h.c)).toBeGreaterThan(12);
    for (const { c } of [s, h]) { expect(c.down).toBe(0); for (let i = 0; i < 90; i++) { P.stepCar(c, { steer: 0, gas: 1, brake: 0, hand: false }, T); expect(c.respawned).toBe(false); } }
  });
  it("a hard crash tumbles for 1.5 s, then stands on the free line and cannot be hit for a moment", () => {
    const { c, grade } = meet(30, Math.PI / 2); expect(grade).toBe("crash");
    let n = 0; while (!c.respawned && n++ < 200) P.stepCar(c, { steer: 0, gas: 1, brake: 0, hand: false }, T);
    expect(n / 60).toBeGreaterThan(1.4); expect(n / 60).toBeLessThan(1.65);
    expect(Math.abs(c.d - T.lane(c.s).line)).toBeLessThan(0.5); expect(c.safe).toBeGreaterThan(1); expect(c.crashes).toBe(1);
  });
  it("nothing pulls the car back to the middle: beside the road without steering it stays beside the road", () => {
    P.resetField(T, "beginner"); const c = P.makeCar(T, 300, 6.4), p = T.at(300); c.h = p.h; let min = 99;
    for (let i = 0; i < 60; i++) { P.stepCar(c, { steer: 0, gas: 0.5, brake: 0, hand: false }, T); min = Math.min(min, Math.abs(c.d)); }
    expect(min).toBeGreaterThan(5.4);
  });
});

describe("snow rally: levels and courses", () => {
  const made = new Map<string, { name: string; T: any; ref: any }>();
  const get = (name: string) => { if (!made.has(name)) { const T = makeTrack(courseOf(name)); made.set(name, { name, T, ref: P.referenceRun(T) }); } return made.get(name)!; };
  const wins = (name: string, level: string, player: string, n: number) => {
    const c = get(name), r = Array.from({ length: n }, (_, i) => race(c.T, c.ref.time, level, player, i + 1));
    expect(r.every((x) => x.done), `${name} ${level} ${player} finishes`).toBe(true);
    return r.filter((x) => x.place === 1).length;
  };
  it("has twelve courses, three in each of four worlds, each with a moment of its own", () => {
    expect(ORDER.length).toBe(12); const all = ORDER.map((k: string) => COURSES[k]);
    for (const w of Object.keys(WORLDS)) expect(all.filter((c: { world: string }) => c.world === w).length, w).toBe(3);
    for (const f of ["name", "moment"]) expect(new Set(all.map((c: Record<string, string>) => c[f])).size, f).toBe(12);
  });
  it("every course has real jumps and obstacles and can be driven clean", () => {
    for (const k of ORDER) { const { T, ref } = get(k); expect(ref.done, k).toBe(true); expect(ref.crashes, k).toBe(0); expect(ref.airBest, k).toBeGreaterThan(1); expect(T.jumps.length + T.gaps.length + T.drops.length, k).toBeGreaterThan(0); expect(T.scenery.items.length, k).toBeGreaterThan(10); expect(ref.time, k).toBeGreaterThan(70); expect(ref.time, k).toBeLessThan(110); }
    const air = (k: string) => get(k).ref.airBest; expect(air("leap")).toBeGreaterThan(2.2); // the giant leap
  });
  it("keeps the first three courses as they were, so best times and ghosts stay true", () => {
    for (const [k, c] of [["aurora", { seed: 29 }], ["canyon", { seed: 7, world: "desert" }], ["ring", { seed: 3, laps: 3 }]] as const) { const a = get(k).T, b = makeTrack(c); expect(a.finish).toBe(b.finish); for (let s = 0; s < a.finish; s += 37) expect(a.pos(s, 2)).toEqual(b.pos(s, 2)); }
  });
  it("is the same course every time (what a ghost or a later multiplayer needs)", () => {
    const pick = (T: { scenery: { items: unknown; trees: unknown }; jumps: unknown }) => JSON.stringify([T.scenery.items, T.scenery.trees, T.jumps]);
    for (const k of ["canyon", "giant", "crater"]) expect(pick(makeTrack(courseOf(k)))).toBe(pick(get(k).T));
  });
  it("a beginner can win Beginner, an average driver rarely wins Professional, an expert can", () => { // all courses, many races: tools/odds.mjs
    expect(wins("aurora", "beginner", "beginner", 12)).toBeGreaterThanOrEqual(1);
    expect(wins("train", "beginner", "average", 2)).toBe(2);
    expect(wins("aurora", "professional", "average", 3) + wins("train", "professional", "average", 2)).toBeLessThanOrEqual(1);
    expect(wins("aurora", "professional", "expert", 3) + wins("canyon", "professional", "expert", 2)).toBeGreaterThanOrEqual(1);
  }, 60_000);
  it("the avalanche overtakes who stands still and never who keeps the gas down", () => {
    const { T } = get("slope"), run = (gas: number) => { P.resetField(T, "amateur"); const s = T.slide.a + 2, c = P.makeCar(T, s, 0), drive = P.makeDriver(T, { mu: 15.5, skill: 0.85 }); c.vx = Math.sin(c.h) * 30; c.vz = Math.cos(c.h) * 30; c.speed = 30; for (let i = 0; i < 60 * 25 && c.s < T.slide.b; i++) { const w = drive(c); P.stepCar(c, gas ? w : { ...w, gas: 0, brake: 0.4 }, T); } return T.snow.hit; };
    expect(run(1)).toBe(false); expect(run(0)).toBe(true);
  });
  it("medals get stricter with the level", () => {
    const g = L.LEVEL_KEYS.map((k: string) => L.medalTimes(80, k));
    for (const m of ["gold", "silver", "bronze"]) expect(g[0][m] > g[1][m] && g[1][m] > g[2][m]).toBe(true);
  });
});

// A sample that still catches the old collision code; the full proof on every course is tools/solid.mjs.
describe("snow rally: nothing drives into something solid", () => {
  const list: [string, object][] = [["aurora", { every: 23, speeds: [18, 45] }], ["canyon", { every: 17, speeds: [18, 45] }], ["barn", { every: 7, speeds: [32] }], ["crater", { every: 11, speeds: [32] }]];
  for (const [name, opts] of list) it(`${name}: hit from all sides, tumbling included`, () => {
    const { res, runs } = ram(makeTrack(courseOf(name)), P, opts) as { res: Record<string, { worst: number; case: unknown }>; runs: number };
    expect(runs).toBeGreaterThan(70);
    for (const [kind, r] of Object.entries(res)) expect(r.worst, `${kind} ${JSON.stringify(r.case)}`).toBeLessThan(0.12);
  }, 60_000);
  it("a whole race with a clumsy player: all five cars stay out of everything and of each other", () => {
    const r = races(makeTrack(courseOf("canyon")), P, race, { seeds: [1] });
    expect(r.player, JSON.stringify(r.playerCase)).toBeLessThan(0.1); expect(r.rival, JSON.stringify(r.rivalCase)).toBeLessThan(0.1); expect(r.cars).toBeLessThan(0.1);
  }, 60_000);
});
