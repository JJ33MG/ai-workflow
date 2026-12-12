// The shark: a blocky body (slate back, white belly) with a stepped dorsal fin, a jaw full of teeth and a wagging
// tail. While it circles only the fin cuts through the water; when it bites the raft or a swimmer the head comes up.
// States: circle -> approach -> bite (a raft block) | hunt (a swimmer) | flee (after a hit).
import * as THREE from "three";
import { mat } from "./textures.js";
import { waveH } from "./world.js";

const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const top = mat("sharkTop"), belly = mat("sharkBelly"), gill = mat("sharkGill");
const toothM = new THREE.MeshLambertMaterial({ color: 0xfbfaf2, emissive: 0x3a3a34 });
const mouthM = new THREE.MeshLambertMaterial({ color: 0x7a1f26, emissive: 0x2a0508 });
const eyeM = new THREE.MeshBasicMaterial({ color: 0x07090b });
const glintM = new THREE.MeshBasicMaterial({ color: 0xffffff });
const ALL = [top, belly, gill];

function add(parent, geo, m, x, y, z) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; }
// one body segment: a textured back and a white belly under it
function seg(parent, w, h, l, z, y = 0) {
  add(parent, B(w, h * 0.62, l), top, 0, y + h * 0.19, z);
  add(parent, B(w * 0.9, h * 0.42, l * 0.96), belly, 0, y - h * 0.27, z);
}

export function makeSharkMesh() {
  const root = new THREE.Group(), body = new THREE.Group(), tail = new THREE.Group(), jaw = new THREE.Group();
  root.add(body);
  seg(body, 0.42, 0.34, 0.45, 1.62, -0.02); // snout
  seg(body, 0.72, 0.62, 0.7, 1.08);          // head
  seg(body, 0.92, 0.82, 1.05, 0.22);         // body
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) add(body, B(0.02, 0.26, 0.04), gill, s * 0.37, 0.02, 0.72 - i * 0.1);
  // eyes, a little forward and high: small, black, with one white glint
  for (const s of [-1, 1]) { add(body, B(0.06, 0.09, 0.11), eyeM, s * 0.34, 0.13, 1.28); add(body, B(0.065, 0.03, 0.03), glintM, s * 0.345, 0.16, 1.31); }
  // upper teeth along the mouth edge
  for (let i = 0; i < 7; i++) {
    const a = (i / 6 - 0.5) * 2.2, x = Math.sin(a) * 0.27, z = 1.42 + Math.cos(a) * 0.2 - 0.12;
    add(body, B(0.065, 0.11, 0.06), toothM, x, -0.22, z);
  }
  add(body, B(0.46, 0.04, 0.5), mouthM, 0, -0.17, 1.28);
  // lower jaw on a hinge
  jaw.position.set(0, -0.21, 1.02); body.add(jaw);
  add(jaw, B(0.46, 0.1, 0.56), belly, 0, -0.05, 0.3);
  add(jaw, B(0.4, 0.03, 0.46), mouthM, 0, 0.01, 0.28);
  for (let i = 0; i < 6; i++) {
    const a = (i / 5 - 0.5) * 2.0, x = Math.sin(a) * 0.2, z = 0.32 + Math.cos(a) * 0.2;
    add(jaw, B(0.06, 0.1, 0.055), toothM, x, 0.05, z);
  }
  // dorsal fin: steps leaning back
  // a right triangle of thin slabs: the back edge stays upright, the front edge slopes back like a real fin
  for (let i = 0; i < 7; i++) {
    const l = 0.08 + 0.78 * (1 - i / 7), w = 0.13 - i * 0.008;
    add(body, B(w, 0.13, l), top, 0, 0.47 + i * 0.13, -0.12 + l / 2);
  }
  // pectoral fins
  for (const s of [-1, 1]) { const f = add(body, B(0.62, 0.05, 0.32), top, s * 0.62, -0.26, 0.55); f.rotation.z = s * -0.35; f.rotation.y = s * 0.35; }
  // tail: rear body, stalk and a tall crescent fin, wagging from a joint behind the body
  tail.position.z = -0.3; body.add(tail);
  seg(tail, 0.66, 0.56, 0.8, -0.42);
  seg(tail, 0.36, 0.32, 0.6, -1.1);
  for (const [h, l, y, z] of [[0.28, 0.3, 0.26, -1.42], [0.26, 0.24, 0.48, -1.56], [0.2, 0.18, 0.66, -1.68]]) add(tail, B(0.09, h, l), top, 0, y, z);
  for (const [h, l, y, z] of [[0.24, 0.26, -0.26, -1.45], [0.2, 0.18, -0.46, -1.58]]) add(tail, B(0.09, h, l), top, 0, y, z);
  add(tail, B(0.07, 0.22, 0.3), top, 0, -0.32, -0.62); // small rear fin
  root.userData = { body, tail, jaw };
  return root;
}

const TURN = 2.2;
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

export class Shark {
  constructor(scene) {
    this.mesh = makeSharkMesh(); scene.add(this.mesh);
    this.pos = new THREE.Vector3(-9, 0, 4); this.heading = 0; this.speed = 3;
    this.state = "circle"; this.timer = 0; this.circleA = 2.6; this.biteT = 75; this.flash = 0;
    this.target = null; this.chomp = 0; this.chomps = 0; this.atkT = 0; this.lunge = 0; this.y = -0.55; this.pitch = 0; this.jawOpen = 0;
    this.wake = []; this.wakeT = 0;
    const wm = new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.8, depthWrite: false });
    for (let i = 0; i < 18; i++) { const w = new THREE.Mesh(B(0.13, 0.03, 0.13), wm.clone()); w.visible = false; w.userData.age = 9; scene.add(w); this.wake.push(w); }
  }
  // world position of the head (for hits, sounds and distance checks)
  head(out = new THREE.Vector3()) { return out.set(this.pos.x + Math.sin(this.heading) * 1.2, this.mesh.position.y + 0.1, this.pos.z + Math.cos(this.heading) * 1.2); }
  get visibleFin() { return this.y > -0.9; }
  hit() {
    if (this.state === "flee") return false;
    this.state = "flee"; this.timer = 40 + Math.random() * 15; this.flash = 0.6; this.target = null;
    return true;
  }
  steer(tx, tz, speed, dt) {
    const want = Math.atan2(tx - this.pos.x, tz - this.pos.z), dist = Math.hypot(tx - this.pos.x, tz - this.pos.z);
    const off = Math.abs(angDiff(this.heading, want)), turn = TURN * (dist < 4 ? 2.2 : 1);
    if (dist < 5) speed = Math.min(speed, 1 + dist * 0.8) * (off > 1.2 ? 0.45 : 1);
    this.heading += Math.max(-turn * dt, Math.min(turn * dt, angDiff(this.heading, want)));
    this.speed += (speed - this.speed) * Math.min(1, dt * 2);
    this.pos.x += Math.sin(this.heading) * this.speed * dt;
    this.pos.z += Math.cos(this.heading) * this.speed * dt;
    return Math.hypot(tx - this.pos.x, tz - this.pos.z);
  }
  // ctx: { t, center:{x,z}, radius, swimmer: Vector3|null, pickBlock(), blockAt(x,z), onApproach(cell), onChomp(cell, n), onBreak(cell), onBitePlayer(), onLunge() }
  update(dt, ctx) {
    this.flash = Math.max(0, this.flash - dt);
    this.atkT -= dt; this.lunge = Math.max(0, this.lunge - dt);
    let wantY = -0.55, wantPitch = 0, wantJaw = 0, swimSpeed = 3;
    const cx = ctx.center.x, cz = ctx.center.z;
    if (ctx.swimmer && this.state !== "flee" && this.state !== "bite") { this.state = "hunt"; this.target = null; }
    switch (this.state) {
      case "circle": {
        const R = ctx.radius + 4.5;
        this.circleA += dt * (this.speed / R);
        this.steer(cx + Math.cos(this.circleA + 0.5) * R, cz + Math.sin(this.circleA + 0.5) * R, 3.2, dt);
        this.biteT -= dt;
        if (this.biteT <= 0) {
          const cell = ctx.pickBlock(this.pos);
          if (cell) { this.state = "approach"; this.target = cell; ctx.onApproach(cell); } else this.biteT = 8;
        }
        break;
      }
      case "approach": {
        const c = this.target;
        if (!ctx.blockAt(c.x, c.z)) { this.state = "circle"; this.biteT = 10; break; }
        const d = this.steer(c.x + c.nx * 2.4, c.z + c.nz * 2.4, 4.6, dt);
        wantY = -0.4; wantJaw = 0.15;
        if (d < 0.9) { this.state = "bite"; this.chomp = 0; this.chomps = 0; }
        break;
      }
      case "bite": {
        const c = this.target;
        if (!ctx.blockAt(c.x, c.z)) { this.state = "circle"; this.biteT = 40 + Math.random() * 25; break; }
        // hold position at the block, nose toward it
        const want = Math.atan2(-c.nx, -c.nz);
        this.heading += angDiff(this.heading, want) * Math.min(1, dt * 6);
        this.pos.x += (c.x + c.nx * 2.4 - this.pos.x) * Math.min(1, dt * 4);
        this.pos.z += (c.z + c.nz * 2.4 - this.pos.z) * Math.min(1, dt * 4);
        this.speed = 0.5;
        this.chomp += dt;
        const ph = (this.chomp % 1.6) / 1.6;
        wantY = 0.02; wantPitch = -0.5; wantJaw = ph < 0.72 ? 1 : 0.0;
        if (this.chomp >= (this.chomps + 1) * 1.6 - 0.65) {
          this.chomps++;
          ctx.onChomp(c, this.chomps);
          if (this.chomps >= 3) { ctx.onBreak(c); this.state = "circle"; this.biteT = 45 + Math.random() * 30; this.target = null; }
        }
        break;
      }
      case "hunt": {
        if (!ctx.swimmer) { this.state = "circle"; this.biteT = Math.max(this.biteT, 20); break; }
        const s = ctx.swimmer, d = this.steer(s.x, s.z, this.atkT > 0.6 ? 3.5 : 6.8 * (ctx.aggro || 1), dt);
        wantY = d < 6 ? -0.3 : -0.5; wantJaw = d < 6 ? 0.35 : 0;
        if (d < 2.1 && this.atkT <= 0) { this.lunge = 0.55; this.atkT = 1.7; ctx.onLunge(); }
        if (this.lunge > 0) { wantY = 0.05; wantPitch = -0.45; wantJaw = this.lunge > 0.3 ? 0.9 : 0; if (this.lunge < 0.3 && !this.bitThis) { this.bitThis = true; if (d < 2.6) ctx.onBitePlayer(); } }
        else this.bitThis = false;
        swimSpeed = 6;
        break;
      }
      case "flee": {
        this.timer -= dt;
        const ax = this.pos.x - cx, az = this.pos.z - cz, l = Math.hypot(ax, az) || 1;
        this.steer(cx + (ax / l) * 34, cz + (az / l) * 34, this.timer > 30 ? 7.5 : 2.5, dt);
        wantY = this.timer > 3 ? -1.7 : -0.6;
        if (this.timer <= 0) { this.state = "circle"; this.biteT = Math.max(this.biteT, 25 + Math.random() * 20); this.circleA = Math.atan2(az, ax) - 0.5; }
        break;
      }
    }
    // body motion
    this.y += (wantY - this.y) * Math.min(1, dt * 3);
    this.pitch += (wantPitch - this.pitch) * Math.min(1, dt * 5);
    this.jawOpen += (wantJaw - this.jawOpen) * Math.min(1, dt * 12);
    const w = waveH(this.pos.x, this.pos.z, ctx.t);
    const m = this.mesh, u = m.userData;
    m.position.set(this.pos.x, w + this.y, this.pos.z);
    m.rotation.y = this.heading;
    u.body.rotation.x = this.pitch;
    u.body.rotation.y = Math.sin(ctx.t * (2 + this.speed * 0.6)) * 0.05;
    u.tail.rotation.y = Math.sin(ctx.t * (2 + this.speed * 0.6) - 0.8) * (0.25 + this.speed * 0.03);
    u.jaw.rotation.x = this.jawOpen * 0.85;
    const red = this.flash > 0 ? Math.min(1, this.flash * 3) : 0;
    for (const mm of ALL) mm.emissive.setRGB(red * 0.8, 0, 0);
    // wake behind the fin while it shows
    this.wakeT -= dt;
    if (this.wakeT <= 0 && this.visibleFin && this.speed > 1) {
      this.wakeT = 0.09;
      const wk = this.wake.find((x) => x.userData.age > 1.3);
      if (wk) { wk.userData.age = 0; wk.position.set(this.pos.x - Math.sin(this.heading) * 0.1 + (Math.random() - 0.5) * 0.3, 0, this.pos.z - Math.cos(this.heading) * 0.1 + (Math.random() - 0.5) * 0.3); }
    }
    for (const wk of this.wake) {
      wk.userData.age += dt;
      const a = wk.userData.age;
      wk.visible = a < 1.3;
      if (!wk.visible) continue;
      wk.position.y = waveH(wk.position.x, wk.position.z, ctx.t) + 0.03;
      wk.scale.setScalar(1 + a * 1.5);
      wk.material.opacity = 0.6 * (1 - a / 1.3);
    }
  }
}
