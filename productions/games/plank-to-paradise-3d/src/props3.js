// Chapter 3 props, built from boxes with the code-drawn textures: tools (stone axe, pickaxe, bow, arrow, torch),
// camp objects (workbench, sleeping mat, planter box with its crops, antenna, a dropped bag), food, and the island's
// animals (crab, boar, seagull) and the survivors' islets on the horizon.
import * as THREE from "three";
import { mat, tex } from "./textures.js";

const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
function box(geo, m, x, y, z, parent, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true;
  if (parent) parent.add(o);
  return o;
}
const flat = (c, extra = {}) => new THREE.MeshLambertMaterial({ color: c, ...extra });
const M = {
  stick: mat("stick"), log: mat("log"), planks: mat("planks"), rock: mat("rock"), rope: mat("rope"), metal: mat("metal"),
  leaf: mat("palmLeaf"), bush: mat("bush"), soil: mat("soil"), cloth: mat("cloth"), banana: mat("banana"), coconut: mat("coconut"),
  meat: mat("meat", { emissive: 0xffffff, emissiveMap: tex("meat"), emissiveIntensity: 0.25 }), cookedMeat: mat("cookedMeat"),
  boar: mat("boar"), crab: mat("crab", { emissive: 0xffffff, emissiveMap: tex("crab"), emissiveIntensity: 0.2 }), thatch: mat("thatch"), clay: mat("clay"),
  sand: mat("sand"), cobble: mat("cobble"),
};
const potatoM = flat(0xb98a55), potatoCookedM = flat(0xd9a45e, { emissive: 0x2a1404 }), flowerM = flat(0xe9d6ff), whiteM = flat(0xffffff), darkM = flat(0x1a1410);
const flameM = new THREE.MeshBasicMaterial({ color: 0xffb648 }), flameM2 = new THREE.MeshBasicMaterial({ color: 0xffe9a0 });

// ---- tools ----
export function makeAxe() { // handle along -z, head at the far end
  const g = new THREE.Group();
  box(B(0.035, 0.035, 0.5), M.stick, 0, 0, -0.18, g);
  box(B(0.05, 0.05, 0.06), M.rope, 0, 0, -0.38, g);
  box(B(0.05, 0.13, 0.1), M.rock, 0, 0.06, -0.42, g);
  box(B(0.045, 0.05, 0.06), M.rock, 0, 0.14, -0.42, g);
  return g;
}
export function makePickaxe() {
  const g = new THREE.Group();
  box(B(0.035, 0.035, 0.52), M.stick, 0, 0, -0.19, g);
  box(B(0.05, 0.05, 0.06), M.rope, 0, 0, -0.42, g);
  box(B(0.05, 0.3, 0.06), M.rock, 0, 0.02, -0.45, g);
  box(B(0.04, 0.06, 0.05), M.rock, 0, 0.19, -0.43, g); box(B(0.04, 0.06, 0.05), M.rock, 0, -0.15, -0.43, g);
  return g;
}
// the bow is vertical, the string toward +z (the archer); setBowDraw bends it and pulls the string
export function makeBow() {
  const g = new THREE.Group(), limbs = [];
  box(B(0.045, 0.12, 0.045), M.rope, 0, 0, 0, g); // grip
  for (const s of [-1, 1]) {
    const L = new THREE.Group(); L.position.y = s * 0.06; g.add(L);
    box(B(0.035, 0.22, 0.035), M.log, 0, s * 0.11, 0, L);
    const tip = new THREE.Group(); tip.position.y = s * 0.22; L.add(tip);
    box(B(0.03, 0.2, 0.03), M.log, 0, s * 0.1, 0, tip);
    L.userData.tip = tip; L.userData.s = s; limbs.push(L);
  }
  const string = [box(B(0.008, 0.5, 0.008), whiteM, 0, 0.25, 0.08, g), box(B(0.008, 0.5, 0.008), whiteM, 0, -0.25, 0.08, g)];
  const arrow = makeArrow(); arrow.rotation.y = Math.PI; arrow.position.set(0.03, 0, -0.1); g.add(arrow);
  g.userData = { limbs, string, arrow };
  setBowDraw(g, 0, true);
  return g;
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
export function setBowDraw(g, k, loaded) {
  const u = g.userData, pull = 0.06 + k * 0.26;
  for (const L of u.limbs) { L.rotation.x = L.userData.s * (0.22 + k * 0.3); L.userData.tip.rotation.x = L.userData.s * (0.3 + k * 0.2); }
  g.updateMatrixWorld(true);
  u.limbs.forEach((L, i) => {
    L.userData.tip.localToWorld(_a.set(0, L.userData.s * 0.2, 0)); g.worldToLocal(_a);
    _b.set(0, 0, pull);
    const st = u.string[i], len = _a.distanceTo(_b);
    st.position.copy(_a).add(_b).multiplyScalar(0.5);
    st.quaternion.setFromUnitVectors(_up, _b.sub(_a).normalize());
    st.scale.set(1, len / 0.5, 1);
  });
  u.arrow.visible = !!loaded; u.arrow.position.z = pull - 0.31;
}
export function makeArrow() { // shaft along +z (tip at -z after rotation by the caller)
  const g = new THREE.Group();
  box(B(0.02, 0.02, 0.62), M.stick, 0, 0, 0, g);
  box(B(0.035, 0.035, 0.07), M.rock, 0, 0, 0.32, g);
  box(B(0.006, 0.05, 0.1), whiteM, 0, 0.02, -0.27, g); box(B(0.05, 0.006, 0.1), whiteM, 0, 0, -0.27, g);
  return g;
}
export function makeTorch(lit = true) {
  const g = new THREE.Group();
  box(B(0.07, 0.7, 0.07), M.stick, 0, 0.35, 0, g);
  box(B(0.12, 0.12, 0.12), M.rope, 0, 0.7, 0, g);
  const f1 = box(B(0.11, 0.18, 0.11), flameM, 0, 0.84, 0, g), f2 = box(B(0.06, 0.12, 0.06), flameM2, 0, 0.9, 0, g);
  f1.castShadow = f2.castShadow = false; f1.visible = f2.visible = lit;
  g.userData.flames = [f1, f2];
  return g;
}
export function animateTorch(g, t, seed = 0) {
  const [f1, f2] = g.userData.flames;
  f1.scale.set(1, 0.85 + 0.3 * Math.abs(Math.sin(t * 9 + seed)), 1); f1.rotation.y = t * 2 + seed;
  f2.scale.set(1, 0.8 + 0.4 * Math.abs(Math.sin(t * 13 + seed * 2)), 1);
}

// ---- camp objects (origin on the ground, 1 block footprint) ----
export function makeWorkbench() {
  const g = new THREE.Group();
  box(B(0.95, 0.12, 0.8), M.planks, 0, 0.84, 0, g);
  for (const [x, z] of [[-0.4, -0.32], [0.4, -0.32], [-0.4, 0.32], [0.4, 0.32]]) box(B(0.1, 0.8, 0.1), M.log, x, 0.4, z, g);
  box(B(0.85, 0.06, 0.7), M.planks, 0, 0.28, 0, g); // shelf
  box(B(0.3, 0.1, 0.18), M.rock, -0.18, 0.95, 0.12, g); // a stone and a coil of rope on top
  box(B(0.2, 0.06, 0.2), M.rope, 0.25, 0.93, -0.15, g);
  const axe = makeAxe(); axe.rotation.set(0, 0.6, Math.PI / 2); axe.position.set(0.1, 0.92, 0.2); axe.scale.setScalar(0.9); g.add(axe);
  return g;
}
export function makeBed() { // a sleeping mat of palm leaves with a cloth blanket and a pillow
  const g = new THREE.Group();
  box(B(0.94, 0.14, 0.96), M.thatch, 0, 0.07, 0, g);
  box(B(0.84, 0.08, 0.6), M.cloth, 0, 0.17, 0.12, g, 0, 0, 0);
  box(B(0.84, 0.03, 0.62), flat(0x4f8fc8), 0, 0.21, 0.12, g);
  box(B(0.5, 0.12, 0.24), M.cloth, 0, 0.2, -0.32, g);
  return g;
}
// planter box: soil darker when watered; the crop group is rebuilt per kind and stage
export function makePlanter() {
  const g = new THREE.Group();
  box(B(0.92, 0.1, 0.92), M.planks, 0, 0.05, 0, g);
  for (const [x, z, w, d] of [[0, 0.43, 0.92, 0.08], [0, -0.43, 0.92, 0.08], [0.43, 0, 0.08, 0.78], [-0.43, 0, 0.08, 0.78]]) box(B(w, 0.42, d), M.planks, x, 0.25, z, g);
  const soilM = mat("soil", {}); const soil = box(B(0.8, 0.06, 0.8), soilM, 0, 0.42, 0, g);
  const crop = new THREE.Group(); crop.position.y = 0.45; g.add(crop);
  g.userData = { soil, crop, key: "" };
  return g;
}
// stage 0 = seed in the soil, 1 sprout, 2 growing, 3 ripe
export function setCrop(g, kind, stage, wet) {
  const u = g.userData;
  u.soil.material.color.setScalar(wet ? 0.62 : 1);
  const key = kind ? `${kind}${stage}` : "";
  if (u.key === key) return;
  u.key = key; u.crop.clear();
  if (!kind) return;
  const c = u.crop;
  if (stage === 0) { box(B(0.22, 0.06, 0.22), M.soil, 0, 0.03, 0, c); return; }
  if (kind === "potato") {
    const n = stage === 1 ? 2 : stage === 2 ? 5 : 7, s = stage === 1 ? 0.5 : stage === 2 ? 0.8 : 1;
    box(B(0.05, 0.18 * s, 0.05), M.bush, 0, 0.09 * s, 0, c);
    for (let i = 0; i < n; i++) { const a = i * 2.4; box(B(0.24 * s, 0.04, 0.14 * s), M.bush, Math.cos(a) * 0.14 * s, 0.12 * s + (i % 3) * 0.06 * s, Math.sin(a) * 0.14 * s, c, 0.4 * Math.sin(a), a, 0.4 * Math.cos(a)); }
    if (stage === 3) { for (const [x, z] of [[0.2, 0.15], [-0.22, 0.05], [0.05, -0.24]]) box(B(0.13, 0.1, 0.11), potatoM, x, 0.03, z, c); for (const [x, z] of [[0.06, 0.06], [-0.08, -0.04]]) box(B(0.06, 0.06, 0.06), flowerM, x, 0.36, z, c); }
  } else if (kind === "banana") {
    const h = stage === 1 ? 0.25 : stage === 2 ? 0.7 : 1.1;
    box(B(0.1, h, 0.1), M.leaf, 0, h / 2, 0, c);
    const n = stage === 1 ? 2 : 4, L = stage === 1 ? 0.25 : stage === 2 ? 0.55 : 0.75;
    for (let i = 0; i < n; i++) { const a = i * (6.28 / n) + 0.4; box(B(L, 0.04, 0.2), M.leaf, Math.cos(a) * L * 0.45, h + 0.02, Math.sin(a) * L * 0.45, c, 0, -a, -0.45); }
    if (stage === 3) for (let i = 0; i < 5; i++) box(B(0.06, 0.2, 0.06), M.banana, 0.12 + (i % 2) * 0.06, h - 0.25 - Math.floor(i / 2) * 0.08, (i % 3 - 1) * 0.06, c, 0, 0, 0.35);
  } else { // coconut: a sprouting nut, a little palm, a little palm with nuts
    if (stage === 1) { box(B(0.2, 0.18, 0.2), M.coconut, 0, 0.06, 0, c); box(B(0.04, 0.2, 0.04), M.leaf, 0, 0.24, 0, c); box(B(0.2, 0.03, 0.08), M.leaf, 0.06, 0.32, 0, c, 0, 0, 0.5); return; }
    const h = stage === 2 ? 0.5 : 0.95;
    box(B(0.12, h, 0.12), M.log, 0, h / 2, 0, c);
    for (let i = 0; i < 6; i++) { const a = i * 1.05; box(B(0.55 * (h + 0.4), 0.04, 0.16), M.leaf, Math.cos(a) * 0.25 * (h + 0.4), h + 0.02, Math.sin(a) * 0.25 * (h + 0.4), c, 0, -a, -0.35); }
    if (stage === 3) for (const a of [0.5, 2.6, 4.4]) box(B(0.16, 0.16, 0.16), M.coconut, Math.cos(a) * 0.12, h - 0.1, Math.sin(a) * 0.12, c);
  }
}
export function makeAntenna() { // a tall pole with crossbars, a wire to the radio box and a blinking light
  const g = new THREE.Group();
  box(B(0.24, 6.2, 0.24), M.log, 0, 3.1, 0, g); // a thick mast: it has to be seen from the beach
  for (let i = 0; i < 3; i++) box(B(0.27, 0.3, 0.27), flat(i % 2 ? 0xffffff : 0xd9443c), 0, 4.75 + i * 0.3, 0, g); // red and white bands
  for (const [y, w] of [[4.6, 1.5], [5.3, 1.1], [5.9, 0.7]]) box(B(w, 0.06, 0.06), M.metal, 0, y, 0, g);
  for (const s of [-1, 1]) box(B(0.04, 0.04, 2.6), M.rope, 0, 2.3, s * 0.8, g, s * 0.38, 0, 0); // guy ropes
  box(B(0.5, 0.36, 0.3), M.metal, 0.3, 0.18, 0.15, g); box(B(0.2, 0.1, 0.02), flat(0xffd37a, { emissive: 0x806020 }), 0.3, 0.24, 0.31, g); // radio box
  box(B(0.03, 0.03, 0.03), M.metal, 0.08, 6.25, 0, g);
  const light = box(B(0.3, 0.3, 0.3), new THREE.MeshBasicMaterial({ color: 0xff3a3a }), 0, 6.35, 0, g); light.castShadow = false;
  for (let i = 0; i < 3; i++) box(B(0.06, 0.25, 0.06), M.metal, 0.08, 6.55 + i * 0.25, 0, g); // whip
  g.userData.light = light;
  return g;
}
export function makeBag() { // your things: a cloth sack with a red flag (stays where you fell)
  const g = new THREE.Group();
  box(B(0.5, 0.42, 0.42), M.cloth, 0, 0.21, 0, g); box(B(0.34, 0.12, 0.3), M.cloth, 0, 0.46, 0, g); box(B(0.2, 0.06, 0.2), M.rope, 0, 0.52, 0, g);
  box(B(0.04, 1.0, 0.04), M.stick, 0.2, 0.6, 0.15, g);
  box(B(0.02, 0.22, 0.34), flat(0xe8484f, { emissive: 0x501010 }), 0.2, 0.98, 0.32, g);
  return g;
}
// ---- items held in the hand ----
export function makeBlockItem(texName) { const m = new THREE.Mesh(B(0.13, 0.13, 0.13), mat(texName)); return m; }
export function makeBanana() { const g = new THREE.Group(); for (let i = 0; i < 3; i++) box(B(0.04, 0.16, 0.04), M.banana, (i - 1) * 0.04, 0, 0, g, 0, 0, (i - 1) * 0.25); return g; }
export function makePotato(cooked) { const g = new THREE.Group(); box(B(0.12, 0.09, 0.1), cooked ? potatoCookedM : potatoM, 0, 0, 0, g); box(B(0.08, 0.05, 0.08), cooked ? potatoCookedM : potatoM, 0.04, 0.05, 0, g); return g; }
export function makeMeat(cooked) { const g = new THREE.Group(); box(B(0.16, 0.06, 0.12), cooked ? M.cookedMeat : M.meat, 0, 0, 0, g); box(B(0.04, 0.04, 0.14), whiteM, 0.09, 0, 0, g); return g; }
export function makeSeed(kind) {
  const g = new THREE.Group();
  if (kind === "seedCoco") { box(B(0.16, 0.16, 0.16), M.coconut, 0, 0, 0, g); box(B(0.03, 0.12, 0.03), M.leaf, 0, 0.12, 0, g); }
  else if (kind === "seedBanana") { box(B(0.05, 0.18, 0.05), M.leaf, 0, 0, 0, g); box(B(0.14, 0.03, 0.06), M.leaf, 0.04, 0.09, 0, g, 0, 0, 0.4); box(B(0.08, 0.06, 0.08), M.soil, 0, -0.09, 0, g); }
  else { box(B(0.1, 0.08, 0.09), potatoM, 0, 0, 0, g); for (const x of [-0.02, 0.03]) box(B(0.015, 0.04, 0.015), M.bush, x, 0.05, 0, g); }
  return g;
}

// ---- animals ----
// a crab: flat red body, two claws, six legs, eyes on stalks; walks sideways (+x)
export function makeCrab() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  box(B(0.34, 0.11, 0.24), M.crab, 0, 0.12, 0, body);
  box(B(0.28, 0.05, 0.2), M.crab, 0, 0.19, 0, body);
  const claws = [];
  for (const s of [-1, 1]) {
    const c = new THREE.Group(); c.position.set(s * 0.12, 0.13, 0.16); body.add(c);
    box(B(0.05, 0.05, 0.1), M.crab, 0, 0, 0.05, c); box(B(0.1, 0.08, 0.1), M.crab, 0, 0.02, 0.13, c);
    const pin = box(B(0.03, 0.03, 0.08), M.crab, s * 0.03, 0.06, 0.15, c); c.userData.pin = pin; claws.push(c);
    for (const ez of [0]) { box(B(0.02, 0.08, 0.02), M.crab, s * 0.05, 0.24, 0.09 + ez, body); box(B(0.035, 0.035, 0.035), darkM, s * 0.05, 0.29, 0.09, body); }
  }
  const legs = [];
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const L = box(B(0.16, 0.03, 0.03), M.crab, s * 0.22, 0.07, -0.08 + i * 0.08, body, 0, 0, s * -0.5); L.userData.s = s; L.userData.i = i; legs.push(L); }
  g.userData = { body, claws, legs };
  return g;
}
export function animateCrab(g, walk, pinch, t) {
  const u = g.userData;
  for (const L of u.legs) L.rotation.z = L.userData.s * (-0.5 + Math.sin(walk * 14 + L.userData.i * 2 + (L.userData.s > 0 ? 1 : 0)) * 0.35);
  for (const c of u.claws) { c.rotation.x = -0.2 - pinch * 0.6 + Math.sin(t * 2) * 0.05; c.userData.pin.rotation.y = pinch > 0 ? Math.sin(t * 30) * 0.4 : 0.1; }
  u.body.position.y = Math.abs(Math.sin(walk * 14)) * 0.015;
}
// a wild boar: a dark bristly body, a snout with tusks, short legs and a little tail; faces +z
export function makeBoar() {
  const g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); g.add(body);
  body.position.y = 0.55;
  box(B(0.55, 0.5, 0.95), M.boar, 0, 0, 0, body);
  box(B(0.2, 0.14, 0.7), mat("boar", { color: 0x6a5a50 }), 0, 0.3, -0.02, body); // bristly ridge
  head.position.set(0, 0.03, 0.5); body.add(head);
  box(B(0.42, 0.4, 0.36), M.boar, 0, 0, 0.12, head);
  box(B(0.22, 0.18, 0.16), flat(0x9a6a5a), 0, -0.06, 0.37, head); // snout
  for (const s of [-1, 1]) {
    box(B(0.04, 0.04, 0.02), darkM, s * 0.05, -0.04, 0.455, head); // nostrils
    box(B(0.05, 0.05, 0.02), darkM, s * 0.14, 0.1, 0.305, head); // eyes
    box(B(0.035, 0.12, 0.035), flat(0xf4ecd6), s * 0.11, -0.02, 0.4, head, 0.3, 0, 0); // tusks
    box(B(0.1, 0.13, 0.04), M.boar, s * 0.17, 0.24, 0.05, head, 0, 0, s * 0.3); // ears
  }
  const legs = [];
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const L = new THREE.Group(); L.position.set(sx * 0.17, 0.32, sz * 0.32); g.add(L);
    box(B(0.13, 0.32, 0.13), M.boar, 0, -0.16, 0, L); box(B(0.14, 0.06, 0.15), darkM, 0, -0.3, 0.01, L);
    L.userData.ph = (sx > 0 ? Math.PI : 0) + (sz > 0 ? 0 : Math.PI); legs.push(L);
  }
  const tail = box(B(0.04, 0.16, 0.04), M.boar, 0, 0.12, -0.5, body, 0.5, 0, 0);
  g.userData = { body, head, legs, tail, walk: 0 };
  return g;
}
export function animateBoar(g, speed, t, dt, dead = 0) {
  const u = g.userData;
  u.walk += dt * speed * 6;
  for (const L of u.legs) L.rotation.x = speed > 0.2 ? Math.sin(u.walk + L.userData.ph) * Math.min(0.9, 0.3 + speed * 0.12) : 0;
  u.body.position.y = 0.55 + (speed > 0.2 ? Math.abs(Math.sin(u.walk)) * 0.04 : Math.sin(t * 2) * 0.01);
  u.head.rotation.x = speed < 0.2 ? 0.35 + Math.sin(t * 3) * 0.12 : speed > 4 ? 0.25 : 0; // snuffling / head down to charge
  u.tail.rotation.z = Math.sin(t * 12) * 0.4;
  g.rotation.z = dead * 1.5;
}
// a seagull: white body, grey wings that flap, yellow beak; faces +z
export function makeGull() {
  const g = new THREE.Group();
  const wm = flat(0xf4f6f6), gm = flat(0x9aa4ab), ym = flat(0xf2b43a);
  box(B(0.16, 0.14, 0.42), wm, 0, 0, 0, g);
  box(B(0.13, 0.13, 0.13), wm, 0, 0.08, 0.22, g);
  box(B(0.04, 0.04, 0.1), ym, 0, 0.06, 0.33, g);
  box(B(0.1, 0.03, 0.12), gm, 0, 0.02, -0.25, g);
  for (const s of [-1, 1]) box(B(0.02, 0.025, 0.02), darkM, s * 0.066, 0.11, 0.26, g);
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * 0.07, 0.04, 0); g.add(w);
    box(B(0.34, 0.03, 0.2), gm, s * 0.17, 0, 0, w); box(B(0.22, 0.025, 0.14), flat(0x3a3f44), s * 0.42, 0, -0.02, w);
    w.userData.s = s; wings.push(w);
  }
  const legs = [box(B(0.02, 0.12, 0.02), ym, -0.04, -0.12, 0, g), box(B(0.02, 0.12, 0.02), ym, 0.04, -0.12, 0, g)];
  g.userData = { wings, legs };
  return g;
}
export function animateGull(g, flap, t, sitting) {
  for (const w of g.userData.wings) w.rotation.z = w.userData.s * (sitting ? -1.25 : Math.sin(flap) * 0.6 + 0.1);
  for (const l of g.userData.legs) l.visible = sitting;
}

// ---- the survivors' islets on the horizon: a sand mound, a palm, a hut and (later) signal smoke ----
export function makeIslet(seed = 1) {
  const g = new THREE.Group();
  const r = (k) => { const s = Math.sin(seed * 91.7 + k * 12.3) * 43758.5; return s - Math.floor(s); };
  for (let i = 0; i < 9; i++) { const w = 3 + r(i) * 5; box(B(w, 1.2 + r(i + 9) * 0.8, w * (0.7 + r(i + 3) * 0.5)), M.sand, (r(i + 1) - 0.5) * 8, 0, (r(i + 2) - 0.5) * 6, g); }
  box(B(3.5, 2, 3), M.leaf, 1, 1.4, -0.5, g);
  for (let i = 0; i < 6; i++) box(B(0.5, 1, 0.5), M.log, -2 + i * 0.12, 1 + i, 1 - i * 0.05, g);
  box(B(3.4, 0.4, 3.4), M.leaf, -1.3, 6.9, 0.7, g);
  box(B(2.2, 1.6, 2), M.planks, 3.2, 1.4, 1.5, g); box(B(2.8, 0.5, 2.6), M.thatch, 3.2, 2.4, 1.5, g);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  return g;
}
