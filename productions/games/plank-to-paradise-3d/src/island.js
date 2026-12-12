// The voxel island: a sand beach that slopes into a shallow ring and a lagoon, a smooth grassy hill, a small pool
// under a waterfall, palms, bushes, rocks and a washed-up wreck. In chapter 2 it is a far-away sight; in chapter 3
// you live on it, so its blocks can be dug away and built on.
// Blocks are meshed per 32x32 chunk and per texture (a few dozen draw calls), with soft corner shading baked into
// vertex colours; only a changed chunk is rebuilt. Plants and rocks are merged into one mesh per texture and rebuilt
// when something is chopped.
import * as THREE from "three";
import { mat, tex } from "./textures.js";
import { ISLE_HALF, elev, forEachNatural, PROPS, groundTop, reseed, rnd, POOL, CLIFF, CAMP } from "./terrain.js";

export { ISLE_HALF, islandLandAt, groundTop, bedTop, POOL, LAGOON, SUMMIT, CAMP, LANDING, PROPS, CLIFF, isPool } from "./terrain.js";
export const ISLAND = new THREE.Vector3(-31, 0, -71); // integer, so the block grid lines up with the world

// ---- seabed map for the water shader (1 texel per block, stepped like the blocks) ----
export const bedTexture = (() => {
  const N = ISLE_HALF * 2, data = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i - ISLE_HALF, z = j - ISLE_HALF, e = elev(x, z);
    const h = Math.floor(e) + 0.5; // block top surfaces: 0.5, -0.5, -1.5 ...
    data[j * N + i] = Math.max(0, Math.min(255, Math.round((Math.max(h, -9.5) + 10) * 10)));
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.UnsignedByteType);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();

// ---- shared materials (one per texture; chapter 2 tints them for the distance haze) ----
const MATS = {};
export const landMats = () => Object.values(MATS);
function landMat(name) {
  return (MATS[name] ??= mat(name, { vertexColors: true, ...(name === "palmLeaf" || name === "bushLeaf" ? { side: THREE.DoubleSide } : {}) }));
}

// ---- geometry builder: buckets of quads per texture, with vertex colours for soft shading ----
export class Builder {
  constructor() { this.b = {}; }
  bucket(name) { return (this.b[name] ??= { pos: [], nor: [], uv: [], col: [], idx: [] }); }
  quad(name, v, n, uv, c, flip) {
    const B = this.bucket(name), o = B.pos.length / 3;
    for (let i = 0; i < 4; i++) { B.pos.push(...v[i]); B.nor.push(...n); B.uv.push(...uv[i]); B.col.push(...c[i]); }
    if (flip) B.idx.push(o + 1, o + 2, o + 3, o + 1, o + 3, o); else B.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  // a box (any size/rotation through matrix); sides darken toward the bottom, the bottom face is dark
  box(name, matrix, size, tint = 1, opts = {}) {
    const g = new THREE.BoxGeometry(size[0], size[1], size[2]);
    const p = g.attributes.position, nrm = g.attributes.normal, uv = g.attributes.uv, B = this.bucket(name), o = B.pos.length / 3;
    const nm = new THREE.Matrix3().getNormalMatrix(matrix), v = new THREE.Vector3(), w = new THREE.Vector3();
    const lo = opts.lo ?? 0.72, under = opts.under ?? 0.55;
    const tc = typeof tint === "number" ? [tint, tint, tint] : tint;
    for (let i = 0; i < p.count; i++) {
      const ny = nrm.getY(i), fy = (p.getY(i) / size[1]) + 0.5;
      const s = ny < -0.5 ? under : ny > 0.5 ? 1 : lo + (1 - lo) * fy;
      v.fromBufferAttribute(p, i).applyMatrix4(matrix);
      w.fromBufferAttribute(nrm, i).applyMatrix3(nm).normalize();
      B.pos.push(v.x, v.y, v.z); B.nor.push(w.x, w.y, w.z);
      B.uv.push(uv.getX(i) * (opts.uvx ?? 1), uv.getY(i) * (opts.uvy ?? 1));
      B.col.push(tc[0] * s, tc[1] * s, tc[2] * s);
    }
    for (const i of g.index.array) B.idx.push(o + i);
    g.dispose();
  }
  // fill `group` with one mesh per texture (reusing the group's old meshes' slots)
  into(group, shadows = true) {
    for (const m of [...group.children]) { m.geometry.dispose(); group.remove(m); }
    for (const [name, B] of Object.entries(this.b)) {
      if (!B.idx.length) continue;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(B.pos, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(B.nor, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(B.uv, 2));
      geo.setAttribute("color", new THREE.Float32BufferAttribute(B.col, 3));
      geo.setIndex(B.idx);
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, landMat(name));
      m.name = name; m.receiveShadow = true; m.castShadow = shadows;
      group.add(m);
    }
    return group;
  }
}

// ---- the voxel world ----
// cells: numeric key -> { t: type, h: height (1 full, 0.5 half, 0.64 beach rim), p: placed by the player }
const K = (x, y, z) => ((x + 128) * 512 + (y + 64)) * 256 + (z + 128);
export const cells = new Map();
export const MAXY = 40;
forEachNatural((x, y, z, t, h) => cells.set(K(x, y, z), { t, h, p: false }));
export const natural = new Map(cells); // the untouched island (for saving only the changes)
export const cellAt = (x, y, z) => cells.get(K(x, y, z));
// the top of the highest block in a column (null: no land)
export function topAt(x, z) {
  const rx = Math.round(x), rz = Math.round(z);
  for (let y = MAXY; y >= -1; y--) { const c = cells.get(K(rx, y, rz)); if (c) return y - 0.5 + c.h; }
  return null;
}
// the highest block whose top is at or below `maxY` (the ground under someone standing at that height)
export function floorAt(x, z, maxY) {
  const rx = Math.round(x), rz = Math.round(z);
  for (let y = Math.min(MAXY, Math.floor(maxY + 0.5)); y >= -1; y--) { const c = cells.get(K(rx, y, rz)); if (c && y - 0.5 + c.h <= maxY + 0.01) return y - 0.5 + c.h; }
  return null;
}
export const keyParts = (k) => { const z = (k % 256) - 128, r = Math.floor(k / 256), y = (r % 512) - 64, x = Math.floor(r / 512) - 128; return [x, y, z]; };
export const cellKey = K;

// ---- terrain mesher: visible faces only, with per-corner ambient occlusion ----
const FACES = [
  { n: [0, 1, 0], t1: [0, 0, 1], t2: [1, 0, 0] },
  { n: [0, -1, 0], t1: [1, 0, 0], t2: [0, 0, 1] },
  { n: [1, 0, 0], t1: [0, 0, -1], t2: [0, 1, 0] },
  { n: [-1, 0, 0], t1: [0, 0, 1], t2: [0, 1, 0] },
  { n: [0, 0, 1], t1: [1, 0, 0], t2: [0, 1, 0] },
  { n: [0, 0, -1], t1: [-1, 0, 0], t2: [0, 1, 0] },
];
const AO = [0.56, 0.72, 0.87, 1];
// [top texture, side texture, bottom texture]
const TEX = {
  sand: ["sand", "sand", "sand"], grass: ["meadow", "grassSide", "dirt"], dirt: ["dirt", "dirt", "dirt"], rock: ["rock", "rock", "rock"],
  clay: ["clay", "clay", "clay"], wood: ["planks", "planks", "planks"], stone: ["cobble", "cobble", "cobble"], thatch: ["thatch", "thatch", "thatch"],
};
const hash = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
function meshCells(B, x0, x1, z0, z1) {
  const has = (x, y, z) => cells.has(K(x, y, z));
  const full = (x, y, z) => { const c = cells.get(K(x, y, z)); return !!c && c.h >= 1; };
  for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) for (let y = -1; y <= MAXY; y++) {
    const c = cells.get(K(x, y, z));
    if (!c) continue;
    const j = 0.94 + hash(x * 3 + y, z * 7 - y) * 0.1;
    const wet = !c.p && c.t === "sand" && y <= 0 ? 0.88 : 1;
    for (const F of FACES) {
      const [nx, ny, nz] = F.n;
      if (ny === 1 ? c.h >= 1 && has(x, y + 1, z) : ny === -1 ? (y === -1 || has(x, y - 1, z)) : full(x + nx, y, z + nz)) continue;
      const texName = TEX[c.t][ny === 1 ? 0 : ny === -1 ? 2 : 1];
      const v = [], uv = [], col = [], ao = [];
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const px = x + 0.5 * (nx + a * F.t1[0] + b * F.t2[0]);
        let py = y + 0.5 * (ny + a * F.t1[1] + b * F.t2[1]);
        if (py > y) py = y - 0.5 + c.h;
        const pz = z + 0.5 * (nz + a * F.t1[2] + b * F.t2[2]);
        const s1 = has(x + nx + a * F.t1[0], y + ny + a * F.t1[1], z + nz + a * F.t1[2]);
        const s2 = has(x + nx + b * F.t2[0], y + ny + b * F.t2[1], z + nz + b * F.t2[2]);
        const cc = has(x + nx + a * F.t1[0] + b * F.t2[0], y + ny + a * F.t1[1] + b * F.t2[1], z + nz + a * F.t1[2] + b * F.t2[2]);
        const o = ny === -1 ? 2 : s1 && s2 ? 0 : 3 - (s1 + s2 + cc);
        ao.push(o);
        const s = AO[o] * j * wet * (ny === -1 ? 0.6 : 1);
        v.push([px, py, pz]);
        // sides: the texture's top edge stays at the block's top (a half block shows the grass edge too)
        uv.push(ny === 0 ? [(a + 1) / 2, b > 0 ? 1 : 1 - c.h] : [(a + 1) / 2, (b + 1) / 2]);
        col.push([s, s, s]);
      }
      B.quad(texName, v, F.n, uv, col, ao[0] + ao[2] < ao[1] + ao[3]);
    }
  }
}

// ---- props ----
const M4 = () => new THREE.Matrix4();
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
const tr = (x, y, z, rx = 0, ry = 0, rz = 0) => M4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, "YXZ")), _s);

function palm(B, x, z, height, leanDir, lean, coconuts = true) {
  const base = groundTop(x, z);
  const up = new THREE.Vector3(0, 1, 0), dir = up.clone(), p = new THREE.Vector3(x, base - 0.2, z);
  const ld = new THREE.Vector3(Math.cos(leanDir), 0, Math.sin(leanDir));
  const q = new THREE.Quaternion();
  for (let i = 0; i < height; i++) {
    // the trunk bends more toward the top: a soft curve made of stacked blocks
    dir.addScaledVector(ld, lean * (0.25 + i / height) / height * 2.2).normalize();
    const w = 0.62 - 0.2 * (i / height);
    q.setFromUnitVectors(up, dir);
    const c = p.clone().addScaledVector(dir, 0.5);
    B.box("log", M4().compose(c, q, _s), [w, 1.04, w], i % 2 ? 0.9 : 1.0, { lo: 0.85 });
    p.addScaledVector(dir, 1);
  }
  const top = p.clone();
  // crown: a leafy cap, an upper layer of short fronds and a lower layer of long drooping ones
  B.box("palmLeaf", tr(top.x, top.y + 0.1, top.z, 0, rnd(), 0), [1.0, 0.6, 1.0], 1.0);
  const n = 7, rot = rnd() * 6;
  for (let layer = 0; layer < 2; layer++) {
    const count = layer ? n : 5, len = layer ? 4 : 2, droop = layer ? 0.32 : 0.12;
    for (let k = 0; k < count; k++) {
      const a = rot + (k / count) * Math.PI * 2 + layer * 0.45 + (rnd() - 0.5) * 0.3;
      const ca = Math.cos(a), sa = Math.sin(a);
      let px = top.x, py = top.y + (layer ? 0.05 : 0.35), pz = top.z;
      for (let s = 0; s < len; s++) {
        const slope = -droop * (s + 0.5) * (layer ? 1 : 0.6) + (layer ? 0.15 : 0.35);
        const L = 0.9;
        const cx = px + ca * L * 0.5, cz = pz + sa * L * 0.5, cy = py + slope * L * 0.5;
        const w = (layer ? 0.8 : 0.72) * (1 - s / (len + 1.4));
        B.box("palmLeaf", tr(cx, cy, cz, 0, -a, Math.atan(slope)), [L * Math.hypot(1, slope) + 0.3, 0.16, w], layer ? 0.92 : 1.05, { lo: 0.8, under: 0.62 });
        px += ca * L; pz += sa * L; py += slope * L;
      }
    }
  }
  const nc = 2 + Math.floor(rnd() * 3);
  for (let k = 0; k < nc; k++) {
    const a = rnd() * 6.3;
    if (coconuts) B.box("coconut", tr(top.x + Math.cos(a) * 0.42, top.y - 0.35 - rnd() * 0.15, top.z + Math.sin(a) * 0.42, rnd(), rnd(), 0), [0.36, 0.36, 0.36], 1, { lo: 0.75 });
  }
  return top;
}
function stump(B, x, z) { const y = groundTop(x, z); B.box("log", tr(x, y + 0.15, z, 0, 0.4, 0), [0.6, 0.7, 0.6], 0.95, { lo: 0.8 }); B.box("planks", tr(x, y + 0.505, z, 0, 0.4, 0), [0.5, 0.02, 0.5], 1.1); }

function bush(B, x, z, size) {
  const y = groundTop(x, z);
  const parts = 2 + Math.floor(rnd() * 3);
  for (let k = 0; k < parts; k++) {
    const s = size * (0.6 + rnd() * 0.5), ox = (rnd() - 0.5) * size, oz = (rnd() - 0.5) * size;
    B.box("bush", tr(x + ox, y + s * 0.42, z + oz, 0, rnd() * 1.5, 0), [s, s * 0.85, s], 0.95 + rnd() * 0.1, { lo: 0.6 });
  }
}
function rock(B, x, z, size, sink = 0.3) {
  const y = Math.max(groundTop(x, z), -0.2);
  const parts = 1 + Math.floor(rnd() * 3);
  for (let k = 0; k < parts; k++) {
    const s = size * (0.55 + rnd() * 0.5), ox = (rnd() - 0.5) * size * 0.9, oz = (rnd() - 0.5) * size * 0.9;
    B.box("rock", tr(x + ox, y + s * 0.5 - sink * s, z + oz, (rnd() - 0.5) * 0.25, rnd() * 1.5, (rnd() - 0.5) * 0.25), [s * 1.1, s * 0.85, s], 1.05 + rnd() * 0.15, { lo: 0.72 });
  }
}
function pebble(B, x, z) {
  const y = groundTop(x, z);
  B.box("rock", tr(x, y + 0.09, z, 0, rnd() * 3, 0.1), [0.34, 0.2, 0.28], 1.15, { lo: 0.75 });
  B.box("rock", tr(x + 0.2, y + 0.06, z + 0.12, 0, rnd() * 3, 0), [0.18, 0.13, 0.16], 1.0, { lo: 0.75 });
}
function wildPotato(B, x, z) {
  const y = groundTop(x, z);
  for (let k = 0; k < 5; k++) { const a = k * 1.26 + rnd(); B.box("bush", tr(x + Math.cos(a) * 0.18, y + 0.2, z + Math.sin(a) * 0.18, 0.5 * Math.sin(a), a, 0.5 * Math.cos(a)), [0.22, 0.05, 0.34], 1.1, { lo: 0.8 }); }
  B.box("bush", tr(x, y + 0.12, z, 0, 0, 0), [0.12, 0.24, 0.12], 0.9);
  for (const [a, b] of [[0.1, 0.15], [-0.15, -0.05]]) B.box("cloth", tr(x + a, y + 0.32, z + b, 0, 0, 0), [0.07, 0.07, 0.07], [1, 0.8, 1]); // little white-lilac flowers
}
function wildBanana(B, x, z) {
  const y = groundTop(x, z);
  B.box("palmLeaf", tr(x, y + 0.7, z, 0, 0.3, 0), [0.22, 1.4, 0.22], 0.85);
  for (let k = 0; k < 5; k++) { const a = k * 1.25 + 0.3; B.box("palmLeaf", tr(x + Math.cos(a) * 0.45, y + 1.45, z + Math.sin(a) * 0.45, 0, -a, -0.5), [1.0, 0.05, 0.36], 1.0, { lo: 0.85 }); }
  B.box("coconut", tr(x + 0.12, y + 1.05, z, 0, 0, 0), [0.06, 0.25, 0.06], 0.8);
  for (let k = 0; k < 4; k++) B.box("banana", tr(x + 0.2 + (k % 2) * 0.07, y + 0.9 - (k >> 1) * 0.1, z + (k % 2 ? 0.06 : -0.06), 0, 0, 0.35), [0.07, 0.22, 0.07], 1);
}
// A small boat wreck half buried in the sand, tilted on its side, with a broken mast and a torn sail.
function wreck(B, x, z, yaw) {
  const base = tr(x, groundTop(x, z) - 0.15, z, 0.32, yaw, 0);
  const put = (name, lx, ly, lz, sx, sy, sz, rx = 0, ry = 0, rz = 0, tint = 1) =>
    B.box(name, base.clone().multiply(tr(lx, ly, lz, rx, ry, rz)), [sx, sy, sz], tint, { lo: 0.7 });
  put("driftPlanks", 0, 0.1, 0, 5.2, 0.45, 1.1, 0, 0, 0, 0.85);
  for (const side of [-1, 1]) for (let row = 0; row < 3; row++) {
    const len = 5.6 - row * 0.2 - (side > 0 && row === 2 ? 2.4 : 0);
    const off = side > 0 && row === 2 ? -1.2 : 0;
    put("driftPlanks", off, 0.42 + row * 0.38, side * (0.62 + row * 0.2), len, 0.38, 0.22, side * (0.18 + row * 0.12), 0, 0, 0.95 - row * 0.04);
  }
  put("driftPlanks", 3.0, 0.65, 0, 1.2, 1.0, 1.1, 0, Math.PI / 4, 0, 0.9);
  put("driftPlanks", -2.9, 0.75, 0, 0.25, 1.2, 1.7, 0, 0, 0, 0.88);
  for (const rx of [-0.4, 0.6, 1.4]) put("log", rx, 1.2, 0.95, 0.16, 0.9, 0.16, 0.35, 0, 0, 0.8);
  put("log", 0.2, 1.8, 0.05, 0.26, 3.2, 0.26, -0.55, 0, 0.2, 0.95);
  put("cloth", 0.15, 2.1, -0.75, 1.5, 1.6, 0.06, -0.5, 0.15, 0.1, 1);
  B.box("crate", tr(x + 2.2 * Math.cos(yaw + 1.9), groundTop(x, z) + 0.28, z - 2.2 * Math.sin(yaw + 1.9), 0, 0.5, 0.12), [0.6, 0.6, 0.6], 0.95);
  B.box("barrel", tr(x + 3.2 * Math.cos(yaw - 0.4), groundTop(x, z) + 0.25, z - 3.2 * Math.sin(yaw - 0.4), Math.PI / 2, 0.4, 0), [0.58, 0.75, 0.58], 0.95);
}
// the survivors' fire on the beach: a ring of stones around charcoal (it was still smoking when you sailed in)
function oldFire(B, x, z) {
  const y = groundTop(x, z);
  for (let k = 0; k < 8; k++) { const a = k * 0.785; B.box("rock", tr(x + Math.cos(a) * 0.55, y + 0.1, z + Math.sin(a) * 0.55, 0, a, 0), [0.26, 0.2, 0.22], 1.05); }
  for (let k = 0; k < 4; k++) B.box("log", tr(x + (k % 2 ? 0.1 : -0.1), y + 0.08, z + (k > 1 ? 0.12 : -0.12), 0, k * 0.8, 0), [0.6, 0.1, 0.12], 0.28);
}

// prop geometry for colliders and aiming: trunk/body centre and size (island space)
export const PROP_INFO = new Map();
function buildProp(B, P, gone) {
  reseed(1000 + P.id * 37);
  if (P.kind === "palm") {
    if (gone) { stump(B, P.x, P.z); return; }
    const top = palm(B, P.x, P.z, P.h, Math.atan2(P.z, P.x) + (rnd() - 0.5) * 0.8, P.lean);
    PROP_INFO.set(P.id, { top: top.y, tx: top.x, tz: top.z });
  } else if (gone) return;
  else if (P.kind === "bush") bush(B, P.x, P.z, P.s);
  else if (P.kind === "rock") rock(B, P.x, P.z, P.s, P.sink);
  else if (P.kind === "pebble") pebble(B, P.x, P.z);
  else if (P.kind === "wildPotato") wildPotato(B, P.x, P.z);
  else if (P.kind === "wildBanana") wildBanana(B, P.x, P.z);
  else if (P.kind === "wreck") wreck(B, P.x, P.z, P.yaw);
}

// ---- the island object: terrain chunks + props, rebuilt in parts ----
const CH = 32, CHUNKS = [];
for (let cx = -ISLE_HALF; cx < ISLE_HALF; cx += CH) for (let cz = -ISLE_HALF; cz < ISLE_HALF; cz += CH) CHUNKS.push({ x0: cx, z0: cz, group: new THREE.Group() });
const propsGroup = new THREE.Group();
let built = null;
export function rebuildAround(x, z) {
  for (const C of CHUNKS) {
    if (x < C.x0 - 1 || x > C.x0 + CH || z < C.z0 - 1 || z > C.z0 + CH) continue; // a neighbour chunk's face may change too
    const B = new Builder(); meshCells(B, C.x0, C.x0 + CH, C.z0, C.z0 + CH); B.into(C.group);
  }
}
export function rebuildProps(goneIds = new Set()) {
  const B = new Builder();
  for (const P of PROPS) buildProp(B, P, goneIds.has(P.id));
  oldFire(B, CAMP.x, CAMP.z);
  B.into(propsGroup);
}
export function makeIsland() {
  if (built) return built;
  const g = new THREE.Group();
  for (const C of CHUNKS) { const B = new Builder(); meshCells(B, C.x0, C.x0 + CH, C.z0, C.z0 + CH); B.into(C.group); g.add(C.group); }
  rebuildProps();
  g.add(propsGroup);
  g.add(makeWaterfall());
  g.position.copy(ISLAND);
  built = g;
  return g;
}

// change a block (null removes it); the chunk mesh is rebuilt
export function setCell(x, y, z, cell) {
  if (cell) cells.set(K(x, y, z), cell); else cells.delete(K(x, y, z));
  rebuildAround(x, z);
}
// change many blocks at once (a building going up): each touched chunk is rebuilt only once
export function setCells(list) {
  const touched = new Set();
  for (const [x, y, z, cell] of list) { if (cell) cells.set(K(x, y, z), cell); else cells.delete(K(x, y, z)); touched.add(`${x},${z}`); }
  for (const C of CHUNKS) {
    let hit = false;
    for (const k of touched) { const [x, z] = k.split(",").map(Number); if (!(x < C.x0 - 1 || x > C.x0 + CH || z < C.z0 - 1 || z > C.z0 + CH)) { hit = true; break; } }
    if (hit) { const B = new Builder(); meshCells(B, C.x0, C.x0 + CH, C.z0, C.z0 + CH); B.into(C.group); }
  }
}
// reset to the untouched island (new game / load)
export function resetCells() {
  cells.clear();
  for (const [k, c] of natural) cells.set(k, { ...c });
  for (const C of CHUNKS) { const B = new Builder(); meshCells(B, C.x0, C.x0 + CH, C.z0, C.z0 + CH); B.into(C.group); }
}
// changes against the natural island, for the save: [[x, y, z, type|0, h]]
export function cellEdits() {
  const out = [];
  for (const [k, c] of cells) { const n = natural.get(k); if (!n || n.t !== c.t || n.h !== c.h || c.p) out.push([...keyParts(k), c.t, c.h, c.p ? 1 : 0]); }
  for (const k of natural.keys()) if (!cells.has(k)) out.push([...keyParts(k), 0, 0, 0]);
  return out;
}
export function applyEdits(list) {
  for (const [x, y, z, t, h, p] of list || []) { if (t) cells.set(K(x, y, z), { t, h, p: !!p }); else cells.delete(K(x, y, z)); }
  for (const C of CHUNKS) { const B = new Builder(); meshCells(B, C.x0, C.x0 + CH, C.z0, C.z0 + CH); B.into(C.group); }
}

// ---- the pool and the waterfall: scrolling water drawn in code ----
const waterTex = (() => {
  const c = document.createElement("canvas"); c.width = 16; c.height = 32;
  const g = c.getContext("2d");
  for (let y = 0; y < 32; y++) for (let x = 0; x < 16; x++) {
    const n = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
    const streak = (x * 7 + Math.floor(y / 3) * 5) % 11 < 2;
    g.fillStyle = streak ? "#e8fbff" : n < 0.3 ? "#5cc6e0" : n < 0.8 ? "#7fd7ea" : "#a8e8f4";
    g.fillRect(x, y, 1, 1);
  }
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
export const waterfall = { fall: null, pool: null, foam: [] };
function makeWaterfall() {
  const g = new THREE.Group();
  const H = CLIFF.top - POOL.y;
  const ft = waterTex.clone(); ft.needsUpdate = true; ft.repeat.set(1, H / 2);
  const fall = new THREE.Mesh(new THREE.BoxGeometry(0.12, H, 1.6), new THREE.MeshLambertMaterial({ map: ft, transparent: true, opacity: 0.88, emissive: 0x1a4a58 }));
  fall.position.set(CLIFF.face + 0.08, POOL.y + H / 2, POOL.z);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.12, 1.6), fall.material); lip.position.set(CLIFF.face - 0.15, CLIFF.top + 0.02, POOL.z);
  const pt = waterTex.clone(); pt.needsUpdate = true; pt.repeat.set(1.5, 0.75);
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(POOL.r + 0.55, POOL.r + 0.55, 0.06, 12), new THREE.MeshLambertMaterial({ map: pt, transparent: true, opacity: 0.86, emissive: 0x0e3a48 }));
  pool.position.set(POOL.x, POOL.y, POOL.z);
  g.add(fall, lip, pool);
  const fm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false });
  for (let i = 0; i < 10; i++) { const f = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), fm.clone()); f.userData.k = i / 10; g.add(f); waterfall.foam.push(f); }
  Object.assign(waterfall, { fall, pool, group: g });
  return g;
}
export function animateWater(t) {
  if (!waterfall.fall) return;
  waterfall.fall.material.map.offset.y = (t * 1.6) % 1;
  waterfall.pool.material.map.offset.set((t * 0.05) % 1, (t * 0.08) % 1);
  for (const f of waterfall.foam) {
    const k = (f.userData.k + t * 0.7) % 1, a = f.userData.k * 17;
    f.position.set(CLIFF.face + 0.35 + k * 0.9 * Math.abs(Math.cos(a)), POOL.y + 0.05 + Math.sin(k * Math.PI) * 0.35, POOL.z + Math.sin(a) * 0.7);
    f.scale.setScalar(1 - k * 0.6); f.material.opacity = 0.75 * (1 - k);
  }
}
