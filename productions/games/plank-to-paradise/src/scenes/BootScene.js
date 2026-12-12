import Phaser from "phaser";
import { preloadAudio, initAudio } from "../audio.js";
import { makeTextures } from "../art/textures.js";
import { platform } from "../platform.js";

export class BootScene extends Phaser.Scene {
  constructor() { super("boot"); }
  preload() { platform.loadingStart(); preloadAudio(this); }
  async create() {
    makeTextures(this);
    try { await Promise.all([document.fonts.load("600 20px Fredoka"), document.fonts.load("700 20px Fredoka")]); } catch { /* fallback font */ }
    initAudio(this.game);
    platform.loadingStop();
    document.getElementById("loading")?.remove();
    this.scene.start("intro");
  }
}
