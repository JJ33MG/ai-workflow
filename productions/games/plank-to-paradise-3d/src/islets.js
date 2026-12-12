// The survivors' islets (chapter 4), without three.js: where they are, their ground and the sea floor around them.
// Island coordinates (the same as the chapter-3 map). Lena's and Omar's islets are low sand islets you can beach the
// raft on and walk around; Captain Vos stands on a steep rock in deep water (the shark's favourite spot).
// Column heights move in quarter blocks, so walking up an islet needs no jumping.

export const ISLETS = [
  { id: "lena", x: 120, z: -150, rx: 8.5, rz: 6.5, kind: "sand" },
  { id: "omar", x: -190, z: -45, rx: 8, rz: 6.5, kind: "sand" },
  { id: "vos", x: 150, z: 120, rx: 3.4, rz: 3.0, kind: "rock" },
];
export const ROCK_TOP = 2.5;

function shape(I, x, z) {
  const rx = Math.round(x), rz = Math.round(z);
  return Math.hypot((rx - I.x) / I.rx, (rz - I.z) / I.rz);
}
// the islet near (x, z), or null
export function isletNear(x, z, pad = 14) {
  for (const I of ISLETS) if (Math.abs(x - I.x) < I.rx + pad && Math.abs(z - I.z) < I.rz + pad) return I;
  return null;
}
// ground top of an islet column (null: water)
export function isletTop(x, z) {
  const I = isletNear(x, z, 2);
  if (!I) return null;
  const r = shape(I, x, z);
  if (r >= 1) return null;
  if (I.kind === "rock") return r < 0.62 ? ROCK_TOP : 1.0;
  return Math.round((0.2 + 0.6 * Math.min(1, (1 - r) * 2.2)) * 4) / 4;
}
// the sea floor near an islet (null: not near one): a shallow sandy rim around the sand islets, deep water at the rock
export function isletBed(x, z) {
  const I = isletNear(x, z);
  if (!I) return null;
  const r = shape(I, x, z);
  if (r < 1) return isletTop(x, z);
  if (I.kind === "rock") return -6;
  return Math.max(-8, -0.3 - (r - 1) * 3.2);
}
export const isletLandAt = (x, z) => isletTop(x, z) !== null;
