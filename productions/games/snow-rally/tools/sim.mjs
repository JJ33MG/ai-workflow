// Races simulated players against the rivals on every course and level: node tools/sim.mjs [courses] [repeats]
import { makeTrack, DS } from "../src/track.js";
import { ORDER, courseOf } from "../src/courses.js";
import * as P from "../src/physics.js";
import { LEVEL_KEYS, medalTimes, medalFor, rng } from "../src/logic.js";
/** Key players: delay in steps, how much of that delay they make up by looking ahead (sees), mistakes as random wrong or missing presses per second, brakes or not. */
export const PLAYERS = {
  first: { delay: 23, sees: 0.5, dead: 0.44, brakes: false, slipRate: 0.17, skill: 0.72, far: 0.56, gain: 3.6, damp: 0.2 }, // the very first races of somebody who never drove
  beginner: { delay: 20, sees: 0.55, dead: 0.42, brakes: false, slipRate: 0.12, skill: 0.76, far: 0.58, gain: 3.4, damp: 0.25 },
  average: { delay: 15, sees: 0.72, dead: 0.34, brakes: true, slipRate: 0.05, skill: 0.85, far: 0.66, gain: 2.9, damp: 0.35 },
  expert: { delay: 10, sees: 0.9, dead: 0.26, brakes: true, slipRate: 0.015, skill: 0.95, far: 0.74, gain: 2.7, damp: 0.45 },
  // no delay, no mistakes, a wheel instead of keys: as good as the game's own reference driver. Nobody plays like this; it shows the limits.
  auto: { delay: 0, sees: 0, dead: 0, brakes: true, slipRate: 0, skill: 0.95, far: 0.7, gain: 4, damp: 0.3, wheel: true },
};
export function race(T, ref, level, player, seed = 1, watch = null, { spec = null, drivers = [], grid = null, end = 0 } = {}) { // end: alone on the road until there (qualifying)
  P.resetField(T, level); const o = PLAYERS[player], r = rng(seed * 977 + 5), c = P.makeCar(T, T.start, 0, spec), list = end ? [] : P.makeRivals(T, ref, T.seed, level, 4, drivers, grid), drive = P.makeDriver(T, { mu: 15.5, skill: o.skill, list, far: o.far, gain: o.gain, damp: o.damp }), queue = [];
  const why = {}; let t = 0, wrong = 0, wrongDir = 0, gapEnd = null;
  while (c.s < (end || T.finish) && t < 260) {
    const e = o.delay * o.sees * P.STEP, w = drive({ ...c, x: c.x + c.vx * e, z: c.z + c.vz * e, s: Math.min(T.length - 9, c.s + c.speed * e), h: c.h + c.yaw * e * 0.6 }); if (wrong <= 0 && r() < o.slipRate * P.STEP) { wrong = 0.25 + r() * 0.45; wrongDir = r() < 0.5 ? 0 : r() < 0.5 ? 1 : -1; } wrong -= P.STEP;
    let k = o.wheel ? w.steer : Math.abs(w.steer) < o.dead ? 0 : Math.sign(w.steer); if (wrong > 0) k = wrongDir;
    queue.push({ k, gas: o.brakes ? w.gas : w.brake ? 0 : 1, brake: o.brakes ? w.brake : 0 }); const q = queue.length > o.delay ? queue.shift() : { k: 0, gas: 1, brake: 0 };
    P.stepCar(c, { steer: o.wheel ? q.k : P.helpSteer(c, q.k, T, false), gas: q.gas, brake: q.brake, hand: false }, T); P.stepRivals(list, c, T, t); P.collide(c, list, T); t += P.STEP; watch?.(c, list); if (c.event && c.event.grade !== "scrape") { const k = c.event.grade[0] + ":" + c.event.kind + (process.env.WHERE ? "@" + Math.round(c.s) + "/" + Math.round(c.d) : ""); why[k] = (why[k] ?? 0) + 1; }
    if (gapEnd == null && c.s > T.finish - 200) gapEnd = Math.min(...list.map((a) => Math.abs(a.s - c.s)));
  }
  return { list, why, t, done: c.s >= T.finish, place: 1 + list.filter((a) => a.s >= c.s || a.finished != null).length, crashes: c.crashes, hits: c.hits, air: c.airBest, gapEnd, medal: medalFor(t, medalTimes(ref, level)) };
}
export const COURSES = Object.fromEntries(ORDER.map((k) => [k, courseOf(k)]));
if (process.argv[1]?.endsWith("sim.mjs")) {
  const names = (process.argv[2] ?? ORDER.join()).split(","), n = Number(process.argv[3] ?? 6);
  for (const name of names) {
    const T = makeTrack(COURSES[name] ?? JSON.parse(name)), R = P.referenceRun(T); console.log(name, "reference", R.time.toFixed(1), "done", R.done, "crashes", R.crashes, "hits", R.hits, "top km/h", (R.top * 3.6).toFixed(0), "longest flight", R.airBest.toFixed(2));
    for (const lv of LEVEL_KEYS) for (const pl of ["beginner", "average", "expert"]) { const rs = Array.from({ length: n }, (_, i) => race(T, R.time, lv, pl, i + 1)); console.log(`  ${lv.padEnd(13)}${pl.padEnd(9)} wins ${rs.filter((x) => x.place === 1).length}/${n} places ${rs.map((x) => x.place).join("")} time ${Math.min(...rs.map((x) => x.t)).toFixed(1)}-${Math.max(...rs.map((x) => x.t)).toFixed(1)} crashes ${rs.map((x) => x.crashes).join("")} hits ${rs.map((x) => x.hits).join(",")} medals ${rs.map((x) => (x.medal ?? "-")[0]).join("")} nearest rival at -200 m: ${rs.map((x) => x.gapEnd == null ? "?" : Math.round(x.gapEnd)).join(",")}${process.env.WHY ? " " + JSON.stringify(rs.map((x) => x.why)) : ""}${rs.every((x) => x.done) ? "" : " NOT FINISHED"}`); }
  }
}
