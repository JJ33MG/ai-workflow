// Small juicy feedback: splashes, rising pop-ups, puffs.
import { sfx } from "../audio.js";

export const TEXT = { fontFamily: "Fredoka", fontStyle: "600", color: "#ffffff", stroke: "#1f2a37", strokeThickness: 6 };

export class Fx {
  constructor(scene) { this.s = scene; }

  splash(x, y, big = false, sound = true) {
    const s = this.s;
    for (let i = 0; i < (big ? 2 : 1); i++) {
      const r = s.add.image(x, y, "ring").setDepth(4).setScale(0.1).setAlpha(0.9);
      s.tweens.add({ targets: r, scale: big ? 1.1 : 0.45, alpha: 0, duration: 700 + i * 300, delay: i * 120, ease: "Cubic.out", onComplete: () => r.destroy() });
    }
    for (let i = 0; i < (big ? 12 : 6); i++) {
      const a = Math.random() * Math.PI * 2, d = (big ? 60 : 26) + Math.random() * (big ? 50 : 16);
      const p = s.add.image(x, y, "drop").setDepth(11).setScale(0.5 + Math.random() * 0.4);
      s.tweens.add({ targets: p, x: x + Math.cos(a) * d, y: y + Math.sin(a) * d - 10, alpha: 0, scale: 0.2, duration: 450 + Math.random() * 250, ease: "Quad.out", onComplete: () => p.destroy() });
    }
    if (sound) sfx(big ? "splashBig" : "splash", { volume: big ? 0.9 : 0.55 });
  }

  popup(x, y, iconKey, text, color = "#ffffff") {
    const s = this.s;
    const c = s.add.container(x, y).setDepth(30);
    const img = iconKey ? s.add.image(0, 0, iconKey).setScale(0.32) : null;
    const t = s.add.text(img ? 18 : 0, 0, text, { ...TEXT, fontSize: "22px", color }).setOrigin(img ? 0 : 0.5, 0.5).setResolution(3);
    if (img) c.add(img);
    c.add(t);
    if (img) c.x -= (18 + t.width) / 2 - 8;
    s.tweens.add({ targets: c, y: y - 46, duration: 1100, ease: "Cubic.out" });
    s.tweens.add({ targets: c, alpha: 0, delay: 800, duration: 400, onComplete: () => c.destroy() });
  }

  puff(x, y, scale = 0.5, depth = 12) {
    const p = this.s.add.image(x, y, "puff").setDepth(depth).setScale(scale * 0.6).setAlpha(0.9);
    this.s.tweens.add({ targets: p, scale, alpha: 0, y: y - 30, duration: 900, ease: "Quad.out", onComplete: () => p.destroy() });
  }
}
