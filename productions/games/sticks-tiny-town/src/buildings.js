'use strict';
// Buildings of Tiny Town, in the order they unlock. x is the base spot on a 1200-unit town (centred on wide screens).
const BUILDINGS = [
  { id: 'house', name: 'House', cost: 25, x: 345, w: 58, desc: 'Walls, a roof and a door that sticks. Finn moves in.', unlock: 'finn', rate: 0.15 },
  { id: 'garden', name: 'Garden', cost: 90, x: 462, w: 70, desc: 'Lena grows vegetables. Rob grows opinions.', rate: 0.45 },
  { id: 'workshop', name: 'Workshop', cost: 260, x: 585, w: 64, desc: 'Rob builds a wheelbarrow. Every trip carries double. Mia moves in.', unlock: 'mia', rate: 0.6 },
  { id: 'cafe', name: 'Café', cost: 700, x: 700, w: 66, desc: 'Coffee makes everyone walk faster. A cat moves in and ignores you.', unlock: 'pickle', rate: 1.4 },
  { id: 'treehouse', name: 'Treehouse', cost: 1800, x: 820, w: 50, desc: "Finn's headquarters. No grown-ups. Biscuit allowed.", rate: 2.6 },
  { id: 'tower', name: 'Ridiculous Tower', cost: 4500, x: 932, w: 40, desc: "Rob said it couldn't be done. So now there's a tower.", rate: 4, unlock: 'oma' },
];
// Every extra floor of the tower: a new room, each sillier than the last.
const ROOMS = ['disco', 'bath', 'fish', 'piano', 'jungle', 'trophy', 'bounce', 'books', 'moon', 'pizza'];
const ROOM_NAMES = { disco: 'a disco', bath: 'a bathtub with a duck', fish: 'an aquarium', piano: 'a piano nobody can play', jungle: 'an indoor jungle', trophy: "Rob's trophy room (one trophy)", bounce: 'a bouncy castle', books: 'a library of one book', moon: 'a room just for looking at the moon', pizza: 'the pizza floor' };
const floorCost = (n) => Math.round(4500 * Math.pow(1.7, n + 1));

function glowWindow(ctx, x, y, w, h, on) {
  rrect(ctx, x, y, w, h, 1, on ? '#FFE39A' : P.glass, P.ink, 1);
  if (!on) { ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.beginPath(); ctx.moveTo(x + 1, y + h - 1); ctx.lineTo(x + w * 0.55, y + 1); ctx.lineTo(x + w * 0.75, y + 1); ctx.lineTo(x + 1.8, y + h - 1); ctx.fill(); }
  line(ctx, x + w / 2, y, x + w / 2, y + h, 0.7); line(ctx, x, y + h / 2, x + w, y + h / 2, 0.7);
}

function drawTent(ctx, x, t, glow) {
  const y = GROUND;
  shadow(ctx, x, y + 1, 16);
  poly(ctx, [x - 15, y, x, y - 20, x + 15, y], '#E8A65C', P.ink, 1.2);
  poly(ctx, [x - 15, y, x - 8, y - 10.5, x - 3, y], '#D98C43', null);
  poly(ctx, [x - 4, y, x, y - 11, x + 4, y], glow ? '#FFD98A' : '#5C3C2A', P.ink, 1);
  line(ctx, x, y - 20, x - 1.5, y - 23.5, 1);
  // a little flag
  poly(ctx, [x - 1.5, y - 23.5, x + 3.5, y - 22.5, x - 1.2, y - 21], P.red, P.ink, 0.6);
}

function drawHouse(ctx, x, t, st) {
  const y = GROUND, w = 54, h = 34;
  shadow(ctx, x, y + 1, 34);
  // chimney
  rrect(ctx, x + 12, y - h - 21, 6, 12, 0.5, '#B65A45', P.ink, 1.1);
  // walls with soft stripes like the series' hallway
  rrect(ctx, x - w / 2, y - h, w, h, 1.5, P.wall, P.ink, 1.3);
  ctx.fillStyle = '#EFD9BC'; for (let i = 0; i < 6; i++) ctx.fillRect(x - w / 2 + 3 + i * 9, y - h + 1, 4, h - 2);
  // roof
  poly(ctx, [x - w / 2 - 5, y - h + 1, x, y - h - 22, x + w / 2 + 5, y - h + 1], P.roof, P.ink, 1.3);
  ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 0.8;
  for (let i = 1; i < 4; i++) { const yy = y - h + 1 - i * 5.3; const k = (yy - (y - h - 22)) / 23; ctx.beginPath(); ctx.moveTo(x - (w / 2 + 5) * k, yy); ctx.lineTo(x + (w / 2 + 5) * k, yy); ctx.stroke(); }
  if (st.snow > 0.3) poly(ctx, [x - w / 2 - 5, y - h + 1, x, y - h - 22, x + w / 2 + 5, y - h + 1, x + w / 2 - 2, y - h - 2.5, x, y - h - 19.5, x - w / 2 + 2, y - h - 2.5], P.snow, null);
  // round attic window
  circle(ctx, x, y - h - 8, 3.6, st.lights ? '#FFE39A' : P.glass, P.ink, 1);
  // door
  rrect(ctx, x - 5, y - 19, 10, 19, [4, 4, 0, 0], P.door, P.ink, 1.2);
  circle(ctx, x + 2.6, y - 9, 0.8, P.gold, P.ink, 0.5);
  if (st.doorOpen > 0) { ctx.fillStyle = st.lights ? '#FFD98A' : '#3A2A22'; ctx.fillRect(x - 4.2, y - 18.2, 8.4 * st.doorOpen, 18.2); }
  // windows
  glowWindow(ctx, x - 22, y - 26, 11, 10, st.lights);
  glowWindow(ctx, x + 11, y - 26, 11, 10, st.lights);
  // flower box
  rrect(ctx, x - 23, y - 15.5, 13, 2.6, 0.6, '#B65A45', P.ink, 0.8);
  for (const [dx, c] of [[-21, '#E86A7A'], [-17.5, '#FFD34E'], [-14, '#E86A7A']]) circle(ctx, x + dx, y - 16.6, 1.3, c, P.ink, 0.5);
  // doormat
  rrect(ctx, x - 6.5, y - 0.6, 13, 1.6, 0.5, '#C7673F', null);
}

function drawGarden(ctx, x, t, st) {
  const y = GROUND, w = 66;
  // soil rows
  rrect(ctx, x - w / 2, y - 6, w, 6.5, 1.5, P.soil2, P.ink, 1.1);
  for (let i = 0; i < 3; i++) line(ctx, x - w / 2 + 3, y - 4.6 + i * 1.9, x + w / 2 - 14, y - 4.6 + i * 1.9, 0.5, 'rgba(0,0,0,0.25)');
  // veggies
  const g = st.grow;
  for (let i = 0; i < 6; i++) {
    const vx = x - w / 2 + 6 + i * 7.5, vy = y - 5.5;
    const sway = Math.sin(t * 2 + i) * 0.4;
    if (i % 2 === 0) blob(ctx, [[vx, vy - 2.5 * g, 2.8 * g + 0.6], [vx + 1.6, vy - 1.6 * g, 2 * g + 0.4]], '#7DBE6A', 0.8, 'rgba(255,255,255,0.18)');
    else { for (const k of [-1, 0, 1]) line(ctx, vx + k * 0.6, vy, vx + k * 1.6 + sway, vy - 5 * g - 1, 0.9, '#4E9A4C'); circle(ctx, vx, vy + 0.5, 1.2, '#E9772F', P.ink, 0.5); }
  }
  // the pumpkin that keeps growing
  const pr = 3 + st.pumpkin * 6;
  blob(ctx, [[x + 16 - pr * 0.5, y - pr * 0.8, pr * 0.75], [x + 16 + pr * 0.5, y - pr * 0.8, pr * 0.75], [x + 16, y - pr * 0.85, pr * 0.85]], '#EE8A2E', 1, 'rgba(255,255,255,0.15)');
  line(ctx, x + 16, y - pr * 1.6, x + 17, y - pr * 1.6 - 2.5, 1.1, '#4E9A4C');
  // scarecrow wearing an orange cap. Looks like someone.
  const sx = x + w / 2 - 4;
  line(ctx, sx, y, sx, y - 24, 1.5, P.wood2);
  line(ctx, sx - 7, y - 17, sx + 7, y - 17, 1.4, P.wood2);
  rrect(ctx, sx - 3.2, y - 20, 6.4, 10, 2, '#5B7DB1', P.ink, 1);
  circle(ctx, sx, y - 25, 4.4, '#F3D9A0', P.ink, 1);
  ctx.beginPath(); ctx.arc(sx, y - 25.4, 4.6, Math.PI, 0); ctx.closePath(); ctx.fillStyle = P.rob; ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9; ctx.stroke();
  rrect(ctx, sx + 0.5, y - 26.6, 6.5, 1.6, 0.7, P.rob, P.ink, 0.8);
  for (const dx of [-1.6, 1.6]) { line(ctx, sx + dx - 0.6, y - 24.6, sx + dx + 0.6, y - 23.4, 0.5); line(ctx, sx + dx - 0.6, y - 23.4, sx + dx + 0.6, y - 24.6, 0.5); }
  ctx.beginPath(); ctx.moveTo(sx - 1.8, y - 21.8); ctx.quadraticCurveTo(sx, y - 21, sx + 1.8, y - 21.8); ctx.strokeStyle = P.ink; ctx.lineWidth = 0.5; ctx.stroke();
  // fence
  for (let i = 0; i <= 5; i++) { const fx = x - w / 2 - 2 + i * 3.4; rrect(ctx, fx - 0.9, y - 9, 1.8, 9, [0.9, 0.9, 0, 0], '#F6EEDD', P.ink, 0.6); }
  line(ctx, x - w / 2 - 3, y - 6.5, x - w / 2 + 15, y - 6.5, 0.8, P.ink);
  if (st.snow > 0.3) { ctx.fillStyle = P.snow; ctx.fillRect(x - w / 2, y - 6.5, w, 1.6); }
}

function drawWorkshop(ctx, x, t, st) {
  const y = GROUND, w = 46, h = 30;
  shadow(ctx, x, y + 1, 32);
  // shed
  rrect(ctx, x - w / 2, y - h, w, h, 1, '#B58A62', P.ink, 1.3);
  ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 0.7;
  for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x - w / 2 + i * 7.6, y - h + 1); ctx.lineTo(x - w / 2 + i * 7.6, y - 1); ctx.stroke(); }
  poly(ctx, [x - w / 2 - 4, y - h + 1, x + w / 2 + 4, y - h - 9, x + w / 2 + 4, y - h + 3.5, x - w / 2 - 4, y - h + 7], '#4F6D8C', P.ink, 1.3);
  if (st.snow > 0.3) poly(ctx, [x - w / 2 - 4, y - h + 1, x + w / 2 + 4, y - h - 9, x + w / 2 + 4, y - h - 7, x - w / 2 - 4, y - h + 3], P.snow, null);
  // big door, open, tools inside
  rrect(ctx, x - 14, y - 22, 20, 22, 0.8, st.lights ? '#FFD98A' : '#4A3428', P.ink, 1.1);
  line(ctx, x - 10, y - 18, x - 10, y - 12, 1, '#C7CDD6'); line(ctx, x - 5, y - 19, x - 1, y - 13, 1.2, '#C7CDD6');
  circle(ctx, x + 2.4, y - 16, 2.4, null, '#C7CDD6', 0.8);
  // sign: a cog
  circle(ctx, x + 14, y - 22, 4, '#F6EEDD', P.ink, 1);
  ctx.save(); ctx.translate(x + 14, y - 22); ctx.rotate(t * 0.4);
  for (let i = 0; i < 6; i++) { ctx.rotate(Math.PI / 3); ctx.fillStyle = P.ink; ctx.fillRect(-0.6, -3.2, 1.2, 1.4); }
  ctx.restore(); circle(ctx, x + 14, y - 22, 1.4, P.ink, null);
  // workbench + half-built birdhouse
  const bx = x + w / 2 + 9;
  rrect(ctx, bx - 8, y - 9, 16, 2.2, 0.5, P.wood, P.ink, 0.9);
  line(ctx, bx - 6.5, y - 7, bx - 6.5, y, 1.1); line(ctx, bx + 6.5, y - 7, bx + 6.5, y, 1.1);
  poly(ctx, [bx - 3, y - 9, bx - 3, y - 13, bx, y - 15.5, bx + 3, y - 13, bx + 3, y - 9], '#E8A65C', P.ink, 0.7);
  circle(ctx, bx, y - 12, 0.9, P.ink, null);
  // wheelbarrow
  const wx = x - w / 2 - 9;
  circle(ctx, wx + 4, y - 2.4, 2.4, '#555', P.ink, 0.8);
  poly(ctx, [wx - 4, y - 8, wx + 7, y - 8, wx + 5, y - 3.5, wx - 2, y - 3.5], '#5B9F57', P.ink, 0.9);
  line(ctx, wx - 4, y - 7, wx - 8, y - 4.5, 0.9);
  if (st.blocksInBarrow) cube(ctx, wx - 1, y - 8, 4);
}

function drawCafe(ctx, x, t, st) {
  const y = GROUND, w = 40, h = 28;
  shadow(ctx, x, y + 1, 36);
  rrect(ctx, x - w / 2, y - h, w, h, 1.2, '#FBE6EA', P.ink, 1.3);
  // counter window
  rrect(ctx, x - 15, y - 21, 30, 10, 1, st.lights ? '#FFE39A' : '#7A5A4A', P.ink, 1);
  rrect(ctx, x - 17, y - 11.5, 34, 2.4, 0.6, P.wood, P.ink, 0.9);
  // the barista machine and a cup with steam
  rrect(ctx, x + 6, y - 19, 6, 7.4, 0.8, '#C7CDD6', P.ink, 0.7);
  rrect(ctx, x - 7, y - 14.6, 3, 3.1, 0.5, '#fff', P.ink, 0.6);
  // striped awning with scallops
  const ay = y - h - 1;
  for (let i = 0; i < 8; i++) {
    const ax = x - w / 2 - 3 + i * ((w + 6) / 8);
    const aw = (w + 6) / 8;
    poly(ctx, [ax, ay - 6, ax + aw, ay - 6, ax + aw, ay + 2, ax, ay + 2], i % 2 ? '#fff' : '#E2557A', null);
    ctx.beginPath(); ctx.arc(ax + aw / 2, ay + 2, aw / 2, 0, Math.PI); ctx.fillStyle = i % 2 ? '#fff' : '#E2557A'; ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 0.8; ctx.stroke();
  }
  ctx.strokeStyle = P.ink; ctx.lineWidth = 1.2; ctx.strokeRect(x - w / 2 - 3, ay - 6, w + 6, 8);
  if (st.snow > 0.3) { ctx.fillStyle = P.snow; ctx.fillRect(x - w / 2 - 3, ay - 7.4, w + 6, 1.8); }
  // sign
  rrect(ctx, x - 11, ay - 15, 22, 8, 2, '#3E3350', P.ink, 1);
  ctx.fillStyle = '#FFF2D6'; ctx.font = '700 6px Fredoka, ui-rounded, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('CAFÉ', x, ay - 10.8);
  // string lights
  const lx0 = x + w / 2 + 3;
  ctx.strokeStyle = P.ink; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.moveTo(lx0, ay - 4); ctx.quadraticCurveTo(lx0 + 12, ay + 4, lx0 + 24, ay - 1); ctx.stroke();
  st.bulbs = [];
  for (let i = 0; i < 5; i++) { const k = (i + 0.5) / 5; const bx = lx0 + 24 * k, by = (1 - k) * (1 - k) * (ay - 4) + 2 * (1 - k) * k * (ay + 4) + k * k * (ay - 1) + 1.2; circle(ctx, bx, by, 1, st.lights ? '#FFE39A' : ['#E2557A', '#FFD34E', '#6FA0C8', '#7DBE6A', '#B48FD6'][i], P.ink, 0.4); st.bulbs.push([bx, by]); }
  line(ctx, lx0 + 24, ay - 1, lx0 + 24, y, 0.9);
  // table with parasol
  const tx = x + w / 2 + 14;
  line(ctx, tx, y - 8, tx, y, 1.1);
  rrect(ctx, tx - 6, y - 9, 12, 1.8, 0.8, '#fff', P.ink, 0.8);
  line(ctx, tx, y - 9, tx, y - 25, 0.7);
  ctx.beginPath(); ctx.moveTo(tx - 10, y - 21); ctx.quadraticCurveTo(tx, y - 30, tx + 10, y - 21); ctx.closePath(); ctx.fillStyle = '#FFD34E'; ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9; ctx.stroke();
  // chairs
  for (const d of [-1, 1]) { const cx = tx + d * 9; line(ctx, cx, y - 5, cx, y, 0.9); line(ctx, cx - 2, y - 5, cx + 2, y - 5, 1); line(ctx, cx + d * 2, y - 5, cx + d * 2, y - 10, 0.9); }
}

function drawTreehouse(ctx, x, t, st) {
  const y = GROUND;
  shadow(ctx, x, y + 1, 20);
  // the big old tree
  poly(ctx, [x - 5, y, x - 3, y - 58, x + 3, y - 58, x + 5.5, y], P.trunk, P.ink, 1.3);
  line(ctx, x - 2, y - 30, x - 14, y - 46, 2.2, P.trunk);
  blob(ctx, [[x - 14, y - 70, 13], [x + 6, y - 78, 16], [x + 20, y - 66, 11], [x - 4, y - 62, 12], [x + 12, y - 58, 9]], '#5B9F57', 1.3, 'rgba(255,255,255,0.12)');
  if (st.snow > 0.3) { ctx.fillStyle = P.snow; for (const [cx, cy, r] of [[-14, -70, 13], [6, -78, 16], [20, -66, 11]]) { ctx.beginPath(); ctx.ellipse(x + cx, y + cy - r * 0.6, r * 0.7, r * 0.3, 0, 0, 7); ctx.fill(); } }
  // the hut
  const hy = y - 52;
  rrect(ctx, x - 13, hy - 14, 26, 14, 0.8, '#C9955F', P.ink, 1.2);
  for (let i = 1; i < 4; i++) line(ctx, x - 13, hy - 14 + i * 3.5, x + 13, hy - 14 + i * 3.5, 0.5, 'rgba(0,0,0,0.2)');
  poly(ctx, [x - 16, hy - 13, x - 2, hy - 23, x + 16, hy - 14], '#7F5A9C', P.ink, 1.2);
  rrect(ctx, x - 16, hy - 0.5, 32, 2.6, 0.6, P.wood2, P.ink, 1);
  // window (Finn peeks out)
  rrect(ctx, x + 2, hy - 11, 8, 7, 0.6, st.lights ? '#FFE39A' : '#4A3428', P.ink, 0.9);
  if (st.peek) { circle(ctx, x + 6, hy - 6.5, 2.6, '#fff', P.ink, 0.6); circle(ctx, x + 5.6, hy - 7, 0.4, P.ink, null); circle(ctx, x + 7, hy - 7, 0.4, P.ink, null); for (const k of [-0.8, 0, 0.8]) line(ctx, x + 6 + k, hy - 9, x + 6 + k * 1.4, hy - 10.4, 0.4); }
  // sign: a stick drawing of a grown-up, crossed out
  rrect(ctx, x - 11, hy - 10, 8, 7, 0.4, '#FFF2D6', P.ink, 0.7);
  circle(ctx, x - 7, hy - 8.3, 0.9, null, P.ink, 0.4); line(ctx, x - 7, hy - 7.4, x - 7, hy - 5.4, 0.4); line(ctx, x - 10, hy - 9.5, x - 4, hy - 3.8, 0.6, P.red);
  // rope ladder
  for (const dx of [-15, -10]) line(ctx, x + dx, hy + 2, x + dx + Math.sin(t * 1.2) * 0.6, y - 1, 0.6, '#8B6A4A');
  for (let i = 0; i < 8; i++) { const ly = hy + 5 + i * 6.2; line(ctx, x - 15, ly, x - 10, ly, 0.7, '#8B6A4A'); }
  // flag
  line(ctx, x + 14, hy - 14, x + 14, hy - 28, 0.7);
  ctx.beginPath(); ctx.moveTo(x + 14, hy - 28); ctx.quadraticCurveTo(x + 18, hy - 27 + Math.sin(t * 5) * 1.2, x + 21, hy - 26); ctx.lineTo(x + 14, hy - 23.5); ctx.closePath(); ctx.fillStyle = P.finn; ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 0.6; ctx.stroke();
}

const FLOOR_COLS = ['#F4D6A8', '#BFE0D0', '#F6C7CF', '#C9D7F2', '#F2E3A4', '#D9C7EE', '#F5C8A2', '#C8E6A8'];
function towerGeom(x, floors, t, wind) {
  // floors wobble a little more the higher they go; in wind the tower sways ("this is fine")
  const out = [];
  let cx = x, cy = GROUND;
  for (let i = 0; i < floors; i++) {
    const r = seeded(i * 97 + 13);
    const w = 32 + (r() - 0.5) * 8, h = 15;
    const sway = (Math.sin(t * 1.7) * 0.15 + wind * Math.sin(t * 2.3) * 0.9) * i * i * 0.08;
    cx = x + (r() - 0.5) * 5 * Math.min(i, 3) * 0.6 + sway;
    out.push({ x: cx, y: cy, w, h, tilt: (r() - 0.5) * 0.06 + sway * 0.012, room: i === 0 ? 'door' : ROOMS[(i - 1) % ROOMS.length], col: FLOOR_COLS[i % FLOOR_COLS.length] });
    cy -= h;
  }
  return out;
}

function drawTower(ctx, x, t, st) {
  const fl = towerGeom(x, st.floors, t, st.wind);
  shadow(ctx, x, GROUND + 1, 24);
  for (const f of fl) {
    ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.tilt);
    rrect(ctx, -f.w / 2, -f.h - 0.5, f.w, f.h + 0.8, 0.8, f.col, P.ink, 1.2);
    if (f.room === 'door') {
      rrect(ctx, -4.5, -12, 9, 12, [4, 4, 0, 0], P.door, P.ink, 1); circle(ctx, 2.4, -6, 0.7, P.gold, null);
      glowWindow(ctx, -14, -11, 6, 6, st.lights); glowWindow(ctx, 8, -11, 6, 6, st.lights);
    } else drawRoom(ctx, f.room, t, st.lights);
    ctx.restore();
  }
  const top = fl[fl.length - 1];
  ctx.save(); ctx.translate(top.x, top.y - top.h); ctx.rotate(top.tilt);
  // a pointy roof, a flag and a telescope
  poly(ctx, [-top.w / 2 - 3, 0, 0, -16, top.w / 2 + 3, 0], '#7F5A9C', P.ink, 1.2);
  if (st.snow > 0.3) poly(ctx, [-6, -10, 0, -16, 6, -10], P.snow, null);
  line(ctx, 0, -16, 0, -27, 0.8);
  ctx.beginPath(); ctx.moveTo(0, -27); ctx.quadraticCurveTo(4, -26 + Math.sin(t * 6) * 1.4, 8, -25); ctx.lineTo(0, -22); ctx.closePath(); ctx.fillStyle = P.rob; ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 0.6; ctx.stroke();
  ctx.save(); ctx.translate(top.w / 2 - 4, -4); ctx.rotate(-0.6);
  rrect(ctx, -1, -9, 3, 9, 0.6, '#3E3350', P.ink, 0.6); ctx.restore();
  ctx.restore();
  st.topY = top.y - top.h; st.topX = top.x;
}

function drawRoom(ctx, room, t, lit) {
  const bg = lit ? '#FFE9B0' : '#4A4060';
  rrect(ctx, -11, -12.5, 22, 10, 1, bg, P.ink, 1);
  ctx.save(); ctx.beginPath(); ctx.rect(-11, -12.5, 22, 10); ctx.clip();
  if (room === 'disco') {
    line(ctx, 0, -12.5, 0, -10.5, 0.4); circle(ctx, 0, -9, 1.8, '#DDE3EE', P.ink, 0.5);
    for (let i = 0; i < 5; i++) { const a = t * 2 + i * 1.3; ctx.fillStyle = ['#E2557A', '#FFD34E', '#6FA0C8', '#7DBE6A', '#B48FD6'][i]; ctx.fillRect(Math.cos(a) * 8 - 0.6, -6 + Math.sin(a * 1.3) * 2.5, 1.2, 1.2); }
  } else if (room === 'bath') {
    rrect(ctx, -6, -7, 12, 4, [0, 0, 2, 2], '#fff', P.ink, 0.6); circle(ctx, 2 + Math.sin(t) * 1.5, -7.6, 1, P.finn, P.ink, 0.4);
    for (let i = 0; i < 3; i++) circle(ctx, -3 + i * 2.5, -9 - ((t * 3 + i) % 3), 0.7, 'rgba(255,255,255,0.8)', null);
  } else if (room === 'fish') {
    ctx.fillStyle = '#7FC3E8'; ctx.fillRect(-11, -12.5, 22, 10);
    for (let i = 0; i < 3; i++) { const fx = ((t * (4 + i) + i * 9) % 26) - 13; ctx.fillStyle = ['#F08028', '#FFD34E', '#E2557A'][i]; ctx.beginPath(); ctx.ellipse(fx, -9 + i * 2.4, 1.6, 0.9, 0, 0, 7); ctx.fill(); }
  } else if (room === 'piano') {
    rrect(ctx, -7, -8, 14, 5, 0.5, '#2E2A36', null); ctx.fillStyle = '#fff'; for (let i = 0; i < 6; i++) ctx.fillRect(-6.4 + i * 2.2, -5, 1.6, 1.8);
  } else if (room === 'jungle') {
    blob(ctx, [[-6, -6, 4], [0, -7, 5], [6, -5, 4]], '#4E9A4C', 0.5, null); circle(ctx, 2, -9, 1, '#E2557A', null);
  } else if (room === 'trophy') {
    poly(ctx, [-2, -10, 2, -10, 1.4, -7, -1.4, -7], P.gold, P.ink, 0.5); line(ctx, 0, -7, 0, -5, 0.7, P.gold); rrect(ctx, -2, -5, 4, 1.4, 0.3, P.gold, P.ink, 0.4);
  } else if (room === 'bounce') {
    for (let i = 0; i < 4; i++) rrect(ctx, -9 + i * 4.6, -7 - (i % 2) * 2, 4, 5 + (i % 2) * 2, 1.2, i % 2 ? '#E2557A' : '#FFD34E', P.ink, 0.4);
  } else if (room === 'books') {
    rrect(ctx, -9, -6, 18, 1, 0, P.wood2, null); rrect(ctx, -1, -9.5, 2, 3.5, 0.2, '#6FA0C8', P.ink, 0.4);
  } else if (room === 'moon') {
    circle(ctx, 0, -8, 3, '#FFF2C4', P.ink, 0.5); circle(ctx, 1.2, -8.8, 2.6, bg, null);
  } else if (room === 'pizza') {
    poly(ctx, [-5, -4, 5, -4, 0, -11], '#F6C25B', P.ink, 0.6); for (const [px, py] of [[-1.5, -6], [1.6, -5.4], [0, -8]]) circle(ctx, px, py, 0.7, '#D6463C', null);
  }
  ctx.restore();
}

// The ghost of the next building: a dashed outline so you can see where it will go.
function drawGhost(ctx, b, x, t) {
  ctx.save();
  ctx.globalAlpha = 0.35 + Math.sin(t * 2) * 0.08;
  ctx.setLineDash([2, 2]); ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9;
  const h = { house: 56, garden: 10, workshop: 39, cafe: 44, treehouse: 80, tower: 36 }[b.id] || 30;
  ctx.beginPath(); ctx.roundRect(x - b.w / 2, GROUND - h, b.w, h, 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  // a little "coming soon" stake with a block on it
  line(ctx, x, GROUND, x, GROUND - 12, 1.1, P.wood2);
  rrect(ctx, x - 6, GROUND - 18, 12, 7, 1, '#FFF2D6', P.ink, 0.9);
  cube(ctx, x - 2.4, GROUND - 12.6, 3.4);
}

// a small thumbnail for the build menu, drawn with the same code
function drawThumb(cv, id) {
  const ctx = cv.getContext('2d');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = cv.clientWidth || 56, H = cv.clientHeight || 42;
  cv.width = W * dpr; cv.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const k = { house: 0.62, garden: 0.62, workshop: 0.58, cafe: 0.52, treehouse: 0.4, tower: 0.5, floor: 0.5 }[id] || 0.6;
  ctx.save(); ctx.translate(W / 2, H - 4); ctx.scale(k, k); ctx.translate(0, -GROUND);
  const st = { snow: 0, lights: false, grow: 1, pumpkin: 0.4, floors: id === 'floor' ? 3 : 1, wind: 0, doorOpen: 0 };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const dx = id === 'workshop' ? -6 : id === 'cafe' ? -10 : 0;
  ({ house: drawHouse, garden: drawGarden, workshop: drawWorkshop, cafe: drawCafe, treehouse: drawTreehouse, tower: drawTower, floor: drawTower }[id])(ctx, dx, 0, st);
  ctx.restore();
}
