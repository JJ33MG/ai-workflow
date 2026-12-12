// The map fragment (M): a torn piece of parchment with the island, the camp, your position and heading, the track you
// sailed and the places you have seen. North (-z in the world) is up. Drawn on a 2D canvas each frame while it is open.
let islandRaster = null;

// d: { tr, isle: {x, z, yaw}, landAt(lx, lz), half, pos: {x, z, h}, trail: [[x,z]], campL: island-local {x,z}, pois: [{kind, x, z}], t }
export function drawMap(cv, d) {
  const g = cv.getContext("2d"), W = cv.width, H = cv.height;
  // world window: from a bit east of the start to past the island
  const minX = d.isle.x - 160, maxX = 170, minZ = Math.min(d.isle.z, 0) - 230, maxZ = Math.max(d.isle.z, 0) + 170;
  const sc = Math.min((W - 60) / (maxX - minX), (H - 70) / (maxZ - minZ));
  const ox = (W - (maxX - minX) * sc) / 2, oz = (H - (maxZ - minZ) * sc) / 2 + 8;
  const mx = (x) => ox + (x - minX) * sc, mz = (z) => oz + (z - minZ) * sc;
  g.clearRect(0, 0, W, H);
  // torn parchment
  g.save();
  g.beginPath();
  const edge = (i, n) => 10 + 7 * Math.abs(Math.sin(i * 12.9898 + n * 3.1));
  const N = 22;
  for (let i = 0; i <= N; i++) g.lineTo(edge(i, 1) + (W - 20) * (i / N), edge(i, 2));
  for (let i = 0; i <= N; i++) g.lineTo(W - edge(i, 3), edge(i, 4) + (H - 20) * (i / N));
  for (let i = N; i >= 0; i--) g.lineTo(edge(i, 5) + (W - 20) * (i / N), H - edge(i, 6));
  for (let i = N; i >= 0; i--) g.lineTo(edge(i, 7), edge(i, 8) + (H - 20) * (i / N));
  g.closePath();
  g.fillStyle = "#ead6aa"; g.fill();
  g.clip();
  // stains and fibres (pixel blocks, deterministic)
  for (let i = 0; i < 240; i++) {
    const r = Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1, q = Math.abs(Math.sin(i * 12.9898) * 23421.631) % 1;
    g.fillStyle = i % 3 ? "rgba(150,110,60,0.10)" : "rgba(255,250,230,0.25)";
    g.fillRect(Math.floor(r * W / 6) * 6, Math.floor(q * H / 6) * 6, 6, 6);
  }
  // sea hatching
  g.strokeStyle = "rgba(60,110,140,0.22)"; g.lineWidth = 1;
  for (let y = 30; y < H - 20; y += 18) { g.beginPath(); for (let x = 20; x < W - 20; x += 12) g.lineTo(x, y + Math.sin(x * 0.15 + y) * 2); g.stroke(); }
  // the island (rasterised once from the real island blocks)
  if (!islandRaster) {
    const n = d.half * 2, c = document.createElement("canvas"); c.width = c.height = n;
    const cg = c.getContext("2d");
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const lx = i - d.half, lz = j - d.half;
      if (!d.landAt(lx, lz)) continue;
      const inner = d.landAt(lx + 2, lz) && d.landAt(lx - 2, lz) && d.landAt(lx, lz + 2) && d.landAt(lx, lz - 2);
      cg.fillStyle = inner ? "#6da84a" : "#e8c77e"; cg.fillRect(i, j, 1, 1);
    }
    islandRaster = c;
  }
  g.save();
  g.translate(mx(d.isle.x), mz(d.isle.z)); g.rotate(-d.isle.yaw); g.scale(sc * 4, sc * 4); // drawn larger than life so you can read it
  g.imageSmoothingEnabled = false;
  g.drawImage(islandRaster, -d.half, -d.half);
  g.restore();
  // the camp: a red cross and a label
  // (the island is drawn 4x larger, so the camp is placed in the island's own drawing)
  const ca = Math.cos(-d.isle.yaw), sa = Math.sin(-d.isle.yaw), k4 = sc * 4;
  const cx = mx(d.isle.x) + (ca * d.campL.x - sa * d.campL.z) * k4, cz = mz(d.isle.z) + (sa * d.campL.x + ca * d.campL.z) * k4;
  g.strokeStyle = "#c0322e"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(cx - 6, cz - 6); g.lineTo(cx + 6, cz + 6); g.moveTo(cx + 6, cz - 6); g.lineTo(cx - 6, cz + 6); g.stroke();
  g.fillStyle = "#7a2a1a"; g.font = "800 13px Georgia, serif"; g.textAlign = "center"; g.fillText(d.tr("mapCamp"), cx, cz - 11);
  // places you have seen
  for (const p of d.pois) {
    const x = mx(p.x), z = mz(p.z);
    g.fillStyle = p.kind === "bank" ? "#e8c77e" : p.kind === "door" ? "#4aa39b" : "#8a8f94";
    g.fillRect(x - 4, z - 4, 8, 8); g.strokeStyle = "#5a3a1f"; g.lineWidth = 1; g.strokeRect(x - 4.5, z - 4.5, 9, 9);
    g.fillStyle = "#5a3a1f"; g.font = "600 italic 11px Georgia, serif"; g.fillText(d.tr(p.kind === "bank" ? "mapBank" : p.kind === "door" ? "mapDoor" : "mapWreck"), x, z + 16);
  }
  // your track: dashes
  g.fillStyle = "#7a4f29";
  d.trail.forEach(([x, z], i) => { if (i % 2 === 0) g.fillRect(mx(x) - 1.5, mz(z) - 1.5, 3, 3); });
  // you: a red arrow pointing where the raft heads
  const px = mx(d.pos.x), pz = mz(d.pos.z), a = d.pos.h;
  g.save(); g.translate(px, pz); g.rotate(-a);
  const pulse = 1 + 0.15 * Math.sin(d.t * 5);
  g.scale(pulse, pulse);
  g.fillStyle = "#e8484f"; g.strokeStyle = "#5a1010"; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(0, -11); g.lineTo(7, 8); g.lineTo(0, 4); g.lineTo(-7, 8); g.closePath(); g.fill(); g.stroke();
  g.restore();
  g.fillStyle = "#5a1010"; g.font = "700 12px system-ui"; g.fillText(d.tr("mapYou"), px, pz + 22);
  // compass rose
  const rx = W - 52, rz = 58;
  g.strokeStyle = "#5a3a1f"; g.fillStyle = "#5a3a1f"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(rx, rz - 24); g.lineTo(rx + 6, rz); g.lineTo(rx, rz + 24); g.lineTo(rx - 6, rz); g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(rx, rz - 24); g.lineTo(rx + 6, rz); g.lineTo(rx - 6, rz); g.closePath(); g.fillStyle = "#c0322e"; g.fill();
  g.fillStyle = "#5a3a1f"; g.font = "800 13px Georgia, serif"; g.fillText(d.tr("cN"), rx, rz - 29);
  g.restore();
  // title
  g.fillStyle = "#3b2a12"; g.font = "800 italic 18px Georgia, serif"; g.textAlign = "left"; g.fillText(d.tr("mapTitle"), 30, 40);
}

// Chapter 3: the island map, drawn from the live blocks (so your camp shows up), with the pool, the lagoon, your bed,
// the antenna, bags, you, and — once the antenna stands — the survivors' islets on a compressed outer ring.
// d: { tr, typeAt(x, z) -> {t, h, p} | null, half, pos: {x, z, yaw}, pool, lagoon, summit, bed, antenna, bags, fires,
//      survivors: [{x, z, name, done}], raft: {x, z, yaw} | null, north (yaw of true north in island space), title, t }
const COL3 = { sand: "#ecd08c", grass: "#7cbf4e", dirt: "#a0744b", rock: "#a3a198", clay: "#c4825a", wood: "#b9834a", stone: "#8d8b84", thatch: "#d8bf62" };
function parchment(g, W, H) {
  g.beginPath();
  const edge = (i, n) => 10 + 7 * Math.abs(Math.sin(i * 12.9898 + n * 3.1)), N = 22;
  for (let i = 0; i <= N; i++) g.lineTo(edge(i, 1) + (W - 20) * (i / N), edge(i, 2));
  for (let i = 0; i <= N; i++) g.lineTo(W - edge(i, 3), edge(i, 4) + (H - 20) * (i / N));
  for (let i = N; i >= 0; i--) g.lineTo(edge(i, 5) + (W - 20) * (i / N), H - edge(i, 6));
  for (let i = N; i >= 0; i--) g.lineTo(edge(i, 7), edge(i, 8) + (H - 20) * (i / N));
  g.closePath(); g.fillStyle = "#ead6aa"; g.fill(); g.clip();
  for (let i = 0; i < 240; i++) {
    const r = Math.abs(Math.sin(i * 78.233) * 43758.5453) % 1, q = Math.abs(Math.sin(i * 12.9898) * 23421.631) % 1;
    g.fillStyle = i % 3 ? "rgba(150,110,60,0.10)" : "rgba(255,250,230,0.25)";
    g.fillRect(Math.floor(r * W / 6) * 6, Math.floor(q * H / 6) * 6, 6, 6);
  }
}
export function drawIslandMap(cv, d) {
  const g = cv.getContext("2d"), W = cv.width, H = cv.height;
  g.clearRect(0, 0, W, H);
  g.save();
  parchment(g, W, H);
  const cx = W / 2, cz = H / 2 + 10, IN = 27, k1 = Math.min((H - 130) / 2, (W - 200) / 2) / IN; // pixels per metre on the island
  const RING = 230, k2 = (Math.min(W / 2, H / 2) - 26 - IN * k1) / (RING - IN);
  const map = (x, z) => { const r = Math.hypot(x, z); if (r <= IN) return [cx + x * k1, cz + z * k1]; const rr = IN * k1 + (Math.min(r, RING) - IN) * k2; return [cx + (x / r) * rr, cz + (z / r) * rr]; };
  // sea hatching and the shallow water
  g.strokeStyle = "rgba(60,110,140,0.22)"; g.lineWidth = 1;
  for (let y = 30; y < H - 20; y += 18) { g.beginPath(); for (let x = 20; x < W - 20; x += 12) g.lineTo(x, y + Math.sin(x * 0.15 + y) * 2); g.stroke(); }
  g.strokeStyle = "rgba(90,60,30,0.25)"; g.setLineDash([4, 6]); g.beginPath(); g.arc(cx, cz, IN * k1, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
  // the island, block by block (north = -z is up)
  for (let z = -d.half; z < d.half; z++) for (let x = -d.half; x < d.half; x++) {
    if (Math.hypot(x, z) > IN) continue;
    const c = d.typeAt(x, z); if (!c) continue;
    const top = c.h; // shade by height
    g.fillStyle = COL3[c.t] || "#ecd08c";
    const [px, pz] = map(x - 0.5, z - 0.5);
    g.fillRect(Math.floor(px), Math.floor(pz), Math.ceil(k1) + 1, Math.ceil(k1) + 1);
    if (c.p) { g.strokeStyle = "rgba(60,30,10,0.55)"; g.lineWidth = 1; g.strokeRect(Math.floor(px) + 0.5, Math.floor(pz) + 0.5, Math.ceil(k1) - 1, Math.ceil(k1) - 1); }
    void top;
  }
  // the lagoon label, the pool, the summit
  const lab = (txt, x, z, col = "#5a3a1f", font = "600 italic 12px Georgia, serif") => { g.fillStyle = col; g.font = font; g.textAlign = "center"; g.fillText(txt, x, z); };
  { const [x, z] = map(d.lagoon.x + 1, d.lagoon.z); lab(d.tr("mapLagoon"), x, z, "#2a6a8a"); }
  { const [x, z] = map(d.pool.x, d.pool.z); g.fillStyle = "#4fb4d8"; g.beginPath(); g.arc(x, z, d.pool.r * k1, 0, Math.PI * 2); g.fill(); g.strokeStyle = "#2a6a8a"; g.lineWidth = 1.5; g.stroke(); lab(d.tr("mapPool"), x + 4, z - d.pool.r * k1 - 5, "#2a6a8a"); }
  { const [x, z] = map(d.summit.x, d.summit.z); g.fillStyle = "#5a3a1f"; g.beginPath(); g.moveTo(x, z - 7); g.lineTo(x + 6, z + 4); g.lineTo(x - 6, z + 4); g.closePath(); g.fill(); lab(d.tr("mapHill"), x, z + 17); }
  for (const f of d.fires) { const [x, z] = map(f.x, f.z); g.fillStyle = "#ff8a3a"; g.fillRect(x - 3, z - 3, 6, 6); }
  if (d.bed) { const [x, z] = map(d.bed.x, d.bed.z); g.fillStyle = "#4f8fc8"; g.fillRect(x - 5, z - 4, 10, 8); g.strokeStyle = "#1f3a5a"; g.lineWidth = 1.5; g.strokeRect(x - 5, z - 4, 10, 8); lab(d.tr("mapBed"), x, z - 9, "#1f3a5a", "700 12px Georgia, serif"); }
  if (d.antenna) { const [x, z] = map(d.antenna.x, d.antenna.z); g.strokeStyle = "#c0322e"; g.lineWidth = 2; g.beginPath(); g.moveTo(x, z + 6); g.lineTo(x, z - 10); g.moveTo(x - 5, z - 6); g.lineTo(x + 5, z - 6); g.stroke(); for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(x, z - 10, i * 5 + ((d.t * 8) % 5), -2.4, -0.7); g.stroke(); } }
  for (const b of d.bags) { const [x, z] = map(b.x, b.z); g.fillStyle = "#e8484f"; g.fillRect(x - 3, z - 9, 6, 4); g.fillStyle = "#cbbd98"; g.fillRect(x - 4, z - 4, 8, 7); lab(d.tr("mapBag"), x, z + 14, "#7a2a1a"); }
  // the survivors: a red mark, a name and the distance, with a dashed line from the island
  for (const s of d.survivors) {
    const [x, z] = map(s.x, s.z), [ex, ez] = map((s.x / Math.hypot(s.x, s.z)) * IN, (s.z / Math.hypot(s.x, s.z)) * IN);
    g.strokeStyle = "rgba(192,50,46,0.6)"; g.setLineDash([5, 5]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(ex, ez); g.lineTo(x, z); g.stroke(); g.setLineDash([]);
    g.fillStyle = "#e8c77e"; g.beginPath(); g.ellipse(x, z, 13, 8, 0.3, 0, Math.PI * 2); g.fill(); g.fillStyle = "#6da84a"; g.fillRect(x - 3, z - 5, 6, 6);
    const pulse = 1 + 0.2 * Math.sin(d.t * 4);
    if (s.done) { g.strokeStyle = "#2f7d32"; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 7, z); g.lineTo(x - 2, z + 5); g.lineTo(x + 8, z - 6); g.stroke(); }
    else { g.strokeStyle = "#c0322e"; g.lineWidth = 3; g.beginPath(); g.arc(x, z, 14 * pulse, 0, Math.PI * 2); g.stroke(); }
    lab(s.name, x, z - 20, s.done ? "#2f5a20" : "#7a2a1a", "800 13px Georgia, serif");
    lab(`${Math.round(Math.hypot(s.x, s.z) / 10) * 10} m`, x, z + 26, "#5a3a1f", "600 11px system-ui");
  }
  // the raft (chapter 4): a little boat where it lies
  if (d.raft) {
    const [rx, rz] = map(d.raft.x, d.raft.z);
    g.save(); g.translate(rx, rz); g.rotate(-d.raft.yaw);
    g.fillStyle = "#b9834a"; g.fillRect(-5, -7, 10, 14); g.strokeStyle = "#5a3a1f"; g.lineWidth = 1.5; g.strokeRect(-5, -7, 10, 14);
    g.fillStyle = "#f4ecd6"; g.fillRect(-4, -4, 8, 3);
    g.restore();
    lab(d.tr("mapRaft"), rx + 16, rz + 4, "#5a3a1f", "600 italic 11px Georgia, serif");
  }
  // you
  const [px, pz] = map(d.pos.x, d.pos.z);
  g.save(); g.translate(px, pz); g.rotate(-d.pos.yaw);
  const pulse = 1 + 0.15 * Math.sin(d.t * 5); g.scale(pulse, pulse);
  g.fillStyle = "#e8484f"; g.strokeStyle = "#5a1010"; g.lineWidth = 1.5;
  g.beginPath(); g.moveTo(0, -11); g.lineTo(7, 8); g.lineTo(0, 4); g.lineTo(-7, 8); g.closePath(); g.fill(); g.stroke();
  g.restore();
  lab(d.tr("mapYou"), px, pz + 22, "#5a1010", "700 12px system-ui");
  // compass rose, turned so its needle points to true north (the island lies turned in the world)
  const rx = W - 52, rz = 62, na = d.north || 0;
  g.save(); g.translate(rx, rz); g.rotate(na);
  g.strokeStyle = "#5a3a1f"; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, -24); g.lineTo(6, 0); g.lineTo(0, 24); g.lineTo(-6, 0); g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(0, -24); g.lineTo(6, 0); g.lineTo(-6, 0); g.closePath(); g.fillStyle = "#c0322e"; g.fill();
  g.restore();
  lab(d.tr("cN"), rx + Math.sin(na) * 31, rz - Math.cos(na) * 31 + 4, "#5a3a1f", "800 13px Georgia, serif");
  g.restore();
  g.fillStyle = "#3b2a12"; g.font = "800 italic 18px Georgia, serif"; g.textAlign = "left"; g.fillText(d.title || d.tr("mapTitle3"), 30, 40);
  if (!d.survivors.length) { g.fillStyle = "#7a5a35"; g.font = "600 italic 12px Georgia, serif"; g.fillText(d.tr("mapNoSignal"), 30, 58); }
}
