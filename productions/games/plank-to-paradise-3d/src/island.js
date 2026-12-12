// The voxel island on the horizon: a sand beach that steps down into a ring of shallow water, a grassy hill,
// palms of different heights, bushes, rocks and a washed-up wreck. Everything is merged into one mesh per texture
// (a dozen draw calls in total) with soft corner shading baked into vertex colours, so it stays light.
import * as THREE from "three";
import { mat } from "./textures.js";

export const ISLAND = new THREE.Vector3(-31, 0, -71); // integer, so the block grid lines up with the world
export const ISLE_HALF = 32; // the seabed map covers ±32 blocks around the centre

// ---- small deterministic noise ----
function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---- height field (island space, +z faces the raft) ----
const RX = 18.5, RZ = 13.5;
function shapeD(x, z) {
  const a = Math.atan2(z, x);
  const d = Math.hypot(x / RX, z / RZ);
  return d * (1 + 0.09 * Math.sin(a * 3 + 0.7) + 0.06 * Math.sin(a * 5 + 2.1) + (vnoise(x * 0.17 + 5, z * 0.17 - 3) - 0.5) * 0.2);
}
function elev(x0, z0) {
  const d = shapeD(x0, z0);
  // warp the coordinates a little so the hill's steps wind around instead of forming neat rings
  const x = x0 + 2.2 * Math.sin(z0 * 0.37 + 1.3), z = z0 + 2.0 * Math.cos(x0 * 0.33 - 0.4);
  if (d >= 1) return -(d - 1) * 7.5;
  // a main hill toward the back and a lower shoulder to the right, both roughened so the steps are irregular
  const rough = 0.75 + 0.5 * vnoise(x * 0.23 + 11, z * 0.23 - 4);
  const hill = 6.2 * rough * Math.exp(-((x + 3) ** 2 + (z + 4) ** 2) / (2 * 4.2 ** 2))
    + 2.6 * Math.exp(-((x - 6) ** 2 + (z + 3) ** 2) / (2 * 3.2 ** 2))
    + 1.3 * Math.exp(-((x + 11) ** 2 + (z + 1) ** 2) / (2 * 2.6 ** 2));
  return (1 - d) * 2.6 + hill + (vnoise(x * 0.3, z * 0.3) - 0.5) * 1.6 * (1 - d) * (1 - d);
}

// columns: top block index per (x,z); blocks from y = -1 up to the top
const cols = new Map();
const ck = (x, z) => `${x},${z}`;
for (let x = -ISLE_HALF; x < ISLE_HALF; x++) for (let z = -ISLE_HALF; z < ISLE_HALF; z++) {
  const e = elev(x, z);
  if (e > 0) cols.set(ck(x, z), { x, z, e, top: Math.floor(e) });
}
const solid = new Map(); // "x,y,z" -> type
const vk = (x, y, z) => `${x},${y},${z}`;
for (const c of cols.values()) {
  const grassy = c.top >= 1 && c.e >= 1.55;
  const rocky = c.top >= 5 && vnoise(c.x * 0.5 + 9, c.z * 0.5) > 0.62;
  for (let y = -1; y <= c.top; y++) {
    let type = c.e < 0.4 && y === c.top ? "slab" : "sand"; // the outer rim is a low slab so the beach slopes into the water
    if (y === c.top) type = rocky ? "rock" : grassy ? "grass" : "sand";
    else if (grassy && y >= 1) type = c.top - y > 2 && vnoise(c.x * 0.6, y * 0.8 + c.z * 0.6) > 0.6 ? "rock" : "dirt";
    solid.set(vk(c.x, y, c.z), type);
  }
}
export const groundTop = (x, z) => { const c = cols.get(ck(Math.round(x), Math.round(z))); return c ? c.top + 0.5 : 0; };

// ---- seabed map for the water shader (1 texel per block, stepped like the blocks) ----
export const bedTexture = (() => {
  const N = ISLE_HALF * 2, data = new Uint8Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = i - ISLE_HALF, z = j - ISLE_HALF, e = elev(x, z);
    const h = e > 0 ? Math.floor(e) + 0.5 : Math.floor(e) + 0.5; // block top surfaces: 0.5, -0.5, -1.5 ...
    data[j * N + i] = Math.max(0, Math.min(255, Math.round((Math.max(h, -9.5) + 10) * 10)));
  }
  const t = new THREE.DataTexture(data, N, N, THREE.RedFormat, THREE.UnsignedByteType);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();

// ---- geometry builder: buckets of quads per texture, with vertex colours for soft shading ----
class Builder {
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
  build(extra = {}) {
    const group = new THREE.Group();
    for (const [name, B] of Object.entries(this.b)) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(B.pos, 3));
      geo.setAttribute("normal", new THREE.Float32BufferAttribute(B.nor, 3));
      geo.setAttribute("uv", new THREE.Float32BufferAttribute(B.uv, 2));
      geo.setAttribute("color", new THREE.Float32BufferAttribute(B.col, 3));
      geo.setIndex(B.idx);
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, mat(name, { vertexColors: true, ...(extra[name] ?? {}) }));
      m.name = name;
      group.add(m);
    }
    return group;
  }
}

// ---- terrain mesher: only visible faces, with per-corner ambient occlusion ----
const FACES = [
  { n: [0, 1, 0], t1: [0, 0, 1], t2: [1, 0, 0] },
  { n: [1, 0, 0], t1: [0, 0, -1], t2: [0, 1, 0] },
  { n: [-1, 0, 0], t1: [0, 0, 1], t2: [0, 1, 0] },
  { n: [0, 0, 1], t1: [1, 0, 0], t2: [0, 1, 0] },
  { n: [0, 0, -1], t1: [-1, 0, 0], t2: [0, 1, 0] },
];
const AO = [0.56, 0.72, 0.87, 1];
const TEX = { slab: ["sand", "sand"], sand: ["sand", "sand"], grass: ["meadow", "grassSide"], dirt: ["dirt", "dirt"], rock: ["rock", "rock"] };
function meshTerrain(B) {
  const has = (x, y, z) => solid.has(vk(x, y, z));
  const full = (x, y, z) => { const t = solid.get(vk(x, y, z)); return !!t && t !== "slab"; };
  for (const [k, type] of solid) {
    const [x, y, z] = k.split(",").map(Number);
    // per-block colour jitter breaks up the tiling; wet sand at the waterline is darker
    const j = 0.94 + hash(x * 3 + y, z * 7 - y) * 0.1;
    for (const F of FACES) {
      const [nx, ny, nz] = F.n;
      if (ny === 1 ? has(x, y + 1, z) : full(x + nx, y, z + nz)) continue;
      const slab = type === "slab", topY = slab ? 0.14 : 0.5;
      const top = ny === 1;
      const tex = TEX[type][top ? 0 : 1];
      const wet = slab ? 0.86 : type === "sand" && y <= 0 && !top ? 0.9 : type === "sand" && y === 0 && top && !cols.has(ck(x + 1, z)) + !cols.has(ck(x - 1, z)) + !cols.has(ck(x, z + 1)) + !cols.has(ck(x, z - 1)) > 0 ? 0.9 : 1;
      const v = [], uv = [], c = [], ao = [];
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const px = x + 0.5 * (nx + a * F.t1[0] + b * F.t2[0]);
        let py = y + 0.5 * (ny + a * F.t1[1] + b * F.t2[1]);
        if (py > y) py = y + topY;
        const pz = z + 0.5 * (nz + a * F.t1[2] + b * F.t2[2]);
        const s1 = has(x + nx + a * F.t1[0], y + ny + a * F.t1[1], z + nz + a * F.t1[2]);
        const s2 = has(x + nx + b * F.t2[0], y + ny + b * F.t2[1], z + nz + b * F.t2[2]);
        const cc = has(x + nx + a * F.t1[0] + b * F.t2[0], y + ny + a * F.t1[1] + b * F.t2[1], z + nz + a * F.t1[2] + b * F.t2[2]);
        const o = s1 && s2 ? 0 : 3 - (s1 + s2 + cc);
        ao.push(o);
        const s = AO[o] * j * wet;
        v.push([px, py, pz]); uv.push([(a + 1) / 2, (b + 1) / 2]); c.push([s, s, s]);
      }
      B.quad(tex, v, F.n, uv, c, ao[0] + ao[2] < ao[1] + ao[3]);
    }
  }
}

// ---- props ----
const M4 = () => new THREE.Matrix4();
const _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
const tr = (x, y, z, rx = 0, ry = 0, rz = 0) => M4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, "YXZ")), _s);

function palm(B, x, z, height, leanDir, lean) {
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
  // coconuts under the crown
  const nc = 2 + Math.floor(rnd() * 3);
  for (let k = 0; k < nc; k++) {
    const a = rnd() * 6.3;
    B.box("coconut", tr(top.x + Math.cos(a) * 0.42, top.y - 0.35 - rnd() * 0.15, top.z + Math.sin(a) * 0.42, rnd(), rnd(), 0), [0.36, 0.36, 0.36], 1, { lo: 0.75 });
  }
}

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

// A small boat wreck half buried in the sand, tilted on its side, with a broken mast and a torn sail.
function wreck(B, x, z, yaw) {
  const base = tr(x, groundTop(x, z) - 0.15, z, 0.32, yaw, 0);
  const put = (name, lx, ly, lz, sx, sy, sz, rx = 0, ry = 0, rz = 0, tint = 1) =>
    B.box(name, base.clone().multiply(tr(lx, ly, lz, rx, ry, rz)), [sx, sy, sz], tint, { lo: 0.7 });
  // keel and bottom
  put("driftPlanks", 0, 0.1, 0, 5.2, 0.45, 1.1, 0, 0, 0, 0.85);
  // two curved sides made of stepped planks (one side partly broken away)
  for (const side of [-1, 1]) for (let row = 0; row < 3; row++) {
    const len = 5.6 - row * 0.2 - (side > 0 && row === 2 ? 2.4 : 0);
    const off = side > 0 && row === 2 ? -1.2 : 0;
    put("driftPlanks", off, 0.42 + row * 0.38, side * (0.62 + row * 0.2), len, 0.38, 0.22, side * (0.18 + row * 0.12), 0, 0, 0.95 - row * 0.04);
  }
  // bow (pointy front) and a flat stern board
  put("driftPlanks", 3.0, 0.65, 0, 1.2, 1.0, 1.1, 0, Math.PI / 4, 0, 0.9);
  put("driftPlanks", -2.9, 0.75, 0, 0.25, 1.2, 1.7, 0, 0, 0, 0.88);
  // ribs sticking out where the planks are gone
  for (const rx of [-0.4, 0.6, 1.4]) put("log", rx, 1.2, 0.95, 0.16, 0.9, 0.16, 0.35, 0, 0, 0.8);
  // broken mast, leaning, with a torn sail
  put("log", 0.2, 1.8, 0.05, 0.26, 3.2, 0.26, -0.55, 0, 0.2, 0.95);
  put("cloth", 0.15, 2.1, -0.75, 1.5, 1.6, 0.06, -0.5, 0.15, 0.1, 1);
  // a crate and a barrel that rolled out
  B.box("crate", tr(x + 2.2 * Math.cos(yaw + 1.9), groundTop(x, z) + 0.28, z - 2.2 * Math.sin(yaw + 1.9), 0, 0.5, 0.12), [0.6, 0.6, 0.6], 0.95);
  B.box("barrel", tr(x + 3.2 * Math.cos(yaw - 0.4), groundTop(x, z) + 0.25, z - 3.2 * Math.sin(yaw - 0.4), Math.PI / 2, 0.4, 0), [0.58, 0.75, 0.58], 0.95);
}

export function makeIsland() {
  const B = new Builder();
  meshTerrain(B);
  // palms: tall ones on the hill for the silhouette, leaning ones on the beach toward the sea
  const palms = [
    [-4, -5, 9, 0.35], [0, -7, 6, 0.5], [-9, 3, 10, 0.9], [-5, 8, 6, 1.1], [3, 8, 11, 1.2], [11, 4, 7, 1.0],
    [14, -2, 9, 0.8], [-15, -1, 6, 0.9], [6, -8, 8, 0.6], [-11, -7, 5, 0.6], [8, 1, 5, 0.5], [-1, 10, 4, 0.9],
  ];
  for (const [x, z, h, lean] of palms) palm(B, x, z, h, Math.atan2(z, x) + (rnd() - 0.5) * 0.8, lean);
  for (const [x, z, s] of [[-6, 0, 1.3], [2, -2, 1.1], [-1, 3, 1.2], [7, -4, 1.0], [-10, -3, 1.1], [3, -9, 1.0], [-3, -9, 1.2], [9, 6, 0.9]]) bush(B, x, z, s);
  for (const [x, z, s, sink] of [[-17, 4, 1.8, 0.45], [-16, 6, 1.2, 0.5], [16, -6, 1.6, 0.45], [-2, -1, 1.0, 0.3], [11, -9, 1.3, 0.4], [18, 3, 1.0, 0.5]]) rock(B, x, z, s, sink);
  wreck(B, 7.5, 10.5, -0.35);
  const g = B.build({ palmLeaf: { side: THREE.DoubleSide } });
  g.position.copy(ISLAND);
  return g;
}

// Is there island land (a sand, grass or rock column) at this island-local spot? Used for the raft touching the beach.
export const islandLandAt = (lx, lz) => Math.abs(lx) < ISLE_HALF && Math.abs(lz) < ISLE_HALF && elev(Math.round(lx), Math.round(lz)) > 0;
