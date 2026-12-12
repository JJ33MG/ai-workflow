// Draws the raft (tiles, foam, cracks) and the objects on it from state.raft.
import Phaser from "phaser";
import { parse } from "../logic/raft.js";
export const T = 64;

export class RaftView {
  constructor(scene) { this.s = scene; this.tiles = new Map(); this.objs = new Map(); this.time = 0; }

  sync(raft) {
    const s = this.s;
    for (const [k, v] of this.tiles) if (!(k in raft.tiles)) { for (const o of Object.values(v)) o.destroy(); this.tiles.delete(k); }
    for (const k of Object.keys(raft.tiles)) {
      if (this.tiles.has(k)) continue;
      const [x, y] = parse(k);
      const v = {
        foam: s.add.image(x * T, y * T, "foam").setScale(0.5).setDepth(3),
        tile: s.add.image(x * T, y * T, "tile").setScale(0.5).setDepth(5).setAngle([0, 90, 180, 270][(x * 7 + y * 13 + 100) % 4]),
        crack: s.add.image(x * T, y * T, "crack").setScale(0.5).setDepth(6).setVisible(false),
      };
      this.tiles.set(k, v);
      v.tile.setScale(0.1); s.tweens.add({ targets: v.tile, scale: 0.5, duration: 260, ease: "Back.out" });
    }
    for (const [k, v] of this.objs) if (!(k in raft.objects) || raft.objects[k].type !== v.type) { v.img.destroy(); v.extra?.destroy(); v.glow?.destroy(); this.objs.delete(k); }
    for (const [k, o] of Object.entries(raft.objects)) {
      if (this.objs.has(k)) continue;
      const [x, y] = parse(k);
      const v = { type: o.type, img: s.add.image(x * T, y * T, o.type).setScale(0.5).setDepth(o.type === "sail" ? 9.5 : 7) };
      if (o.type === "sail") v.img.setPosition(x * T + 10, y * T - 14);
      if (o.type === "catcher") v.extra = s.add.image(x * T, y * T, "catcherWater").setScale(0).setDepth(7.1);
      if (o.type === "grill") { v.extra = s.add.image(x * T, y * T, "fish").setScale(0.32).setDepth(7.2).setVisible(false); v.glow = s.add.image(x * T, y * T, "glow").setDepth(19).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0); }
      this.objs.set(k, v);
      v.img.setScale(0.1); s.tweens.add({ targets: v.img, scale: 0.5, duration: 300, ease: "Back.out" });
    }
  }

  update(dt, raft, dark) {
    this.time += dt;
    const p = 0.5 + Math.sin(this.time * 2) * 0.015;
    for (const [k, v] of this.tiles) {
      v.foam.setScale(p);
      const hp = raft.tiles[k]?.hp ?? 100;
      v.crack.setVisible(hp < 70).setAlpha(hp < 35 ? 1 : 0.6);
    }
    for (const [k, v] of this.objs) {
      const o = raft.objects[k];
      if (!o) continue;
      if (o.type === "catcher") v.extra.setScale(0.1 + 0.35 * Math.min(1, o.water / 4)).setVisible(o.water > 0);
      if (o.type === "grill") {
        const on = !!o.cook;
        v.img.setTexture(on ? "grillOn" : "grill");
        v.extra.setVisible(on).setTexture(o.cook?.left <= 0 ? "cookedfish" : "fish");
        v.glow.setAlpha(on ? 0.25 + dark * 0.9 + Math.sin(this.time * 9) * 0.04 : 0).setScale(on ? 1.1 : 0.6);
      }
    }
  }

  shakeTile(k) {
    const v = this.tiles.get(k);
    if (!v) return;
    const [x] = parse(k);
    this.s.tweens.add({ targets: v.tile, x: x * T + 3, duration: 50, yoyo: true, repeat: 2 });
  }
}
