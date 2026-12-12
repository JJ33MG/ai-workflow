// Blocky props built from boxes with the code-drawn textures: campfire, water catcher, chest, fish, spear, knife,
// cup, bottle, scrap plate and the plane's tail section.
import * as THREE from "three";
import { mat, PAL } from "./textures.js";

const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
function box(geo, m, x, y, z, parent) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true;
  if (parent) parent.add(o);
  return o;
}
const M = {
  planks: mat("planks"), log: mat("log"), stone: mat("rock"), metal: mat("metal"), leaf: mat("palmLeaf"),
  rope: mat("rope"), chest: mat("chest"), fishRaw: mat("fishRaw"), fishCooked: mat("fishCooked"), stick: mat("stick"),
  paint: mat("planePaint"),
};
const flat = (c, extra = {}) => new THREE.MeshLambertMaterial({ color: c, ...extra });

// ---- fish (length along +x) ----
export function makeFish(cooked = false, s = 1) {
  const g = new THREE.Group(), m = cooked ? M.fishCooked : M.fishRaw;
  box(B(0.34 * s, 0.15 * s, 0.09 * s), m, 0, 0, 0, g);
  box(B(0.12 * s, 0.11 * s, 0.07 * s), m, 0.2 * s, -0.005 * s, 0, g); // head
  const tail = new THREE.Group(); tail.position.x = -0.17 * s; g.add(tail);
  box(B(0.08 * s, 0.07 * s, 0.05 * s), m, -0.04 * s, 0, 0, tail);
  box(B(0.06 * s, 0.2 * s, 0.03 * s), m, -0.1 * s, 0, 0, tail);
  box(B(0.12 * s, 0.05 * s, 0.03 * s), m, 0.02 * s, 0.1 * s, 0, g); // back fin
  const eye = flat(cooked ? 0xf3e7d0 : 0x10181c);
  box(B(0.025 * s, 0.025 * s, 0.1 * s), eye, 0.24 * s, 0.025 * s, 0, g);
  g.userData.tail = tail;
  return g;
}

// ---- tools ----
export function makeSpear() {
  const g = new THREE.Group();
  box(B(0.035, 0.035, 1.5), M.stick, 0, 0, 0, g);
  box(B(0.05, 0.05, 0.08), M.rope, 0, 0, -0.68, g);
  box(B(0.03, 0.06, 0.16), M.metal, 0, 0, -0.8, g);
  box(B(0.02, 0.03, 0.08), M.metal, 0, 0, -0.91, g);
  return g;
}
export function makeKnife() {
  const g = new THREE.Group();
  box(B(0.04, 0.045, 0.13), M.rope, 0, 0, 0.02, g);
  box(B(0.012, 0.05, 0.17), M.metal, 0, 0.005, -0.13, g);
  box(B(0.012, 0.03, 0.04), M.metal, 0, 0.0, -0.23, g);
  return g;
}
export function makeCup(water = false) {
  const g = new THREE.Group(), w = 0.16, h = 0.16, t = 0.022;
  box(B(w, t, w), M.metal, 0, -h / 2, 0, g);
  box(B(w, h, t), M.metal, 0, 0, w / 2, g); box(B(w, h, t), M.metal, 0, 0, -w / 2, g);
  box(B(t, h, w), M.metal, w / 2, 0, 0, g); box(B(t, h, w), M.metal, -w / 2, 0, 0, g);
  box(B(0.03, 0.08, 0.02), M.metal, w / 2 + 0.03, 0.01, 0, g); // handle
  const surf = box(B(w - t, 0.01, w - t), new THREE.MeshLambertMaterial({ color: 0x5ab8d8, emissive: 0x1b4a5a }), 0, 0.03, 0, g);
  surf.visible = water;
  g.userData.water = surf;
  return g;
}
export function makeBottle() {
  const g = new THREE.Group();
  box(B(0.11, 0.24, 0.11), new THREE.MeshLambertMaterial({ color: 0x9fd8ee, transparent: true, opacity: 0.75 }), 0, 0, 0, g);
  box(B(0.06, 0.05, 0.06), new THREE.MeshLambertMaterial({ color: 0x9fd8ee, transparent: true, opacity: 0.8 }), 0, 0.14, 0, g);
  box(B(0.065, 0.03, 0.065), flat(0x2e7fd0), 0, 0.18, 0, g);
  box(B(0.115, 0.07, 0.115), flat(0xf2f2ea), 0, 0.0, 0, g); // label
  return g;
}
export function makeScrap() {
  const g = new THREE.Group();
  box(B(0.8, 0.06, 0.55), Math.random() < 0.5 ? M.paint : M.metal, 0, 0, 0, g);
  box(B(0.3, 0.05, 0.25), M.metal, 0.22, 0.04, 0.1, g);
  return g;
}

// ---- campfire: a ring of stones, logs, flickering flame cubes, a grill with two places ----
export function makeCampfire() {
  const g = new THREE.Group();
  const sg = B(0.16, 0.12, 0.16);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const s = box(sg, M.stone, Math.cos(a) * 0.33, 0.06, Math.sin(a) * 0.33, g);
    s.rotation.y = a;
  }
  const lg = B(0.56, 0.09, 0.09);
  for (const r of [0.3, -0.5, 1.4]) { const l = box(lg, M.log, 0, 0.07, 0, g); l.rotation.y = r; }
  const flames = [];
  const fm = [0xffd35a, 0xff9a3a, 0xff6a2a].map((c) => new THREE.MeshBasicMaterial({ color: c }));
  for (const [x, z, s, k] of [[0, 0, 0.24, 1], [0, 0.01, 0.15, 0], [0.09, 0.05, 0.16, 2], [-0.09, -0.04, 0.15, 1], [0.03, -0.09, 0.12, 2], [-0.05, 0.09, 0.11, 0]]) {
    const f = new THREE.Mesh(B(s, s, s), fm[k]); f.position.set(x, 0.14 + s / 2, z); g.add(f);
    flames.push({ m: f, base: f.position.y, s, ph: Math.random() * 6 });
  }
  // grill: two metal rods on two posts
  for (const x of [-0.34, 0.34]) box(B(0.04, 0.62, 0.04), M.metal, x, 0.31, 0, g);
  for (const z of [-0.07, 0.07]) box(B(0.72, 0.025, 0.025), M.metal, 0, 0.62, z, g);
  const slots = [new THREE.Group(), new THREE.Group()];
  slots[0].position.set(-0.16, 0.67, 0); slots[1].position.set(0.16, 0.67, 0);
  g.add(...slots);
  const smoke = [];
  const sm = new THREE.MeshBasicMaterial({ color: 0xd9dde0, transparent: true, opacity: 0.2, depthWrite: false });
  for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(B(0.08, 0.08, 0.08), sm.clone()); s.userData.t = i / 6; g.add(s); smoke.push(s); }
  g.userData = { flames, slots, smoke };
  return g;
}
export function animateCampfire(g, t, dt) {
  for (const f of g.userData.flames) {
    const k = 0.75 + 0.35 * Math.sin(t * 9 + f.ph) + 0.15 * Math.sin(t * 23 + f.ph * 2);
    f.m.scale.set(k, 0.8 + 0.5 * Math.abs(Math.sin(t * 7 + f.ph)), k);
    f.m.position.y = f.base + 0.03 * Math.sin(t * 11 + f.ph);
  }
  for (const s of g.userData.smoke) {
    s.userData.t = (s.userData.t + dt * 0.35) % 1;
    const k = s.userData.t;
    s.position.set(Math.sin(k * 6 + t) * 0.1, 0.75 + k * 0.95, Math.cos(k * 5) * 0.08);
    s.scale.setScalar(0.6 + k * 1.4);
    s.material.opacity = 0.22 * (1 - k) * Math.min(1, k * 6);
  }
}

// ---- water catcher: a plank tub with a leaf funnel on four posts; the water rises with the level ----
export function makeCatcher() {
  const g = new THREE.Group(), w = 0.72, h = 0.32, t = 0.06;
  box(B(w, t, w), M.planks, 0, t / 2, 0, g);
  box(B(w, h, t), M.planks, 0, h / 2, w / 2 - t / 2, g); box(B(w, h, t), M.planks, 0, h / 2, -w / 2 + t / 2, g);
  box(B(t, h, w - 2 * t), M.planks, w / 2 - t / 2, h / 2, 0, g); box(B(t, h, w - 2 * t), M.planks, -w / 2 + t / 2, h / 2, 0, g);
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box(B(0.05, 0.95, 0.05), M.stick, x * 0.38, 0.48, z * 0.38, g);
  // leaf funnel: four tilted leaf slabs leaning into the middle
  for (let i = 0; i < 4; i++) {
    const p = new THREE.Group(); p.rotation.y = (i * Math.PI) / 2; g.add(p);
    const l = box(B(0.86, 0.03, 0.4), M.leaf, 0, 0.82, 0.24, p); l.rotation.x = -0.5;
  }
  const water = box(B(w - 2 * t, 0.02, w - 2 * t), new THREE.MeshLambertMaterial({ color: 0x58c2e6, emissive: 0x1d5a72, transparent: true, opacity: 0.9 }), 0, 0.08, 0, g);
  water.castShadow = false;
  g.userData = { water };
  return g;
}
export function setCatcherLevel(g, k) {
  const w = g.userData.water;
  w.visible = k > 0.01;
  w.position.y = 0.08 + 0.2 * Math.min(1, k);
}

// ---- chest ----
export function makeChest() {
  const g = new THREE.Group();
  box(B(0.8, 0.46, 0.56), M.chest, 0, 0.23, 0, g);
  const lid = box(B(0.84, 0.16, 0.6), M.chest, 0, 0.54, 0, g);
  box(B(0.12, 0.14, 0.04), flat(0xe6c35a), 0, 0.42, 0.3, g);
  g.userData = { lid };
  return g;
}

// ---- the plane's tail section, half sunk (original livery: white with a teal stripe) ----
export function makeTail() {
  const g = new THREE.Group();
  // fuselage end: a stack of white blocks
  for (let i = 0; i < 4; i++) box(B(1.6 - i * 0.25, 1.4 - i * 0.2, 1.1), M.paint, 0, 0, -i * 1.05, g);
  // vertical fin as steps leaning back
  for (let i = 0; i < 5; i++) box(B(0.22, 0.55, 1.5 - i * 0.2), M.paint, 0, 0.9 + i * 0.5, -2.4 - i * 0.28, g);
  // horizontal stabilisers
  box(B(3.2, 0.14, 0.9), M.paint, 0, 0.2, -3.2, g);
  // a red beacon on top
  box(B(0.2, 0.14, 0.2), new THREE.MeshBasicMaterial({ color: 0xff4a3a }), 0, 3.3, -3.5, g);
  return g;
}

export { PAL };
