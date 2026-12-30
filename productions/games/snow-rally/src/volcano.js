// The volcano island: black ash, basalt, palms, the sea on one side and a smoking mountain on the other. Loaded only when chosen.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rng } from "./logic.js";
import { U } from "./shade.js";
import { puff } from "./textures.js";
import { earthMaterial, farLand, smooth } from "./earth.js";
import { palm, scrub, sweep, sheet } from "./desert.js";
import { shared } from "./world.js";

const ground = (T) => earthMaterial(T?.pool ? "crater" : "volcano", {
  shadeCol: "vec3(.40,.42,.52)", steep: ".26,.44",
  land: /* glsl */`alb=mix(vec3(.050,.047,.052),vec3(.115,.100,.098),nB.b)*(.75+.5*nC.b); alb=mix(alb,vec3(.23,.075,.045),smoothstep(.55,.72,texture2D(uNoise,wp*.006+.6).b)*.75);
    float gr=smoothstep(.49,.60,nA.b*.7+nB.b*.3)*${T?.pool ? ".12" : "smoothstep(3.,9.,vWPos.y)*.80"}; alb=mix(alb,mix(vec3(.075,.165,.030),vec3(.20,.29,.055),nC.b),gr);
    float wash=${T?.pool ? "0." : "1.-smoothstep(.3,1.5,vWPos.y+(nB.b-.5)*1.1+.35*sin(uTime*.7+wp.x*.05+wp.y*.07))"}; alb=mix(alb,vec3(.025,.026,.030),wash*.7); gWet=wash*.5; alb=mix(alb,vec3(.75,.82,.84),smoothstep(.55,.95,wash)*(1.-smoothstep(.95,1.,wash))*smoothstep(.40,.55,nC.b)*.9);`,
  road: "rd0=mix(vec3(.085,.078,.080),vec3(.165,.145,.140),nB.b)*(.80+.40*nC.b); float stone=step(.90,nC.a)*nearF; rd0=mix(rd0,vec3(.28,.13,.09)*(.6+.8*nC.b),stone*.5);",
  rock: "rk=mix(vec3(.040,.040,.048),vec3(.135,.120,.120),r2.b)*(.6+.8*r1.b); rk=mix(rk,vec3(.20,.07,.045),smoothstep(.55,.66,texture2D(uNoise,vec2(vWPos.y*.05,.3)).b)*.6);",
  glow: T?.pool ? /* glsl */`{ float cr=abs(texture2D(uNoise,wp*.030+nB.rg*.02).b-.5), mk=smoothstep(8.5,15.,ad)*smoothstep(.47,.60,nA.b)*(1.-gRock*.6); float e=(1.-smoothstep(.0,.016,cr))*mk; gOwn=vec3(2.6,.52,.06)*e*(.7+.3*sin(uTime*.9+nA.b*30.))+vec3(.55,.09,.01)*(1.-smoothstep(.0,.07,cr))*mk*.5; }` : "",
});
/** The mountain: a wide cone with a broken top, always on the land side; the rest is low hills, and nothing where the sea is. */
function far(seed, T) {
  const dir = T?.sea ? -T.sea.side : -1, az = dir * 1.05, cx = Math.sin(az) * 830, cz = Math.cos(az) * 830, cone = { value: new THREE.Vector4(cx, cz, 520, 330) };
  const m = farLand(seed, (x, z, t, N) => {
    const land = T?.sea ? smooth(-0.10, 0.34, x * dir / Math.hypot(x, z) + 0.18 * (N(x * 0.004, z * 0.004) - 0.5)) : 1, r = Math.hypot(x - cx, z - cz) / 560, a = Math.atan2(x - cx, z - cz);
    const h = r < 1 ? Math.min(Math.pow(1 - r, 1.55) * 560 * (1 + 0.12 * (N(a * 4 + 9, 3) - 0.5)), 330 + 26 * N(a * 3, 7)) : 0, hills = Math.pow(N(x * 0.0035 + 5, z * 0.0035 + 2), 1.5) * 190 * smooth(0.12, 0.7, t);
    return (T?.sea ? -46 : -32) + 26 * N(x * 0.006 + 3, z * 0.006) * smooth(0, 0.2, t) * land + Math.max(h, hills) * land;
  }, /* glsl */`alb=mix(vec3(.055,.050,.056),vec3(.15,.12,.115),b.b); alb=mix(alb,mix(vec3(.07,.14,.035),vec3(.15,.21,.05),c.b),(1.-smoothstep(20.,150.,vP.y+(a.b-.5)*90.))*smoothstep(-36.,-10.,vP.y)*.85); alb=mix(alb,vec3(.24,.08,.05),smoothstep(.55,.7,a.b)*.5);
      { vec2 q=vP.xz-uCone.xy; float r=length(q)/uCone.z, an=atan(q.x,q.y); float w=texture2D(uNoise,vec2(an*.35,vP.y*.0022)).b; float st=abs(fract(an*2.55+w*1.1)-.5); float up=smoothstep(60.,uCone.w,vP.y); float fl=(1.-smoothstep(.0,.05+.035*up,st))*up*step(r,1.); fl*=.55+.45*texture2D(uNoise,vec2(an*3.,vP.y*.01+uTime*.02)).b; float rim=smoothstep(uCone.w-14.,uCone.w+4.,vP.y); own=(vec3(1.9,.36,.05)*fl+vec3(1.6,.34,.06)*rim*.8)*step(r,1.05); }`, { far: ".56,.26", uniforms: { uCone: cone } });
  // the plume over the crater: slow grey clouds, lit red from below
  const n = 60, P = new Float32Array(n * 3), D = new Float32Array(n * 2), r = rng(seed ^ 0x77); for (let i = 0; i < n; i++) { P.set([cx, 300, cz], i * 3); D.set([i / n, r()], i * 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("aD", new THREE.BufferAttribute(D, 2));
  const plume = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...U, uMap: { value: puff() }, uPx: shared.uPx ??= { value: 800 } }, transparent: true, depthWrite: false, depthTest: false,
    vertexShader: "attribute vec2 aD; uniform float uTime,uPx; varying float vL,vK; void main(){ float t=fract(aD.x+uTime*.006); vL=t; vK=floor(aD.y*3.99); float k=pow(t,.8); vec3 p=position+vec3(k*420.+sin(t*9.+aD.y*6.)*(34.+80.*t),k*400.,sin(aD.y*40.)*(30.+80.*t)); vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=(64.+250.*k)*(.7+.6*aD.y)*uPx/max(1.,-q.z); }",
    fragmentShader: "uniform sampler2D uMap; uniform vec3 uSkyAmb,uSunCol,uFogCol; varying float vL,vK; void main(){ vec4 t=texture2D(uMap,(gl_PointCoord+vec2(mod(vK,2.),floor(vK/2.)))*.5); vec3 c=t.rgb*t.rgb*(uSkyAmb*.15+uSunCol*.022)+vec3(1.1,.20,.04)*exp(-vL*30.)*t.r*(.3+gl_PointCoord.y); c=mix(c,uFogCol,.12+.42*vL); gl_FragColor=vec4(c,min(1.,t.a*1.5)*smoothstep(0.,.03,vL)*(1.-smoothstep(.45,1.,vL))*.78); }" }));
  plume.renderOrder = -8; plume.frustumCulled = false; m.add(plume); m.userData.plume = plume; return m;
}
/** What the lava left of a tree. */
function burnt() {
  const B = "#241d1b", l = [sweep([[0, -0.05, 0, 0.032], [0.015, 0.3, 0, 0.024], [0, 0.62, 0.01, 0.015], [0.03, 0.98, 0, 0.003]], 6, B)];
  for (const [y, x, z, t] of [[0.36, 0.2, 0.06, 0.66], [0.48, -0.17, -0.08, 0.80], [0.62, 0.08, 0.15, 0.86], [0.3, -0.12, 0.12, 0.5]]) l.push(sweep([[0.005, y, 0, 0.013], [x * 0.6, y + (t - y) * 0.45, z * 0.6, 0.009], [x, t, z, 0.002]], 5, B)); return mergeGeometries(l);
}
export const VOLCANO = {
  key: "volcano", ground, mountains: far, back: "#4d6a30", cap: "#3a3437",
  rock: "vec4 rn=texture2D(uNoise,vWPos.xz*.19+vWPos.y*.13); diffuseColor.rgb*=mix(vec3(.055,.052,.060),vec3(.17,.15,.148),rn.b)*(.7+.6*texture2D(uNoise,vWPos.xz*.7).b);",
  plants: () => ({ geos: [burnt(), scrub(), palm()], map: sheet(), shade: 0.26 }),
  house(solid, glow, lamps, m, k, L, b) { // beach hut on posts, thatched roof
    for (const x of [-2.8, 0, 2.8]) for (const z of [-2.2, 2.2]) solid.add(b(0.24, 1.6, 0.24), "#54402f", L(x, 0.6, z)); solid.add(b(7.2, 0.24, 5.7), "#8d6b48", L(0, 1.35, 0)); solid.add(b(6, 2.3, 4.2), "#c8a36c", L(0, 2.6, -0.3)); for (let i = -5; i <= 5; i++) solid.add(b(0.1, 2.3, 0.1), "#9b7a4c", L(i * 0.58, 2.6, 1.84));
    for (const e of [-1, 1]) { solid.add(b(8.2, 0.42, 4.2), "#9c7a3e", L(0, 4.65, e * 1.62, 0, e * 0.70)); solid.add(b(8.5, 0.25, 0.5), "#7c5e2e", L(0, 3.5, e * 3.15, 0, e * 0.70)); } for (const x of [-3.4, 3.4]) solid.add(b(0.18, 2.2, 0.18), "#54402f", L(x, 2.5, 2.6));
    for (const x of [-1.8, 1.8]) { glow.add(b(1.1, 0.9, 0.08), "#ffb765", L(x, 2.7, 1.86)); const q = new THREE.Vector3(x * k, 2.7 * k, 2.4 * k).applyMatrix4(m); lamps.push([q.x, q.y, q.z, 3.6]); } solid.add(b(1.1, 1.9, 0.1), "#1d7d86", L(0, 2.4, 1.86));
  },
};
