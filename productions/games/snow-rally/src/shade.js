// One light for the whole scene: the time of day drives the sky, the sun, the fog and the car lights together.
import * as THREE from "three";

const C = (h) => new THREE.Color(h);
// t: 0 late afternoon, .36 sunset, .58 dusk, .74 blue night, 1 polar night with northern lights
const SNOW = [
  { t: 0.00, el: 15, az: 16, sun: C("#ffdcae"), si: 4.6, sky: C("#9fc0ea"), gnd: C("#c9b8b4"), hi: 1.5, zen: C("#3f74b4"), hor: C("#e8d6c4"), glow: C("#ffc98a"), fog: C("#c9cfdd"), fs: C("#ffd7a2"), dens: 1.0, exp: 0.86, stars: 0, aur: 0, lamp: 0.0 },
  { t: 0.30, el: 9, az: 20, sun: C("#ffbf78"), si: 4.6, sky: C("#8fa9dc"), gnd: C("#c49f9c"), hi: 1.35, zen: C("#3a62a4"), hor: C("#f2c39a"), glow: C("#ffa75a"), fog: C("#c2b9cc"), fs: C("#ffba78"), dens: 1.1, exp: 0.92, stars: 0, aur: 0, lamp: 0.12 },
  { t: 0.47, el: 4.5, az: 24, sun: C("#ff9256"), si: 3.3, sky: C("#8c9fd0"), gnd: C("#a8909a"), hi: 1.3, zen: C("#33478c"), hor: C("#f09a80"), glow: C("#ff7d45"), fog: C("#a9a0bd"), fs: C("#ff9668"), dens: 1.15, exp: 1.0, stars: 0.05, aur: 0, lamp: 0.5 },
  { t: 0.60, el: 1.0, az: 26, sun: C("#ff7a5a"), si: 0.5, sky: C("#7389c6"), gnd: C("#6b6a90"), hi: 1.2, zen: C("#1f2f6b"), hor: C("#c9748c"), glow: C("#ff6a50"), fog: C("#7a76ac"), fs: C("#d8788a"), dens: 1.15, exp: 1.08, stars: 0.35, aur: 0.1, lamp: 1 },
  { t: 0.74, el: 24, az: -30, sun: C("#9db9ff"), si: 0.85, sky: C("#4a66b4"), gnd: C("#2c3a66"), hi: 0.86, zen: C("#0c1a45"), hor: C("#3f5a96"), glow: C("#5d74b8"), fog: C("#38508a"), fs: C("#5a72b2"), dens: 1.2, exp: 1.12, stars: 0.9, aur: 0.7, lamp: 1 },
  { t: 1.00, el: 30, az: -26, sun: C("#a9c4ff"), si: 1.0, sky: C("#3f62a8"), gnd: C("#22335a"), hi: 0.76, zen: C("#07112f"), hor: C("#2c4a80"), glow: C("#46689e"), fog: C("#2a4274"), fs: C("#3f659c"), dens: 1.15, exp: 1.14, stars: 1, aur: 1, lamp: 1 },
];

// the desert keeps its sun: hot late morning, golden canyon, a long red sunset with the first stars
const SAND = [
  { t: 0.00, el: 40, az: 20, sun: C("#fff0d2"), si: 4.4, sky: C("#a9c6ea"), gnd: C("#e2a273"), hi: 1.35, zen: C("#2f78c4"), hor: C("#dfd6c4"), glow: C("#ffe3b0"), fog: C("#dcc4a8"), fs: C("#ffe2b4"), dens: 0.85, exp: 0.80, stars: 0, aur: 0, lamp: 0 },
  { t: 0.22, el: 30, az: 24, sun: C("#ffe2b4"), si: 4.6, sky: C("#a3bde6"), gnd: C("#e0976a"), hi: 1.3, zen: C("#356fb8"), hor: C("#ecd2ae"), glow: C("#ffd596"), fog: C("#dcb793"), fs: C("#ffd9a0"), dens: 0.95, exp: 0.84, stars: 0, aur: 0, lamp: 0 },
  { t: 0.45, el: 19, az: 27, sun: C("#ffcb8a"), si: 4.6, sky: C("#9ab0de"), gnd: C("#d98c62"), hi: 1.25, zen: C("#3b66ac"), hor: C("#f4c594"), glow: C("#ffbd6c"), fog: C("#d6a684"), fs: C("#ffc684"), dens: 1.05, exp: 0.88, stars: 0, aur: 0, lamp: 0.05 },
  { t: 0.70, el: 10, az: 30, sun: C("#ffa765"), si: 4.3, sky: C("#8f9bd0"), gnd: C("#c47a5e"), hi: 1.2, zen: C("#3d539a"), hor: C("#f6a878"), glow: C("#ff9550"), fog: C("#c18d86"), fs: C("#ffa468"), dens: 1.1, exp: 0.95, stars: 0, aur: 0, lamp: 0.35 },
  { t: 0.88, el: 5, az: 32, sun: C("#ff8450"), si: 3.0, sky: C("#7f84c0"), gnd: C("#9c6666"), hi: 1.15, zen: C("#2f3c82"), hor: C("#ee8468"), glow: C("#ff7040"), fog: C("#9c7490"), fs: C("#ff8456"), dens: 1.1, exp: 1.04, stars: 0.12, aur: 0, lamp: 0.8 },
  { t: 1.00, el: 3, az: 33, sun: C("#ff6f48"), si: 1.9, sky: C("#6b74b8"), gnd: C("#7c5a70"), hi: 1.1, zen: C("#202c6a"), hor: C("#d86c6c"), glow: C("#ff5c3c"), fog: C("#7f6692"), fs: C("#f0706a"), dens: 1.1, exp: 1.12, stars: 0.35, aur: 0, lamp: 1 },
];
// the autumn forest: white morning mist, a golden afternoon, a low copper sun
const WOOD = [
  { t: 0.00, el: 20, az: 18, sun: C("#ffe9c6"), si: 2.9, sky: C("#b7c6d2"), gnd: C("#a88a66"), hi: 1.55, zen: C("#7f9fb8"), hor: C("#dfe0d6"), glow: C("#ffe9c0"), fog: C("#c3cac8"), fs: C("#f3e2bf"), dens: 1.5, exp: 0.9, stars: 0, aur: 0, lamp: 0.25 },
  { t: 0.35, el: 24, az: 22, sun: C("#ffdfa8"), si: 4.1, sky: C("#a9c0dc"), gnd: C("#b98a58"), hi: 1.35, zen: C("#4f86bd"), hor: C("#e9dcc0"), glow: C("#ffdca0"), fog: C("#c8c0a8"), fs: C("#ffdca0"), dens: 1.05, exp: 0.84, stars: 0, aur: 0, lamp: 0 },
  { t: 0.68, el: 13, az: 27, sun: C("#ffbe70"), si: 4.5, sky: C("#9db0d2"), gnd: C("#b87c4c"), hi: 1.25, zen: C("#4672ac"), hor: C("#f6cc92"), glow: C("#ffb75c"), fog: C("#c9a982"), fs: C("#ffc278"), dens: 1.05, exp: 0.9, stars: 0, aur: 0, lamp: 0.15 },
  { t: 0.88, el: 6, az: 30, sun: C("#ff9650"), si: 3.4, sky: C("#8a94c0"), gnd: C("#8e6250"), hi: 1.2, zen: C("#38508c"), hor: C("#f2a070"), glow: C("#ff8a48"), fog: C("#a98682"), fs: C("#ff9c60"), dens: 1.15, exp: 1.0, stars: 0.05, aur: 0, lamp: 0.7 },
  { t: 1.00, el: 3, az: 32, sun: C("#ff7c48"), si: 2.1, sky: C("#747fb4"), gnd: C("#6e5258"), hi: 1.15, zen: C("#263a78"), hor: C("#dc8068"), glow: C("#ff7044"), fog: C("#857088"), fs: C("#ee8260"), dens: 1.2, exp: 1.1, stars: 0.25, aur: 0, lamp: 1 },
];
// the volcano island: bright tropical noon, orange evening, a dark red dusk
const ISLE = [
  { t: 0.00, el: 46, az: 20, sun: C("#fff4dc"), si: 4.5, sky: C("#a8d0f0"), gnd: C("#8c8a78"), hi: 1.35, zen: C("#1f74c8"), hor: C("#a4d2ec"), glow: C("#7d7458"), fog: C("#a3cbe0"), fs: C("#d8e0d0"), dens: 0.75, exp: 0.84, stars: 0, aur: 0, lamp: 0 },
  { t: 0.35, el: 30, az: 24, sun: C("#ffe6b8"), si: 4.5, sky: C("#a0c4ea"), gnd: C("#94826a"), hi: 1.3, zen: C("#2a72be"), hor: C("#c4d8dc"), glow: C("#b89a68"), fog: C("#b4ccd2"), fs: C("#f0dcb0"), dens: 0.85, exp: 0.88, stars: 0, aur: 0, lamp: 0 },
  { t: 0.65, el: 14, az: 28, sun: C("#ffb46c"), si: 4.3, sky: C("#8fa8d8"), gnd: C("#8f6a58"), hi: 1.25, zen: C("#31569e"), hor: C("#f8bc84"), glow: C("#ffa050"), fog: C("#c09a8c"), fs: C("#ffb070"), dens: 1.0, exp: 0.96, stars: 0, aur: 0, lamp: 0.2 },
  { t: 0.85, el: 6, az: 31, sun: C("#ff7e48"), si: 3.1, sky: C("#7a82bc"), gnd: C("#7a4c4c"), hi: 1.2, zen: C("#2b367a"), hor: C("#ee7a5c"), glow: C("#ff6838"), fog: C("#93687c"), fs: C("#ff7c4c"), dens: 1.1, exp: 1.05, stars: 0.12, aur: 0, lamp: 0.8 },
  { t: 1.00, el: 3, az: 33, sun: C("#ff5c3c"), si: 2.0, sky: C("#5f64a4"), gnd: C("#64383e"), hi: 1.15, zen: C("#1a2158"), hor: C("#c84e4c"), glow: C("#ff4c2c"), fog: C("#6c4a66"), fs: C("#e65a48"), dens: 1.15, exp: 1.15, stars: 0.4, aur: 0, lamp: 1 },
];
const LIGHT = { snow: [SNOW, "#ffffff"], desert: [SAND, "#f0b98a"], autumn: [WOOD, "#8a6a4a"], volcano: [ISLE, "#6b6460"] };
let KEYS = SNOW, night = true;
/** Switch the light to another world. */
export function setWorld(world) { const [keys, dust] = LIGHT[world] ?? LIGHT.snow; KEYS = keys; night = KEYS === SNOW; U.uDust.value.set(dust); }
export const isNight = (t) => (night ? smooth01(0.55, 0.78, t) : 0);
const smooth01 = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export const U = {
  uDust: { value: new THREE.Color(1, 1, 1) },
  uTime: { value: 0 }, uSunDir: { value: new THREE.Vector3(0, 0.3, 1) }, uSunCol: { value: new THREE.Color() }, uFogCol: { value: new THREE.Color() }, uFogSun: { value: new THREE.Color() },
  uFogDens: { value: 0.004 }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uStars: { value: 0 }, uAurora: { value: 0 },
  uSkyAmb: { value: new THREE.Color() }, uGlowDir: { value: new THREE.Vector3(0, 0, 1) }, uLamp: { value: 0 }, uNoise: { value: null },
};
export const light = { exposure: 1, sunElevation: 15, hemi: 1, sky: new THREE.Color(), gnd: new THREE.Color(), sun: new THREE.Color(), si: 1, lamp: 0 };
const mix = (o, a, b, k) => o.copy(a).lerp(b, k);
/** Set everything for time of day t. `yaw` turns the sun with the stage's main direction. */
export function setTime(t, yaw = 0, weather = { fog: 1 }) {
  let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1].t) i++;
  const a = KEYS[i], b = KEYS[i + 1], k = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))), n = (q) => a[q] + (b[q] - a[q]) * k;
  // after dusk the moon takes over: the direction jumps while the light is almost out
  const moon = night && t > 0.63, K = moon ? KEYS[4] : a, L = moon ? KEYS[5] : night && i === 3 ? KEYS[3] : b, q = moon ? Math.max(0, (t - 0.74) / 0.26) : night && i === 3 ? 0 : k;
  const el = (K.el + (L.el - K.el) * q) * Math.PI / 180, az = (K.az + (L.az - K.az) * q) * Math.PI / 180 + yaw;
  U.uSunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const swap = night ? Math.min(1, Math.abs(t - 0.63) / 0.035) : 1;
  light.si = n("si") * swap * swap; mix(light.sun, a.sun, b.sun, k); light.hemi = n("hi"); mix(light.sky, a.sky, b.sky, k); mix(light.gnd, a.gnd, b.gnd, k);
  light.exposure = n("exp"); light.lamp = n("lamp"); light.sunElevation = el;
  U.uSunCol.value.copy(light.sun).multiplyScalar(light.si); mix(U.uFogCol.value, a.fog, b.fog, k); mix(U.uFogSun.value, a.fs, b.fs, k);
  U.uFogDens.value = 0.0031 * n("dens") * weather.fog;
  mix(U.uZen.value, a.zen, b.zen, k); mix(U.uHor.value, a.hor, b.hor, k); mix(U.uGlow.value, a.glow, b.glow, k).multiplyScalar(1 + 1.6 * swap * (!night || t < 0.63 ? 1 : 0));
  U.uStars.value = n("stars"); U.uAurora.value = n("aur"); U.uLamp.value = light.lamp;
  U.uSkyAmb.value.copy(light.sky).multiplyScalar(light.hemi * 0.5);
  // the glow on the horizon stays where the sun went down
  const ga = (night && t > 0.6 ? 26 : a.az + (b.az - a.az) * k) * Math.PI / 180 + yaw, ge = !night || t < 0.6 ? el : 0.0;
  U.uGlowDir.value.set(Math.sin(ga) * Math.cos(ge), Math.sin(ge), Math.cos(ga) * Math.cos(ge));
}

export const FOG_FN = /* glsl */`
uniform vec3 uFogCol, uFogSun, uGlowDir, uSunDir, uSunCol, uSkyAmb; uniform float uFogDens, uTime, uLamp;
vec3 applyFog(vec3 c, vec3 dir){ float fd=length(dir); vec3 rd=dir/fd; float f=1.-exp(-pow(fd*uFogDens,1.6)); float g=pow(max(dot(rd,uGlowDir),0.),5.); return mix(c, mix(uFogCol,uFogSun,g), min(f,.985)); }
`;
/** Shared fog and sun uniforms on any three.js material, plus own chunks: { vert, vertPars, frag: {chunk: code}, pars } */
export function patch(mat, o = {}) {
  mat.fog = false;
  mat.onBeforeCompile = (sh) => {
    for (const k of Object.keys(U)) sh.uniforms[k] = U[k];
    Object.assign(sh.uniforms, o.uniforms ?? {});
    sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>\nvarying vec3 vWDir; varying vec3 vWPos;\n${o.vertPars ?? ""}`)
      .replace("#include <fog_vertex>", `vWDir=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz; vWPos=vWDir+cameraPosition;\n${o.vertEnd ?? ""}`);
    for (const [k, v] of Object.entries(o.vert ?? {})) sh.vertexShader = sh.vertexShader.replace(`#include <${k}>`, v);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vWDir; varying vec3 vWPos;\n${FOG_FN}\n${o.pars ?? ""}`)
      .replace("#include <opaque_fragment>", `${o.out ?? ""}\nif(${o.nofog ? "false" : "true"}) outgoingLight=applyFog(outgoingLight,vWDir);\n#include <opaque_fragment>`);
    for (const [k, v] of Object.entries(o.frag ?? {})) sh.fragmentShader = sh.fragmentShader.replace(`#include <${k}>`, v);
  };
  mat.customProgramCacheKey = () => o.key ?? "plain";
  return mat;
}
