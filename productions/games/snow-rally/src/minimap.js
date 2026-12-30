// The small map at the bottom left: the next 300 m of road as a line, the way you drive is up. Only the stretch ahead by distance
// along the road is drawn, never the whole course, so a bridge over your own road cannot confuse. No page layout is read while driving.
export const AHEAD = 300, BEHIND = 18, STEP = 4, HZ = 30;
/** Radius in metres from which a bend is coloured: 1 = lift off, 2 = brake. */
export const BENDS = [105, 62];
const INK = "#0b1a24", CREAM = "#f8f1e2", ICE = "#bfe9f2", LINE = [CREAM, "#ffc94d", "#f2553d"], WIDE = [4.4, 5, 5.8];

/** What the map needs of a track, once: how sharp every 4 m is, and where the flights begin. end = where this drive stops. */
export function readRoad(T, end = T.finish) {
  const n = Math.floor(end / STEP) + 1, k = new Float32Array(n), bend = new Uint8Array(n);
  for (let i = 0; i < n; i++) k[i] = T.at(i * STEP).k;
  for (let i = 0; i < n; i++) { let m = 0, w = 0; for (let j = Math.max(0, i - 2); j <= Math.min(n - 1, i + 2); j++) { m += k[j]; w++; } m = Math.abs(m / w); bend[i] = m > 1 / BENDS[1] ? 2 : m > 1 / BENDS[0] ? 1 : 0; }
  const laps = T.loop ? Array.from({ length: T.laps + 1 }, (_, i) => i * T.loop) : [0];
  const jumps = laps.flatMap((o) => T.ramps.map((s) => s + o)).filter((s) => s > T.start && s < end - 12).sort((a, b) => a - b).filter((s, i, a) => !i || s - a[i - 1] > 20);
  return { T, end, bend, jumps };
}

/** The road from just behind s to 300 m ahead, or to the end: [{ s, x, z, bend }], nearest first. The points between are fixed to the road, so the line does not shimmer. */
export function roadAhead(road, s) {
  const { T, end, bend } = road, a = Math.max(0, s - BEHIND), b = Math.min(s + AHEAD, end), out = [], add = (q) => { const p = T.at(q); out.push({ s: q, x: p.x, z: p.z, bend: bend[Math.min(bend.length - 1, Math.round(q / STEP))] }); };
  if (b <= a) return out; add(a); for (let i = Math.floor(a / STEP) + 1; i * STEP < b; i++) add(i * STEP); add(b); return out;
}

/** Up on the map: the way the road runs where the car is. Not the nose of the car, or every slide would swing the map. */
export function upAt(T, s) { const p = T.at(s + 12), q = T.at(Math.max(0, s - 6)), l = Math.hypot(p.x - q.x, p.z - q.z) || 1; return { x: (p.x - q.x) / l, z: (p.z - q.z) / l }; }

/** World to map in metres: u to the right hand, v up. */
export const toMap = (up, me, x, z) => ({ u: -(x - me.x) * up.z + (z - me.z) * up.x, v: (x - me.x) * up.x + (z - me.z) * up.z });

export function makeMinimap({ root }) {
  const box = document.createElement("div"), cv = document.createElement("canvas"), g = cv.getContext("2d"); box.className = "mm"; box.setAttribute("aria-hidden", "true"); box.append(cv); root.append(box);
  let road = null, W = 0, H = 0, px = 1, last = -1e9, seenS = null, on = true, paint = []; const cam = { x: 0, k: 0.4 };
  const ro = new ResizeObserver((e) => { const r = e[0].contentRect; if (!r.width || !r.height) return; W = r.width; H = r.height; px = Math.min(2, globalThis.devicePixelRatio || 1); cv.width = Math.round(W * px); cv.height = Math.round(H * px); last = -1e9; }); ro.observe(box);

  function render(me, rivals, dt) {
    const T = road.T, up = upAt(T, me.s), pts = roadAhead(road, me.s), at = (x, z) => toMap(up, me, x, z);
    // the whole stretch stays inside: the map slides sideways and zooms a little, slowly
    let x0 = 0, x1 = 0, y0 = 0, y1 = 60; for (const p of pts) { Object.assign(p, at(p.x, p.z)); x0 = Math.min(x0, p.u); x1 = Math.max(x1, p.u); y0 = Math.min(y0, p.v); y1 = Math.max(y1, p.v); }
    const z = Math.max(1, Math.min(1.5, H / 130)), pad = 12 * z, foot = Math.max(20, H * 0.14), k = Math.max(0.2, Math.min(0.62, (W - 2 * pad) / (x1 - x0 + 1), (H - 2 * pad) / (y1 - y0), (H - foot - pad) / y1)), f = seenS == null || Math.abs(me.s - seenS) > 40 ? 1 : 1 - Math.exp(-dt * 3); seenS = me.s;
    cam.x += ((x0 + x1) / 2 - cam.x) * f; cam.k += (k - cam.k) * f; cam.low = (cam.low ?? foot) + (Math.max(foot, pad - y0 * k) - (cam.low ?? foot)) * f; const half = (W / 2 - 11) / cam.k; cam.x = Math.max(-half, Math.min(half, cam.x));
    const X = (u) => W / 2 + (u - cam.x) * cam.k, Y = (v) => H - cam.low - v * cam.k, end = pts.length - 1;
    g.setTransform(px, 0, 0, px, 0, 0); g.clearRect(0, 0, W, H); g.lineJoin = "round"; g.lineCap = "round";
    const run = (a, b) => { g.beginPath(); g.moveTo(X(pts[a].u), Y(pts[a].v)); for (let i = a + 1; i <= b; i++) g.lineTo(X(pts[i].u), Y(pts[i].v)); g.stroke(); };
    const fade = (i) => { const left = me.s + AHEAD - pts[i].s; return left > 60 ? 1 : 0.3 + 0.7 * Math.max(0, left) / 60; };
    // a mark across the road: x runs across, y along it
    const across = (s, shape) => { const p = T.at(s), q = T.at(s + 2), a = at(p.x, p.z), b = at(q.x, q.z), l = Math.hypot(b.u - a.u, b.v - a.v) || 1, e = (b.u - a.u) / l, h = (b.v - a.v) / l; g.save(); g.transform(h, e, e, -h, X(a.u), Y(a.v)); g.scale(z, z); shape(); g.restore(); };
    if (end > 0) {
      g.strokeStyle = "rgba(6,16,26,.7)"; g.lineWidth = 9 * z; run(0, end);
      // the far end first, so where two parts come close the near one lies on top
      for (let b = end; b > 0;) { const c = pts[b].bend, q = fade(b); let a = b - 1; while (a > 0 && pts[a].bend === c && (q === 1 || b - a < 3)) a--; g.globalAlpha = q; g.lineCap = q < 1 ? "butt" : "round"; g.strokeStyle = LINE[c]; g.lineWidth = WIDE[c] * z; run(a, b); b = a; } g.globalAlpha = 1; g.lineCap = "round";
      for (const s of road.jumps) if (s > me.s + 4 && s < me.s + AHEAD - 30) across(s, () => { g.beginPath(); g.moveTo(-6.5, -4); g.lineTo(0, 2.5); g.lineTo(6.5, -4); g.strokeStyle = INK; g.lineWidth = 5.4; g.stroke(); g.strokeStyle = ICE; g.lineWidth = 2.4; g.stroke(); });
      if (pts[end].s >= road.end) across(road.end - 2, () => { g.fillStyle = INK; g.fillRect(-10, -4, 20, 8); g.fillStyle = CREAM; for (let i = 0; i < 6; i++) g.fillRect(-9 + i * 3, i % 2 ? 0 : -3, 3, 3); });
    }
    // rivals only on this stretch, by distance along the road: who is on the bridge above is not on the map
    rivals.forEach((r, i) => { if (r.s < me.s - BEHIND - 8 || r.s > Math.min(me.s + AHEAD, road.end)) return; const p = at(r.x, r.z); g.beginPath(); g.arc(X(p.u), Y(p.v), 4.4 * z, 0, 7); g.fillStyle = r.color ?? paint[i] ?? ICE; g.fill(); g.strokeStyle = INK; g.lineWidth = 1.6; g.stroke(); });
    const n = at(me.x + Math.sin(me.h), me.z + Math.cos(me.h)); g.save(); g.transform(n.v, n.u, n.u, -n.v, X(0), Y(0)); g.scale(z, z); g.beginPath(); g.moveTo(0, 9); g.lineTo(6.5, -7); g.lineTo(0, -3.6); g.lineTo(-6.5, -7); g.closePath(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); g.fillStyle = "#fff"; g.fill(); g.restore();
  }

  return {
    box,
    /** A new track or another end (the finish, or the line of the qualifying lap). */
    set(T, end = T.finish) { road = readRoad(T, end); seenS = null; last = -1e9; },
    /** The colours of the rivals' dots, in the order of the rivals. */
    colors(list) { paint = list; },
    /** Every frame: me = the car (s, x, z, h), rivals = [{ s, x, z }]. Draws at most 30 times a second and says whether it did. */
    draw(me, rivals = [], now = performance.now()) { if (!on || !road || !W || now - last < 1000 / HZ - 1) return false; const dt = Math.min(0.2, (now - last) / 1000); last = now; render(me, rivals, dt); return true; },
    show(v) { if (v === on) return; on = v; box.style.display = v ? "" : "none"; seenS = null; last = -1e9; },
    destroy() { ro.disconnect(); box.remove(); road = null; },
  };
}

export const CSS = `
.mm{position:absolute;left:var(--sl);bottom:var(--sb);width:clamp(118px,23vmin,190px);height:clamp(124px,25vmin,206px);background:rgba(8,20,30,.6);border-radius:4px;overflow:hidden;pointer-events:none;contain:strict}
.mm canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.touch .mm{left:calc(var(--sl) + var(--pd,66px) + 8px);width:min(116px,calc(100vw - var(--sl) - var(--sr) - 2*var(--pd,66px) - 86px));height:124px}
`;
