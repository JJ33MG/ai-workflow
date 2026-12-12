// Title screen over a calm sea, then the crash (≈12 s, skippable): plane over the ocean, smoke, splash, a plank.
import Phaser from "phaser";
import { h, $, clear } from "../ui/dom.js";
import { iconURL } from "../art/textures.js";
import { fitZoom, DPR } from "../view.js";
import { sfx, fade } from "../audio.js";
import { platform } from "../platform.js";
import { SAVE_KEY, deserialize, newState } from "../logic/save.js";
import { Water } from "../world/water.js";
import { Fx } from "../world/fx.js";

export class IntroScene extends Phaser.Scene {
  constructor() { super("intro"); }

  create() {
    const cam = this.cameras.main;
    cam.setZoom(fitZoom(this)).centerOn(0, 0);
    this.scale.on("resize", () => cam.setZoom(fitZoom(this)), this);
    this.water = new Water(this); this.fx = new Fx(this);
    this.drift = [];
    for (let i = 0; i < 7; i++) this.drift.push(this.add.image(-700 + i * 220, -300 + Math.random() * 600, ["plank", "leaf", "barrel", "plastic", "crate", "coconut", "scrap"][i]).setScale(0.5).setDepth(4).setRotation(Math.random() * 6));
    this.title();
    if (window.__ptpAutostart) this.time.delayedCall(10, () => window.__ptpAutostart(this));
  }

  update(_, delta) {
    const dt = Math.min(0.05, delta / 1000);
    this.water.update(dt, 0);
    for (const d of this.drift) { d.x += 18 * dt; d.rotation += 0.05 * dt; if (d.x > 900) d.x = -900; }
  }

  title() {
    const save = deserialize(platform.load(SAVE_KEY));
    const ui = $("ui");
    const who = (k, label) => h("button", { class: "btn alt who", "data-who": k, onclick: () => { sfx("click"); this.crash(k); } }, h("img", { src: iconURL(`${k}0`), alt: "" }), label);
    const pick = () => clear($("title-row"), who("woman", "Her"), who("man", "Him"));
    clear(ui, h("div", { id: "title" }, h("div", {},
      h("div", { class: "logo" }, "Plank to", h("br"), h("span", {}, "Paradise")),
      h("div", { class: "sub", style: "text-align:center" }, "From one plank to a home"),
      h("div", { class: "row", id: "title-row" },
        save ? h("button", { class: "btn", id: "continue", onclick: () => { sfx("click"); this.begin(save); } }, "Continue") : null,
        h("button", { class: `btn${save ? " alt" : ""}`, id: "newgame", onclick: () => { sfx("click"); pick(); } }, "New game")))));
  }

  begin(state) {
    clear($("ui"));
    this.scale.off("resize");
    this.scene.start("game", { state });
  }

  crash(who) {
    const ui = $("ui");
    clear(ui, h("div", { id: "caption" }), h("button", { class: "btn alt", id: "skip", onclick: () => this.done(who) }, "Skip ▸▸"), h("div", { id: "fade" }));
    const keys = this.input.keyboard.addKeys("SPACE,ENTER");
    keys.SPACE.once("down", () => this.done(who)); keys.ENTER.once("down", () => this.done(who));
    const cap = (text, at, dur) => this.time.delayedCall(at, () => { const c = $("caption"); if (!c) return; c.textContent = text; c.classList.add("show"); this.time.delayedCall(dur, () => c.classList.remove("show")); });
    const cam = this.cameras.main;
    const shadow = this.add.image(-1100, 120, "plane").setScale(0.62).setDepth(3).setTint(0x000000).setAlpha(0.18);
    const plane = this.add.image(-1100, -140, "plane").setScale(0.62).setDepth(15);
    cap("Somewhere over the ocean…", 300, 2600);
    this.tweens.add({ targets: plane, x: -120, duration: 4200, ease: "Sine.inOut" });
    this.tweens.add({ targets: shadow, x: -160, duration: 4200, ease: "Sine.inOut" });
    const smoke = this.time.addEvent({ delay: 120, loop: true, callback: () => {
      const a = plane.rotation, ox = 40 * plane.scale, oy = -66 * plane.scale;
      this.fx.puff(plane.x + ox * Math.cos(a) - oy * Math.sin(a), plane.y + ox * Math.sin(a) + oy * Math.cos(a), 0.35 + plane.scale * 0.5, 16);
    } });
    this.time.delayedCall(1800, () => { sfx("warn", { volume: 0.5 }); cap("Engine failure!", 0, 1700); this.tweens.add({ targets: plane, angle: { from: -4, to: 4 }, duration: 220, yoyo: true, repeat: 7 }); });
    this.time.delayedCall(4200, () => {
      this.tweens.add({ targets: plane, x: 40, y: 0, scale: 0.34, angle: 25, duration: 2600, ease: "Quad.in" });
      this.tweens.add({ targets: shadow, x: 40, y: 0, scale: 0.34, alpha: 0.4, angle: 25, duration: 2600, ease: "Quad.in" });
      this.tweens.add({ targets: cam, zoom: cam.zoom * 1.25, duration: 2600, ease: "Quad.in" });
    });
    this.time.delayedCall(6800, () => {
      smoke.remove(); plane.destroy(); shadow.destroy();
      this.fx.splash(40, 0, true); this.fx.splash(10, 20, true, false); cam.shake(500, 0.012); cam.flash(300, 255, 255, 255);
      for (let i = 0; i < 9; i++) {
        const k = ["plank", "scrap", "leaf", "plastic", "scrap", "plank", "crate", "barrel", "bottle"][i];
        const d = this.add.image(40, 0, k).setScale(0.5).setDepth(4);
        const a = (i / 9) * Math.PI * 2;
        this.tweens.add({ targets: d, x: 40 + Math.cos(a) * (140 + Math.random() * 160), y: Math.sin(a) * (110 + Math.random() * 120), rotation: Math.random() * 6, duration: 1500, ease: "Cubic.out" });
        this.drift.push(d);
      }
    });
    this.time.delayedCall(8300, () => {
      this.tweens.add({ targets: cam, zoom: fitZoom(this) * 1.1, duration: 1800, ease: "Sine.inOut" });
      const tile = this.add.image(0, 0, "tile").setScale(0.1).setDepth(5);
      this.tweens.add({ targets: tile, scale: 0.5, duration: 600, ease: "Back.out" });
      const p = this.add.image(-60, 30, `${who}0`).setScale(0.5).setDepth(9).setAlpha(0);
      this.time.delayedCall(700, () => { this.tweens.add({ targets: p, x: 0, y: 0, alpha: 1, duration: 900, ease: "Quad.out" }); this.fx.splash(-50, 26, false); });
      cap("You made it onto a plank.", 900, 2600);
    });
    this.time.delayedCall(12400, () => this.done(who));
  }

  done(who) {
    if (this.leaving) return;
    this.leaving = true;
    const f = $("fade"); f?.classList.add("show");
    fade("music_ocean", 0.42, 800);
    this.time.delayedCall(700, () => { const s = newState(who); s.introSeen = true; this.begin(s); });
  }
}
