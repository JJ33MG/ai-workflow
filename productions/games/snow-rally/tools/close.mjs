// How close are the races? A simulated player drives whole seasons as in the game (qualifying, race, save rules) and, with "single", series of single races:
// node tools/close.mjs level player series [season|single] ; player: beginner, average, expert, auto. NOQ=1: always from the last place. LOG=1: every race.
import { race } from "./sim.mjs"; import { makeTrack } from "../src/track.js"; import { ORDER, courseOf } from "../src/courses.js"; import * as P from "../src/physics.js"; import * as C from "../src/career.js"; import * as Q from "../src/qualify.js"; import { rng } from "../src/logic.js";
const F = await import("../src/follow.js").catch(() => null);
const [lv, pl, S, kind = "season"] = [process.argv[2], process.argv[3], +process.argv[4], process.argv[5]], tr = {}, get = (k) => tr[k] ??= (() => { const T = makeTrack(courseOf(k)); return { T, seed: T.seed, ref: P.referenceRun(T).time }; })();
const rows = [], seasons = [];
function drive(k, seed, nr, drivers, setGrid) {
  const { T, ref } = get(k); T.seed = seed; const ids = [0, 1, 2, 3].map((i) => drivers[i]?.id ?? "r" + i); let grid = null, slot = 0, q = null;
  if (!process.env.NOQ && setGrid !== null) { const end = Q.qualyEnd(T, ref), runs = Q.qualyRuns(T, ref, seed, lv, drivers, end); q = race(T, ref, lv, pl, nr + 5000, null, { drivers, end }); const g = Q.gridOf(runs, q.t); grid = Q.placesOf(setGrid?.(g) ?? g, ids); slot = grid.player; q = q.t - Math.min(...runs.map((x) => x.time)); }
  const b = race(T, ref, lv, pl, nr, null, { drivers, grid }), cars = [{ who: "player", time: b.t, crashes: b.crashes }, ...b.list.map((a, i) => ({ who: ids[i], time: a.finished ?? b.t + Math.max(0.02, (T.finish - a.s) / ((a.s - T.start) / b.t)), crashes: a.crashes }))].sort((x, y) => x.time - y.time).map((c, i) => ({ ...c, place: i + 1 }));
  const place = cars.find((c) => c.who === "player").place, margin = place === 1 ? cars[1].time - cars[0].time : cars[0].time - b.t;
  return { k, slot, q, place, margin, gap: cars[1].time - cars[0].time, cars, medal: b.medal };
}
for (let s = 1; s <= S; s++) {
  if (kind === "single") { const r = rng(s * 31337), list = [...ORDER].sort(() => r() - 0.5).slice(0, 8); let f = F?.newFollow() ?? null;
    list.forEach((k, i) => { const { seed } = get(k), x = drive(k, courseOf(k).seed ?? seed, s * 100 + i, F ? F.pacedDrivers(f, lv) : [], null); rows.push({ ...x, n: i, step: f?.[lv]?.step }); if (F) f = F.follow(f, lv, { times: x.cars.map((c) => c.time), at: x.place - 1 }); }); continue; }
  let c = C.newCareer(s * 7919 + 13, lv);
  while (c.phase !== "end") { const r = C.nextRace(c), n = c.results.length, x = drive(r.course, r.seed, s * 100 + n, r.drivers, (g) => { c = C.setGrid(c, g); return C.nextRace(c).grid; });
    c = C.finishRace(c, { course: r.course, medal: x.medal, cars: x.cars }).career; rows.push({ ...x, n, step: c.follow?.[lv]?.step }); c = C.proceed(c); }
  const st = C.standings(c); seasons.push({ place: st.findIndex((x) => x.id === "player") + 1, lead: st[0].points - st[1].points });
}
const med = (l) => l.length ? [...l].sort((a, b) => a - b)[l.length >> 1] : NaN, pct = (n, d) => d ? Math.round(n / d * 100) + "%" : "-", wins = rows.filter((r) => r.place === 1), avg = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const stat = (l) => { const w = l.filter((r) => r.place === 1); return `win ${pct(w.length, l.length)} place ${avg(l.map((r) => r.place)).toFixed(1)} lead ${med(w.map((r) => r.margin)).toFixed(1)}s`; };
if (process.env.LOG) for (const r of rows) console.log(r.n, r.k, "grid", r.slot, "place", r.place, "margin", r.margin.toFixed(1), "pole gap", r.q?.toFixed(1), "step", r.step);
console.log(`${lv}/${pl} ${kind} n=${rows.length} | poles ${pct(rows.filter((r) => r.slot === 1).length, rows.length)} grid ${[1, 2, 3, 4, 5].map((p) => rows.filter((r) => r.slot === p).length)} | wins ${pct(wins.length, rows.length)} places ${[1, 2, 3, 4, 5].map((p) => rows.filter((r) => r.place === p).length)} avg ${avg(rows.map((r) => r.place)).toFixed(2)} | own lead when winning: median ${med(wins.map((r) => r.margin)).toFixed(1)} max ${Math.max(0, ...wins.map((r) => r.margin)).toFixed(1)} | any winner's gap: median ${med(rows.map((r) => r.gap)).toFixed(1)} under 5 s ${pct(rows.filter((r) => r.gap < 5).length, rows.length)} | titles ${seasons.filter((x) => x.place === 1).length}/${seasons.length} places ${[1, 2, 3, 4, 5].map((p) => seasons.filter((x) => x.place === p).length)}\n   race 1: ${stat(rows.filter((r) => r.n === 0))} | race 3: ${stat(rows.filter((r) => r.n === 2))} | race 4+: ${stat(rows.filter((r) => r.n > 2))}`);
