// The rally cars: own shape (a chunky hatch with box flares, roof scoop and a tall bridge wing), built from lofted panels.
import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { U, patch } from "./shade.js";
import { decals } from "./textures.js";
import { LAYER_MIRROR } from "./world.js";

export const M = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")).setPosition(x, y, z);
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cyl = (a, b, h, n = 16) => new THREE.CylinderGeometry(a, b, h, n);

/** Collects parts with colour, metalness, roughness and light (em > 0: headlamp, < 0: tail light). */
export class Parts {
  constructor() { this.l = []; }
  add(g, color, { m = 0, r = 0.5, em = 0, at, crease = 0.6, snow = 1 } = {}) {
    g = g.index ? g.toNonIndexed() : g; g.deleteAttribute("uv"); g.deleteAttribute("normal"); if (at) g.applyMatrix4(at);
    if (at && at.determinant() < 0) { const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) { const a = [p.getX(i), p.getY(i), p.getZ(i)]; p.setXYZ(i, p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)); p.setXYZ(i + 1, ...a); } }
    g = toCreasedNormals(g, crease); const n = g.attributes.position.count, c = new THREE.Color(color), C = new Float32Array(n * 3), S = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { C.set([c.r, c.g, c.b], i * 3); S.set([m, r, em, snow], i * 4); }
    g.setAttribute("color", new THREE.BufferAttribute(C, 3)); g.setAttribute("aSurf", new THREE.BufferAttribute(S, 4)); this.l.push(g); return this;
  }
  both(make, color, o) { for (const k of [1, -1]) this.add(make(), color, { ...o, at: new THREE.Matrix4().makeScale(k, 1, 1).multiply(o.at ?? new THREE.Matrix4()) }); return this; }
  build() { return mergeGeometries(this.l); }
}
/** Skin over a row of equally long point rings. */
export function loft(rings, closeEnds = true) {
  const n = rings[0].length, P = []; const tri = (a, b, c) => P.push(...a, ...b, ...c);
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n, a = rings[i][j], b = rings[i][k], c = rings[i + 1][j], d = rings[i + 1][k]; tri(a, c, b); tri(b, c, d); }
  if (closeEnds) for (const [q, f] of [[rings[0], 1], [rings[rings.length - 1], 0]]) for (let j = 1; j < n - 1; j++) f ? tri(q[0], q[j], q[j + 1]) : tri(q[0], q[j + 1], q[j]);
  // always inside in, outside out: a negative volume means the skin is turned round
  let vol = 0; for (let i = 0; i < P.length; i += 9) vol += P[i] * (P[i + 4] * P[i + 8] - P[i + 5] * P[i + 7]) - P[i + 1] * (P[i + 3] * P[i + 8] - P[i + 5] * P[i + 6]) + P[i + 2] * (P[i + 3] * P[i + 7] - P[i + 4] * P[i + 6]);
  if (vol < 0) for (let i = 0; i < P.length; i += 9) for (let k = 0; k < 3; k++) [P[i + k], P[i + 3 + k]] = [P[i + 3 + k], P[i + k]];
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); return g;
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const AXLE = { rear: -1.24, front: 1.27, x: 0.785, r: 0.335 };

let bodyCache = null;
/** Body geometry per livery: `c` = { paint, second, stripe }. Shared shape, own colours. */
function bodyGeometry(c) {
  const p = new Parts(), black = "#14161a";
  // lower body: [z, half width, bottom, belt, centre height]
  const key = [[-2.02, 0.66, 0.44, 0.80, 0.82], [-1.98, 0.76, 0.36, 0.87, 0.90], [-1.80, 0.80, 0.30, 0.90, 0.93], [-1.0, 0.815, 0.24, 0.90, 0.93], [0, 0.82, 0.22, 0.88, 0.91], [0.75, 0.815, 0.22, 0.855, 0.895], [1.3, 0.80, 0.25, 0.80, 0.845], [1.75, 0.765, 0.29, 0.735, 0.77], [1.93, 0.70, 0.33, 0.69, 0.715], [1.99, 0.62, 0.40, 0.64, 0.655]];
  const zs = []; for (let z = -2.02; z < 1.99; z += Math.min(Math.abs(z - AXLE.rear), Math.abs(z - AXLE.front)) < 0.5 ? 0.036 : 0.085) zs.push(z); zs.push(1.99);
  const S = (z, i) => { let k = 0; while (k < key.length - 2 && z > key[k + 1][0]) k++; const a = key[k], b = key[k + 1], t = Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0]))); return a[i] + (b[i] - a[i]) * t; };
  const flare = (z) => { let f = 0; for (const w of [AXLE.rear, AXLE.front]) f = Math.max(f, smooth(0.60, 0.44, Math.abs(z - w))); return f * 0.095; };
  const arch = (z) => { let y = 0; for (const w of [AXLE.rear, AXLE.front]) if (Math.abs(z - w) < 0.44) y = 0.345 + Math.sqrt(0.44 ** 2 - (z - w) ** 2); return y; };
  p.add(loft(zs.map((z) => { const w = S(z, 1), b = S(z, 2), t = S(z, 3), y = S(z, 4), f = flare(z), h = [[0, b], [w * 0.88, b], [w * 0.97 + f * 0.6, b + 0.05], [w + f, b + 0.14], [w * 1.005 + f, (b + t) / 2 + 0.03], [w * 0.995 + f, t - 0.13], [w * 0.985 + f * 0.25, t - 0.09], [w * 0.95, t - 0.02], [w * 0.88, t + 0.012], [w * 0.5, y], [0, y + 0.008]]; const ya = arch(z); if (ya) for (let i = 1; i < 8; i++) { if (i === 1) h[1][0] = w * 0.78; h[i][1] = Math.max(h[i][1], Math.min(ya + (i > 3 ? (i - 3) * 0.004 : 0), t - 0.015)); } return [...h.map(([x, yy]) => [x, yy, z]), ...h.slice(1, -1).reverse().map(([x, yy]) => [-x, yy, z])]; })), c.paint, { m: 0.28, r: 0.24, crease: 0.45 });
  // cabin: rounded rings from the belt to the roof
  const ring = (y, zf, zr, w, q = 0.1) => [[w - q * 0.6, zf], [w, zf - q * 1.5], [w, zr + q * 1.4], [w - q, zr], [-w + q, zr], [-w, zr + q * 1.4], [-w, zf - q * 1.5], [-w + q * 0.6, zf], [0, zf + 0.05]].map(([x, z]) => [x, y, z]);
  const R0 = [0.885, 0.80, -1.84, 0.765], R1 = [1.315, 0.15, -1.47, 0.63], R2 = [1.385, 0.02, -1.36, 0.575];
  p.add(loft([ring(...R0), ring(...R1), ring(...R2, 0.13), ring(1.402, -0.2, -1.2, 0.40, 0.1)].map((q) => q.slice().reverse())), c.second, { m: 0.28, r: 0.26, crease: 0.5 });
  // glass: panels a finger's width outside the cabin
  const lerp = (a, b, t) => a + (b - a) * t, gl = { m: 0.75, r: 0.08, snow: 0.3 };
  const face = (pts, th = 0) => { const g = new THREE.BufferGeometry(), v = []; for (const t of [[0, 1, 2], [0, 2, 3]]) for (const i of t) v.push(...pts[i]); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); return g; };
  const pane = (t0, t1, side, o) => { const y = (t) => lerp(R0[0], R1[0], t), zf = (t) => lerp(R0[1], R1[1], t), zr = (t) => lerp(R0[2], R1[2], t), w = (t) => lerp(R0[3], R1[3], t); return { y, zf, zr, w }; };
  const G = pane(), a = 0.10, b = 0.90;
  p.add(face([[-G.w(a) + 0.13, G.y(a), G.zr(a) - 0.014], [-G.w(b) + 0.12, G.y(b), G.zr(b) - 0.014], [G.w(b) - 0.12, G.y(b), G.zr(b) - 0.014], [G.w(a) - 0.13, G.y(a), G.zr(a) - 0.014]]), "#2c3a48", gl);
  for (const e of [1, -1]) p.add(face([[0, G.y(a), G.zf(a) + 0.066], [e * (G.w(a) - 0.1), G.y(a), G.zf(a) + 0.018], [e * (G.w(b) - 0.09), G.y(b), G.zf(b) + 0.018], [0, G.y(b), G.zf(b) + 0.066]][e > 0 ? "slice" : "reverse"]()), "#2c3a48", gl);
  const sideW = (za0, za1, zb0, zb1, e) => { const f = [[e * (G.w(a) + 0.008), G.y(a), za0], [e * (G.w(a) + 0.008), G.y(a), za1], [e * (G.w(b) + 0.008), G.y(b), zb1], [e * (G.w(b) + 0.008), G.y(b), zb0]]; return face(e > 0 ? f.reverse() : f); };
  for (const e of [1, -1]) { p.add(sideW(-0.42, 0.52, -0.42, 0.03, e), "#2c3a48", gl); p.add(sideW(-1.42, -0.52, -1.22, -0.50, e), "#2c3a48", gl); }
  // rear: dark panel with slim light bars, bumper, plate board, diffuser, exhaust, mud flaps
  p.add(box(1.36, 0.20, 0.03), black, { r: 0.5, at: M(0, 0.755, -2.012) });
  for (const e of [1, -1]) { p.add(box(0.40, 0.055, 0.03), "#ff2a18", { em: -1, r: 0.3, at: M(e * 0.46, 0.80, -2.022), snow: 0.2 }); p.add(box(0.40, 0.055, 0.03), "#ff2a18", { em: -1, r: 0.3, at: M(e * 0.46, 0.715, -2.022), snow: 0.2 }); p.add(box(0.05, 0.14, 0.03), "#ffb54a", { em: -0.4, r: 0.3, at: M(e * 0.655, 0.757, -2.024), snow: 0.2 }); }
  p.add(loft([[-0.80, -1.86], [-0.74, -2.05], [-0.6, -2.12], [0.6, -2.12], [0.74, -2.05], [0.80, -1.86]].map(([x, z]) => [[x, 0.38, z], [x, 0.40, z - 0.03], [x, 0.56, z - 0.03], [x, 0.60, z], [x, 0.60, z + 0.12], [x, 0.38, z + 0.12]])), c.stripe, { r: 0.45 });
  p.add(box(1.12, 0.16, 0.2), black, { r: 0.8, at: M(0, 0.31, -1.98, 0.35) }); for (const x of [-0.36, -0.12, 0.12, 0.36]) p.add(box(0.03, 0.17, 0.24), black, { r: 0.8, at: M(x, 0.29, -2.0, 0.35) });
  p.add(cyl(0.055, 0.055, 0.22, 14), "#9a9da3", { m: 1, r: 0.25, at: M(0.46, 0.33, -2.1, Math.PI / 2) }); p.add(cyl(0.042, 0.042, 0.01, 12), "#060606", { r: 1, at: M(0.46, 0.33, -2.213, Math.PI / 2), snow: 0 });
  p.both(() => box(0.30, 0.30, 0.02), c.stripe, { r: 0.8, at: M(0.76, 0.27, -1.66, 0.12) }); p.both(() => box(0.26, 0.2, 0.02), c.stripe, { r: 0.8, at: M(0.74, 0.25, 0.80, 0.1) });
  // wing: two swan necks, main blade, small upper blade, end plates
  p.both(() => box(0.035, 0.36, 0.13), black, { r: 0.4, at: M(0.42, 1.40, -1.66, -0.42) });
  const foil = (w, ch, th, z, y, rx) => loft([-w, w].map((x) => [[0.5, 0.0], [0.25, 0.42], [-0.1, 0.5], [-0.5, 0.12], [-0.5, -0.05], [0.1, -0.28]].map(([q, h]) => [x, h * th, q * ch]))).applyMatrix4(M(0, y, z, rx));
  p.add(foil(0.84, 0.36, 0.055, -1.80, 1.575, 0.17), c.paint, { r: 0.35, m: 0.1 }); p.add(foil(0.84, 0.15, 0.035, -2.03, 1.665, 0.42), c.stripe, { r: 0.4 });
  p.both(() => loft([0.835, 0.862].map((x) => [[x, 1.44, -1.62], [x, 1.60, -1.56], [x, 1.76, -2.0], [x, 1.76, -2.12], [x, 1.52, -2.10], [x, 1.42, -1.92]])), c.paint, { r: 0.35 });
  for (const x of [-0.27, 0.27]) p.add(box(0.13, 0.012, 1.0), c.band ?? "#f8efdc", { r: 0.4, at: M(x, 1.401, -0.68) });
  // door gaps, handle and bonnet line
  for (const z of [0.60, -0.47]) p.both(() => box(0.03, 0.5, 0.012), "#06363c", { r: 0.9, at: M(0.812, 0.58, z), snow: 0.2 }); p.both(() => box(0.03, 0.012, 1.07), "#06363c", { r: 0.9, at: M(0.812, 0.33, 0.065), snow: 0.2 }); p.both(() => box(0.03, 0.025, 0.13), black, { r: 0.5, at: M(0.815, 0.77, -0.36), snow: 0.2 });
  // roof scoop, antenna, mirrors, bonnet vents, front light pod, grille, front bumper
  p.add(loft([[-0.10, 0.17, 0.10], [-0.16, 0.19, 0.115], [-0.55, 0.14, 0.03]].map(([z, w, h]) => [[-w, 1.38, z], [-w * 0.86, 1.39 + h, z], [w * 0.86, 1.39 + h, z], [w, 1.38, z]]).map((q) => q.reverse())), c.paint, { r: 0.35 }); p.add(box(0.27, 0.065, 0.02), "#050608", { r: 1, at: M(0, 1.435, -0.098), snow: 0 });
  p.add(cyl(0.006, 0.01, 0.62, 5), black, { r: 0.6, at: M(-0.3, 1.68, -0.98, -0.35), snow: 0 }); p.both(() => box(0.17, 0.11, 0.09), c.second, { r: 0.3, at: M(0.90, 0.98, 0.42, 0, -0.15) }); p.both(() => box(0.14, 0.03, 0.03), black, { at: M(0.78, 0.94, 0.42) });
  p.both(() => box(0.24, 0.015, 0.26), black, { r: 0.8, at: M(0.3, 0.862, 1.12, 0.09) });
  p.add(box(1.22, 0.16, 0.04), black, { r: 0.6, at: M(0, 0.575, 1.985) }); p.add(box(1.5, 0.15, 0.12), c.stripe, { r: 0.45, at: M(0, 0.42, 1.96) }); p.add(box(1.2, 0.1, 0.1), black, { r: 0.8, at: M(0, 0.31, 1.93) });
  p.both(() => cyl(0.085, 0.085, 0.04, 18), "#fff3da", { em: 1, r: 0.2, at: M(0.52, 0.585, 2.005, Math.PI / 2), snow: 0.2 });
  for (const x of [-0.42, -0.14, 0.14, 0.42]) { p.add(cyl(0.125, 0.095, 0.12, 18), black, { r: 0.5, at: M(x, 0.80, 1.86, Math.PI / 2) }); p.add(cyl(0.11, 0.11, 0.015, 18), "#fff0d0", { em: 1.3, r: 0.15, at: M(x, 0.80, 1.925, Math.PI / 2), snow: 0.15 }); } p.add(box(1.06, 0.05, 0.05), black, { at: M(0, 0.70, 1.83) });
  // wheel wells (seen from inside) and arch lips
  const well = () => { const g = new THREE.CylinderGeometry(0.432, 0.432, 0.32, 26, 1, true).toNonIndexed(), q = g.attributes.position; for (let i = 0; i < q.count; i += 3) { const v = [q.getX(i), q.getY(i), q.getZ(i)]; q.setXYZ(i, q.getX(i + 1), q.getY(i + 1), q.getZ(i + 1)); q.setXYZ(i + 1, ...v); } return g; };
  for (const z of [AXLE.rear, AXLE.front]) { p.both(well, "#07080a", { r: 1, at: M(0.625, 0.345, z, 0, 0, Math.PI / 2), snow: 0 }); p.both(() => cyl(0.43, 0.43, 0.02, 26), "#050608", { r: 1, at: M(0.50, 0.345, z, 0, 0, Math.PI / 2), snow: 0 }); }
  for (const z of [AXLE.rear, AXLE.front]) p.both(() => new THREE.TorusGeometry(0.452, 0.026, 6, 26, Math.PI * 1.06), c.trim ?? c.paint, { r: 0.45, at: M(0.898, 0.345, z, 0, Math.PI / 2, 0).multiply(new THREE.Matrix4().makeRotationZ(-0.094)) });
  p.both(() => box(0.06, 0.08, 1.6), black, { r: 0.7, at: M(0.83, 0.25, 0.02) });
  return p.build();
}
function wheelGeometry(rim) {
  const p = new Parts(), r = AXLE.r; p.add(new THREE.TorusGeometry(r - 0.085, 0.092, 10, 30), "#121316", { r: 0.95, at: new THREE.Matrix4().makeRotationY(Math.PI / 2).multiply(new THREE.Matrix4().makeScale(1, 1, 1.25)), crease: 0.9, snow: 0.7 });
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; p.add(box(0.21, 0.022, 0.035), "#1b1d21", { r: 1, at: new THREE.Matrix4().makeRotationX(a).multiply(M(0, r - 0.005, 0, 0, (i & 1 ? 0.3 : -0.3))), snow: 1.4 }); }
  p.add(cyl(0.235, 0.235, 0.16, 26), "#0d0e10", { r: 0.8, at: M(0, 0, 0, 0, 0, Math.PI / 2), snow: 0.5 });
  for (const e of [1, -1]) { p.add(new THREE.TorusGeometry(0.225, 0.018, 6, 26), rim, { m: 0.3, r: 0.35, at: M(e * 0.095, 0, 0, 0, Math.PI / 2), snow: 0.5 }); for (let i = 0; i < 6; i++) p.add(box(0.03, 0.225, 0.062), rim, { m: 0.3, r: 0.35, at: new THREE.Matrix4().makeRotationX(i / 6 * 6.283).multiply(M(e * 0.085, 0.115, 0)), snow: 0.5 }); p.add(cyl(0.05, 0.05, 0.03, 12), rim, { m: 0.3, r: 0.35, at: M(e * 0.1, 0, 0, 0, 0, Math.PI / 2), snow: 0.3 }); }
  return p.build();
}
function decalGeometry() {
  const l = [], q = (pts, u0, v0, u1, v1) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([...pts[0], ...pts[1], ...pts[2], ...pts[0], ...pts[2], ...pts[3]], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2)); g.computeVertexNormals(); l.push(g); };
  // points: lower left, lower right, upper right, upper left as seen from outside
  q([[0.235, 0.455, -2.158], [-0.235, 0.455, -2.158], [-0.235, 0.575, -2.158], [0.235, 0.575, -2.158]], 0.5, 0.75, 1, 1);
q([[0.25, 0.712, -2.029], [-0.25, 0.712, -2.029], [-0.25, 0.798, -2.029], [0.25, 0.798, -2.029]], 0.02, 0.34, 0.98, 0.49);
  for (const e of [1, -1]) { const x = e * 0.829, f = (z0, z1, y0, y1, dx = 0) => e > 0 ? [[x + dx, y0, z1], [x + dx, y0, z0], [x + dx - 0.006, y1, z0], [x + dx - 0.006, y1, z1]] : [[x - dx, y0, z0], [x - dx, y0, z1], [x - dx + 0.006, y1, z1], [x - dx + 0.006, y1, z0]]; q(f(-0.62, -0.18, 0.36, 0.80), 0, 0.5, 0.5, 1); q(f(-0.1, 0.72, 0.48, 0.62), 0.05, 0.17, 0.95, 0.34); }
  q([[0.3, 0.897, 0.86], [-0.3, 0.897, 0.86], [-0.3, 0.80, 1.5], [0.3, 0.80, 1.5]].map(([x, y, z]) => [-x, y + 0.012, z]).map((v, i, a) => a[[2, 3, 0, 1][i]]), 0, 0.5, 0.5, 1);
  return mergeGeometries(l);
}

const SNOW = { // snow and road dirt that packs onto the car, thickest low and at the back
  pars: "varying vec4 vSurf; varying vec3 vObj; uniform vec3 uDust; uniform float uSnowed,uBrake,uCarLamp; uniform sampler2D uNoise;",
};
let shape = null;
export const LIVERIES = [
  { paint: "#00979b", second: "#00979b", stripe: "#f4502f", rim: "#f8efdc", trim: "#0c3f49", num: "27", name: "NORDLIGHT" },
  { paint: "#e8e4da", second: "#20242b", stripe: "#d62f3a", rim: "#c9a24b", num: "8", name: "HALVORSEN" },
  { paint: "#f0b323", second: "#14181e", stripe: "#14181e", rim: "#e9e6de", num: "41", name: "KESTREL" },
  { paint: "#6b2d8c", second: "#efe7f4", stripe: "#ff8f3f", rim: "#efe7f4", num: "63", name: "VIOLA" },
  { paint: "#3f8f43", second: "#f2efe2", stripe: "#f2efe2", rim: "#1c1f22", num: "12", name: "MOSSBACK" },
];

export function makeCarModel(l, { ghost = false } = {}) {
  const u = { uSnowed: { value: 0.35 }, uBrake: { value: 0 }, uCarLamp: { value: 1 } }, root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  shape ??= { decal: decalGeometry() };
  const mat = ghost ? new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: "varying vec3 vN,vV; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-p.xyz; gl_Position=projectionMatrix*p; }", fragmentShader: "varying vec3 vN,vV; void main(){ float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),1.6); gl_FragColor=vec4(vec3(.35,.85,1.)*(f*.75+.05)*smoothstep(3.,9.,length(vV)),1.); }" })
    : patch(new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 1.25 }), {
      key: "car", uniforms: u, vertPars: "attribute vec4 aSurf; varying vec4 vSurf; varying vec3 vObj;", vertEnd: "vSurf=aSurf; vObj=position;", pars: SNOW.pars,
      frag: {
        color_fragment: "#include <color_fragment>\nvec4 cn=texture2D(uNoise,vObj.xy*.55+vObj.z*.21), cm=texture2D(uNoise,vObj.zy*1.7+vObj.x*.6); vec3 wN=inverseTransformDirection(normalize(vNormal),viewMatrix); float pack=(1.-smoothstep(.25,.95,vObj.y))*.62+smoothstep(-1.6,-2.05,vObj.z)*.34*(1.-smoothstep(.6,1.3,vObj.y))+max(wN.y,0.)*.16; float sn=smoothstep(.0,.16,(pack*(uSnowed*1.1)+cn.b*.75+cm.b*.35-1.0))*min(vSurf.w,1.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.91,.95)*uDust*mix(.62,1.,step(.99,uDust.b)),sn*.94);",
        roughnessmap_fragment: "float roughnessFactor=mix(vSurf.y,.92,sn);", metalnessmap_fragment: "float metalnessFactor=vSurf.x*(1.-sn);",
        emissivemap_fragment: "if(vSurf.z>0.) totalEmissiveRadiance+=vec3(1.,.86,.62)*vSurf.z*uCarLamp*(uLamp*5.+.25)*(1.-sn*.6); else if(vSurf.z<0.) totalEmissiveRadiance+=diffuseColor.rgb*-vSurf.z*(.35+uLamp*1.5+uBrake*4.);",
      },
    });
  const opaque = new THREE.Mesh(l.shape ? l.shape({ Parts, loft, M, box, cyl, AXLE, smooth }, l) : bodyGeometry(l), mat); body.add(opaque);
  let tex = null;
  if (!ghost && l.decals !== false) { tex = decals(l.num, l.stripe === "#f2efe2" ? "#2c6a30" : l.stripe, l.name); const dm = patch(new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { key: "decal", uniforms: u, vertPars: "varying vec3 vObj;", vertEnd: "vObj=position;", pars: "varying vec3 vObj; uniform float uSnowed; uniform sampler2D uNoise;", frag: { alphamap_fragment: "float dn=smoothstep(.0,.16,(1.-smoothstep(.25,.95,vObj.y))*.62*uSnowed*1.1+texture2D(uNoise,vObj.xy*.55+vObj.z*.21).b*.75+texture2D(uNoise,vObj.zy*1.7+vObj.x*.6).b*.35-1.0); diffuseColor.a*=1.-dn;" } }); const d = new THREE.Mesh(shape.decal, dm); d.receiveShadow = true; body.add(d); }
  const wg = wheelGeometry(l.rim), wheels = []; for (const [z, k] of [[AXLE.front, 1], [AXLE.front, -1], [AXLE.rear, 1], [AXLE.rear, -1]]) { const piv = new THREE.Group(), w = new THREE.Mesh(wg, mat); piv.position.set(k * AXLE.x, AXLE.r, z); piv.add(w); root.add(piv); wheels.push({ piv, w, front: z > 0 }); }
  // headlight beams: a soft cone in the snowy air
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 0.16, 20, 20, 1, true).translate(0, 10, 0).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { ...U, uCarLamp: u.uCarLamp }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: "varying vec3 vN,vV; varying float vL; varying vec3 vW; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-p.xyz; vL=position.z/20.; vW=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*p; }",
    fragmentShader: "varying vec3 vN,vV; varying float vL; varying vec3 vW; uniform float uLamp,uCarLamp,uTime; uniform sampler2D uNoise; void main(){ float f=abs(dot(normalize(vN),normalize(vV))); f=pow(f,2.2); float a=f*pow(1.-vL,1.7)*smoothstep(0.,.05,vL)*smoothstep(1.5,6.,length(vV)); a*=.55+.9*texture2D(uNoise,vW.xz*.09+vec2(0.,uTime*.05)+vW.y*.2).b; gl_FragColor=vec4(vec3(1.,.80,.52)*a*uLamp*uCarLamp*.34,1.); }" }));
  beam.position.set(0, 0.74, 1.95); beam.rotation.x = 0.035; beam.scale.set(1.25, 0.8, 1); beam.frustumCulled = true; if (!ghost) root.add(beam);
  // dark contact shade right under the car
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 5.2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { k: { value: 1 } }, vertexShader: "varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }", fragmentShader: "varying vec2 v; uniform float k; void main(){ vec2 q=max(abs(v)-vec2(.36,.52),0.)/vec2(.64,.48); float a=1.-smoothstep(0.,1.,length(q)); gl_FragColor=vec4(.03,.05,.10,a*a*.72*k); }" })); sh.position.y = 0.04; if (!ghost) root.add(sh);
  root.traverse((o) => { if (o.isMesh) { if (o !== sh) o.layers.enable(LAYER_MIRROR); if ((o === opaque || wheels.some((w) => w.w === o)) && !ghost) { o.castShadow = true; o.receiveShadow = true; } } });
  return { root, body, wheels, beam, shade: sh, u, spin: 0,
    /** Another body takes its place: give back what only this car used. */
    free() { opaque.geometry.dispose(); wg.dispose(); mat.dispose(); tex?.dispose(); beam.geometry.dispose(); beam.material.dispose(); sh.geometry.dispose(); sh.material.dispose(); },
    /** Put the model where the simulation says. st: { x, y, z, h, steer, speed, pitch, roll, up } */
    pose(st, dt) {
      root.position.set(st.x, st.y, st.z); root.rotation.set(st.pitch, st.h, st.roll, "YXZ"); this.spin += st.speed * dt / AXLE.r;
      body.position.y = st.heave ?? 0; body.rotation.set(st.bp ?? 0, 0, st.br ?? 0);
      for (const w of wheels) { w.piv.rotation.y = w.front ? st.steer * 0.5 : 0; w.w.rotation.x = this.spin; w.piv.position.y = AXLE.r - (st.drop ?? 0); }
      sh.position.y = 0.04 - (st.up ?? 0); sh.material.uniforms.k.value = Math.max(0, 1 - (st.up ?? 0) * 0.6);
    } };
}
