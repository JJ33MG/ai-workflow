// The island's height field and its natural blocks, without any three.js or DOM (so it can be checked in node).
// Island space: +z is the beach that faces the way you sailed in. One block = one metre; block (x, y, z) fills
// x-0.5..x+0.5, y-0.5..y-0.5+h, z-0.5..z+0.5 (h = 1 for a full block, 0.5 for a half block, 0.64 for the beach rim).
// Column tops move in half steps, and neighbouring columns differ by at most half a block, so the hill is a smooth
// voxel slope you can walk up without jumping (chapter 3), not a set of terraces.

export const ISLE_HALF = 32; // the seabed map covers ±32 blocks around the centre

// ---- small deterministic noise ----
export function hash(x, z) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
export function vnoise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

const RX = 21, RZ = 15.5;
export const LAGOON = { x: 16.5, z: 4.5, r: 5.4 };   // a shallow cove in the east: safe water, fish, no shark
export const POOL = { x: 6, z: -7, r: 1.6, y: 0 };    // fresh water under a little waterfall on the hill's flank
export const CAMP = { x: -4, z: 9 };                  // the survivors' burnt-out fire on the beach you land on
export const LANDING = { x: -2, z: 17.5 };            // where the raft lies beached (in the shallows)

function shapeD(x, z) {
  const a = Math.atan2(z, x);
  const d = Math.hypot(x / RX, z / RZ);
  return d * (1 + 0.08 * Math.sin(a * 3 + 0.7) + 0.05 * Math.sin(a * 5 + 2.1) + (vnoise(x * 0.17 + 5, z * 0.17 - 3) - 0.5) * 0.18);
}
const lagoonD = (x, z) => Math.hypot(x - LAGOON.x, (z - LAGOON.z) * 1.15) / (LAGOON.r * (0.9 + 0.25 * vnoise(x * 0.4 + 3, z * 0.4)));
// raw elevation (metres above the sea); below zero is the seabed
export function elev(x0, z0) {
  const d = shapeD(x0, z0);
  const x = x0 + 1.5 * Math.sin(z0 * 0.31 + 1.3), z = z0 + 1.4 * Math.cos(x0 * 0.29 - 0.4);
  let e;
  if (d >= 1) e = -(d - 1) * 7.5;
  else {
    const rough = 0.88 + 0.24 * vnoise(x * 0.23 + 11, z * 0.23 - 4);
    const hill = 7.6 * rough * Math.exp(-((x + 3) ** 2 + (z + 5) ** 2) / (2 * 5.4 ** 2))
      + 2.3 * Math.exp(-((x - 6) ** 2 + (z + 2) ** 2) / (2 * 3.6 ** 2))
      + 1.2 * Math.exp(-((x + 12) ** 2 + (z + 1) ** 2) / (2 * 2.8 ** 2));
    e = (1 - d) * 2.4 + hill + (vnoise(x * 0.3, z * 0.3) - 0.5) * 1.0 * (1 - d) * (1 - d);
  }
  const ld = lagoonD(x0, z0);
  if (ld < 1) e = Math.min(e, -0.55 - 1.0 * (1 - ld));
  else if (ld < 1.45) e = Math.min(e, 0.2 + (ld - 1) * 3.2);
  return e;
}

// ---- column tops (natural, before anybody digs or builds) ----
const ck = (x, z) => `${x},${z}`;
export const colH = new Map(); // "x,z" -> top height
for (let x = -ISLE_HALF; x < ISLE_HALF; x++) for (let z = -ISLE_HALF; z < ISLE_HALF; z++) {
  const e = elev(x, z);
  if (e > 0.06) colH.set(ck(x, z), e < 0.35 ? 0.14 : Math.max(0.5, Math.round(e * 2) / 2));
}
// limit the slope: a column is at most half a block above its lowest neighbour (water counts as 0)
for (let it = 0; it < 60; it++) {
  let changed = false;
  for (const [k, h] of colH) {
    if (h < 0.5) continue;
    const [x, z] = k.split(",").map(Number);
    let m = Infinity;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) m = Math.min(m, colH.get(ck(x + a, z + b)) ?? 0);
    const cap = Math.floor((m + 0.5) * 2 + 1e-6) / 2;
    if (h > cap + 1e-6) { colH.set(k, Math.max(0.5, cap)); changed = true; }
  }
  if (!changed) break;
}
// the pool: a basin with a rim, and a rocky ledge behind it the waterfall comes down from
const poolH = colH.get(ck(POOL.x, POOL.z)) ?? 3;
POOL.y = poolH - 0.32;
export const CLIFF = { x0: POOL.x - POOL.r - 2.6, x1: POOL.x - POOL.r - 0.6, z0: POOL.z - 2.2, z1: POOL.z + 2.2, top: poolH + 3 };
const poolCells = new Set(), rimCells = new Set(), cliffCells = new Set();
for (let x = POOL.x - 5; x <= POOL.x + 5; x++) for (let z = POOL.z - 5; z <= POOL.z + 5; z++) {
  const d = Math.hypot(x - POOL.x, z - POOL.z), k = ck(x, z);
  if (!colH.has(k)) continue;
  if (d <= POOL.r + 0.25) { colH.set(k, poolH - 1); poolCells.add(k); }
  else if (d <= POOL.r + 1.6) { colH.set(k, Math.max(colH.get(k), poolH)); rimCells.add(k); }
}
for (let x = Math.ceil(CLIFF.x0); x <= Math.floor(CLIFF.x1); x++) for (let z = Math.ceil(CLIFF.z0); z <= Math.floor(CLIFF.z1); z++) {
  const k = ck(x, z); if (!colH.has(k)) continue;
  const edge = Math.abs(z - POOL.z) > 1.6 ? 1 : 0; // the ledge is lower at its ends
  colH.set(k, Math.max(colH.get(k), CLIFF.top - edge)); cliffCells.add(k);
}
CLIFF.face = Math.floor(CLIFF.x1) + 0.5; // the east face, where the water falls
// the pool's rim slopes gently down to the hill around it (half a block per block), so you can walk up to the water
for (let it = 0; it < 8; it++) for (let x = POOL.x - 8; x <= POOL.x + 8; x++) for (let z = POOL.z - 8; z <= POOL.z + 8; z++) {
  const k = ck(x, z);
  if (!colH.has(k) || poolCells.has(k) || cliffCells.has(k) || rimCells.has(k)) continue;
  let m = -Infinity;
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const kk = ck(x + a, z + b); if (!cliffCells.has(kk) && !poolCells.has(kk) && colH.has(kk)) m = Math.max(m, colH.get(kk)); }
  if (m - 0.5 > colH.get(k)) colH.set(k, m - 0.5);
}
export const isPool = (x, z) => poolCells.has(ck(Math.round(x), Math.round(z)));

// the summit: where the antenna must stand
export const SUMMIT = { x: 0, z: 0, h: 0 };
for (const [k, h] of colH) if (h > SUMMIT.h && !cliffCells.has(k)) { const [x, z] = k.split(",").map(Number); Object.assign(SUMMIT, { x, z, h }); }

// ---- block types ----
export function colTopType(x, z) {
  const k = ck(x, z), h = colH.get(k);
  if (h === undefined) return null;
  if (cliffCells.has(k)) return "rock";
  if (poolCells.has(k)) return "rock";
  if (rimCells.has(k)) return vnoise(x * 0.9, z * 0.9) > 0.45 ? "clay" : "grass";
  if (h <= 1.0) return lagoonD(x, z) < 1.7 && vnoise(x * 0.6 + 4, z * 0.6) > 0.62 ? "clay" : "sand";
  if (h >= SUMMIT.h - 2.5 && vnoise(x * 0.5 + 9, z * 0.5) > 0.6) return "rock";
  return "grass";
}
// every natural block: cb(x, y, z, type, h)
export function forEachNatural(cb) {
  for (const [k, H] of colH) {
    const [x, z] = k.split(",").map(Number);
    const top = colTopType(x, z), cliff = cliffCells.has(k), grassy = top === "grass" || top === "rock" || top === "clay";
    if (H < 0.5) { cb(x, -1, z, "sand", 1); cb(x, 0, z, "sand", 0.64); continue; }
    const n = H - 0.5, half = Math.abs(n - Math.round(n)) > 0.25;
    const lastFull = half ? Math.floor(n) : Math.round(n);
    for (let y = -1; y <= lastFull; y++) {
      const isTop = !half && y === lastFull;
      let t = isTop ? top : cliff ? "rock" : grassy && y >= 1 ? (lastFull - y > 2 && vnoise(x * 0.6, y * 0.8 + z * 0.6) > 0.55 ? "rock" : "dirt") : "sand";
      if (!isTop && half && y === lastFull && top !== "sand") t = cliff || top === "rock" ? "rock" : "dirt";
      cb(x, y, z, t, 1);
    }
    if (half) cb(x, lastFull + 1, z, top, 0.5);
  }
}
export const islandLandAt = (lx, lz) => Math.abs(lx) < ISLE_HALF && Math.abs(lz) < ISLE_HALF && colH.has(ck(Math.round(lx), Math.round(lz)));
export const groundTop = (x, z) => colH.get(ck(Math.round(x), Math.round(z))) ?? 0;
// the stepped sand floor under the water (same steps as the water shader draws)
export function bedTop(x, z) {
  const rx = Math.round(x), rz = Math.round(z);
  if (Math.abs(rx) >= ISLE_HALF || Math.abs(rz) >= ISLE_HALF) return -20;
  return Math.floor(elev(rx, rz)) + 0.5;
}

// ---- where things grow (deterministic) ----
let seed = 7;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
export const reseed = (s) => { seed = Math.max(1, Math.floor(s)); };
const okSpot = (x, z, minH = 0.5, maxH = 99) => {
  const h = colH.get(ck(Math.round(x), Math.round(z)));
  if (h === undefined || h < minH || h > maxH) return false;
  if (Math.hypot(x - POOL.x, z - POOL.z) < POOL.r + 2.2) return false;
  if (x > CLIFF.x0 - 1 && x < CLIFF.x1 + 1 && z > CLIFF.z0 - 1 && z < CLIFF.z1 + 1) return false;
  if (Math.hypot(x - CAMP.x, z - CAMP.z) < 2.5) return false;
  return true;
};
// kind: palm | bush | rock | pebble | wildPotato | wildBanana | wreck
export const PROPS = [];
{
  let id = 0;
  const add = (kind, x, z, o = {}) => { PROPS.push({ id: id++, kind, x, z, ...o }); };
  for (const [x, z, h, lean] of [
    [-4, -5, 9, 0.35], [0, -9, 6, 0.5], [-10, 3, 10, 0.9], [-6, 8, 6, 1.1], [3, 9, 11, 1.2], [12, -3, 7, 1.0],
    [16, -6, 9, 0.8], [-16, -1, 6, 0.9], [-12, -8, 5, 0.6], [9, 1, 6, 0.5], [-1, 12, 5, 0.9], [-17, 5, 8, 1.1],
    [-9, -12, 7, 0.7], [10, 9, 6, 1.0], [-14, 9, 7, 1.0], [5, 4, 8, 0.6], [-7, 13, 6, 1.2], [18, -1, 7, 0.9],
  ]) if (okSpot(x, z)) add("palm", x, z, { h, lean });
  for (const [x, z, s] of [[-6, 0, 1.3], [2, -2, 1.1], [-1, 3, 1.2], [7, -2, 1.0], [-10, -4, 1.1], [3, -12, 1.0], [-3, -10, 1.2], [9, 5, 0.9],
    [-13, 1, 1.0], [-8, -8, 1.2], [1, -5, 1.0], [-5, 4, 0.9], [12, 0, 1.0], [-15, -4, 1.1], [4, 2, 0.9]]) if (okSpot(x, z, 1)) add("bush", x, z, { s });
  for (const [x, z, s, sink] of [[-19, 5, 1.8, 0.45], [-18, 7, 1.2, 0.5], [17, -8, 1.6, 0.45], [-2, -1, 1.0, 0.3], [11, -10, 1.3, 0.4], [-5, -14, 1.2, 0.4]])
    if (colH.has(ck(Math.round(x), Math.round(z)))) add("rock", x, z, { s, sink });
  // loose stones on the beach and the slopes, to pick up by hand
  for (const [x, z] of [[-3, 13], [1, 14], [4, 12], [-9, 11], [-12, 7], [8, 11], [13, 6], [14, -1], [-15, 3], [-11, -10], [6, -11], [-2, -6],
    [2, 6], [-7, -2], [11, -6], [-17, -3], [0, 10], [-5, 15]]) if (okSpot(x, z)) add("pebble", x + 0.15, z - 0.1);
  for (const [x, z] of [[-11, -2], [-7, 2], [2, -10]]) if (okSpot(x, z, 1)) add("wildPotato", x, z);
  for (const [x, z] of [[9, -8], [-6, -11]]) if (okSpot(x, z, 1)) add("wildBanana", x, z);
  add("wreck", 8.5, 12.5, { yaw: -0.35 });
}
