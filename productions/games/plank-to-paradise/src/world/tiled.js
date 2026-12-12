// A repeating texture that covers the camera view but stays fixed to the world (like an endless floor).
// Phaser's TileSprite allocates a canvas of its own size, so it must stay view-sized, not world-sized.
export class Tiled {
  constructor(scene, key, depth, scale = 0.5) {
    this.s = scene; this.k = scale; this.dx = 0; this.dy = 0; this.wx = 0; this.wy = 0;
    this.ts = scene.add.tileSprite(0, 0, 64, 64, key).setOrigin(0).setTileScale(scale).setDepth(depth);
  }
  // `dx/dy` move the pattern through the world (drift, waves), in world units.
  update() {
    const v = this.s.cameras.main.worldView, pad = 96;
    const w = Math.ceil(v.width + pad * 2), h = Math.ceil(v.height + pad * 2);
    if (w > this.ts.width || h > this.ts.height) this.ts.setSize(Math.max(w, this.ts.width), Math.max(h, this.ts.height));
    const L = v.x - pad, T = v.y - pad;
    this.ts.setPosition(L, T);
    this.ts.tilePositionX = (L - this.dx) / this.k;
    this.ts.tilePositionY = (T - this.dy) / this.k;
  }
}
