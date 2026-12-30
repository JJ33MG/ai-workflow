// Drives cars into everything solid at many angles and speeds and measures how deep any part of them gets into what you SEE:
// the rock from the vertices of the road mesh, the rest from the outlines of the drawn meshes. Knows nothing of physics.js'
// own idea of a wall. node tools/solid.mjs [source folder] [courses]
import { shape, boxOut, ROCK_OUT, BLOCK_OUT, HW, HL, overlap } from "../src/contact.js";
import { ORDER, courseOf } from "../src/courses.js";
export const COURSES = Object.fromEntries(ORDER.map((k) => [k, courseOf(k)]));
const COLS = [0, 1.3, 2.6, 3.9, 5, 5.7, 6.2, 6.7, 7.2, 7.8, 8.5, 9.4, 10.6, 12.5, 15.5, 19.8];
/** The drawn ground: straight lines between the vertices of the road mesh. */
export function skin(T) {
  const R = 1.5, row = new Map(), at = (i, sg) => { const k = i * 2 + (sg > 0 ? 1 : 0); let r = row.get(k); if (!r) { const s = Math.min(T.length, Math.max(0, i * R)), c = T.cols ? T.cols(s, sg) : COLS; r = { c, y: c.map((d) => { const p = T.pos(s, d * sg); return T.height(s, d * sg, p.x, p.z); }) }; row.set(k, r); } return r; };
  const cut = (r, a) => { const c = r.c; if (a >= c[c.length - 1]) return r.y[c.length - 1]; let j = 0; while (c[j + 1] < a) j++; const t = (a - c[j]) / (c[j + 1] - c[j]); return r.y[j] + (r.y[j + 1] - r.y[j]) * t; };
  return (s, d) => { const f = s / R, i = Math.floor(f), sg = d < 0 ? -1 : 1, a = Math.abs(d), A = cut(at(i, sg), a), B = cut(at(i + 1, sg), a); return A + (B - A) * (f - i); };
}
/** Everything that stands on the ground, as drawn. */
export function drawn(T) {
  const l = [], cell = new Map(), S = T.scenery, add = (o) => { l.push(o); for (let i = Math.floor((o.x - o.r - 3) / 10); i <= Math.floor((o.x + o.r + 3) / 10); i++) for (let j = Math.floor((o.z - o.r - 3) / 10); j <= Math.floor((o.z + o.r + 3) / 10); j++) { const k = i * 1e5 + j; cell.has(k) ? cell.get(k).push(o) : cell.set(k, [o]); } };
  const ring = (r) => Array.from({ length: 12 }, (_, i) => [Math.sin(i / 12 * 6.283) * r, Math.cos(i / 12 * 6.283) * r]), put = (kind, pts, x, z, a, k, y, h, it) => add({ ...shape(pts, x, z, a, k), kind, y, h, it });
  for (const it of S.items) { const a = it.h + it.a, k = it.k ?? 1; if (it.kind === "rock") put("rock", ROCK_OUT, it.x, it.z, a, k, it.y, 0.67 * k, it); else if (it.kind === "block") put("block", BLOCK_OUT, it.x, it.z, a, k, it.y, 1.3 * k, it); else if (it.kind === "log") put("log", boxOut(it.len / 2, 0.38), it.x, it.z, a, 1, it.y, 0.74, it); else if (it.kind === "bale") put("bale", boxOut(1.075, 0.475), it.x, it.z, a, 1, it.y, 1.05, it); else if (it.kind === "post") put("post", ring(0.21), it.x, it.z, a, 1, it.y, 3.7, it); }
  for (const r of S.rocks) put("rock", ROCK_OUT, r.x, r.z, r.a, r.k, r.y, 0.67 * r.k);
  // trunk of each kind of plant, as a part of its width; null: soft, a car goes through
  const TRUNK = { snow: [0.016, 0.016, 0.016], desert: [0.056, null, 0.03], autumn: [0.022, 0.022, 0.014], volcano: [0.032, null, 0.03] }[T.world ?? "snow"];
  for (const t of S.trees) if (TRUNK[t.v]) put("tree", ring(t.w * TRUNK[t.v]), t.x, t.z, t.a, 1, t.y, t.h * 0.8);
  // tunnel walls: ice and rock follow the road, the barn and the hollow tree are straight
  for (const t of T.tunnels ?? []) { const mid = (t.a + t.b) / 2, c = T.at(mid), n = Math.round((t.b - t.a) / 2), straight = t.kind === "barn" || t.kind === "tree"; for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const s = t.a + (i + 0.5) * (t.b - t.a) / n, f = s - mid, p = straight ? { x: c.x + Math.sin(c.h) * f + Math.cos(c.h) * e * 6.1, z: c.z + Math.cos(c.h) * f - Math.sin(c.h) * e * 6.1, h: c.h } : T.pos(s, e * 6.1); put("tunnel", boxOut(0.2, (t.b - t.a) / n / 2), p.x, p.z, p.h, 1, T.yAt(s) - 1, 3.4); } }
  for (const s of T.loop ? [T.marks.line] : [T.start + 40, T.finish]) for (const e of [-1, 1]) { const p = T.pos(s, e * 8.2); put("leg", ring(0.77), p.x, p.z, 0, 1, T.yAt(s) - 1, 7); }
  for (const b of T.bridges) for (const e of [-1, 1]) for (let s = b.a - 6; s <= b.b + 6; s += 4) { const q = T.pos(s + 2, e * 4.85); put("rail", boxOut(0.15, 2.05), q.x, q.z, q.h, 1, T.yAt(s) - 0.5, 1.8); }
  for (const h of S.houses ?? []) put("house", boxOut(3.5, 2.7), h.x, h.z, h.a, h.k, h.y, 5);
  return { list: l, near: (x, z) => cell.get(Math.floor(x / 10) * 1e5 + Math.floor(z / 10)) ?? [] };
}
const RIM = (() => { const l = []; for (let f = -HL; f <= HL + 1e-6; f += HL / 7) l.push([HW - 0.015, f], [-HW + 0.015, f]); for (let r = -HW + 0.015; r < HW; r += HW / 5) l.push([r, HL], [r, -HL]); return l; })();
/** Metres that the worst point of the car is inside something, and what it is in. */
export function depthOf(T, sk, dr, c, ground = true) {
  let worst = 0, what = null; const sin = Math.sin(c.h), cos = Math.cos(c.h), P = RIM.map(([r, f]) => [c.x + cos * r + sin * f, c.z - sin * r + cos * f]);
  for (const o of dr.near(c.x, c.z)) {
    if (o.y + o.h < c.y + 0.3 || o.y > c.y + 1.3 || (o.it?.solid && T.gone.has(o.it.solid.id))) continue;
    const inside = (x, z, poly, turn) => { let m = 1e9; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez), q = (ez * (a[0] - x) - ex * (a[1] - z)) * turn / l; if (q < m) m = q; } return m; };
    for (const [x, z] of P) { const m = inside(x, z, o.poly, o.turn); if (m > worst) { worst = m; what = o.kind; } }
    for (const [x, z] of o.poly) { const dx = x - c.x, dz = z - c.z, m = Math.min(HW - Math.abs(dx * cos - dz * sin), HL - Math.abs(dx * sin + dz * cos)); if (m > worst) { worst = m; what = o.kind; } }
  }
  const cany = T.world === "desert" && c.s > T.marks.canyon0 - 38 && c.s < T.marks.canyon1 + 24, gap = T.gaps.find((g) => c.s > g.a - 12 && c.s < g.b + 12);
  if (ground && (cany || gap)) for (const [x, z] of P) {
    const q = T.locate(x, z, c.s), up = c.y > T.yAt(c.s) + 0.8 && Math.abs(c.d) < 9 ? 0 : T.yAt(q.s) - T.yAt(c.s), top = c.y + 0.5 + (Math.abs(up) < 1.2 ? Math.max(0, up) : 0); if (Math.abs(q.d) > (cany ? 19 : 15) || sk(q.s, q.d) <= top) continue;
    let m = 0.02; const sg = Math.sign(q.d); while (m < 3) { if ((cany && sk(q.s, q.d - sg * m) <= top) || (gap && (sk(q.s - m, q.d) <= top || sk(q.s + m, q.d) <= top || (gap.floor && (sk(q.s, q.d - m) <= top || sk(q.s, q.d + m) <= top))))) break; m += 0.02; }
    if (m > worst) { worst = m; what = gap && !cany ? "cliff" : "rock wall"; }
  }
  return { worst, what };
}
/** Every obstacle and wall of a course, hit from all sides. Returns the worst depth per kind, with the case that did it. */
export function ram(T, P, { angles = [0, 0.15, 0.4, 0.8, 1.2, 1.57, 2.2, 3.14], speeds = [6, 18, 32, 45], every = 1, spec = null } = {}) {
  const sk = skin(T), dr = drawn(T), res = {}; let runs = 0;
  const drive = (s, d, h, v, input, time, label) => {
    P.resetField(T, "amateur"); const c = P.makeCar(T, s, d, spec); c.h = h; c.vx = Math.sin(h) * v; c.vz = Math.cos(h) * v; c.speed = v; if (depthOf(T, sk, dr, c).worst > 0.01 || depthOf(T, sk, dr, { ...c, y: c.y - 0.7 }, false).worst > 0.01) return; runs++; // must start free
    for (let i = 0; i < time * 60; i++) { P.stepCar(c, input, T); const w = depthOf(T, sk, dr, c); if (w.worst > 0) { const k = w.what, r = res[k] ??= { worst: 0, over: 0 }; if (w.worst > r.worst) { r.worst = w.worst; r.case = { ...label, step: i, s: +c.s.toFixed(1), d: +c.d.toFixed(2), down: c.down > 0, y: +(c.y - T.yAt(c.s)).toFixed(2) }; } if (w.worst > 0.1) r.over++; } }
  };
  const seen = {}, G = (steer, gas = 1, brake = 0) => ({ steer, gas, brake, hand: false });
  for (const o of dr.list) {
    const q = T.locate(o.x, o.z); if (Math.abs(q.d) > 26) continue; const n = seen[o.kind] = (seen[o.kind] ?? 0) + 1; if (n % ({ tree: 40, rock: 5, bale: 9, rail: 5, tunnel: 3 }[o.kind] ?? 1) || (n * 7) % every) continue;
    for (const v of speeds) for (const a of angles) for (const off of [-1.1, 0.3]) { const h = T.at(q.s).h + a * (n % 2 ? 1 : -1), back = o.r + 3 + v * 0.05, x = o.x - Math.sin(h) * back + Math.cos(h) * off, z = o.z - Math.cos(h) * back - Math.sin(h) * off, p = T.locate(x, z, q.s); if (T.marks.canyon0 && Math.abs(p.d) > 24) continue; /* behind the rim, no car gets there */ drive(p.s, p.d, h, v, G(((n + a * 10) | 0) % 3 - 1), 1.6, { at: o.kind, v, a, off }); }
  }
  if (T.marks.canyon0) for (let s = T.marks.canyon0 - 40, n = 0; s < T.marks.canyon1 + 36; s += 11, n++) for (const v of speeds) for (const a of angles) { const e = n % 2 ? 1 : -1; if ((n + ((a * 10) | 0)) % every) continue; drive(s, e * (n % 3) * 2, T.at(s).h + a * e, v, G(e * (n % 4 < 2 ? 1 : 0)), 2.4, { at: "canyon", s, v, a }); }
  for (const g of T.gaps) for (const v of [6, 12, 18, 22, 25, 27, 29, 31, 33, 36, 40, 45]) for (const d of [-5, 0, 4]) for (const a of [0, 0.12]) drive(g.a - 30, d, T.at(g.a - 30).h + a, v, G(0, v > 20 ? 1 : 0.35), 4, { at: "gap", v, a, d });
  return { res, runs };
}
/** Whole races: you (a clumsy player) and the four rivals, every step of every car. */
export function races(T, P, sim, { level = "professional", player = "beginner", seeds = [1, 2, 3], crew = null, spec = null } = {}) {
  const sk = skin(T), dr = drawn(T), out = { player: 0, rival: 0, cars: 0 }, ref = P.referenceRun(T).time; let n = 0;
  for (const seed of seeds) sim(T, ref, level, player, seed, (c, list) => {
    n++; const w = depthOf(T, sk, dr, c); if (w.worst > out.player) { out.player = w.worst; out.playerCase = { seed, what: w.what, s: +c.s.toFixed(1), d: +c.d.toFixed(2), down: c.down > 0 }; }
    for (const a of list) { const q = depthOf(T, sk, dr, a); if (q.worst > out.rival) { out.rival = q.worst; out.rivalCase = { seed, id: a.id, what: q.what, s: +a.s.toFixed(1), d: +a.d.toFixed(2), down: a.down > 0, spin: a.spin, wide: a.wide }; }
      if (!(c.safe > 0) && !(c.down > 0) && !(a.safe > 0) && !(a.down > 0) && Math.abs(a.y - c.y) < 1.2) { const o = overlap(c.x, c.z, c.h, HW, HL, shape(boxOut(HW, HL), a.x, a.z, a.h, 1)); if (o && o.depth > out.cars) out.cars = o.depth; } }
  }, { spec, drivers: crew ? crew(seed) : undefined, grid: process.env.GRID ? { player: 1 + (seed + Number(process.env.GRID)) % 5, rivals: [1, 2, 3, 4].map((i) => 1 + (seed + Number(process.env.GRID) + i) % 5) } : null });
  return { ...out, steps: n };
}
if (process.argv[1]?.endsWith("solid.mjs")) {
  const dir = process.argv[2] ?? new URL("../src", import.meta.url).pathname, { makeTrack } = await import(dir + "/track.js"), P = await import(dir + "/physics.js");
  // SPEC=slow|fast: the slowest or fastest car the garage can make; CREW=1: the drivers of the career with their own styles
  const { SAFE } = await import("../src/garage.js"), end = { slow: 0, fast: 1 }[process.env.SPEC], spec = end == null ? null : Object.fromEntries(Object.entries(SAFE).map(([k, v]) => [k, v[k === "mass" ? 1 - end : end]]));
  if (process.env.RACES) { const { race } = await import("./sim.mjs"), { newCareer, nextRace } = await import("../src/career.js"); for (const k of (process.argv[3] ?? ORDER.join()).split(",")) for (const level of ["beginner", "amateur", "professional"]) console.log(k, level, JSON.stringify(races(makeTrack(COURSES[k]), P, race, { level, spec, seeds: [1, 2, 3, 4], crew: process.env.CREW ? (seed) => nextRace({ ...newCareer(seed * 7919, level, process.env.FOLLOW ? { [level]: { step: Number(process.env.FOLLOW), clear: 0 } } : {}), calendar: [k] }).drivers : null }))); }
  else for (const k of (process.argv[3] ?? ORDER.join()).split(",")) { const t0 = Date.now(), r = ram(makeTrack(COURSES[k]), P, { spec, every: Number(process.env.EVERY ?? 1) }); console.log(k, r.runs, "runs", Date.now() - t0, "ms"); for (const [n, v] of Object.entries(r.res)) console.log("  ", n.padEnd(10), (v.worst * 100).toFixed(0).padStart(4), "cm, steps over 10 cm:", v.over, JSON.stringify(v.case)); }
}
