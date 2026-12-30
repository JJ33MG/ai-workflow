// Where a car ends and something solid begins. The car is its real outline (a box with a heading), everything it can hit is
// a circle or a convex outline seen from above, and the canyon wall is a line along the road. Pure: runs in node too.
/** Half width and half length of the body, bumpers included (car.js: flares ±0.915, z -2.16 to 2.0). */
export const HW = 0.93, HL = 2.1;
const ROOF = 1.42, WHEEL = 0.9;
/** A car rolled over by `tum`: how wide it is then, and how far it must be lifted so nothing sinks into the ground. */
export function rolled(tum) {
  const c = Math.cos(tum), s = Math.sin(tum); let w = 0, low = 0;
  for (const [x, y] of [[HW, 0.3], [-HW, 0.3], [HW * 0.86, ROOF], [-HW * 0.86, ROOF], [WHEEL, 0], [-WHEEL, 0]]) { w = Math.max(w, Math.abs(x * c - y * s)); low = Math.min(low, x * s + y * c); }
  return { hw: Math.max(HW, w), lift: -low };
}
/** Points on the outline of a car: the corners first, then along the sides and the bumpers. Offsets [right, forward]. */
export const outline = (hw = HW, hl = HL) => [[hw, hl], [-hw, hl], [hw, -hl], [-hw, -hl], [hw, hl / 2], [-hw, hl / 2], [hw, 0], [-hw, 0], [hw, -hl / 2], [-hw, -hl / 2], [0, hl], [0, -hl]];

/** Overlap of a car box at (x, z, h) with a solid; null when they do not touch. The normal points from the solid to the car.
 *  o: { x, z, r } (circle) or { x, z, r, poly: [[x, z], ...], turn, side?: [nx, nz] } where `side` marks a link of a row
 *  (rail, straw bales): the way out is then always across the row, never along it
 *  (`end`: [nx, nz], the free end of a row, may be left that way too). */
export function overlap(x, z, h, hw, hl, o) {
  const dx = x - o.x, dz = z - o.z, R = o.r + hl + hw; if (dx * dx + dz * dz > R * R) return null;
  const s = Math.sin(h), c = Math.cos(h); // right = (c, -s), forward = (s, c)
  if (!o.poly) {
    const r = -(dx * c - dz * s), f = -(dx * s + dz * c), er = r - Math.max(-hw, Math.min(hw, r)), ef = f - Math.max(-hl, Math.min(hl, f)), d2 = er * er + ef * ef;
    if (d2 >= o.r * o.r) return null;
    let nr = 0, nf = 0, depth;
    if (d2 > 1e-9) { const d = Math.sqrt(d2); nr = -er / d; nf = -ef / d; depth = o.r - d; }
    else if (hw - Math.abs(r) < hl - Math.abs(f)) { nr = -Math.sign(r || 1); depth = hw - Math.abs(r) + o.r; }
    else { nf = -Math.sign(f || 1); depth = hl - Math.abs(f) + o.r; }
    return { nx: nr * c + nf * s, nz: -nr * s + nf * c, depth };
  }
  let best = null; const P = o.poly, n = P.length;
  const test = (nx, nz, reach) => { // how far the solid reaches along (nx, nz), against the nearest point of the car
    const depth = reach - (x * nx + z * nz - hw * Math.abs(nx * c - nz * s) - hl * Math.abs(nx * s + nz * c)); if (depth <= 0) return false;
    if ((!o.side || Math.abs(nx * o.side[0] + nz * o.side[1]) > 0.8 || (o.end && nx * o.end[0] + nz * o.end[1] > 0.8)) && (!best || depth < best.depth)) best = { nx, nz, depth }; return true;
  };
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], ex = b[0] - a[0], ez = b[1] - a[1], l = Math.hypot(ex, ez); if (l < 1e-6) continue; const nx = o.turn * ez / l, nz = -o.turn * ex / l; if (!test(nx, nz, a[0] * nx + a[1] * nz)) return null; }
  for (const [ax, az] of [[c, -s], [-c, s], [s, c], [-s, -c]]) { let reach = -1e9; for (const p of P) reach = Math.max(reach, p[0] * ax + p[1] * az); if (!test(ax, az, reach)) return null; }
  return best;
}
/** Outline round (x, z), turned by `a` like a mesh with rotation.y = a, scaled by k. */
export function shape(pts, x, z, a, k = 1) {
  const c = Math.cos(a), s = Math.sin(a), poly = pts.map(([px, pz]) => [x + k * (px * c + pz * s), z + k * (pz * c - px * s)]);
  let area = 0, r = 0; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; area += p[0] * q[1] - q[0] * p[1]; r = Math.max(r, Math.hypot(p[0] - x, p[1] - z)); });
  return { x, z, r, poly, turn: Math.sign(area) || 1 };
}
/** A box of half sizes w (x) and l (z). */
export const boxOut = (w, l) => [[-w, -l], [w, -l], [w, l], [-w, l]];
// outlines of the meshes just above the ground (tools/foot.mjs prints them)
export const ROCK_OUT = [[-1.187, -0.587], [-1.006, -0.9], [-0.443, -0.928], [0.391, -0.82], [0.806, -0.721], [0.966, -0.478], [0.974, -0.16], [0.968, 0.159], [0.883, 0.437], [0.716, 0.641], [0.431, 0.902], [0, 1.028], [-0.423, 0.887], [-0.79, 0.706], [-1.178, 0.194]];
export const BLOCK_OUT = [[-0.908, -0.201], [-0.277, -0.897], [0.636, -0.678], [0.908, 0.201], [0.277, 0.897], [-0.636, 0.678]];
