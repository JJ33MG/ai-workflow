// The castaway: walks on raft tiles only, faces where it moves or aims, swings arms while walking, holds the tool.
import Phaser from "phaser";
import { hasTile } from "../logic/raft.js";
import { T } from "./raftView.js";

const R = 13;
const TOOL = { hook: "hook", spear: "spear", rod: "rod" };

export class Player {
  constructor(scene, who, x, y) {
    this.s = scene; this.who = who; this.x = x; this.y = y; this.angle = 0; this.want = 0; this.walk = 0; this.moving = false;
    this.img = scene.add.image(x, y, `${who}0`).setScale(0.62).setDepth(9);
    this.tool = scene.add.image(x, y, "hook").setScale(0.4).setDepth(9.1);
    this.light = scene.add.image(x, y, "glow").setDepth(20.5).setBlendMode(Phaser.BlendModes.ADD).setScale(0.9).setAlpha(0);
    this.jab = 0;
  }

  onRaft(raft, x, y) {
    for (const [dx, dy] of [[-R, -R], [R, -R], [-R, R], [R, R]]) if (!hasTile(raft, Math.round((x + dx) / T), Math.round((y + dy) / T))) return false;
    return true;
  }

  update(dt, mv, raft, aim, dark) {
    const sp = 150;
    const len = Math.hypot(mv.x, mv.y);
    this.moving = len > 0.1;
    if (this.moving) {
      const k = Math.min(1, len) * sp * dt / len;
      const nx = this.x + mv.x * k, ny = this.y + mv.y * k;
      if (this.onRaft(raft, nx, this.y)) this.x = nx;
      if (this.onRaft(raft, this.x, ny)) this.y = ny;
      this.want = Math.atan2(mv.y, mv.x);
      this.walk += dt * 9;
    }
    if (!this.onRaft(raft, this.x, this.y)) { this.x = 0; this.y = 0; }
    if (aim != null) this.want = aim;
    let d = this.want - this.angle;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.angle += d * Math.min(1, dt * 14);
    const frame = this.moving ? [0, 1, 0, 2][Math.floor(this.walk) % 4] : 0;
    this.img.setTexture(`${this.who}${frame}`).setPosition(this.x, this.y).setRotation(this.angle);
    const hx = this.x + Math.cos(this.angle) * 6 - Math.sin(this.angle) * 16, hy = this.y + Math.sin(this.angle) * 6 + Math.cos(this.angle) * 16;
    this.jab = Math.max(0, this.jab - dt * 5);
    const reach = this.jab > 0 ? Math.sin(this.jab * Math.PI) * 26 : 0;
    this.tool.setPosition(hx + Math.cos(this.angle) * (14 + reach), hy + Math.sin(this.angle) * (14 + reach));
    this.tool.setRotation(this.toolKey === "spear" ? this.angle + Math.PI / 4 : this.toolKey === "rod" ? this.angle + Math.PI / 4 : this.angle + Math.PI / 2);
    this.light.setPosition(this.x, this.y).setAlpha(dark * 0.4).setScale(1.4);
  }

  setTool(id, hookOut) {
    this.toolKey = TOOL[id] ?? null;
    this.tool.setVisible(!!this.toolKey && !(id === "hook" && hookOut));
    if (this.toolKey) this.tool.setTexture(this.toolKey).setScale(this.toolKey === "hook" ? 0.4 : 0.5);
  }

  hand() { return { x: this.tool.x, y: this.tool.y }; }
  teleport(x, y) { this.x = x; this.y = y; }
}
