// What stands along the road: trees, rocks and obstacles, placed from the seed alone. Pure (no three.js), because the cars
// crash into it: the simulation, the rivals and the picture all use this one list.
import { rng } from "./logic.js";
import { DS, HALF, TUNNEL, smooth } from "./track.js";
import { shape, boxOut, ROCK_OUT, BLOCK_OUT } from "./contact.js";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const CELL = 12;
/** Names for the pace notes. */
export const LABEL = { log: "Log", rocks: "Rocks", gate: "Narrow gate", blocks: "Ice blocks", barrels: "Barrels", snowmen: "Snowmen", crates: "Crates", pumpkins: "Pumpkins" };

export function makeScenery(T) {
  const r = rng(T.seed ^ 0x1234), { marks, world, span, loop } = T, trees = [], rocks = [], items = [], notes = [], cell = new Map();
  const desert = world === "desert", dry = desert || world === "volcano", solids = new Map(), all = [];
  // every solid is a circle (r) or an outline seen from above (poly, with r as its reach), from y up to y + h
  const put = (o) => { o.id = all.length; all.push(o); const R = o.r + 2.4; for (let i = Math.floor((o.x - R) / CELL); i <= Math.floor((o.x + R) / CELL); i++) for (let j = Math.floor((o.z - R) / CELL); j <= Math.floor((o.z + R) / CELL); j++) { const k = (i + 5000) * 20000 + j + 5000; solids.has(k) ? solids.get(k).push(o) : solids.set(k, [o]); } return o; };
  const poly = (pts, x, z, a, k, o) => put({ ...shape(pts, x, z, a, k), ...o });
  const NONE = [], near = (x, z) => solids.get((Math.floor(x / CELL) + 5000) * 20000 + Math.floor(z / CELL) + 5000) ?? NONE;
  const lineS = loop ? marks.line : T.finish;
  const clear = (s) => (loop ? s < 130 || s > span - 40 : (s > T.start - 40 && s < T.start + 34) || (s > T.finish - 30 && s < T.finish + 60));
  const inTun = (s, m) => !!T.tunnelAt(s, m), deckNear = (x, z) => T.bridges.some((b) => b.over && [-24, -12, 0, 12, 24].some((q) => { const p = T.pos(b.mid + q, 0); return (p.x - x) ** 2 + (p.z - z) ** 2 < 190; }));
  const inGap = (s, m = 6) => T.gaps.some((g) => s > g.a - m && s < g.b + m), free = (s, d, m) => { const c = T.cutAt(s); return c == null || Math.abs(d - c) > m; };

  // the outside of a corner has room to run wide before the trees begin
  const runoff = (s, sg) => { let o = 0; for (let e = -36; e <= 8; e += 11) { const k = T.at(Math.max(0, s + e)).k; if (-Math.sign(k) === sg) o = Math.max(o, smooth(0.004, 0.012, Math.abs(k))); } return 11.6 + 6.4 * o; };
  // two trunks, or a trunk and a rock, never stand so close that a car gets wedged between them
  const wedge = (x, z, m) => !!(T.course.plan || T.course.pts) && (trees.slice(-90).some((t) => !(dry && t.v === 1) && Math.hypot(t.x - x, t.z - z) < m) || rocks.slice(-20).some((t) => Math.hypot(t.x - x, t.z - z) < m + t.k));
  // ---- trees (snow: spruces, desert: cactus, scrub and palms) and rocks
  for (let s = 0; s < span; s += 2) {
    const p = T.parts(s), W = T.lakeHalf(s), night = T.hasLake ? smooth(marks.lake1 + 40, marks.lake1 + 200, s) : 0, palms = desert && !loop && (s < 110 || s > T.finish - 130), sea = T.sea?.side ?? 0, br = T.bridges.length ? T.bridgeAt(s) : 0;
    const want = world === "autumn" ? 2.9 * (loop ? 0.62 : 1) : world === "volcano" ? (loop ? 0.8 : 1.7) : desert ? (palms ? 0.9 : 1.15) * (1 - p.canyon * 0.8) : (1 - p.climb * 0.45) * (1 - p.lake * 0.35) * (3.1 + night * 0.6) * (loop ? 0.8 : 1);
    for (let k = 0; k < Math.floor(want + r()); k++) {
      const sg = r() < 0.5 ? -1 : 1, first = Math.max(W > 0 ? W + 5 : 0, clear(s) ? 17 : p.canyon > 0.3 ? 34 : runoff(s, sg)), d = sg * (first + Math.pow(r(), 1.75) * (W > 0 ? 80 : 118)), s1 = s + r() * 2, q = T.pos(s1, d);
      if (!dry && T.noise(q.x * 0.028 + 50, q.z * 0.028) < 0.30 + p.climb * 0.16 - night * 0.06 && Math.abs(d) < first + 60) continue; // clearings
      if (sea && sg === sea && T.yAt(s) - T.sea.y > 9 && r() < 0.55) continue; // the view stays open
      const L = T.locate(q.x, q.z, loop ? undefined : s); if (Math.abs(L.d) < 11 || (inTun(L.s, 14) && Math.abs(L.d) < 30) || deckNear(q.x, q.z) || (T.pool && Math.hypot(q.x - T.pool.x, q.z - T.pool.z) < T.pool.r + 14) || !free(L.s, L.d, 5.4) || inGap(L.s, 14) || (br > 0 && Math.abs(d) < 22)) continue;
      let h, w, v; const u = r(), e = r();
      if (desert) { v = palms ? (u < 0.45 ? 2 : u < 0.8 ? 1 : 0) : u < 0.30 ? 0 : 1; h = v === 2 ? 6.5 + e * 4 : v === 0 ? 3 + e * 3.6 : 1.7 + e * 1.9; w = h * (v === 1 ? 1.9 : 0.95) * (0.9 + r() * 0.25); }
      else if (world === "volcano") { v = u < 0.34 ? 2 : u < 0.86 ? 1 : 0; if (loop) v = u < 0.6 ? 0 : 1; h = v === 2 ? 6 + e * 4.5 : v === 0 ? 4 + e * 4 : 1.5 + e * 1.8; w = h * (v === 1 ? 1.9 : 0.95) * (0.9 + r() * 0.25); }
      else if (world === "autumn") { v = u < 0.40 ? 0 : u < 0.74 ? 1 : 2; h = (9 + 7 * e * e + 5 * r()) * (Math.abs(d) < first + 4 ? 0.82 : 1); w = h * (0.95 + r() * 0.3); }
      else { v = Math.floor(u * 3); h = (8 + 9 * e * e + 5 * r()) * (1 - p.climb * 0.25) * (Math.abs(d) < first + 4 ? 0.8 : 1); w = h * (0.92 + r() * 0.3); }
      if (T.sea && T.height(L.s, L.d, q.x, q.z) < T.sea.y + 0.8) continue;
      const t = { x: q.x, z: q.z, y: T.height(L.s, L.d, q.x, q.z) - (desert ? 0.12 : 0.25), h, w, a: r() * 6.28, v, s: L.s, tint: 0.82 + r() * 0.3 };
      if (Math.abs(L.d) < 34 && !(dry && v === 1) && wedge(t.x, t.z, 3.3)) continue;
      trees.push(t); const c = (Math.floor(t.x / 9) + 5000) * 20000 + Math.floor(t.z / 9) + 5000; cell.has(c) ? cell.get(c).push(t) : cell.set(c, [t]);
      if (Math.abs(L.d) < 60 && !(dry && v === 1)) { // a low cactus has its arms at bonnet height
        if (desert && v === 0 && h * 0.4 < 1.7) poly([[-0.19, -0.06], [0.21, -0.06], [0.21, 0.06], [-0.19, 0.06]], t.x, t.z, t.a, w, { h: h * 0.9, kind: "tree", y: t.y });
        else put({ x: t.x, z: t.z, r: Math.max(dry ? 0.3 : 0.38, desert ? w * (v === 0 ? 0.057 : 0.036) : world === "volcano" ? w * 0.036 : world === "autumn" ? w * 0.025 : w * 0.018), h: h * 0.9, kind: "tree", y: t.y });
      }
    }
    const nr = W > 0 ? 0.16 : dry ? 0.16 : 0.1 + p.climb * 0.16;
    if (r() < nr && !clear(s)) { const sg = r() < 0.5 ? -1 : 1, d = sg * ((W > 0 ? W - 3 : p.canyon > 0.3 ? 30 : runoff(s, sg) + 0.5) + r() * r() * 26), k = 0.5 + r() * r() * (desert ? 2.9 : 2.1), q = T.pos(s, d), a = r() * 7, L = loop ? T.locate(q.x, q.z) : { s, d }; if (Math.abs(L.d) > 11 && free(s, d, 4.4 + k) && !inGap(s, 14) && !br && !inTun(L.s, 20) && !deckNear(q.x, q.z) && !(T.pool && Math.hypot(q.x - T.pool.x, q.z - T.pool.z) < T.pool.r + 12) && !(T.sea && T.height(L.s, L.d, q.x, q.z) < T.sea.y + 0.5)) { const y = T.height(L.s, L.d, q.x, q.z); if (!wedge(q.x, q.z, 3.1 + k)) { rocks.push({ x: q.x, z: q.z, y, k, a, s: L.s }); poly(ROCK_OUT, q.x, q.z, a, k, { h: k * 0.67, kind: "rock", y }); } } }
  }

  // ---- obstacles on the road. Always a way past, always announced.
  const n = Math.round(span / DS), LO = new Float32Array(n + 1), HI = new Float32Array(n + 1), block = [];
  const at = (s, d) => { const p = T.pos(s, d); return { x: p.x, z: p.z, y: T.height(s, d, p.x, p.z, 0), h: p.h }; };
  const other = (s, x, z) => { if (!T.course.cross) return false; const L = T.locate(x, z), e = Math.abs(L.s - T.sm(s)); return Math.min(e, span - e) > 50 && Math.abs(L.d) < 14; }; // the other road of a figure eight
  const item = (kind, s, d, o = {}) => { const p = at(s, d), it = { kind, s, d, ...p, a: o.a ?? 0, k: o.k ?? 1 }; if (other(s, p.x, p.z)) return { ...it, solid: {} }; items.push(it); if (o.r || o.out) it.solid = put({ ...(o.out ? shape(o.out, p.x, p.z, p.h + it.a, it.k) : { x: p.x, z: p.z, r: o.r }), y: p.y, h: o.h ?? 1, kind: o.kind ?? (o.soft ? "soft" : "rock"), light: !!o.light, item: items.length - 1 }); return it; };
  const busy = (s) => (T.course.cross && Math.abs(s - marks.under) < 45) || T.jumps.some((j) => s > j.s - 34 && s < j.s + j.down + 30) || T.gaps.some((g) => s > g.a - 80 && s < g.b + 90) || T.bridges.some((b) => s > b.a - 34 && s < b.b + 16) || T.cuts.some((c) => s > c.a - 12 && s < c.b + 8) || T.tunnels.some((g) => s > g.a - 62 && s < g.b + 24) || T.drops.some((g) => s > g.s - 90 && s < g.s + g.len + 50);
  const easy = { ids: [], items: new Set() }; let hard = 0; // what Beginner leaves out: every other hard obstacle
  const stop = loop ? span - 60 : T.finish - 70; let bag = [], last = "";
  const kinds = world === "volcano" ? ["rocks", "barrels", "gate", "crates", "rocks", "barrels"] : world === "autumn" ? ["log", "pumpkins", "gate", "crates", "log", "pumpkins", "barrels"] : desert ? ["rocks", "barrels", "gate", "crates", "rocks", "barrels"] : ["log", "snowmen", "gate", "rocks", "barrels", "log", "snowmen"];
  for (let s = 205 + r() * 30; s < stop; s += 78 + r() * 62) {
    if (busy(s)) { s -= 62; continue; }
    const W = T.lakeHalf(s), k = T.at(s).k, sg = Math.abs(k) > 0.008 ? -Math.sign(k) : r() < 0.5 ? -1 : 1; // in a corner always on the outside: the inside stays free
    if (W > 0) { // the lake: three clusters of ice blocks, the lane between them is your choice
      if (W < 40) continue;
      const spots = [-15 + r() * 4, 6.5 + r() * 9]; for (const d of spots) { const big = 1.1 + r() * 0.7; item("block", s, d, { out: BLOCK_OUT, h: big * 1.3, k: big, a: r() * 3 }); item("block", s + 1.6, d + 1.9, { out: BLOCK_OUT, h: 1.1, k: 0.85, a: r() * 3 }); item("block", s - 1.2, d - 1.7, { out: BLOCK_OUT, h: 0.9, k: 0.7, a: r() * 3 }); block.push([s - 12, s + 9, d - 2.6, d + 2.8]); }
      notes.push({ s, warn: "blocks" }); continue;
    }
    if (!bag.length) { bag = kinds.slice(); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } } let kind = bag.pop(); if (kind === last && bag.length) { const o = bag.pop(); bag.push(kind); kind = o; } last = kind;
    if (kind === "gate" && Math.abs(k) > 0.011) kind = dry ? "barrels" : world === "autumn" ? "pumpkins" : "snowmen";
    const i0 = items.length, a0 = all.length;
    if (kind === "log") { const inn = 1.7 + r() * 0.7; const len = 7.6 - inn, it = item("log", s, sg * (inn + 7.6) / 2, { a: (r() - 0.5) * 0.3, out: boxOut(len / 2, 0.4), h: 0.75, kind: "log" }); it.len = len; block.push(sg > 0 ? [s - 12, s + 7, inn - 0.2, 9] : [s - 12, s + 7, -9, 0.2 - inn]); }
    else if (kind === "rocks") { const c = 3.6 + r() * 0.8; item("rock", s, sg * c, { out: ROCK_OUT, h: 0.7, k: 1.05, a: r() * 7 }); item("rock", s + 1.9, sg * (c + 1.9), { out: ROCK_OUT, h: 0.88, k: 1.3, a: r() * 7 }); item("rock", s - 1.3, sg * (c + 1.5), { out: ROCK_OUT, h: 0.44, k: 0.65, a: r() * 7 }); block.push(sg > 0 ? [s - 12, s + 8, c - 1.1, 9] : [s - 12, s + 8, -9, 1.1 - c]); }
    else if (kind === "gate") { for (const e of [-1, 1]) item("post", s, e * 3.5, { r: 0.3, h: 3.6 }); items.push({ kind: "bar", s, d: 0, ...at(s, 0), a: 0, k: 1 }); block.push([s - 14, s + 4, 3.1, 9], [s - 14, s + 4, -9, -3.1]); }
    else if (kind === "snowmen") for (let i = 0; i < 3; i++) item("snowman", s + i * 3.1 + r(), sg * (0.7 + i * 1.7 + r() * 0.6), { r: 0.5, h: 1.5, soft: 1, a: r() - 0.5, k: 0.9 + r() * 0.25 });
    else if (kind === "pumpkins") for (let i = 0; i < 5; i++) item("pumpkin", s + (i % 2) * 1.6 + r() * 0.5, sg * (0.5 + i * 1.15), { r: 0.45, h: 0.8, soft: 1, a: r() * 6, k: 0.85 + r() * 0.35 });
    else if (kind === "crates") for (let i = 0; i < 4; i++) item("crate", s + (i === 3 ? 0.1 : i * 0.35), sg * (i === 3 ? 2.2 : 1.1 + i * 1.25), { r: 0.5, h: 0.95, soft: 1, a: r() });
    else for (let i = 0; i < 5; i++) item("barrel", s + (i % 2) * 1.5, sg * (0.4 + i * 1.15), { r: 0.36, h: 0.95, soft: 1, a: r() * 6 });
    const skip = (kind === "log" || kind === "rocks") && hard++ % 2 === 0; if (skip) { for (let i = i0; i < items.length; i++) easy.items.add(i); for (let i = a0; i < all.length; i++) easy.ids.push(all[i].id); }
    notes.push({ s, warn: kind, side: sg, skip });
  }
  // the way through on the inside of a corner: rocks at its waist make it a real choice
  for (const c of T.cuts) { const mid = (c.a + c.b) / 2; for (const [q, e] of [[mid - 16, -3.5], [mid - 14, 3.7], [mid + 15, 3.6], [mid + 17, -3.6]]) { const d = T.cutAt(q) + e * c.side; if (Math.abs(d) > HALF + 1) item("rock", q, d, { out: ROCK_OUT, h: 0.57, k: 0.85, a: r() * 7 }); } for (const e of [-1, 1]) item("arrow", c.a + 40, c.side * (c.off + e * 3.4), { r: 0.2, h: 1.6, soft: 1, light: 1 }); notes.push({ s: c.a + 16, cut: true, side: c.side }); }
  notes.sort((a, b) => a.s - b.s);

  // ---- straw bales keep the cars away from the people; boards and poles just fall over
  const crowd = [], stands = loop ? [[lineS, 30, 24], ...T.jumps.filter((j) => j.find && !j.through).slice(0, 1).map((j) => [j.s + 14, 12, 9])] : [[T.start + 14, 26, 22], [T.finish - 4, 30, 34], ...T.jumps.slice(1).filter((_, i) => i % 2 === 0).map((j) => [j.s + 18, 12, 9])];
  for (const [s0, len, count] of stands) {
    const ok = (s, sg) => T.wallAt(s, sg) > 90 && !inTun(s, 18) && !T.bridges.some((b) => b.high && s > b.a - 60 && s < b.b + 60) && free(s, sg * 13, 7) && !inGap(s, 20);
    // two bales across at each end of a row, so nobody drives in behind it
    const ends = (it, sg, e) => { for (const d of [13.4, 15.5]) item("bale", it.s + e * 1.75, sg * d, { out: boxOut(1.08, 0.49), h: 1.1, a: 0 }); };
    for (const sg of [-1, 1]) { { let first = null, last = null; const row = [];
      for (let s = s0 - len - 2; s <= s0 + len + 2; s += 2.25) if (ok(s, sg)) { const it = item("bale", s, sg * 12.6, { out: boxOut(1.08, 0.49), h: 1.1, a: Math.PI / 2 + (r() - 0.5) * 0.12 }); row.push(it); if (last && s - last.s > 2.3) { ends(last, sg, 1); ends(it, sg, -1); } first ??= it; last = it; }
      row.forEach((it, i) => { if (row[i - 1]?.s > it.s - 2.4 || row[i + 1]?.s < it.s + 2.4) it.solid.side = [Math.cos(it.h), -Math.sin(it.h)]; });
      if (first) { ends(first, sg, -1); ends(last, sg, 1); } } }
    for (let i = 0; i < count; i++) { const s = s0 + (r() - 0.5) * len * 1.9, sg = r() < 0.5 ? -1 : 1; if (ok(s, sg)) { const p = at(s, sg * (14.4 + r() * 2.2)); if (!other(s, p.x, p.z)) crowd.push({ ...p, sg }); } }
  }
  for (let i = 20; i * DS < (loop ? span - 10 : T.finish + 40); i++) { // corner boards on the outside of the tight corners
    const k = T.K[i], s0 = i * DS; if (Math.abs(k) < 0.0125 || Math.abs(k) < Math.abs(T.K[i - 1]) || Math.abs(k) <= Math.abs(T.K[i + 1]) || T.lakeHalf(s0) > 0) continue;
    const sg = Math.sign(k); for (let q = -1; q <= 2; q++) { const s = s0 + q * 9; if (!inGap(s) && !(T.bridges.length && T.bridgeAt(s) > 0)) item(sg > 0 ? "boardL" : "boardR", s, -sg * Math.min(9.8, T.wallAt(s, -sg) - 0.75), { a: Math.PI + sg * 0.32, r: 0.8, h: 1.7, soft: 1, light: 1 }); }
  }
  for (let s = 40; s < (loop ? span : T.finish + 60);) {
    const lake = T.lakeHalf(s) > 12, w = lake ? T.limit(s) + 2.4 : 7.9;
    if (!inGap(s, 2) && !inTun(s, 3) && !(T.bridges.length && T.bridgeAt(s) > 0)) for (const k of [-1, 1]) if (free(s, k * w, 3.2) && w < T.wallAt(s, k) - 0.3) item(lake ? "flag" : "pole", s, k * w, { r: 0.12, h: 1.6, soft: 1, light: 1 });
    s += lake ? 14 : 30;
  }

  // ---- what the picture used to have for itself, but a car can drive into: lanterns, gate legs, bridge rails, houses
  const torch = loop ? [0, loop] : [T.hasLake ? marks.lake1 + 30 : T.finish - 520, T.finish + 90];
  for (let k = Math.ceil(torch[0] / 28); (k + 0.5) * 28 < Math.min(torch[1] - 10, span); k++) { const s = (k + 0.5) * 28, d = k % 2 ? -7.9 : 7.9; if ((T.bridges.length && T.bridgeAt(s) > 0) || inTun(s, 3) || inGap(s, 3) || Math.abs((T.cutAt(s) ?? 99) - d) < 4) continue; item("lantern", s, d, { r: 0.12, h: 1.9, soft: 1, light: 1 }); }
  const gates = loop ? [marks.line] : [T.start + 40, T.finish]; for (const s of gates) for (const e of [-1, 1]) { const p = T.pos(s, e * 8.2); put({ x: p.x, z: p.z, y: T.yAt(s) - 1, r: 0.78, h: 7.4, kind: "leg" }); }
  for (const b of T.bridges) for (const e of [-1, 1]) for (let s = b.a - 6; s <= b.b + 6; s += 4) { const p = T.pos(s + 2, e * 4.85), k = s === b.a - 6 ? -1 : s + 4 > b.b + 6 ? 1 : 0, nx = Math.sin(p.h), nz = Math.cos(p.h); poly(boxOut(0.17, 2.05), p.x, p.z, p.h, 1, { y: T.yAt(s) - 1, h: 2.34, kind: "rail", side: [nz, -nx], ...(k ? { end: [k * nx, k * nz] } : {}) }); }
  // tunnels, the barn and the hollow tree: thick walls right beside the road, in one row per side
  for (const t of T.tunnels) { const n = Math.max(1, Math.round((t.b - t.a) / 4)), l = (t.b - t.a) / n, w = t.kind === "barn" ? 0.3 : 4.2; for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const p = T.pos(t.a + (i + 0.5) * l, e * (TUNNEL + w)), k = i === 0 ? -1 : i === n - 1 ? 1 : 0, nx = Math.sin(p.h), nz = Math.cos(p.h); poly(boxOut(w, l / 2 + 0.05), p.x, p.z, p.h, 1, { y: T.yAt(t.a + (i + 0.5) * l) - 2, h: 11, kind: "house", side: [nz, -nx], ...(k ? { end: [k * nx, k * nz] } : {}) }); } }
  const houses = [], hr = rng(T.seed ^ 0x4a11), house = (s, d, k) => { const p = at(s, d); if (loop) { const L = T.locate(p.x, p.z); if (Math.abs(L.d) < 17 || (T.pool && Math.hypot(p.x - T.pool.x, p.z - T.pool.z) < T.pool.r + 12)) return; } if (inGap(s, 24) || inTun(s, 26) || (T.sea && T.height(s, d, p.x, p.z) < T.sea.y + 1)) return; const a = p.h + (d > 0 ? -1 : 1) * 1.57 + (hr() - 0.5) * 0.5, y = T.height(s, d, p.x, p.z); houses.push({ x: p.x, y: y - 0.4, z: p.z, a, k }); poly(boxOut(3.75, desert ? 3 : 2.85), p.x, p.z, a, k, { y: y - 1, h: 6, kind: "house" }); };
  if (loop) for (const [s, d, k] of [[46, 25, 1], [92, -25, 1.05], [150, 27, 0.95], [22, -27, 1], ...(T.jumps[1] ? [[T.jumps[1].s + 40, 27, 1]] : [])]) house(s, d, k);
  else { house(T.start + 58, 24, 1); house(T.start + 82, -26, 0.9); house(T.finish - 16, 23, 1); house(T.finish + 28, -24, 1.1); house(T.finish + 62, 24, 0.95); if (T.hasLake) house(marks.lake1 + 34, -27, 1); }

  // a gap is seen from far: tall flags on both sides that lead to the lip, and two more where you land
  for (const g of T.gaps) for (const q of [-86, -64, -44, -26, -10, -0.5, g.b - g.a + 5]) for (const e of [-1, 1]) item("mast", g.a + q, e * 7.6, { r: 0.12, h: 5, soft: 1, light: 1, k: 1 });

  for (const g of T.drops) for (const q of [-70, -48, -28, -10, -0.5]) for (const e of [-1, 1]) item("mast", g.s + q, e * 7.6, { r: 0.12, h: 5, soft: 1, light: 1, k: 1 });

  // ---- the free corridor and a sensible line through it, per station (rivals, the reference driver and the respawn use it)
  for (let i = 0; i <= n; i++) { const l = T.bridges.length && T.bridgeAt(i * DS) > 0.1 ? 2.9 : inTun(i * DS, 10) ? 3.6 : T.limit(i * DS) - 1.3; LO[i] = -l; HI[i] = l; }
  for (const [a, b, d0, d1] of block) for (let i = Math.max(0, Math.floor(a / DS)); i <= Math.min(n, Math.ceil(b / DS)); i++) { const lo = d0 - 1.15, hi = d1 + 1.15, below = lo - LO[i], above = HI[i] - hi; if (hi <= LO[i] || lo >= HI[i]) continue; if (above > below) LO[i] = Math.max(LO[i], hi); else HI[i] = Math.min(HI[i], lo); }
  const LINE = new Float32Array(n + 1), wr = (i) => (loop ? (i + n) % n : clamp(i, 0, n));
  for (let i = 0; i <= n; i++) LINE[i] = clamp(clamp(T.K[clamp(i + 6, 0, T.n - 1)] * 95, -1, 1) * Math.min(3, T.limit(i * DS) - 3), LO[i], HI[i]);
  for (let w = 0; w < 60; w++) { const o = LINE.slice(); for (let i = 0; i <= n; i++) LINE[i] = clamp((o[wr(i - 2)] + o[wr(i + 2)] + 2 * o[i]) / 4, LO[i], HI[i]); }
  T.lane = (s) => { const i = clamp(Math.round(T.sm(s) / DS), 0, n); return { lo: LO[i], hi: HI[i], line: LINE[i] }; };
  T.solidsNear = near;
  return { trees, rocks, items, notes, crowd, easy, cell, houses, torch, solids: all, count: all.length, lineS };
}
