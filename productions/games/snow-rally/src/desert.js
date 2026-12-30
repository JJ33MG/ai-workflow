// The desert: sand, red rock, table mountains, cactus and palms. Loaded only when a desert course is chosen.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rng } from "./logic.js";
import { smooth, makeNoise } from "./track.js";
import { U, patch, FOG_FN } from "./shade.js";
import { TRACKS, shared, LAYER_MIRROR } from "./world.js";

// layered red sandstone, by height: shared by the canyon walls, the loose rocks and the table mountains
const STRATA = /* glsl */`
vec3 strata(float y,float w,float g){ float q=y*.30+w*1.5; float a=texture2D(uNoise,vec2(q*.031,.37)).b, b=texture2D(uNoise,vec2(q*.11,.81)).b;
  vec3 c=mix(vec3(.36,.085,.035),vec3(.62,.21,.085),smoothstep(.36,.62,a)); c=mix(c,vec3(.80,.47,.26),smoothstep(.56,.70,b)*.75); c=mix(c,vec3(.20,.05,.032),smoothstep(.44,.34,b)*.65); return c*(.72+.56*g); }`;

function sandMaterial() {
  return patch(new THREE.MeshLambertMaterial({ color: 0xffffff }), {
    key: "sand", uniforms: shared,
    vertPars: "attribute vec4 aSD; attribute float aAO; varying vec4 vSD; varying float vAO;", vertEnd: "vSD=aSD; vAO=aAO;",
    pars: /* glsl */`${TRACKS}
      uniform sampler2D uNoise; uniform vec2 uTorch; uniform float uDetail; varying vec4 vSD; varying float vAO; vec3 gWN; vec3 gLamp; float gRock;
      ${STRATA}
      float groove(float d,float c,out float sl){ float a=(d-c-.76)/.19, b=(d-c+.76)/.19; float ga=exp(-a*a), gb=exp(-b*b); sl=(ga*a+gb*b)*2./.19; return max(ga,gb); }`,
    frag: {
      color_fragment: /* glsl */`
        vec2 wp=vWPos.xz; float dist=length(vWDir); float s=vSD.x, d=vSD.y, ad=abs(d); vec2 ax=vSD.zw;
        vec4 nA=texture2D(uNoise,wp*.017), nB=texture2D(uNoise,wp.yx*.11+.37), nC=texture2D(uNoise,wp*.61+.11);
        vec3 gn=inverseTransformDirection(normalize(vNormal),viewMatrix); float steep=1.-gn.y;
        float nearF=1.-smoothstep(10.,60.,dist);
        gRock=smoothstep(.20,.36,steep+(nB.b-.5)*.22);
        float road=(1.-smoothstep(5.0,6.5,ad+(nB.b-.5)*2.4))*(1.-gRock);
        vec2 sl=(nA.rg-.5)*.45*(1.-road*.6)+(nB.rg-.5)*(.45+.25*road)+(nC.rg-.5)*(.40+.35*road)*nearF;
        // wind ripples on the loose sand
        float ph=dot(wp,vec2(.80,.60))*7.+nA.b*26.+nB.b*7.; float rip=(1.-road)*(1.-gRock)*(1.-smoothstep(14.,46.,dist))*smoothstep(.40,.56,nA.b+.12*(nB.b-.5)); sl+=vec2(.80,.60)*cos(ph)*.24*rip;
        vec3 alb=mix(vec3(.70,.375,.165),vec3(.80,.485,.245),smoothstep(.36,.62,nA.b)); alb*=.90+.10*sin(ph)*rip+.16*(nC.b-.5);
        alb=mix(alb,vec3(.56,.20,.085),smoothstep(.52,.70,texture2D(uNoise,wp*.006+.6).b)*.55);
        // hard packed clay with small stones
        vec3 clay=mix(vec3(.46,.215,.105),vec3(.60,.32,.165),nB.b)*(.86+.28*nC.b); float stone=step(.90,nC.a)*nearF; clay=mix(clay,vec3(.42,.30,.22)*(.6+.8*nC.b),stone*.5);
        alb=mix(alb,clay,road*.92);
        float wob=(nB.b-.5)*.18, g1s,g2s,g3s;
        float c1=1.3*sin(s*.019)+.7*sin(s*.047+2.), c2=-1.9*sin(s*.023+1.)+.5*sin(s*.061), c3=2.6*sin(s*.013+4.);
        float g1=groove(d+wob,c1,g1s), g2=groove(d+wob,c2,g2s)*.75, g3=groove(d+wob,c3,g3s)*.5;
        float rutK=road*(.5+.7*nA.b)*(1.-smoothstep(90.,190.,dist)*.6); float rut=max(g1,max(g2,g3))*rutK; float across=(g1s*.06+g2s*.045+g3s*.03)*rutK*(1.-smoothstep(25.,110.,dist));
        alb*=1.-rut*.26; alb=mix(alb,vec3(.66,.41,.24),(1.-rut)*road*.10);
        float tf=tracksFade(vSD.xy); vec4 t0=vec4(0.); float along=0.;
        if(tf>0.){ t0=tracksAt(vSD.xy)*tf; float e=.085; vec4 t1=tracksAt(vSD.xy+vec2(0.,e))*tf, t2=tracksAt(vSD.xy+vec2(e*1.6,0.))*tf; float h0=t0.g*.6-t0.r; across+=(h0-(t1.g*.6-t1.r))*1.0; along+=(h0-(t2.g*.6-t2.r))*.5; }
        alb*=1.-t0.r*.34; alb=mix(alb,alb*1.18+.02,t0.g*.5);
        sl+=ax*vec2(1.,-1.)*across + vec2(ax.y,ax.x)*along;
        // rock: bands by height, cracks running down
        if(gRock>.01){ vec2 q=vec2(wp.x+wp.y,vWPos.y); vec4 r1=texture2D(uNoise,q*vec2(.09,.035)), r2=texture2D(uNoise,q*vec2(.31,.17)); vec3 rk=strata(vWPos.y,nA.b+.35*r1.b,r2.b); float cr=smoothstep(.43,.36,r1.b); rk*=1.-.55*cr; alb=mix(alb,rk,gRock); sl=mix(sl,(r1.rg-.5)*1.5+(r2.rg-.5)*1.2,gRock); }
        gWN=vec3(-sl.x,1.,-sl.y);
        float ao=vAO*(1.-.2*rut)*(1.-.25*t0.r)*(.84+.28*nB.b);
        alb*=mix(vec3(.42,.30,.34),vec3(1.),clamp(ao,0.,1.));
        gLamp=vec3(0.); if(s>uTorch.x&&s<uTorch.y&&ad<22.){ float k=floor(s/28.), q=s-(k+.5)*28.; float sd=mod(k,2.)<1.?1.:-1.; float r2=q*q+(d-sd*7.9)*(d-sd*7.9); float lw=clamp(1.-r2/190.,0.,1.); gLamp=vec3(1.,.52,.20)*uLamp*(1.2*lw*lw/(1.+r2*.10)); }
        diffuseColor.rgb*=alb;`,
      normal_fragment_maps: "vec3 wn=inverseTransformDirection(normal,viewMatrix); wn=normalize(wn+vec3(gWN.x,0.,gWN.z)*(1.-.3*gRock)); gWN=wn; normal=normalize((viewMatrix*vec4(wn,0.)).xyz);",
    },
    out: /* glsl */`
      vec3 rd=normalize(vWDir); vec3 hv=normalize(uSunDir-rd); float lit=clamp(reflectedLight.directDiffuse.g/max(1e-3,diffuseColor.g*uSunCol.g*max(dot(gWN,uSunDir),.03)*.3183),0.,1.);
      outgoingLight+=diffuseColor.rgb*uSunCol*lit*pow(max(dot(gWN,hv),0.),18.)*.10;
      outgoingLight+=diffuseColor.rgb*uSunCol*vec3(1.,.72,.5)*pow(max(dot(rd,uSunDir),0.),6.)*.08*(.3+.7*lit);
      outgoingLight+=diffuseColor.rgb*vec3(.9,.42,.24)*uSkyAmb*.16*gRock;   // warm light thrown back between the walls
      outgoingLight+=diffuseColor.rgb*gLamp*(.6+.4*gWN.y);`,
  });
}

// ---------------------------------------------------------------- plants: one sheet, left a palm leaf, right top plain ribs, right bottom a dry twig
export function sheet() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 256; const g = c.getContext("2d"), r = rng(9);
  g.fillStyle = "rgba(70,88,40,0.004)"; g.fillRect(0, 0, 512, 256);
  g.lineCap = "round"; // leaf: base at the bottom, tip up
  for (let i = 0; i < 70; i++) { const t = i / 70, y = 250 - t * 236, l = Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.86)) * 108 + 8; for (const s of [-1, 1]) { const v = r(); g.strokeStyle = `rgb(${82 + v * 54 | 0},${104 + v * 50 | 0},${38 + v * 26 | 0})`; g.lineWidth = 3 + r() * 1.6; g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + s * l * 0.6, y - l * 0.34, 128 + s * l, y - l * 0.16 + r() * 10); g.stroke(); } }
  g.strokeStyle = "#a08c4c"; g.lineWidth = 6; g.beginPath(); g.moveTo(128, 254); g.lineTo(128, 12); g.stroke();
  for (let x = 256; x < 512; x++) { const q = 0.5 + 0.5 * Math.sin((x - 256) / 256 * Math.PI * 2 * 10), v = 150 + q * 105 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, 128); }
  g.fillStyle = "#fffbe8"; for (let i = 0; i < 500; i++) { const k = Math.floor(r() * 10); g.fillRect(256 + (k + 0.25) / 10 * 256 + r() * 2, r() * 128, 2, 2); }
  const twig = (x, y, a, l, n) => { const x2 = x + Math.sin(a) * l, y2 = y - Math.cos(a) * l; g.strokeStyle = n > 2 ? "#6d5136" : "#8a7044"; g.lineWidth = n * 1.3; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); if (n > 1) for (let i = 0; i < 3; i++) twig(x + (x2 - x) * (0.45 + i * 0.27), y + (y2 - y) * (0.45 + i * 0.27), a + (r() - 0.5) * 1.7, l * 0.62, n - 1); else for (let i = 0; i < 5; i++) { const t = r(), v = r(); g.fillStyle = `rgb(${120 + v * 60 | 0},${122 + v * 50 | 0},${58 + v * 34 | 0})`; g.beginPath(); g.ellipse(x + (x2 - x) * t + (r() - 0.5) * 9, y + (y2 - y) * t + (r() - 0.5) * 9, 4.4, 2.6, r() * 3, 0, 7); g.fill(); } };
  g.save(); g.beginPath(); g.rect(260, 132, 248, 124); g.clip(); for (let i = 0; i < 9; i++) twig(384 + (i - 4) * 7, 256, (i - 4) * 0.27, 44, 4); g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** A round body along a line of points [x, y, z, radius]. */
export function sweep(pts, seg, colour, v0 = 0.55, v1 = 0.95) {
  const pos = [], nor = [], uv = [], col = [], idx = [], c = new THREE.Color(colour);
  pts.forEach(([x, y, z, R], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = new THREE.Vector3(1, 0, 0.001).cross(d).normalize(), w = u.clone().cross(d); if (Math.abs(d.x) > 0.95) { u.set(0, 0, 1); w.set(0, 1, 0); }
    for (let k = 0; k <= seg; k++) { const q = k / seg * Math.PI * 2, n = u.clone().multiplyScalar(Math.cos(q)).addScaledVector(w, Math.sin(q)); pos.push(x + n.x * R, y + n.y * R, z + n.z * R); nor.push(n.x, n.y + (i === pts.length - 1 ? 1 : 0), n.z); uv.push(0.502 + 0.496 * k / seg, v0 + (v1 - v0) * i / (pts.length - 1)); const o = 0.62 + 0.38 * Math.min(1, y * 3); col.push(c.r * o, c.g * o, c.b * o); } });
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < seg; k++) { const a = i * (seg + 1) + k, b = a + seg + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  return geo(pos, nor, uv, col, idx);
}
export function geo(pos, nor, uv, col, idx) { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [["position", pos, 3], ["normal", nor, 3], ["uv", uv, 2], ["color", col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); g.setIndex(idx); return g; }
function cactus() {
  const G = "#5d7d45", main = [[0, -0.05, 0, 0.05], [0, 0.3, 0, 0.056], [0, 0.7, 0, 0.054], [0, 0.92, 0, 0.044], [0, 0.985, 0, 0.022], [0, 1, 0, 0.002]];
  const arm = (e, y, out, top, z) => [[e * 0.03, y, z * 0.3, 0.030], [e * out * 0.7, y + 0.012, z * 0.8, 0.034], [e * out, y + 0.06, z, 0.036], [e * out, y + 0.16, z, 0.036], [e * out, top - 0.03, z, 0.030], [e * out, top, z, 0.002]];
  return mergeGeometries([sweep(main, 12, G), sweep(arm(1, 0.40, 0.17, 0.80, 0.02), 9, G), sweep(arm(-1, 0.52, 0.15, 0.76, -0.03), 9, G)]);
}
export function scrub() {
  const pos = [], nor = [], uv = [], col = [], idx = []; for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + 0.3, s = Math.sin(a), c = Math.cos(a), b = pos.length / 3, lean = 0.07; for (const [u, v] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { pos.push(c * u * 0.21 + s * lean * v, v * 0.44 - 0.02, -s * u * 0.21 + c * lean * v); nor.push(s * 0.5, 0.85, c * 0.5); uv.push(0.51 + (u * 0.5 + 0.5) * 0.48, 0.01 + v * 0.47); const o = 0.5 + 0.55 * v; col.push(o, o, o); } idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  return geo(pos, nor, uv, col, idx);
}
export function palm() {
  const list = [sweep([[0, -0.05, 0, 0.030], [0.012, 0.2, 0, 0.022], [0.03, 0.5, 0, 0.019], [0.03, 0.78, 0, 0.020], [0.028, 0.83, 0, 0.012]], 8, "#94704c")], r = rng(4);
  const pos = [], nor = [], uv = [], col = [], idx = []; for (let k = 0; k < 15; k++) { const a = k * 2.4, up = k < 5 ? 0.85 : k < 10 ? 0.35 : -0.15, s = Math.sin(a), c = Math.cos(a), L = 0.25 * (0.85 + r() * 0.3), b = pos.length / 3; for (let j = 0; j <= 4; j++) { const t = j / 4, x = L * t * (1 - 0.18 * t), y = 0.815 + L * (up * t - (0.55 + 0.5 * up) * t * t), w = 0.062; for (const e of [-1, 1]) { pos.push(0.028 + s * x + c * w * e, y - 0.02 * Math.abs(e) * t, c * x - s * w * e); nor.push(s * 0.4, 0.9, c * 0.4); uv.push(0.25 + e * 0.23, 0.02 + t * 0.95); const o = 0.55 + 0.45 * t; col.push(o, o, o); } } for (let j = 0; j < 4; j++) { const q = b + j * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  list.push(geo(pos, nor, uv, col, idx)); return mergeGeometries(list);
}

// ---------------------------------------------------------------- table mountains far away
function mesas(seed) {
  const N = makeNoise(seed ^ 0x5a5a), A = 320, R = 44, pos = [], col = [], idx = [];
  for (let j = 0; j <= R; j++) { const t = j / R, rad = 230 + Math.pow(t, 1.3) * 1300; for (let i = 0; i <= A; i++) { const a = (i % A) / A * Math.PI * 2, x = Math.sin(a) * rad, z = Math.cos(a) * rad;
    const m = N(x * 0.0036 + 5, z * 0.0036 + 2) + (N(x * 0.014, z * 0.014) - 0.5) * 0.16, far = smooth(0.26, 0.52, t), dune = 24 * N(x * 0.006 + 3, z * 0.006) * smooth(0, 0.18, t);
    const talus = smooth(0.45, 0.60, m) * 40, wall = smooth(0.60, 0.635, m) * (78 + 66 * N(x * 0.0015, z * 0.0015 + 9)), top = smooth(0.69, 0.72, m) * 50;
    pos.push(x, -30 + dune + (talus + wall + top) * far * (1 - 0.25 * smooth(0.8, 1, t)), z); col.push(t); } }
  const rows = []; for (let j = R - 1; j >= 0; j--) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; rows.push(a, a + 1, b, a + 1, b + 1, b); } idx.push(...rows);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("aT", new THREE.Float32BufferAttribute(col, 1)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, depthWrite: false, depthTest: false,
    vertexShader: "attribute float aT; varying vec3 vP,vN; varying float vT; void main(){ vP=position; vN=normal; vT=aT; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: /* glsl */`uniform sampler2D uNoise; ${FOG_FN} ${STRATA} varying vec3 vP,vN; varying float vT;
      void main(){ vec3 n=normalize(vN); vec4 a=texture2D(uNoise,vP.xz*.0042), b=texture2D(uNoise,vec2(vP.x+vP.z,vP.y*.35)*.013), c=texture2D(uNoise,vP.xz*.021);
        float steep=1.-n.y, rock=smoothstep(.10,.30,steep+(b.b-.5)*.2); n=normalize(n+vec3(b.r-.5,0.,b.g-.5)*1.3*rock+vec3(c.r-.5,0.,c.g-.5)*.5);
        vec3 alb=mix(vec3(.70,.39,.19),vec3(.58,.24,.11),a.b); alb=mix(alb,strata(vP.y*.55,a.b,b.b)*(1.-.45*smoothstep(.45,.36,b.b)),rock);
        float d=max(dot(n,uSunDir),0.); vec3 col=alb*(uSunCol*d*.40+uSkyAmb*(.75+.35*n.y)+vec3(.10,.045,.03));
        vec3 rd=normalize(vP); float g=pow(max(dot(rd,uGlowDir),0.),4.); float f=mix(.80,.34,smoothstep(0.,.5,vT)); f=mix(f,.66,smoothstep(.55,1.,vT)); f*=1.-.25*smoothstep(20.,200.,vP.y);
        gl_FragColor=vec4(mix(col,mix(uFogCol,uFogSun,g),clamp(f,0.,1.)),1.); }` }));
  m.renderOrder = -9; m.frustumCulled = false; m.layers.enable(LAYER_MIRROR); return m;
}

const ROCK = `vec4 rn=texture2D(uNoise,vWPos.xz*.19+vWPos.y*.13); vec3 gn=inverseTransformDirection(normalize(vNormal),viewMatrix); vec3 rk=mix(vec3(.40,.105,.045),vec3(.66,.27,.125),smoothstep(.35,.65,texture2D(uNoise,vec2(vWPos.y*.16,.4)).b))*(.6+.8*rn.b); diffuseColor.rgb*=mix(rk,vec3(.74,.42,.21),smoothstep(.72,.95,gn.y+(rn.b-.5)*.5)*.7);`;
export const DESERT = {
  key: "desert", ground: sandMaterial, mountains: mesas, back: "#6f7d45", rock: ROCK, cap: "#c98a58",
  plants: () => ({ geos: [cactus(), scrub(), palm()], map: sheet(), shade: 0.26 }),
  house(solid, glow, lamps, m, k, L, b) { // adobe: thick clay walls, flat roof, beams through the wall
    const clay = "#c98556", dark = "#a9653f"; solid.add(b(7, 3.1, 5.4), clay, L(0, 1.7, 0)); solid.add(b(7.3, 0.45, 0.4), dark, L(0, 3.4, 2.65)); solid.add(b(7.3, 0.45, 0.4), dark, L(0, 3.4, -2.65)); for (const e of [-1, 1]) solid.add(b(0.4, 0.45, 5.6), dark, L(e * 3.45, 3.4, 0));
    solid.add(b(3.6, 2.3, 3.4), "#d6966a", L(-1.6, 4.4, -0.8)); solid.add(b(3.8, 0.3, 3.6), dark, L(-1.6, 5.6, -0.8)); for (let i = -3; i <= 3; i++) solid.add(b(0.16, 0.16, 0.7), "#5a3d2b", L(i, 2.85, 2.95));
    solid.add(b(3.4, 0.12, 1.9), "#e9dcc0", L(1.4, 2.55, 3.7, 0, 0.12)); for (const x of [-0.15, 2.95]) solid.add(b(0.12, 2.5, 0.12), "#5a3d2b", L(x, 1.2, 4.5));
    for (const x of [-2.2, 1.9]) { glow.add(b(1.0, 1.0, 0.08), "#ffb765", L(x, 1.9, 2.74)); solid.add(b(0.08, 1, 0.12), "#5a3d2b", L(x, 1.9, 2.78)); solid.add(b(1.2, 0.14, 0.16), "#5a3d2b", L(x, 2.45, 2.78)); const q = new THREE.Vector3(x * k, 1.9 * k, 3 * k).applyMatrix4(m); lamps.push([q.x, q.y, q.z, 3.4]); }
    solid.add(b(1.1, 2.1, 0.1), "#1d7d86", L(-0.4, 1.3, 2.74));
  },
};
