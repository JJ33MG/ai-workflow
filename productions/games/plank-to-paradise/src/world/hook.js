// The hook: press and hold to charge (distance), release to throw; hold again to reel in. Anything floating
// within reach of the hook sticks to it and comes along.
import { sfx } from "../audio.js";

export const HOOK = {
  1: { dist: 320, reel: 190, radius: 30, carry: 3 },
  2: { dist: 400, reel: 240, radius: 36, carry: 4 },
  3: { dist: 480, reel: 290, radius: 42, carry: 6 },
};
const CHARGE = 1.0;

export class Hook {
  constructor(scene, fx) {
    this.s = scene; this.fx = fx; this.mode = "idle"; this.charge = 0; this.carry = []; this.reeling = false;
    this.img = scene.add.image(0, 0, "hook").setScale(0.4).setDepth(10).setVisible(false);
    this.line = scene.add.graphics().setDepth(9.9);
    this.meter = scene.add.graphics().setDepth(12);
    this.reelSound = 0;
  }

  get out() { return this.mode !== "idle" && this.mode !== "charging"; }

  press(level) {
    if (this.mode === "idle") { this.mode = "charging"; this.charge = 0; this.level = level; return "charge"; }
    if (this.mode === "water") { this.reeling = true; return "reel"; }
    return null;
  }

  release(from, aim) {
    if (this.mode === "charging") {
      const L = HOOK[this.level];
      const k = Math.min(1, this.charge / CHARGE);
      const dist = 70 + (L.dist - 70) * k;
      this.from = { ...from };
      this.to = { x: from.x + Math.cos(aim) * dist, y: from.y + Math.sin(aim) * dist };
      this.t = 0; this.flight = 0.25 + 0.3 * k;
      this.mode = "flying"; this.img.setVisible(true);
      sfx("throw", { volume: 0.6 });
      return true;
    }
    this.reeling = false;
    return false;
  }

  // Returns the debris it brought back when it reaches the player.
  update(dt, hand, debris, extraTargets = []) {
    const L = HOOK[this.level ?? 1];
    this.meter.clear(); this.line.clear();
    if (this.mode === "charging") {
      this.charge += dt;
      const k = Math.min(1, this.charge / CHARGE);
      this.meter.lineStyle(7, 0x1f2a37, 0.9).beginPath().arc(hand.x, hand.y, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k).strokePath();
      this.meter.lineStyle(4, k >= 1 ? 0x9bdc8c : 0xffd166, 1).beginPath().arc(hand.x, hand.y, 30, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k).strokePath();
      return null;
    }
    if (this.mode === "idle") { this.img.setVisible(false); return null; }
    if (this.mode === "flying") {
      this.t += dt;
      const k = Math.min(1, this.t / this.flight);
      this.x = this.from.x + (this.to.x - this.from.x) * k; this.y = this.from.y + (this.to.y - this.from.y) * k;
      this.img.setScale(0.4 + Math.sin(k * Math.PI) * 0.25);
      if (k >= 1) { this.mode = "water"; this.img.setScale(0.4); this.fx.splash(this.x, this.y); this.grab(debris, extraTargets, L); }
    } else if (this.mode === "water") {
      if (this.reeling) {
        const dx = hand.x - this.x, dy = hand.y - this.y, d = Math.hypot(dx, dy);
        const step = Math.min(d, L.reel * dt);
        this.x += (dx / d) * step; this.y += (dy / d) * step;
        this.reelSound -= dt;
        if (this.reelSound <= 0) { sfx("reel", { volume: 0.5 }); this.reelSound = 0.5; }
        if (d < 28) return this.finish();
      } else { this.x += 10 * dt; }
      this.grab(debris, extraTargets, L);
      if (Math.hypot(hand.x - this.x, hand.y - this.y) > L.dist + 160) this.reeling = true;
    }
    this.img.setPosition(this.x, this.y + (this.mode === "water" ? Math.sin(this.s.time.now / 300) * 1.5 : 0));
    this.carry.forEach((d, i) => { d.x = this.x + (i % 2 ? 8 : -8); d.y = this.y + 6 + i * 4; d.img.setPosition(d.x, d.y); });
    // rope with a little sag
    const mx = (hand.x + this.x) / 2, my = (hand.y + this.y) / 2 + (this.mode === "water" && !this.reeling ? 18 : 6);
    this.line.lineStyle(5, 0x1f2a37, 0.85); this.curve(hand, mx, my);
    this.line.lineStyle(2.5, 0xe8d3a0, 1); this.curve(hand, mx, my);
    return null;
  }

  curve(a, mx, my) {
    this.line.beginPath(); this.line.moveTo(a.x, a.y);
    for (let i = 1; i <= 12; i++) { const t = i / 12, u = 1 - t; this.line.lineTo(u * u * a.x + 2 * u * t * mx + t * t * this.x, u * u * a.y + 2 * u * t * my + t * t * this.y); }
    this.line.strokePath();
  }

  grab(debris, extra, L) {
    for (const d of [...debris.list, ...extra]) {
      if (d.caught || this.carry.length >= L.carry) continue;
      if (Math.hypot(d.x - this.x, d.y - this.y) < L.radius + 14) { d.caught = true; this.carry.push(d); sfx("click", { volume: 0.7 }); }
    }
  }

  finish() {
    const got = this.carry;
    this.carry = []; this.mode = "idle"; this.reeling = false; this.img.setVisible(false);
    return got;
  }

  cancel() { for (const d of this.carry) d.caught = false; this.carry = []; this.mode = "idle"; this.reeling = false; this.img.setVisible(false); this.line.clear(); this.meter.clear(); }
}
