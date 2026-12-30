// The stage: centre line, height profile and ground height, all from one seed (no three.js, runs in node too).
import { rng } from "./logic.js";
import { makeScenery } from "./scenery.js";

export const DS = 2;            // metres between stations
export const TUNNEL = 5.9;     // half the width inside a tunnel, barn or hollow tree
export const HALF = 6.2;        // half width of the driveable road
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

/** Value noise in the plane, 0..1, fixed per seed. */
export function makeNoise(seed) {
  const r = rng(seed), p = new Float32Array(4096);
  for (let i = 0; i < 4096; i++) p[i] = r();
  const at = (x, y) => p[(Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) & 4095];
  const n = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return lerp(lerp(at(xi, yi), at(xi + 1, yi), u), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), u), v);
  };
  n.fbm = (x, y, o = 4) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { s += n(x, y) * a; t += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; } return s / t; };
  return n;
}

/** Corner list per part of the stage: [length, degrees]. Straight = 0 degrees. The heading always comes back towards north.
 *  Jumps, the canyon gap and the bridge get their own straight, so there is always room to take off and to land. */
function layout(seed, world) {
  const r = rng(seed), list = [], marks = { jumps: [], gaps: [], bridges: [] };
  let h = 0, len = 0;
  const add = (l, a) => { list.push([l, a]); h += a; len += l; };
  let side = r() < 0.5 ? -1 : 1;
  const turn = (lMin, lMax, aMin, aMax, straight) => {
    const l = lerp(lMin, lMax, r());
    let a = lerp(aMin, aMax, r()) * side;
    if (Math.abs(h + a) > 66) a = Math.sign(a) * Math.max(14, 66 - Math.abs(h)) * (Math.abs(h) > 52 ? -1 : 1);
    add(l, a); side = -side;
    if (r() < 0.18) side = -side;
    if (Math.abs(h) > 30) side = -Math.sign(h);
    if (straight) add(lerp(straight[0], straight[1], r()), 0);
  };
  const jump = (hgt = 2.6, up = 24, down = 46, room = 112) => { marks.jumps.push({ s: len + up + 10, h: hgt, up, down }); add(room, 0); };
  add(118, 0);
  if (world === "desert") {
    turn(115, 130, 22, 32, null);
    jump(2.7);
    while (len < 640) turn(105, 140, 38, 66, r() < 0.4 ? [15, 40] : null);
    jump(3.0, 26, 50, 118);
    marks.canyon0 = len;
    turn(90, 110, 40, 60, null); turn(88, 104, 50, 74, null);
    jump(2.3, 22, 40, 100);
    while (len < 1420) turn(86, 106, 48, 76, r() < 0.3 ? [10, 24] : null);
    marks.canyon1 = len;
    add(30, 0); marks.gaps.push({ a: len + 80, b: len + 102, h: 4.1, up: 34 }); add(176, 0);
    while (len < 2060) turn(105, 135, 40, 64, null);
    for (let i = 0; i < 3; i++) marks.jumps.push({ s: len + 26 + i * 46, h: 1.75, up: 16, down: 26 }); add(174, 0);
    while (len < 2640) turn(92, 124, 40, 74, r() < 0.35 ? [16, 40] : null);
    jump(3.1, 26, 52, 122);
    add(110, -h * 0.6);
  } else {
    turn(110, 125, 22, 32, [10, 20]);
    jump(2.6);
    while (len < 560) turn(82, 120, 34, 62, r() < 0.35 ? [20, 45] : null);
    jump(2.9, 25, 48);
    marks.climb = len;
    while (len < 1330) turn(84, 112, 48, 82, r() < 0.3 ? [16, 40] : null);
    marks.crest = len;
    jump(3.2, 26, 60, 128);
    turn(120, 150, 26, 40, [10, 20]);
    add(110, -h * 0.75);
    marks.lake0 = len + 10;
    add(130, -h);
    turn(190, 210, 40, 54, null);
    turn(190, 210, 50, 62, null);
    marks.lake1 = len - 5;
    add(70, -h * 0.4);
    marks.night = len;
    turn(84, 112, 36, 60, null);
    marks.bridges.push({ a: len + 26, b: len + 72 }); add(92, 0);
    turn(84, 112, 40, 66, null);
    jump(2.8);
    while (len < 2700) turn(78, 114, 38, 74, r() < 0.4 ? [16, 40] : null);
    jump(2.6, 24, 46, 108);
    add(100, -h * 0.6);
  }
  add(60, 0);
  marks.finish = len - 20;
  add(260, 0);
  return { list, marks, length: len };
}

/** The same, but from a course's own plan (see courses.js). */
function planned(seed, plan) {
  const r = rng(seed), list = [], marks = { jumps: [], gaps: [], bridges: [], tunnels: [], drops: [], grades: [], calm: [] };
  let h = 0, len = 0, side = r() < 0.5 ? -1 : 1;
  const add = (l, a) => { list.push([l, a]); h += a; len += l; }, straight = (l) => add(l, 0);
  const turn = ([l0, l1], [a0, a1], p, st) => {
    const l = lerp(l0, l1, r()); let a = lerp(a0, a1, r()) * side;
    if (Math.abs(h + a) > 66) a = Math.sign(a) * Math.max(14, 66 - Math.abs(h)) * (Math.abs(h) > 52 ? -1 : 1);
    add(l, a); side = -side; if (r() < 0.18) side = -side; if (Math.abs(h) > 30) side = -Math.sign(h);
    if (r() < p) straight(lerp(st[0], st[1], r()));
  };
  straight(118);
  for (const [k, ...o] of plan) {
    if (k === "turns") { const end = len + o[0]; while (len < end - 40) turn(o[1], o[2], o[3], o[4]); }
    else if (k === "jump") { const [hgt = 2.6, up = 24, down = 46, room = 112] = o; marks.jumps.push({ s: len + up + 10, h: hgt, up, down }); straight(room); }
    else if (k === "row") { for (let i = 0; i < o[0]; i++) marks.jumps.push({ s: len + 26 + i * o[2], h: o[1], up: 16 + (o[1] - 1.75) * 9, down: Math.min(o[2] - 20, 26 + (o[1] - 1.75) * 22) }); straight(o[0] * o[2] + 36); }
    else if (k === "gap") { const g = o[0]; marks.gaps.push({ a: len + 110, b: len + 110 + g.w, ...g }); marks.calm.push([len + 40, len + 190 + g.w]); straight(188 + g.w); }
    else if (k === "drop") { const d = o[0], s = len + 96; marks.drops.push({ s, ...d }); marks.calm.push([len + 40, s + d.len + 50]); straight(96 + d.len + 56); }
    else if (k === "bridge") { marks.bridges.push({ a: len + 34, b: len + 34 + o[0], depth: o[1], high: true }); marks.calm.push([len, len + 68 + o[0]]); straight(68 + o[0]); }
    else if (k === "tunnel") { marks.tunnels.push({ kind: o[0], a: len + 44, b: len + 44 + o[1] }); marks.calm.push([len + 20, len + 70 + o[1]]); straight(84 + o[1]); }
    else if (k === "grade") marks.grades.push([len, len + o[1], o[0]]);
    else if (k === "slide") { marks.climb = len + 60; marks.slide = { a: len + 40 }; }
    else if (k === "slideEnd") { marks.crest = len - 40; marks.slide.b = len; }
  }
  add(100, -h * 0.7); add(60, 0); marks.finish = len - 20; add(260, 0);
  return { list, marks, length: len };
}

/** A closed circuit through control points, brought to exactly `L` metres and cut in stations. */
function closedLoop(pts, L) {
  const m = pts.length, D = [], per = 60;
  for (let i = 0; i < m; i++) for (let k = 0; k < per; k++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((o) => pts[(i + o + m) % m]), t = k / per;
    const f = (q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t);
    D.push([f(0), f(1)]);
  }
  // round the corners off a little, then measure
  let P = D; const N = D.length;
  for (let w = 0; w < 40; w++) P = P.map((p, i) => { const a = P[(i + N - 6) % N], b = P[(i + 6) % N]; return [p[0] * 0.5 + (a[0] + b[0]) * 0.25, p[1] * 0.5 + (a[1] + b[1]) * 0.25]; });
  const cum = [0]; for (let i = 0; i < N; i++) { const a = P[i], b = P[(i + 1) % N]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const k = L / cum[N], n = Math.round(L / DS), X = [], Z = []; let j = 0;
  for (let i = 0; i < n; i++) { const s = i * DS / k; while (cum[j + 1] < s) j++; const t = (s - cum[j]) / (cum[j + 1] - cum[j]), a = P[j], b = P[(j + 1) % N]; X.push(lerp(a[0], b[0], t) * k); Z.push(lerp(a[1], b[1], t) * k); }
  return { X, Z, n };
}
// the first circuit: a long start straight, a wide sweep, an S through the wood and a hairpin back
const RING = [[0, 0], [0, 95], [0, 190], [-34, 262], [-108, 290], [-176, 250], [-176, 172], [-126, 118], [-140, 62], [-186, 26], [-196, -40], [-196, -110], [-190, -172], [-140, -212], [-70, -196], [-14, -130], [0, -62]];
function ring(laps, L, course) {
  if (course.pts) return { list: [], marks: { jumps: (course.jumps ?? []).map((j) => ({ s: 0, ...j })), gaps: (course.gaps ?? []).map((g) => ({ ...g })), bridges: [], tunnels: [], line: 66, finish: 66 + laps * L }, length: 66 + laps * L + 260 };
  // jumps are given on the lap: one just behind the line, one on the straightest piece of the way back
  return { list: [], marks: { jumps: [{ s: 124, h: 2.5, up: 22, down: 44 }, { s: 0, h: 2.7, up: 24, down: 46, find: [560, 1000] }], gaps: [], bridges: [], line: 66, finish: 66 + laps * L }, length: 66 + laps * L + 260 };
}

/** course: a seed (snow stage) or { seed, world, laps, plan | pts, ... } (see courses.js) */
export function makeTrack(course) {
  if (typeof course === "number") course = { seed: course };
  const { seed, world = "snow", laps = 0 } = course;
  const r = rng(seed ^ 0x9e37), loop = laps ? 1120 : 0; // 1120 m = 7 tyre track tiles and 40 lantern steps: every lap fits on itself
  const { list, marks, length } = laps ? ring(laps, loop, course) : course.plan ? planned(seed, course.plan) : layout(seed, world);
  const n = Math.floor(length / DS) + 1, nL = loop / DS;
  const X = new Float32Array(n), Z = new Float32Array(n), Y = new Float32Array(n), H = new Float32Array(n), K = new Float32Array(n);
  if (loop) {
    const C = closedLoop(course.pts ?? RING, loop), at = (i) => ((i % nL) + nL) % nL, h = []; let old = 0;
    const dir = (i) => Math.atan2(C.X[at(i + 1)] - C.X[at(i - 1)], C.Z[at(i + 1)] - C.Z[at(i - 1)]);
    const next = (i) => { let a = dir(i); while (a - old > Math.PI) a -= TAU; while (a - old < -Math.PI) a += TAU; old = a; return a; };
    for (let i = 0; i < nL; i++) h.push(next(i));
    const full = next(0) - h[0], hh = (i) => h[at(i)] + Math.floor(i / nL) * full; // one whole turn per lap
    for (let i = 0; i < n; i++) { X[i] = C.X[at(i)]; Z[i] = C.Z[at(i)]; H[i] = hh(i); K[i] = (hh(i + 2) - hh(i - 2)) / (4 * DS); }
  } else {
    // curvature: every corner is a sin² bump, so the steering builds up and fades out
    let s0 = 0;
    for (const [l, a] of list) {
      if (a) for (let i = Math.ceil(s0 / DS); i * DS < s0 + l && i < n; i++) K[i] += (a * Math.PI / 180) * 2 / l * Math.sin(Math.PI * (i * DS - s0) / l) ** 2;
      s0 += l;
    }
    for (let i = 1; i < n; i++) {
      H[i] = H[i - 1] + (K[i] + K[i - 1]) / 2 * DS;
      const h = (H[i] + H[i - 1]) / 2;
      X[i] = X[i - 1] + Math.sin(h) * DS; Z[i] = Z[i - 1] + Math.cos(h) * DS;
    }
  }
  marks.tunnels ??= []; marks.drops ??= []; marks.grades ??= []; marks.calm ??= [];
  for (const t of loop ? course.tunnels ?? [] : []) marks.tunnels.push({ ...t });
  const { climb = 1e6, crest = 1e6, lake0 = 1e6, lake1 = 1e6 + 1, canyon0 = 1e6, canyon1 = 1e6, finish, jumps, gaps, bridges, tunnels, drops } = marks, hasLake = lake0 < 1e6;
  // on a circuit the big moments go to the straightest piece in their window
  const calmest = ([w0, w1], before, after, taken = []) => { let bk = 9, bs = w0; for (let s = w0; s < w1; s += 4) { if (taken.some(([a, b]) => s + after > a && s - before < b)) continue; let k = 0; for (let q = -before; q <= after; q += 4) k = Math.max(k, Math.abs(K[Math.round((s + q) / DS)])); if (k < bk) { bk = k; bs = s; } } return bs; };
  for (const g of gaps) if (g.find) { g.a = calmest(g.find, 80, g.w + 56); g.b = g.a + g.w; }
  for (const j of jumps) if (j.find) { let bk = 9; for (let s = j.find[0]; s < j.find[1]; s += 4) { let k = 0; for (let q = -26; q <= 62; q += 4) k = Math.max(k, Math.abs(K[Math.round((s + q) / DS)])); if (k < bk) { bk = k; j.s = s; } } }
  for (const j of jumps) if (j.through) tunnels.push({ kind: j.through, a: j.s + 3, b: j.s + 29 });
  for (const t of tunnels) if (t.find) { t.a = calmest(t.find, 34, t.len + 22, jumps.map((j) => [j.s - 45, j.s + 70])); t.b = t.a + t.len; }
  // a road that crosses itself: the second time over a bridge
  if (course.cross) { let b = 1e9, ci = 0, cj = 0; for (let i = 60; i < nL - 60; i++) for (let j = i + 60; j < nL - 20; j++) { const q = (X[i] - X[j]) ** 2 + (Z[i] - Z[j]) ** 2; if (q < b) { b = q; ci = i; cj = j; } } marks.under = ci * DS; bridges.push({ a: cj * DS - 25, b: cj * DS + 25, over: true, high: true, mid: cj * DS, rise: 8.4 }); }
  for (const b of bridges) b.half = 4.85;
  const sm = loop ? (s) => ((s % loop) + loop) % loop : (s) => s;
  // height: long waves, the climb, the descent; every jump is a ramp that ends in a lip, with a long landing slope behind it
  const ph = r() * TAU, gapLift = (g, s) => { const q = s - g.a; if (q <= -g.up) return 0; if (q <= 0) return g.h * (1 + q / g.up) ** 2; const e = s - g.b; return e < 0 ? g.h - 1.3 * (q / (g.b - g.a)) : (g.h - 1.3) * (1 - smooth(-4, 58, e)); };
  for (let i = 0; i < n; i++) {
    const s = sm(i * DS);
    let y;
    if (loop) { const flat = course.cross ? 0.35 : 1; y = flat * (2.6 * Math.sin(s / loop * TAU + 1) + 1.1 * Math.sin(s / loop * TAU * 4 + 2)); for (const b of bridges) y = lerp(y, b.rise, smooth(b.mid - 150, b.mid - 30, s) * (1 - smooth(b.mid + 30, b.mid + 150, s))); }
    else if (course.plan) {
      let roll = smooth(40, 160, s) * (1 - smooth(finish - 70, finish - 10, s)); for (const [a, b] of marks.calm) roll *= 1 - 0.93 * smooth(a - 50, a, s) * (1 - smooth(b, b + 50, s));
      y = (course.start ?? 0) + roll * (1.9 * Math.sin(s / 64 + ph) + 0.8 * Math.sin(s / 28 + ph * 2)); for (const [a, b, dy] of marks.grades) y += dy * smooth(a, b, s);
    }
    else if (world === "desert") y = smooth(40, 160, s) * (1 - smooth(finish - 70, finish - 10, s)) * (2.4 * Math.sin(s / 72 + ph) + 1.1 * Math.sin(s / 31 + ph * 2)) * (1 - 0.7 * smooth(canyon1 - 60, canyon1, s) * (1 - smooth(canyon1 + 200, canyon1 + 260, s))) - 12 * smooth(canyon0 - 60, canyon0 + 160, s) + 24 * smooth(canyon0 + 260, canyon1, s) - 14 * smooth(canyon1 + 240, canyon1 + 620, s);
    else {
      y = 46 * smooth(climb - 40, crest, s) - 34 * smooth(crest + 30, lake0 - 26, s) + 10 * smooth(lake1 + 60, lake1 + 420, s);
      const roll = smooth(40, 160, s) * (1 - smooth(lake0 - 90, lake0 - 40, s)) + smooth(lake1 + 40, lake1 + 130, s) * (1 - smooth(finish - 70, finish - 10, s));
      y += roll * (1.7 * Math.sin(s / 61 + ph) + 0.7 * Math.sin(s / 27 + ph * 2));
    }
    for (const j of jumps) { const q = s - j.s; if (q > -j.up && q < j.down) y += q <= 0 ? j.h * (1 + q / j.up) ** 2 : j.h * (1 - smooth(-6, j.down, q)); }
    for (const g of gaps) y += gapLift(g, s);
    for (const g of drops) { const q = s - g.s; if (q > -g.up) y += q <= 0 ? g.h * (1 + q / g.up) ** 2 : g.h - (g.fall + g.h) * smooth(0, g.len, q); }
    Y[i] = y;
  }
  const lakeY = hasLake ? Y[Math.round((lake0 + lake1) / 2 / DS)] : -1e3;
  const climbSide = r() < 0.5 ? 1 : -1;
  const noise = makeNoise(seed ^ 0x77);
  const T = { seed, world, laps, loop, span: loop || length, n, X, Y, Z, H, K, length, marks, jumps, gaps, bridges, cuts: [], hasLake, lakeY, climbSide, noise, finish, start: 26, sm, tunnels, drops, course, slide: marks.slide ?? null, steep: drops.length ? 26 : 14 };
  T.at = (s) => {
    const f = clamp(s / DS, 0, n - 1.001), i = Math.floor(f), k = f - i;
    return { x: lerp(X[i], X[i + 1], k), y: lerp(Y[i], Y[i + 1], k), z: lerp(Z[i], Z[i + 1], k), h: lerp(H[i], H[i + 1], k), k: lerp(K[i], K[i + 1], k) };
  };
  T.yAt = (s) => { const f = clamp(s / DS, 0, n - 1.001), i = Math.floor(f); return lerp(Y[i], Y[i + 1], f - i); };
  /** World position of (s, d); d > 0 is to the left hand of the driving direction's x axis (see `right`). */
  T.pos = (s, d) => { const p = T.at(s); return { x: p.x + Math.cos(p.h) * d, y: p.y, z: p.z - Math.sin(p.h) * d, h: p.h, k: p.k }; };
  T.lakeHalf = (s) => { const u = (s - lake0) / (lake1 - lake0); return u <= 0 || u >= 1 ? 0 : 92 * Math.pow(Math.sin(Math.PI * u), 0.55); };
  T.gapAt = (s, m = 0.5) => { const q = sm(s); for (const g of gaps) if (q > g.a - m && q < g.b + m) return g; return null; };
  /** The canyon gap whose cliffs a car at s could touch, or null. */
  /** Where every flight begins (the lip of each crest, gap and drop). */
  T.ramps = [...jumps.map((j) => j.s), ...gaps.map((g) => g.a), ...(drops ?? []).map((q) => q.s)];
  T.gapNear = (s) => { const q = sm(s); for (const g of gaps) if (q > g.a - 14 && q < g.b + 14) return g; return null; };
  T.bridgeAt = (s) => { const q = sm(s); let k = 0; for (const b of bridges) k = Math.max(k, smooth(b.a - 7, b.a, q) * (1 - smooth(b.b, b.b + 7, q))); return k; };
  /** 1 on the ice, 0 on snow. A bridge is icy too. */
  T.wet = world === "autumn" ? 0.16 : 0; // mud holds a little less than sand
  T.ice = (s, d) => (T.wet ? T.wet * (1 - smooth(HALF, HALF + 2, Math.abs(d))) : hasLake ? Math.max(smooth(0, 5, T.lakeHalf(s) - Math.abs(d)), 0.55 * T.bridgeAt(s)) : 0);
  /** How far from the centre line the marked road goes. */
  T.limit = (s) => (hasLake ? Math.max(HALF, Math.min(24, T.lakeHalf(s) - 6)) : HALF);
  /** The tunnel, barn or hollow tree at s (with room m before and after), or null. */
  T.tunnelAt = (s, m = 0) => { const q = sm(s); for (const t of tunnels) if (q > t.a - m && q < t.b + m) return t; return null; };
  /** The bridge with nothing under it at s, or null. */
  T.deckAt = (s, m = 0) => { const q = sm(s); for (const b of bridges) if (b.high && q > b.a - m && q < b.b + m) return b; return null; };
  const tunnelK = (s) => { let k = 0; for (const t of tunnels) k = Math.max(k, smooth(t.a - 9, t.a - 1, s) * (1 - smooth(t.b + 1, t.b + 9, s))); return k; };
  /** Narrow way through on the inside of a corner: middle of the lane at s, or null. */
  T.cutAt = (s) => { const q = sm(s); for (const c of T.cuts) if (q > c.a && q < c.b) return c.side * c.off * smooth(c.a, c.a + 44, q) * (1 - smooth(c.b - 44, c.b, q)); return null; };
  /** 1 in the middle of that way through, 0 outside it. */
  T.lane01 = (s, d) => { const c = T.cutAt(s); return c == null ? 0 : 1 - smooth(2.7, 4.4, Math.abs(d - c)); };
  /** How deep in loose snow or sand: 0 on the road, 1 beside it. */
  T.off = (s, d) => smooth(HALF - 0.4, HALF + 1.4, Math.abs(d)) * (1 - smooth(0, 10, T.lakeHalf(s))) * (1 - T.lane01(s, d));
  // corners wide enough to offer a way through on the inside
  { const want = loop ? 1 : 2, l = [];
    for (let i = 80; i < (loop ? nL : finish / DS) - 60; i++) {
      const k = Math.abs(K[i]), s = i * DS; if (k < 0.012 || k > 0.0235 || k < Math.abs(K[i - 1]) || k <= Math.abs(K[i + 1])) continue;
      if (T.lakeHalf(s - 60) || T.lakeHalf(s + 60) || (s > climb - 80 && s < crest + 60) || (s > canyon0 - 90 && s < canyon1 + 90) || s > finish - 130 || s < 230) continue;
      if (jumps.some((j) => s > j.s - 80 && s < j.s + 125) || bridges.some((b) => s > b.a - 85 && s < b.b + 85) || gaps.some((g) => s > g.a - 120 && s < g.b + 130) || tunnels.some((g) => s > g.a - 95 && s < g.b + 95) || drops.some((g) => s > g.s - 120 && s < g.s + g.len + 90)) continue;
      if (course.cross && Math.abs(s - marks.under) < 110) continue;
      l.push({ a: s - 66, b: s + 66, side: Math.sign(K[i]), off: 13, k });
    }
    l.sort((a, b) => a.k - b.k); for (const c of l) if (T.cuts.length < want && T.cuts.every((o) => Math.abs(o.a - c.a) > 320)) T.cuts.push(c); }
  const skip = new Uint8Array(n); for (const b of bridges) if (b.over) for (let i = 0; i < n; i++) { const q = sm(i * DS); if (q > b.a - 1 && q < b.b + 1) skip[i] = 1; } // the land lies under the bridge, not on it
  const near = (x, z, i) => { const dx = x - X[i], dz = z - Z[i]; return dx * dx + dz * dz; };
  const refine = (x, z, i) => {
    // project on the two segments around station i
    let s = i * DS, d = 0, best = 1e18;
    for (const j of [i - 1, i]) {
      if (j < 0 || j >= n - 1) continue;
      const ex = X[j + 1] - X[j], ez = Z[j + 1] - Z[j], l2 = ex * ex + ez * ez, t = clamp(((x - X[j]) * ex + (z - Z[j]) * ez) / l2, 0, 1);
      const px = x - X[j] - ex * t, pz = z - Z[j] - ez * t, q = px * px + pz * pz;
      if (q < best) { best = q; const h = lerp(H[j], H[j + 1], t); s = (j + t) * DS; d = px * Math.cos(h) - pz * Math.sin(h); }
    }
    return { s, d };
  };
  /** Road coordinates of a world point; `hint` (the last s) makes it cheap for cars and keeps the lap. */
  T.locate = (x, z, hint) => {
    let bi = 0, b = 1e18;
    if (hint != null) {
      const c = Math.round(hint / DS);
      for (let i = Math.max(0, c - 14); i <= Math.min(n - 1, c + 14); i++) { const q = near(x, z, i); if (q < b) { b = q; bi = i; } }
      return refine(x, z, bi);
    }
    const m = loop ? nL + 1 : n;
    for (let i = 0; i < m; i += 10) { if (skip[i]) continue; const q = near(x, z, i); if (q < b) { b = q; bi = i; } }
    const c = bi; for (let i = Math.max(0, c - 10); i <= Math.min(n - 1, c + 10); i++) { if (skip[i]) continue; const q = near(x, z, i); if (q < b) { b = q; bi = i; } }
    const q = refine(x, z, bi); q.s = sm(q.s); return q;
  };
  const parts = (s) => ({ climb: climb < 1e6 ? smooth(climb - 60, climb + 90, s) * (1 - smooth(crest + 60, crest + 190, s)) : 0, lake: hasLake ? smooth(lake0 - 90, lake0, s) * (1 - smooth(lake1, lake1 + 80, s)) : 0, canyon: canyon0 < 1e6 ? smooth(canyon0 - 46, canyon0 - 4, s) * (1 - smooth(canyon1 - 4, canyon1 + 38, s)) : 0 });
  T.parts = (s) => parts(sm(s));
  // where the rock begins: close by in the canyon, opening like a funnel at both ends so no wall ever starts in front of a car
  const wallFoot = (s, side) => 8.6 + (noise(s * 0.045, side > 0 ? 61 : 72) - 0.35) * 5 + 12 * (1 - smooth(canyon0 - 50, canyon0 + 6, s)) + 12 * smooth(canyon1 - 10, canyon1 + 40, s);
  /** The canyon wall as the cars feel it: distance of the rock from the centre line, Infinity where there is none. */
  T.rockAt = (s, side) => { if (canyon0 >= 1e6) return Infinity; const q = sm(s); return parts(q).canyon > 0.07 ? wallFoot(q, side) : Infinity; };
  /** Columns of the road mesh on one side. In the canyon one column always lies on the foot of the rock, so what you see is
   *  exactly where the cars are stopped. */
  const COLS = [0, 1.3, 2.6, 3.9, 5, 5.7, 6.2, 6.7, 7.2, 7.8, 8.5, 9.4, 10.6, 12.5, 15.5, 19.8];
  T.cols = (s, side) => {
    const q = sm(s); if (canyon0 >= 1e6 || q < canyon0 - 49 || q > canyon1 + 41) return COLS;
    const f = wallFoot(q, side), k = smooth(canyon0 - 49, canyon0 - 45, q) * (1 - smooth(canyon1 + 37, canyon1 + 41, q)), at = [0, 1.3, 2.6, 3.9, 5, 5.7, 6.2, lerp(6.2, f, 0.5), f, f + 0.4, f + 1.0, f + 1.9, f + 3.2, f + 5.2, f + 7.6, Math.max(19.8, f + 9.6)];
    return COLS.map((c, i) => lerp(c, at[i], k));
  };
  T.rows = 1.5; // metres between two rows of the road mesh
  /** Hard side of the road (rock or bridge rail) as distance from the centre line; Infinity where the land is open. */
  T.wallAt = (s, side) => {
    const q = sm(s); if (bridges.length && T.bridgeAt(q) > 0.05) return 4.68; if (T.tunnelAt(q, 1)) return TUNNEL;
    return T.rockAt(q, side);
  };
  const seam = (s, k) => (loop ? 0.5 + (k - 0.5) * smooth(0, 14, Math.min(s, loop - s)) : k); // noise along the road must meet itself at the line
  /** Ground height. `fine` adds the lumps beside the road (used by the road mesh). */
  T.height = (s, d, x, z, fine = 1, deck = 1) => {
    s = sm(s); const a = Math.abs(d), yb = T.yAt(s), W = T.lakeHalf(s), p = parts(s), sd = d > 0 ? 1 : -1;
    const base = loop ? lerp(yb, 0, smooth(16, 44, a)) : yb, cut = T.lane01(s, d), c0 = T.cutAt(s), flat2 = c0 == null ? 0 : 1 - smooth(3.4, 10, Math.abs(d - c0));
    const high = bridges.length && deck ? T.deckAt(s) : null; if (high && a < 5.2) return yb;
    let y = base;
    // the road itself: almost flat, a little crown
    y += 0.05 * (noise(x * 0.35, z * 0.35) - 0.5) * smooth(0, 3, a);
    const lump = noise(x * 0.75, z * 0.75) * 0.65 + noise(x * 2.1, z * 2.1) * 0.35, o = Math.max(0, a - 9);
    const tk = tunnels.length ? tunnelK(s) : 0, bankAt = HALF - 0.1 + (seam(s, noise(s * 0.06, d > 0 ? 3 : 8)) - 0.5) * 1.1, bankK = seam(s, noise(s * 0.045, d > 0 ? 21 : 34));
    if (world === "desert") {
      // low sandy berm, then dunes; red walls in the canyon
      y += (smooth(bankAt, bankAt + 2.4, a) * (0.16 + 0.42 * bankK + (lump - 0.4) * 0.35 * fine) - 0.2 * smooth(bankAt + 2.6, bankAt + 8, a)) * (1 - cut) * (1 - tk) * (1 - 0.75 * p.canyon); // between the rocks the sand lies low
      if (o > 0) {
        const u = (x * 0.8 + z * 0.45) * 0.021 + noise(x * 0.004 + 7, z * 0.004) * 5, tri = u - Math.floor(u), ridge = tri < 0.68 ? smooth(0, 0.68, tri) : 1 - smooth(0.68, 1, tri);
        const plain = p.canyon ? 1 : gaps.reduce((k, g) => (g.floor ? Math.min(k, smooth(40, 170, Math.abs(s - g.a))) : k), 1); // open land, so the train is seen coming
        for (const g of gaps) if (g.floor) y -= gapLift(g, s) * smooth(7, 18, a); // the ramp is a dam of its own: beside it you see the train
        y += plain * (1 - p.canyon) * (1 - flat2) * (smooth(0, 40, o) * (1.5 + ridge * 7.5 * (0.35 + noise(x * 0.009, z * 0.009))) + o * 0.03);
      }
      if (p.canyon > 0) {
        const q = a - wallFoot(s, sd), rough = noise(x * 0.11, z * 0.11) * 0.6 + noise(x * 0.31, z * 0.31) * 0.4, H0 = 17 + 13 * noise(s * 0.012, d > 0 ? 5 : 15);
        // terraces: steep face, ledge, steep face, then the table land
        y += p.canyon * (H0 * (smooth(0, 2.6 + rough * 1.6, q) * 0.46 + smooth(4.4 + rough * 1.5, 7.2 + rough * 1.6, q) * 0.40 + smooth(8.5, 26, q) * 0.14) + smooth(12, 60, q) * rough * 5);
      }
      for (const g of gaps) {
        const wv = (noise(d * 0.06 + 3, 9) - 0.5) * 12 * smooth(9, 26, a), wide = smooth(9, 90, a) * 9, A = g.a + wv - wide, B = g.b + wv * 0.6 + wide, e = 3.5 + a * 0.05;
        if (s > A && s < B) { const k = Math.min(smooth(0, e, s - A), smooth(0, e, B - s)); if (g.floor) y = lerp(y, T.floorY(g) + (noise(x * 0.3, z * 0.3) - 0.5) * 0.3 * smooth(3.4, 6, Math.abs(s - (g.a + g.b) / 2)), k); else y -= k * (34 + 8 * noise(x * 0.05, z * 0.05)); }
      }
    } else if (world === "volcano") {
      // ash: a low kerb of cinders, black slopes up to the mountain on one side, down into the sea on the other
      y += (smooth(bankAt, bankAt + 1.9, a) * (0.2 + 0.4 * bankK + (lump - 0.4) * 0.5 * fine) - 0.15 * smooth(bankAt + 2.2, bankAt + 8, a)) * (1 - cut) * (1 - tk);
      if (o > 0) {
        const rough = noise.fbm(x * 0.024, z * 0.024, 3), knob = Math.max(0, noise(x * 0.045 + 9, z * 0.045) - 0.55) * 14;
        if (loop) y += (1 - flat2) * (smooth(0, 40, o) * (1 + rough * 7 + knob) + o * 0.04);
        else if (sd === T.sea.side) { const near = 1 - smooth(6, 14, base - T.sea.y), e = 10 + near * 16; y = lerp(y + (1 - flat2) * smooth(0, 14, o) * (rough * 3 + knob * 0.4 - 1.2), T.sea.y - 7 + rough * 3, smooth(e, e + 34 + (base - T.sea.y) * 0.75, o + (rough - 0.5) * 22)); }
        else y = Math.max(T.sea.y + 3 + rough * 3, y + (1 - flat2) * (smooth(4, 90, o) * 30 + rough * 9 * smooth(0, 34, o) + knob * smooth(4, 20, o)));
      }
      for (const g of gaps) { // a river of lava
        const wv = (noise(d * 0.06 + 3, 9) - 0.5) * 8 * smooth(9, 26, a), wide = smooth(9, 60, a) * 5, A = g.a + wv - wide, B = g.b + wv * 0.6 + wide, e = 2.6 + a * 0.05;
        if (s > A && s < B) y = lerp(y, T.floorY(g), Math.min(smooth(0, e, s - A), smooth(0, e, B - s)) * (1 - smooth(44, 58, a)));
      }
      for (const b of bridges) { // the gorge, with the sea at its foot
        const wv = (noise(d * 0.05 + 3, 9) - 0.5) * 20 * smooth(9, 30, a), A = b.a + 1 + wv - smooth(9, 90, a) * 14, B = b.b - 1 + wv * 0.6 + smooth(9, 90, a) * 14;
        if (s > A && s < B) { const q = Math.min(s - A, B - s), rough = noise(x * 0.07, z * 0.07) * 7; y = lerp(y, T.sea.y - 5, Math.max(smooth(0, 5, q) * 0.34, smooth(7 + rough, 14 + rough, q) * 0.7, smooth(17 + rough, 30 + rough, q))); }
      }
    } else if (world === "autumn") {
      // a soft verge, a shallow ditch, then the forest floor
      y += (smooth(bankAt, bankAt + 1.8, a) * (0.14 + 0.34 * bankK + (lump - 0.4) * 0.45 * fine) - 0.3 * smooth(bankAt + 2, bankAt + 3.4, a) * (1 - smooth(bankAt + 4, bankAt + 7, a))) * (1 - cut) * (1 - tk);
      if (o > 0) { const rough = noise.fbm(x * 0.02, z * 0.02, 3); y += (smooth(0, 50, o) * (2 + rough * 13) + o * 0.05 + (lump - 0.5) * 0.5 * fine) * (1 - flat2 * 0.9); }
    } else {
      // ploughed bank: steep, lumpy, then falling back to the untouched snow
      const br = bridges.length ? T.bridgeAt(s) : 0, open = Math.max(smooth(0, 14, W), br);
      y += (smooth(bankAt, bankAt + 2.1, a) * (0.7 + bankK * 0.75 + (lump - 0.4) * 0.85 * fine) - 0.45 * smooth(bankAt + 2.3, bankAt + 7, a)) * (1 - open) * (1 - cut) * (1 - tk);
      if (o > 0) {
        const rough = noise.fbm(x * 0.022, z * 0.022, 3), forest = smooth(0, 46, o) * (1.5 + rough * 9) + o * 0.05;
        const steep = sd === climbSide ? Math.min(o, 80) * 0.52 + rough * 8 * smooth(4, 40, o) + Math.max(0, o - 80) * 0.15 : -(smooth(2, 70, o) * 30 + Math.max(0, o - 60) * 0.1) + rough * 6 * smooth(6, 40, o);
        const flat = W > 0 ? 0 : rough * 1.6 * smooth(0, 20, o);
        y += (lerp(lerp(forest, steep, p.climb), flat, p.lake) + (lump - 0.5) * 0.5 * fine * (1 - open)) * (1 - flat2 * 0.9);
      }
      // the ravine under a bridge
      if (br > 0 && a > 4.6 && !bridges[0].high) { const b = bridges[0], u = clamp((s - b.a) / (b.b - b.a), 0, 1); y -= smooth(4.7, 5.9 + a * 0.02, a) * (0.25 + 0.75 * Math.sin(Math.PI * u)) * 11 * br; }
      if (W > 0) {
        const out = a - W;                       // metres outside the shore line
        y = lerp(y, lakeY + (out < 0 ? 0 : 0.5 * smooth(0, 5, out) + smooth(4, 70, out) * (2 + noise.fbm(x * 0.03, z * 0.03, 3) * 9)), smooth(0, 14, W));
      }
    }
    for (const b of bridges) if (b.over && Math.abs(s - b.mid) < 60) y = lerp(y, 0.4, smooth(7.2, 15, a) * (1 - smooth(36, 60, Math.abs(s - b.mid)))); // the bank under the end of the bridge
    if (T.pool) { const q = Math.hypot(x - T.pool.x, z - T.pool.z); y = lerp(T.pool.y - 3, y, smooth(T.pool.r - 10, T.pool.r + 8, q)); }
    // far from the road the hills round off, so the land never ends in a cut edge
    if (a > 95 && a > W + 60 && !T.sea) y -= smooth(95, 165, a) * Math.max(0, y - base + 12);
    return y;
  };
  /** Height of the bottom of a gap that has one (rails or lava). */
  /** Into a gap with a floor: on the rails (or against the train) or in the lava. */
  T.pitLost = (c) => { const g = T.gapAt(c.s, 6); if (!g?.floor) return false; const y = c.y - T.yAt(g.a), mid = Math.abs(sm(c.s) - (g.a + g.b) / 2); return y < 2.2 - g.depth && mid < g.w / 2 + 1.5 || (g.floor === "rail" && mid < 3.4 && y < -0.8); };
  T.floorY = (g) => (g.y ??= T.yAt(g.a) - g.depth);
  // the sea lies on one side of the volcano; inside its crater there is a lake of lava
  if (world === "volcano" && !loop) T.sea = { side: r() < 0.5 ? 1 : -1, y: 0 };
  if (course.lava) { let b = 0; for (let x = -260; x <= 260; x += 6) for (let z = -260; z <= 320; z += 6) { let q = 1e9; for (let i = 0; i < nL; i += 4) q = Math.min(q, near(x, z, i)); if (q > b) { let turns = 0; for (let i = 0, j = nL - 1; i < nL; j = i++) if ((Z[i] > z) !== (Z[j] > z) && x < (X[j] - X[i]) * (z - Z[i]) / (Z[j] - Z[i]) + X[i]) turns ^= 1; if (turns) { b = q; T.pool = { x, z, r: Math.sqrt(q) - 34, y: -4 }; } } } }
  /** Under water or in the lava: no place for a car. */
  T.drowned = (s, d, x, z, y) => !!(T.sea && y < T.sea.y - 0.3) || !!(T.pool && y < T.pool.y + 0.2 && Math.hypot(x - T.pool.x, z - T.pool.z) < T.pool.r + 6);
  // time of day along the course: [metres, time] (see shade.js)
  const tod = (t) => (course.tod ? course.tod.map(([q, v]) => [q * finish, Math.min(1, v + t)]) : world === "desert" ? [[0, t], [canyon0, 0.22], [canyon1, 0.38], [(canyon1 + finish) / 2, 0.66], [finish, 1]]
    : loop ? [[0, 0.40], [loop * 0.9, 0.50], [loop * 1.5, 0.585], [loop * 2, 0.70], [finish, 1]]
    : [[0, t], [climb, 0.2 + t * 0.5], [crest, 0.43], [lake0, 0.505], [(lake0 + lake1) / 2, 0.565], [lake1, 0.65], [lake1 + 190, 0.80], [finish, 1]]);
  T.todAt = (s, t0 = 0) => { const k = tod(t0); let i = 0; while (i < k.length - 2 && s > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], clamp((s - k[i][0]) / (k[i + 1][0] - k[i][0]), 0, 1)); };
  T.ease = course.ease ?? (loop ? 1.05 : world === "desert" ? 1.015 : 1); // our own driver finds these easier than people do, so times get some air
  T.fair = course.fair ?? (loop ? { amateur: 1.015, professional: 0.985 } : world === "desert" ? { amateur: 1.012, professional: 1.008 } : { amateur: 1.012 }); // rival pace per course, measured with tools/odds.mjs
  T.gone = new Set(); T.knocked = []; // what has been driven over in this run
  T.scenery = makeScenery(T);
  return T;
}

/** Fastest sensible speed per station: grip in the corner, braking before it, pulling out of it. */
export function speedProfile(T, { mu = 15.5, vmax = 45, accel = 7, brake = 11 } = {}) {
  const v = new Float32Array(T.n);
  for (let i = 0; i < T.n; i++) {
    const ice = T.ice(i * DS, 0), m = lerp(mu, mu * 0.62, ice);
    v[i] = Math.min(vmax, Math.sqrt(m / Math.max(1e-4, Math.abs(T.K[i]))));
  }
  for (let i = T.n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * brake * DS));
  for (let i = 1; i < T.n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * accel * DS));
  return v;
}
