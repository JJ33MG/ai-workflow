// The things that stand on and beside the road: logs, rocks, gates, barrels, crates, snowmen, boards, poles and straw bales.
// One instanced mesh per kind; what a car drives over flies away for real (only the picture: the crash itself is in physics.js).
import * as THREE from "three";
import { Builder, M } from "./world.js";
import { patch } from "./shade.js";

const cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), box = (w, h, d) => new THREE.BoxGeometry(w, h, d), ball = (r, n = 12) => new THREE.SphereGeometry(r, n, n * 0.7 | 0);
const PLAIN = [0.6, 0.285, 0.02, 0.02]; // a cream spot on the sign sheet, so posts can share its material
function shapes(kit) {
  const snow = kit.key === "snow", cap = kit.cap, S = {}, make = (k, fn) => { const b = new Builder(); fn(b); S[k] = b.build(); };
  make("log", (b) => { b.add(cyl(0.36, 0.40, 1, 12), snow ? "#4a3424" : "#8a6a4c", M(0, 0.34, 0, 0, 0, Math.PI / 2)); for (const e of [-1, 1]) b.add(cyl(0.33, 0.33, 0.01, 12), "#c79a68", M(e * 0.503, 0.34, 0, 0, 0, Math.PI / 2)); if (snow) b.add(box(0.96, 0.12, 0.4), cap, M(0, 0.70, 0)); for (const [x, a] of [[-0.3, 0.6], [0.15, -0.7]]) b.add(cyl(0.05, 0.09, 0.5, 6), snow ? "#3b291d" : "#77593e", M(x, 0.6, 0.12, 0, a, 0)); });
  make("post", (b) => { for (let i = 0; i < 6; i++) b.add(cyl(0.2, 0.21, 0.62, 10), i % 2 ? "#f6efe0" : "#e5402f", M(0, 0.3 + i * 0.62, 0)); b.add(cyl(0.27, 0.3, 0.3, 10), cap, M(0, 0.1, 0)); });
  make("bar", (b) => { b.add(box(7.7, 0.34, 0.22), "#5b4030", M(0, 3.75, 0)); if (snow) b.add(box(7.7, 0.12, 0.3), cap, M(0, 3.97, 0)); for (const e of [-1, 1]) { b.add(box(0.75, 0.75, 0.08), "#ffc94d", M(e * 2.1, 3.35, -0.12, 0, 0, Math.PI / 4)); b.add(box(0.5, 0.5, 0.1), "#20262d", M(e * 2.1, 3.35, -0.12, 0, 0, Math.PI / 4)); } });
  make("block", (b) => { const g = new THREE.IcosahedronGeometry(0.95, 0); b.add(g, "#9fd0e2", M(0, 0.32, 0, 0.3, 0.4)); b.add(new THREE.IcosahedronGeometry(0.62, 0), "#dff2f8", M(0.1, 0.82, 0.05, 1, 0.2)); });
  make("barrel", (b) => { b.add(cyl(0.34, 0.34, 0.92, 14), "#e5552f", M(0, 0.46, 0)); b.add(cyl(0.352, 0.352, 0.24, 14), "#f8efdc", M(0, 0.5, 0)); for (const y of [0.05, 0.31, 0.69, 0.88]) b.add(cyl(0.365, 0.365, 0.045, 14), "#b83c1e", M(0, y, 0)); b.add(cyl(0.3, 0.3, 0.02, 14), snow ? cap : "#6f2a18", M(0, 0.925, 0)); });
  make("crate", (b) => { b.add(box(0.86, 0.86, 0.86), "#a87a4a", M(0, 0.43, 0)); for (const y of [0.06, 0.8]) b.add(box(0.94, 0.12, 0.94), "#7c5632", M(0, y, 0)); for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) b.add(box(0.12, 0.86, 0.12), "#7c5632", M(x, 0.43, z)); });
  make("snowman", (b) => { b.add(ball(0.55), "#f4f7fb", M(0, 0.42, 0)); b.add(ball(0.4), "#f4f7fb", M(0, 1.05, 0)); b.add(ball(0.28), "#f8fafc", M(0, 1.55, 0)); b.add(new THREE.ConeGeometry(0.06, 0.34, 7), "#f07a2a", M(0, 1.55, -0.38, 0, -Math.PI / 2)); for (const e of [-1, 1]) { b.add(ball(0.04, 6), "#15181d", M(e * 0.1, 1.63, -0.25)); b.add(cyl(0.02, 0.03, 0.75, 5), "#4a3424", M(e * 0.62, 1.25, 0, 0, 0, e * -1.0)); } b.add(cyl(0.29, 0.31, 0.1, 12), "#d8402e", M(0, 1.33, 0)); b.add(box(0.12, 0.42, 0.06), "#d8402e", M(0.16, 1.14, -0.36)); b.add(cyl(0.3, 0.3, 0.04, 12), "#20262d", M(0, 1.76, 0)); b.add(cyl(0.19, 0.2, 0.3, 12), "#20262d", M(0, 1.92, 0)); });
  make("pumpkin", (b) => { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.add(new THREE.SphereGeometry(0.26, 9, 8).scale(1, 1.25, 1), i % 2 ? "#e8701c" : "#d65f12", M(Math.sin(a) * 0.23, 0.34, Math.cos(a) * 0.23)); } b.add(cyl(0.05, 0.08, 0.26, 6), "#4d5a2a", M(0.02, 0.74, 0, 0, 0.25)); });
  make("bale", (b) => { b.add(box(2.15, 1.05, 0.95), snow ? "#c9a45c" : "#d3a552", M(0, 0.5, 0)); for (const x of [-0.55, 0.55]) b.add(box(0.06, 1.08, 0.99), "#8a4a2c", M(x, 0.5, 0)); if (snow) b.add(box(2.18, 0.14, 1.0), cap, M(0, 1.06, 0)); });
  const cloth = (k, fn) => { const b = new Builder(); fn(b); S[k] = b.build(); };
  for (const [k, uv] of [["boardL", [0.5, 0, -0.5, 0.5]], ["boardR", [0, 0, 0.5, 0.5]]]) cloth(k, (b) => { for (const e of [-0.75, 0.75]) b.add(box(0.09, 1.7, 0.09), "#5b4a3c", M(e, 0.7, -0.06), PLAIN); b.add(box(2.1, 0.92, 0.05), "#20262d", M(0, 1.25, -0.03), PLAIN); b.add(new THREE.PlaneGeometry(2, 0.84), "#ffffff", M(0, 1.25, 0.012), uv); });
  cloth("pole", (b) => { b.add(cyl(0.035, 0.05, 1.9, 5), snow ? "#e8452f" : "#7c5a3e", M(0, 0.65, 0), PLAIN); b.add(cyl(0.054, 0.054, 0.26, 5), snow ? "#fff6e0" : "#ffd23f", M(0, 1.35, 0), PLAIN); });
  cloth("flag", (b) => { b.add(cyl(0.035, 0.05, 1.9, 5), "#e8452f", M(0, 0.8, 0), PLAIN); b.add(cyl(0.052, 0.052, 0.22, 5), "#fff6e0", M(0, 1.45, 0), PLAIN); b.add(new THREE.PlaneGeometry(0.75, 0.45), "#ffffff", M(0, 1.5, -0.38, Math.PI / 2), [0.5, 0, 0.5, 0.5]); });
  make("lantern", (b) => { b.add(cyl(0.05, 0.07, 1.7, 6), "#3b2f28", M(0, 0.6, 0)); b.add(new THREE.ConeGeometry(0.26, 0.2, 6), "#2a2522", M(0, 1.86, 0)); b.add(cyl(0.15, 0.12, 0.34, 8), "#ffb25a", M(0, 1.6, 0)); });
  cloth("mast", (b) => { b.add(cyl(0.045, 0.07, 5.4, 6), "#f4efe4", M(0, 2.4, 0), PLAIN); for (let i = 0; i < 4; i++) b.add(box(1.15 - i * 0.12, 0.72, 0.03), i % 2 ? "#fff6e0" : "#f2432c", M((1.15 - i * 0.12) / 2 + 0.04, 4.7 - i * 0.74, 0), PLAIN); });
  cloth("arrow", (b) => { b.add(cyl(0.05, 0.06, 2.1, 6), "#5b4a3c", M(0, 0.95, 0), PLAIN); b.add(box(0.62, 0.62, 0.05), "#ffc94d", M(0, 1.75, 0, 0, 0, Math.PI / 4), PLAIN); b.add(box(0.38, 0.38, 0.07), "#20262d", M(0, 1.75, 0, 0, 0, Math.PI / 4), PLAIN); });
  return S;
}

export function makeItems(T, kit, signTex, rock, lampOn = () => {}) {
  const root = new THREE.Group(), S = shapes(kit), solid = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { key: "plain" }), cloth = patch(new THREE.MeshLambertMaterial({ map: signTex, vertexColors: true, side: THREE.DoubleSide }), { key: "cloth", out: "outgoingLight+=diffuseColor.rgb*.10*uLamp;" }), lamp = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { key: "lamp", out: "outgoingLight+=diffuseColor.rgb*step(.5,diffuseColor.r)*(.4+2.6*uLamp);" });
  const { items, easy } = T.scenery, groups = new Map(), slot = [], flying = [], q = new THREE.Matrix4(), e = new THREE.Euler(), v = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Quaternion();
  // per kind and per stretch of road, so what is far away costs nothing
  items.forEach((it, i) => { const k = it.kind + ":" + Math.floor(it.s / 300); let g = groups.get(k); if (!g) groups.set(k, g = { kind: it.kind, list: [] }); slot[i] = [g, g.list.length]; g.list.push(i); });
  for (const g of groups.values()) { const isRock = g.kind === "rock", m = g.mesh = new THREE.InstancedMesh(isRock ? rock.g : S[g.kind], isRock ? rock.mat : g.kind === "lantern" ? lamp : /board|pole|flag|arrow|mast/.test(g.kind) ? cloth : solid, g.list.length); m.castShadow = m.receiveShadow = true; root.add(m); }
  const matrix = (it) => { const s = it.k ?? 1; v.set(it.kind === "log" ? it.len : s, s, s); return q.compose(P.set(it.x, it.y + (it.kind === "rock" ? -s * 0.02 : 0), it.z), Q.setFromEuler(e.set(0, it.h + it.a, 0)), v); }, ZERO = new THREE.Matrix4().makeScale(0, 0, 0).setPosition(0, -500, 0);
  const put = (i, m) => { const [g, n] = slot[i]; g.mesh.setMatrixAt(n, m); g.mesh.instanceMatrix.needsUpdate = true; };
  const api = {
    root,
    reset(level) { flying.length = 0; items.forEach((it, i) => put(i, level === "beginner" && easy.items.has(i) ? ZERO : matrix(it))); items.forEach((it, i) => { if (it.kind === "lantern") lampOn(i, true); }); for (const g of groups.values()) g.mesh.computeBoundingSphere(); },
    /** Knocked over: away with the car's speed. */
    knock({ item, vx, vz, dx = 0, dz = 0 }) { const it = items[item], r = Math.random, heavy = it.kind === "snowman"; if (it.kind === "lantern") lampOn(item, false);
      if (it.kind === "log") { flying.push({ i: item, it, log: true, x: it.x + dx, y: it.y + 0.34, z: it.z + dz, vx: vx * 1.12 + Math.cos(it.h) * Math.sign(it.d) * 7, vy: 1.6, vz: vz * 1.12 - Math.sin(it.h) * Math.sign(it.d) * 7, a: it.h + it.a, rx: 0, rz: 0, wx: Math.hypot(vx, vz) / 0.38, wz: 0, wy: (r() - 0.5) * 1.6, t: 0 }); slot[item][0].mesh.frustumCulled = false; return; }
      flying.push({ i: item, it, x: it.x + dx, y: it.y, z: it.z + dz, vx: vx * (0.7 + r() * 0.45) + (r() - 0.5) * 5, vy: 3.5 + r() * 4.5, vz: vz * (0.7 + r() * 0.45) + (r() - 0.5) * 5, a: it.h + it.a, rx: 0, rz: 0, wx: (r() - 0.3) * 12, wz: (r() - 0.5) * 12, t: 0, heavy }); slot[item][0].mesh.frustumCulled = false; },
    step(dt) {
      for (let n = flying.length - 1; n >= 0; n--) { const f = flying[n]; f.t += dt; f.vy -= 17 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.rx += f.wx * dt; f.rz += f.wz * dt; if (f.log) f.a += f.wy * dt; const g = T.locate(f.x, f.z, f.it.s), y = T.height(g.s, g.d, f.x, f.z, 0) + (f.log ? 0.34 : 0.2); if (f.log && f.y < y) { f.y = y; f.vy = Math.abs(f.vy) * 0.25; const b = 1 - 0.8 * dt; f.vx *= b; f.vz *= b; f.wx = Math.hypot(f.vx, f.vz) / 0.38; } else if (f.y < y) { f.y = y; f.vy = Math.abs(f.vy) * 0.35; f.vx *= 0.6; f.vz *= 0.6; f.wx *= 0.5; f.wz *= 0.5; }
        const k = (f.it.k ?? 1) * (f.heavy ? Math.max(0, 1 - f.t * 0.9) : 1) * Math.min(1, Math.max(0, (6 - f.t) * 2)); if (k > 0.01 && f.log) { Q.setFromEuler(e.set(f.rx, f.a, 0, "YXZ")); P.set(0, -0.34 * k, 0).applyQuaternion(Q); put(f.i, q.compose(P.set(f.x + P.x, f.y + P.y, f.z + P.z), Q, v.set(f.it.len * k, k, k))); } else put(f.i, k <= 0.01 ? ZERO : q.compose(P.set(f.x, f.y, f.z), Q.setFromEuler(e.set(f.rx, f.a, f.rz, "XYZ")), v.set(k, k, k))); if (k <= 0.01) flying.splice(n, 1); }
    },
  };
  return api;
}
