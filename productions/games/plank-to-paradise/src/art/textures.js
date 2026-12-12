// Every picture in the game, drawn in code from the style sheet (src/style.js) so nothing looks mixed.
// Each entry returns a canvas at 2x; sprites are shown at scale 0.5 in world units.
import { C, OUTLINE } from "../style.js";
import { canvas, body, gloss, line, drop, shade, rrect, circle, ellipse, poly } from "./draw.js";

const TAU = Math.PI * 2;
function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

// ---------- raft ----------
function plankBoard(g, x, y, w, h, fill, r) {
  body(g, rrect(x, y, w, h, 7), fill);
  g.save(); g.strokeStyle = shade(fill, -0.28); g.lineWidth = 2;
  for (let i = 0; i < 2; i++) {
    const gx = x + w * (0.3 + 0.4 * i) + (r() - 0.5) * 4;
    g.beginPath(); g.moveTo(gx, y + 10); g.bezierCurveTo(gx + 4, y + h * 0.35, gx - 4, y + h * 0.65, gx + 1, y + h - 12); g.stroke();
  }
  g.restore();
  gloss(g, x + 8, y + 10, x + 8, y + 30, 4, 0.45);
}
function tile() {
  // One deck tile: three boards joined by thin seams, lashed with two rope bands, one outline around the tile.
  const [c, g] = canvas(128, 128); const r = rng(7);
  const deck = rrect(4, 4, 120, 120, 10);
  body(g, deck, C.wood, { line: 0 });
  const fills = [C.wood, shade(C.wood, 0.07), shade(C.wood, -0.04)];
  for (let i = 0; i < 3; i++) {
    const x = 4 + i * 40;
    g.save(); deck(g); g.clip(); g.fillStyle = fills[i]; g.fillRect(x + 2, 4, 36, 116);
    g.fillStyle = shade(fills[i], -0.16); g.fillRect(x + 34, 4, 4, 120);
    g.strokeStyle = shade(fills[i], -0.24); g.lineWidth = 2;
    for (let k = 0; k < 1; k++) { const gx = x + 17 + (r() - 0.5) * 6; g.beginPath(); g.moveTo(gx, 12); g.bezierCurveTo(gx + 3, 40, gx - 3, 80, gx + 1, 116); g.stroke(); }
    g.restore();
    gloss(g, x + 8, 12, x + 8, 30, 3, 0.45);
  }
  for (const x of [42, 82]) line(g, [[x, 6], [x, 122]], "rgba(31,42,55,0.75)", 3);
  for (const y of [24, 92]) {
    body(g, rrect(3, y, 122, 11, 5), C.rope, { rim: 3, line: 3 });
    g.save(); g.strokeStyle = shade(C.rope, -0.3); g.lineWidth = 2;
    for (let x = 9; x < 124; x += 8) { g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x - 5, y + 9); g.stroke(); }
    g.restore();
  }
  deck(g); g.lineWidth = 5; g.strokeStyle = OUTLINE; g.stroke();
  return c;
}
function crack() {
  const [c, g] = canvas(128, 128);
  line(g, [[30, 10], [44, 40], [36, 62], [52, 90], [46, 118]], "rgba(31,42,55,0.85)", 4);
  line(g, [[44, 40], [70, 50], [84, 44]], "rgba(31,42,55,0.85)", 3);
  line(g, [[52, 90], [80, 84], [96, 100]], "rgba(31,42,55,0.85)", 3);
  return c;
}
function foam() {
  const [c, g] = canvas(176, 176);
  g.fillStyle = "rgba(233,247,244,0.55)"; g.beginPath(); g.roundRect(8, 8, 160, 160, 34); g.fill();
  g.fillStyle = "rgba(233,247,244,0.35)"; g.beginPath(); g.roundRect(0, 0, 176, 176, 44); g.fill();
  return c;
}
function ghost(ok) {
  const [c, g] = canvas(128, 128);
  g.fillStyle = ok ? "rgba(120,220,120,0.28)" : "rgba(230,80,70,0.28)";
  g.strokeStyle = ok ? "rgba(235,255,235,0.95)" : "rgba(255,225,220,0.95)";
  g.lineWidth = 5; g.setLineDash([14, 10]);
  g.beginPath(); g.roundRect(6, 6, 116, 116, 14); g.fill(); g.stroke();
  return c;
}

// ---------- water ----------
function wrap(g, size, fn) { for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) { g.save(); g.translate(dx, dy); fn(); g.restore(); } }
function water() {
  const S = 512; const [c, g] = canvas(S, S); const r = rng(42);
  g.fillStyle = C.sea; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 22; i++) {
    const x = r() * S, y = r() * S, rx = 26 + r() * 60, ry = 10 + r() * 18, a = 0.12 + r() * 0.16;
    wrap(g, S, () => { g.fillStyle = `rgba(29,111,143,${a})`; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fill(); });
  }
  for (let i = 0; i < 40; i++) {
    const x = r() * S, y = r() * S, w = 12 + r() * 26, a = 0.45 + r() * 0.35;
    wrap(g, S, () => {
      g.strokeStyle = `rgba(79,180,200,${a})`; g.lineWidth = 3 + r() * 2; g.lineCap = "round";
      g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - 6 - w * 0.12, x + w, y); g.stroke();
    });
  }
  return c;
}
function sparkle() {
  const S = 256; const [c, g] = canvas(S, S); const r = rng(9);
  for (let i = 0; i < 10; i++) {
    const x = r() * S, y = r() * S, w = 8 + r() * 12;
    wrap(g, S, () => {
      g.strokeStyle = "rgba(240,252,250,0.75)"; g.lineWidth = 3; g.lineCap = "round";
      g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - 6, x + w, y); g.stroke();
    });
  }
  return c;
}

// ---------- debris and items ----------
function plank() { const [c, g] = canvas(124, 48); drop(g, 64, 30, 56, 14); plankBoard(g, 8, 8, 108, 30, C.wood, rng(3)); return c; }
function plastic() {
  const [c, g] = canvas(80, 64); drop(g, 42, 38, 32, 14);
  body(g, rrect(12, 14, 48, 34, 14), C.plasticRed);
  body(g, rrect(22, 14, 16, 34, 2), C.plasticWhite, { rim: 3, line: 3 });
  body(g, rrect(58, 22, 14, 18, 4), C.plasticWhite, { rim: 3 });
  gloss(g, 18, 20, 30, 18, 4); return c;
}
function leaf() {
  const [c, g] = canvas(120, 80); drop(g, 62, 46, 50, 16);
  const shape = (g2) => {
    g2.beginPath(); g2.moveTo(8, 44);
    for (let i = 0; i <= 8; i++) { const x = 14 + i * 12; g2.lineTo(x, 22 + Math.abs(i - 4) * 4); g2.lineTo(x + 6, 32 + Math.abs(i - 4) * 2); }
    g2.lineTo(112, 42);
    for (let i = 8; i >= 0; i--) { const x = 14 + i * 12; g2.lineTo(x + 6, 54 - Math.abs(i - 4) * 2); g2.lineTo(x, 64 - Math.abs(i - 4) * 4); }
    g2.closePath();
  };
  body(g, shape, C.leaf);
  line(g, [[8, 44], [112, 42]], C.leafDark, 4);
  for (let i = 1; i < 8; i++) { const x = 14 + i * 12; line(g, [[x + 2, 43], [x + 8, 30]], C.leafDark, 2); line(g, [[x + 2, 43], [x + 8, 56]], C.leafDark, 2); }
  line(g, [[8, 44], [8 - 6, 46]], C.woodDark, 4); return c;
}
function scrap() {
  const [c, g] = canvas(96, 80); drop(g, 50, 50, 38, 16);
  const pts = [[12, 16], [52, 8], [84, 18], [80, 48], [86, 64], [40, 70], [14, 58], [20, 38]];
  body(g, poly(pts), C.metal);
  g.save(); poly(pts)(g); g.clip(); g.fillStyle = C.red; g.fillRect(0, 40, 96, 10); g.restore();
  poly(pts)(g); g.lineWidth = 5; g.strokeStyle = OUTLINE; g.stroke();
  for (let i = 0; i < 4; i++) { g.fillStyle = C.metalDark; g.beginPath(); g.arc(26 + i * 15, 26, 3, 0, TAU); g.fill(); }
  gloss(g, 22, 18, 44, 14); return c;
}
function coconut() {
  const [c, g] = canvas(64, 64); drop(g, 34, 40, 24, 12);
  body(g, circle(30, 30, 22), C.coconut);
  g.save(); g.strokeStyle = C.coconutDark; g.lineWidth = 2;
  for (let i = 0; i < 6; i++) { const a = i * 1.05; g.beginPath(); g.moveTo(30 + Math.cos(a) * 8, 30 + Math.sin(a) * 8); g.lineTo(30 + Math.cos(a) * 18, 30 + Math.sin(a) * 18); g.stroke(); }
  g.restore();
  for (const [x, y] of [[26, 24], [35, 24], [30, 32]]) { g.fillStyle = C.coconutDark; g.beginPath(); g.arc(x, y, 3.5, 0, TAU); g.fill(); }
  gloss(g, 16, 22, 20, 14, 4); return c;
}
function bottle() {
  const [c, g] = canvas(84, 52); drop(g, 44, 34, 34, 12);
  body(g, rrect(10, 12, 50, 28, 11), C.blue);
  g.save(); rrect(10, 12, 50, 28, 11)(g); g.clip(); g.fillStyle = "rgba(255,255,255,0.35)"; g.fillRect(10, 12, 50, 9); g.restore();
  rrect(10, 12, 50, 28, 11)(g); g.lineWidth = 5; g.strokeStyle = OUTLINE; g.stroke();
  body(g, rrect(58, 18, 10, 16, 3), C.blue, { rim: 2 });
  body(g, rrect(66, 17, 10, 18, 3), C.plasticWhite, { rim: 2 });
  body(g, rrect(24, 12, 14, 28, 1), C.plasticWhite, { rim: 2, line: 3 }); return c;
}
function barrel() {
  const [c, g] = canvas(108, 76); drop(g, 56, 48, 46, 16);
  body(g, rrect(10, 10, 88, 54, 18), C.orange);
  for (const x of [30, 54, 78]) line(g, [[x, 12], [x, 62]], shade(C.orange, -0.35), 4);
  body(g, ellipse(14, 37, 8, 24), shade(C.orange, -0.1), { rim: 2, line: 4 });
  gloss(g, 22, 18, 46, 18, 5); return c;
}
function crate() {
  const [c, g] = canvas(96, 96); drop(g, 52, 56, 42, 22);
  body(g, rrect(10, 10, 76, 76, 6), C.wood);
  g.save(); g.strokeStyle = shade(C.wood, -0.3); g.lineWidth = 3;
  for (const y of [30, 48, 66]) { g.beginPath(); g.moveTo(14, y); g.lineTo(82, y); g.stroke(); }
  g.restore();
  body(g, poly([[16, 22], [24, 14], [80, 72], [72, 80]]), C.woodLight, { rim: 3, line: 4 });
  rrect(10, 10, 76, 76, 6)(g); g.lineWidth = 5; g.strokeStyle = OUTLINE; g.stroke();
  for (const [x, y] of [[18, 18], [78, 18], [18, 78], [78, 78]]) { g.fillStyle = OUTLINE; g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); }
  return c;
}
function rope() {
  const [c, g] = canvas(72, 72);
  const ring = (r) => { g.save(); g.lineWidth = 15; g.strokeStyle = OUTLINE; g.beginPath(); g.arc(36, 36, r, 0, TAU); g.stroke(); g.lineWidth = 8; g.strokeStyle = C.rope; g.stroke(); g.restore(); };
  ring(24); ring(12);
  g.save(); g.strokeStyle = shade(C.rope, -0.3); g.lineWidth = 2;
  for (let i = 0; i < 14; i++) { const a = i * TAU / 14; g.beginPath(); g.moveTo(36 + Math.cos(a) * 21, 36 + Math.sin(a) * 21); g.lineTo(36 + Math.cos(a + 0.2) * 27, 36 + Math.sin(a + 0.2) * 27); g.stroke(); }
  g.restore();
  g.save(); g.lineWidth = 15; g.strokeStyle = OUTLINE; g.beginPath(); g.moveTo(50, 54); g.quadraticCurveTo(62, 66, 66, 52); g.stroke(); g.lineWidth = 8; g.strokeStyle = C.rope; g.stroke(); g.restore();
  return c;
}
function fishShape(cooked) {
  const [c, g] = canvas(100, 56); drop(g, 52, 36, 40, 12);
  const col = cooked ? C.cooked : C.fish;
  body(g, poly([[6, 10], [24, 28], [6, 46]]), shade(col, -0.1), { rim: 3 });
  body(g, ellipse(54, 28, 34, 18), col);
  g.save(); ellipse(54, 28, 34, 18)(g); g.clip(); g.fillStyle = cooked ? shade(C.cooked, 0.25) : C.fishBelly; g.fillRect(20, 31, 70, 20); g.restore();
  ellipse(54, 28, 34, 18)(g); g.lineWidth = 5; g.strokeStyle = OUTLINE; g.stroke();
  if (cooked) for (const x of [40, 54, 68]) line(g, [[x - 5, 14], [x + 5, 42]], shade(C.cooked, -0.5), 4);
  g.fillStyle = OUTLINE; g.beginPath(); g.arc(74, 24, 3.5, 0, TAU); g.fill();
  line(g, [[64, 14], [62, 40]], shade(col, -0.35), 2);
  gloss(g, 40, 16, 56, 13); return c;
}
function hook() {
  const [c, g] = canvas(44, 52);
  const p = (g2) => { g2.beginPath(); g2.moveTo(22, 8); g2.lineTo(22, 34); g2.arc(14, 34, 8, 0, Math.PI); g2.lineTo(6, 26); };
  g.save(); g.lineWidth = 11; g.strokeStyle = OUTLINE; p(g); g.stroke(); g.lineWidth = 5; g.strokeStyle = C.metal; p(g); g.stroke(); g.restore();
  body(g, circle(22, 8, 6), C.metal, { rim: 2, line: 4 });
  line(g, [[3, 24], [9, 26]], OUTLINE, 5);
  return c;
}
function spear() {
  const [c, g] = canvas(100, 100);
  g.save(); g.translate(50, 50); g.rotate(-Math.PI / 4);
  body(g, rrect(-44, -5, 72, 10, 4), C.woodDark, { rim: 3 });
  body(g, poly([[26, -10], [46, 0], [26, 10]]), C.metal, { rim: 3 });
  body(g, rrect(16, -7, 12, 14, 3), C.rope, { rim: 2, line: 4 });
  g.restore(); return c;
}
function rod() {
  const [c, g] = canvas(100, 100);
  g.save(); g.lineWidth = 11; g.strokeStyle = OUTLINE; g.beginPath(); g.moveTo(14, 88); g.quadraticCurveTo(40, 30, 86, 14); g.stroke();
  g.lineWidth = 5; g.strokeStyle = C.woodDark; g.stroke(); g.restore();
  line(g, [[86, 14], [84, 62]], "rgba(255,255,255,0.9)", 2);
  body(g, circle(84, 66, 7), C.red, { rim: 2, line: 4 });
  body(g, circle(28, 70, 8), C.metalDark, { rim: 2, line: 4 });
  return c;
}
function bobber() { const [c, g] = canvas(32, 32); body(g, circle(16, 16, 10), C.plasticWhite, { rim: 2, line: 4 }); g.save(); circle(16, 16, 10)(g); g.clip(); g.fillStyle = C.red; g.fillRect(0, 0, 32, 16); g.restore(); circle(16, 16, 10)(g); g.lineWidth = 4; g.strokeStyle = OUTLINE; g.stroke(); return c; }

// ---------- objects on the raft (128 = one tile) ----------
function grill(on) {
  const [c, g] = canvas(128, 128);
  for (const [x, y] of [[26, 26], [102, 26], [26, 102], [102, 102]]) body(g, circle(x, y, 8), C.metalDark, { rim: 2, line: 4 });
  body(g, rrect(20, 24, 88, 80, 16), C.metalDark);
  g.fillStyle = on ? "#f0702e" : "#3a3f48"; g.beginPath(); g.roundRect(32, 36, 64, 56, 10); g.fill();
  if (on) { g.fillStyle = "#ffc24a"; for (const [x, y] of [[48, 52], [70, 70], [80, 48], [54, 78]]) { g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill(); } }
  g.save(); g.strokeStyle = C.metal; g.lineWidth = 4; for (let x = 40; x <= 88; x += 12) { g.beginPath(); g.moveTo(x, 36); g.lineTo(x, 92); g.stroke(); } g.restore();
  rrect(32, 36, 64, 56, 10)(g); g.lineWidth = 3; g.strokeStyle = OUTLINE; g.stroke();
  gloss(g, 28, 34, 28, 60); return c;
}
function catcher() {
  const [c, g] = canvas(128, 128);
  body(g, poly([[16, 16], [112, 16], [112, 112], [16, 112]]), C.cloth);
  g.save(); g.strokeStyle = shade(C.cloth, -0.25); g.lineWidth = 3;
  for (const [x, y] of [[16, 16], [112, 16], [112, 112], [16, 112]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(64 + (x - 64) * 0.35, 64 + (y - 64) * 0.35); g.stroke(); }
  g.restore();
  body(g, circle(64, 64, 26), shade(C.cloth, -0.12), { rim: 3, line: 4 });
  for (const [x, y] of [[16, 16], [112, 16], [112, 112], [16, 112]]) body(g, circle(x, y, 9), C.woodDark, { rim: 2, line: 4 });
  return c;
}
function catcherWater() { const [c, g] = canvas(64, 64); g.fillStyle = C.blue; g.beginPath(); g.arc(32, 32, 22, 0, TAU); g.fill(); gloss(g, 22, 22, 30, 18, 4, 0.7); return c; }
function chest() {
  const [c, g] = canvas(128, 128); drop(g, 68, 100, 50, 12);
  body(g, rrect(16, 26, 96, 74, 10), C.woodDark);
  body(g, rrect(16, 26, 96, 46, 10), C.wood);
  for (const x of [34, 94]) body(g, rrect(x - 5, 26, 10, 74, 2), C.metalDark, { rim: 2, line: 3 });
  body(g, rrect(56, 62, 16, 18, 4), C.yellow, { rim: 2, line: 4 });
  gloss(g, 24, 34, 50, 34); return c;
}
function bed() {
  const [c, g] = canvas(128, 128);
  body(g, rrect(14, 10, 100, 108, 12), C.woodDark);
  body(g, rrect(22, 18, 84, 92, 8), C.leaf, { rim: 4 });
  g.save(); g.strokeStyle = C.leafDark; g.lineWidth = 2; for (let y = 26; y < 106; y += 10) { g.beginPath(); g.moveTo(26, y); g.lineTo(102, y); g.stroke(); } g.restore();
  body(g, rrect(30, 22, 68, 22, 10), C.cloth, { rim: 3, line: 4 });
  body(g, rrect(20, 58, 88, 54, 10), C.shirtA, { rim: 4 });
  line(g, [[22, 70], [106, 70]], shade(C.shirtA, 0.35), 4);
  return c;
}
function sail() {
  const [c, g] = canvas(176, 176);
  drop(g, 104, 110, 60, 24);
  body(g, rrect(76, 40, 12, 112, 5), C.woodDark, { rim: 3 });
  const cloth = (g2) => { g2.beginPath(); g2.moveTo(88, 22); g2.quadraticCurveTo(150, 58, 158, 132); g2.lineTo(90, 138); g2.closePath(); };
  body(g, cloth, C.sailCloth);
  g.save(); cloth(g); g.clip(); g.fillStyle = C.red; g.beginPath(); g.moveTo(88, 96); g.quadraticCurveTo(140, 96, 160, 108); g.lineTo(160, 120); g.quadraticCurveTo(140, 110, 88, 112); g.fill(); g.restore();
  cloth(g); g.lineWidth = 5; g.strokeStyle = OUTLINE; g.stroke();
  body(g, rrect(80, 134, 84, 9, 4), C.woodDark, { rim: 2, line: 4 });
  body(g, circle(82, 140, 10), C.wood, { rim: 2, line: 4 });
  gloss(g, 98, 34, 120, 52, 4); return c;
}
function backpack() {
  const [c, g] = canvas(96, 96);
  g.save(); g.lineWidth = 16; g.strokeStyle = OUTLINE; g.beginPath(); g.arc(48, 52, 34, 0, TAU); g.stroke();
  g.lineWidth = 9; g.strokeStyle = C.plasticWhite; g.stroke();
  g.strokeStyle = C.red; for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(48, 52, 34, i * TAU / 4, i * TAU / 4 + 0.6); g.stroke(); }
  g.restore();
  body(g, rrect(28, 26, 40, 50, 12), C.orange);
  body(g, rrect(28, 26, 40, 22, 10), shade(C.orange, -0.08), { rim: 3, line: 4 });
  body(g, rrect(44, 42, 8, 10, 2), C.yellow, { rim: 1, line: 3 });
  body(g, rrect(34, 56, 28, 14, 5), shade(C.orange, 0.15), { rim: 2, line: 3 });
  return c;
}

// ---------- characters and animals ----------
const LOOK = { man: { skin: C.skinA, hair: C.hairA, shirt: C.shirtA }, woman: { skin: C.skinB, hair: C.hairB, shirt: C.shirtB } };
function person(who, frame) {
  const [c, g] = canvas(112, 112); const L = LOOK[who];
  drop(g, 58, 62, 30, 34);
  const sw = [[0, 0], [8, -6], [-8, 6]][frame];
  body(g, circle(66 + sw[0], 26, 10), L.skin, { rim: 2, line: 4 });
  body(g, circle(66 + sw[1], 86, 10), L.skin, { rim: 2, line: 4 });
  body(g, ellipse(54, 56, 20, 32), L.shirt);
  if (who === "woman") body(g, ellipse(30, 56, 10, 8), L.hair, { rim: 2, line: 4 });
  body(g, circle(58, 56, 18), L.skin, { rim: 3 });
  const hair = (g2) => { g2.beginPath(); g2.arc(58, 56, 18, Math.PI * 0.42, Math.PI * 1.58); g2.quadraticCurveTo(who === "man" ? 66 : 62, 56, 58 + 18 * Math.cos(Math.PI * 0.42), 56 + 18 * Math.sin(Math.PI * 0.42)); g2.closePath(); };
  body(g, hair, L.hair, { rim: 3, line: 0 });
  circle(58, 56, 18)(g); g.lineWidth = 5; g.strokeStyle = OUTLINE; g.stroke();
  body(g, circle(77, 56, 4), L.skin, { rim: 1, line: 3 });
  gloss(g, 48, 46, 52, 42, 3, 0.5);
  return c;
}
function sharkTex() {
  const [c, g] = canvas(260, 120);
  const bodyP = (g2) => { g2.beginPath(); g2.moveTo(40, 60); g2.bezierCurveTo(80, 28, 180, 24, 248, 58); g2.bezierCurveTo(186, 96, 84, 92, 40, 60); g2.closePath(); };
  body(g, poly([[44, 60], [8, 24], [20, 60], [8, 96]]), shade(C.shark, -0.08));
  body(g, poly([[150, 76], [118, 112], [176, 80]]), shade(C.shark, -0.1), { rim: 3 });
  body(g, poly([[150, 44], [118, 8], [176, 40]]), shade(C.shark, -0.1), { rim: 3 });
  body(g, bodyP, C.shark);
  line(g, [[96, 60], [200, 58]], shade(C.shark, -0.3), 5);
  for (const y of [42, 76]) { g.fillStyle = OUTLINE; g.beginPath(); g.arc(222, y < 60 ? 49 : 67, 4, 0, TAU); g.fill(); }
  gloss(g, 110, 40, 170, 36, 4, 0.4);
  return c;
}
function fin() {
  const [c, g] = canvas(72, 64);
  g.strokeStyle = "rgba(233,247,244,0.8)"; g.lineWidth = 4;
  g.beginPath(); g.moveTo(4, 46); g.quadraticCurveTo(30, 36, 60, 50); g.stroke();
  body(g, poly([[16, 46], [44, 8], [58, 46]]), shade(C.shark, -0.12), { rim: 4 });
  return c;
}
function fishShadow() { const [c, g] = canvas(64, 28); g.fillStyle = "rgba(14,60,80,0.45)"; g.beginPath(); g.ellipse(36, 14, 20, 8, 0, 0, TAU); g.moveTo(16, 14); g.lineTo(4, 5); g.lineTo(4, 23); g.fill(); return c; }

function plane() {
  const [c, g] = canvas(360, 300);
  // tail stabiliser (left), main wing (middle), fuselage on top, cockpit at the right
  body(g, rrect(34, 96, 50, 108, 14), C.plasticWhite, { rim: 4 });
  body(g, poly([[150, 18], [204, 18], [222, 282], [168, 282]]), C.plasticWhite);
  body(g, rrect(156, 22, 46, 16, 6), C.red, { rim: 2, line: 3 });
  body(g, rrect(170, 262, 48, 16, 6), C.red, { rim: 2, line: 3 });
  for (const y of [84, 216]) { body(g, rrect(196, y - 14, 50, 28, 10), C.metal, { rim: 3 }); g.fillStyle = "rgba(220,230,240,0.6)"; g.beginPath(); g.ellipse(250, y, 7, 30, 0, 0, TAU); g.fill(); }
  body(g, ellipse(180, 150, 160, 32), C.plasticWhite);
  body(g, rrect(30, 140, 300, 9, 4), C.red, { rim: 1, line: 0 });
  for (let x = 120; x < 290; x += 22) body(g, rrect(x, 130, 12, 9, 3), C.blue, { rim: 1, line: 3 });
  body(g, ellipse(316, 150, 16, 20), C.blue, { rim: 2 });
  body(g, poly([[26, 150], [70, 142], [70, 158]]), C.red, { rim: 2, line: 4 });
  gloss(g, 90, 132, 160, 126, 5);
  return c;
}
function puff() { const [c, g] = canvas(72, 72); body(g, circle(36, 36, 26), "#b9c2cc", { rim: 5, line: 4 }); gloss(g, 22, 26, 28, 20, 4); return c; }
function dropTex() { const [c, g] = canvas(24, 24); g.fillStyle = C.foam; g.beginPath(); g.arc(12, 12, 8, 0, TAU); g.fill(); g.strokeStyle = shade(C.sea, -0.2); g.lineWidth = 3; g.stroke(); return c; }
function ring() { const [c, g] = canvas(128, 128); g.strokeStyle = "rgba(240,252,250,0.95)"; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 56, 0, TAU); g.stroke(); return c; }
function rain() { const [c, g] = canvas(8, 40); g.strokeStyle = "rgba(220,236,250,0.7)"; g.lineWidth = 3; g.beginPath(); g.moveTo(6, 2); g.lineTo(2, 38); g.stroke(); return c; }
function glow() { const [c, g] = canvas(256, 256); const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,214,160,0.8)"); gr.addColorStop(0.5, "rgba(255,190,120,0.3)"); gr.addColorStop(1, "rgba(255,170,90,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return c; }
function cloud() { const [c, g] = canvas(320, 200); const gr = g.createRadialGradient(160, 100, 10, 160, 100, 150); gr.addColorStop(0, "rgba(10,40,60,0.22)"); gr.addColorStop(1, "rgba(10,40,60,0)"); g.fillStyle = gr; g.beginPath(); g.ellipse(160, 100, 160, 100, 0, 0, TAU); g.fill(); return c; }
function palmTop(g, x, y, s) {
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.3; body(g, ellipse(x + Math.cos(a) * 18 * s, y + Math.sin(a) * 18 * s, 22 * s, 8 * s, a), i % 2 ? C.palm : C.leafDark, { rim: 2, line: 3 }); }
  body(g, circle(x, y, 6 * s), C.coconut, { rim: 1, line: 3 });
}
function island() {
  const [c, g] = canvas(640, 400);
  g.fillStyle = "rgba(233,247,244,0.6)"; g.beginPath(); g.ellipse(320, 210, 300, 170, 0, 0, TAU); g.fill();
  body(g, ellipse(320, 205, 280, 150), C.sand, { rim: 10 });
  body(g, ellipse(330, 190, 200, 100), C.leaf, { rim: 10 });
  body(g, ellipse(360, 176, 90, 50), C.leafDark, { rim: 6, line: 4 });
  palmTop(g, 230, 170, 1.4); palmTop(g, 300, 230, 1.2); palmTop(g, 430, 210, 1.5); palmTop(g, 380, 120, 1.1);
  return c;
}
function hand() {
  const [c, g] = canvas(96, 112);
  const p = (g2) => { g2.beginPath(); g2.moveTo(36, 10); g2.quadraticCurveTo(46, 4, 50, 14); g2.lineTo(52, 46); g2.quadraticCurveTo(64, 38, 70, 48); g2.quadraticCurveTo(80, 42, 84, 54); g2.quadraticCurveTo(92, 52, 92, 64); g2.lineTo(88, 88); g2.quadraticCurveTo(80, 106, 58, 106); g2.lineTo(44, 106); g2.quadraticCurveTo(28, 100, 22, 82); g2.lineTo(14, 62); g2.quadraticCurveTo(14, 52, 26, 56); g2.lineTo(34, 66); g2.closePath(); };
  body(g, p, "#ffffff", { rim: 4 });
  line(g, [[52, 46], [54, 64]], shade("#ffffff", -0.3), 3); line(g, [[70, 48], [70, 66]], shade("#ffffff", -0.3), 3);
  return c;
}
function heart() { const [c, g] = canvas(48, 48); body(g, (g2) => { g2.beginPath(); g2.moveTo(24, 40); g2.bezierCurveTo(4, 26, 6, 8, 18, 10); g2.quadraticCurveTo(22, 11, 24, 16); g2.quadraticCurveTo(26, 11, 30, 10); g2.bezierCurveTo(42, 8, 44, 26, 24, 40); g2.closePath(); }, C.red, { rim: 4 }); gloss(g, 14, 18, 16, 15, 3); return c; }
function drumstick() { const [c, g] = canvas(48, 48); body(g, ellipse(20, 20, 14, 12, -0.6), C.cooked, { rim: 4 }); body(g, rrect(28, 26, 8, 16, 4), C.plasticWhite, { rim: 2, line: 4 }); gloss(g, 12, 16, 16, 12, 3); return c; }
function droplet() { const [c, g] = canvas(48, 48); body(g, (g2) => { g2.beginPath(); g2.moveTo(24, 6); g2.quadraticCurveTo(40, 26, 36, 34); g2.arc(24, 32, 12, 0.2, Math.PI - 0.2); g2.quadraticCurveTo(8, 26, 24, 6); g2.closePath(); }, C.blue, { rim: 4 }); gloss(g, 18, 28, 18, 34, 3); return c; }

function hammer() {
  const [c, g] = canvas(64, 64);
  g.save(); g.translate(32, 32); g.rotate(-Math.PI / 4);
  body(g, rrect(-5, -6, 10, 34, 4), C.woodDark, { rim: 2, line: 4 });
  body(g, rrect(-16, -20, 32, 14, 4), C.metal, { rim: 3, line: 4 });
  g.restore(); return c;
}
function moon() { const [c, g] = canvas(48, 48); body(g, (g2) => { g2.beginPath(); g2.arc(24, 24, 16, 0.9, -0.9 + Math.PI * 2); g2.arc(32, 18, 12, -0.3 + Math.PI * 2, 1.9, true); g2.closePath(); }, C.yellow, { rim: 3 }); return c; }
function speaker(on) {
  const [c, g] = canvas(48, 48);
  body(g, poly([[8, 18], [16, 18], [26, 9], [26, 39], [16, 30], [8, 30]]), C.plasticWhite, { rim: 2, line: 4 });
  if (on) { line(g, [[32, 18], [35, 24], [32, 30]], OUTLINE, 4); line(g, [[37, 12], [42, 24], [37, 36]], OUTLINE, 4); }
  else { line(g, [[32, 17], [42, 31]], C.red, 5); line(g, [[42, 17], [32, 31]], C.red, 5); }
  return c;
}
function rainSheet() {
  const S = 256; const [c, g] = canvas(S, S); const r = rng(11);
  g.strokeStyle = "rgba(225,238,250,0.55)"; g.lineWidth = 3; g.lineCap = "round";
  for (let i = 0; i < 46; i++) { const x = r() * S, y = r() * S, l = 18 + r() * 18; wrap(g, S, () => { g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * 0.25, y + l); g.stroke(); }); }
  return c;
}

export const DRAW = {
  hammer, moon, speakerOn: () => speaker(true), speakerOff: () => speaker(false), rainSheet,
  tile, crack, foam, ghostOk: () => ghost(true), ghostBad: () => ghost(false), water, sparkle,
  plank, plastic, leaf, scrap, coconut, bottle, barrel, crate, rope,
  fish: () => fishShape(false), cookedfish: () => fishShape(true), hook, spear, rod, bobber,
  grill: () => grill(false), grillOn: () => grill(true), catcher, catcherWater, chest, bed, sail, backpack,
  man0: () => person("man", 0), man1: () => person("man", 1), man2: () => person("man", 2),
  woman0: () => person("woman", 0), woman1: () => person("woman", 1), woman2: () => person("woman", 2),
  shark: sharkTex, fin, fishShadow, plane, puff, drop: dropTex, ring, rain, glow, cloud, island, hand,
  heart, drumstick, droplet,
};

const cache = {};
export const art = (k) => (cache[k] ??= DRAW[k]());

export function makeTextures(scene) {
  for (const k of Object.keys(DRAW)) if (!scene.textures.exists(k)) scene.textures.addCanvas(k, art(k));
}

// Item icons for the DOM. `tile` and the placeables reuse their world art.
const urls = {};
export function iconURL(id) {
  if (id === "hook2" || id === "hook3") id = "hook";
  return (urls[id] ??= art(id).toDataURL());
}
