// Chapter 4 props, built from boxes with the code-drawn textures: the three survivors (Lena, Omar, Captain Vos), their
// islets (with the fuselage that pins Lena, Omar's lean-to and the captain's rock), the crowbar, the gangway, the
// ship on the horizon and a glow for beacons.
import * as THREE from "three";
import { mat } from "./textures.js";
import { Builder } from "./island.js";
import { ISLETS, isletTop, isletBed, ROCK_TOP } from "./islets.js";

const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
function box(geo, m, x, y, z, parent, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.receiveShadow = true;
  if (parent) parent.add(o);
  return o;
}
const flat = (c, extra = {}) => new THREE.MeshLambertMaterial({ color: c, ...extra });
const M = { metal: mat("metal"), log: mat("log"), planks: mat("planks"), rope: mat("rope"), thatch: mat("thatch"), cloth: mat("cloth"), rock: mat("rock"), leaf: mat("palmLeaf"), stick: mat("stick"), stone: mat("stone") };
const darkM = flat(0x1a1410), whiteM = flat(0xffffff);

// ---- the survivors: blocky people that face +z ----
export const LOOKS = {
  lena: { skin: 0xf2c39b, shirt: 0xd9534f, pants: 0x3b5b7a, hair: 0x8a4a2a, shoes: 0x4a3426, tail: true },
  omar: { skin: 0xc98d68, shirt: 0x3f9a6a, pants: 0x5a4a3a, hair: 0x231c18, shoes: 0x2a2420, beard: 0x231c18 },
  vos: { skin: 0xe2a982, shirt: 0x2b3f66, pants: 0x2a2a30, hair: 0xd6d6d0, shoes: 0x1a1a1e, beard: 0xd6d6d0, cap: true, buttons: true },
};
export function makePerson(id) {
  const L = LOOKS[id], g = new THREE.Group(), root = new THREE.Group(); g.add(root);
  const skin = flat(L.skin), shirt = flat(L.shirt), pants = flat(L.pants), hair = flat(L.hair), shoes = flat(L.shoes);
  const legs = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(s * 0.12, 0.88, 0); root.add(leg);
    box(B(0.2, 0.8, 0.22), pants, 0, -0.4, 0, leg); box(B(0.21, 0.1, 0.3), shoes, 0, -0.83, 0.04, leg);
    legs.push(leg);
  }
  const body = new THREE.Group(); body.position.y = 0.88; root.add(body);
  box(B(0.5, 0.64, 0.28), shirt, 0, 0.33, 0, body);
  if (L.buttons) for (let i = 0; i < 3; i++) box(B(0.05, 0.05, 0.02), flat(0xf2c94c, { emissive: 0x332200 }), 0.07, 0.48 - i * 0.14, 0.145, body);
  const arms = [];
  for (const s of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(s * 0.33, 0.6, 0); body.add(arm);
    box(B(0.15, 0.58, 0.18), shirt, 0, -0.27, 0, arm); box(B(0.14, 0.12, 0.15), skin, 0, -0.6, 0, arm);
    arm.userData.s = s; arms.push(arm);
  }
  const head = new THREE.Group(); head.position.set(0, 0.66, 0); body.add(head);
  box(B(0.36, 0.38, 0.34), skin, 0, 0.19, 0, head);
  box(B(0.38, 0.1, 0.36), hair, 0, 0.42, -0.01, head);
  box(B(0.38, 0.24, 0.08), hair, 0, 0.27, -0.16, head);
  for (const s of [-1, 1]) { box(B(0.05, 0.05, 0.02), darkM, s * 0.08, 0.23, 0.171, head); box(B(0.04, 0.16, 0.3), hair, s * 0.18, 0.3, -0.02, head); }
  box(B(0.06, 0.04, 0.03), flat(0xb5654f), 0, 0.1, 0.171, head); // mouth
  if (L.tail) box(B(0.12, 0.3, 0.1), hair, 0, 0.2, -0.22, head, 0.3, 0, 0);
  if (L.beard) box(B(0.34, 0.16, 0.06), flat(L.beard), 0, 0.06, 0.17, head);
  if (L.cap) { box(B(0.4, 0.12, 0.38), whiteM, 0, 0.47, 0, head); box(B(0.4, 0.04, 0.14), darkM, 0, 0.42, 0.22, head); box(B(0.12, 0.06, 0.02), flat(0xf2c94c), 0, 0.48, 0.195, head); }
  const rod = new THREE.Group(); box(B(0.035, 0.035, 1.6), M.stick, 0, 0, -0.8, rod); rod.position.set(0, -0.6, 0.05); rod.rotation.x = 0.9; rod.visible = false; arms[1].add(rod);
  const hammer = new THREE.Group(); box(B(0.04, 0.3, 0.04), M.stick, 0, -0.12, 0, hammer); box(B(0.1, 0.07, 0.16), M.metal, 0, -0.28, 0.03, hammer);
  hammer.position.set(0, -0.62, 0.06); hammer.rotation.x = 1.4; hammer.visible = false; arms[1].add(hammer);
  g.userData = { root, legs, arms, body, head, rod, hammer, walk: 0, id, skinM: skin, skin0: L.skin };
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
  return g;
}
// pose: { speed, sit, lie, wave, work, fish, talk, sick }
export function animatePerson(g, s, t, dt) {
  const u = g.userData;
  u.walk += dt * (s.speed || 0) * 3.2;
  const sw = s.speed > 0.15 ? Math.sin(u.walk) * Math.min(0.7, 0.25 + s.speed * 0.2) : 0;
  u.root.rotation.set(s.lie ? -Math.PI / 2 : 0, 0, 0);
  u.root.position.set(0, s.lie ? 0.16 : s.sit ? -0.44 : 0, s.lie ? 0.9 : 0);
  u.legs[0].rotation.x = s.sit ? -1.45 : sw; u.legs[1].rotation.x = s.sit ? -1.45 : -sw;
  const breathe = Math.sin(t * 2.1) * 0.015;
  u.body.position.y = 0.88 + breathe + (s.speed > 0.15 ? Math.abs(Math.cos(u.walk)) * 0.03 : 0);
  let a0 = -sw * 0.8, a1 = sw * 0.8, z0 = 0, z1 = 0;
  if (s.sit) { a0 = a1 = -0.5; }
  if (s.fish) { a0 = -0.9; a1 = -0.9 + Math.sin(t * 0.7) * 0.05; }
  if (s.work) a1 = -1.6 + Math.abs(Math.sin(t * 6)) * 1.3;
  if (s.wave) { z1 = 2.7 + Math.sin(t * 7) * 0.35; a1 = 0; }
  if (s.sick) { a0 = a1 = 0.1; }
  u.arms[0].rotation.set(a0, 0, z0 - 0.04); u.arms[1].rotation.set(a1, 0, z1 + 0.04);
  u.head.rotation.x = s.talk ? Math.sin(t * 9) * 0.08 : s.sick ? 0.25 : s.lookUp ? -0.35 : Math.sin(t * 0.6) * 0.04;
  u.head.rotation.y = s.lookSide ?? Math.sin(t * 0.33 + u.id.length) * 0.25 * (s.speed > 0.15 ? 0 : 1);
  u.rod.visible = !!s.fish; u.hammer.visible = !!s.work;
  u.skinM.color.setHex(u.skin0); if (s.sick) u.skinM.color.lerp(new THREE.Color(0x9ab58a), 0.35);
}

// ---- the islets: sand (or rock) columns, a palm, and each survivor's spot ----
function palmB(Bd, x, y, z, h, lean) {
  let px = x, pz = z;
  for (let i = 0; i < h; i++) { px += lean * (i / h) * 0.35; Bd.box("log", new THREE.Matrix4().makeTranslation(px, y + i + 0.5, pz), [0.55 - i * 0.03, 1.04, 0.55 - i * 0.03], i % 2 ? 0.9 : 1); }
  const top = y + h;
  Bd.box("palmLeaf", new THREE.Matrix4().makeTranslation(px, top + 0.1, pz), [1, 0.6, 1]);
  for (let k = 0; k < 7; k++) {
    const a = k * 0.9, m = new THREE.Matrix4().compose(new THREE.Vector3(px + Math.cos(a) * 1.4, top - 0.2, pz + Math.sin(a) * 1.4),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -a, -0.35, "YXZ")), new THREE.Vector3(1, 1, 1));
    Bd.box("palmLeaf", m, [2.8, 0.15, 0.75], 0.95);
  }
  return { x: px, y: top, z: pz };
}
export function makeIsletLand(i) {
  const I = ISLETS[i], g = new THREE.Group(), Bd = new Builder();
  for (let x = Math.floor(I.x - I.rx * 1.7); x <= I.x + I.rx * 1.7; x++) for (let z = Math.floor(I.z - I.rz * 1.7); z <= I.z + I.rz * 1.7; z++) {
    const tp = isletTop(x, z), bed = isletBed(x, z);
    const top = tp ?? (bed !== null && bed > -2.6 ? bed : null);
    if (top === null) continue;
    const bot = I.kind === "rock" ? -7 : -3.2, tint = tp === null ? 0.82 : 1;
    const name = I.kind === "rock" ? "rock" : "sand";
    Bd.box(name, new THREE.Matrix4().makeTranslation(x, (top + bot) / 2, z), [1, top - bot, 1], tint * (0.94 + ((x * 7 + z * 13) % 5) * 0.02), { lo: 0.8 });
  }
  const spot = {};
  if (I.id === "lena") {
    palmB(Bd, I.x - 4, 0.5, I.z - 1, 7, 0.8);
    // a piece of the plane's fuselage, half buried, with a row of windows
    const f = new THREE.Matrix4().compose(new THREE.Vector3(I.x + 1.5, 0.9, I.z - 2.2), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.15, 0.35, 0.12)), new THREE.Vector3(1, 1, 1));
    Bd.box("metal", f, [5.2, 2.0, 2.4], 1.05);
    for (let k = 0; k < 4; k++) { const w = f.clone().multiply(new THREE.Matrix4().makeTranslation(-1.8 + k * 1.15, 0.35, 1.21)); Bd.box("metal", w, [0.42, 0.5, 0.04], 0.35); }
    const st = f.clone().multiply(new THREE.Matrix4().makeTranslation(0, -0.55, 1.22)); Bd.box("metal", st, [5.2, 0.18, 0.04], [0.85, 0.35, 0.3]); // red stripe
    Bd.box("crate", new THREE.Matrix4().makeTranslation(I.x - 1.4, 0.95, I.z + 2.6), [0.7, 0.7, 0.7]);
    spot.person = { x: I.x + 1.6, z: I.z + 1.2, yaw: Math.PI / 2 };
    spot.fire = { x: I.x - 2.5, z: I.z + 2 };
  } else if (I.id === "omar") {
    palmB(Bd, I.x + 3.5, 0.5, I.z - 2, 6, -0.6);
    // a lean-to of driftwood and leaves
    for (const [dx, dz] of [[-1.2, -1], [1.2, -1]]) Bd.box("log", new THREE.Matrix4().makeTranslation(I.x + dx - 1, 1.6, I.z + dz), [0.18, 1.7, 0.18]);
    const roof = new THREE.Matrix4().compose(new THREE.Vector3(I.x - 1, 1.6, I.z + 0.1), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.75, 0, 0)), new THREE.Vector3(1, 1, 1));
    Bd.box("thatch", roof, [3, 0.14, 2.7]);
    for (let k = 0; k < 6; k++) { const a = k * 1.05; Bd.box("rock", new THREE.Matrix4().makeTranslation(I.x + 2 + Math.cos(a) * 0.5, 0.85, I.z + 2 + Math.sin(a) * 0.5), [0.24, 0.18, 0.2], 1.05); }
    spot.person = { x: I.x - 1, z: I.z + 0.2, yaw: Math.PI / 2 };
    spot.fire = { x: I.x + 2, z: I.z + 2 };
  } else {
    // the captain's rock: a flag on a stick, the sea all around
    Bd.box("stick", new THREE.Matrix4().makeTranslation(I.x - 1, ROCK_TOP + 1.2, I.z - 0.6), [0.09, 2.4, 0.09]);
    Bd.box("cloth", new THREE.Matrix4().makeTranslation(I.x - 0.55, ROCK_TOP + 2.05, I.z - 0.6), [0.85, 0.55, 0.04], [1.0, 0.35, 0.32]);
    spot.person = { x: I.x + 0.4, z: I.z + 0.3, yaw: 0 };
    spot.fire = { x: I.x - 1, z: I.z - 0.6 };
  }
  Bd.into(g, false);
  g.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
  // Lena's pinning panel: a separate part that lifts when you pry it with the crowbar
  if (I.id === "lena") {
    // pivots at its far end: the crowbar lifts the end that rests on her
    const px = spot.person.x - 1.0, panel = new THREE.Group(); panel.position.set(px, isletTop(px, spot.person.z) + 0.05, spot.person.z);
    box(B(2.0, 0.12, 1.3), M.metal, 1.0, 0.32, 0, panel, 0, 0, 0.12);
    box(B(2.0, 0.04, 0.12), flat(0xd9534f), 1.0, 0.39, 0.45, panel, 0, 0, 0.12);
    box(B(0.45, 0.4, 0.45), M.planks, px - 0.3, panel.position.y + 0.2, spot.person.z - 0.4, g); // a crate by the panel's foot
    g.add(panel); spot.panel = panel;
  }
  if (I.id === "omar") { const bed = box(B(0.9, 0.08, 1.9), M.thatch, spot.person.x, isletTop(spot.person.x, spot.person.z) + 0.04, spot.person.z, g); bed.rotation.y = Math.PI / 2; }
  g.userData = { islet: I, spot };
  return g;
}

// ---- items and pieces ----
export function makeCrowbar() { // a bent iron bar, the hook end forward
  const g = new THREE.Group();
  box(B(0.035, 0.035, 0.5), M.metal, 0, 0, -0.2, g);
  box(B(0.035, 0.1, 0.035), M.metal, 0, 0.04, -0.46, g, 0.4, 0, 0);
  box(B(0.04, 0.04, 0.06), flat(0xd9534f), 0, 0, 0.04, g);
  return g;
}
export function makeGangwayItem() { const g = new THREE.Group(); for (let i = 0; i < 3; i++) box(B(0.3, 0.025, 0.07), M.planks, 0, i * 0.03, (i - 1) * 0.09, g); box(B(0.04, 0.09, 0.28), M.rope, 0.1, 0.03, 0, g); return g; }
// a walkway of planks between two points (local: from the origin along +z, `len` long)
export function makeGangway(len) {
  const g = new THREE.Group(), n = Math.max(2, Math.round(len / 0.32));
  for (let i = 0; i < n; i++) box(B(0.95, 0.06, 0.28), M.planks, 0, 0, (i + 0.5) * (len / n), g, 0, (i % 3 - 1) * 0.03, 0);
  for (const s of [-1, 1]) box(B(0.06, 0.08, len), M.log, s * 0.46, 0.05, len / 2, g);
  return g;
}
// the ship that finally comes: a small coaster with a red hull, a white wheelhouse and a smoking funnel; faces +z
export function makeShip() {
  const g = new THREE.Group();
  const hull = flat(0x8a2a24), dark = flat(0x22262a), white = flat(0xe9ecee), yel = flat(0xf2c94c), win = flat(0x30404a);
  box(B(7, 2.2, 30), hull, 0, 0.4, 0, g); box(B(7.2, 0.9, 30.4), dark, 0, 1.9, 0, g);
  box(B(5, 1.6, 6), hull, 0, 0.2, 16, g, 0.25, 0, 0); // bow
  box(B(5.6, 3.2, 6), white, 0, 3.9, -9, g); box(B(4.6, 1.8, 4), white, 0, 6.4, -9.5, g);
  for (let i = 0; i < 4; i++) box(B(0.8, 0.6, 0.05), win, -1.6 + i * 1.05, 6.6, -7.48, g);
  box(B(1.6, 3.4, 1.6), yel, 0, 8.6, -11.5, g); box(B(1.7, 0.6, 1.7), dark, 0, 10.5, -11.5, g);
  for (const x of [-3.4, 3.4]) box(B(0.1, 0.9, 28), white, x, 2.8, 0, g); // rails
  box(B(7, 0.9, 0.1), white, 0, 2.8, -14.9, g); box(B(7.2, 0.12, 0.3), dark, 0, 3.3, -14.9, g); // the stern rail
  for (let i = 0; i < 3; i++) box(B(4.6, 1.6, 4.2), [flat(0x2e6fa8), flat(0xd98a2b), flat(0x4a9a5a)][i], 0, 3.1, 2 + i * 4.6, g); // containers
  box(B(0.2, 7, 0.2), dark, 0, 7, 9, g);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  return g;
}
// a soft round glow (beacons, the signal fire)
let glowT = null;
export function glowSprite(color = "255,90,70") {
  if (!glowT) glowT = {};
  if (!glowT[color]) {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 1, 32, 32, 32);
    gr.addColorStop(0, `rgba(${color},1)`); gr.addColorStop(0.3, `rgba(${color},0.45)`); gr.addColorStop(1, `rgba(${color},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    glowT[color] = new THREE.CanvasTexture(c); glowT[color].colorSpace = THREE.SRGBColorSpace;
  }
  return new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT[color], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
}
