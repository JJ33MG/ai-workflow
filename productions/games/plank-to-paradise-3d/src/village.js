// The village (chapter 4), without three.js: the plots around the survivors' old fire and the block lists the
// buildings are made of. A block op is [x, y, z, type, h] (type 0 = clear a natural block). Ops never touch the
// player's own blocks (the caller checks `p`), so building can't wreck a camp that already stands there.
import { CAMP } from "./terrain.js";

export const FIRE = { x: CAMP.x, z: CAMP.z };                  // the village fire burns in the survivors' old fire ring
export const BENCHES = [[-6, 9], [-2, 9], [-4, 7], [-4, 11]];   // four log benches around it
export const CHEST_SPOT = { x: -6, z: 11 };
export const HUTS = {
  hut_lena: { x0: -10, z0: 7, door: [-7, 9], wall: "wood", who: "lena" },
  hut_omar: { x0: 5, z0: 6, door: [5, 8], wall: "wood", who: "omar" },
  hut_vos: { x0: -2, z0: 5, door: [-2, 7], wall: "stone", who: "vos" },
};
export const DOCK = { x0: 2, x1: 3, z0: 14, z1: 22 };
export const BUILDS = ["hut_lena", "hut_omar", "hut_vos", "chest", "dock", "fire"];
export const BUILD_COST = {
  hut_lena: { plank: 8, thatch: 4, stone: 2 }, hut_omar: { plank: 8, thatch: 4, stone: 2 }, hut_vos: { stone: 8, thatch: 4, plank: 4 },
  chest: { plank: 4, rope: 1 }, dock: { plank: 8, rope: 2 }, fire: { stone: 6, plank: 2 },
};
// where each building is (for walking villagers and the map)
export function buildSpot(id) {
  if (HUTS[id]) {
    const h = HUTS[id], [dx, dz] = h.door;
    const nx = dx === h.x0 ? -1 : dx === h.x0 + 3 ? 1 : 0, nz = nx ? 0 : dz === h.z0 ? -1 : 1;
    return { x: h.x0 + 1.5, z: h.z0 + 1.5, door: { x: dx + nx * 1.2, z: dz + nz * 1.2 } };
  }
  if (id === "dock") return { x: (DOCK.x0 + DOCK.x1) / 2, z: DOCK.z1 - 1 };
  if (id === "chest") return { ...CHEST_SPOT };
  return { ...FIRE };
}
// the highest block in a column: { y, c } or null
function topCell(cellAt, x, z, from = 40) { for (let y = from; y >= -1; y--) { const c = cellAt(x, y, z); if (c) return { y, c }; } return null; }

export function hutOps(id, cellAt) {
  const H = HUTS[id], ops = [];
  let maxTop = 0;
  const cols = [];
  for (let x = H.x0; x < H.x0 + 4; x++) for (let z = H.z0; z < H.z0 + 4; z++) {
    const tc = topCell(cellAt, x, z);
    const tp = tc ? tc.y - 0.5 + tc.c.h : -1;
    cols.push({ x, z, tc }); maxTop = Math.max(maxTop, tp);
  }
  const fy = Math.max(0, Math.ceil(maxTop - 0.5 - 1e-6));
  // 1 clear what nature left above the floor
  for (const { x, z } of cols) for (let y = fy + 1; y <= fy + 5; y++) { const c = cellAt(x, y, z); if (c && !c.p) ops.push([x, y, z, 0, 0]); }
  // 2 a stone foundation and a wooden floor
  for (const { x, z, tc } of cols) {
    const start = !tc ? -1 : tc.y > fy ? fy : tc.c.h >= 1 ? tc.y + 1 : tc.y;
    for (let y = Math.min(start, fy); y <= fy; y++) ops.push([x, y, z, y === fy ? "wood" : "stone", 1]);
  }
  // 3 walls, two blocks high, with a door toward the fire
  for (let y = fy + 1; y <= fy + 2; y++) for (const { x, z } of cols) {
    const edge = x === H.x0 || x === H.x0 + 3 || z === H.z0 || z === H.z0 + 3;
    if (!edge || (x === H.door[0] && z === H.door[1])) continue;
    ops.push([x, y, z, H.wall, 1]);
  }
  // 4 a thatch roof with a small peak
  for (const { x, z } of cols) ops.push([x, fy + 3, z, "thatch", 1]);
  for (let x = H.x0 + 1; x <= H.x0 + 2; x++) for (let z = H.z0 + 1; z <= H.z0 + 2; z++) ops.push([x, fy + 4, z, "thatch", 1]);
  return ops;
}
export function dockOps(cellAt) {
  const ops = [];
  for (let z = DOCK.z0; z <= DOCK.z1; z++) for (let x = DOCK.x0; x <= DOCK.x1; x++) {
    if (z % 2 === 0 && z > DOCK.z0 && !cellAt(x, -1, z)) ops.push([x, -1, z, "wood", 1]); // posts
    ops.push([x, 0, z, "wood", 1]);
  }
  return ops;
}
export function benchOps(cellAt) {
  const ops = [];
  for (const [x, z] of BENCHES) {
    const tc = topCell(cellAt, x, z);
    if (!tc) continue;
    if (tc.c.h < 1) ops.push([x, tc.y, z, "wood", 1]); else ops.push([x, tc.y + 1, z, "wood", 0.5]);
  }
  return ops;
}
