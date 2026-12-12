// Floating things drift with the current (left to right) past the raft. Each piece knows what it gives.
import { rollDebris, DEBRIS } from "../logic/items.js";
import { hasTile } from "../logic/raft.js";
import { T } from "./raftView.js";

const SCALE = { plank: 0.5, plastic: 0.5, leaf: 0.5, scrap: 0.5, coconut: 0.5, bottle: 0.5, barrel: 0.5, crate: 0.55, backpack: 0.55 };

export class Debris {
  constructor(scene) { this.s = scene; this.list = []; this.timer = 0; }

  // `items` overrides what it gives (washed-away stacks); kind "backpack" is the death bundle (handled by the scene).
  spawn(kind, x, y, { vx = 24 + Math.random() * 10, vy = (Math.random() - 0.5) * 6, items = null } = {}) {
    const img = this.s.add.image(x, y, kind).setScale(SCALE[kind] ?? 0.5).setDepth(4).setRotation(Math.random() * Math.PI * 2);
    const d = { kind, img, x, y, vx, vy, spin: (Math.random() - 0.5) * 0.3, bob: Math.random() * 6, items, caught: false };
    this.list.push(d);
    img.setAlpha(0); this.s.tweens.add({ targets: img, alpha: 1, duration: 600 });
    return d;
  }

  give(d) { return d.items ?? DEBRIS[d.kind].give(Math.random); }

  // Spawns at the left edge of the view, mostly near the raft's rows.
  update(dt, view, raft, rate = 1.5) {
    this.timer -= dt;
    const free = this.list.filter((d) => !d.caught).length;
    if (this.timer <= 0 && free < 22) {
      this.timer = rate * (0.7 + Math.random() * 0.6);
      const y = Math.max(-700, Math.min(700, gauss() * 260));
      this.spawn(rollDebris(Math.random), view.x - 60, y);
    }
    for (const d of this.list) {
      if (d.caught) continue;
      d.x += d.vx * dt; d.y += d.vy * dt; d.bob += dt;
      // flow around the raft: push away from any tile within reach
      const cx = Math.round(d.x / T), cy = Math.round(d.y / T);
      for (const [ox, oy] of [[0, 0], [1, 0], [0, 1], [0, -1], [-1, 0]]) {
        const tx = cx + ox, ty = cy + oy;
        if (!hasTile(raft, tx, ty)) continue;
        const dx = d.x - tx * T, dy = d.y - ty * T;
        if (Math.abs(dx) < 62 && Math.abs(dy) < 62) { const k = 110 * dt; d.y += (dy >= 0 ? 1 : -1) * k; if (dx < 0) d.x -= k * 0.3; }
      }
      d.img.setPosition(d.x, d.y + Math.sin(d.bob * 2) * 1.5).setRotation(d.img.rotation + d.spin * dt);
    }
    this.list = this.list.filter((d) => {
      if (d.caught || d.x < view.x + view.width + 400) return true;
      d.img.destroy(); return false;
    });
  }

  remove(d) { d.img.destroy(); this.list = this.list.filter((x) => x !== d); }
}

function gauss() { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
