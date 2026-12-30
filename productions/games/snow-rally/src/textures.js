// Every texture is drawn here in code: no image files.
import * as THREE from "three";
import { rng } from "./logic.js";

const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

/** Tileable snow noise: rg = slope (normal), b = height, a = white noise for the glitter. */
export function snowNoise(size = 512, seed = 5) {
  const r = rng(seed), hgt = new Float32Array(size * size);
  let amp = 1, total = 0;
  for (const cells of [8, 16, 32, 64, 128]) {
    const p = new Float32Array(cells * cells); for (let i = 0; i < p.length; i++) p[i] = r();
    const step = cells / size, U = new Float32Array(size), I = new Int32Array(size);
    for (let x = 0; x < size; x++) { const f = x * step; I[x] = f | 0; const q = f - I[x]; U[x] = q * q * (3 - 2 * q); }
    for (let y = 0; y < size; y++) {
      const a = I[y] * cells, b = ((I[y] + 1) % cells) * cells, v = U[y];
      for (let x = 0; x < size; x++) {
        const i = I[x], j = (i + 1) % cells, u = U[x], t = p[a + i] + (p[a + j] - p[a + i]) * u, w = p[b + i] + (p[b + j] - p[b + i]) * u;
        hgt[y * size + x] += (t + (w - t) * v) * amp;
      }
    }
    total += amp; amp *= 0.52;
  }
  const data = new Uint8Array(size * size * 4), k = size / 26;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, h = hgt[i] / total, hx = hgt[y * size + ((x + 1) % size)] / total, hy = hgt[((y + 1) % size) * size + x] / total;
    data[i * 4] = Math.max(0, Math.min(255, 127.5 + (h - hx) * k * 127)); data[i * 4 + 1] = Math.max(0, Math.min(255, 127.5 + (h - hy) * k * 127));
    data[i * 4 + 2] = h * 255; data[i * 4 + 3] = r() * 255;
  }
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

/** A spruce frond seen from above, tip up, needles green, clumps of snow lying on it. */
export function frond(seed = 3) {
  const W = 256, H = 256, c = canvas(W, H), g = c.getContext("2d"), r = rng(seed);
  // dark green under transparent pixels keeps the edges clean in the mipmaps
  g.fillStyle = "rgba(38,58,48,0.004)"; g.fillRect(0, 0, W, H);
  const twig = (x, y, a, l, d) => {
    const x2 = x + Math.sin(a) * l, y2 = y - Math.cos(a) * l;
    g.strokeStyle = "#3a2c22"; g.lineWidth = d ? 2 : 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    const n = Math.floor(l / 2.1);
    for (let i = 0; i <= n; i++) {
      const t = i / n, px = x + (x2 - x) * t, py = y + (y2 - y) * t, nl = (d ? 13 : 10) * (1 - t * 0.45);
      for (const s of [-1, 1]) {
        const na = a + s * (0.95 - t * 0.35) + (r() - 0.5) * 0.35, sh = r();
        g.strokeStyle = `rgb(${26 + sh * 34 | 0},${50 + sh * 44 | 0},${42 + sh * 22 | 0})`; g.lineWidth = 1.5 + r();
        g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.sin(na) * nl, py - Math.cos(na) * nl); g.stroke();
      }
    }
  };
  const n = 9;
  for (let i = 0; i < n; i++) { const t = i / n, y = 250 - t * 215, l = (1 - t) * 92 + 20; for (const s of [-1, 1]) twig(128, y, s * (1.12 - t * 0.35), l * (0.85 + r() * 0.25), 1); }
  twig(128, 254, 0, 236, 0);
  // snow: soft lumps along the twigs, thicker near the middle
  g.globalCompositeOperation = "source-atop";
  for (let i = 0; i < 210; i++) {
    const t = r(), s = r() < 0.5 ? -1 : 1, q = Math.pow(r(), 0.8), l = (1 - t) * 92 + 14, a = 1.12 - t * 0.35, x = 128 + s * Math.sin(a) * l * q, y = 250 - t * 215 - Math.cos(a) * l * q, R = 4 + r() * 11;
    const gr = g.createRadialGradient(x, y - 1, 0, x, y, R), w = 226 + r() * 26 | 0;
    gr.addColorStop(0, `rgba(${w},${w + 2},${Math.min(255, w + 6)},.95)`); gr.addColorStop(0.55, `rgba(${w - 14},${w - 6},${w},.75)`); gr.addColorStop(1, "rgba(200,212,226,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** Soft, slightly lumpy puff for snow spray (r = light, a = cover); four variants in a 2 x 2 atlas. */
export function puff() {
  const S = 128, c = canvas(S * 2, S * 2), g = c.getContext("2d"), r = rng(11);
  for (let v = 0; v < 4; v++) {
    const ox = (v & 1) * S, oy = (v >> 1) * S;
    g.save(); g.beginPath(); g.rect(ox, oy, S, S); g.clip();
    for (let i = 0; i < 90; i++) {
      const a = r() * 7, q = Math.pow(r(), 0.7) * 30, x = ox + 64 + Math.cos(a) * q, y = oy + 64 + Math.sin(a) * q, R = 9 + r() * 19, l = 190 + (64 + oy - y) * 0.9 + r() * 25 | 0;
      const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, `rgba(${l},${l},${l},.12)`); gr.addColorStop(0.5, `rgba(${l},${l},${l},.05)`); gr.addColorStop(1, `rgba(${l},${l},${l},0)`);
      g.fillStyle = gr; g.fillRect(ox, oy, S, S);
    }
    // nothing reaches the edge of its tile
    g.globalCompositeOperation = "destination-in"; const m = g.createRadialGradient(ox + 64, oy + 64, 8, ox + 64, oy + 64, 62); m.addColorStop(0, "rgba(0,0,0,1)"); m.addColorStop(0.55, "rgba(0,0,0,.72)"); m.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = m; g.fillRect(ox, oy, S, S);
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); return t;
}

const FONT = '"Barlow Condensed",Impact,"Arial Narrow",sans-serif';
/** Car decals on one sheet (512 x 512): number roundel, rear plate, wing text, side stripe text. */
export function decals(num, accent, name) {
  const c = canvas(512, 512), g = c.getContext("2d");
  g.textAlign = "center"; g.textBaseline = "middle";
  // roundel 0..256, 0..256
  g.fillStyle = "#f4f1e8"; g.beginPath(); g.roundRect(14, 14, 228, 228, 34); g.fill();
  g.fillStyle = "#15181d"; g.font = `italic 700 190px ${FONT}`; g.fillText(num, 122, 140);
  g.fillStyle = accent; g.fillRect(14, 206, 228, 12);
  // rear plate 256..512, 0..128
  g.fillStyle = "#f4f1e8"; g.beginPath(); g.roundRect(262, 6, 244, 116, 12); g.fill();
  g.fillStyle = "#15181d"; g.font = `italic 700 104px ${FONT}`; g.fillText(num, 440, 70);
  g.fillStyle = accent; g.fillRect(262, 6, 96, 116); g.fillStyle = "#fff"; g.font = `italic 700 44px ${FONT}`; g.fillText("RLY", 310, 68);
  // wing text 0..512, 256..340
  g.fillStyle = "#f4f1e8"; g.font = `italic 700 74px ${FONT}`; g.fillText(name, 256, 300);
  // side text 0..512, 340..424
  g.fillStyle = accent; g.font = `italic 700 78px ${FONT}`; g.fillText(name, 256, 384);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** Road furniture on one sheet: START / FINISH banners, corner chevrons, sponsor-free pattern boards. */
export function signs() {
  const c = canvas(1024, 512), g = c.getContext("2d");
  g.textAlign = "center"; g.textBaseline = "middle"; g.font = `italic 700 104px ${FONT}`;
  for (const [i, txt, bg] of [[0, "START", "#f2553d"], [1, "FINISH", "#f2553d"]]) {
    const y = i * 128; g.fillStyle = bg; g.fillRect(0, y, 1024, 128); g.fillStyle = "#fff6e8"; g.fillText(txt, 512, y + 70);
    if (i) for (let x = 0; x < 16; x++) for (let k = 0; k < 4; k++) { g.fillStyle = (x + k) % 2 ? "#14171c" : "#fff6e8"; g.fillRect(x * 20, y + k * 32, 20, 32); g.fillRect(1024 - 320 + x * 20, y + k * 32, 20, 32); }
    else for (let k = 0; k < 4; k++) { g.fillStyle = "#ffd9a8"; for (const s of [1, -1]) { const x = 512 + s * (210 + k * 60); g.beginPath(); g.moveTo(x, y + 24); g.lineTo(x + s * 26, y + 64); g.lineTo(x, y + 104); g.lineTo(x + s * 20, y + 104); g.lineTo(x + s * 46, y + 64); g.lineTo(x + s * 20, y + 24); g.fill(); } }
  }
  // chevron board (points to +u) at 0..512, 256..512
  g.fillStyle = "#f7f2e6"; g.fillRect(0, 256, 512, 256); g.fillStyle = "#e5402f";
  for (let k = 0; k < 3; k++) { const x = 40 + k * 150; g.beginPath(); g.moveTo(x, 280); g.lineTo(x + 70, 280); g.lineTo(x + 150, 384); g.lineTo(x + 70, 488); g.lineTo(x, 488); g.lineTo(x + 80, 384); g.fill(); }
  // plain cloth with a stripe at 512..1024, 256..512
  g.fillStyle = "#1d7d86"; g.fillRect(512, 256, 512, 256); g.fillStyle = "#fff6e8"; g.fillRect(512, 340, 512, 40); g.fillStyle = "#f2553d"; g.fillRect(512, 392, 512, 40);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
