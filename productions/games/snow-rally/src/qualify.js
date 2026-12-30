// Qualifying: one drive alone against the clock decides the order of the start. The rivals' times are real drives: the same
// drivers with the same styles and mistakes as in the race, one at a time over the same piece of road. Pure: no three.js.
import { makeRivals, resetField, stepRivals, STEP } from "./physics.js";
import { DS, speedProfile } from "./track.js";

/** One lap alone, everybody pushes: a little less time than their race pace gives, where a player would otherwise be first too often. Measured with tools/close.mjs. */
export const PUSH = { beginner: 0.935, amateur: 1, professional: 1 };
export const GRID_ROW = 10; // metres between two marks in the trace of a drive

/** Where the drive ends: a circuit after one lap, a stage after about 33 seconds of our reference driver (a new player needs about 45), on a straight free piece of road. */
const ends = new WeakMap();
export function qualyEnd(T, refTime) {
  if (T.loop) return T.marks.line + T.loop; if (ends.has(T)) return ends.get(T);
  const base = speedProfile(T, { mu: 17, vmax: 44.5, accel: 8, brake: 10 }), at = []; let sum = 0; for (let i = Math.round(T.start / DS); i * DS < T.finish; i++) { sum += DS / Math.max(3, base[i]); at[i] = sum; }
  const time = (s) => at[Math.round(s / DS)] * refTime / sum;
  const near = (list, a, b, s) => (list ?? []).some((x) => s > (x.a ?? x.s) - a && s < (x.b ?? x.s) + b);
  let best = null; for (let s = T.start + 500; s < T.finish - 400; s += 4) { const t = time(s); if (t < 27 || t > 40) continue;
    let bend = 0; for (let k = -30; k <= 20; k += 4) bend = Math.max(bend, Math.abs(T.K[Math.round((s + k) / DS)]));
    const busy = near(T.gaps, 130, 60, s) || near(T.bridges, 40, 40, s) || near(T.tunnels, 40, 40, s) || near(T.jumps, 40, 70, s) || near(T.drops, 60, 60, s) || T.scenery.items.some((o) => Math.abs(o.s - s) < 12), cost = Math.abs(t - 33) + bend * 400 + (busy ? 60 : 0);
    if (!best || cost < best.cost) best = { s, cost }; }
  ends.set(T, best?.s ?? T.start + 1000); return ends.get(T);
}
/** The four rivals, each alone on the road: [{ i, id, time, at }]; at[n] is the time at T.start + n * GRID_ROW. */
export function qualyRuns(T, refTime, seed, level, drivers = [], end = qualyEnd(T, refTime)) {
  const all = [0, 1, 2, 3].map((i) => ({ ...drivers[i], pace: (drivers[i]?.pace ?? 1) * PUSH[level] })), n = all.length, out = [];
  for (let i = 0; i < n; i++) {
    resetField(T, level); const a = makeRivals(T, refTime, seed ^ 0x51a7, level, 4, all)[i], at = [0], nobody = { s: 0, d: 40, x: 1e6, z: 1e6, y: 0, speed: 0, down: 1 }; a.s = T.start; a.d = a.want = a.lane = 0; let t = 0;
    while (a.s < end && t < 200) { const s0 = a.s; nobody.s = a.s; stepRivals([a], nobody, T, t); t += STEP; while (a.s >= T.start + at.length * GRID_ROW) at.push(t); if (a.s >= end) t -= STEP * Math.min(1, (a.s - end) / Math.max(1e-6, a.s - s0)); }
    out.push({ i, id: a.who ?? "r" + i, time: Math.round(t * 1000) / 1000, at });
  }
  resetField(T, level); return out;
}
/** The time of a drive at place s, between two marks. */
export const timeAt = (run, s, start) => { const f = Math.max(0, (s - start) / GRID_ROW), i = Math.min(run.at.length - 1, Math.floor(f)), a = run.at[i], b = run.at[i + 1] ?? run.time; return a + (b - a) * Math.min(1, f - i); };
/** The grid: ids from the first to the last place with their times. time == null: skipped, so last. A tie goes to the rival. */
export function gridOf(runs, time) {
  const l = runs.map((r) => ({ id: r.id, time: r.time })), me = { id: "player", time }; l.sort((a, b) => a.time - b.time); const k = time == null ? l.length : l.filter((r) => r.time <= time).length; l.splice(k, 0, me);
  return { order: l.map((x) => x.id), times: l.map((x) => x.time) };
}
/** What makeRivals needs: the place of the player and of each rival in the order of `ids`. */
export const placesOf = (grid, ids) => ({ player: grid.order.indexOf("player") + 1, rivals: ids.map((id) => grid.order.indexOf(id) + 1) });
