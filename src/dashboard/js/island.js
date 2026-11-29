// The brain map as a pixel island at dusk: the town hall in the middle is the brain, every business is a
// building on a path from it, the agents that work walk the paths. Window light shows the live state
// (warm = live, blue = test, amber = waiting, red = problem, dark = not started). Drawn on a 320×236
// canvas once per data refresh; only the moving bits are redrawn each frame.

const W = 320, H = 236, N = 16, OX = 160, OY = 50;
const OL = "#191526";
const GLASS = { warm: "#ffcf5a", blue: "#8cc8f2", amber: "#ffb45a", red: "#ff6b5a", off: "#3a3550" };
const GLOW = { warm: "255,205,110", blue: "120,190,255", amber: "255,170,90", red: "255,90,80" };

// Footprints on the 16×16 grid: [gx, gy, width, depth].
export const FOOTPRINT = { hall: [7, 7, 3, 3], jij: [1, 1, 2, 2], roamgem: [0, 8, 3, 2], etsy: [8, 0, 2, 3], sticks: [5, 13, 2, 2], ebay: [14, 4, 2, 2], copy: [14, 9, 2, 2] };

const hash = (x, y) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const iso = (gx, gy, z = 0) => [Math.round(OX + (gx - gy) * 8), Math.round(OY + (gx + gy) * 4 - z)];
const up = (p, k) => [p[0], p[1] - k];
const lerp = (a, b, t) => [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Draws the island for one island model; returns the canvas, label anchors and a per-frame painter. */
export function buildIsland(model) {
  const B = model.buildings;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const g = canvas.getContext("2d");
  const bg = document.createElement("canvas");
  bg.width = W;
  bg.height = H;
  let c = bg.getContext("2d");
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const P = (x, y, col) => R(x, y, 1, 1, col);
  const ell = (cx, cy, rx, ry, col) => { for (let dy = -ry; dy <= ry; dy++) { const hw = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry)))); R(cx - hw, cy + dy, hw * 2 + 1, 1, col); } };
  const poly = (pts, col) => {
    c.fillStyle = col;
    const ys = pts.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y < Math.ceil(Math.max(...ys)); y++) {
      const yc = y + 0.5;
      let lo = 1e9, hi = -1e9;
      for (let i = 0; i < pts.length; i++) {
        const [xa, ya] = pts[i], [xb, yb] = pts[(i + 1) % pts.length];
        if ((ya <= yc && yb > yc) || (yb <= yc && ya > yc)) { const x = xa + ((yc - ya) * (xb - xa)) / (yb - ya); lo = Math.min(lo, x); hi = Math.max(hi, x); }
      }
      if (hi > lo) { const a = Math.round(lo), b = Math.round(hi); if (b > a) c.fillRect(a, y, b - a, 1); }
    }
  };
  const ln = (a, b, col) => {
    let [x0, y0] = a;
    const [x1, y1] = b;
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let e = dx + dy;
    for (;;) { P(x0, y0, col); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
  };
  const lights = [], twinkle = [], falls = [], alarms = [];

  // ---- sky ----
  const gr = c.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, "#11152e"); gr.addColorStop(0.5, "#2a2752"); gr.addColorStop(0.85, "#5a3f68"); gr.addColorStop(1, "#7a4f6a");
  c.fillStyle = gr; c.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 2) for (let x = (y / 2) % 2; x < W; x += 4) if (hash(x, y) > 0.993) twinkle.push([x, y, hash(y, x)]);
  for (const [cx, cy, w] of [[20, 34, 40], [250, 66, 50], [8, 140, 30], [282, 170, 34], [60, 214, 40]]) { R(cx, cy, w, 3, "rgba(120,90,140,.35)"); R(cx + 8, cy - 2, w - 18, 2, "rgba(140,110,160,.3)"); R(cx + 4, cy + 3, w - 10, 1, "rgba(60,40,80,.35)"); }
  ell(286, 28, 10, 10, "#f3ead0"); ell(289, 25, 8, 8, "#fbf5e2"); ell(283, 30, 2, 2, "#ddd2b4"); ell(291, 33, 1, 1, "#ddd2b4");
  lights.push({ x: 286, y: 28, r: 46, c: "245,235,200", a: 0.18, f: 0 });

  // ---- island body ----
  const Lc = iso(0, N), Bc = iso(N, N), Rc = iso(N, 0), DZ = 18, lo = (p) => [p[0], p[1] + DZ];
  poly([lo(Lc), lo(Bc), lo(Rc), [OX + 96, OY + 140], [OX + 52, OY + 160], [OX + 14, OY + 176], [OX - 8, OY + 173], [OX - 46, OY + 160], [OX - 92, OY + 136]], "#2c2033");
  poly([lo(Bc), lo(Rc), [OX + 96, OY + 140], [OX + 52, OY + 160], [OX + 14, OY + 176], [OX + 2, OY + 162]], "#221829");
  for (let i = 0; i < 160; i++) P(OX - 80 + hash(i, 41) * 160, OY + 146 + hash(i, 42) * 26, hash(i, 43) > 0.5 ? "#3a2b40" : "#1b1322");
  poly([Lc, Bc, lo(Bc), lo(Lc)], "#6a4a35");
  poly([Bc, Rc, lo(Rc), lo(Bc)], "#4a3326");
  for (const k of [7, 12]) { ln([Lc[0], Lc[1] + k], [Bc[0], Bc[1] + k], "#7d5a40"); ln([Bc[0], Bc[1] + k], [Rc[0], Rc[1] + k], "#5a3e2e"); }
  for (let i = 0; i < 220; i++) {
    const t = hash(i, 51), k = 3 + hash(i, 52) * (DZ - 4), left = i % 2 === 0, p = left ? lerp(Lc, Bc, t) : lerp(Bc, Rc, t);
    P(p[0], p[1] + k, left ? (hash(i, 53) > 0.5 ? "#8a6448" : "#563c2b") : hash(i, 53) > 0.5 ? "#5e4232" : "#3a281e");
  }
  ln(Lc, Bc, "#2b4a33"); ln([Lc[0], Lc[1] + 1], [Bc[0], Bc[1] + 1], "#3b6a44"); ln([Lc[0], Lc[1] + 2], [Bc[0], Bc[1] + 2], "#2f5638");
  ln(Bc, Rc, "#22392a"); ln([Bc[0], Bc[1] + 1], [Rc[0], Rc[1] + 1], "#2e5236"); ln([Bc[0], Bc[1] + 2], [Rc[0], Rc[1] + 2], "#26432d");
  for (let i = 0; i < 18; i++) { const left = i % 2 === 0, p = left ? lerp(Lc, Bc, hash(i, 61)) : lerp(Bc, Rc, hash(i, 61)); R(p[0], p[1] + 3, 1, 3 + Math.floor(hash(i, 62) * 7), left ? "#3b6a44" : "#2e5236"); }

  // ---- layout: buildings, pond, paths (the web from the town hall to every building) ----
  const POND = [];
  for (let gx = 10; gx <= 12; gx++) for (let gy = 13; gy <= 15; gy++) POND.push([gx, gy]);
  const grid = Array.from({ length: N }, () => new Array(N).fill(0)); // 0 grass, 1 path, 2 building, 3 water
  for (const k in FOOTPRINT) { const [gx, gy, w, d] = FOOTPRINT[k]; for (let x = gx; x < gx + w; x++) for (let y = gy; y < gy + d; y++) grid[x][y] = 2; }
  for (const [x, y] of POND) grid[x][y] = 3;
  for (let i = 6; i <= 10; i++) for (const [x, y] of [[i, 6], [i, 10], [6, i], [10, i]]) if (!grid[x][y]) grid[x][y] = 1;
  const PATHS = {};
  for (const k in FOOTPRINT) {
    if (k === "hall") continue;
    const [gx, gy, w, d] = FOOTPRINT[k];
    const s = [clamp(8, gx - 1, gx + w), clamp(8, gy - 1, gy + d)], e = [clamp(s[0], 6, 10), clamp(s[1], 6, 10)];
    const list = [e.slice()];
    let [x, y] = e;
    const dx = s[0] - e[0], dy = s[1] - e[1];
    while (x !== s[0] || y !== s[1]) {
      const fx = dx ? (x - e[0]) / dx : 1, fy = dy ? (y - e[1]) / dy : 1;
      if ((fx <= fy && x !== s[0]) || y === s[1]) x += Math.sign(dx); else y += Math.sign(dy);
      list.push([x, y]);
    }
    for (const [px, py] of list) if (grid[px][py] === 0) grid[px][py] = 1;
    PATHS[k] = list;
  }

  // ---- tiles ----
  const tile = (gx, gy) => [iso(gx, gy), iso(gx + 1, gy), iso(gx + 1, gy + 1), iso(gx, gy + 1)];
  poly([iso(0, 0), Rc, Bc, Lc], "#3f6b48");
  for (let gx = 0; gx < N; gx++)
    for (let gy = 0; gy < N; gy++) {
      const k = grid[gx][gy], m = iso(gx + 0.5, gy + 0.5);
      if (k === 0) {
        poly(tile(gx, gy), (gx + gy) & 1 ? "#3e6a47" : "#44724c");
        if (hash(gx, gy) > 0.55) { P(m[0] - 3, m[1], "#567f52"); P(m[0] - 2, m[1] - 1, "#62905c"); P(m[0] + 2, m[1] + 1, "#567f52"); }
        if (hash(gy, gx) > 0.9) P(m[0] + 1, m[1] - 1, ["#f1c2d8", "#f4e3a0", "#d8d0ff"][(gx + gy) % 3]);
      } else if (k === 1 || k === 2) {
        poly(tile(gx, gy), k === 1 ? "#87785f" : "#5f574d");
        if (k === 1) for (let j = 0; j < 6; j++) R(m[0] + Math.round((hash(gx * 7 + j, gy) - 0.5) * 10), m[1] + Math.round((hash(gx, gy * 7 + j) - 0.5) * 4), 2, 1, j % 2 ? "#a3947b" : "#6f6350");
      } else poly(tile(gx, gy), "#2b5a86");
    }
  for (const [gx, gy] of POND) { const m = iso(gx + 0.5, gy + 0.5); R(m[0] - 4, m[1], 3, 1, "#4f86b8"); }
  ln(iso(10, 13), iso(13, 13), "#1d3f61"); ln(iso(10, 13), iso(10, 16), "#1d3f61");
  { const a = iso(11, 16), b = iso(12.5, 16); for (let x = a[0]; x <= b[0] - 1; x++) { const y = Math.round(a[1] + (x - a[0]) * 0.5); R(x, y, 1, DZ + 30, x % 3 ? "#3f77a8" : "#5a92c4"); falls.push([x, y]); } }

  // ---- iso building parts ----
  function box(gx, gy, w, d, h, z, L, Rr, T) {
    const A = iso(gx, gy, z), Bp = iso(gx + w, gy, z), C = iso(gx + w, gy + d, z), D = iso(gx, gy + d, z);
    poly([D, C, up(C, h), up(D, h)], L); poly([C, Bp, up(Bp, h), up(C, h)], Rr);
    if (T) poly([up(A, h), up(Bp, h), up(C, h), up(D, h)], T);
    ln(D, C, OL); ln(C, Bp, OL); ln(D, up(D, h), OL); ln(Bp, up(Bp, h), OL); ln(C, up(C, h), "rgba(25,21,38,.55)");
    if (T) { ln(up(A, h), up(Bp, h), OL); ln(up(A, h), up(D, h), OL); ln(up(D, h), up(C, h), OL); ln(up(C, h), up(Bp, h), OL); }
  }
  function gable(gx, gy, w, d, z, rh, front, back, gab, line) {
    const A = iso(gx, gy, z), Bp = iso(gx + w, gy, z), C = iso(gx + w, gy + d, z), D = iso(gx, gy + d, z), M1 = iso(gx, gy + d / 2, z + rh), M2 = iso(gx + w, gy + d / 2, z + rh);
    poly([A, Bp, M2, M1], back); poly([C, Bp, M2], gab); poly([D, C, M2, M1], front);
    for (let k = 1; k < 4; k++) ln(lerp(D, M1, k / 4), lerp(C, M2, k / 4), line);
    ln(M1, M2, OL); ln(D, C, OL); ln(C, M2, OL); ln(D, M1, OL); ln(Bp, M2, OL); ln(A, M1, OL); ln(A, Bp, OL); ln(Bp, C, OL);
    return M1;
  }
  function pyramid(gx, gy, w, d, z, rh, L, Rr, back) {
    const A = iso(gx, gy, z), Bp = iso(gx + w, gy, z), C = iso(gx + w, gy + d, z), D = iso(gx, gy + d, z), T = iso(gx + w / 2, gy + d / 2, z + rh);
    poly([A, Bp, T], back); poly([A, D, T], back); poly([D, C, T], L); poly([C, Bp, T], Rr);
    ln(D, C, OL); ln(C, Bp, OL); ln(D, T, OL); ln(Bp, T, OL); ln(C, T, "rgba(25,21,38,.6)"); ln(A, D, OL); ln(A, Bp, OL);
    return T;
  }
  // Window or door on a face. Side L runs D→C (+x, +y/2), side R runs C→B (+x, −y/2). `light` lights it up.
  function opening(side, gx, gy, w, d, z0, u, zb, pw, ph, light) {
    const p = side === "L" ? iso(gx + u, gy + d, z0 + zb) : iso(gx + w, gy + d - u, z0 + zb), s = side === "L" ? 1 : -1;
    const col = typeof light === "string" && light.startsWith("#") ? light : GLASS[light];
    for (let i = -1; i <= pw; i++) R(p[0] + i, p[1] + Math.floor((s * i) / 2) - ph - 1, 1, ph + 2, OL);
    for (let i = 0; i < pw; i++) { const yb = p[1] + Math.floor((s * i) / 2); R(p[0] + i, yb - ph, 1, ph, col); if (i === 0 && GLOW[light]) P(p[0], yb - ph, "#fff4c8"); }
    if (GLOW[light]) lights.push({ x: p[0] + pw / 2, y: p[1] - ph / 2, r: 14, c: GLOW[light], a: 0.32, f: hash(p[0], p[1]) * 6 });
  }
  function facelines(side, gx, gy, w, d, z0, h, step, col) {
    for (let k = step; k < h; k += step) ln(side === "L" ? iso(gx, gy + d, z0 + k) : iso(gx + w, gy + d, z0 + k), side === "L" ? iso(gx + w, gy + d, z0 + k) : iso(gx + w, gy, z0 + k), col);
  }
  function vbeams(side, gx, gy, w, d, z0, h, n, col) {
    const len = side === "L" ? w : d;
    for (let k = 1; k < n; k++) { const u = (len * k) / n, a = side === "L" ? iso(gx + u, gy + d, z0) : iso(gx + w, gy + d - u, z0); ln(a, up(a, h), col); }
  }
  function tree(gx, gy) {
    const m = iso(gx + 0.5, gy + 0.5);
    ell(m[0] + 2, m[1] + 1, 5, 2, "rgba(10,10,20,.35)"); R(m[0] - 1, m[1] - 6, 2, 6, "#4a3326"); R(m[0], m[1] - 6, 1, 6, "#2f2019");
    if (hash(gx, gy * 3) > 0.5) {
      for (let r = 0; r < 3; r++) { const cy = m[1] - 9 - r * 4, hw = 6 - r * 2; for (let y = 0; y < 6; y++) { const ww = Math.round(hw * (y / 5)); R(m[0] - ww, cy - 5 + y, ww, 1, "#2d5a3e"); R(m[0], cy - 5 + y, ww + 1, 1, "#1f4230"); P(m[0] - ww - 1, cy - 5 + y, OL); P(m[0] + ww + 1, cy - 5 + y, OL); } }
    } else {
      for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { const q = dx * dx + dy * dy; if (q > 37) continue; const l = (-dx * 0.8 - dy) / 6 + (hash(m[0] + dx, m[1] + dy) - 0.5) * 0.4; P(m[0] + dx, m[1] - 11 + dy, q > 26 ? OL : l > 0.5 ? "#5f9a5c" : l > -0.1 ? "#3f7448" : "#2b5437"); }
    }
  }
  function lantern(gx, gy) {
    const m = iso(gx + 0.15, gy + 0.5);
    R(m[0], m[1] - 10, 1, 10, "#2b2433"); R(m[0] - 1, m[1] - 13, 3, 3, "#ffd36b"); R(m[0] - 2, m[1] - 14, 5, 1, OL); P(m[0], m[1] - 12, "#fff4c8");
    lights.push({ x: m[0], y: m[1] - 12, r: 18, c: GLOW.warm, a: 0.38, f: hash(gx, gy) * 6 });
  }
  const alarmAt = (k, top) => { if (B[k]?.state === "error") alarms.push(top); };

  // ---- the buildings ----
  let flag, beacon, plane;
  function hall() {
    const [gx, gy, w, d] = FOOTPRINT.hall, L = B.hall.light;
    box(gx, gy, w, d, 5, 0, "#8e877a", "#6b655b"); facelines("L", gx, gy, w, d, 0, 5, 3, "#7a7468");
    box(gx, gy, w, d, 13, 5, "#d6ccb4", "#a59c88");
    for (const u of [0.4, 0.9, 2.1, 2.6]) opening("L", gx, gy, w, d, 5, u, 3, 3, 6, L);
    for (const u of [0.5, 1.3, 2.1]) opening("R", gx, gy, w, d, 5, u, 3, 3, 6, L);
    opening("L", gx, gy, w, d, 0, 1.3, 0, 6, 10, "#5a3418");
    gable(gx, gy, w, d, 18, 12, "#5e4fbe", "#8072d8", "#a59c88", "#4b3e99");
    box(gx + 1.05, gy + 1.05, 0.9, 0.9, 20, 18, "#e6dcc4", "#b4aa95");
    { const p = iso(gx + 1.5, gy + 1.95, 30); ell(p[0] - 1, p[1], 2, 2, OL); ell(p[0] - 1, p[1], 1, 1, "#fffaf0"); }
    const T = pyramid(gx + 1.05, gy + 1.05, 0.9, 0.9, 38, 10, "#6a5bc8", "#4b3e99", "#8072d8");
    R(T[0], T[1] - 8, 1, 8, OL); flag = [T[0] + 1, T[1] - 8];
    alarmAt("hall", [T[0], T[1] - 16]);
  }
  function inn() {
    const [gx, gy, w, d] = FOOTPRINT.roamgem, L = B.roamgem.light;
    box(gx, gy, w, d, 14, 0, "#e3d1a6", "#b29f78");
    vbeams("L", gx, gy, w, d, 0, 14, 4, "#6a4423"); vbeams("R", gx, gy, w, d, 0, 14, 2, "#4f321a"); facelines("L", gx, gy, w, d, 0, 14, 7, "#6a4423"); facelines("R", gx, gy, w, d, 0, 14, 7, "#4f321a");
    for (const u of [0.35, 1.0, 2.05, 2.55]) opening("L", gx, gy, w, d, 0, u, 5, 3, 5, L);
    for (const u of [0.45, 1.3]) opening("R", gx, gy, w, d, 0, u, 5, 3, 5, L);
    opening("L", gx, gy, w, d, 0, 1.55, 0, 4, 8, "#6b4226");
    const top = gable(gx, gy, w, d, 14, 12, "#2f8f88", "#4aaba3", "#b29f78", "#1f6b65");
    box(gx + 2.1, gy + 0.3, 0.5, 0.5, 10, 18, "#8c8f99", "#6a6d77", "#a7aab3");
    const p = iso(gx, gy + d, 10);
    R(p[0] - 9, p[1], 7, 1, OL); R(p[0] - 9, p[1] + 1, 6, 6, OL); R(p[0] - 8, p[1] + 2, 4, 4, "#efdcae"); P(p[0] - 6, p[1] + 3, "#2f9c95"); R(p[0] - 7, p[1] + 4, 3, 1, "#2f9c95");
    box(gx + 0.7, gy + d + 0.35, 1.5, 0.8, 7, 0, "#efeae0", "#c9c1b0", "#f8f4ec");
    { const a = iso(gx + 0.7, gy + d + 1.15, 2), b = iso(gx + 2.2, gy + d + 1.15, 2); ln(a, b, "#2f9c95"); ln([a[0], a[1] - 1], [b[0], b[1] - 1], "#2f9c95"); opening("L", gx + 0.7, gy + d + 0.35, 1.5, 0.8, 0, 0.9, 3, 3, 2, "#9cc8e0"); }
    alarmAt("roamgem", [top[0] + 12, top[1] - 8]);
  }
  function shop() {
    const [gx, gy, w, d] = FOOTPRINT.etsy, L = B.etsy.light;
    box(gx, gy, w, d, 15, 0, "#b8664a", "#8a4a36"); facelines("L", gx, gy, w, d, 0, 15, 3, "#9a523a"); facelines("R", gx, gy, w, d, 0, 15, 3, "#6f3a2a");
    opening("L", gx, gy, w, d, 0, 0.25, 4, 5, 6, L); opening("L", gx, gy, w, d, 0, 1.25, 0, 4, 9, "#7a4a2a");
    for (const u of [0.4, 1.4, 2.3]) opening("R", gx, gy, w, d, 0, u, 6, 3, 5, L);
    { const a = iso(gx + 0.1, gy + d, 11); for (let i = 0; i < 18; i++) R(a[0] + i, a[1] + Math.floor(i / 2), 1, 3 + (i % 2), Math.floor(i / 2) % 2 ? "#fff2dc" : "#e2683a"); ln([a[0], a[1] - 1], [a[0] + 17, a[1] + 7], OL); }
    const top = gable(gx, gy, w, d, 15, 11, "#d4703a", "#ec8f55", "#8a4a36", "#a8521f");
    box(gx + 0.3, gy + 0.4, 0.45, 0.45, 9, 17, "#8c8f99", "#6a6d77", "#a7aab3");
    alarmAt("etsy", [top[0] + 8, top[1] - 10]);
  }
  function tower() {
    const [gx, gy, w, d] = FOOTPRINT.copy, L = B.copy.light;
    box(gx + 0.2, gy + 0.2, w - 0.4, d - 0.4, 34, 0, "#a3abb8", "#747c8b");
    facelines("L", gx + 0.2, gy + 0.2, w - 0.4, d - 0.4, 0, 34, 5, "#8c94a2"); facelines("R", gx + 0.2, gy + 0.2, w - 0.4, d - 0.4, 0, 34, 5, "#626a78");
    for (const z of [8, 20]) { opening("L", gx + 0.2, gy + 0.2, w - 0.4, d - 0.4, 0, 0.65, z, 2, 6, L); opening("R", gx + 0.2, gy + 0.2, w - 0.4, d - 0.4, 0, 0.65, z, 2, 6, L); }
    opening("L", gx + 0.2, gy + 0.2, w - 0.4, d - 0.4, 0, 0.2, 0, 4, 7, "#4a3326");
    box(gx, gy, w, d, 4, 34, "#b9c0cc", "#8a92a0", "#cfd5df");
    const T = pyramid(gx, gy, w, d, 38, 18, "#4f7fd8", "#2f5aa8", "#6d97e6");
    R(T[0], T[1] - 7, 1, 7, OL); beacon = [T[0] - 1, T[1] - 9];
    const m = iso(gx - 0.2, gy + 2.6);
    R(m[0] - 1, m[1] - 6, 1, 6, "#4a3326"); R(m[0] - 8, m[1] - 15, 14, 10, OL); R(m[0] - 7, m[1] - 14, 12, 8, "#141c28");
    for (const [px, py] of [[1, 6], [2, 5], [3, 6], [4, 4], [5, 5], [6, 3], [7, 4], [8, 2], [9, 1]]) P(m[0] - 7 + px, m[1] - 14 + py, "#5ee08a");
    lights.push({ x: m[0] - 1, y: m[1] - 10, r: 10, c: "94,224,138", a: 0.25, f: 0 });
    alarmAt("copy", [T[0] + 8, T[1] - 4]);
  }
  function stall() {
    const [gx, gy] = FOOTPRINT.ebay, L = B.ebay.light;
    const post = (x, y) => { const p = iso(x, y); R(p[0], p[1] - 7, 1, 7, "#7a5230"); P(p[0], p[1] - 8, "#a7774a"); };
    for (let t = 0; t <= 2; t += 0.5) { post(gx - 0.3, gy - 0.3 + t * 1.2); post(gx - 0.3 + t * 1.15, gy - 0.3); }
    for (const z of [5, 2]) { ln(iso(gx - 0.3, gy - 0.3, z), iso(gx - 0.3, gy + 2.1, z), "#9b6a3c"); ln(iso(gx - 0.3, gy - 0.3, z), iso(gx + 2, gy - 0.3, z), "#9b6a3c"); }
    if (B.ebay.gateClosed) { const a = iso(gx - 0.3, gy + 0.6), b = iso(gx - 0.3, gy + 1.4); poly([up(a, 1), up(b, 1), up(b, 7), up(a, 7)], "#6d4528"); ln(up(a, 1), up(b, 7), "#9b6a3c"); ln(up(a, 7), up(b, 7), OL); }
    for (const [x, y] of [[gx + 0.2, gy + 1.8], [gx + 1.8, gy + 1.8], [gx + 1.8, gy + 0.2]]) { const p = iso(x, y); R(p[0], p[1] - 16, 1, 16, "#5b3a22"); }
    box(gx + 0.2, gy + 1.2, 1.6, 0.6, 6, 0, "#8a5a30", "#6b4527", "#b07a45");
    for (let i = 0; i < 5; i++) { const p = iso(gx + 0.4 + i * 0.3, gy + 1.5, 6); R(p[0] - 1, p[1] - 3, 3, 3, ["#3b6fb0", "#f4f1e6", "#e0483a", "#2f9c95", "#ffd75e"][i]); }
    const A = iso(gx + 0.1, gy + 0.1, 16), Bp = iso(gx + 1.9, gy + 0.1, 16), C = iso(gx + 1.9, gy + 1.9, 13), D = iso(gx + 0.1, gy + 1.9, 13);
    poly([A, Bp, C, D], "#f2b84a");
    for (let k = 1; k < 6; k += 2) ln(lerp(D, A, k / 6), lerp(C, Bp, k / 6), "#fff2d0");
    for (let i = 0; i <= 14; i++) { const p = lerp(D, C, i / 14); R(p[0], p[1], 1, 2 + (i % 2), i % 4 < 2 ? "#fff2d0" : "#f2b84a"); }
    ln(D, C, OL); ln(C, Bp, OL); ln(A, D, OL); ln(A, Bp, OL);
    if (GLOW[L]) { const p = lerp(D, C, 0.5); R(p[0] - 1, p[1] + 3, 3, 3, GLASS[L]); lights.push({ x: p[0], y: p[1] + 4, r: 14, c: GLOW[L], a: 0.3, f: 1 }); }
    if (B.ebay.gateClosed) { const s = iso(gx - 0.3, gy + 1.0, 8); R(s[0] - 3, s[1] - 8, 7, 8, OL); R(s[0] - 2, s[1] - 7, 5, 6, "#f4e3b5"); R(s[0] - 1, s[1] - 6, 3, 1, "#a35a16"); P(s[0], s[1] - 5, "#a35a16"); R(s[0] - 1, s[1] - 3, 3, 1, "#a35a16"); }
    alarmAt("ebay", [A[0], A[1] - 8]);
  }
  function site() {
    const [gx, gy, w, d] = FOOTPRINT.sticks;
    for (let x = gx; x < gx + w; x++) for (let y = gy; y < gy + d; y++) poly(tile(x, y), (x + y) % 2 ? "#7a6146" : "#846a4c");
    box(gx, gy, 0.35, d, 12, 0, "#a65d45", "#7d4434", "#c27058"); box(gx + 0.35, gy + d - 0.35, w - 0.35, 0.35, 7, 0, "#b8664a", "#8a4a36", "#c97a5e");
    const poles = [[gx, gy], [gx + w, gy], [gx + w, gy + d], [gx, gy + d]].map(([x, y]) => iso(x, y));
    for (const p of poles) ln(p, up(p, 26), "#c99a5f");
    for (const z of [11, 22]) { const q = poles.map((p) => up(p, z)); ln(q[3], q[2], "#e0b06e"); ln(q[2], q[1], "#e0b06e"); ln(q[0], q[3], "#b98a52"); ln(q[0], q[1], "#b98a52"); ln([q[3][0], q[3][1] + 1], [q[2][0], q[2][1] + 1], "#8a5a30"); }
    ln(poles[3], up(poles[2], 11), "#8a5a30"); ln(poles[2], up(poles[1], 11), "#6b4527");
    const e = iso(gx - 0.6, gy + d + 0.2);
    R(e[0] - 6, e[1] - 14, 11, 13, OL); R(e[0] - 5, e[1] - 13, 9, 11, "#fbfaf3");
    P(e[0] - 1, e[1] - 11, "#111"); R(e[0] - 1, e[1] - 10, 1, 4, "#111"); P(e[0] - 2, e[1] - 9, "#111"); P(e[0], e[1] - 9, "#111"); P(e[0] - 2, e[1] - 5, "#111"); P(e[0], e[1] - 5, "#111");
    R(e[0] - 4, e[1] - 1, 1, 3, "#5b3a22"); R(e[0] + 2, e[1] - 1, 1, 3, "#5b3a22");
    const l = poles[2], L = GLOW[B.sticks.light] ? B.sticks.light : "amber";
    R(l[0] + 2, l[1] - 4, 3, 3, GLASS[L]); lights.push({ x: l[0] + 3, y: l[1] - 3, r: 14, c: GLOW[L], a: 0.3, f: 2 });
    alarmAt("sticks", [poles[1][0], poles[1][1] - 34]);
  }
  function cottage() {
    const [gx, gy, w, d] = FOOTPRINT.jij, L = B.jij.light;
    box(gx, gy, w, d, 10, 0, "#eadfc3", "#b8ac90");
    opening("L", gx, gy, w, d, 0, 0.3, 3, 3, 4, L); opening("L", gx, gy, w, d, 0, 1.1, 0, 4, 7, "#7a4a2a"); opening("R", gx, gy, w, d, 0, 0.7, 3, 3, 4, L);
    gable(gx, gy, w, d, 10, 10, "#d9a23a", "#f0c160", "#b8ac90", "#a8771c");
    const m = iso(gx + 2.4, gy + 2.2);
    R(m[0], m[1] - 7, 1, 7, "#5b3a22"); R(m[0] - 3, m[1] - 11, 7, 5, OL); R(m[0] - 2, m[1] - 10, 5, 3, "#3b8fd0");
    if (B.jij.state === "warn") R(m[0] + 4, m[1] - 13, 1, 4, "#e0483a"); // flag up: something waits for you
    plane = [m[0], m[1] - 18];
  }

  // ---- everything back to front ----
  const objs = [];
  const add = (depth, f) => objs.push({ depth, f });
  const front = (k) => { const [gx, gy, w, d] = FOOTPRINT[k]; return gx + w + gy + d; };
  add(front("hall"), hall); add(front("roamgem"), inn); add(front("etsy"), shop); add(front("copy"), tower); add(front("ebay"), stall); add(front("sticks"), site); add(front("jij"), cottage);
  const nearBuilt = (x, y) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < N && Y < N && (grid[X][Y] === 2 || grid[X][Y] === 1)) return true; } return false; };
  for (let gx = 0; gx < N; gx++) for (let gy = 0; gy < N; gy++) if (grid[gx][gy] === 0 && !nearBuilt(gx, gy) && hash(gx * 3 + 1, gy * 5 + 2) > 0.6) add(gx + gy + 1, () => tree(gx, gy));
  for (const k in PATHS) { const t = PATHS[k][Math.min(PATHS[k].length - 1, 1)]; if (t) add(t[0] + t[1] + 0.5, () => lantern(t[0], t[1])); }
  for (const [x, y] of [[6, 6], [10, 10], [6, 10], [10, 6]]) add(x + y + 0.5, () => lantern(x, y));
  objs.sort((a, b) => a.depth - b.depth).forEach((o) => o.f());

  const SHIRT = { jij: "#c9b6ff", roamgem: "#2f9c95", etsy: "#e2683a", ebay: "#f2b84a", copy: "#7fc0ff" };
  const walkers = model.walkers.filter((k) => PATHS[k]?.length > 1).map((k, i) => ({ k, shirt: SHIRT[k], sp: 0.35 + (i % 3) * 0.1, ph: i * 0.37 }));

  function frame(t) {
    c = g;
    g.drawImage(bg, 0, 0);
    for (const [x, y, ph] of twinkle) { g.fillStyle = `rgba(255,250,230,${(0.35 + 0.6 * Math.abs(Math.sin(t / 900 + ph * 20))).toFixed(2)})`; g.fillRect(x, y, 1, 1); }
    for (const [x, y] of falls) for (let k = 0; k < 3; k++) { const p = (t / 700 + k / 3 + (x % 5) * 0.07) % 1; R(x, y + 2 + p * (DZ + 26), 1, 3, `rgba(220,240,255,${(0.8 * (1 - p)).toFixed(2)})`); }
    if (flag) for (let i = 0; i < 6; i++) R(flag[0] + i, flag[1] + (Math.sin(t / 180 - i * 0.8) > 0 ? 0 : 1), 1, 3, "#ffd75e");
    if (beacon) R(beacon[0], beacon[1], 3, 2, Math.floor(t / 700) % 2 ? GLASS[B.copy.light === "off" ? "blue" : B.copy.light] : "#2c54a0");
    if (plane) { const a = t / 900, px = Math.round(plane[0] + Math.cos(a) * 8), py = Math.round(plane[1] + Math.sin(a) * 3); R(px, py, 3, 1, "#ffffff"); P(px + 1, py + 1, "#cfe3f5"); }
    for (const w of walkers) {
      const L = PATHS[w.k], q = (((t / 1000) * w.sp) / (L.length - 1)) * 2 + w.ph, qq = q % 2, u = (qq < 1 ? qq : 2 - qq) * (L.length - 1);
      const i = Math.min(L.length - 2, Math.floor(u)), f = u - i, a = iso(L[i][0] + 0.5, L[i][1] + 0.5), b = iso(L[i + 1][0] + 0.5, L[i + 1][1] + 0.5);
      const x = Math.round(a[0] + (b[0] - a[0]) * f), y = Math.round(a[1] + (b[1] - a[1]) * f), st = Math.floor(t / 170 + w.ph * 9) % 2;
      R(x - 1, y, 4, 1, "rgba(0,0,0,.35)"); R(x - 1 + st, y - 2, 1, 2, "#1b1526"); R(x + 1 - st, y - 2, 1, 2, "#1b1526"); R(x - 1, y - 5, 3, 3, w.shirt); R(x - 1, y - 8, 3, 3, "#e8bf98"); R(x - 1, y - 8, 3, 1, "#3a2a22");
    }
    if (Math.floor(t / 500) % 2 === 0) for (const [x, y] of alarms) { R(x - 3, y - 9, 7, 10, OL); R(x - 2, y - 8, 5, 8, "#ff5a4a"); R(x, y - 7, 1, 4, "#fff"); P(x, y - 2, "#fff"); }
    g.globalCompositeOperation = "lighter";
    for (const Lt of lights) {
      const fl = Lt.f ? 0.85 + 0.15 * Math.sin(t / 260 + Lt.f) : 1, gd = g.createRadialGradient(Lt.x, Lt.y, 0, Lt.x, Lt.y, Lt.r);
      gd.addColorStop(0, `rgba(${Lt.c},${(Lt.a * fl).toFixed(3)})`); gd.addColorStop(1, `rgba(${Lt.c},0)`);
      g.fillStyle = gd; g.fillRect(Lt.x - Lt.r, Lt.y - Lt.r, Lt.r * 2, Lt.r * 2);
    }
    g.globalCompositeOperation = "source-over";
  }

  const corner = (k) => { const [gx, gy, w, d] = FOOTPRINT[k]; const p = iso(gx + w, gy + d); return [p[0], p[1] + 3]; };
  const at = (gx, gy) => { const p = iso(gx, gy); return [p[0], p[1] + 3]; };
  const anchors = { hall: corner("hall"), jij: iso(2, 2, 30), roamgem: at(0, 10), etsy: at(10, 0), ebay: corner("ebay"), copy: corner("copy"), sticks: corner("sticks") };
  return { canvas, frame, anchors, W, H, above: new Set(["jij"]) };
}
