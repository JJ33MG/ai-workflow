// Camera zoom: about 14 x 9 tiles visible, crisp on high-DPI screens.
export const DPR = Math.min(2, window.devicePixelRatio || 1);
export function fitZoom(scene) {
  const w = scene.scale.width / DPR, h = scene.scale.height / DPR;
  return DPR * Math.max(0.62, Math.min(1.5, Math.min(w / (64 * 14), h / (64 * 9))));
}
// World point -> CSS pixel on the page.
export function toScreen(cam, x, y) {
  return { x: (x - cam.worldView.x) * cam.zoom / DPR, y: (y - cam.worldView.y) * cam.zoom / DPR };
}
