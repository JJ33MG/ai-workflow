// Ocean, sky, sun, clouds and the voxel island.
import * as THREE from "three";
import { tex, mat } from "./textures.js";

// ---- waves (same formula in JS and in the water shader) ----
export const raftRect = { minX: -1.5, maxX: 1.5, minZ: -1.5, maxZ: 1.5 };
function rectDist(x, z) {
  const dx = Math.max(raftRect.minX - x, 0, x - raftRect.maxX);
  const dz = Math.max(raftRect.minZ - z, 0, z - raftRect.maxZ);
  return Math.hypot(dx, dz);
}
export function waveH(x, z, t) {
  const h = 0.13 * Math.sin(0.33 * x + 0.85 * t) + 0.09 * Math.sin(0.47 * z - 1.05 * t + 1.3)
    + 0.05 * Math.sin(0.83 * (x + z) + 1.6 * t) + 0.03 * Math.sin(1.6 * x - 1.25 * z + 2.2 * t);
  const d = rectDist(x, z);
  const damp = 0.35 + 0.65 * Math.min(1, Math.max(0, d / 3));
  return h * damp;
}
const WAVE_GLSL = /* glsl */`
uniform float uTime; uniform vec4 uRaft;
float rectDist(vec2 p){ vec2 d = max(max(uRaft.xy - p, vec2(0.0)), p - uRaft.zw); return length(d); }
float waveH(vec2 p){
  float t = uTime;
  float h = 0.13*sin(0.33*p.x + 0.85*t) + 0.09*sin(0.47*p.y - 1.05*t + 1.3)
    + 0.05*sin(0.83*(p.x+p.y) + 1.6*t) + 0.03*sin(1.6*p.x - 1.25*p.y + 2.2*t);
  float damp = 0.35 + 0.65*clamp(rectDist(p)/3.0, 0.0, 1.0);
  return h*damp;
}`;

// ---- shared look (time of day) ----
export const look = {
  zenith: new THREE.Color(), horizon: new THREE.Color(), sun: new THREE.Color(), deep: new THREE.Color(),
  shallow: new THREE.Color(), sunDir: new THREE.Vector3(), glow: 0, fogNear: 70, fogFar: 520,
  light: 1, hemiSky: new THREE.Color(), hemiGround: new THREE.Color(), hemi: 1,
};
const PRESETS = {
  day: { zenith: 0x2f86d6, horizon: 0xc4e6f3, sun: 0xfff4d8, deep: 0x0a5a86, shallow: 0x2bb8c8, elev: 50, az: 140,
    glow: 0.35, light: 2.4, hemiSky: 0xcfe9ff, hemiGround: 0x3aa0b0, hemi: 1.15 },
  sunset: { zenith: 0x2a3d7c, horizon: 0xf7a46a, sun: 0xffb466, deep: 0x163a62, shallow: 0x3f86a0, elev: 4, az: 212,
    glow: 1.0, light: 1.7, hemiSky: 0xf2b08a, hemiGround: 0x3a5a80, hemi: 0.75 },
};
const _a = new THREE.Color(), _b = new THREE.Color();
export function setTimeOfDay(k) { // 0 = day, 1 = sunset
  const A = PRESETS.day, B = PRESETS.sunset;
  for (const key of ["zenith", "horizon", "sun", "deep", "shallow", "hemiSky", "hemiGround"])
    look[key].copy(_a.setHex(A[key])).lerp(_b.setHex(B[key]), k);
  const elev = THREE.MathUtils.degToRad(A.elev + (B.elev - A.elev) * k);
  const az = THREE.MathUtils.degToRad(A.az + (B.az - A.az) * k);
  look.sunDir.set(Math.cos(elev) * Math.sin(az), Math.sin(elev), Math.cos(elev) * Math.cos(az)).normalize();
  look.glow = A.glow + (B.glow - A.glow) * k;
  look.light = A.light + (B.light - A.light) * k;
  look.hemi = A.hemi + (B.hemi - A.hemi) * k;
}
setTimeOfDay(0);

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
    uTime: { value: 0 }, uRaft: { value: new THREE.Vector4() }, uDeep: { value: look.deep }, uShallow: { value: look.shallow },
    uHorizon: { value: look.horizon }, uZenith: { value: look.zenith }, uSun: { value: look.sun }, uSunDir: { value: look.sunDir },
    uFogNear: { value: 70 }, uFogFar: { value: 520 }, uFogColor: { value: new THREE.Color() }, uFoam: { value: tex("foam") },
    uUnder: { value: 0 },
  };
  const m = new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide, extensions: {},
    vertexShader: /* glsl */`${WAVE_GLSL}
      varying vec3 vW;
      void main(){
        vec3 p = position; p.y = waveH(p.xz);
        vW = p;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */`${WAVE_GLSL}
      uniform vec3 uDeep, uShallow, uHorizon, uZenith, uSun, uSunDir, uFogColor;
      uniform float uFogNear, uFogFar, uUnder; uniform sampler2D uFoam;
      varying vec3 vW;
      void main(){
        vec3 N = normalize(cross(dFdx(vW), dFdy(vW)));
        if (N.y < 0.0) N = -N;
        vec3 V = normalize(cameraPosition - vW);
        float dist = length(cameraPosition.xz - vW.xz);
        float h = vW.y;
        // body colour: crests lighter, troughs deeper
        vec3 col = mix(uDeep, uShallow, smoothstep(-0.18, 0.22, h) * 0.85 + 0.1);
        // sun diffuse on facets gives the low-poly look
        float diff = max(dot(N, uSunDir), 0.0);
        col *= 0.72 + 0.4 * diff;
        // sky reflection (fresnel)
        float fr = pow(1.0 - max(dot(N, V), 0.0), 4.0);
        vec3 sky = mix(uHorizon, uZenith, 0.35);
        col = mix(col, sky, clamp(fr * 0.85, 0.0, 0.75));
        // sun glints
        vec3 Hh = normalize(uSunDir + V);
        float spec = pow(max(dot(N, Hh), 0.0), 220.0);
        col += uSun * spec * 2.2;
        // crisp pixel foam: crests + a ring around the raft, sampled from a 16x16 texture in world space
        float f = texture2D(uFoam, vW.xz * 0.5).r;
        float raftD = rectDist(vW.xz);
        float foamAmt = smoothstep(0.17, 0.25, h) * 0.32 + (1.0 - smoothstep(0.0, 0.9, raftD)) * 0.95;
        float foam = step(1.0 - foamAmt, f) * (1.0 - smoothstep(25.0, 60.0, dist));
        col = mix(col, vec3(0.95, 0.98, 1.0), foam * 0.8);
        // tiny sparkle pixels
        vec2 cell = floor(vW.xz * 4.0);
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
    uSunDir: { value: look.sunDir }, uGlow: { value: 0 } };
  const m = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: /* glsl */`varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */`
      uniform vec3 uZenith, uHorizon, uSun, uSunDir; uniform float uGlow; varying vec3 vD;
      void main(){
        vec3 d = normalize(vD);
        float y = max(d.y, 0.0);
        vec3 col = mix(uHorizon, uZenith, pow(smoothstep(0.0, 0.55, y), 0.7));
        float s = max(dot(d, uSunDir), 0.0);
        col += uSun * (pow(s, 6.0) * 0.25 * uGlow + pow(s, 60.0) * 0.35);
        // warm band near the horizon around the sun at sunset
        col = mix(col, uSun, uGlow * 0.35 * pow(1.0 - y, 10.0) * pow(s, 1.5));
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

// ---- voxel island far on the horizon ----
export const ISLAND = new THREE.Vector3(-55, 0, -120);
export function makeIsland() {
  const g = new THREE.Group();
  const cols = [];
  let seed = 9;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const R = 15;
  for (let x = -R - 2; x <= R + 2; x++) for (let z = -R - 2; z <= R + 2; z++) {
    const d = Math.hypot(x * 1.0, z * 1.35) + Math.sin(x * 0.7) * 1.2 + Math.cos(z * 0.6) * 1.2;
    if (d > R) continue;
    const top = Math.round(Math.max(0, (1 - d / R) * 6.5 - 0.6 + Math.sin(x * 0.4 + z * 0.3)));
    cols.push([x, z, top, d]);
  }
  const box = new THREE.BoxGeometry(1, 1, 1);
  const sandMat = mat("sand");
  const grassMats = [mat("grassSide"), mat("grassSide"), mat("grassTop"), mat("sand"), mat("grassSide"), mat("grassSide")];
  const sand = [], grass = [];
  for (const [x, z, top, d] of cols) {
    for (let y = -2; y <= top; y++) {
      const isTop = y === top;
      (isTop && top >= 3 ? grass : sand).push([x, y, z]);
      if (y < top - 1) y = top - 2; // only top layers are visible
    }
  }
  const inst = (list, m) => {
    const im = new THREE.InstancedMesh(box, m, list.length);
    const M = new THREE.Matrix4();
    list.forEach(([x, y, z], i) => im.setMatrixAt(i, M.makeTranslation(x, y, z)));
    return im;
  };
  g.add(inst(sand, sandMat), inst(grass, grassMats));
  // palm trees
  const logMat = mat("log"), leafMat = mat("leaf");
  const palms = [[-4, 2], [3, -3], [6, 4], [-1, -6], [-8, -2]];
  const trunk = [], leaves = [];
  for (const [px, pz] of palms) {
    const col = cols.find((c) => c[0] === px && c[1] === pz);
    const base = col ? col[2] + 1 : 3;
    const h = 7 + Math.floor(r() * 3), lean = r() < 0.5 ? 1 : -1;
    let tx = px, tz = pz;
    for (let k = 0; k < h; k++) {
      if (k === 3 || k === 6) tx += lean;
      trunk.push([tx, base + k, tz]);
    }
    const ty = base + h;
    leaves.push([tx, ty, tz]);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      leaves.push([tx + dx, ty, tz + dz], [tx + dx * 2, ty, tz + dz * 2], [tx + dx * 3, ty - 1, tz + dz * 3], [tx + dx * 4, ty - 2, tz + dz * 4]);
    }
    for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) leaves.push([tx + dx, ty, tz + dz], [tx + dx * 2, ty - 1, tz + dz * 2]);
    leaves.push([tx, ty + 1, tz]);
  }
  g.add(inst(trunk, logMat), inst(leaves, leafMat));
  // a few rocks
  const rocks = [[9, -2, 1], [-11, 3, 0], [10, 0, 0]].map(([x, z]) => [x, 1, z]);
  g.add(inst(rocks, mat("stone")));
  g.position.copy(ISLAND);
  g.rotation.y = 0.4;
  return g;
}
