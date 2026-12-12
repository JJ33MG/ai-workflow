// The shark circles the raft (only its fin shows), now and then swims in and bites an outer tile.
// Three spear hits drive it off for a while. Standing right next to it while it bites hurts.
import Phaser from "phaser";
import { edgeTiles, parse, removeTile } from "../logic/raft.js";
import { T } from "./raftView.js";
import { sfx } from "../audio.js";

export class Shark {
  constructor(scene, fx) {
    this.s = scene; this.fx = fx;
    this.body = scene.add.image(0, 0, "shark").setScale(0.5).setDepth(2).setAlpha(0);
    this.fin = scene.add.image(0, 0, "fin").setScale(0.5).setDepth(8).setVisible(false);
    this.mode = "away"; this.x = -1400; this.y = 0; this.a = 0; this.dir = 0; this.hp = 3; this.timer = 0; this.biteT = 0; this.lungeT = 0;
  }

  radius(raft) { let r = 0; for (const k of Object.keys(raft.tiles)) { const [x, y] = parse(k); r = Math.max(r, Math.hypot(x, y) * T); } return r + 170; }

  arrive(first) { this.mode = "circle"; this.timer = first ? 14 : 22 + Math.random() * 10; this.hp = 3; this.a = Math.PI; }

  update(dt, st, player, cb) {
    const raft = st.raft;
    if (this.mode === "away") {
      this.fin.setVisible(false); this.body.setAlpha(0);
      if (st.shark.active) { st.shark.calm -= dt; if (st.shark.calm <= 0) { this.arrive(!st.shark.seen); st.shark.seen = true; cb.arrived(); } }
      return;
    }
    let tx = this.x, ty = this.y, speed = 0;
    if (this.mode === "circle") {
      this.a += dt * 0.22;
      const r = this.radius(raft);
      tx = Math.cos(this.a) * r; ty = Math.sin(this.a) * r; speed = 140;
      this.timer -= dt;
      if (this.timer <= 0) {
        const targets = edgeTiles(raft);
        if (targets.length) {
          this.target = targets[Math.floor(Math.random() * targets.length)];
          const [x, y] = parse(this.target);
          const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => !(`${x + dx},${y + dy}` in raft.tiles));
          const [dx, dy] = open[Math.floor(Math.random() * open.length)];
          this.side = { dx, dy }; this.mode = "approach";
        } else this.timer = 8;
      }
    } else if (this.mode === "approach" || this.mode === "bite") {
      if (!(this.target in raft.tiles)) { this.mode = "circle"; this.timer = 20; }
      else {
        const [x, y] = parse(this.target);
        tx = x * T + this.side.dx * 100; ty = y * T + this.side.dy * 100; speed = 120;
        if (this.mode === "approach" && Math.hypot(tx - this.x, ty - this.y) < 6) { this.mode = "bite"; this.biteT = 0.3; sfx("splash", { volume: 0.6 }); }
        if (this.mode === "bite") {
          this.biteT -= dt;
          if (this.biteT <= 0) {
            this.biteT = 0.75;
            const tile = raft.tiles[this.target];
            tile.hp -= 8; cb.shakeTile(this.target);
            sfx("bite", { volume: 0.55 });
            this.fx.splash(this.x - this.side.dx * 40, this.y - this.side.dy * 40, false, false);
            if (tile.hp <= 0) { removeTile(raft, this.target); cb.tileLost(this.target); this.fx.splash(x * T, y * T, true); this.mode = "circle"; this.timer = 24 + Math.random() * 10; }
          }
          const head = { x: this.x - this.side.dx * 55, y: this.y - this.side.dy * 55 };
          this.lungeT -= dt;
          if (Math.hypot(player.x - head.x, player.y - head.y) < 80 && this.lungeT <= 0) { this.lungeT = 1.6; cb.bitePlayer(); }
        }
      }
    } else if (this.mode === "flee") {
      tx = this.x + Math.cos(this.dir) * 300; ty = this.y + Math.sin(this.dir) * 300; speed = 260;
      this.timer -= dt;
      if (this.timer <= 0) { this.mode = "away"; st.shark.calm = 110 + Math.random() * 40; }
    }
    const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy);
    if (d > 0.5) { const st2 = Math.min(d, speed * dt); this.x += (dx / d) * st2; this.y += (dy / d) * st2; }
    let want = this.mode === "bite" ? Math.atan2(-this.side.dy, -this.side.dx) : d > 0.5 ? Math.atan2(dy, dx) : this.dir;
    let df = Math.atan2(Math.sin(want - this.dir), Math.cos(want - this.dir));
    this.dir += df * Math.min(1, dt * 4);
    const up = this.mode === "bite" || this.mode === "approach";
    this.body.setPosition(this.x, this.y).setRotation(this.dir).setAlpha(Phaser.Math.Linear(this.body.alpha, up ? 1 : 0.35, dt * 3)).setDepth(up ? 8 : 2);
    this.fin.setVisible(!up).setPosition(this.x, this.y - 8).setFlipX(Math.cos(this.dir) < 0);
  }

  canHit(p, aim) {
    if (this.mode === "away" || this.mode === "flee") return false;
    const dx = this.x - p.x, dy = this.y - p.y;
    if (Math.hypot(dx, dy) > 140) return false;
    const df = Math.atan2(Math.sin(Math.atan2(dy, dx) - aim), Math.cos(Math.atan2(dy, dx) - aim));
    return Math.abs(df) < 1.25;
  }

  hit(p) {
    this.hp -= 1;
    this.body.setTint(0xffb0a0); this.s.time.delayedCall(160, () => this.body.clearTint());
    const a = Math.atan2(this.y - p.y, this.x - p.x);
    this.x += Math.cos(a) * 30; this.y += Math.sin(a) * 30;
    this.fx.splash(this.x, this.y, false, false);
    if (this.hp <= 0) { this.mode = "flee"; this.dir = a; this.timer = 3.5; return "fled"; }
    if (this.mode === "bite") { this.mode = "approach"; }
    return "hit";
  }

  get visible() { return this.mode !== "away"; }
}
