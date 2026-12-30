// One light for the whole scene: the time of day drives the sky, the sun, the fog and the car lights together.
import * as THREE from "three";

const C = (h) => new THREE.Color(h);
// t: 0 late afternoon, .36 sunset, .58 dusk, .74 blue night, 1 polar night with northern lights
const KEYS = [
  { t: 0.00, el: 15, az: 16, sun: C("#ffdcae"), si: 4.6, sky: C("#9fc0ea"), gnd: C("#c9b8b4"), hi: 1.5, zen: C("#3f74b4"), hor: C("#e8d6c4"), glow: C("#ffc98a"), fog: C("#c9cfdd"), fs: C("#ffd7a2"), dens: 1.0, exp: 0.86, stars: 0, aur: 0, lamp: 0.0 },
  { t: 0.30, el: 9, az: 20, sun: C("#ffbf78"), si: 4.6, sky: C("#8fa9dc"), gnd: C("#c49f9c"), hi: 1.35, zen: C("#3a62a4"), hor: C("#f2c39a"), glow: C("#ffa75a"), fog: C("#c2b9cc"), fs: C("#ffba78"), dens: 1.1, exp: 0.92, stars: 0, aur: 0, lamp: 0.12 },
  { t: 0.47, el: 4.5, az: 24, sun: C("#ff9256"), si: 3.3, sky: C("#8c9fd0"), gnd: C("#a8909a"), hi: 1.3, zen: C("#33478c"), hor: C("#f09a80"), glow: C("#ff7d45"), fog: C("#a9a0bd"), fs: C("#ff9668"), dens: 1.15, exp: 1.0, stars: 0.05, aur: 0, lamp: 0.5 },
  { t: 0.60, el: 1.0, az: 26, sun: C("#ff7a5a"), si: 0.5, sky: C("#7389c6"), gnd: C("#6b6a90"), hi: 1.2, zen: C("#1f2f6b"), hor: C("#c9748c"), glow: C("#ff6a50"), fog: C("#7a76ac"), fs: C("#d8788a"), dens: 1.15, exp: 1.08, stars: 0.35, aur: 0.1, lamp: 1 },
  { t: 0.74, el: 24, az: -30, sun: C("#9db9ff"), si: 0.85, sky: C("#4a66b4"), gnd: C("#2c3a66"), hi: 0.86, zen: C("#0c1a45"), hor: C("#3f5a96"), glow: C("#5d74b8"), fog: C("#38508a"), fs: C("#5a72b2"), dens: 1.2, exp: 1.12, stars: 0.9, aur: 0.7, lamp: 1 },
  { t: 1.00, el: 30, az: -26, sun: C("#a9c4ff"), si: 1.0, sky: C("#3f62a8"), gnd: C("#22335a"), hi: 0.76, zen: C("#07112f"), hor: C("#2c4a80"), glow: C("#46689e"), fog: C("#2a4274"), fs: C("#3f659c"), dens: 1.15, exp: 1.14, stars: 1, aur: 1, lamp: 1 },
];

export const U = {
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
  const moon = t > 0.63, K = moon ? KEYS[4] : a, L = moon ? KEYS[5] : i === 3 ? KEYS[3] : b, q = moon ? Math.max(0, (t - 0.74) / 0.26) : i === 3 ? 0 : k;
  const el = (K.el + (L.el - K.el) * q) * Math.PI / 180, az = (K.az + (L.az - K.az) * q) * Math.PI / 180 + yaw;
  U.uSunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
  const swap = Math.min(1, Math.abs(t - 0.63) / 0.035);
  light.si = n("si") * swap * swap; mix(light.sun, a.sun, b.sun, k); light.hemi = n("hi"); mix(light.sky, a.sky, b.sky, k); mix(light.gnd, a.gnd, b.gnd, k);
  light.exposure = n("exp"); light.lamp = n("lamp"); light.sunElevation = el;
  U.uSunCol.value.copy(light.sun).multiplyScalar(light.si); mix(U.uFogCol.value, a.fog, b.fog, k); mix(U.uFogSun.value, a.fs, b.fs, k);
  U.uFogDens.value = 0.0031 * n("dens") * weather.fog;
  mix(U.uZen.value, a.zen, b.zen, k); mix(U.uHor.value, a.hor, b.hor, k); mix(U.uGlow.value, a.glow, b.glow, k).multiplyScalar(1 + 1.6 * swap * (t < 0.63 ? 1 : 0));
  U.uStars.value = n("stars"); U.uAurora.value = n("aur"); U.uLamp.value = light.lamp;
  U.uSkyAmb.value.copy(light.sky).multiplyScalar(light.hemi * 0.5);
  // the glow on the horizon stays where the sun went down
  const ga = (t > 0.6 ? 26 : a.az + (b.az - a.az) * k) * Math.PI / 180 + yaw, ge = t < 0.6 ? el : 0.0;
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
