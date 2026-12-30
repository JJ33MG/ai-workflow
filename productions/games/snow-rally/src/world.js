// The stage in 3D: snow road, land, frozen lake, trees, rocks, sky, mountains and everything along the road.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rng } from "./logic.js";
import { smooth, makeNoise } from "./track.js";
import { U, patch, FOG_FN } from "./shade.js";
import { frond, signs } from "./textures.js";
import { makeItems } from "./items.js";

export const TRACK_LEN = 160, TRACK_W = 40; // metres of road kept in the tyre track texture (rolls along with the player)
export const LAYER_MIRROR = 1;              // things the lake reflects

export const TRACKS = /* glsl */`
uniform sampler2D uTracks; uniform float uPlayerS,uSpan;
vec4 tracksAt(vec2 sd){ return texture2D(uTracks, vec2((sd.y+${(TRACK_W / 2).toFixed(1)})/${TRACK_W.toFixed(1)}, sd.x/${TRACK_LEN.toFixed(1)})); }
float tracksFade(vec2 sd){ float ds=sd.x-uPlayerS; ds-=uSpan*floor(ds/uSpan+.5); return (1.-smoothstep(52.,70.,abs(ds)))*step(abs(sd.y),${(TRACK_W / 2 - 0.3).toFixed(1)}); }
`;
export const shared = { uTracks: { value: null }, uPlayerS: { value: 0 }, uSpan: { value: 1e7 }, uTorch: { value: new THREE.Vector2(1e6, 1e6) }, uDetail: { value: 1 } };

// ---------------------------------------------------------------- snow
function snowMaterial() {
  return patch(new THREE.MeshLambertMaterial({ color: 0xffffff }), {
    key: "snow", uniforms: shared,
    vertPars: "attribute vec4 aSD; attribute float aAO; varying vec4 vSD; varying float vAO;", vertEnd: "vSD=aSD; vAO=aAO;",
    pars: /* glsl */`${TRACKS}
      uniform sampler2D uNoise; uniform vec2 uTorch; uniform float uDetail; varying vec4 vSD; varying float vAO; vec3 gWN; float gGloss; float gSpark; vec3 gLamp;
      float groove(float d,float c,out float sl){ float a=(d-c-.76)/.17, b=(d-c+.76)/.17; float ga=exp(-a*a), gb=exp(-b*b); sl=(ga*a+gb*b)*2./.17; return max(ga,gb); }`,
    frag: {
      color_fragment: /* glsl */`
        vec2 wp=vWPos.xz; float dist=length(vWDir); float s=vSD.x, d=vSD.y, ad=abs(d); vec2 ax=vSD.zw; // ax = (cos,sin) of the road's heading
        vec4 nA=texture2D(uNoise,wp*.021), nB=texture2D(uNoise,wp.yx*.13+.37), nC=texture2D(uNoise,wp*.61+.11);
        float nearF=1.-smoothstep(10.,55.,dist);
        float road=1.-smoothstep(5.2,6.5,ad+(nB.b-.5)*2.2);
        vec2 sl=(nA.rg-.5)*.55*(1.-road*.7)+(nB.rg-.5)*.7*(1.-road*.35)+(nC.rg-.5)*(.45+.35*road)*nearF;
        float h=nA.b*.5+nB.b*.35+nC.b*.15;
        // packed snow, with bare ice shining through where the wheels run
        float iceP=road*smoothstep(.50,.66,texture2D(uNoise,vec2(s*.011,d*.045)).b+.05*(nB.b-.5));
        vec3 alb=mix(vec3(.90,.925,.96),vec3(.80,.855,.92),road*(.55+.45*nC.b));
        alb*=.93+.13*nB.b;
        alb=mix(alb,vec3(.47,.60,.72),iceP*.62);
        // old ruts of the cars before you
        float wob=(nB.b-.5)*.18, g1s,g2s,g3s;
        float c1=1.3*sin(s*.019)+.7*sin(s*.047+2.), c2=-1.9*sin(s*.023+1.)+.5*sin(s*.061), c3=2.6*sin(s*.013+4.);
        float g1=groove(d+wob,c1,g1s), g2=groove(d+wob,c2,g2s)*.75, g3=groove(d+wob,c3,g3s)*.5;
        float tread=.75+.25*sin(s*21.)*nearF; float rutK=road*(.55+.7*nA.b)*(1.-smoothstep(90.,190.,dist)*.6);
        float rut=max(g1,max(g2,g3))*rutK; float across=(g1s*.075+g2s*.055+g3s*.035)*rutK*(1.-smoothstep(25.,110.,dist));
        alb*=1.-rut*.30*tread; alb=mix(alb,vec3(.62,.70,.80),rut*.35);
        // fresh tracks, pressed in while you drive
        float tf=tracksFade(vSD.xy); vec4 t0=vec4(0.); float along=0.;
        if(tf>0.){ t0=tracksAt(vSD.xy)*tf; float e=.085; vec4 t1=tracksAt(vSD.xy+vec2(0.,e))*tf, t2=tracksAt(vSD.xy+vec2(e*1.6,0.))*tf;
          float h0=t0.g*.6-t0.r; across+=(h0-(t1.g*.6-t1.r))*1.15; along+=(h0-(t2.g*.6-t2.r))*.55; }
        alb*=1.-t0.r*.30; alb=mix(alb,vec3(.95,.97,1.),t0.g*.4);
        sl+=ax*vec2(1.,-1.)*across + vec2(ax.y,ax.x)*along;
        gGloss=max(iceP*.9,max(rut*.55,t0.r*.6)); gSpark=nC.a;
        gWN=vec3(-sl.x,1.,-sl.y);
        // ambient occlusion: under trees (baked), at the foot of the bank, in every hollow
        float ao=vAO*(1.-.22*rut)*(1.-.3*t0.r)*(.80+.34*h);
        alb*=mix(vec3(.36,.45,.64),vec3(1.),clamp(ao,0.,1.));
        // lantern light on the snow in the night part
        gLamp=vec3(0.); if(s>uTorch.x&&s<uTorch.y&&ad<22.){ float k=floor(s/28.), q=s-(k+.5)*28.; float sd=mod(k,2.)<1.?1.:-1.; float r2=q*q+(d-sd*7.9)*(d-sd*7.9); float lw=clamp(1.-r2/190.,0.,1.); gLamp=vec3(1.,.50,.17)*uLamp*(1.1*lw*lw/(1.+r2*.10)); }
        diffuseColor.rgb*=alb;`,
      normal_fragment_maps: /* glsl */`
        vec3 wn=inverseTransformDirection(normal,viewMatrix); wn=normalize(wn+vec3(gWN.x,0.,gWN.z)); gWN=wn; normal=normalize((viewMatrix*vec4(wn,0.)).xyz);`,
    },
    out: /* glsl */`
      vec3 rd=normalize(vWDir); float ndl=dot(gWN,uSunDir);
      float lit=clamp(reflectedLight.directDiffuse.g/max(1e-3,diffuseColor.g*uSunCol.g*max(ndl,.03)*.3183),0.,1.);
      // light scatters inside the snow: soft warm edge where the sun lets go, glow when looking into the low sun
      float sss=smoothstep(-.35,.12,ndl)*(1.-smoothstep(.05,.55,ndl));
      outgoingLight+=diffuseColor.rgb*uSunCol*vec3(1.,.55,.42)*sss*.045*(.35+.65*lit);
      outgoingLight+=diffuseColor.rgb*uSunCol*vec3(1.,.72,.55)*pow(max(dot(rd,uSunDir),0.),6.)*.10*(.25+.75*lit);
      vec3 hv=normalize(uSunDir-rd); float ndh=max(dot(gWN,hv),0.); float fr=pow(1.-max(dot(gWN,-rd),0.),4.);
      outgoingLight+=uSunCol*lit*(pow(ndh,mix(24.,190.,gGloss))*mix(.05,.5,gGloss)+pow(ndh,60.)*.12);
      vec3 rfl=reflect(rd,gWN); outgoingLight+=mix(uFogCol,uSkyAmb*1.6,clamp(rfl.y*1.6,0.,1.))*gGloss*(.10+.75*fr);
      float sp=step(.965,gSpark)*step(.5,fract(gSpark*91.+dot(rd,vec3(37.,11.,29.))*3.))*(1.-smoothstep(6.,26.,dist)); outgoingLight+=(uSunCol*lit*.35+uSkyAmb*.5)*sp*uDetail;
      outgoingLight+=diffuseColor.rgb*gLamp*(.6+.4*gWN.y);`,
  });
}

// ---------------------------------------------------------------- frozen lake
function iceMaterial(reflect) {
  return patch(new THREE.MeshLambertMaterial({ color: 0xffffff }), {
    key: "ice", uniforms: { ...shared, ...reflect },
    vertPars: "attribute vec4 aSD; varying vec4 vSD; varying vec4 vRefl; uniform mat4 uReflM;", vertEnd: "vSD=aSD; vRefl=uReflM*vec4(position,1.);",
    pars: /* glsl */`${TRACKS} uniform sampler2D uNoise, uRefl; uniform float uReflOn; uniform vec3 uZen,uHor,uGlow; varying vec4 vSD; varying vec4 vRefl; vec3 gWN; float gIce;
      float crack(vec2 p){ vec2 w=(texture2D(uNoise,p*.35).rg-.5)*.9; float a=texture2D(uNoise,p*.5+w*.12).b; return 1.-smoothstep(.0,.014,abs(a-.52)); }`,
    frag: {
      color_fragment: /* glsl */`
        vec2 wp=vWPos.xz; float dist=length(vWDir);
        vec4 nA=texture2D(uNoise,wp*.0135), nB=texture2D(uNoise,wp*.09+.2), nC=texture2D(uNoise,wp*.7);
        float dust=smoothstep(.50,.63,nA.b*.75+nB.b*.35-.02+.1*(nC.b-.5)); // wind-blown snow lying on the ice
        float c=crack(wp*.05)*.8+crack(wp*.13+.4)*.45*(1.-smoothstep(30.,90.,dist));
        vec3 deep=mix(vec3(.035,.10,.15),vec3(.10,.24,.30),nB.b); vec3 alb=deep+vec3(.35,.45,.5)*c*.55+vec3(.10,.14,.16)*smoothstep(.55,.8,nC.b)*.5;
        float tf=tracksFade(vSD.xy); vec4 t0=tracksAt(vSD.xy)*tf; float ab=abs(vSD.y); float lane=1.-smoothstep(16.,22.,ab);
        float old=0.; { float s=vSD.x; for(int i=0;i<3;i++){ float fi=float(i); float cc=sin(s*(.011+.004*fi)+fi*2.1)*(6.+3.*fi)*.6; float a1=abs(vSD.y-cc-.76), a2=abs(vSD.y-cc+.76); old=max(old,1.-smoothstep(.05,.16,min(a1,a2))); } old*=.5*smoothstep(.35,.6,nB.b); }
        dust=max(dust*(1.-.75*t0.r),max(old*.55,t0.g*.75)); alb=mix(alb,vec3(.66,.74,.82),max(t0.r*.35,0.));
        alb=mix(alb,vec3(.88,.915,.96),dust); gIce=1.-dust*.93;
        vec2 sl=(nB.rg-.5)*.05+(nC.rg-.5)*.035*(1.-smoothstep(8.,40.,dist)); sl=mix(sl,(nB.rg-.5)*.5+(nC.rg-.5)*.4,dust); gWN=normalize(vec3(-sl.x,1.,-sl.y));
        diffuseColor.rgb*=alb;`,
      normal_fragment_maps: "normal=normalize((viewMatrix*vec4(gWN,0.)).xyz);",
    },
    out: /* glsl */`
      vec3 rd=normalize(vWDir); float fr=.05+.95*pow(1.-max(dot(gWN,-rd),0.),4.);
      vec3 rf=reflect(rd,gWN); vec3 sky=mix(uHor,uZen,pow(clamp(rf.y,0.,1.),.55))+uGlow*pow(max(dot(rf,uGlowDir),0.),14.)*.5;
      if(uReflOn>.5){ vec2 uv=vRefl.xy/vRefl.w+gWN.xz*vec2(.35,.9)*.35; vec3 r=texture2D(uRefl,uv).rgb*.5+texture2D(uRefl,uv+vec2(.0025,.006)).rgb*.25+texture2D(uRefl,uv-vec2(.0025,.004)).rgb*.25; sky=r; }
      float lit=clamp(reflectedLight.directDiffuse.g/max(1e-3,diffuseColor.g*uSunCol.g*max(dot(gWN,uSunDir),.03)*.3183),0.,1.);
      outgoingLight=mix(outgoingLight,sky,clamp(fr*1.15+.12,0.,.92)*gIce);
      vec3 hv=normalize(uSunDir-rd); outgoingLight+=uSunCol*lit*pow(max(dot(gWN,hv),0.),420.)*gIce*2.2;`,
  });
}

// ---------------------------------------------------------------- trees
export function treeGeometry(seed, whorls, cards) {
  const r = rng(seed), pos = [], nor = [], uv = [], col = [], idx = [];
  const quad = (p, n, u, c) => { const b = pos.length / 3; for (let i = 0; i < p.length; i++) { pos.push(...p[i]); nor.push(...n[i]); uv.push(...u[i]); col.push(...c[i]); } for (let i = 0; i + 3 < p.length; i += 2) idx.push(b + i, b + i + 1, b + i + 2, b + i + 1, b + i + 3, b + i + 2); };
  for (let w = 0; w < whorls; w++) {
    const t = w / (whorls - 1), y = 0.09 + 0.86 * Math.pow(t, 0.94), R = (0.205 * Math.pow(1 - t, 0.82) + 0.018) * (0.86 + r() * 0.28), a0 = r() * 7, n = Math.max(4, Math.round(cards * (1 - t * 0.35)));
    for (let k = 0; k < n; k++) {
      const a = a0 + (k + (r() - 0.5) * 0.5) / n * Math.PI * 2, l = R * (0.82 + r() * 0.36), wd = l * (0.42 + r() * 0.1), sx = Math.sin(a), cz = Math.cos(a), P = [], N = [], T = [], Cc = [];
      const droop = 0.36 + 0.3 * (1 - t);
      for (let j = 0; j <= 2; j++) {
        const q = j / 2, rr = l * q, yy = y - l * droop * q * q * 1.25 + l * 0.1 * q, hw = wd * (j === 0 ? 0.55 : 1), ao = (0.34 + 0.66 * Math.pow(q, 0.8)) * (0.62 + 0.38 * t);
        for (const s of [-1, 1]) {
          P.push([sx * rr + cz * hw * s, yy - Math.abs(hw) * 0.16, cz * rr - sx * hw * s]); T.push([0.5 + s * 0.5, q]);
          const nx = sx * 0.8 + cz * s * 0.25, nz = cz * 0.8 - sx * s * 0.25, ny = 0.75, m = Math.hypot(nx, ny, nz); N.push([nx / m, ny / m, nz / m]); Cc.push([ao, ao, ao * 1.04]);
        }
      }
      quad(P, N, T, Cc);
    }
  }
  // the top shoot and the trunk
  for (const a of [0, 1.57]) { const s = Math.sin(a) * 0.022, c = Math.cos(a) * 0.022; quad([[-c, 0.92, s], [c, 0.92, -s], [-c, 1.03, s], [c, 1.03, -s]], Array(4).fill([0, 1, 0]), [[0.2, 0.3], [0.8, 0.3], [0.2, 1], [0.8, 1]], Array(4).fill([1, 1, 1])); }
  const T5 = 5; for (let k = 0; k < T5; k++) { const a = k / T5 * 6.283, b = (k + 1) / T5 * 6.283, f = (q, y, R) => [Math.sin(q) * R, y, Math.cos(q) * R]; quad([f(a, -0.06, 0.017), f(b, -0.06, 0.017), f(a, 0.5, 0.008), f(b, 0.5, 0.008)], [a, b, a, b].map((q) => [Math.sin(q), 0, Math.cos(q)]), Array(4).fill([0.5, 0.06]), Array(4).fill([0.55, 0.5, 0.5])); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  return g;
}
const TREE_OUT = /* glsl */`vec3 rd=normalize(vWDir); outgoingLight+=diffuseColor.rgb*uSunCol*vec3(1.,.8,.55)*(pow(max(dot(rd,uSunDir),0.),5.)*.55+.015);`;

export function bakeImpostors(renderer, geos, map, back) {
  const w = 256, h = 512, rt = new THREE.WebGLRenderTarget(w * geos.length, h, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
  const mat = new THREE.MeshBasicMaterial({ map, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.35 });
  const cam = new THREE.OrthographicCamera(-0.25, 0.25, 1.04, -0.02, -2, 2), sc = new THREE.Scene(), old = renderer.getClearColor(new THREE.Color()).clone(), oa = renderer.getClearAlpha(), ac = renderer.autoClear;
  rt.scissorTest = true; renderer.autoClear = false; renderer.setClearColor(new THREE.Color(back), 0);
  geos.forEach((g, i) => { sc.clear(); sc.add(new THREE.Mesh(g, mat)); rt.viewport.set(i * w, 0, w, h); rt.scissor.set(i * w, 0, w, h); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(sc, cam); });
  renderer.setRenderTarget(null); renderer.setClearColor(old, oa); renderer.autoClear = ac;
  rt.texture.free = () => rt.dispose(); return rt.texture;
}

// ---------------------------------------------------------------- sky and mountains
const SKY_FN = /* glsl */`
uniform sampler2D uNoise; uniform vec3 uZen,uHor,uGlow; uniform float uStars,uAurora;
vec3 skyColor(vec3 rd){
  float y=max(rd.y,0.); vec3 c=mix(uHor,uZen,pow(smoothstep(-.02,.75,y),.62));
  float g=max(dot(rd,uGlowDir),0.); float low=exp(-y*3.2);
  c+=uGlow*(pow(g,3.)*.16*low+pow(g,14.)*.35+pow(g,90.)*.8)*(1.-uStars*.75);
  // thin high clouds, lit from below by the low sun
  vec2 p=rd.xz/(y+.16); float n=texture2D(uNoise,p*.045+uTime*.0004).b*.6+texture2D(uNoise,p*vec2(.16,.10)-uTime*.0007).b*.4; float cl=smoothstep(.50,.78,n)*smoothstep(.02,.22,y);
  c=mix(c,mix(uHor,uGlow,.30+.5*pow(g,2.))*1.05,cl*.55*(1.-uStars*.72));
  if(uStars>.02){ vec2 q=rd.xz/(1.+y)*34.; vec2 id=floor(q), f=fract(q)-.5; vec4 r=texture2D(uNoise,(id+.5)/512.*3.); float st=smoothstep(.93,1.,r.a)*smoothstep(.10,.0,length(f-(r.rg-.5)*.6)); c+=vec3(.8,.9,1.)*st*uStars*(1.-cl)*smoothstep(.03,.3,y)*1.6; }
  if(uAurora>.02){ float a=0.; vec3 ac=vec3(0.); vec2 d2=rd.xz/(y+.12);
    for(int i=0;i<3;i++){ float fi=float(i); float yy=y-fi*.035; vec2 q=rd.xz/(max(yy,0.)+.32); float w=texture2D(uNoise,q*.05+vec2(uTime*.0011,fi*.31)).b-.5; float band=q.y*.42+w*2.6+sin(q.x*.9+uTime*.05)*.18-1.05+fi*.38; float cur=exp(-band*band*34.); float ray=.5+.5*texture2D(uNoise,vec2(q.x*.34+w*.6,uTime*.0016+fi*.2)).b*1.6-.35; ac+=mix(vec3(.10,.95,.52),vec3(.42,.28,.95),clamp(y*1.25-.12+fi*.12,0.,1.))*cur*max(ray,0.); }
    c+=ac*uAurora*.62*smoothstep(.05,.2,y)*(1.-smoothstep(.72,1.,y)); }
  // moon
  if(uStars>.3){ float m=dot(rd,uSunDir); c+=vec3(.85,.92,1.)*(smoothstep(.99985,.99992,m)*1.3+pow(max(m,0.),700.)*.22)*uStars; }
  return c;
}`;
export function makeSky() {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 20), new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false, depthTest: false,
    vertexShader: "varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `${FOG_FN}\n${SKY_FN}\nvarying vec3 vD; void main(){ vec3 d=normalize(vD); vec3 c=skyColor(d); c=mix(c,mix(uFogCol,uFogSun,pow(max(dot(d,uGlowDir),0.),5.)),smoothstep(.0,-.10,d.y)); gl_FragColor=vec4(c,0.); }`,
  }));
  sky.renderOrder = -10; sky.frustumCulled = false; sky.layers.enable(LAYER_MIRROR);
  return sky;
}
function makeMountains(seed) {
  const N = makeNoise(seed ^ 0x3001), A = 260, R = 30, pos = [], col = [], idx = [];
  const ridge = (x, y) => { let s = 0, a = 0.55, w = 1; for (let i = 0; i < 6; i++) { const q = 1 - Math.abs(N(x, y) * 2 - 1); s += q * q * a * w; w = Math.min(1, q * 1.5); a *= 0.5; x = x * 2.07 + 3.1; y = y * 2.07 + 7.7; } return s; };
  for (let j = 0; j <= R; j++) { const t = j / R, rad = 230 + Math.pow(t, 1.35) * 1350; for (let i = 0; i <= A; i++) {
    const a = (i % A) / A * Math.PI * 2, x = Math.sin(a) * rad, z = Math.cos(a) * rad, big = 0.55 + 0.75 * N(Math.sin(a) * 1.7 + 9, Math.cos(a) * 1.7 + 4);
    const hill = 26 * N(x * 0.006 + 3, z * 0.006) * smooth(0, 0.18, t), peak = Math.max(0, ridge(x * 0.0021 + 11, z * 0.0021) - 0.16) * 470 * big * smooth(0.16, 0.72, t) * (1 - 0.35 * smooth(0.85, 1, t));
    pos.push(x, -34 + hill + peak, z); col.push(t); } }
  for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("aT", new THREE.Float32BufferAttribute(col, 1)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: U, side: THREE.DoubleSide, depthWrite: false, depthTest: false,
    vertexShader: "attribute float aT; varying vec3 vP,vN; varying float vT; void main(){ vP=position; vN=normal; vT=aT; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: /* glsl */`${FOG_FN} uniform sampler2D uNoise; varying vec3 vP,vN; varying float vT;
      void main(){ vec3 n=normalize(vN); vec4 a=texture2D(uNoise,vP.xz*.0042), b=texture2D(uNoise,vec2(vP.x+vP.z,vP.y*1.7)*.011), c=texture2D(uNoise,vP.xz*.021);
        n=normalize(n+vec3(a.r-.5,0.,a.g-.5)*1.1+vec3(c.r-.5,0.,c.g-.5)*.7);
        float steep=1.-n.y; float rock=smoothstep(.34,.50,steep+(b.b-.5)*.55+(c.b-.5)*.25);
        vec3 alb=mix(vec3(.90,.93,.98),vec3(.17,.18,.22)+.10*b.b,rock);
        float wood=(1.-smoothstep(-6.,70.,vP.y+(a.b-.5)*90.+(c.b-.5)*60.)); alb=mix(alb,mix(vec3(.06,.10,.11),vec3(.42,.48,.54),smoothstep(.5,.75,c.b)*.7),wood*.92);
        vec4 e=texture2D(uNoise,vec2(vP.x*.8+vP.z*.6,vP.y*1.3+vP.x*.2)*.037); alb*=.80+.42*e.b; n=normalize(n+vec3(e.r-.5,(e.g-.5)*.6,e.g-.5)*.8*rock); float d=max(dot(n,uSunDir),0.); vec3 col=alb*(uSunCol*d*.42+uSkyAmb*(.75+.35*n.y));
        vec3 rd=normalize(vP); float g=pow(max(dot(rd,uGlowDir),0.),4.); float f=mix(.90,.46,smoothstep(.0,.62,vT)); f=mix(f,.60,smoothstep(.7,1.,vT)); f*=1.-.42*smoothstep(20.,300.,vP.y);
        col=mix(col,mix(uFogCol,uFogSun,g),clamp(f,0.,1.)); gl_FragColor=vec4(col,1.); }`,
  }));
  // drawn before everything else without depth: the real land always covers it. Back rows first, so near ridges hide far ones.
  const rows = []; for (let j = R - 1; j >= 0; j--) for (let i = 0; i < A * 6; i++) rows.push(idx[j * A * 6 + i]); g.setIndex(rows);
  m.renderOrder = -9; m.frustumCulled = false; m.layers.enable(LAYER_MIRROR);
  return m;
}

// ---------------------------------------------------------------- small builder for props
export class Builder {
  constructor() { this.list = []; }
  add(g, color, m, uvRect) {
    g = g.index ? g.toNonIndexed() : g; if (m) g.applyMatrix4(m);
    const n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute("color", new THREE.BufferAttribute(a, 3));
    if (uvRect) { const u = g.attributes.uv; for (let i = 0; i < n; i++) u.setXY(i, uvRect[0] + u.getX(i) * uvRect[2], uvRect[1] + u.getY(i) * uvRect[3]); }
    this.list.push(g); return this;
  }
  build() { return this.list.length ? mergeGeometries(this.list) : new THREE.BufferGeometry(); }
}
export const M = (x, y, z, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")).setPosition(x, y, z);

// ---------------------------------------------------------------- what makes this world: the desert has its own kit in desert.js
const SNOW_ROCK = "vec4 rn=texture2D(uNoise,vWPos.xz*.19+vWPos.y*.13); vec3 gn=inverseTransformDirection(normalize(vNormal),viewMatrix); float cap=smoothstep(.40,.62,gn.y+(rn.b-.5)*.8); diffuseColor.rgb*=mix(vec3(.24,.245,.27)*(.6+.8*rn.b),vec3(.90,.93,.97),cap);";
export const SNOW = {
  key: "snow", ground: snowMaterial, mountains: makeMountains, back: "#5d6f74", rock: SNOW_ROCK, cap: "#eef3fa",
  plants: () => ({ geos: [treeGeometry(1, 17, 8), treeGeometry(2, 15, 8), treeGeometry(5, 19, 7)], map: frond(), shade: 0.33 }),
  house(solid, glow, lamps, m, k, L, b) {
    for (let i = 0; i < 6; i++) solid.add(b(7 + (i & 1) * 0.12, 0.5, 5.4 + (i & 1) * 0.12), i & 1 ? "#5a3d2c" : "#664632", L(0, 0.4 + i * 0.5, 0));
    for (const e of [-1, 1]) { solid.add(b(8.2, 0.22, 4.3), "#3a2a22", L(0, 4.55, e * 1.75, 0, e * 0.72)); solid.add(b(8.4, 0.5, 4.5), "#e9eef6", L(0, 4.86, e * 1.78, 0, e * 0.72)); }
    for (let i = 0; i < 4; i++) for (const e of [-1, 1]) solid.add(b(0.2, 0.62, 4.6 - i * 1.25), "#5a3d2c", L(e * 3.4, 3.6 + i * 0.55, 0));
    solid.add(b(0.8, 2.2, 0.8), "#6d6660", L(2, 6, 0.6)); solid.add(b(0.95, 0.25, 0.95), "#eef3fa", L(2, 7.15, 0.6));
    for (const x of [-2, 2]) { glow.add(b(1.3, 1, 0.08), "#ffb765", L(x, 1.9, 2.76)); solid.add(b(0.08, 1, 0.12), "#3a2a22", L(x, 1.9, 2.8)); solid.add(b(1.3, 0.08, 0.12), "#3a2a22", L(x, 1.9, 2.8)); const q = new THREE.Vector3(x * k, 1.9 * k, 3 * k).applyMatrix4(m); lamps.push([q.x, q.y, q.z, 4]); }
    solid.add(b(1.1, 2.1, 0.1), "#33241c", L(0, 1.4, 2.76));
  },
};

// ---------------------------------------------------------------- the whole stage
export async function buildWorld(T, renderer, step, kit = SNOW, special = null) {
  const root = new THREE.Group(), r = rng(T.seed ^ 0x4321), signTex = signs(), plants = kit.plants();
  const torch = T.scenery.torch; shared.uTorch.value.set(torch[0], torch[1]); shared.uSpan.value = T.loop || 1e7;

  // trees and rocks come from the course itself (the cars crash into them); their shade is baked into the ground
  const { trees, rocks, cell } = T.scenery, { marks } = T;
  const occl = (x, z) => { let o = 1; const cx = Math.floor(x / 9), cz = Math.floor(z / 9); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const l = cell.get((cx + i + 5000) * 20000 + cz + j + 5000); if (l) for (const t of l) { const R = t.w * plants.shade, q = ((t.x - x) ** 2 + (t.z - z) ** 2) / (R * R); if (q < 1) o *= 0.40 + 0.6 * q; } } return Math.max(0.3, o); };
  await step("trees");

  // road ribbon: fine across the road and the ploughed banks
  const snow = kit.ground(T), C = T.cols(0, 1).length * 2 - 1, DSR = T.rows, rows = T.loop ? Math.round(T.loop / DSR) + 1 : Math.floor(T.length / DSR);
  { const P = new Float32Array(rows * C * 3), SD = new Float32Array(rows * C * 4), AO = new Float32Array(rows * C);
    for (let i = 0; i < rows; i++) { const s = T.loop ? i * T.loop / (rows - 1) : i * DSR, c = T.at(s), cs = Math.cos(c.h), sn = Math.sin(c.h), W = T.lakeHalf(s), across = [...T.cols(s, -1).slice(1).reverse().map((v) => -v), ...T.cols(s, 1)]; for (let j = 0; j < C; j++) {
      const d = across[j], k = i * C + j, x = c.x + cs * d, z = c.z - sn * d, a = Math.abs(d);
      let y = T.height(s, d, x, z, 1, 0); if (j === 0 || j === C - 1) y -= 0.7; if (W > 0) y -= Math.max(0, Math.min(1.6, (W - a) * 0.35));
      P[k * 3] = x; P[k * 3 + 1] = y; P[k * 3 + 2] = z; SD[k * 4] = s; SD[k * 4 + 1] = d; SD[k * 4 + 2] = cs; SD[k * 4 + 3] = sn;
      AO[k] = occl(x, z) * (1 - 0.2 * Math.exp(-(((a - 6.1) / 0.8) ** 2)) * (W > 0 ? 0 : 1));
    } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("aSD", new THREE.BufferAttribute(SD, 4)); g.setAttribute("aAO", new THREE.BufferAttribute(AO, 1));
    const all = []; const bare = T.bridges.filter((b) => b.over); for (let i = 0; i < rows - 1; i++) if (!bare.some((b) => SD[i * C * 4] > b.a - 0.1 && SD[(i + 1) * C * 4] < b.b + 0.1)) for (let j = 0; j < C - 1; j++) { const a = i * C + j, b = a + C; all.push(a, b, a + 1, a + 1, b, b + 1); }
    g.setIndex(all); g.computeVertexNormals(); chunks(g, all, 44 * (C - 1) * 6, snow, root, true); }
  await step("road");

  // land: an even grid around the road, sunk a little where the ribbon lies
  { const S = 5, map = new Map(), P = [], SD = [], AO = [], tiles = new Map(), reach = 172, id = (i, j) => (i + 4000) * 10000 + j + 4000, cells = new Set();
    for (let s = 0; s < T.span; s += 40) { const c = T.at(s), n = Math.ceil(reach / S), ci = Math.round(c.x / S), cj = Math.round(c.z / S); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (i * i + j * j <= n * n) cells.add(id(ci + i, cj + j)); }
    const vert = (i, j) => { const k = id(i, j); let v = map.get(k); if (v != null) return v; const x = i * S, z = j * S, L = T.locate(x, z), a = Math.abs(L.d), W = T.lakeHalf(L.s); v = P.length / 3; const rk = T.rockAt(L.s, L.d > 0 ? 1 : -1); let y = a < rk + 7 && rk < 1e3 ? Math.min(T.height(L.s, L.d, x, z), T.yAt(L.s)) - 3.5 : T.height(L.s, L.d, x, z, 1, 0) - 1.9 * (1 - smooth(12, 17.5, a)) - (W > 0 ? Math.max(0, Math.min(1.8, (W - a) * 0.4)) : 0); const h = T.at(L.s).h; P.push(x, y, z); SD.push(L.s, Math.max(21, a) * Math.sign(L.d || 1), Math.cos(h), Math.sin(h)); AO.push(occl(x, z)); map.set(k, v); return v; };
    let c = 0; for (const k of cells) { const i = Math.floor(k / 10000) - 4000, j = (k % 10000) - 4000, a = vert(i, j), b = vert(i + 1, j), e = vert(i, j + 1), f = vert(i + 1, j + 1), t = id(Math.floor(i / 24), Math.floor(j / 24)); let l = tiles.get(t); if (!l) tiles.set(t, l = []); (i + j) & 1 ? l.push(a, e, b, b, e, f) : l.push(a, e, f, a, f, b); if (++c % 9000 === 0) await step("land"); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("aSD", new THREE.Float32BufferAttribute(SD, 4)); g.setAttribute("aAO", new THREE.Float32BufferAttribute(AO, 1));
    const all = []; for (const l of tiles.values()) for (const v of l) all.push(v); g.setIndex(all); g.computeVertexNormals(); for (const l of tiles.values()) chunks(g, l, l.length, snow, root, false); }
  await step("land");

  // the frozen lake
  const reflect = { uRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uReflOn: { value: 0 } };
  if (T.hasLake) { const P = [], N = [], SD = [], idx = [], K = 14; let row = 0; for (let s = marks.lake0; s <= marks.lake1 + 5; s += 5, row++) { const q = Math.min(s, marks.lake1), c = T.at(q), W = T.lakeHalf(q) + 2.5; for (let j = 0; j <= K; j++) { const u = j / K * 2 - 1, d = Math.sign(u) * Math.pow(Math.abs(u), 1.3) * W; P.push(c.x + Math.cos(c.h) * d, T.lakeY + 0.015, c.z - Math.sin(c.h) * d); N.push(0, 1, 0); SD.push(q, d, Math.cos(c.h), Math.sin(c.h)); } if (row) for (let j = 0; j < K; j++) { const b = row * (K + 1) + j, a = b - K - 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("aSD", new THREE.Float32BufferAttribute(SD, 4)); g.setIndex(idx);
    const m = new THREE.Mesh(g, iceMaterial(reflect)); m.receiveShadow = true; m.name = "ice"; root.add(m); root.userData.ice = m; }

  // trees: real ones near the car, baked pictures of the same trees further away
  const geos = plants.geos, frondTex = plants.map, pics = bakeImpostors(renderer, geos, frondTex, kit.back), uLod = { value: new THREE.Vector3(0, 0, 90) };
  const treeMat = patch(new THREE.MeshLambertMaterial({ map: frondTex, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.38 }), { key: "tree", frag: { normal_fragment_maps: "normal=normalize(vNormal);" }, out: TREE_OUT });
  treeMat.alphaToCoverage = false;
  const nearMax = 420, near = geos.map((g) => { const m = new THREE.InstancedMesh(g, treeMat, nearMax); m.count = 0; m.frustumCulled = false; m.castShadow = true; m.receiveShadow = false; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(nearMax * 3), 3); root.add(m); return m; });
  const farMat = patch(new THREE.MeshLambertMaterial({ map: pics, alphaTest: 0.42 }), {
    key: "far", uniforms: { uLod },
    vertPars: "attribute vec3 aPos; attribute vec4 aDim; uniform vec3 uLod; varying float vTint; vec3 bbR(){ vec3 c=cameraPosition-aPos; return normalize(vec3(c.z,0.,-c.x)); }",
    vert: { beginnormal_vertex: "vec3 bR=bbR(); vec3 objectNormal=normalize(bR*position.x*2.6+vec3(0.,.75,0.)+normalize(vec3(cameraPosition.x-aPos.x,0.,cameraPosition.z-aPos.z))*.75);", begin_vertex: "float on=step(uLod.z,distance(aPos.xz,uLod.xy)); vec3 transformed=aPos+(bR*position.x*aDim.y*sign(aDim.w)+vec3(0.,position.y*aDim.x,0.))*on;" },
    vertEnd: "vMapUv=vec2((aDim.z+uv.x)/3.,uv.y); vTint=abs(aDim.w);", pars: "varying float vTint;", frag: { color_fragment: "diffuseColor.rgb*=vTint;", normal_fragment_maps: "normal=normalize(vNormal);" }, out: TREE_OUT,
  });
  const quad = new THREE.BufferGeometry(); quad.setAttribute("position", new THREE.Float32BufferAttribute([-0.25, -0.02, 0, 0.25, -0.02, 0, -0.25, 1.04, 0, 0.25, 1.04, 0], 3)); quad.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2)); quad.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); quad.setIndex([0, 1, 2, 1, 3, 2]);
  farMat.side = THREE.DoubleSide;
  for (let s = 0; s < T.span; s += 90) {
    const l = trees.filter((t) => t.s >= s && t.s < s + 90); if (!l.length) continue;
    const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; for (const k of ["position", "uv", "normal"]) g.setAttribute(k, quad.attributes[k]); g.instanceCount = l.length;
    const A = new Float32Array(l.length * 3), D = new Float32Array(l.length * 4), box = new THREE.Box3(), v = new THREE.Vector3(); l.forEach((t, i) => { A.set([t.x, t.y, t.z], i * 3); D.set([t.h, t.w, t.v, t.tint * (t.a > 3.14 ? 1 : -1)], i * 4); box.expandByPoint(v.set(t.x, t.y, t.z)); });
    g.setAttribute("aPos", new THREE.InstancedBufferAttribute(A, 3)); g.setAttribute("aDim", new THREE.InstancedBufferAttribute(D, 4)); g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 18;
    const m = new THREE.Mesh(g, farMat); m.layers.enable(LAYER_MIRROR); root.add(m);
  }

  // rocks with snow caps
  { const N = makeNoise(44), g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.62 + 0.55 * N(x * 1.6 + 7, z * 1.6 + y * 1.3) + 0.14 * N(x * 5 + 2, z * 5 + y * 4); p.setXYZ(i, x * k * 1.25, y * k * 0.72, z * k); } g.computeVertexNormals();
    const mat = patch(new THREE.MeshLambertMaterial({ color: 0xffffff }), { key: "rock-" + kit.key, uniforms: {}, pars: "uniform sampler2D uNoise;", frag: { color_fragment: kit.rock } });
    root.userData.rock = { g, mat };
    const q = new THREE.Matrix4(), e = new THREE.Euler(); for (let s = 0; s < T.span; s += 160) { const l = rocks.filter((k) => k.s >= s && k.s < s + 160); if (!l.length) continue; const m = new THREE.InstancedMesh(g, mat, l.length); l.forEach((k, i) => { q.makeRotationFromEuler(e.set(0, k.a, 0)).scale(new THREE.Vector3(k.k, k.k, k.k)).setPosition(k.x, k.y - k.k * 0.04, k.z); m.setMatrixAt(i, q); }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); root.add(m); } }
  await step("props");

  const lampOn = buildProps(T, root, signTex, r, kit); let gate = null;
  /** The finish of the qualifying on a stage: a chequered line and a banner between two balloons (nothing to drive into). */
  const qualyGate = (s, on) => {
    if (on && !gate && !T.loop) { gate = new THREE.Group(); gate.userData.s = s; const p = T.at(s), c = document.createElement("canvas"); c.width = 512; c.height = 64; const g = c.getContext("2d"); g.fillStyle = "#f8f1e2"; g.fillRect(0, 0, 512, 64); g.fillStyle = "#14202b"; for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) g.fillRect(i * 16, j * 16, 16, 16); const line = new THREE.CanvasTexture(c); line.colorSpace = THREE.SRGBColorSpace;
      const strip = new THREE.PlaneGeometry(11, 1.6, 22, 2), P = strip.attributes.position; for (let i = 0; i < P.count; i++) { const ds = P.getY(i), dd = P.getX(i), q = T.pos(s + ds, dd); P.setXYZ(i, q.x, T.height(s + ds, dd, q.x, q.z) + 0.05, q.z); } strip.computeVertexNormals(); gate.add(new THREE.Mesh(strip, patch(new THREE.MeshLambertMaterial({ map: line, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), { key: "gate", out: "outgoingLight+=diffuseColor.rgb*.42;" })));
      const c2 = document.createElement("canvas"); c2.width = 1024; c2.height = 128; const b = c2.getContext("2d"); b.fillStyle = "#f4502f"; b.fillRect(0, 0, 1024, 128); b.drawImage(c, 0, 0, 512, 32, 0, 0, 1024, 26); b.drawImage(c, 0, 0, 512, 32, 0, 102, 1024, 26); b.fillStyle = "#f8f1e2"; b.font = 'italic 700 74px "Barlow Condensed"'; b.textAlign = "center"; b.textBaseline = "middle"; b.fillText("QUALIFYING FINISH", 512, 67); const word = new THREE.CanvasTexture(c2); word.colorSpace = THREE.SRGBColorSpace; word.anisotropy = 4;
      const m = new THREE.Matrix4().makeRotationY(p.h).setPosition(p.x, p.y, p.z), cloth = patch(new THREE.MeshLambertMaterial({ map: word }), { key: "gate", out: "outgoingLight+=diffuseColor.rgb*.42;" }), sheet = new THREE.PlaneGeometry(13, 1.63), a1 = new THREE.Mesh(sheet.clone().rotateY(Math.PI).applyMatrix4(m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 5.4, 0))), cloth), a2 = new THREE.Mesh(sheet.applyMatrix4(m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 5.4, 0.04))), cloth); gate.add(a1, a2);
      const ball = new Builder(); for (const e of [-1, 1]) { const at = (x, y) => m.clone().multiply(new THREE.Matrix4().makeTranslation(x * e, y, 0)); ball.add(new THREE.SphereGeometry(1.5, 16, 12), "#1d7d86", at(6.5, 8.6)); ball.add(new THREE.SphereGeometry(1.53, 16, 2, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.16), "#f8efdc", at(6.5, 8.6)); ball.add(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 5), "#f8efdc", at(6.5, 6.3)); } gate.add(new THREE.Mesh(ball.build(), patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { key: "gate", out: "outgoingLight+=diffuseColor.rgb*.42;" }))); root.add(gate); }
    if (gate) gate.visible = on;
  };
  const items = makeItems(T, kit, signTex, root.userData.rock, lampOn); root.add(items.root);
  const mountains = kit.mountains(T.seed, T); root.add(mountains); const moments = special ? special.buildMoments(T, root, kit, frondTex) : null;

  // which trees are close: refreshed a few times per second
  let lx = 1e9, lz = 1e9; const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), eul = new THREE.Euler();
  const lod = (x, z, radius, force) => {
    if (!force && (x - lx) ** 2 + (z - lz) ** 2 < 36 && uLod.value.z === radius) return; lx = x; lz = z; uLod.value.set(x, z, radius);
    const n = [0, 0, 0], R2 = radius * radius; for (const t of trees) { if ((t.x - x) ** 2 + (t.z - z) ** 2 >= R2 || n[t.v] >= nearMax) continue; const i = n[t.v]++; m4.makeRotationFromEuler(eul.set(0, t.a, 0)).scale(v3.set(t.w, t.h, t.w)).setPosition(t.x, t.y, t.z); near[t.v].setMatrixAt(i, m4); near[t.v].instanceColor.setXYZ(i, t.tint, t.tint, t.tint); }
    near.forEach((m, i) => { m.count = n[i]; m.visible = n[i] > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; });
  };
  return { root, qualyGate, gateAt: () => (gate?.visible ? gate.userData.s : null), moments, mountains, reflect, shared, lod, items, trees: trees.length, dispose() { root.traverse((o) => { o.geometry?.dispose?.(); if (o.material) { o.material.map?.dispose?.(); o.material.uniforms?.uMap?.value?.dispose?.(); o.material.dispose(); } if (o.isInstancedMesh) o.dispose(); }); pics.free(); signTex.dispose(); frondTex.dispose(); } };
}

function chunks(g, all, per, mat, root, road) {
  const P = g.attributes.position; for (let i = 0; i < all.length; i += per) {
    const part = all.slice(i, i + per), c = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) c.setAttribute(k, g.attributes[k]); c.setIndex(part);
    const box = new THREE.Box3(), v = new THREE.Vector3(); for (const j of part) box.expandByPoint(v.fromBufferAttribute(P, j)); c.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); c.boundingBox = box;
    const m = new THREE.Mesh(c, mat); m.receiveShadow = true; m.castShadow = road; root.add(m);
  }
}

function buildProps(T, root, signTex, r, kit) {
  const solid = new Builder(), cloth = new Builder(), glow = new Builder(), lamps = [], lampOf = new Map();
  const at = (s, d) => { const p = T.pos(s, d); return { x: p.x, z: p.z, y: T.height(s, d, p.x, p.z), h: p.h }; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const UV = { start: [0, 0.76, 1, 0.23], finish: [0, 0.51, 1, 0.23], chevron: [0, 0, 0.5, 0.5], cloth: [0.5, 0, 0.5, 0.5] };
  // start and finish gates: two inflated legs and a banner, readable from both sides
  for (const [s, uv, c] of T.loop ? [[T.marks.line, UV.finish, "#1d7d86"]] : [[T.start + 40, UV.start, "#1d7d86"], [T.finish, UV.finish, "#1d7d86"]]) {
    const p = T.at(s), y = p.y, W = 8.2, m = new THREE.Matrix4().makeRotationY(p.h).setPosition(p.x, y, p.z), L = (x, yy, z, ry = 0, rx = 0, rz = 0) => m.clone().multiply(M(x, yy, z, ry, rx, rz));
    for (const k of [-1, 1]) { solid.add(new THREE.CylinderGeometry(0.62, 0.78, 6.4, 14), c, L(k * W, 3, 0)); solid.add(new THREE.SphereGeometry(0.64, 14, 8), c, L(k * W, 6.2, 0)); for (const q of [1.2, 2.6, 4]) solid.add(new THREE.CylinderGeometry(0.74, 0.76, 0.34, 14), "#f4efe4", L(k * W, q, 0)); }
    solid.add(new THREE.CylinderGeometry(0.6, 0.6, W * 2, 12), c, L(0, 6.25, 0, 0, 0, Math.PI / 2));
    cloth.add(new THREE.PlaneGeometry(W * 1.72, 1.9), "#ffffff", L(0, 5.15, -0.66, Math.PI), uv); cloth.add(new THREE.PlaneGeometry(W * 1.72, 1.9), "#ffffff", L(0, 5.15, 0.66), uv);
    for (let k = -3; k <= 3; k++) { const q = new THREE.Vector3(k * 2.1, 6.95, -0.2).applyMatrix4(m); glow.add(new THREE.SphereGeometry(0.13, 8, 6), "#ffd9a0", M(q.x, q.y, q.z)); lamps.push([q.x, q.y, q.z, 2.2]); }
  }
  // lanterns are items (a car can knock them over): only their halo is made here. Their light on the snow is in the snow shader
  T.scenery.items.forEach((it, i) => { if (it.kind === "lantern") { lampOf.set(i, lamps.length); lamps.push([it.x, it.y + 1.6, it.z, 3.4]); } });
  // cabins with lit windows near the start, the lake and the finish
  for (const { x, y, z, a, k } of T.scenery.houses) { const m = new THREE.Matrix4().makeRotationY(a).setPosition(x, y, z), L = (X, Y, Z, ry = 0, rx = 0, rz = 0) => m.clone().multiply(M(X * k, Y * k, Z * k, ry, rx, rz)), b = (w, h, dd) => box(w * k, h * k, dd * k); kit.house(solid, glow, lamps, m, k, L, b); }
  // the timber bridge over the ravine: rails, posts down into the snow and braces
  for (const b of T.bridges) if (!b.high) for (const e of [-1, 1]) for (let s = b.a - 6; s <= b.b + 6; s += 4) {
    const p = T.pos(s, e * 4.85), y = T.yAt(s), q = T.pos(s + 2, e * 4.85), ry = p.h; solid.add(box(0.26, 11, 0.26), "#4d3527", M(p.x, y - 4.2, p.z, ry)); solid.add(box(0.2, 0.2, 4.1), "#6b4a34", M(q.x, y + 1.15, q.z, q.h)); solid.add(box(0.2, 0.2, 4.1), "#6b4a34", M(q.x, y + 0.6, q.z, q.h)); solid.add(box(0.34, 0.6, 4.1), "#5a3d2b", M(q.x, y - 0.25, q.z, q.h)); solid.add(box(0.3, 0.1, 4.1), kit.cap, M(q.x, y + 1.29, q.z, q.h)); solid.add(box(0.16, 0.2, 5.4), "#4d3527", M(q.x, y - 2.2, q.z, q.h, (s / 4 | 0) % 2 ? 0.7 : -0.7));
  }
  // the canyon gap: a timber ramp with a striped edge, so the lip stands out from the sand long before you reach it
  for (const g of [...T.gaps, ...T.drops.map((d) => ({ a: d.s }))]) for (let s = g.a - 15; s < g.a + 0.3; s += 0.62) {
    const p = T.at(s), pitch = -Math.atan2(T.yAt(Math.min(g.a, s + 0.4)) - T.yAt(Math.min(g.a, s + 0.4) - 1.4), 1.4), edge = s > g.a - 1.5, n = Math.round((s - g.a) / 0.62);
    if (!edge) solid.add(box(12.4, 0.1, 0.56), ["#8a5f3c", "#9b6c45", "#7d5535"][((n % 3) + 3) % 3], M(p.x, T.yAt(s) + 0.01, p.z, p.h, pitch)); else for (let k = 0; k < 10; k++) { const q = T.pos(s, (k - 4.5) * 1.24); solid.add(box(1.24, 0.12, 0.62), (k + n) & 1 ? "#1f2329" : "#ffcf33", M(q.x, Math.min(T.yAt(s), T.yAt(g.a)) + 0.02, q.z, p.h, pitch)); }
  }
  const mk = (b, mat, shadow) => { const g = b.build(); if (!g.attributes.position) return; const m = new THREE.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = shadow; m.frustumCulled = false; root.add(m); return m; };
  mk(solid, patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { key: "plain" }), true);
  mk(cloth, patch(new THREE.MeshLambertMaterial({ map: signTex, side: THREE.DoubleSide }), { key: "cloth", out: "outgoingLight+=diffuseColor.rgb*.10*uLamp;" }), true);
  mk(glow, patch(new THREE.MeshBasicMaterial({ vertexColors: true }), { key: "glow", out: "outgoingLight*=.5+2.6*uLamp;" }), false);
  // people behind the bank: they jump when a car comes
  const P = new Builder(); P.add(new THREE.CapsuleGeometry(0.24, 0.5, 4, 8), "#ffffff", M(0, 0.95, 0)); P.add(new THREE.CylinderGeometry(0.11, 0.1, 0.7, 6), "#4a4f5e", M(-0.12, 0.35, 0)); P.add(new THREE.CylinderGeometry(0.11, 0.1, 0.7, 6), "#4a4f5e", M(0.12, 0.35, 0)); P.add(new THREE.SphereGeometry(0.16, 10, 8), "#e7b796", M(0, 1.52, 0.02)); P.add(new THREE.SphereGeometry(0.175, 10, 6, 0, 7, 0, 1.5), "#ffffff", M(0, 1.56, 0)); P.add(new THREE.SphereGeometry(0.06, 6, 5), "#fff6e8", M(0, 1.76, 0)); for (const k of [-1, 1]) P.add(new THREE.CapsuleGeometry(0.075, 0.42, 3, 6), "#ffffff", M(k * 0.36, 1.42, 0, 0, 0, -k * 0.55));
  const crowdG = P.build(), crowdM = patch(new THREE.MeshLambertMaterial({ vertexColors: true }), { key: "people", vertPars: "uniform float uTime;", vert: { begin_vertex: "vec3 transformed=position; float ph=float(gl_InstanceID)*2.4; transformed.y+=abs(sin(uTime*(5.+fract(ph)*3.)+ph))*.22; transformed.x+=step(1.25,position.y)*sin(uTime*7.+ph)*.06;" } }), coats = ["#d8402e", "#1d7d86", "#e9a72c", "#7a3f8a", "#2d5fa8", "#c9d2dc", "#3d8b56"];
  { const l = T.scenery.crowd; for (let s = 0; s < l.length; s += 24) { const spots = l.slice(s, s + 24), pm = new THREE.InstancedMesh(crowdG, crowdM, spots.length), q = new THREE.Matrix4(), cc = new THREE.Color(); spots.forEach((p, i) => { q.makeRotationY(p.h + (p.sg > 0 ? -1.57 : 1.57) + (r() - 0.5)).setPosition(p.x, p.y - 0.05, p.z); pm.setMatrixAt(i, q); pm.setColorAt(i, cc.set(coats[Math.floor(r() * coats.length)])); }); pm.castShadow = true; pm.computeBoundingSphere(); root.add(pm); } }
  // soft halos around every lamp
  const hg = new THREE.BufferGeometry(); hg.setAttribute("position", new THREE.Float32BufferAttribute(lamps.flatMap((l) => l.slice(0, 3)), 3)); hg.setAttribute("aSize", new THREE.Float32BufferAttribute(lamps.map((l) => l[3]), 1));
  const halo = new THREE.Points(hg, new THREE.ShaderMaterial({ uniforms: { ...U, uPx: shared.uPx = shared.uPx ?? { value: 800 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: "attribute float aSize; uniform float uPx,uLamp; varying float vA; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; float d=-p.z; gl_PointSize=min(aSize*uPx/d,420.); vA=uLamp*exp(-d*.006)*smoothstep(.5,4.,d); }",
    fragmentShader: "varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=pow(max(1.-r,0.),2.6); gl_FragColor=vec4(vec3(1.,.56,.22)*a*vA*.85,1.); }" }));
  if (!lamps.length) halo.visible = false; halo.frustumCulled = false; halo.layers.enable(LAYER_MIRROR); root.add(halo);
  /** A lantern that lies in the snow gives no light any more. */
  return (i, on) => { const n = lampOf.get(i); if (n == null) return; hg.attributes.aSize.setX(n, on ? lamps[n][3] : 0); hg.attributes.aSize.needsUpdate = true; };
}
