// How the six cars compare: the same key player, alone, on every course: node tools/garage.mjs [courses] [runs] [player] [--tune]
// --tune: the starter car with every single setting instead. Times are means over the runs (same mistakes for every car).
import { makeTrack } from "../src/track.js"; import { ORDER, courseOf } from "../src/courses.js"; import { rng } from "../src/logic.js"; import * as P from "../src/physics.js"; import * as G from "../src/garage.js"; import { PLAYERS } from "./sim.mjs";
/** One run without rivals; the player knows what the car can take in a corner. */
export function solo(T, spec, player, seed) {
  const o = PLAYERS[player], r = rng(seed * 977 + 5); P.resetField(T, "amateur"); const c = P.makeCar(T, T.start, 0, spec), drive = P.makeDriver(T, { mu: 15.5 * spec.grip, skill: o.skill, far: o.far, gain: o.gain, damp: o.damp }), queue = []; let t = 0, wrong = 0, dir = 0;
  while (c.s < T.finish && t < 260) {
    const e = o.delay * o.sees * P.STEP, w = drive({ ...c, x: c.x + c.vx * e, z: c.z + c.vz * e, s: Math.min(T.length - 9, c.s + c.speed * e), h: c.h + c.yaw * e * 0.6 }); if (wrong <= 0 && r() < o.slipRate * P.STEP) { wrong = 0.25 + r() * 0.45; dir = r() < 0.5 ? 0 : r() < 0.5 ? 1 : -1; } wrong -= P.STEP;
    let k = Math.abs(w.steer) < o.dead ? 0 : Math.sign(w.steer); if (wrong > 0) k = dir; queue.push({ k, gas: o.brakes ? w.gas : w.brake ? 0 : 1, brake: o.brakes ? w.brake : 0 }); const q = queue.length > o.delay ? queue.shift() : { k: 0, gas: 1, brake: 0 };
    P.stepCar(c, { steer: P.helpSteer(c, q.k, T, false), gas: q.gas, brake: q.brake, hand: false }, T); t += P.STEP;
  }
  return { t, done: c.s >= T.finish, bumps: c.crashes + c.hits };
}
export function mean(T, spec, player, runs) { let t = 0, bumps = 0, lost = 0; for (let i = 1; i <= runs; i++) { const r = solo(T, spec, player, i); if (!r.done) lost++; t += r.t; bumps += r.bumps; } return { t: t / runs, bumps: bumps / runs, lost }; } // a run that is not home after 260 s counts as 260 s
if (process.argv[1]?.endsWith("garage.mjs")) {
  const a = process.argv.slice(2).filter((x) => !x.startsWith("--")), names = (a[0] ?? ORDER.join()).split(","), runs = Number(a[1] ?? 60), pl = a[2] ?? "average", tracks = names.map((k) => makeTrack(courseOf(k))), world = names.map((k) => courseOf(k).world), g = G.newGarage(), all = [...G.CARS.map((c) => c.key)];
  const rows = process.argv.includes("--tune") ? [["today", g], ...G.TUNES.flatMap((t) => t.options.filter((o) => o.key !== t.base).map((o) => [`${t.key} ${o.key}`, G.change(g, { [t.key]: o.key })]))].map(([n, x]) => [n, (w) => G.specOf(x, w)]) : all.map((k) => [k, (w) => G.specOf(g, w, k)]);
  console.log(pl.padEnd(13), names.map((k) => k.padStart(6)).join(" ")); const T = rows.map(([n, spec]) => { const m = tracks.map((t, i) => mean(t, spec(world[i]), pl, runs)); console.log(n.padEnd(13), m.map((x) => x.t.toFixed(1).padStart(6)).join(" "), "  mean", (m.reduce((s, x) => s + x.t, 0) / m.length).toFixed(2), "bumps", (m.reduce((s, x) => s + x.bumps, 0) / m.length).toFixed(2), m.some((x) => x.lost) ? "not home: " + m.map((x) => x.lost).join(" ") : ""); return m.map((x) => x.t); });
  console.log("fastest".padEnd(13), names.map((_, i) => rows[T.reduce((b, r, j) => (r[i] < T[b][i] ? j : b), 0)][0].slice(0, 6).padStart(6)).join(" ")); console.log("spread %".padEnd(13), names.map((_, i) => ((Math.max(...T.map((r) => r[i])) / Math.min(...T.map((r) => r[i])) - 1) * 100).toFixed(1).padStart(6)).join(" "));
}
