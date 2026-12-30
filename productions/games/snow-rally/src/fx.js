// Snow spray, falling snow, tyre tracks pressed into the road, the lake mirror and the picture's finishing (glow, shafts, blur, grade).
import * as THREE from "three";
import { U } from "./shade.js";
import { puff } from "./textures.js";
import { TRACK_LEN, TRACK_W, LAYER_MIRROR } from "./world.js";

// ---------------------------------------------------------------- particles
export class Spray {
  constructor(n = 2600) {
    this.n = n; this.i = 0; this.P = new Float32Array(n * 3); this.V = new Float32Array(n * 3); this.D = new Float32Array(n * 4); this.life = new Float32Array(n); this.age = new Float32Array(n).fill(9); this.s0 = new Float32Array(n); this.s1 = new Float32Array(n); this.kind = new Uint8Array(n); this.al = new Float32Array(n);
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute("aD", new THREE.BufferAttribute(this.D, 4).setUsage(THREE.DynamicDrawUsage));
    this.u = { ...U, uPx: { value: 800 }, uMap: { value: puff() }, uHead: { value: new THREE.Vector4(0, 0, 0, 0) }, uHeadDir: { value: new THREE.Vector3(0, 0, 1) }, uHemi: { value: new THREE.Color() } };
    this.mesh = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false,
      vertexShader: "attribute vec4 aD; uniform float uPx; varying float vA,vK; varying vec3 vW; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; float d=max(.1,-p.z); vec4 q=projectionMatrix*vec4(p.xy,min(-.3,p.z+aD.x*.75),1.); gl_Position.z=q.z/q.w*gl_Position.w; gl_PointSize=min(aD.x*uPx/d,360.); vA=aD.y*smoothstep(1.4,4.6,d); vK=aD.z; vW=(modelMatrix*vec4(position,1.)).xyz; }",
      fragmentShader: /* glsl */`uniform sampler2D uMap; uniform vec3 uSunDir,uSunCol,uSkyAmb,uFogCol,uHeadDir,uDust; uniform vec4 uHead; uniform float uLamp,uFogDens; varying float vA,vK; varying vec3 vW;
        void main(){ vec2 c=gl_PointCoord; vec4 t; float hot=step(15.5,vK), white=step(7.5,vK)*(1.-hot), K=vK-8.*white-16.*hot; if(K<3.5){ vec2 o=vec2(mod(K,2.),floor(K/2.)); t=texture2D(uMap,(c+o)*.5); t.a=min(1.,t.a*1.5); } else { float r=length(c-.5)*2.; t=vec4(vec3(1.-.35*c.y),1.-smoothstep(.55,1.,r)); }
          vec3 rd=vW-cameraPosition; float dist=length(rd); rd/=dist; float back=pow(max(dot(rd,uSunDir),0.),6.);
          vec3 col=t.rgb*mix(uDust,vec3(1.),white)*(uSkyAmb*1.05+uSunCol*(.13+.42*back)); vec3 h=vW-uHead.xyz; float hd=length(h); float cone=smoothstep(.80,.97,dot(h/hd,uHeadDir)); col+=vec3(1.,.80,.52)*uLamp*uHead.w*cone*(5./(1.+hd*.35));
          col=mix(col,vec3(3.2,.95,.14)*t.r,hot); col=mix(col,uFogCol,(1.-hot*.6)*(1.-exp(-pow(dist*uFogDens,1.6)))); gl_FragColor=vec4(col,t.a*vA); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  /** `look`: 0 the dust of this world, 8 white (water, steam, snow), 16 glowing. */
  emit(x, y, z, vx, vy, vz, s0, s1, life, alpha, clump, look = 0) {
    const i = this.i = (this.i + 1) % this.n; this.P.set([x, y, z], i * 3); this.V.set([vx, vy, vz], i * 3); this.s0[i] = s0; this.s1[i] = s1; this.life[i] = life; this.age[i] = 0; this.al[i] = alpha; this.D[i * 4 + 2] = (clump ? 4 : Math.floor(Math.random() * 4)) + look; this.kind[i] = clump ? 1 : 0;
  }
  /** Snow thrown up by a car: rooster tails behind the wheels, a cloud in a slide, less on the ice. */
  car(c, dt, power, lod = 1) {
    if (c.air || c.speed < 5) return;
    const sl = Math.min(1, Math.abs(c.slip) * 2.4), rate = (c.speed / 46 * 85 + sl * 130 + (c.gas ? 20 : 0)) * power * lod * (1 - 0.45 * c.ice), s = Math.sin(c.h), k = Math.cos(c.h);
    c.acc = (c.acc ?? 0) + rate * dt;
    while (c.acc > 1) { c.acc--; const e = Math.random() < 0.5 ? 1 : -1, r = Math.random, x = c.x - s * 1.5 + k * e * 0.78, z = c.z - k * 1.5 - s * e * 0.78, out = c.slip * -c.speed * 0.32 + e * (0.4 + r() * 1.3), back = c.speed * (0.30 + r() * 0.22);
      if (r() < 0.2) this.emit(x, c.y + 0.12, z, c.vx - s * back * 1.4 + k * out * 1.5 + r() - 0.5, 2.2 + r() * 3.6 * (0.4 + sl), c.vz - k * back * 1.4 - s * out * 1.5 + r() - 0.5, 0.05 + r() * 0.1, 0.05, 0.6 + r() * 0.5, 0.9, true);
      else this.emit(x, c.y + 0.2, z, c.vx * 0.72 - s * back * 0.4 + k * out, 0.7 + r() * 1.5 + sl * 1.2, c.vz * 0.72 - k * back * 0.4 - s * out, 0.45 + r() * 0.35, 1.7 + r() * 1.7 + sl * 1.5, 0.5 + r() * 0.75, (0.27 + 0.20 * sl) * (0.7 + r() * 0.6), false); }
  }
  burst(x, y, z, vx, vz, n) { for (let i = 0; i < n; i++) { const r = Math.random, a = r() * 7, q = r() * 4; r() < 0.45 ? this.emit(x, y + 0.3, z, vx * 0.6 + Math.cos(a) * q, 2 + r() * 5, vz * 0.6 + Math.sin(a) * q, 0.07 + r() * 0.16, 0.07, 0.8 + r() * 0.5, 0.95, true) : this.emit(x, y + 0.4, z, vx * 0.4 + Math.cos(a) * q, 1 + r() * 2.4, vz * 0.4 + Math.sin(a) * q, 0.6, 2.4 + r() * 1.6, 0.8 + r() * 0.8, 0.42, false); } }
  step(dt) {
    const { P, V, D } = this; for (let i = 0; i < this.n; i++) { const a = this.age[i] += dt, L = this.life[i]; if (a >= L) { D[i * 4 + 1] = 0; D[i * 4] = 0; continue; }
      const t = a / L, k = i * 3, cl = this.kind[i], dr = cl ? 0.6 : 2.2; V[k] *= 1 - dr * dt; V[k + 2] *= 1 - dr * dt; V[k + 1] -= (cl ? 14 : 0.9) * dt; if (!cl) V[k + 1] *= 1 - 1.4 * dt; P[k] += V[k] * dt; P[k + 1] += V[k + 1] * dt; P[k + 2] += V[k + 2] * dt;
      D[i * 4] = this.s0[i] + (this.s1[i] - this.s0[i]) * (1 - (1 - t) * (1 - t)); D[i * 4 + 1] = this.al[i] * (cl ? 1 - t * t : Math.min(1, t * 9) * (1 - t) * (1 - t * 0.3)); }
    this.g.attributes.position.needsUpdate = true; this.g.attributes.aD.needsUpdate = true;
  }
  clear() { this.age.fill(9); }
}
export function makeSnowfall(n = 1100) {
  const g = new THREE.BufferGeometry(), a = new Float32Array(n * 3); for (let i = 0; i < a.length; i++) a[i] = Math.random(); g.setAttribute("position", new THREE.BufferAttribute(a, 3));
  const u = { ...U, uPx: { value: 800 }, uAmount: { value: 1 }, uHead: { value: new THREE.Vector4() }, uHeadDir: { value: new THREE.Vector3(0, 0, 1) } };
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
    vertexShader: "uniform float uTime,uPx,uAmount,uLamp; uniform vec4 uHead; uniform vec3 uHeadDir; varying float vA,vH; void main(){ vec3 B=vec3(34.,16.,34.); vec3 q=position*B+vec3(sin(uTime*.7+position.y*20.)*.6+uTime*.9,-uTime*(1.3+position.x),cos(uTime*.6+position.x*20.)*.6); q=mod(q-cameraPosition,B)-B*.5; vec3 w=q+cameraPosition; vec4 p=viewMatrix*vec4(w,1.); gl_Position=projectionMatrix*p; float d=-p.z; gl_PointSize=clamp((.030+.030*position.z)*uPx/max(d,.4),1.,9.); vec3 h=w-uHead.xyz; float hd=length(h); vH=uLamp*uHead.w*smoothstep(.86,.98,dot(h/hd,uHeadDir))*(4./(1.+hd*.25)); vA=step(fract(position.x*7.+position.y*13.),uAmount)*smoothstep(1.2,3.5,d)*(1.-smoothstep(12.,17.,d)); }",
    fragmentShader: "uniform vec3 uSkyAmb,uSunCol,uDust; varying float vA,vH; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(uDust*(uSkyAmb*1.2+uSunCol*.22)+vec3(1.,.82,.58)*vH,(1.-smoothstep(.3,1.,r))*vA*.8); }" }));
  m.frustumCulled = false; m.renderOrder = 6; m.u = u; return m;
}

// ---------------------------------------------------------------- tyre tracks (road space: across = 40 m, along = 160 m, rolling)
export class Tracks {
  constructor(renderer) {
    this.r = renderer; this.rt = new THREE.WebGLRenderTarget(512, 2048, { depthBuffer: false, wrapT: THREE.RepeatWrapping, wrapS: THREE.ClampToEdgeWrapping }); this.max = 220;
    const g = this.g = new THREE.BufferGeometry(); this.P = new Float32Array(this.max * 12); this.C = new Float32Array(this.max * 12); g.setAttribute("position", new THREE.BufferAttribute(this.P, 3)); g.setAttribute("aC", new THREE.BufferAttribute(this.C, 3)); const idx = []; for (let i = 0; i < this.max; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2); g.setIndex(idx);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: "attribute vec3 aC; varying vec3 v; void main(){ v=aC; gl_Position=vec4(position.xy,0.,1.); }", fragmentShader: "varying vec3 v; void main(){ float e=abs(v.x); gl_FragColor=v.z>.5?vec4(0.,(1.-e)*v.y,0.,1.):vec4((1.-smoothstep(.55,.8,e))*v.y,smoothstep(.62,.8,e)*(1.-smoothstep(.85,1.,e))*v.y,0.,1.); }" })); this.m.frustumCulled = false;
    this.sc = new THREE.Scene(); this.sc.add(this.m); this.cam = new THREE.Camera(); this.n = 0; this.last = new Map(); this.head = null;
  }
  reset() { const a = this.r.getClearColor(new THREE.Color()).clone(), al = this.r.getClearAlpha(); this.rt.scissorTest = false; this.r.setRenderTarget(this.rt); this.r.setClearColor(0, 0); this.r.clear(true, false, false); this.r.setClearColor(a, al); this.r.setRenderTarget(null); this.last.clear(); this.head = null; this.n = 0; }
  seg(s0, d0, s1, d1, w, k, kind) {
    if (this.n >= this.max) return; const L = TRACK_LEN, base = Math.floor(Math.min(s0, s1) / L) * L;
    for (const off of Math.max(s0, s1) - base > L ? [0, L] : [0]) { if (this.n >= this.max) return; const i = this.n++ * 12, y0 = (s0 - base - off) / L * 2 - 1, y1 = (s1 - base - off) / L * 2 - 1, X = (d) => d / TRACK_W * 2; this.P.set([X(d0 - w), y0, 0, X(d0 + w), y0, 0, X(d1 - w), y1, 0, X(d1 + w), y1, 0], i); this.C.set([-1, k, kind, 1, k, kind, -1, k, kind, 1, k, kind], i); }
  }
  /** One car's four wheels; yaw = heading against the road. */
  car(id, s, d, yaw, slip, speed, air, playerS) {
    const old = this.last.get(id), c = Math.cos(yaw), n = Math.sin(yaw), W = [];
    for (const [z, x] of [[1.27, 0.78], [1.27, -0.78], [-1.24, 0.78], [-1.24, -0.78]]) W.push([s + z * c - x * n, d + z * n + x * c]);
    if (old && !air && Math.abs(s - old.s) < 6 && s - playerS < TRACK_LEN / 2 - 8) { const sl = Math.min(1, Math.abs(slip) * 3); W.forEach(([a, b], i) => { const o = old.W[i]; if (i > 1 && sl > 0.12) this.seg(o[0], o[1], a, b, 0.42 + sl * 0.5, 0.35 + sl * 0.5, 1); this.seg(o[0], o[1], a, b, 0.19 + sl * 0.05, 0.85, 0); }); }
    this.last.set(id, { s, W });
  }
  flush(playerS) {
    const r = this.r, L = TRACK_LEN, front = playerS + L / 2 - 6; if (this.head == null) this.head = front - 30; const auto = r.autoClear; r.autoClear = false; r.setRenderTarget(this.rt);
    if (front > this.head) { const col = r.getClearColor(new THREE.Color()).clone(), al = r.getClearAlpha(); r.setClearColor(0, 0); let a = this.head, b = Math.min(front, a + L); while (a < b) { const e = Math.min(b, (Math.floor(a / L) + 1) * L), y0 = Math.floor((a % L) / L * 2048), y1 = Math.ceil(((e - 1e-4) % L) / L * 2048); this.rt.scissor.set(0, y0, 512, Math.max(1, y1 - y0)); this.rt.scissorTest = true; r.setRenderTarget(this.rt); r.clear(true, false, false); a = e; } this.rt.scissorTest = false; this.rt.scissor.set(0, 0, 512, 2048); r.setRenderTarget(this.rt); r.setClearColor(col, al); this.head = front; }
    if (this.n) { this.g.setDrawRange(0, this.n * 6); this.g.attributes.position.needsUpdate = true; this.g.attributes.aC.needsUpdate = true; r.render(this.sc, this.cam); this.n = 0; }
    r.setRenderTarget(null); r.autoClear = auto;
  }
}

// ---------------------------------------------------------------- lake mirror
export class Mirror {
  constructor() { this.cam = new THREE.PerspectiveCamera(); this.cam.layers.set(LAYER_MIRROR); this.rt = null; this.plane = new THREE.Plane(); this.q = new THREE.Vector4(); this.v = new THREE.Vector4(); }
  size(w) { if (this.w === w) return; this.w = w; this.rt?.dispose(); this.rt = w ? new THREE.WebGLRenderTarget(w, Math.round(w * 0.75), { type: THREE.HalfFloatType }) : null; }
  render(renderer, scene, camera, y, refl, hide) {
    if (!this.rt) { refl.uReflOn.value = 0; return; }
    const c = this.cam; c.near = camera.near; c.far = camera.far; c.fov = camera.fov; c.aspect = camera.aspect; c.projectionMatrix.copy(camera.projectionMatrix);
    // mirror the camera in the plane y; flipping the picture is undone by the lookup matrix
    const p = camera.position, dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    c.position.set(p.x, 2 * y - p.y, p.z); c.up.set(-up.x, up.y, -up.z); c.lookAt(p.x + dir.x, 2 * y - p.y - dir.y, p.z + dir.z); c.updateMatrixWorld();
    refl.uReflM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
    // clip everything under the ice (oblique near plane)
    this.plane.set(new THREE.Vector3(0, 1, 0), -y - 0.02).applyMatrix4(c.matrixWorldInverse); const q = this.q.set(this.plane.normal.x, this.plane.normal.y, this.plane.normal.z, this.plane.constant), e = c.projectionMatrix.elements, v = this.v;
    v.set((Math.sign(q.x) + e[8]) / e[0], (Math.sign(q.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); q.multiplyScalar(2 / q.dot(v)); e[2] = q.x; e[6] = q.y; e[10] = q.z + 1; e[14] = q.w;
    const sh = renderer.shadowMap.autoUpdate, was = hide.map((o) => o.visible); hide.forEach((o) => (o.visible = false)); renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(scene, c); renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = sh; hide.forEach((o, i) => (o.visible = was[i]));
    refl.uRefl.value = this.rt.texture; refl.uReflOn.value = 1;
  }
}

// ---------------------------------------------------------------- finishing the picture
const VS = "varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }";
export class Post {
  constructor(renderer) {
    this.r = renderer; this.sc = new THREE.Scene(); this.cam = new THREE.Camera(); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.sc.add(this.q);
    const mk = (fs, u, defines) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: "varying vec2 vUv;\n" + fs, depthTest: false, depthWrite: false, defines: defines ?? {} });
    this.bright = mk("uniform sampler2D t; uniform vec2 px; uniform float uExp; void main(){ vec3 c=min(texture2D(t,vUv+px*vec2(-1.,-1.)).rgb,8.)+min(texture2D(t,vUv+px*vec2(1.,-1.)).rgb,8.)+min(texture2D(t,vUv+px*vec2(-1.,1.)).rgb,8.)+min(texture2D(t,vUv+px*vec2(1.,1.)).rgb,8.); c*=.25*uExp; float l=max(c.r,max(c.g,c.b)); float sky=1.-.25*(texture2D(t,vUv+px*vec2(-1.,-1.)).a+texture2D(t,vUv+px*vec2(1.,-1.)).a+texture2D(t,vUv+px*vec2(-1.,1.)).a+texture2D(t,vUv+px*vec2(1.,1.)).a); gl_FragColor=vec4(c*smoothstep(.72,1.7,l),clamp(sky,0.,1.)); }", { t: { value: null }, px: { value: new THREE.Vector2() }, uExp: { value: 1 } });
    this.blur = mk("uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,vUv).rgb*.227; c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316; c+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*.070; gl_FragColor=vec4(c,1.); }", { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.shaft = mk("uniform sampler2D t; uniform vec2 sun; void main(){ vec2 d=(sun-vUv)/14.*.72; vec2 p=vUv+d*fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)*.9; vec3 c=vec3(0.); float w=1.; for(int i=0;i<14;i++){ vec4 q=texture2D(t,p); c+=q.rgb*q.a*w; w*=.92; p+=d; } gl_FragColor=vec4(c/9.,1.); }", { t: { value: null }, sun: { value: new THREE.Vector2() } });
    this.final = mk(/* glsl */`uniform sampler2D t,tB,tC,tS; uniform float uExp,uSpeed,uTime,uNight,uAsp,uBloom,uShaft,uHit,uWet; uniform vec2 uVp; uniform vec3 uShaftCol,uDust;
      vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec2 vUv=vUv; if(uWet>.01){ vec2 g=vUv*vec2(uAsp,1.)*vec2(17.,11.)+vec2(0.,uWet*1.6); vec2 id=floor(g), f=fract(g)-.5; float h1=hash(id), h2=hash(id+7.3); vec2 o=f-(vec2(h1,h2)-.5)*.5; float R=(.06+.26*h2*h2)*smoothstep(0.,.35,uWet-h1*.45)*step(.45,hash(id+3.1)); float in1=1.-smoothstep(R*.25,R+.001,length(o*vec2(1.,.8))); vUv+=o*in1*vec2(-.13,-.17)+vec2(sin(vUv.y*30.+uWet*9.),0.)*.012*uWet*uWet; } vec2 q=vUv-uVp; vec2 qa=q*vec2(uAsp,1.); float r=length(qa/vec2(max(uAsp,1.),1.));
        // motion blur: the world streams out of the vanishing point, the own car in the middle stays sharp
        vec2 cq=(vUv-vec2(.5,.27))*vec2(uAsp,1.); float car=smoothstep(.17,.36,length(cq*vec2(.92,.95))); float amt=uSpeed*smoothstep(.10,.75,r)*car*.062; vec3 c=vec3(0.); float j=hash(gl_FragCoord.xy+uTime)-.5;
        #if BLUR > 1
        for(int i=0;i<BLUR;i++){ float k=(float(i)+j)/float(BLUR)-.25; c+=texture2D(t,vUv-q*k*amt*2.).rgb; } c/=float(BLUR);
        #else
        c=texture2D(t,vUv).rgb;
        #endif
        c*=uExp; c+=(texture2D(tB,vUv).rgb*.6+texture2D(tC,vUv).rgb*.5)*uBloom; c+=texture2D(tS,vUv).rgb*uShaftCol*uShaft;
        c=aces(c*.80);
        // grade: warm lights, cold shadows, a little film contrast
        float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,1.06); c+=mix(vec3(-.006,.004,.020),vec3(.026,.008,-.022),smoothstep(.08,.85,l))*(1.-.35*uNight); c=mix(c,c*c*(3.-2.*c),.30);
        float v=length((vUv-.5)*vec2(min(uAsp,1.25),1.)); c*=1.-smoothstep(.42,1.02,v)*.52; c=mix(c,vec3(.93,.96,1.)*sqrt(uDust),uHit*smoothstep(.25,.9,v)*.6);
        c=pow(max(c,0.),vec3(1./2.2)); c+=(hash(gl_FragCoord.xy*.7+uTime*3.)-.5)*.018; gl_FragColor=vec4(c,1.); }`,
    { t: { value: null }, tB: { value: null }, tC: { value: null }, tS: { value: null }, uExp: { value: 1 }, uSpeed: { value: 0 }, uTime: { value: 0 }, uNight: { value: 0 }, uAsp: { value: 1 }, uBloom: { value: 1 }, uShaft: { value: 1 }, uHit: { value: 0 }, uWet: { value: 0 }, uDust: U.uDust, uVp: { value: new THREE.Vector2(0.5, 0.55) }, uShaftCol: { value: new THREE.Color("#ffd9ac") } }, { BLUR: 8 });
    this.black = new THREE.DataTexture(new Uint8Array(4), 1, 1); this.black.needsUpdate = true;
  }
  setup(w, h, { msaa, bloom, shafts, blur }) {
    for (const k of ["main", "b1", "b2", "c1", "c2", "s"]) { this[k]?.dispose(); this[k] = null; }
    const o = { type: THREE.HalfFloatType, depthBuffer: false }; this.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: msaa }); this.on = { bloom, shafts };
    if (bloom) { const a = [Math.max(2, w >> 2), Math.max(2, h >> 2)], b = [Math.max(2, w >> 4), Math.max(2, h >> 4)]; this.b1 = new THREE.WebGLRenderTarget(...a, o); this.b2 = new THREE.WebGLRenderTarget(...a, o); this.c1 = new THREE.WebGLRenderTarget(...b, o); this.c2 = new THREE.WebGLRenderTarget(...b, o); if (shafts) this.s = new THREE.WebGLRenderTarget(...a, o); }
    if (this.final.defines.BLUR !== blur) { this.final.defines.BLUR = blur; this.final.needsUpdate = true; } this.final.uniforms.uAsp.value = w / h;
  }
  pass(m, rt) { this.q.material = m; this.r.setRenderTarget(rt); this.r.render(this.sc, this.cam); }
  render(sunUv, sunOn) {
    const f = this.final.uniforms; f.t.value = this.main.texture; f.tB.value = f.tC.value = f.tS.value = this.black;
    if (this.on.bloom) { const B = this.bright.uniforms, L = this.blur.uniforms, bl = (src, tmp, k) => { const w = tmp.width, h = tmp.height; L.t.value = src.texture; L.d.value.set(k / w, 0); this.pass(this.blur, tmp); L.t.value = tmp.texture; L.d.value.set(0, k / h); this.pass(this.blur, src); };
      B.t.value = this.main.texture; B.px.value.set(1 / this.main.width, 1 / this.main.height); B.uExp.value = f.uExp.value; this.pass(this.bright, this.b1);
      if (this.on.shafts && sunOn > 0.01) { this.shaft.uniforms.t.value = this.b1.texture; this.shaft.uniforms.sun.value.copy(sunUv); this.pass(this.shaft, this.s); bl(this.s, this.b2, 1.2); f.tS.value = this.s.texture; }
      bl(this.b1, this.b2, 1); L.t.value = this.b1.texture; L.d.value.set(1 / this.c1.width, 0); this.pass(this.blur, this.c1); bl(this.c1, this.c2, 1.4); f.tB.value = this.b1.texture; f.tC.value = this.c1.texture; }
    f.uShaft.value = sunOn; this.pass(this.final, null);
  }
}
