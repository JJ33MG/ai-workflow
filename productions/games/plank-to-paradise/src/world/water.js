// The ocean: two scrolling tile layers (waves + sparkles), drifting cloud shadows and fish shadows.
import Phaser from "phaser";
import { Tiled } from "./tiled.js";

export class Water {
  constructor(scene) {
    this.s = scene;
    this.baseT = new Tiled(scene, "water", 0); this.base = this.baseT.ts;
    this.sparkT = new Tiled(scene, "sparkle", 0.5); this.spark = this.sparkT.ts.setAlpha(0.8);
    this.clouds = [0, 1, 2].map((i) => scene.add.image(-600 + i * 700, -300 + i * 260, "cloud").setScale(2.4).setDepth(1));
    this.fish = [0, 1, 2, 3, 4].map(() => this.newFish(scene.add.image(0, 0, "fishShadow").setScale(0.5).setDepth(1.5)));
    this.time = 0;
  }

  newFish(img) {
    const a = Math.random() * Math.PI * 2, r = 220 + Math.random() * 380;
    img.x = Math.cos(a) * r; img.y = Math.sin(a) * r;
    img.vx = (Math.random() < 0.5 ? -1 : 1) * (14 + Math.random() * 16); img.vy = (Math.random() - 0.5) * 8; img.life = 6 + Math.random() * 8;
    img.setFlipX(img.vx < 0).setAlpha(0);
    return img;
  }

  update(dt, rough) {
    this.time += dt;
    const k = 1 + rough * 1.8;
    this.baseT.dx += 7 * dt * k; this.baseT.dy = Math.sin(this.time * 0.6) * 3 * k;
    this.sparkT.dx += 11 * dt * k; this.sparkT.dy = Math.cos(this.time * 0.8) * 4 + this.time * 1.5;
    this.baseT.update(); this.sparkT.update();
    this.spark.alpha = 0.55 + 0.25 * Math.sin(this.time * 1.7);
    for (const c of this.clouds) { c.x += 10 * dt; if (c.x > 1500) { c.x = -1500; c.y = -700 + Math.random() * 1400; } }
    for (const f of this.fish) {
      f.x += f.vx * dt; f.y += f.vy * dt; f.life -= dt;
      f.alpha = Math.min(1, f.alpha + dt, Math.max(0, f.life));
      if (f.life <= 0) this.newFish(f);
    }
  }

  setStorm(v) { const c = Math.round(255 - 80 * v); this.base.setTint(Phaser.Display.Color.GetColor(c - 10, c, c + 10 > 255 ? 255 : c + 10)); }
}
