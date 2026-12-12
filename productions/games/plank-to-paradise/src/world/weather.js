// Day-night light, rain and the storm (warning, then waves, lightning and rain).
import Phaser from "phaser";
import { darkness } from "../logic/clock.js";
import { Tiled } from "./tiled.js";

export class Weather {
  constructor(scene) {
    this.s = scene;
    this.night = scene.add.rectangle(0, 0, 9000, 9000, 0x0b1838).setDepth(20).setAlpha(0);
    this.dusk = scene.add.rectangle(0, 0, 9000, 9000, 0xff9a52).setDepth(20).setAlpha(0).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.rainT = new Tiled(scene, "rainSheet", 21); this.rain = this.rainT.ts.setAlpha(0);
    this.flashR = scene.add.rectangle(0, 0, 9000, 9000, 0xffffff).setDepth(22).setAlpha(0);
    this.rainAmt = 0; this.storm = 0;
  }

  update(dt, t, rainTarget, stormTarget) {
    this.rainAmt += (rainTarget - this.rainAmt) * Math.min(1, dt * 0.8);
    this.storm += (stormTarget - this.storm) * Math.min(1, dt * 0.5);
    const dark = darkness(t);
    this.dark = Math.min(0.58, dark + this.storm * 0.22 + this.rainAmt * 0.06);
    this.night.setAlpha(this.dark);
    const h = ((t / 420 + 7 / 24) % 1) * 24;
    const golden = Math.max(0, 1 - Math.abs(h - 19) / 1.6) + Math.max(0, 1 - Math.abs(h - 6.3) / 1.2);
    this.dusk.setAlpha(Math.min(0.35, golden * 0.35) * (1 - this.storm));
    this.rain.setAlpha(this.rainAmt * 0.75);
    this.rainT.dy += dt * (420 + 300 * this.storm);
    this.rainT.dx -= dt * (60 + 160 * this.storm);
    this.rainT.update();
  }

  flash() {
    this.flashR.setAlpha(0.55);
    this.s.tweens.add({ targets: this.flashR, alpha: 0, duration: 500, ease: "Quad.out" });
  }
}
