// Blocky props built from boxes with the code-drawn textures: campfire, water catcher, chest, fish, spear, knife,
// cup, bottle, scrap plate and the plane's tail section.
import * as THREE from "three";
import { mat, tex, PAL } from "./textures.js";

const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
function box(geo, m, x, y, z, parent) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true;
  if (parent) parent.add(o);
  return o;
}
const M = {
  planks: mat("planks"), log: mat("log"), stone: mat("rock"), metal: mat("metal"), leaf: mat("palmLeaf"),
  rope: mat("rope"), chest: mat("chest"),
  // raw fish: a little self-light from its own texture, so it stays readable at sunset and at night
  fishRaw: mat("fishRaw", { emissive: 0xffffff, emissiveMap: tex("fishRaw"), emissiveIntensity: 0.3 }), fishCooked: mat("fishCooked"), stick: mat("stick"),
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

// ---- campfire: a ring of stones, logs, flickering flames, rising embers, a soft glow, a grill with two places ----
let glowTex = null;
function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,200,110,0.85)"); gr.addColorStop(0.35, "rgba(255,140,50,0.35)"); gr.addColorStop(1, "rgba(255,110,30,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  glowTex = new THREE.CanvasTexture(c); glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}
const FLAME_COLS = [new THREE.Color(0xfff1a8), new THREE.Color(0xffd35a), new THREE.Color(0xff9a3a), new THREE.Color(0xff6a2a), new THREE.Color(0xe8461e)];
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
  // glowing coals between the logs
  const coal = new THREE.MeshBasicMaterial({ color: 0xff7a2a });
  for (const [x, z] of [[0.08, 0.05], [-0.07, -0.06], [0.02, -0.1], [-0.1, 0.08]]) { const c = new THREE.Mesh(B(0.07, 0.04, 0.07), coal); c.position.set(x, 0.1, z); g.add(c); }
  // flames: a hot core and tongues around it; each has its own colour that flickers
  const flames = [];
  for (const [x, z, s, k] of [[0, 0, 0.22, 1], [0, 0.0, 0.12, 0], [0.09, 0.05, 0.15, 2], [-0.09, -0.04, 0.14, 2], [0.03, -0.09, 0.11, 3], [-0.05, 0.09, 0.1, 3], [0.01, 0.02, 0.08, 1]]) {
    const m = new THREE.MeshBasicMaterial({ color: FLAME_COLS[k], transparent: true, opacity: 0.95, depthWrite: k > 1 });
    const f = new THREE.Mesh(B(s, s * 1.3, s), m); f.position.set(x, 0.13 + s * 0.65, z); g.add(f);
    flames.push({ m: f, base: f.position.y, s, k, ph: Math.random() * 6 });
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
  // embers: tiny bright cubes that rise, wander and fade
  const embers = [];
  for (let i = 0; i < 10; i++) {
    const e = new THREE.Mesh(B(0.03, 0.03, 0.03), new THREE.MeshBasicMaterial({ color: 0xffb040, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    e.userData = { t: Math.random(), sp: 0.5 + Math.random() * 0.6, dx: (Math.random() - 0.5) * 0.5, dz: (Math.random() - 0.5) * 0.5, ph: Math.random() * 6 };
    g.add(e); embers.push(e);
  }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  glow.position.set(0, 0.32, 0); glow.scale.setScalar(1.3); g.add(glow);
  g.userData = { flames, slots, smoke, embers, glow };
  return g;
}
const _fc = new THREE.Color();
export function animateCampfire(g, t, dt, night = 0) {
  for (const f of g.userData.flames) {
    const k = 0.75 + 0.3 * Math.sin(t * 9 + f.ph) + 0.15 * Math.sin(t * 23 + f.ph * 2) + 0.1 * Math.sin(t * 37 + f.ph * 3);
    f.m.scale.set(k, 0.75 + 0.55 * Math.abs(Math.sin(t * 7 + f.ph)) + 0.15 * Math.sin(t * 19 + f.ph), k);
    f.m.position.y = f.base + 0.035 * Math.sin(t * 11 + f.ph);
    f.m.rotation.y = Math.sin(t * 3 + f.ph) * 0.4;
    // the colour flickers between two neighbours on the white-yellow-orange-red ramp
    const w = 0.5 + 0.5 * Math.sin(t * 13 + f.ph * 4);
    f.m.material.color.copy(FLAME_COLS[f.k]).lerp(FLAME_COLS[Math.min(4, f.k + 1)], w * 0.7);
  }
  for (const s of g.userData.smoke) {
    s.userData.t = (s.userData.t + dt * 0.35) % 1;
    const k = s.userData.t;
    s.position.set(Math.sin(k * 6 + t) * 0.1, 0.75 + k * 0.95, Math.cos(k * 5) * 0.08);
    s.scale.setScalar(0.6 + k * 1.4);
    s.material.opacity = 0.22 * (1 - k) * Math.min(1, k * 6);
  }
  for (const e of g.userData.embers) {
    const u = e.userData;
    u.t += dt * u.sp * 0.8;
    if (u.t > 1) { u.t = 0; u.dx = (Math.random() - 0.5) * 0.5; u.dz = (Math.random() - 0.5) * 0.5; u.sp = 0.5 + Math.random() * 0.6; }
    const k = u.t;
    e.position.set(u.dx * k + Math.sin(t * 4 + u.ph) * 0.05 * k, 0.25 + k * 1.3, u.dz * k + Math.cos(t * 3 + u.ph) * 0.05 * k);
    e.material.opacity = (1 - k) * (0.6 + 0.4 * Math.sin(t * 20 + u.ph));
    e.material.color.copy(_fc.setHex(0xffd060)).lerp(FLAME_COLS[4], k);
  }
  const gl = g.userData.glow;
  gl.material.opacity = (0.35 + 0.5 * night) * (0.85 + 0.15 * Math.sin(t * 13) + 0.08 * Math.sin(t * 31));
  gl.scale.setScalar(1.2 + 0.6 * night + 0.06 * Math.sin(t * 9));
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
// A long tapering fuselage lying in the water, a swept-back fin and wide stabilisers: it reads as a tail, not a tower.
export function makeTail() {
  const g = new THREE.Group();
  const dark = flat(0x3b4247);
  // fuselage: 6 slices tapering toward the tail cone; the front end is torn open (jagged blocks, dark inside)
  for (let i = 0; i < 6; i++) {
    const w = 1.9 - i * 0.22, h = 1.7 - i * 0.2;
    box(B(w, h, 1.05), M.paint, 0, -i * 0.12, -i * 1.0, g);
  }
  box(B(1.5, 1.3, 0.05), dark, 0, 0, 0.53, g);
  for (const [x, y, w, hh] of [[-0.7, 0.55, 0.4, 0.5], [0.5, 0.7, 0.6, 0.3], [0.8, -0.3, 0.3, 0.6], [-0.4, -0.75, 0.7, 0.2]]) box(B(w, hh, 0.35), M.paint, x, y, 0.68, g);
  // windows along both sides
  for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) box(B(0.04, 0.22, 0.26), flat(0x2a3640), sx * (0.96 - i * 0.11), 0.3 - i * 0.1, -0.3 - i * 1.0, g);
  // swept vertical fin: slabs that step back as they go up (longer than tall)
  for (let i = 0; i < 10; i++) { // thin slabs: the leading edge sweeps far back, the trailing edge stays nearly upright
    const back = -5.6 - 0.06 * i, front = -2.9 - 0.22 * i;
    box(B(0.18, 0.25, front - back), M.paint, 0, 0.2 + i * 0.24, (front + back) / 2, g);
  }
  // horizontal stabilisers, swept
  for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) box(B(0.8, 0.12, 1.1 - i * 0.25), M.paint, sx * (0.9 + i * 0.75), -0.15, -4.4 - i * 0.28, g);
  box(B(0.2, 0.14, 0.24), new THREE.MeshBasicMaterial({ color: 0xff4a3a }), 0, 2.55, -5.95, g); // red beacon on the fin
  return g;
}

// ---- chapter 2: sail, rudder, door, pet, sandbank, wreck pieces ----
const clothM = mat("cloth", { side: THREE.DoubleSide }), sailM = mat("sailcloth", { side: THREE.DoubleSide });
// A mast with a yard and a square sail made of vertical strips (so it can billow), ropes, and a pennant on top.
// Raft forward is -z: the sail faces forward; wind from behind fills it toward -z.
export function makeSail() {
  const g = new THREE.Group();
  box(B(0.44, 0.22, 0.44), M.planks, 0, 0.11, 0, g);
  const mast = box(B(0.16, 4.3, 0.16), M.log, 0, 2.25, 0, g);
  const rig = new THREE.Group(); g.add(rig);
  box(B(2.3, 0.1, 0.1), M.log, 0, 4.05, -0.12, rig); // yard
  box(B(2.1, 0.09, 0.09), M.log, 0, 1.85, -0.12, rig); // boom, above your head: the helmsman can see under the sail
  const strips = [], N = 7, W = 2.1;
  for (let i = 0; i < N; i++) {
    const s = new THREE.Mesh(B(W / N + 0.05, 1, 0.035), sailM);
    s.castShadow = true; s.userData.x = -W / 2 + (i + 0.5) * (W / N); s.userData.i = i;
    rig.add(s); strips.push(s);
  }
  const bundle = box(B(2.15, 0.2, 0.2), sailM, 0, 3.88, -0.12, rig); // the rolled-up sail under the yard
  for (const x of [-0.7, 0, 0.7]) box(B(0.05, 0.24, 0.24), M.rope, x, 3.88, -0.12, rig);
  for (const sx of [-1, 1]) { const r = box(B(0.025, 3.9, 0.025), M.rope, sx * 0.62, 2.05, -0.06, rig); r.rotation.z = sx * 0.3; }
  const pennant = new THREE.Group(); pennant.position.set(0, 4.45, 0); g.add(pennant);
  const pm = flat(0xe8484f, { emissive: 0x3a0808 });
  const pp = [];
  for (let i = 0; i < 4; i++) pp.push(box(B(0.03, 0.18 - i * 0.035, 0.18), pm, 0, 0, 0.1 + i * 0.18, pennant));
  g.userData = { rig, strips, bundle, pennant, pp, mast };
  setSailShape(g, 0, 0, 0, 0, 0);
  return g;
}
// level 0..1 (furled..full), billow 0..1 (wind in the cloth), rigYaw (swing toward the wind), windYaw (raft-local
// yaw the wind blows toward, for the pennant), t (time, for flutter)
export function setSailShape(g, level, billow, rigYaw, windYaw, t) {
  const u = g.userData, top = 3.98, full = 2.08, h = Math.max(0.02, full * level);
  u.rig.rotation.y = rigYaw;
  u.bundle.visible = level < 0.92;
  u.bundle.scale.y = u.bundle.scale.z = 1 - 0.5 * level;
  const n = u.strips.length;
  for (const s of u.strips) {
    const k = s.userData.i / (n - 1);
    const bulge = Math.sin(k * Math.PI) * billow * 0.55 * level + Math.sin(t * 9 + k * 5) * 0.03 * (1 - billow * 0.5) * level;
    s.visible = level > 0.03;
    s.scale.y = h;
    s.position.set(s.userData.x, top - h / 2, -0.12 - bulge);
    s.rotation.y = 0;
  }
  // the pennant streams downwind, fluttering
  u.pennant.rotation.y = windYaw + Math.PI;
  u.pp.forEach((p, i) => { p.position.x = Math.sin(t * 12 - i * 1.3) * 0.04 * i; p.rotation.y = Math.sin(t * 12 - i * 1.3) * 0.25; });
}

// A rudder on the back edge: a post, a blade in the water behind the raft and a tiller that comes forward to your hands.
export function makeRudder() {
  const g = new THREE.Group();
  box(B(0.16, 0.95, 0.16), M.log, 0, 0.42, 0.42, g);
  const pivot = new THREE.Group(); pivot.position.set(0, 0, 0.42); g.add(pivot);
  box(B(0.1, 1.15, 0.12), M.log, 0, -0.35, 0.12, pivot); // stock going down
  box(B(0.07, 0.95, 0.62), M.planks, 0, -0.75, 0.45, pivot); // blade
  box(B(0.08, 0.08, 0.95), M.log, 0, 0.82, -0.4, pivot); // tiller
  box(B(0.11, 0.11, 0.16), M.rope, 0, 0.82, -0.82, pivot); // grip
  g.userData = { pivot };
  return g;
}

// The drifting door the pet sits on.
export function makeDoor() {
  const g = new THREE.Group();
  box(B(1.0, 0.12, 2.0), mat("door"), 0, 0, 0, g);
  box(B(0.09, 0.08, 0.09), flat(0xe6c35a, { emissive: 0x3a2a08 }), 0.36, 0.09, 0.05, g); // knob
  for (const z of [-0.7, 0.7]) box(B(0.06, 0.05, 0.2), M.metal, -0.49, 0.05, z, g); // hinges
  return g;
}

// The pet: a blocky dog or cat facing +z. userData holds the joints for animatePet.
// a little self-light from their own fur, so the pets stay bright and readable from every side
const glowMat = (name, k, extra = {}) => mat(name, { emissive: 0xffffff, emissiveMap: tex(name), emissiveIntensity: k, ...extra });
const furM = {}, creamM = glowMat("furCream", 0.3);
export function makePet(kind) {
  furM.dog ??= glowMat("furDog", 0.32); furM.cat ??= glowMat("furCat", 0.32);
  const g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group(), jaw = new THREE.Group();
  const F = furM[kind], cat = kind === "cat";
  g.add(body);
  const bw = cat ? 0.24 : 0.3, bh = cat ? 0.22 : 0.27, bl = cat ? 0.5 : 0.56, legH = cat ? 0.2 : 0.22;
  body.position.y = legH + bh / 2;
  box(B(bw, bh, bl), F, 0, 0, 0, body);
  box(B(bw * 0.8, bh * 0.5, bl * 0.55), creamM, 0, -bh * 0.3, bl * 0.12, body); // pale chest/belly
  box(B(bw + 0.03, 0.05, 0.07), flat(cat ? 0x3a7fe0 : 0xe0484f), 0, bh * 0.25, bl / 2 - 0.02, body); // collar
  box(B(0.05, 0.06, 0.02), flat(0xf2c64a, { emissive: 0x40300a }), 0, bh * 0.05, bl / 2 + 0.02, body); // tag
  const hs = cat ? 0.25 : 0.28;
  head.position.set(0, bh * 0.45, bl / 2 + hs * 0.25); body.add(head);
  box(B(hs, hs * 0.92, hs * 0.9), F, 0, hs * 0.3, hs * 0.2, head);
  const snoutL = cat ? 0.07 : 0.14;
  box(B(hs * 0.55, hs * 0.34, snoutL), creamM, 0, hs * 0.12, hs * 0.65 + snoutL / 2 - 0.02, head);
  box(B(0.06, 0.045, 0.04), flat(0x2a1c18), 0, hs * 0.26, hs * 0.65 + snoutL - 0.005, head); // nose
  jaw.position.set(0, 0, hs * 0.62); head.add(jaw);
  box(B(hs * 0.48, 0.045, snoutL * 0.9), creamM, 0, -0.02, snoutL * 0.45, jaw);
  box(B(hs * 0.3, 0.02, snoutL * 0.5), flat(0xd8606a), 0, 0.006, snoutL * 0.5, jaw); // tongue
  for (const sx of [-1, 1]) { // eyes: black with a white glint, set wide (cute)
    box(B(0.055, 0.065, 0.02), flat(0x111418), sx * hs * 0.26, hs * 0.42, hs * 0.66, head);
    box(B(0.022, 0.022, 0.01), new THREE.MeshBasicMaterial({ color: 0xffffff }), sx * hs * 0.26 + 0.012, hs * 0.45, hs * 0.675, head);
  }
  const ears = [];
  for (const sx of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(sx * hs * 0.36, hs * 0.72, hs * 0.12); head.add(e);
    if (cat) { box(B(0.09, 0.1, 0.05), F, 0, 0.05, 0, e); box(B(0.045, 0.06, 0.02), flat(0xf0a0a8), 0, 0.04, 0.03, e); box(B(0.05, 0.04, 0.05), F, 0, 0.12, 0, e); }
    else box(B(0.07, 0.19, 0.13), mat("furDog", { color: 0x9a6040 }), sx * 0.04, -0.07, 0, e);
    e.userData.sx = sx; ears.push(e);
  }
  const legs = [];
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const L = new THREE.Group(); L.position.set(sx * (bw / 2 - 0.05), legH, sz * (bl / 2 - 0.08)); g.add(L);
    box(B(0.085, legH, 0.085), F, 0, -legH / 2, 0, L);
    box(B(0.09, 0.05, 0.1), creamM, 0, -legH + 0.025, 0.01, L); // paw
    L.userData.front = sz > 0; L.userData.sx = sx; legs.push(L);
  }
  tail.position.set(0, bh * 0.25, -bl / 2); body.add(tail);
  if (cat) { box(B(0.06, 0.06, 0.24), F, 0, 0.06, -0.1, tail); box(B(0.06, 0.24, 0.06), F, 0, 0.2, -0.22, tail); box(B(0.065, 0.06, 0.065), creamM, 0, 0.34, -0.22, tail); }
  else { const t1 = box(B(0.07, 0.07, 0.3), F, 0, 0.06, -0.12, tail); t1.rotation.x = -0.7; box(B(0.075, 0.075, 0.08), creamM, 0, 0.17, -0.24, tail); }
  g.userData = { kind, body, head, tail, jaw, ears, legs, bh, legH, walk: 0, sit: 0, sad: 0 };
  return g;
}
// s: { speed (m/s), sit, bark 0..1 (mouth), sad, happy, pant, lookUp, headYaw }
export function animatePet(g, s, t, dt) {
  const u = g.userData;
  u.walk += dt * s.speed * 9;
  u.sit += ((s.sit ? 1 : 0) - u.sit) * Math.min(1, dt * 6);
  u.sad += ((s.sad ? 1 : 0) - u.sad) * Math.min(1, dt * 2);
  const moving = s.speed > 0.15;
  for (const L of u.legs) {
    const swing = moving ? Math.sin(u.walk + (L.userData.front ? 0 : Math.PI) + (L.userData.sx > 0 ? Math.PI : 0)) * 0.6 : 0;
    L.rotation.x = swing * (1 - u.sit) + (L.userData.front ? 0 : u.sit * -1.3);
  }
  u.body.rotation.x = -u.sit * 0.55;
  u.body.position.y = u.legH + u.bh / 2 - u.sit * 0.06 + (moving ? Math.abs(Math.sin(u.walk)) * 0.02 : 0);
  u.body.position.z = -u.sit * 0.06;
  const wagRate = s.happy ? 22 : u.sad > 0.5 ? 2 : 11, wagAmp = s.happy ? 0.8 : 0.5 * (1 - u.sad);
  u.tail.rotation.y = Math.sin(t * wagRate) * wagAmp;
  u.tail.rotation.x = u.sad * 0.9;
  const barkK = s.bark || 0;
  u.jaw.rotation.x = barkK * 0.55 + (s.pant ? 0.12 + Math.sin(t * 14) * 0.05 : 0);
  u.head.rotation.x = u.sad * 0.45 - barkK * 0.25 + u.sit * 0.45 - (s.lookUp || 0) * 0.3 + Math.sin(t * 1.7) * 0.03;
  u.head.rotation.y = Math.sin(t * 0.6) * 0.18 * (1 - barkK) + (s.headYaw || 0);
  for (const e of u.ears) e.rotation.z = e.userData.sx * (u.kind === "cat" ? -u.sad * 0.6 : 0.15 + u.sad * 0.35 + Math.sin(t * 3) * 0.05);
}

// A small sandbank: blocky sand cells in an ellipse (rx, rz), a raised middle, a leaning palm and four coconuts.
export function sandbankTop(lx, lz, rx, rz) { // ground height on the bank (bank-local) or null
  const x = Math.round(lx), z = Math.round(lz), e = Math.hypot(x / rx, z / rz);
  if (e >= 1) return null;
  return e < 0.55 ? 0.75 : 0.35;
}
export const COCONUT_SPOTS = [[-1.2, 0.6], [-0.6, -1.1], [1.4, 0.9], [-1.8, -0.3]];
export function makeSandbank(rx, rz) {
  const g = new THREE.Group(), sand = mat("sand"), wet = mat("sand", { color: 0xd8c08a }), coco = mat("coconut");
  for (let x = -Math.ceil(rx); x <= Math.ceil(rx); x++) for (let z = -Math.ceil(rz); z <= Math.ceil(rz); z++) {
    const top = sandbankTop(x, z, rx, rz);
    if (top === null) continue;
    const hgt = top + 2;
    box(B(1, hgt, 1), top > 0.5 ? sand : wet, x, top - hgt / 2, z, g);
  }
  // palm: a leaning trunk of log blocks and a crown of leaf slabs
  const trunk = new THREE.Group(); trunk.position.set(0.3, 0.75, -0.2); g.add(trunk);
  let px = 0, py = 0;
  for (let i = 0; i < 6; i++) { const w = 0.42 - i * 0.03; box(B(w, 0.75, w), M.log, px, py + 0.37, 0, trunk); px += 0.1 + i * 0.03; py += 0.72; }
  const crown = new THREE.Group(); crown.position.set(px, py + 0.1, 0); trunk.add(crown);
  box(B(0.7, 0.4, 0.7), M.leaf, 0, 0, 0, crown);
  for (let k = 0; k < 7; k++) {
    const arm = new THREE.Group(); arm.rotation.y = (k / 7) * Math.PI * 2 + 0.3; crown.add(arm);
    const l1 = box(B(1.2, 0.1, 0.5), M.leaf, 0.75, 0.05, 0, arm); l1.rotation.z = -0.25;
    const l2 = box(B(0.9, 0.1, 0.38), M.leaf, 1.6, -0.3, 0, arm); l2.rotation.z = -0.6;
  }
  for (let k = 0; k < 3; k++) box(B(0.26, 0.26, 0.26), coco, Math.cos(k * 2.1) * 0.3, -0.3, Math.sin(k * 2.1) * 0.3, crown);
  const coconuts = [];
  for (const [x, z] of COCONUT_SPOTS) { const c = box(B(0.3, 0.3, 0.3), coco, x, sandbankTop(x, z, rx, rz) + 0.15, z, g); c.rotation.y = x * 2; coconuts.push(c); }
  box(B(0.12, 0.04, 0.1), flat(0xf6d6c8), 1.1, 0.77, -0.7, g); // a shell
  const star = new THREE.Group(); star.position.set(-0.4, 0.37, 1.9); g.add(star); // a starfish
  for (let i = 0; i < 5; i++) { const arm = new THREE.Group(); arm.rotation.y = i * 1.2566; box(B(0.22, 0.04, 0.07), flat(0xf08a4a), 0.11, 0, 0, arm); star.add(arm); }
  g.userData = { coconuts };
  return g;
}

// Wreckage: a piece of a wing floating flat, and a sturdy crate with a red band (loot).
export function makeWing() {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) box(B(1.2, 0.22 - i * 0.03, 2.2 - i * 0.35), M.paint, i * 1.15, 0, -i * 0.25, g);
  box(B(0.8, 0.6, 1.1), M.metal, 1.4, -0.3, 0.5, g); // engine pod, half under water
  box(B(0.6, 0.06, 0.2), flat(0xe8484f), 3.3, 0.1, -0.6, g);
  return g;
}
export function makeWreckCrate() {
  const g = new THREE.Group();
  box(B(0.8, 0.7, 0.8), mat("crate"), 0, 0, 0, g);
  box(B(0.82, 0.14, 0.82), flat(0xd84a3a), 0, 0.12, 0, g);
  for (const x of [-0.25, 0.25]) box(B(0.06, 0.72, 0.82), M.metal, x, 0, 0, g);
  return g;
}
export function makeCoconut() {
  const g = new THREE.Group(); box(B(0.2, 0.2, 0.2), mat("coconut"), 0, 0, 0, g);
  for (const [x, y] of [[-0.04, 0.03], [0.04, 0.03], [0, -0.03]]) box(B(0.035, 0.035, 0.01), flat(0x2a1a10), x, y, 0.1, g);
  return g;
}
export function makeNails() {
  const g = new THREE.Group();
  for (let i = 0; i < 4; i++) { const n = new THREE.Group(); n.position.x = (i - 1.5) * 0.035; n.rotation.z = (i - 1.5) * 0.25; g.add(n); box(B(0.015, 0.11, 0.015), M.metal, 0, 0, 0, n); box(B(0.04, 0.012, 0.04), M.metal, 0, 0.055, 0, n); }
  return g;
}
export function makeRod() {
  const g = new THREE.Group();
  box(B(0.025, 0.025, 0.95), M.stick, 0, 0, -0.38, g);
  box(B(0.06, 0.07, 0.07), M.metal, 0, -0.045, 0.02, g); // reel
  box(B(0.02, 0.02, 0.02), M.metal, 0, 0.015, -0.84, g);
  return g;
}
export function makeClothRoll() { const g = new THREE.Group(); box(B(0.3, 0.1, 0.1), clothM, 0, 0, 0, g); box(B(0.04, 0.12, 0.12), M.rope, 0, 0, 0, g); return g; }
