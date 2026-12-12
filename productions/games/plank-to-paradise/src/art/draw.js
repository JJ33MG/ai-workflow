// Small drawing helpers that apply the style sheet to any path.
import { OUTLINE, LINE, RIM, DROP } from "../style.js";

export function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const g = c.getContext("2d");
  g.lineJoin = "round"; g.lineCap = "round";
  return [c, g];
}

export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

// Fill `path` with the base colour plus the bottom-right rim, then outline it.
export function body(g, path, fill, { rim = RIM, line = LINE, outline = OUTLINE } = {}) {
  g.save();
  path(g); g.fillStyle = shade(fill, -0.18); g.fill(); g.clip();
  g.translate(-rim, -rim); path(g); g.fillStyle = fill; g.fill();
  g.restore();
  if (line) { path(g); g.lineWidth = line; g.strokeStyle = outline; g.stroke(); }
}

export function gloss(g, x1, y1, x2, y2, w = 4, a = 0.55) {
  g.save(); g.strokeStyle = `rgba(255,255,255,${a})`; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.restore();
}

export function line(g, pts, color = OUTLINE, w = 3) {
  g.save(); g.strokeStyle = color; g.lineWidth = w; g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); g.restore();
}

export function drop(g, x, y, rx, ry) {
  g.save(); g.fillStyle = DROP; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); g.restore();
}

export const rrect = (x, y, w, h, r) => (g) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
export const circle = (x, y, r) => (g) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); };
export const ellipse = (x, y, rx, ry, rot = 0) => (g) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); };
export const poly = (pts) => (g) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
