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
