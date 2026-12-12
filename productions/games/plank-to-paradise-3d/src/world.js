// Ocean, sky, sun, clouds and the voxel island.
import * as THREE from "three";
import { tex } from "./textures.js";
import { ISLAND, ISLE_HALF, bedTexture } from "./island.js";

// ---- waves (same formula in JS and in the water shader) ----
export const raftRect = { minX: -1.5, maxX: 1.5, minZ: -1.5, maxZ: 1.5 };
function rectDist(x, z) {
  const dx = Math.max(raftRect.minX - x, 0, x - raftRect.maxX);
  const dz = Math.max(raftRect.minZ - z, 0, z - raftRect.maxZ);
  return Math.hypot(dx, dz);
}
// The raft is the frame of reference: (x, z) are raft-local. `frame` says where the raft is in the world (chapter 2
// sails it). The wave pattern is a world pattern, so it streams past while the raft moves. amp: storm waves.
export const frame = { x: 0, z: 0, c: 1, s: 0, h: 0, amp: 1 };
export function setFrame(x, z, h) { frame.x = x; frame.z = z; frame.h = h; frame.c = Math.cos(h); frame.s = Math.sin(h); }
export const toWorld = (lx, lz, out = {}) => { out.x = frame.x + frame.c * lx + frame.s * lz; out.z = frame.z - frame.s * lx + frame.c * lz; return out; };
export const toLocal = (wx, wz, out = {}) => { const dx = wx - frame.x, dz = wz - frame.z; out.x = frame.c * dx - frame.s * dz; out.z = frame.s * dx + frame.c * dz; return out; };
export function waveH(x, z, t) {
  const wx = frame.x + frame.c * x + frame.s * z, wz = frame.z - frame.s * x + frame.c * z;
  const h = 0.13 * Math.sin(0.33 * wx + 0.85 * t) + 0.09 * Math.sin(0.47 * wz - 1.05 * t + 1.3)
    + 0.05 * Math.sin(0.83 * (wx + wz) + 1.6 * t) + 0.03 * Math.sin(1.6 * wx - 1.25 * wz + 2.2 * t);
  const d = rectDist(x, z);
  const damp = 0.35 + 0.65 * Math.min(1, Math.max(0, d / 3));
  return h * damp * frame.amp;
}
const WAVE_GLSL = /* glsl */`
uniform float uTime, uAmp; uniform vec4 uRaft, uFrame;
vec2 toW(vec2 l){ return vec2(uFrame.x + uFrame.z*l.x + uFrame.w*l.y, uFrame.y - uFrame.w*l.x + uFrame.z*l.y); }
float rectDist(vec2 p){ vec2 d = max(max(uRaft.xy - p, vec2(0.0)), p - uRaft.zw); return length(d); }
float waveH(vec2 p){
  float t = uTime; vec2 w = toW(p);
  float h = 0.13*sin(0.33*w.x + 0.85*t) + 0.09*sin(0.47*w.y - 1.05*t + 1.3)
    + 0.05*sin(0.83*(w.x+w.y) + 1.6*t) + 0.03*sin(1.6*w.x - 1.25*w.y + 2.2*t);
  float damp = 0.35 + 0.65*clamp(rectDist(p)/3.0, 0.0, 1.0);
  return h*damp*uAmp;
}
uniform sampler2D uBed; uniform vec2 uIsleC, uIsleRot; uniform float uIsleSize; uniform vec4 uBank;
float seabed(vec2 l){ // height of the stepped sand floor around the island and the sandbank (-20 = open sea)
  vec2 p = toW(l), d = p - uIsleC;
  vec2 il = vec2(uIsleRot.x*d.x - uIsleRot.y*d.y, uIsleRot.y*d.x + uIsleRot.x*d.y);
  vec2 uv = (il + 0.5*uIsleSize + 0.5) / uIsleSize;
  float b = -20.0;
  if (uv.x >= 0.0 && uv.y >= 0.0 && uv.x <= 1.0 && uv.y <= 1.0) b = texture2D(uBed, uv).r * 25.5 - 10.0;
  vec2 q = (p - uBank.xy) / uBank.zw; float e = length(q);
  if (e < 3.0) b = max(b, floor((0.6 - (e - 1.0) * 2.2) * 2.0) / 2.0 - 0.5);
  return b;
}`;

// ---- shared look (time of day) ----
export const look = {
  zenith: new THREE.Color(), horizon: new THREE.Color(), sun: new THREE.Color(), deep: new THREE.Color(),
  shallow: new THREE.Color(), sunDir: new THREE.Vector3(), glow: 0, fogNear: 70, fogFar: 520,
  light: 1, hemiSky: new THREE.Color(), hemiGround: new THREE.Color(), hemi: 1,
  sunPos: new THREE.Vector3(), moonPos: new THREE.Vector3(), sunUp: 1, moonUp: 0, night: 0, rain: 0,
};
const PRESETS = {
  dawn: { zenith: 0x4a6fae, horizon: 0xf5c49a, sun: 0xffd2a0, deep: 0x1d4f78, shallow: 0x3b93a8,
    glow: 0.8, light: 1.5, hemiSky: 0xf0c8b0, hemiGround: 0x3a6a8a, hemi: 0.85, night: 0 },
  day: { zenith: 0x2f86d6, horizon: 0xc4e6f3, sun: 0xfff4d8, deep: 0x0a5a86, shallow: 0x2bb8c8,
    glow: 0.35, light: 2.4, hemiSky: 0xcfe9ff, hemiGround: 0x3aa0b0, hemi: 1.15, night: 0 },
  sunset: { zenith: 0x2a3d7c, horizon: 0xf7a46a, sun: 0xffb466, deep: 0x163a62, shallow: 0x3f86a0,
    glow: 1.0, light: 1.7, hemiSky: 0xf2b08a, hemiGround: 0x3a5a80, hemi: 0.75, night: 0 },
  night: { zenith: 0x0a1430, horizon: 0x24375f, sun: 0xa8bdf0, deep: 0x08203b, shallow: 0x1d4a6b,
    glow: 0.12, light: 0.75, hemiSky: 0x5a70b0, hemiGround: 0x13324a, hemi: 0.7, night: 1 },
  storm: { zenith: 0x10151c, horizon: 0x2a333c, sun: 0xa8b4bc, deep: 0x0d2030, shallow: 0x22404e,
    glow: 0, light: 0.6, hemiSky: 0x56626e, hemiGround: 0x16303c, hemi: 0.7, night: 0 },
  rain: { zenith: 0x5d6f80, horizon: 0x9aa8b2, sun: 0xdfe6ea, deep: 0x214a63, shallow: 0x3f7f8f,
    glow: 0, light: 1.1, hemiSky: 0xb8c4cc, hemiGround: 0x3a6a78, hemi: 1.0, night: 0 },
};
// A day runs from phase 0 (sunrise) to 1. The sun is up for the first 70 %, the moon for the rest.
export const SUN_UP = 0.7;
const KEYS = [[0, "dawn"], [0.07, "day"], [0.55, "day"], [0.655, "sunset"], [0.735, "night"], [0.955, "night"], [1, "dawn"]];
const COLS = ["zenith", "horizon", "sun", "deep", "shallow", "hemiSky", "hemiGround"];
const NUMS = ["glow", "light", "hemi", "night"];
const _a = new THREE.Color(), _b = new THREE.Color(), _c = new THREE.Color();
const smooth = (k) => k * k * (3 - 2 * k);
function arc(k, peakDeg, out) { // k 0..1 across the sky from east (+x) over the south to west (-x)
  const elev = Math.sin(Math.PI * k) * THREE.MathUtils.degToRad(peakDeg) - (k < 0 || k > 1 ? 0.3 : 0);
  const az = THREE.MathUtils.degToRad(100 + 160 * k);
  return out.set(Math.cos(elev) * Math.sin(az), Math.sin(elev), Math.cos(elev) * Math.cos(az)).normalize();
}
export function setDayPhase(p, rain = 0, storm = 0) {
  p = ((p % 1) + 1) % 1;
  let i = 0;
  while (i < KEYS.length - 2 && p >= KEYS[i + 1][0]) i++;
  const [p0, n0] = KEYS[i], [p1, n1] = KEYS[i + 1];
  const k = smooth(Math.min(1, Math.max(0, (p - p0) / (p1 - p0))));
  const A = PRESETS[n0], B = PRESETS[n1], R = PRESETS.rain;
  const rk = rain * (1 - 0.6 * (A.night + (B.night - A.night) * k)); // rain greys the day more than the night
  for (const key of COLS) look[key].copy(_a.setHex(A[key])).lerp(_b.setHex(B[key]), k).lerp(_c.setHex(R[key]), rk * 0.75);
  for (const key of NUMS) look[key] = A[key] + (B[key] - A[key]) * k;
  look.glow *= 1 - rain; look.light *= 1 - 0.4 * rain; look.rain = rain;
  arc(p / SUN_UP, 62, look.sunPos);
  arc((p - SUN_UP) / (1 - SUN_UP), 48, look.moonPos);
  if (p >= SUN_UP) arc(1.02, 62, look.sunPos);
  else arc(-0.02, 48, look.moonPos);
  look.sunUp = Math.min(1, Math.max(0, look.sunPos.y * 12 + 0.4));
  look.moonUp = Math.min(1, Math.max(0, look.moonPos.y * 12 + 0.2)) * (1 - rain * 0.7);
  // the light comes from the sun by day and from the moon by night
  look.sunDir.copy(p < SUN_UP ? look.sunPos : look.moonPos);
  if (look.sunDir.y < 0.12) look.sunDir.y = 0.12, look.sunDir.normalize();
  look.fogNear = 70 - 40 * rain; look.fogFar = 520 - 330 * rain - 120 * look.night;
  if (storm > 0) { // the storm: dark slate sky, heavy fog, little light
    const S = PRESETS.storm, k = storm * (1 - 0.5 * look.night);
    for (const key of COLS) look[key].lerp(_c.setHex(S[key]), k * 0.92);
    look.light *= 1 - 0.68 * storm; look.hemi *= 1 - 0.42 * storm; look.glow = 0;
    look.fogNear = Math.max(6, look.fogNear - 30 * storm); look.fogFar = Math.max(110, look.fogFar - (look.fogFar - 120) * storm);
    look.moonUp *= 1 - storm; look.sunUp *= 1 - storm;
  }
  look.storm = storm;
}
// old entry point (0 = day, 1 = sunset), kept for the debug tools
export function setTimeOfDay(k) { setDayPhase(0.3 + k * 0.35); }
setDayPhase(0.3);

// ---- ocean ----
export function makeOcean() {
  // Grid that is fine near the raft and coarse far away (keeps the low-poly facets small up close).
  const N = 140, R = 700, pos = [], idx = [];
  const f = (u) => Math.sign(u) * Math.pow(Math.abs(u), 2.2) * R;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) pos.push(f(i / N * 2 - 1), 0, f(j / N * 2 - 1));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
    if ((i + j) % 2) idx.push(a, c, b, b, c, d); else idx.push(a, c, d, a, d, b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  const uniforms = {
    uTime: { value: 0 }, uRaft: { value: new THREE.Vector4() }, uFrame: { value: new THREE.Vector4(0, 0, 1, 0) }, uAmp: { value: 1 }, uDeep: { value: look.deep }, uShallow: { value: look.shallow },
    uHorizon: { value: look.horizon }, uZenith: { value: look.zenith }, uSun: { value: look.sun }, uSunDir: { value: look.sunDir },
    uFogNear: { value: 70 }, uFogFar: { value: 520 }, uFogColor: { value: new THREE.Color() }, uFoam: { value: tex("foam") },
    uUnder: { value: 0 }, uLight: { value: 1 }, uBed: { value: bedTexture }, uSand: { value: tex("sand") },
    uIsleC: { value: new THREE.Vector2(ISLAND.x, ISLAND.z) }, uIsleRot: { value: new THREE.Vector2(1, 0) }, uIsleSize: { value: ISLE_HALF * 2 },
    uBank: { value: new THREE.Vector4(1e5, 1e5, 4, 3) },
    uLagoon: { value: new THREE.Color(0x52e0d2) },
  };
  const m = new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide, extensions: {},
    vertexShader: /* glsl */`${WAVE_GLSL}
      varying vec3 vW;
      void main(){
        vec3 p = position; p.y = waveH(p.xz);
        float bedV = seabed(p.xz);
        if (bedV > -19.0) p.y *= mix(0.3, 1.0, smoothstep(0.0, 4.0, -bedV)); // calmer water in the lagoon
        vW = p;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */`${WAVE_GLSL}
      uniform vec3 uDeep, uShallow, uHorizon, uZenith, uSun, uSunDir, uFogColor, uLagoon;
      uniform float uFogNear, uFogFar, uUnder, uLight; uniform sampler2D uFoam, uSand;
      varying vec3 vW;
      void main(){
        vec3 N = normalize(cross(dFdx(vW), dFdy(vW)));
        if (N.y < 0.0) N = -N;
        vec3 V = normalize(cameraPosition - vW);
        float dist = length(cameraPosition.xz - vW.xz);
        float h = vW.y;
        // body colour: crests lighter, troughs deeper
        vec3 col = mix(uDeep, uShallow, smoothstep(-0.18, 0.22, h) * 0.85 + 0.1);
        // lagoon around the island: the stepped sand floor shines through turquoise shallow water
        float bed = seabed(vW.xz), depth = h - bed;
        float shallowK = 1.0 - smoothstep(1.5, 6.0, depth);
        if (bed > -19.0) {
          vec3 sandC = texture2D(uSand, toW(vW.xz)).rgb * vec3(0.86, 1.0, 0.98);
          vec3 lag = mix(sandC, uLagoon * (0.75 + 0.25 * uLight), smoothstep(0.1, 2.6, depth));
          col = mix(col, lag * (0.55 + 0.45 * uLight), shallowK);
        }
        // sun diffuse on facets gives the low-poly look
        float diff = max(dot(N, uSunDir), 0.0);
        col *= 0.72 + 0.4 * diff;
        // sky reflection (fresnel)
        float fr = pow(1.0 - max(dot(N, V), 0.0), 4.0);
        vec3 sky = mix(uHorizon, uZenith, 0.35);
        col = mix(col, sky, clamp(fr * 0.85, 0.0, 0.75) * (1.0 - 0.6 * shallowK));
        // sun glints
        vec3 Hh = normalize(uSunDir + V);
        float spec = pow(max(dot(N, Hh), 0.0), 220.0);
        col += uSun * spec * 2.2;
        // crisp pixel foam: crests + a ring around the raft, sampled from a 16x16 texture in world space
        vec2 wq = toW(vW.xz);
        float f = texture2D(uFoam, wq * 0.5).r;
        float raftD = rectDist(vW.xz);
        float foamAmt = smoothstep(0.17 * uAmp, 0.25 * uAmp, h) * (0.32 + 0.2 * (uAmp - 1.0)) + (1.0 - smoothstep(0.0, 0.9, raftD)) * 0.95;
        float foam = step(1.0 - foamAmt, f) * (1.0 - smoothstep(25.0, 60.0, dist));
        col = mix(col, vec3(0.95, 0.98, 1.0), foam * 0.8);
        // surf line where the water meets the beach (visible from far away)
        if (bed > -19.0) {
          float surf = 1.0 - smoothstep(0.15, 0.9 + 0.25 * sin(uTime * 1.3 + vW.x * 0.4), depth);
          float sf = texture2D(uFoam, wq * 0.5 + vec2(uTime * 0.05, 0.0)).r;
          col = mix(col, vec3(0.96, 0.99, 1.0), clamp(surf * 0.55 + step(1.0 - surf, sf) * surf, 0.0, 0.9));
        }
        // tiny sparkle pixels
        vec2 cell = floor(wq * 4.0);
        float r = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
        float sp = step(0.9975, r) * step(0.5, sin(uTime * 2.0 + r * 60.0)) * (1.0 - smoothstep(15.0, 40.0, dist));
        col += sp * 0.5 * uSun;
        // fog to the horizon
        float fog = clamp((length(cameraPosition - vW) - uFogNear) / (uFogFar - uFogNear), 0.0, 1.0);
        col = mix(col, uFogColor, fog);
        if (uUnder > 0.5) col = mix(uShallow * 0.7, col, 0.35);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, m);
  mesh.frustumCulled = false;
  return mesh;
}

// ---- sky ----
export function makeSky() {
  const uniforms = { uZenith: { value: look.zenith }, uHorizon: { value: look.horizon }, uSun: { value: look.sun },
    uSunDir: { value: look.sunPos }, uGlow: { value: 0 }, uNight: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: /* glsl */`varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */`
      uniform vec3 uZenith, uHorizon, uSun, uSunDir; uniform float uGlow, uNight; varying vec3 vD;
      void main(){
        vec3 d = normalize(vD);
        float y = max(d.y, 0.0);
        vec3 col = mix(uHorizon, uZenith, pow(smoothstep(0.0, 0.55, y), 0.7));
        float s = max(dot(d, uSunDir), 0.0);
        col += uSun * (pow(s, 6.0) * 0.25 * uGlow + pow(s, 60.0) * 0.35);
        // warm band near the horizon around the sun at sunset
        col = mix(col, uSun, uGlow * 0.35 * pow(1.0 - y, 10.0) * pow(s, 1.5));
        // blocky stars at night: the sky direction is cut into little squares, a few of them light up
        vec3 q = floor(d * 160.0);
        float r = fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        col += vec3(0.85, 0.9, 1.0) * step(0.9972, r) * uNight * smoothstep(0.02, 0.25, d.y) * (0.6 + 0.4 * fract(r * 91.0));
        if (d.y < 0.0) col = uHorizon;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 16), m);
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  return sky;
}

// Blocky square sun with a soft square halo.
export function makeSun() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.PlaneGeometry(46, 46), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, depthWrite: false }));
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22, fog: false, depthWrite: false }));
  halo.position.z = -1;
  g.add(halo, core);
  g.userData = { core, halo };
  g.renderOrder = -9;
  return g;
}

// ---- clouds: flat stacks of white blocks ----
export function makeClouds() {
  const group = new THREE.Group();
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xbcc8d2, emissiveIntensity: 0.7 });
  const box = new THREE.BoxGeometry(1, 1, 1);
  let seed = 5;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 18; i++) {
    const c = new THREE.Group();
    const n = 3 + Math.floor(r() * 4);
    for (let k = 0; k < n; k++) {
      const b = new THREE.Mesh(box, m);
      b.scale.set(10 + r() * 16, 3 + r() * 2, 8 + r() * 12);
      b.position.set((r() - 0.5) * 22, Math.floor(r() * 2) * 2.5, (r() - 0.5) * 14);
      c.add(b);
    }
    const a = r() * Math.PI * 2, d = 90 + r() * 300;
    c.position.set(Math.cos(a) * d, 70 + r() * 30, Math.sin(a) * d);
    group.add(c);
  }
  return group;
}


// Blocky square moon with a few darker "craters" and a soft halo.
export function makeMoon() {
  const g = new THREE.Group();
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.MeshBasicMaterial({ color: 0xa8c0ff, transparent: true, opacity: 0.12, fog: false, depthWrite: false }));
  halo.position.z = -1;
  const core = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: 0xf1f4ff, fog: false, depthWrite: false, transparent: true }));
  g.add(halo, core);
  for (const [x, y, s] of [[-6, 5, 7], [7, -4, 5], [-2, -8, 4], [8, 8, 3]]) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ color: 0xc9d0e6, fog: false, depthWrite: false, transparent: true }));
    c.position.set(x, y, 0.5); g.add(c);
  }
  g.renderOrder = -9;
  return g;
}

// Rain: thin falling streaks in a box that follows the camera.
export function makeRain(n = 1400) { // k 0..1 = a shower (half the drops), 1..2 = the storm (all, slanted)
  const geo = new THREE.BoxGeometry(0.025, 0.7, 0.025);
  const m = new THREE.MeshBasicMaterial({ color: 0xd8e8f4, transparent: true, opacity: 0.0, depthWrite: false });
  const mesh = new THREE.InstancedMesh(geo, m, n);
  mesh.frustumCulled = false;
  const drops = [];
  for (let i = 0; i < n; i++) drops.push({ x: (Math.random() - 0.5) * 36, y: Math.random() * 16, z: (Math.random() - 0.5) * 36, v: 15 + Math.random() * 5 });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.12, 0, 0.08)), S = new THREE.Vector3(1, 1, 1), V = new THREE.Vector3();
  const Qs = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.45, 0, 0.35));
  mesh.userData.update = (dt, cam, k) => {
    mesh.visible = k > 0.02;
    m.opacity = 0.55 * Math.min(1, k) + 0.1 * Math.max(0, k - 1);
    if (!mesh.visible) return;
    const shown = Math.floor(n * (0.5 * Math.min(1, k) + 0.5 * Math.max(0, Math.min(1, k - 1))));
    const storm = k > 1.2, q = storm ? Qs : Q;
    for (let i = 0; i < n; i++) {
      const d = drops[i];
      d.y -= d.v * dt * (storm ? 1.3 : 1); d.x += (storm ? 7 : 1.2) * dt; d.z += (storm ? 5 : 0) * dt;
      if (d.x > 18) d.x -= 36; if (d.z > 18) d.z -= 36;
      if (d.y < -1) { d.y += 16; d.x = (Math.random() - 0.5) * 36; d.z = (Math.random() - 0.5) * 36; }
      M.compose(V.set(cam.x + d.x, cam.y - 4 + d.y, cam.z + d.z), q, S.setScalar(i < shown ? 1 : 0));
      mesh.setMatrixAt(i, M);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
  return mesh;
}
