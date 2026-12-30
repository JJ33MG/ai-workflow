// Nordlight Rally (productions/games/snow-rally): the career. Rules, save, and the proof that every driver drives like the name says.
import { describe, expect, it } from "vitest";
// @ts-expect-error plain JavaScript module of the game, no types
import * as C from "../productions/games/snow-rally/src/career.js";
// @ts-expect-error plain JavaScript module of the game, no types
import * as D from "../productions/games/snow-rally/src/drivers.js";
// @ts-expect-error plain JavaScript module of the game, no types
import * as S from "../productions/games/snow-rally/src/save.js";
// @ts-expect-error plain JavaScript module of the game, no types
import { COURSES, courseOf } from "../productions/games/snow-rally/src/courses.js";
// @ts-expect-error plain JavaScript module of the game, no types
import { makeTrack } from "../productions/games/snow-rally/src/track.js";
// @ts-expect-error plain JavaScript module of the game, no types
import * as P from "../productions/games/snow-rally/src/physics.js";

type Any = any;
const LEVELS = ["beginner", "amateur", "professional"];
/** A round in which the player gets `place` and the rivals finish in the order of the grid. */
const result = (c: Any, place: number, extra: Any = {}) => {
  const r = C.nextRace(c), order = r.drivers.map((d: Any) => d.id); order.splice(place - 1, 0, "player");
  return { course: r.course, cars: order.map((who: string, i: number) => ({ who, place: i + 1, time: 90 + i, crashes: 0 })), ...extra };
};
const drive = (c: Any, place: number) => C.proceed(C.finishRace(c, result(c, place)).career);
const season = (c: Any, place: number) => { while (c.phase !== "end") c = drive(c, place); return c; };

describe("rally career: calendar", () => {
  it("has 8, 9 and 10 rounds over real courses, every world twice, never the same world twice in a row", () => {
    for (let seed = 1; seed <= 60; seed++) for (const lv of LEVELS) for (const n of [1, 2, 3]) {
      const cal: string[] = C.makeCalendar(seed, n, lv), worlds = cal.map((k) => COURSES[k].world);
      expect(cal.length).toBe(C.ROUNDS[lv]); expect(new Set(cal).size).toBe(cal.length);
      for (const w of ["snow", "desert", "autumn", "volcano"]) expect(worlds.filter((x) => x === w).length, `${seed} ${lv} ${w}`).toBeGreaterThanOrEqual(2);
      worlds.forEach((w, i) => { if (i) expect(w).not.toBe(worlds[i - 1]); });
      if (n === 1) expect(cal[0]).toBe("aurora");
    }
  });
  it("knows every course and its world, and has a month for every round", () => {
    expect(Object.keys(C.EVENTS).sort()).toEqual(Object.keys(COURSES).sort());
    for (const k of Object.keys(COURSES)) expect(C.EVENTS[k][0]).toBe(COURSES[k].world);
    expect(C.MONTHS.length).toBeGreaterThanOrEqual(Math.max(...(Object.values(C.ROUNDS) as number[])));
  });
  it("is another order next season and the same for the same seed", () => {
    const c = C.newCareer(11), d = C.nextSeason(season(c, 1));
    expect(C.newCareer(11)).toEqual(c); expect(d.calendar[0]).not.toBe(c.calendar[0]); expect(d.calendar.slice(0, 8)).not.toEqual(c.calendar);
  });
});

describe("rally career: points and boards", () => {
  it("counts points, wins and places by hand", () => {
    let c = C.newCareer(3); const [a, b, d, e] = c.crew;
    const round = (order: string[]) => { c = C.proceed(C.finishRace(c, { course: C.nextRace(c).course, cars: order.map((who, i) => ({ who, place: i + 1, time: 80 + i })) }).career); };
    round([a, "player", b, d, e]); round(["player", b, a, d, e]);
    const s = C.standings(c); expect(s.map((x: Any) => [x.id, x.points, x.wins])).toEqual([["player", 17, 1], [a, 15, 1], [b, 12, 0], [d, 6, 0], [e, 2, 0]]);
    const m = C.moved(C.standings, c); expect(m[0]).toMatchObject({ id: "player", up: 1, won: 10 }); expect(m[1]).toMatchObject({ id: a, up: -1, won: 5 });
  });
  it("breaks a tie by wins, then second places, then the last round", () => {
    const base = C.newCareer(3), [a, b, d, e] = base.crew, board = (...orders: string[][]) => C.standings({ ...base, results: orders.map((order) => ({ course: "aurora", order })) });
    // a: 10 + 1 + 1 = 12, b: 7 + 5 ... built so that both have 12 and only a won
    const s = board([a, "player", b, d, e], ["player", b, d, e, a], ["player", d, e, "x", a]), A = s.find((x: Any) => x.id === a), B = s.find((x: Any) => x.id === b);
    expect([A.points, B.points]).toEqual([12, 12]); expect(A.place).toBeLessThan(B.place);
    const t = board(["player", a, b, d, e], ["player", b, a, d, e]); expect(t[1].id).toBe(b); // the same places: the better last round
  });
  it("gives every driver every round, and all points of a round to somebody", () => {
    const c = season(C.newCareer(9, "amateur"), 2), total = C.standings(c).reduce((n: number, x: Any) => n + x.points, 0);
    expect(total).toBe(c.calendar.length * C.POINTS.reduce((a: number, b: number) => a + b, 0));
    for (const r of c.results) expect([...r.order].sort()).toEqual(C.cast(c).sort());
  });
  it("has three teams per level: two with two cars, one with one car that counts twice", () => {
    for (const lv of LEVELS) {
      const c = drive(C.newCareer(4, lv), 1), t = C.teamStandings(c), s = C.standings(c); expect(t.map((x: Any) => x.cars).sort()).toEqual([1, 2, 2]);
      for (const x of t) expect(x.points).toBe(s.filter((d: Any) => D.who(d.id).team === x.id).reduce((n: number, d: Any) => n + d.points, 0) * (x.cars === 1 ? 2 : 1));
    }
  });
  it("counts a round once, only for the course that is next, and never loses one with a broken result", () => {
    const c = C.newCareer(5), r = result(c, 2), one = C.finishRace(c, r).career;
    expect(C.finishRace(one, r)).toMatchObject({ career: one, counted: false, money: 0 }); expect(C.finishRace(c, { ...r, course: "nowhere" }).counted).toBe(false); expect(C.finishRace(c, null).counted).toBe(false);
    const hole = C.finishRace(c, { course: r.course, playerPlace: 2, playerTime: 91, cars: [null, { who: c.crew[2], place: 1, time: NaN }, { who: "stranger", place: 3 }] }).career.results[0];
    expect(hole.order.slice(0, 2)).toEqual([c.crew[2], "player"]); expect(new Set(hole.order).size).toBe(5); expect(hole.times[0]).toBeNull();
  });
});

describe("rally career: goals", () => {
  it("gives every round a goal that is ticked when reached and changes no points", () => {
    let c = C.newCareer(21); const kinds = new Set();
    while (c.phase !== "end") {
      const g = C.nextRace(c).goal; kinds.add(g.kind); expect(g.text.length).toBeGreaterThan(5);
      const best = C.finishRace(c, result(c, 1, { medal: "gold" })), bad = result(c, 5, { medal: null }); bad.cars[4].crashes = 3; const worst = C.finishRace(c, bad);
      expect(best.goal).toMatchObject({ kind: g.kind, done: true }); expect(worst.goal.done).toBe(false);
      expect(best.career.results.at(-1).goal.done).toBe(true); c = C.proceed(best.career);
    }
    expect(kinds.size).toBe(3); expect(C.goalsDone(c)).toBe(8); expect(C.standings(c)[0].points).toBe(80);
  });
});

describe("rally career: seasons", () => {
  it("moves the top three up, keeps the rest, and stays at the top level", () => {
    let c = season(C.newCareer(8), 1); expect(C.seasonEnd(c)).toMatchObject({ champion: "player", place: 1, up: true, next: "amateur" });
    c = C.nextSeason(c); expect(c).toMatchObject({ season: 2, level: "amateur", phase: "race", results: [] });
    c = season(c, 5); expect(C.seasonEnd(c)).toMatchObject({ place: 5, up: false, next: "amateur" });
    c = season(C.nextSeason(c), 1); c = season(C.nextSeason(c), 1); expect(c.level).toBe("professional"); expect(C.seasonEnd(c).up).toBe(false);
    expect(C.nextSeason(c).level).toBe("professional"); expect(c.history.map((h: Any) => h.place)).toEqual([1, 5, 1]);
  });
  it("gets harder with every professional title, up to a point", () => {
    let c = C.newCareer(2, "professional"); const pace = [];
    for (let i = 0; i < 6; i++) { const r = C.nextRace(c); pace.push(r.drivers.reduce((n: number, d: Any) => n + d.pace / D.DRIVERS[d.id].pace, 0) / 4); c = C.nextSeason(season(c, 1)); }
    expect(pace[0]).toBeGreaterThan(pace[1]); expect(pace[1]).toBeGreaterThan(pace[2]); expect(pace[3]).toBeCloseTo(pace[5]); expect(pace[5]).toBeGreaterThan(0.96);
  });
  it("gets easier after a season outside the top three, and hard again after a good one", () => {
    const mean = (c: Any) => C.nextRace(c).drivers.reduce((n: number, d: Any) => n + d.pace / D.DRIVERS[d.id].pace, 0) / 4; let c = C.newCareer(3, "professional"); const p = [mean(c)];
    for (const place of [5, 4, 5, 5, 3]) { c = C.nextSeason(season(c, place)); p.push(mean(c)); }
    expect(p[1]! - p[0]!).toBeCloseTo(0.025); expect(p[2]! - p[0]!).toBeCloseTo(0.05); expect(p[3]! - p[0]!).toBeCloseTo(0.075); expect(p[4]).toBeCloseTo(p[3]!); expect(p[5]).toBeCloseTo(p[0]!);
  });
  it("gives the same rivals all season, in changing form around one favourite", () => {
    let changed = 0;
    for (const seed of [6, 7, 8, 9]) { let c = C.newCareer(seed); const ace = C.favourite(c), first: string[] = [];
    while (c.phase !== "end") { const r = C.nextRace(c); expect(r).toEqual(C.nextRace(c)); expect(r.drivers.map((d: Any) => d.id).sort()).toEqual([...c.crew].sort()); first.push(r.drivers[0].id); c = drive(c, 3); }
    expect(first.filter((id) => id === ace).length).toBeGreaterThan(first.length / 2); changed += new Set(first).size > 1 ? 1 : 0; }
    expect(changed).toBeGreaterThan(1);
  });
});

describe("rally career: save", () => {
  const store = (mem: Record<string, string> = {}) => ({ mem, load: (k: string, d: Any) => { try { return JSON.parse(mem[k]!) ?? d; } catch { return d; } }, save: (k: string, v: Any) => { mem[k] = JSON.stringify(v); } });
  const open = (s: Any, o: Any = {}) => S.openSave(s, { seed: () => 77, ...o });
  it("goes on exactly where the player stopped after every single step of three seasons", () => {
    const s = store(); let app = open(s); app.start("beginner");
    for (let n = 0; n < 3; n++) {
      for (;;) {
        const race = app.nextRace(); app = open(s); expect(app.nextRace()).toEqual(race); // left in the middle of the race: still to be driven
        app.finishRace(result(C.proceed(app.career), (n % 4) + 1)); const c = app.career; app = open(s); expect(app.career).toEqual(c); expect(c.phase).toBe("result");
        app.proceed(); app = open(s); if (app.career.phase === "end") break;
      }
      expect(app.nextRace()).toBeNull(); app.nextSeason(); const c = app.career; app = open(s); expect(app.career).toEqual(c); expect(c.season).toBe(n + 2);
    }
    expect(app.stats).toEqual({ races: 27, wins: 8, titles: 1 });
  });
  it("uses the backup when the save is broken, cut off or gone", () => {
    for (const hurt of [(m: Any) => (m.career = m.career.slice(0, 300)), (m: Any) => (m.career = "null"), (m: Any) => delete m.career, (m: Any) => (m.career = '{"v":1,"career":{"seed":1}}'), (m: Any) => { const o = JSON.parse(m.career); o.career.results[1].order[0] = "player"; m.career = JSON.stringify(o); }]) {
      const s = store(), app = open(s); app.start("beginner"); for (let i = 0; i < 3; i++) app.finishRace(result(app.career, 2)), app.proceed();
      hurt(s.mem); const again = open(s); expect(again.career.results.length).toBe(3); expect(again.career.phase).toBe("result"); // one step back at most
      again.proceed(); expect(open(s).career.phase).toBe("race");
    }
  });
  it("starts fresh without storage, with nonsense in it, or when it throws, and tells when saving fails", () => {
    for (const junk of ["", "[]", "5", "{", '"x"', '{"v":"x","career":7}']) expect(open(store({ career: junk, "career.bak": junk })).career).toBeNull();
    let fails = 0; const dead = { load() { throw new Error("no"); }, save() { throw new Error("full"); } }, app = open(dead, { onFail: () => fails++ });
    app.start("beginner"); expect(fails).toBe(1); expect(app.finishRace(result(app.career, 1)).counted).toBe(true); expect(app.career.results.length).toBe(1); // this sitting goes on
  });
  it("migrates older versions step by step and keeps what a newer version added", () => {
    const steps = { 0: (o: Any) => ({ ...o, a: 1 }), 1: (o: Any) => ({ ...o, b: o.a + 1 }) }; expect(S.migrate({}, steps, 2)).toEqual({ a: 1, b: 2, v: 2 }); expect(S.migrate({ v: 1, a: 5 }, steps, 2)).toEqual({ v: 2, a: 5, b: 6 });
    const c = drive(C.newCareer(5), 1); expect(open(store({ career: JSON.stringify(c) })).career).toEqual(c); // version 0: the bare career
    const s = store({ career: JSON.stringify({ v: 9, id: "q", rev: 4, career: c, garage: { car: "x" }, pets: ["dog"] }) }), app = open(s); app.finishRace(result(app.career, 1));
    expect(JSON.parse(s.mem.career!)).toMatchObject({ v: 9, id: "q", rev: 5, garage: { car: "x" }, pets: ["dog"] });
  });
  it("survives an update that dropped a driver or a course", () => {
    let c = C.newCareer(5); for (let i = 0; i < 3; i++) c = drive(c, 2);
    const gone = c.crew[1], old = JSON.parse(JSON.stringify(c).replaceAll(`"${gone}"`, '"retired"')); old.calendar[5] = "closed"; const n = C.cleanCareer(old);
    expect(n.results.length).toBe(3); expect(n.crew).toContain(gone); expect(C.standings(n)).toEqual(C.standings(c)); expect(n.calendar.length).toBe(8); expect(new Set(n.calendar).size).toBe(8); expect(C.nextRace(n).drivers.length).toBe(4);
  });
  it("takes the copy that is further along when the portal's storage was away, but never another player's", () => {
    const portal = store(), a = open(portal); a.start("beginner"); a.finishRace(result(a.career, 1)); const local = { ...portal.mem }, away = open(store(local)); away.proceed(); away.finishRace(result(away.career, 1));
    const read = (m: Any) => ({ local: (k: string) => m[k] ?? null }); expect(open(portal, read(local)).career.results.length).toBe(2);
    const other = S.openSave(store(), { seed: () => 5 }); for (let i = 0; i < 9; i++) other.start("beginner"); expect(open(portal, read({ career: JSON.stringify(other.data) })).career.results.length).toBe(1);
  });
  it("leaves best times, ghosts, medals and settings alone and keeps the garage in the same save", () => {
    const old = { level: '"amateur"', chosen: '"ring"', "best.aurora-2.beginner": '{"v":1}', "medal.aurora-2.beginner": '"gold"' }, s = store({ ...old }), app = open(s);
    app.start("beginner"); app.setGarage({ money: 500 }); app.finishRace(result(app.career, 1)); expect(s.mem).toMatchObject(old); expect(Object.keys(s.mem).sort()).toEqual([...Object.keys(old), "career", "career.bak"].sort()); expect(open(s).garage).toEqual({ money: 500 });
  });
});

describe("rally career: drivers", () => {
  it("has nine drivers with their own name, number and colour, and no forbidden words", () => {
    const l = Object.values(D.DRIVERS) as Any[]; expect(l.length).toBe(9); for (const k of ["name", "num", "line"]) expect(new Set(l.map((d) => d[k])).size).toBe(9); expect(new Set(l.map((d) => d.livery.paint)).size).toBe(9);
    expect(new Set(LEVELS.flatMap((lv) => D.CREWS[lv])).size).toBe(9); expect(JSON.stringify([D.DRIVERS, D.TEAMS, C.EVENTS, C.TOUR])).not.toMatch(/WRC|FIA|World Rally|—/);
    for (const d of l) expect(Object.keys(P.STYLE)).toEqual(expect.arrayContaining(Object.keys(d.style)));
  });

  // every driver alone on the road, 4 grid places x 3 days x 3 courses, next to a driver without any style on the same days
  const tracks = ["aurora", "canyon", "giant"].map((k) => { const T = makeTrack(courseOf(k)); return { T, ref: P.referenceRun(T).time }; });
  const measure = (level: string, driver: Any) => {
    const sum: Record<string, number> = {}; let n = 0, clean = 0;
    for (const { T, ref } of tracks) for (const seed of [1, 2, 3]) for (const a of (P.resetField(T, level), P.makeRivals(T, ref, seed, level, 4, Array(4).fill(driver)))) {
      const me = { s: 0, d: 0, speed: 0, x: 1e6, z: 1e6, y: 0, down: 0 }, m: Record<string, number> = { corner: 0, fast: 0, line: 0, gap: 0 }; let t = 0, c = 0, f = 0, k = 0;
      while (a.finished == null && t < 300) {
        me.s = a.s - 12; me.speed = a.v; me.d = T.lane(a.s).line + (Math.floor(t / 4) % 2 ? 3 : -3); // somebody close behind who looks left and right
        P.stepRivals([a], me, T, t); t += P.STEP; if (m.first == null && a.s >= T.start + 434) m.first = t; if (m.late == null && a.s >= T.finish - 500) m.late = t;
        if (a.down > 0 || a.spin > 0 || a.wide > 0 || a.s < T.start + 300) continue; const K = Math.abs(T.K[Math.round(a.s / 2)]);
        if (K > 0.014) m.corner += a.v, c++; else if (K < 0.003) m.fast += a.v, f++; m.line += Math.abs(a.d - T.lane(a.s).line); m.gap += Math.abs(a.d - me.d); k++;
      }
      m.corner /= c; m.fast /= f; m.line /= k; m.gap /= k; m.last = a.finished - m.late!; m.time = a.finished; m.crashes = a.crashes; m.mistakes = a.crashes + a.hits; m.air = a.airBest; m.blocks = a.blocks; clean += a.crashes ? 0 : 1; n++;
      for (const [q, v] of Object.entries(m)) sum[q] = (sum[q] ?? 0) + v;
    }
    return Object.fromEntries([...Object.entries(sum).map(([q, v]) => [q, v / n]), ["clean", clean / n]]) as Record<string, number>;
  };
  const base: Record<string, Any> = {}, log = process.env.STYLES ? (id: string, a: Any, b: Any) => console.log(id, Object.keys(a).map((q) => `${q} ${a[q].toFixed(2)} (${b[q].toFixed(2)})`).join(", ")) : () => {};
  const both = (id: string) => { const lv = LEVELS.find((l) => D.CREWS[l].includes(id))!, b = (base[lv] ??= measure(lv, { id: "plain" })), a = measure(lv, D.DRIVERS[id]); log(id, a, b); expect(Math.abs(a.time! / b.time! - 1), "as fast as the level says").toBeLessThan(0.015); return [a, b] as [Any, Any]; };

  it("Miles Ahead is gone at the start and tired at the end", () => { const [a, b] = both("miles"); expect(a.first).toBeLessThan(b.first * 0.96); expect(a.last).toBeGreaterThan(b.last * 1.04); });
  it("Justin Time sleeps at the start and wakes up at the finish", () => { const [a, b] = both("justin"); expect(a.first).toBeGreaterThan(b.first * 1.05); expect(a.last).toBeLessThan(b.last * 0.95); });
  it("Axel Grind crashes at least three times as often", () => { const [a, b] = both("axel"); expect(a.crashes).toBeGreaterThan(1.5); expect(a.crashes).toBeGreaterThan(b.crashes * 3); });
  it("Connie Stant never makes a mistake", () => { const [a, b] = both("connie"); expect(a.mistakes).toBe(0); expect(b.mistakes).toBeGreaterThan(0.2); });
  it("Wanda Round wanders twice as far from the racing line", () => { const [a, b] = both("wanda"); expect(a.line).toBeGreaterThan(b.line * 1.6); });
  it("Rhonda Bend is faster in corners and slower on straights", () => { const [a, b] = both("rhonda"); expect(a.corner).toBeGreaterThan(b.corner * 1.04); expect(a.fast).toBeLessThan(b.fast * 0.98); });
  it("Flora Pedal is faster on straights and slower in corners", () => { const [a, b] = both("flora"); expect(a.fast).toBeGreaterThan(b.fast * 1.015); expect(a.corner).toBeLessThan(b.corner * 0.96); });
  it("Cliff Hanger flies longer", () => { const [a, b] = both("cliff"); expect(a.air).toBeGreaterThan(b.air * 1.05); });
  it("Doris Shut stays in front of whoever wants to pass", () => { const [a, b] = both("doris"); expect(b.blocks).toBe(0); expect(a.blocks).toBeGreaterThan(1000); expect(a.gap).toBeLessThan(b.gap * 0.85); });
});
