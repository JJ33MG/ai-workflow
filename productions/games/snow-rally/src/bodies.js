// The bodies of the garage: five own shapes next to today's hatch, from the same lofted panels, one geometry each. Every body
// fills the same outline (contact.js HW and HL), so what you see is what hits. Only the shape differs from car.js: materials,
// light beams and shade are the ones of makeCarModel, and so is the number of draw calls.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { AXLE, Parts, loft, M, box, cyl, makeCarModel } from "./car.js";

const BLACK = "#14161a", GLASS = "#2c3a48", GL = { m: 0.75, r: 0.08, snow: 0.3 }, STEEL = "#8d939b", LAMP = "#fff0d0", RED = "#ff2a18", V = THREE.Vector3, UP = new V(0, 1, 0);
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, lerp = (a, b, t) => a + (b - a) * t;
/** A flat panel; `out` is a direction it must face. */
function panel(pts, out) {
  const a = new V(...pts[0]), n = new V(...pts[1]).sub(a).cross(new V(...pts[2]).sub(a)), q = n.dot(new V(...out)) < 0 ? [...pts].reverse() : pts, v = [];
  for (let i = 1; i < q.length - 1; i++) v.push(...q[0], ...q[i], ...q[i + 1]);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); return g;
}
/** A round bar from a to b. */
const bar = (a, b, r = 0.028, n = 7) => { const A = new V(...a), B = new V(...b), d = B.clone().sub(A), l = d.length(); return cyl(r, r, l + r, n).applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize())).setPosition(A.add(B).multiplyScalar(0.5))); };

/** Lower body with wheel arches. key: [z, half width, bottom, belt, centre height], back to front. o.flare: how far the arches stand out. */
function hull(p, key, c, o = {}) {
  const { flare: F = 0.095, arch: A = 0.44 } = o, zs = [], end = key[key.length - 1][0], near = (z) => Math.min(Math.abs(z - AXLE.rear), Math.abs(z - AXLE.front));
  for (let z = key[0][0]; z < end - 0.02; z += near(z) < A + 0.06 ? 0.036 : 0.085) zs.push(z); zs.push(end); for (const k of key) if (o.steps?.includes(k[0])) zs.push(k[0]); zs.sort((a, b) => a - b);
  const S = (z, i) => { let k = 0; while (k < key.length - 2 && z > key[k + 1][0]) k++; const a = key[k], b = key[k + 1]; return lerp(a[i], b[i], Math.max(0, Math.min(1, (z - a[0]) / (b[0] - a[0])))); }, arch = (z) => (near(z) < A ? 0.345 + Math.sqrt(A * A - near(z) ** 2) : 0);
  p.add(loft(zs.map((z) => {
    const w = S(z, 1), b = S(z, 2), t = S(z, 3), y = S(z, 4), f = smooth(A + 0.16, A, near(z)) * F, h = [[0, b], [w * 0.88, b], [w * 0.97 + f * 0.6, b + 0.05], [w + f, b + 0.14], [w * 1.005 + f, (b + t) / 2 + 0.03], [w * 0.995 + f, t - 0.13], [w * 0.985 + f * 0.25, t - 0.09], [w * 0.95, t - 0.02], [w * 0.88, t + 0.012], [w * 0.5, y], [0, y + 0.008]];
    const ya = arch(z); if (ya) for (let i = 1; i < 8; i++) { if (i === 1) h[1][0] = w * 0.78; h[i][1] = Math.max(h[i][1], Math.min(ya + (i > 3 ? (i - 3) * 0.004 : 0), t - 0.015)); }
    return [...h.map(([x, yy]) => [x, yy, z]), ...h.slice(1, -1).reverse().map(([x, yy]) => [-x, yy, z])];
  })), c.paint, { m: 0.28, r: 0.24, crease: o.crease ?? 0.45 });
  wells(p, c, A, 0.803 + F);
}
/** Dark wheel houses and the lips of the arches. */
function wells(p, c, A, x) {
  const well = () => { const g = new THREE.CylinderGeometry(A - 0.008, A - 0.008, 0.32, 22, 1, true).toNonIndexed(), q = g.attributes.position; for (let i = 0; i < q.count; i += 3) { const v = [q.getX(i), q.getY(i), q.getZ(i)]; q.setXYZ(i, q.getX(i + 1), q.getY(i + 1), q.getZ(i + 1)); q.setXYZ(i + 1, ...v); } return g; };
  for (const z of [AXLE.rear, AXLE.front]) {
    p.both(well, "#07080a", { r: 1, at: M(0.625, 0.345, z, 0, 0, Math.PI / 2), snow: 0 }); p.both(() => cyl(A - 0.01, A - 0.01, 0.02, 22), "#050608", { r: 1, at: M(0.50, 0.345, z, 0, 0, Math.PI / 2), snow: 0 });
    p.both(() => new THREE.TorusGeometry(A + 0.012, 0.026, 6, 24, Math.PI * 1.06), c.trim ?? BLACK, { r: 0.45, at: M(x, 0.345, z, 0, Math.PI / 2, 0).multiply(new THREE.Matrix4().makeRotationZ(-0.094)) });
  }
}
/** Cabin from the belt to the roof with glass all round. rows: [y, front z, back z, half width] at the belt, top of the glass, roof edge, roof middle; posts: z of the pillars between the side windows, [at the belt, at the roof]. */
function cabin(p, rows, color, o = {}) {
  const bow = o.bow ?? 0.05, ring = ([y, zf, zr, w], q = 0.1) => [[w - q * 0.6, zf], [w, zf - q * 1.5], [w, zr + q * 1.4], [w - q, zr], [-w + q, zr], [-w, zr + q * 1.4], [-w, zf - q * 1.5], [-w + q * 0.6, zf], [0, zf + bow]].map(([x, z]) => [x, y, z]);
  p.add(loft(rows.map((r, i) => ring(r, i === 2 ? 0.13 : 0.1).reverse())), color, { m: 0.28, r: 0.26, crease: 0.5 });
  const [A, B] = rows, t0 = o.t0 ?? 0.10, t1 = 0.90, y = (t) => lerp(A[0], B[0], t), zf = (t) => lerp(A[1], B[1], t), zr = (t) => lerp(A[2], B[2], t), w = (t) => lerp(A[3], B[3], t);
  p.add(panel([[-w(t0) + 0.13, y(t0), zr(t0) - 0.014], [-w(t1) + 0.12, y(t1), zr(t1) - 0.014], [w(t1) - 0.12, y(t1), zr(t1) - 0.014], [w(t0) - 0.13, y(t0), zr(t0) - 0.014]], [0, 0.2, -1]), GLASS, GL);
  for (const e of [1, -1]) {
    p.add(panel([[0, y(t0), zf(t0) + bow + 0.016], [e * (w(t0) - 0.1), y(t0), zf(t0) + 0.018], [e * (w(t1) - 0.09), y(t1), zf(t1) + 0.018], [0, y(t1), zf(t1) + bow + 0.016]], [0, 0.3, 1]), GLASS, GL);
    const cut = [[zr(t0) + (o.hind ?? 0.24), zr(t1) + (o.hind ?? 0.24)], ...(o.posts ?? []), [zf(t0) - 0.25, zf(t1) - 0.2]], n = cut.length - 1;
    for (let i = 0; i < n; i++) { const [a, b] = [cut[i], cut[i + 1]], g = i ? 0.05 : 0, k = i < n - 1 ? 0.05 : 0; p.add(panel([[e * (w(t0) + 0.008), y(t0), a[0] + g], [e * (w(t0) + 0.008), y(t0), b[0] - k], [e * (w(t1) + 0.008), y(t1), b[1] - k], [e * (w(t1) + 0.008), y(t1), a[1] + g]], [e, 0.2, 0]), GLASS, GL); }
  }
}
/** Bumper that follows the corners of the outline: s = 1 front, -1 back. */
const bumper = (p, s, z, y0, y1, w, color, o = {}) => p.add(loft([[-w, z - 0.24], [-w + 0.05, z - 0.06], [-w + 0.2, z], [w - 0.2, z], [w - 0.05, z - 0.06], [w, z - 0.24]].map(([x, q]) => [[x, y0, q - 0.03], [x, y0 + 0.02, q], [x, y1 - 0.04, q], [x, y1, q - 0.03], [x, y1, q - 0.14], [x, y0, q - 0.14]].map(([a, b, k]) => [a, b, s * k]))), color, { r: 0.45, ...o });
const lamp = (p, x, y, z, r, em = 1.2) => { p.add(cyl(r, r * 0.8, 0.1, 14), BLACK, { r: 0.5, at: M(x, y, z - 0.045, Math.PI / 2) }); p.add(cyl(r * 0.87, r * 0.87, 0.015, 14), LAMP, { em, r: 0.15, at: M(x, y, z + 0.01, Math.PI / 2), snow: 0.15 }); };
const flaps = (p, c) => { p.both(() => box(0.30, 0.28, 0.02), c.stripe, { r: 0.8, at: M(0.75, 0.27, -1.72, 0.12) }); p.both(() => box(0.24, 0.18, 0.02), c.stripe, { r: 0.8, at: M(0.74, 0.25, 0.78, 0.1) }); };
const mirrors = (p, c, x, y, z) => { p.both(() => box(0.15, 0.11, 0.09), c, { r: 0.3, at: M(x, y, z, 0, -0.15) }); p.both(() => box(0.14, 0.03, 0.03), BLACK, { at: M(x - 0.11, y - 0.04, z) }); };
const doors = (p, zs, x, y0, y1) => { for (const z of zs) p.both(() => box(0.02, y1 - y0, 0.012), "#0b1218", { r: 0.9, at: M(x, (y0 + y1) / 2, z), snow: 0.2 }); for (const z of zs.slice(1)) p.both(() => box(0.03, 0.025, 0.12), BLACK, { r: 0.5, at: M(x + 0.006, y1 - 0.05, z + 0.11), snow: 0.2 }); };
const pipe = (p, x, y, z) => { p.add(cyl(0.05, 0.05, 0.2, 12), "#9a9da3", { m: 1, r: 0.25, at: M(x, y, z, Math.PI / 2) }); p.add(cyl(0.038, 0.038, 0.01, 10), "#060606", { r: 1, at: M(x, y, z - 0.102, Math.PI / 2), snow: 0 }); };
const aerial = (p, x, y, z) => p.add(cyl(0.006, 0.01, 0.55, 5), BLACK, { r: 0.6, at: M(x, y + 0.25, z, -0.35), snow: 0 });
const sill = (p) => p.both(() => box(0.06, 0.08, 1.6), BLACK, { r: 0.7, at: M(0.84, 0.26, 0.02) });

// ---------------------------------------------------------------- the shapes
const BODY = {
  /** Saloon: three plain boxes, upright glass, a square face with two pairs of square lamps. */
  brakka(p, c) {
    hull(p, [[-2.05, 0.80, 0.34, 0.91, 0.93], [-1.9, 0.825, 0.28, 0.925, 0.945], [-1.0, 0.83, 0.23, 0.925, 0.945], [0.7, 0.83, 0.22, 0.915, 0.94], [1.4, 0.825, 0.24, 0.89, 0.915], [1.93, 0.81, 0.30, 0.87, 0.89], [1.98, 0.79, 0.34, 0.86, 0.88]], c, { flare: 0.085, crease: 0.3 });
    cabin(p, [[0.905, 0.74, -1.16, 0.775], [1.335, 0.36, -0.93, 0.68], [1.415, 0.27, -0.83, 0.62], [1.432, 0.02, -0.6, 0.42]], c.second, { posts: [[-0.26, -0.26]], hind: 0.16 });
    p.add(box(1.5, 0.05, 0.16), c.stripe, { r: 0.4, at: M(0, 0.975, -1.94, 0.12) }); p.both(() => box(0.04, 0.05, 0.1), BLACK, { at: M(0.55, 0.945, -1.93) }); // small lip on the boot
    p.add(box(1.6, 0.27, 0.03), BLACK, { r: 0.6, at: M(0, 0.70, 1.985) }); for (const x of [-0.33, -0.11, 0.11, 0.33]) p.add(box(0.19, 0.03, 0.02), "#3b424b", { r: 0.4, at: M(x, 0.70, 2.004) }); // grille and square lamps
    for (const e of [1, -1]) { for (const x of [0.52, 0.70]) p.add(box(0.155, 0.17, 0.02), LAMP, { em: 1.1, r: 0.2, at: M(e * x, 0.70, 2.0), snow: 0.2 }); p.add(box(0.06, 0.12, 0.05), "#ffb54a", { em: -0.3, r: 0.3, at: M(e * 0.80, 0.68, 1.97), snow: 0.2 }); }
    p.add(box(1.02, 0.045, 0.05), BLACK, { at: M(0, 0.93, 1.90) }); for (const x of [-0.39, -0.13, 0.13, 0.39]) { p.add(box(0.2, 0.15, 0.09), BLACK, { r: 0.5, at: M(x, 1.0, 1.91) }); p.add(box(0.165, 0.115, 0.012), LAMP, { em: 1.3, r: 0.15, at: M(x, 1.0, 1.96), snow: 0.15 }); } // four square long lamps on the bonnet edge
    bumper(p, 1, 2.1, 0.34, 0.53, 0.87, c.stripe); bumper(p, -1, 2.14, 0.38, 0.60, 0.87, c.stripe); p.add(box(1.3, 0.1, 0.1), BLACK, { r: 0.8, at: M(0, 0.29, 1.98) }); p.add(box(1.2, 0.12, 0.16), BLACK, { r: 0.8, at: M(0, 0.31, -2.0) });
    p.add(box(1.46, 0.23, 0.03), BLACK, { r: 0.5, at: M(0, 0.765, -2.05) }); for (const e of [1, -1]) { p.add(box(0.26, 0.17, 0.03), RED, { em: -1, r: 0.3, at: M(e * 0.56, 0.765, -2.062), snow: 0.2 }); p.add(box(0.06, 0.17, 0.03), "#ffb54a", { em: -0.4, r: 0.3, at: M(e * 0.735, 0.765, -2.062), snow: 0.2 }); }
    doors(p, [0.70, -0.26, -0.98], 0.838, 0.36, 0.84); mirrors(p, c.second, 0.88, 0.99, 0.50); flaps(p, c); sill(p); pipe(p, 0.5, 0.31, -2.06); aerial(p, 0.3, 1.41, -0.7);
    p.add(box(0.44, 0.075, 0.34), BLACK, { r: 0.6, at: M(0, 1.45, -0.12, 0.08) }); // roof vent
    for (const x of [-0.42, 0.42]) p.add(box(0.11, 0.012, 1.0), c.stripe, { r: 0.4, at: M(x, 0.932, 1.32, 0.03) });
    return { side: 0.8385, y: 0, bonnet: [0.958, 0.95, 0.932, 1.52], plateY: 0.49, plateZ: -2.146, tail: null };
  },
  /** Coupe: low nose, humps over the wheels, glass that falls all the way to a short tail. */
  vindra(p, c) {
    hull(p, [[-2.06, 0.70, 0.46, 0.80, 0.79], [-1.96, 0.79, 0.36, 0.86, 0.83], [-1.62, 0.825, 0.28, 0.87, 0.82], [-1.24, 0.83, 0.23, 0.86, 0.81], [-0.62, 0.815, 0.19, 0.76, 0.77], [0.1, 0.80, 0.17, 0.71, 0.74], [0.72, 0.815, 0.18, 0.74, 0.70], [1.27, 0.825, 0.21, 0.835, 0.66], [1.66, 0.80, 0.24, 0.66, 0.58], [1.95, 0.72, 0.27, 0.50, 0.49], [2.06, 0.60, 0.32, 0.43, 0.43]], c, { flare: 0.09, crease: 0.7 });
    cabin(p, [[0.70, 0.70, -1.90, 0.70], [1.095, -0.10, -1.06, 0.545], [1.145, -0.22, -0.92, 0.49], [1.158, -0.4, -0.75, 0.32]], c.second, { posts: [[-0.60, -0.62]], hind: 0.42, bow: 0.09, t0: 0.16 });
    p.both(() => loft([0.66, 0.70].map((x) => [[x, 0.84, -1.72], [x, 0.98, -1.86], [x, 1.02, -2.12], [x, 0.95, -2.14], [x, 0.82, -2.02]])), c.paint, { r: 0.35 }); p.add(loft([-0.72, 0.72].map((x) => [[x, 0.985, -1.84], [x, 1.03, -2.0], [x, 1.045, -2.15], [x, 1.02, -2.15], [x, 0.98, -1.98]])), c.stripe, { r: 0.35 }); // low tail wing
    p.both(() => loft([[0.40, 1.985], [0.56, 1.90], [0.70, 1.76]].map(([x, z], i) => [[x, 0.49 + i * 0.03, z], [x, 0.545 + i * 0.045, z - 0.05], [x, 0.545 + i * 0.045, z - 0.14], [x, 0.47 + i * 0.03, z - 0.14]])), LAMP, { em: 1.1, r: 0.15, snow: 0.2 }); // slanted lamps
    for (const x of [-0.17, 0.17]) lamp(p, x, 0.50, 2.09, 0.085);
    bumper(p, 1, 2.1, 0.19, 0.33, 0.86, BLACK, { r: 0.7 }); p.add(box(1.0, 0.09, 0.05), BLACK, { r: 0.8, at: M(0, 0.39, 2.055) }); bumper(p, -1, 2.13, 0.40, 0.60, 0.85, c.paint, { r: 0.3, m: 0.2 });
    p.add(box(1.28, 0.10, 0.03), BLACK, { r: 0.5, at: M(0, 0.71, -2.07) }); p.add(box(1.22, 0.035, 0.03), RED, { em: -1.1, r: 0.3, at: M(0, 0.725, -2.082), snow: 0.2 }); // one long light at the back
    p.add(box(1.1, 0.17, 0.2), BLACK, { r: 0.8, at: M(0, 0.32, -2.0, 0.35) }); for (const x of [-0.36, -0.12, 0.12, 0.36]) p.add(box(0.03, 0.18, 0.26), BLACK, { r: 0.8, at: M(x, 0.30, -2.02, 0.35) }); for (const x of [-0.09, 0.09]) pipe(p, x, 0.36, -2.06);
    p.both(() => box(0.03, 0.15, 0.34), BLACK, { r: 0.7, at: M(0.822, 0.60, -0.68, 0, 0.05) }); // air for the engine
    for (const z of [-1.16, -1.32, -1.48]) p.add(box(0.8, 0.02, 0.07), BLACK, { r: 0.6, at: M(0, 1.09 - (-1.06 - z) * 0.47 + 0.012, z, -0.44) }); // slats on the rear glass
    doors(p, [0.62, -0.46], 0.808, 0.30, 0.68); mirrors(p, c.second, 0.84, 0.80, 0.30); p.both(() => box(0.07, 0.07, 1.62), c.stripe, { r: 0.6, at: M(0.835, 0.21, 0.02) }); flaps(p, c); aerial(p, 0, 1.14, -0.75);
    for (const x of [-0.13, 0.13]) for (const [z0, y0, z1, y1] of [[0.80, 0.716, 1.27, 0.684], [1.27, 0.684, 1.66, 0.604]]) p.add(panel([[x - 0.06, y0, z0], [x + 0.06, y0, z0], [x + 0.06, y1, z1], [x - 0.06, y1, z1]], [0, 1, 0]), c.stripe, { r: 0.4 });
    return { side: 0.826, y: -0.115, z: 0.10, k: 0.86, plateY: 0.50, plateZ: -2.138 };
  },
  /** Wagon: one long roof to the very back, three side windows, rails with a case and a spare wheel on top. */
  langfar(p, c) {
    hull(p, [[-2.08, 0.79, 0.36, 0.87, 0.89], [-1.95, 0.82, 0.29, 0.89, 0.91], [-1.0, 0.825, 0.23, 0.885, 0.91], [0.6, 0.825, 0.22, 0.865, 0.90], [1.3, 0.81, 0.24, 0.81, 0.855], [1.8, 0.785, 0.28, 0.755, 0.79], [1.97, 0.74, 0.33, 0.71, 0.73], [2.02, 0.68, 0.39, 0.66, 0.675]], c, { flare: 0.085 });
    cabin(p, [[0.875, 0.86, -2.07, 0.765], [1.275, 0.22, -1.96, 0.665], [1.345, 0.10, -1.88, 0.61], [1.362, -0.15, -1.7, 0.42]], c.paint, { posts: [[-0.36, -0.36], [-1.12, -1.10]], hind: 0.18 });
    p.both(() => bar([0.52, 1.415, 0.02], [0.52, 1.415, -1.82], 0.02), STEEL, { m: 0.8, r: 0.3 }); for (const z of [-0.02, -0.62, -1.22, -1.78]) { p.add(box(1.08, 0.025, 0.05), STEEL, { m: 0.8, r: 0.3, at: M(0, 1.412, z) }); p.both(() => box(0.04, 0.07, 0.05), BLACK, { at: M(0.52, 1.375, z) }); }
    p.add(loft([-1.74, -1.68, -0.88, -0.82].map((z, i) => { const k = i % 3 ? 0 : 0.03; return [[-0.44 + k, 1.43, z], [-0.44 + k, 1.53 - k, z], [-0.38 + k, 1.56 - k, z], [0.0, 1.56 - k, z], [0.05, 1.53 - k, z], [0.05, 1.43, z]]; })), c.second === c.paint ? c.stripe : c.second, { r: 0.5 }); // case
    p.add(new THREE.TorusGeometry(0.19, 0.068, 8, 18), "#121316", { r: 0.95, at: M(0.27, 1.49, -1.3, Math.PI / 2) }); p.add(cyl(0.14, 0.14, 0.08, 14), c.rim, { m: 0.3, r: 0.35, at: M(0.27, 1.49, -1.3) }); // spare
    p.add(box(0.84, 0.15, 0.04), BLACK, { r: 0.6, at: M(0, 0.60, 2.02) }); p.both(() => loft([[0.44, 2.062], [0.70, 2.03], [0.775, 1.93]].map(([x, z]) => [[x, 0.54, z], [x, 0.665, z - 0.02], [x, 0.665, z - 0.1], [x, 0.54, z - 0.1]])), LAMP, { em: 1, r: 0.2, snow: 0.2 });
    p.add(box(0.98, 0.04, 0.04), BLACK, { at: M(0, 0.725, 2.0) }); for (const x of [-0.33, 0, 0.33]) lamp(p, x, 0.835, 2.0, 0.115);
    bumper(p, 1, 2.1, 0.33, 0.50, 0.86, c.stripe); bumper(p, -1, 2.14, 0.38, 0.59, 0.87, c.stripe); p.add(box(1.2, 0.1, 0.1), BLACK, { r: 0.8, at: M(0, 0.29, 1.97) }); p.add(box(1.2, 0.12, 0.16), BLACK, { r: 0.8, at: M(0, 0.31, -2.0) });
    p.both(() => box(0.11, 0.46, 0.05), RED, { em: -1, r: 0.3, at: M(0.70, 0.86, -2.085, -0.04), snow: 0.2 }); p.add(box(1.24, 0.16, 0.03), BLACK, { r: 0.5, at: M(0, 0.78, -2.085) }); p.add(box(1.2, 0.045, 0.2), c.stripe, { r: 0.4, at: M(0, 1.33, -2.02, 0.1) });
    p.both(() => box(0.012, 0.06, 1.55), c.stripe, { r: 0.4, at: M(0.829, 0.795, 0.02) });
    doors(p, [0.72, -0.36, -0.86], 0.833, 0.35, 0.82); mirrors(p, c.paint, 0.88, 0.96, 0.52); flaps(p, c); sill(p); pipe(p, -0.5, 0.31, -2.055); aerial(p, -0.3, 1.34, -0.2);
    return { side: 0.835, y: -0.05, k: 0.84, bonnet: [0.928, 0.96, 0.868, 1.5], plateY: 0.485, plateZ: -2.146, tail: [0.78, -2.104] };
  },
  /** Buggy: a slim open tub in a cage of tubes, wheels outside, engine in the open at the back. */
  skarv(p, c) {
    const cage = c.second === c.paint ? BLACK : c.second, tube = (a, b, r, col = cage) => p.both(() => bar(a, b, r), col, { m: 0.3, r: 0.4, snow: 0.8 });
    p.add(loft([[-1.42, 0.36, 0.34, 0.66], [-1.0, 0.50, 0.26, 0.76], [-0.4, 0.58, 0.22, 0.74], [0.35, 0.57, 0.22, 0.72], [0.9, 0.47, 0.24, 0.80], [1.45, 0.36, 0.30, 0.72], [1.85, 0.25, 0.38, 0.60], [1.98, 0.17, 0.44, 0.53]].map(([z, w, b, t]) => { const h = [[0, b], [w * 0.8, b], [w, b + 0.09], [w, t - 0.12], [w * 0.86, t - 0.01], [w * 0.5, t + 0.02], [0, t + 0.03]]; return [...h.map(([x, y]) => [x, y, z]), ...h.slice(1, -1).reverse().map(([x, y]) => [-x, y, z])]; })), c.paint, { m: 0.28, r: 0.24, crease: 0.5 });
    p.add(box(0.90, 0.03, 1.02), "#0b0d10", { r: 1, at: M(0, 0.765, -0.16), snow: 0.4 }); // the open top
    for (const e of [1, -1]) { p.add(box(0.34, 0.50, 0.12), BLACK, { r: 0.8, at: M(e * 0.23, 0.93, -0.55, -0.16) }); p.add(box(0.2, 0.15, 0.1), c.stripe, { r: 0.8, at: M(e * 0.23, 1.20, -0.61, -0.16) }); }
    p.add(new THREE.SphereGeometry(0.135, 14, 10), c.stripe, { r: 0.25, at: M(0.23, 1.20, -0.43) }); p.add(box(0.2, 0.07, 0.04), "#0a0c10", { r: 0.1, m: 0.6, at: M(0.23, 1.21, -0.30) }); p.add(loft([[-0.58, 0.13, 0.98], [-0.42, 0.21, 1.06], [-0.32, 0.17, 0.98]].map(([z, w, y]) => [[0.23 - w, 0.78, z], [0.23 - w * 0.8, y, z], [0.23 + w * 0.8, y, z], [0.23 + w, 0.78, z]])), "#e9e4d8", { r: 0.9 }); // driver
    p.add(new THREE.TorusGeometry(0.13, 0.016, 5, 14), BLACK, { at: M(0.23, 0.95, 0.02, 0.4) }); p.add(panel([[-0.40, 0.78, 0.66], [0.40, 0.78, 0.66], [0.34, 0.98, 0.50], [-0.34, 0.98, 0.50]], [0, 1, 1]), GLASS, GL);
    // cage
    tube([0.55, 0.74, 0.62], [0.47, 1.36, 0.06], 0.03); tube([0.47, 1.36, 0.06], [0.47, 1.40, -0.72], 0.03); tube([0.47, 1.40, -0.72], [0.56, 0.72, -0.86], 0.03); tube([0.47, 1.40, -0.72], [0.40, 0.78, -1.80], 0.028); tube([0.52, 0.92, 0.46], [0.53, 0.98, -0.80], 0.022); tube([0.47, 1.38, -0.34], [0.55, 0.76, 0.02], 0.018);
    for (const [y, z] of [[1.36, 0.06], [1.40, -0.72], [1.39, -0.34]]) p.add(box(0.96, 0.05, 0.05), cage, { r: 0.4, at: M(0, y, z) }); p.add(box(0.80, 0.02, 0.62), c.paint, { r: 0.4, at: M(0, 1.425, -0.34, 0.05) }); p.add(box(0.92, 0.42, 0.02), "#0d0f12", { r: 0.9, at: M(0, 1.0, -0.80, 0.08) });
    for (const x of [-0.33, -0.11, 0.11, 0.33]) lamp(p, x, 1.455, 0.10, 0.085, 1.3); for (const e of [1, -1]) lamp(p, e * 0.27, 0.80, 1.52, 0.10, 1);
    // engine and pipes
    p.add(box(0.46, 0.30, 0.50), STEEL, { m: 0.7, r: 0.45, at: M(0, 0.72, -1.42) }); p.add(cyl(0.15, 0.15, 0.10, 16), c.stripe, { r: 0.5, at: M(0, 0.95, -1.34) }); p.add(cyl(0.20, 0.20, 0.03, 16), BLACK, { at: M(0, 1.01, -1.34) }); p.both(() => cyl(0.07, 0.07, 0.34, 10), "#5b626b", { m: 0.7, r: 0.5, at: M(0.25, 0.82, -1.42, Math.PI / 2, 0, 0.3) });
    p.both(() => bar([0.16, 0.62, -1.6], [0.16, 1.02, -2.06], 0.042, 10), "#9a9da3", { m: 1, r: 0.25 });
    // arms, dampers, small guards over the wheels
    for (const z of [AXLE.rear, AXLE.front]) { const x = z > 0 ? 0.36 : 0.40; tube([x, 0.36, z + 0.22], [0.70, 0.335, z], 0.024, BLACK); tube([x, 0.36, z - 0.22], [0.70, 0.335, z], 0.024, BLACK); tube([x, 0.62, z], [0.70, 0.40, z], 0.022, BLACK); p.both(() => bar([0.42, z > 0 ? 0.78 : 0.88, z - 0.1], [0.62, 0.42, z], 0.045, 10), c.stripe, { r: 0.4 });
      p.both(() => loft([-0.42, -0.3, -0.15, 0, 0.15, 0.3].map((d) => { const y = 0.385 + Math.sqrt(0.46 ** 2 - (d * 0.95) ** 2); return [[0.66, y, z + d], [0.66, y + 0.03, z + d], [0.915, y + 0.02, z + d], [0.915, y - 0.012, z + d]]; })), c.paint, { m: 0.28, r: 0.3 }); }
    // side bars with a number board, bumpers of tube: the car is as wide and as long as the others
    tube([0.50, 0.30, 0.74], [0.87, 0.33, 0.56], 0.035); tube([0.87, 0.33, 0.56], [0.87, 0.33, -0.56], 0.04); tube([0.87, 0.33, -0.56], [0.50, 0.30, -0.80], 0.035); tube([0.87, 0.33, 0.30], [0.56, 0.50, 0.30], 0.022); tube([0.87, 0.33, -0.30], [0.56, 0.50, -0.30], 0.022);
    p.both(() => box(0.03, 0.46, 0.66), c.paint, { r: 0.35, m: 0.1, at: M(0.815, 0.60, -0.20) }); p.both(() => box(0.24, 0.03, 0.05), BLACK, { at: M(0.70, 0.66, -0.2) });
    for (const [s, zt, y, x0] of [[1, 2.06, 0.42, 0.20], [-1, 2.10, 0.50, 0.32]]) { p.add(bar([-0.66, y, s * zt], [0.66, y, s * zt], 0.035), c.stripe, { r: 0.4 }); p.add(bar([-0.40, y + 0.22, s * (zt - 0.03)], [0.40, y + 0.22, s * (zt - 0.03)], 0.028), c.stripe, { r: 0.4 }); tube([0.66, y, s * zt], [0.86, y, s * (zt - 0.26)], 0.032, c.stripe); tube([0.40, y + 0.22, s * (zt - 0.03)], [0.66, y, s * zt], 0.026, c.stripe); tube([0.50, y, s * zt], [x0, y + 0.02, s * 1.42], 0.03, BLACK); }
    p.add(box(0.56, 0.17, 0.02), BLACK, { r: 0.5, at: M(0, 0.62, -2.11) }); p.both(() => box(0.12, 0.10, 0.03), RED, { em: -1.1, r: 0.3, at: M(0.36, 0.62, -2.115), snow: 0.2 }); aerial(p, 0.42, 1.35, -0.72);
    p.add(panel([[-0.05, 0.835, 0.95], [0.05, 0.835, 0.95], [0.05, 0.665, 1.80], [-0.05, 0.665, 1.80]], [0, 1, 0]), c.stripe, { r: 0.4 });
    return { side: 0.833, y: 0.02, z: 0.20, k: 0.92, name: false, plateY: 0.62, plateZ: -2.122, plateK: 0.8, big: 0.385 };
  },
  /** Pickup: stands high, short cab in the middle, an open bed with a spare wheel and a lamp bar. */
  bjarg(p, c) {
    hull(p, [[-2.09, 0.80, 0.50, 0.93, 0.70], [-2.0, 0.83, 0.42, 0.95, 0.70], [-0.72, 0.83, 0.36, 0.95, 0.70], [-0.70, 0.83, 0.36, 0.95, 0.96], [0.7, 0.83, 0.34, 0.95, 0.99], [1.3, 0.825, 0.36, 0.94, 0.985], [1.86, 0.81, 0.42, 0.91, 0.94], [1.98, 0.78, 0.48, 0.86, 0.88]], c, { flare: 0.085, arch: 0.465, crease: 0.35, steps: [-0.72, -0.70] });
    // bed: dark floor and inside walls between the sides
    p.add(box(1.36, 0.03, 1.30), "#0f1216", { r: 1, at: M(0, 0.80, -1.38), snow: 0.8 }); p.both(() => box(0.10, 0.20, 1.38), c.paint, { m: 0.2, r: 0.3, at: M(0.745, 0.91, -1.39) }); p.add(box(1.58, 0.40, 0.08), c.paint, { m: 0.2, r: 0.3, at: M(0, 0.815, -2.056) }); p.both(() => box(0.15, 0.03, 1.40), BLACK, { r: 0.6, at: M(0.755, 1.02, -1.39) }); p.add(box(1.50, 0.03, 0.10), BLACK, { r: 0.6, at: M(0, 1.02, -2.04) });
    cabin(p, [[0.955, 0.76, -0.72, 0.775], [1.40, 0.30, -0.64, 0.675], [1.475, 0.20, -0.56, 0.62], [1.49, 0.0, -0.4, 0.42]], c.second, { hind: 0.14 });
    p.both(() => bar([0.62, 1.0, -0.86], [0.56, 1.46, -0.86], 0.036), BLACK, { r: 0.4 }); p.both(() => bar([0.56, 1.46, -0.86], [0.66, 1.0, -1.62], 0.032), BLACK, { r: 0.4 }); p.add(bar([-0.56, 1.46, -0.86], [0.56, 1.46, -0.86], 0.036), BLACK, { r: 0.4 });
    for (const x of [-0.42, -0.14, 0.14, 0.42]) lamp(p, x, 1.56, 0.06, 0.085, 1.3); p.add(box(1.04, 0.03, 0.05), BLACK, { r: 0.6, at: M(0, 1.485, 0.02) });
    p.add(new THREE.TorusGeometry(0.25, 0.092, 8, 20), "#121316", { r: 0.95, at: M(0.24, 1.06, -1.30, 0.5, 0.2) }); p.add(cyl(0.19, 0.19, 0.12, 16), c.rim, { m: 0.3, r: 0.35, at: M(0.24, 1.06, -1.30, 0.5 + Math.PI / 2, 0.2) });
    p.add(box(0.46, 0.34, 0.56), "#a87a4a", { r: 0.9, at: M(-0.36, 0.98, -1.28, 0, 0.12) }); for (const z of [-1.46, -1.10]) p.add(box(0.49, 0.36, 0.05), "#7c5632", { r: 0.9, at: M(-0.36, 0.98, z, 0, 0.12) }); p.add(cyl(0.12, 0.12, 0.34, 12), c.stripe, { r: 0.5, at: M(-0.44, 0.98, -1.80) }); p.add(cyl(0.12, 0.12, 0.34, 12), STEEL, { m: 0.5, r: 0.4, at: M(-0.14, 0.98, -1.82) });
    p.add(box(1.52, 0.24, 0.05), BLACK, { r: 0.6, at: M(0, 0.72, 1.98) }); p.add(box(0.74, 0.05, 0.03), c.stripe, { r: 0.4, at: M(0, 0.72, 2.01) }); p.both(() => cyl(0.10, 0.10, 0.04, 18), LAMP, { em: 1, r: 0.2, at: M(0.59, 0.72, 2.0, Math.PI / 2), snow: 0.2 });
    bumper(p, 1, 2.1, 0.40, 0.58, 0.87, BLACK, { r: 0.7 }); p.both(() => bar([0.40, 0.44, 2.09], [0.40, 0.92, 2.05], 0.03), BLACK, { r: 0.5 }); p.add(bar([-0.40, 0.92, 2.05], [0.40, 0.92, 2.05], 0.03), BLACK, { r: 0.5 }); p.add(cyl(0.06, 0.06, 0.34, 12), STEEL, { m: 0.8, r: 0.4, at: M(0, 0.50, 2.09, 0, 0, Math.PI / 2) });
    bumper(p, -1, 2.14, 0.46, 0.64, 0.87, BLACK, { r: 0.7 }); p.both(() => box(0.11, 0.22, 0.04), RED, { em: -1, r: 0.3, at: M(0.73, 0.84, -2.095), snow: 0.2 }); p.add(box(1.4, 0.05, 1.5), BLACK, { r: 0.9, at: M(0, 0.36, 0.0) });
    p.add(bar([-0.72, 0.95, 0.70], [-0.70, 1.44, 0.26], 0.035), BLACK, { r: 0.6 }); p.add(box(0.10, 0.12, 0.12), BLACK, { r: 0.6, at: M(-0.70, 1.48, 0.26) }); // air intake up the post
    p.both(() => box(0.10, 0.05, 1.45), BLACK, { r: 0.7, at: M(0.87, 0.36, 0.02) }); doors(p, [0.66, -0.62], 0.838, 0.44, 0.88); mirrors(p, c.second, 0.88, 1.06, 0.52); p.both(() => box(0.30, 0.34, 0.02), c.stripe, { r: 0.8, at: M(0.75, 0.32, -1.76, 0.12) }); aerial(p, 0.4, 1.46, -0.5);
    p.add(loft([[1.55, 0.16, 0.05], [1.48, 0.22, 0.08], [0.95, 0.20, 0.035]].map(([z, w, h]) => [[-w, 0.96, z], [-w * 0.86, 0.985 + h, z], [w * 0.86, 0.985 + h, z], [w, 0.96, z]])), BLACK, { r: 0.6 });
    return { side: 0.8385, y: 0.09, k: 0.94, plateY: 0.55, plateZ: -2.146, tail: [0.87, -2.099], big: 0.39 };
  },
};
export const BODY_KEYS = Object.keys(BODY);
const marksOf = {};
/** For makeCarModel({ ...livery, shape: shapeOf(livery.car) }); undefined for the starter, which is car.js' own body. */
export const shapeOf = (key) => BODY[key] && ((tools, livery) => { const p = new Parts(); marksOf[key] = BODY[key](p, livery); return p.build(); });
/** Number, name and plate at the places this body has room for (the sheet is the one of textures.js decals). */
export function stickers(k) {
  const l = [], q = (pts, u0, v0, u1, v1) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([...pts[0], ...pts[1], ...pts[2], ...pts[0], ...pts[2], ...pts[3]], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2)); g.computeVertexNormals(); l.push(g); };
  const s = k.k ?? 1, P = k.plateK ?? 1, back = (y, z, w, h, ...uv) => q([[w, y - h, z], [-w, y - h, z], [-w, y + h, z], [w, y + h, z]], ...uv); back(k.plateY, k.plateZ, 0.235 * P, 0.06 * P, 0.5, 0.75, 1, 1); if (k.tail) back(k.tail[0], k.tail[1], 0.25, 0.043, 0.02, 0.34, 0.98, 0.49);
  for (const e of [1, -1]) { const x = e * k.side, f = (z0, z1, y0, y1) => (e > 0 ? [[x, y0, z1], [x, y0, z0], [x - 0.004, y1, z0], [x - 0.004, y1, z1]] : [[x, y0, z0], [x, y0, z1], [x + 0.004, y1, z1], [x + 0.004, y1, z0]]), z = -0.40 + (k.z ?? 0), y = 0.58 + k.y; q(f(z - 0.22 * s, z + 0.22 * s, y - 0.22 * s, y + 0.22 * s), 0, 0.5, 0.5, 1); if (k.name !== false) q(f(-0.1, 0.62, y - 0.08, y + 0.05), 0.05, 0.17, 0.95, 0.34); }
  if (k.bonnet) { const [y0, z0, y1, z1] = k.bonnet, w = 0.27; q([[-w, y1, z1], [w, y1, z1], [w, y0, z0], [-w, y0, z0]], 0, 0.5, 0.5, 1); }
  return mergeGeometries(l);
}
/** The whole car for a livery (liveryOf(garage), or any livery of car.js): the body, its stickers in the right places and its own
 *  wheel size. Use it instead of makeCarModel; without `car` in the livery it is exactly makeCarModel. */
export function carModel(livery, opts = {}) {
  const shape = shapeOf(livery.car); if (!shape) return makeCarModel(livery, opts);
  const m = makeCarModel({ ...livery, shape }, opts), k = marksOf[livery.car], sheet = m.body.children[1], own = sheet && stickers(k); if (sheet) sheet.geometry = own;
  if (k.big) { const f = k.big / AXLE.r, lift = k.big - AXLE.r, pose = m.pose; for (const w of m.wheels) { w.w.scale.set(1.08, f, f); w.piv.position.y = k.big; } m.pose = function (st, dt) { pose.call(this, st, dt); for (const w of this.wheels) w.piv.position.y += lift; }; }
  if (livery.car === "vindra") m.beam.position.y = 0.55;
  const free = m.free; if (free) m.free = function () { own?.dispose(); free.call(this); };
  return m;
}
