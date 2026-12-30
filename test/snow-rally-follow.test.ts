import { describe, it, expect } from "vitest";
const S = "../productions/games/snow-rally/src/", load = (f: string): Promise<any> => import(/* @vite-ignore */ S + f);
const F = await load("follow.js"), C = await load("career.js"), Sv = await load("save.js"), P = await load("physics.js"), T = await load("track.js"), K = await load("courses.js"), L = await load("logic.js"), H = await load("thumbs.js"), Q = await load("qualify.js");

const won = (gap: number, t = 90) => ({ times: [t, t + gap, t + gap + 3, t + gap + 6, t + gap + 9], at: 0 }), lost = (at: number, behind = 1) => ({ times: [80, 82, 84, 84 + behind, 84 + behind * 2].map((x, i) => (i === at ? 84 + behind * (at - 2) : x)), at });
const step = (f: any, l = "beginner") => f[l]?.step ?? 0;

describe("the field follows the player between races", () => {
  it("one step faster after a clear win, none after a close one, bigger after a very big one", () => {
    expect(step(F.follow({}, "beginner", won(3.9)))).toBe(0);
    const small = step(F.follow({}, "beginner", won(4.5))), big = step(F.follow({}, "beginner", won(30)));
    expect(small).toBeCloseTo(0.015, 4); expect(big).toBeGreaterThan(0.12); expect(big).toBeLessThanOrEqual(0.2);
    expect(F.fieldPace(F.follow({}, "beginner", won(4.5)), "beginner")).toBeCloseTo(0.985, 4);
  });
  it("one step slower after fourth or fifth, nothing after second or third", () => {
    for (const at of [1, 2]) expect(step(F.follow({}, "beginner", lost(at)))).toBe(0);
    for (const at of [3, 4]) { const s = step(F.follow({}, "beginner", lost(at))); expect(s).toBeLessThanOrEqual(-0.02); expect(s).toBeGreaterThanOrEqual(-0.05); }
  });
  it("stays within the limits of its level, and touches no other level", () => {
    for (const l of L.LEVEL_KEYS) { let a = {}, b = {}; for (let i = 0; i < 60; i++) { a = F.follow(a, l, won(40)); b = F.follow(b, l, lost(4, 30)); } expect(step(a, l)).toBe(F.LIMITS[l][1]); expect(step(b, l)).toBe(F.LIMITS[l][0]); expect(Object.keys(a)).toEqual([l]); }
  });
  it("keeps the order of the levels: the fastest field of a level is never faster than the normal field of the next", () => {
    const best = (l: string) => { const c = { ...C.newCareer(5, l), calendar: ["aurora"] }, r = C.nextRace(c); return Math.min(...r.drivers.map((d: any, i: number) => (L.LEVELS[l].pace[i] * d.pace) / C.DRIVERS?.[d.id]?.pace || L.LEVELS[l].pace[i])); };
    for (const [a, b] of [["beginner", "amateur"], ["amateur", "professional"]] as const) { expect(L.LEVELS[a].pace[0] * (1 - F.LIMITS[a][1])).toBeGreaterThanOrEqual(L.LEVELS[b].pace[0]); expect(best(a)).toBeGreaterThan(best(b)); }
  });
  it("offers the next level after two clear wins in a row, never at the top level", () => {
    let f = F.follow({}, "beginner", won(6)); expect(F.tooEasy(f, "beginner")).toBeNull(); f = F.follow(f, "beginner", won(6)); expect(F.tooEasy(f, "beginner")).toBe("amateur");
    expect(F.tooEasy(F.follow(f, "beginner", won(2)), "beginner")).toBeNull(); expect(F.tooEasy(F.follow(f, "beginner", lost(3)), "beginner")).toBeNull();
    let p = {}; for (let i = 0; i < 4; i++) p = F.follow(p, "professional", won(9)); expect(F.tooEasy(p, "professional")).toBeNull();
  });
  it("survives a race without times and broken values in a save", () => {
    expect(F.follow({}, "beginner", { times: [null, null, null, null, null], at: 0 }).beginner).toEqual({ step: 0, clear: 0 }); expect(F.follow(undefined, "beginner", {}).beginner.step).toBe(0);
    expect(F.follow({}, "nonsense", won(9))).toEqual({});
    for (const bad of [null, 5, "x", [], { beginner: 3 }, { beginner: { step: "a" } }, { beginner: { step: NaN } }, { other: { step: 1 } }]) expect(F.cleanFollow(bad)).toEqual({});
    expect(F.cleanFollow({ beginner: { step: 9, clear: -3 }, amateur: { step: -9, clear: 1.5 } })).toEqual({ beginner: { step: F.LIMITS.beginner[1], clear: 0 }, amateur: { step: F.LIMITS.amateur[0], clear: 0 } });
  });
  it("really makes all four rivals faster, in the race and in the qualifying, and nobody follows the player during a race", () => {
    const t = T.makeTrack(K.courseOf("aurora")), ref = 80, normal = F.pacedDrivers({}, "beginner"), quick = F.pacedDrivers({ beginner: { step: 0.1, clear: 0 } }, "beginner");
    P.makeRivals(t, ref, 1, "beginner", 4, quick).forEach((a: any, i: number) => expect(a.factor / P.makeRivals(t, ref, 1, "beginner", 4, normal)[i].factor).toBeCloseTo(1 / 0.9, 6));
    const end = t.start + 700, q = (d: any) => Q.qualyRuns(t, ref, 1, "beginner", d, end).map((r: any) => r.time); q(quick).forEach((x: number, i: number) => expect(x).toBeLessThan(q(normal)[i]));
    const run = (s: number) => { P.resetField(t, "beginner"); const a = [P.makeRivals(t, ref, 1, "beginner", 4, normal)[1]], me = { s: 0, d: 40, x: 1e6, z: 1e6, y: 0, speed: 0, down: 1 }; for (let n = 0; n < 3000; n++) { me.s = a[0].s + s; P.stepRivals(a, me, t, n * P.STEP); } return a[0].s; };
    expect(run(-900)).toBe(run(900));
  });
});

describe("it is saved", () => {
  const box = () => { const m = new Map<string, string>(); return { m, load: (k: string, d: any) => (m.has(k) ? JSON.parse(m.get(k)!) : d), save: (k: string, v: any) => { m.set(k, JSON.stringify(v)); } }; };
  const race = (app: any, gap: number) => { const r = app.nextRace(), ids = ["player", ...r.drivers.map((d: any) => d.id)]; app.finishRace({ course: r.course, cars: ids.map((who, i) => ({ who, place: i + 1, time: 90 + (i ? gap + i : 0), crashes: 0 })) }); };
  it("with the season, at the line, and the round that waits keeps its rivals after opening the game again", () => {
    const b = box(), app = Sv.openSave(b, { seed: () => 7 }); app.start("beginner"); const before = app.nextRace(); race(app, 12);
    const s = app.career.follow.beginner.step; expect(s).toBeGreaterThan(0); const next = app.nextRace(), again = Sv.openSave(b, { seed: () => 8 });
    expect(again.career.follow.beginner).toEqual({ step: s, clear: 1 }); expect(again.nextRace()).toEqual(next); expect(before.drivers[0].pace).toBeGreaterThan(0);
    again.proceed(); again.setGrid({ order: ["player", ...next.drivers.map((d: any) => d.id)], times: [1, 2, 3, 4, 5] }); expect(again.nextRace().drivers).toEqual(next.drivers);
  });
  it("goes on in the next season of the same level", () => {
    const app = Sv.openSave(box(), { seed: () => 7 }); app.start("professional"); while (app.career.phase !== "end") { race(app, 5); app.proceed(); } const f = app.career.follow.professional; expect(f.step).toBeGreaterThan(0); app.nextSeason(); expect(app.career.level).toBe("professional"); expect(app.career.follow.professional).toEqual(f);
  });
  it("per level for single races, apart from a season that runs, and a new career starts where single races ended", () => {
    const b = box(), app = Sv.openSave(b, { seed: () => 7 }); app.start("beginner"); const season = app.nextRace(); app.finishSingle("beginner", won(20)); app.finishSingle("amateur", lost(4));
    expect(app.nextRace()).toEqual(season); const back = Sv.openSave(b, { seed: () => 9 }); expect(back.data.follow).toEqual(app.data.follow); expect(back.field("beginner")[0].pace).toBeLessThan(0.9); expect(back.field("amateur")[0].pace).toBeGreaterThan(1); expect(back.field("professional")[0].pace).toBe(1);
    back.finishSingle("beginner", won(6)); expect(back.tooEasy("beginner")).toBe("amateur"); expect(back.tooEasy("beginner", true)).toBeNull(); back.start("beginner"); expect(back.career.follow.beginner.step).toBe(back.data.follow.beginner.step);
  });
  it("an old save without the field opens with everything in it and the normal field", () => {
    const b = box(), app = Sv.openSave(b, { seed: () => 7 }); app.start("beginner"); race(app, 2); const old = b.load("career", null); delete old.follow; delete old.career.follow; b.save("career", old); b.m.delete("career.bak");
    const now = Sv.openSave(b, { seed: () => 8 }); expect(now.career.results).toEqual(app.career.results); expect(now.career.follow).toEqual({}); expect(now.field("beginner")[0].pace).toBe(1); now.proceed(); race(now, 9); expect(now.career.follow.beginner.clear).toBe(1);
    old.follow = "broken"; old.career.follow = [1, 2]; b.save("career", old); b.m.delete("career.bak"); expect(Sv.openSave(b).career.results.length).toBe(1);
  });
});

describe("two thumbs and two brake pedals", () => {
  const go = (...l: [string, ...any[]][]) => { const t = new H.Thumbs(); for (const [f, ...a] of l) t[f](...a); return t.read(); };
  it("a pedal is the down arrow and never steers or slides", () => {
    expect(go(["down", 1, -1, 1])).toMatchObject({ steer: 0, gas: 0, brake: 1, hand: false }); expect(go(["down", 1, -1, 1], ["down", 2, 1, 0])).toMatchObject({ steer: 0, brake: 1, hand: false });
    for (const list of [[["down", 1, -1, 1], ["down", 2, 1]], [["down", 2, 1], ["down", 1, -1, 1]]] as any) expect(go(...(list as [any, any]))).toMatchObject({ steer: 1, gas: 0, brake: 1, hand: false });
    expect(go(["down", 1, 1, 0], ["down", 2, -1])).toMatchObject({ steer: -1, brake: 1, hand: false });
  });
  it("keeps the corner of a thumb that slides onto a pedal, unless the other thumb steers", () => {
    expect(go(["down", 1, -1], ["move", 1, -1, 1])).toMatchObject({ steer: -1, brake: 1, gas: 0 }); expect(go(["down", 1, -1], ["move", 1, -1, 1], ["down", 2, 1])).toMatchObject({ steer: 1, brake: 1, hand: false }); expect(go(["down", 1, -1, 1], ["move", 1, -1])).toMatchObject({ steer: -1, brake: 0, gas: 1 });
  });
  it("lifts in any order, forgets everything on a pause, and slides as before with both on the road", () => {
    const two: any = [["down", 1, -1, 1], ["down", 2, 1]]; expect(go(...(two as [any]), ["up", 1])).toMatchObject({ steer: 1, brake: 0, gas: 1 }); expect(go(...(two as [any]), ["up", 2])).toMatchObject({ steer: 0, brake: 1 }); expect(go(...(two as [any]), ["clear"], ["move", 1, -1, 1])).toMatchObject({ steer: 0, brake: 0, gas: 1 });
    expect(go(["down", 1, 1], ["down", 2, -1])).toEqual({ left: true, right: true, pads: [false, false], steer: 0.85, gas: 1, brake: 0.35, hand: true }); expect(go(["down", 1, 1], ["down", 2, -1], ["up", 1], ["down", 3, 1]).steer).toBe(-0.85);
  });
});
