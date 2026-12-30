// The autumn forest: wet mud, puddles, red and golden leaves, mist between the hills. Loaded only when a course there is chosen.
import * as THREE from "three";
import { rng } from "./logic.js";
import { earthMaterial, farLand, smooth } from "./earth.js";

/** One sheet: left a bunch of leaves (nearly white, coloured per tree), right a bark strip and plain white. */
function sheet() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d"), r = rng(21);
  g.fillStyle = "rgba(190,150,110,0.004)"; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 520; i++) { const a = r() * 6.28, R = Math.sqrt(r()) * 112 * (0.8 + 0.2 * Math.sin(a * 5 + 1)), x = 128 + Math.cos(a) * R, y = 128 + Math.sin(a) * R, v = 0.52 + 0.48 * r() * (1.15 - R / 260), s = 5 + r() * 7; g.fillStyle = `rgb(${255 * v | 0},${(226 + r() * 29) * v | 0},${(205 + r() * 40) * v | 0})`; g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.beginPath(); g.moveTo(0, -s); g.quadraticCurveTo(s * 0.75, -s * 0.1, 0, s); g.quadraticCurveTo(-s * 0.75, -s * 0.1, 0, -s); g.fill(); g.restore(); }
  for (let x = 256; x < 512; x += 2) { const v = 120 + r() * 120 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 2, 256); } for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(20,16,14,${0.3 + r() * 0.5})`; g.fillRect(256 + r() * 250, r() * 256, 4 + r() * 18, 2 + r() * 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** A leafy tree: trunk, a few limbs and a crown of leaf bunches. Colours a and b mix from the shade inside to the top. */
function leafy(seed, { bark, a, b, crown = 0.30, low = 0.36, n = 48, thick = 0.022 }) {
  const r = rng(seed), pos = [], nor = [], uv = [], col = [], idx = [], A = new THREE.Color(a), B = new THREE.Color(b), K = new THREE.Color(bark), q = new THREE.Color();
  const push = (P, N, T, C) => { const o = pos.length / 3; for (let i = 0; i < 4; i++) { pos.push(...P[i]); nor.push(...N[i]); uv.push(...T[i]); col.push(...C[i]); } idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); };
  const limb = (p0, p1, r0, r1) => { const d = new THREE.Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]).normalize(), u = new THREE.Vector3(d.y, -d.x, 0.3).normalize(), w = u.clone().cross(d); for (let k = 0; k < 6; k++) { const f = (j, p, R) => { const t = j / 6 * 6.283, x = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)); return [[p[0] + x.x * R, p[1] + x.y * R, p[2] + x.z * R], [x.x, x.y, x.z]]; }, [e, E] = [f(k, p0, r0), f(k + 1, p0, r0)], [h, H] = [f(k, p1, r1), f(k + 1, p1, r1)]; push([e[0], E[0], h[0], H[0]], [e[1], E[1], h[1], H[1]], [[0.55 + k * 0.07, 0.05], [0.62 + k * 0.07, 0.05], [0.55 + k * 0.07, 0.95], [0.62 + k * 0.07, 0.95]], [0, 1, 2, 3].map((i) => { const s = i < 2 ? 0.75 : 1; return [K.r * s, K.g * s, K.b * s]; })); } };
  limb([0, -0.05, 0], [0.01, low + 0.12, 0], thick, thick * 0.72); limb([0.01, low + 0.12, 0], [0, 0.84, 0.01], thick * 0.72, thick * 0.2);
  for (let i = 0; i < 4; i++) { const t = i * 1.7 + r(), y = low - 0.02 + i * 0.09; limb([0, y, 0], [Math.sin(t) * crown * 0.62, y + 0.15, Math.cos(t) * crown * 0.62], thick * 0.42, thick * 0.12); }
  const mid = low + (1 - low) * 0.5, H = (1 - low) * 0.5;
  for (let i = 0; i < n; i++) {
    const v = 1 - 2 * (i + 0.5) / n, t = i * 2.39996 + r() * 0.5, k = Math.sqrt(1 - v * v), R = 0.62 + 0.38 * Math.sqrt(r()), lump = 0.86 + 0.24 * Math.sin(t * 3 + v * 5), c = [Math.sin(t) * k * crown * R * lump, mid + v * H * R * 0.96, Math.cos(t) * k * crown * R * lump], N = new THREE.Vector3(c[0] / crown, (c[1] - mid) / H + 0.35, c[2] / crown).normalize();
    const e = 0.072 + r() * 0.045, turn = r() * 6.28, up = new THREE.Vector3(Math.cos(turn), Math.sin(turn), r() - 0.5).normalize(), u = up.clone().cross(N).normalize(), w = N.clone().cross(u), tilt = 0.5; u.addScaledVector(N, (r() - 0.5) * tilt).normalize(); w.addScaledVector(N, (r() - 0.5) * tilt).normalize();
    const o = 0.42 + 0.58 * smooth(-0.9, 0.7, v) * R, m = q.copy(A).lerp(B, Math.min(1, r() * 0.7 + 0.3 * (v + 1) / 2)); const C = [m.r * o, m.g * o, m.b * o];
    push([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([x, y]) => [c[0] + (u.x * x + w.x * y) * e, c[1] + (u.y * x + w.y * y) * e * 0.8, c[2] + (u.z * x + w.z * y) * e]), Array(4).fill([N.x, N.y, N.z]), [[0.02, 0.03], [0.48, 0.03], [0.02, 0.97], [0.48, 0.97]], Array(4).fill(C));
  }
  const g = new THREE.BufferGeometry(); for (const [k, l, m] of [["position", pos, 3], ["normal", nor, 3], ["uv", uv, 2], ["color", col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, m)); g.setIndex(idx); return g;
}

const ground = () => earthMaterial("autumn", {
  puddle: "1.", damp: "1.", shadeCol: "vec3(.40,.36,.42)",
  land: /* glsl */`vec4 lf=texture2D(uNoise,wp*1.7), lg=texture2D(uNoise,wp.yx*.83+.3); // fallen leaves on moss and earth
    alb=mix(vec3(.17,.105,.05),vec3(.17,.20,.06),smoothstep(.46,.62,nA.b)); alb*=.75+.5*nC.b;
    float lk=smoothstep(.40,.62,nB.b+.25*(nA.b-.5)+.12)*(.55+.45*smoothstep(.45,.5,lf.b)); vec3 leaf=mix(vec3(.62,.21,.045),vec3(.74,.42,.07),smoothstep(.40,.60,lg.b)); leaf=mix(leaf,vec3(.42,.09,.03),step(.72,lf.a)); alb=mix(alb,leaf*(.55+.75*lf.b),lk*.85);`,
  road: "rd0=mix(vec3(.115,.070,.040),vec3(.215,.135,.078),nB.b)*(.78+.42*nC.b); rd0=mix(rd0,vec3(.50,.24,.06),step(.93,nC.a)*nearF*.5); gWet=road*.10;",
  rock: "rk=mix(vec3(.13,.125,.115),vec3(.30,.28,.245),r2.b)*(.6+.7*r1.b); rk=mix(rk,vec3(.12,.17,.05),smoothstep(.48,.62,nB.b)*.7);",
});
const hills = (seed) => farLand(seed, (x, z, t, N) => -32 + 26 * N(x * 0.006 + 3, z * 0.006) * smooth(0, 0.18, t) + (N(x * 0.0026 + 5, z * 0.0026 + 2) * 0.7 + N(x * 0.007, z * 0.007 + 4) * 0.3) ** 1.6 * 300 * smooth(0.1, 0.75, t),
  "vec4 e=texture2D(uNoise,vP.xz*.05); alb=mix(vec3(.42,.15,.035),vec3(.52,.32,.06),smoothstep(.42,.60,c.b)); alb=mix(alb,vec3(.10,.15,.05),smoothstep(.50,.62,a.b)*.85); alb*=.45+.95*e.b;", { far: ".62,.40" });

export const AUTUMN = {
  key: "autumn", ground, mountains: hills, back: "#8a5a2c", cap: "#b06a2e",
  rock: "vec4 rn=texture2D(uNoise,vWPos.xz*.19+vWPos.y*.13); vec3 gn=inverseTransformDirection(normalize(vNormal),viewMatrix); diffuseColor.rgb*=mix(vec3(.25,.24,.22)*(.55+.85*rn.b),vec3(.15,.20,.06)*(.6+.7*rn.b),smoothstep(.45,.75,gn.y+(rn.b-.5)*.9));",
  plants: () => ({ geos: [leafy(3, { bark: "#5b4636", a: "#8e2a0c", b: "#ee7a1c" }), leafy(8, { bark: "#4c3b2c", a: "#a8621a", b: "#f6c23a", crown: 0.27, low: 0.30 }), leafy(12, { bark: "#e4ddd0", a: "#8a9a2c", b: "#f0d64c", crown: 0.19, low: 0.38, n: 40, thick: 0.014 })], map: sheet(), shade: 0.36 }),
  house(solid, glow, lamps, m, k, L, b) { // farm house: red boards, white corners, grey roof
    solid.add(b(7, 3.3, 5.4), "#8f3323", L(0, 1.8, 0)); for (const x of [-3.5, 3.5]) for (const z of [-2.7, 2.7]) solid.add(b(0.22, 3.3, 0.22), "#efe6d6", L(x, 1.8, z));
    for (const e of [-1, 1]) solid.add(b(8.1, 0.24, 4.1), "#4a4c50", L(0, 4.55, e * 1.62, 0, e * 0.70)); for (let i = 0; i < 4; i++) for (const e of [-1, 1]) solid.add(b(0.2, 0.62, 4.5 - i * 1.25), "#8f3323", L(e * 3.4, 3.7 + i * 0.52, 0));
    solid.add(b(0.8, 2, 0.8), "#6f5a50", L(2, 5.9, 0.6)); solid.add(b(1.1, 2.1, 0.1), "#efe6d6", L(0, 1.4, 2.76));
    for (const x of [-2, 2]) { glow.add(b(1.2, 1, 0.08), "#ffb765", L(x, 1.95, 2.76)); solid.add(b(0.08, 1, 0.12), "#efe6d6", L(x, 1.95, 2.8)); solid.add(b(1.4, 0.14, 0.14), "#efe6d6", L(x, 1.4, 2.8)); const q = new THREE.Vector3(x * k, 1.9 * k, 3 * k).applyMatrix4(m); lamps.push([q.x, q.y, q.z, 3.8]); }
  },
};
