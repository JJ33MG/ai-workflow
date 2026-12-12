// Fishing: cast the rod at the water, wait for the bite, then stop the marker inside the green zone.
import { sfx } from "../audio.js";

export class Fishing {
  constructor(scene, fx, hud) {
    this.s = scene; this.fx = fx; this.hud = hud; this.mode = "idle";
    this.bob = scene.add.image(0, 0, "bobber").setScale(0.5).setDepth(10).setVisible(false);
    this.line = scene.add.graphics().setDepth(9.9);
  }

  // Returns "fish", "miss" or null.
  press(from, aim) {
    if (this.mode === "idle") {
      const d = 150 + Math.random() * 60;
      this.x = from.x + Math.cos(aim) * d; this.y = from.y + Math.sin(aim) * d;
      this.mode = "wait"; this.wait = 2 + Math.random() * 3; this.bob.setVisible(true).setPosition(this.x, this.y);
      this.fx.splash(this.x, this.y); sfx("throw", { volume: 0.4, rate: 1.3 });
      return null;
    }
    if (this.mode === "wait") { this.stop(); return null; }
    if (this.mode === "bite") {
      const hit = this.mark >= this.zone[0] && this.mark <= this.zone[1];
      this.stop();
      return hit ? "fish" : "miss";
    }
    return null;
  }

  update(dt, hand) {
    this.line.clear();
    if (this.mode === "idle") return null;
    this.line.lineStyle(2, 0xffffff, 0.9).beginPath().moveTo(hand.x, hand.y).lineTo(this.x, this.y).strokePath();
    if (this.mode === "wait") {
      this.wait -= dt;
      this.bob.setPosition(this.x, this.y + Math.sin(this.s.time.now / 250) * 1.5);
      if (this.wait <= 0) {
        this.mode = "bite"; this.t = 0; this.left = 3.2;
        const w = 0.2 + Math.random() * 0.06, z = 0.2 + Math.random() * (0.75 - w);
        this.zone = [z, z + w]; sfx("fishbite", { volume: 0.8 }); this.fx.splash(this.x, this.y, false, false);
      }
    } else if (this.mode === "bite") {
      this.t += dt; this.left -= dt;
      this.mark = 0.5 - 0.5 * Math.cos(this.t * Math.PI / 0.75);
      this.bob.setPosition(this.x + Math.sin(this.t * 30) * 2, this.y + 3);
      this.hud.fishbar(true, this.zone, this.mark);
      if (this.left <= 0) { this.stop(); return "escaped"; }
    }
    return null;
  }

  stop() { this.mode = "idle"; this.bob.setVisible(false); this.line.clear(); this.hud.fishbar(false); }
}
