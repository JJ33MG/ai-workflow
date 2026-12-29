// "31 tabs" kit: two cut-out friends (Tom, Nina) drawn on canvas over real footage. Our own drawings.
const W = 1080, H = 1920;
const C = { ink: '#04201b', green: '#006156', gold: '#ffc64f', cream: '#fdf9f0', red: '#ff5a48', sky: '#cfeaf2' };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
const ease = (k) => { k = clamp(k); return k * k * (3 - 2 * k); };
const out = (k) => 1 - Math.pow(1 - clamp(k), 3);
const back = (k) => { k = clamp(k); const s = 1.9; return 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2); };
const seg = (t, a, b) => clamp((t - a) / (b - a));
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const mk = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const fill = (g, c) => { g.fillStyle = c; g.fill(); };
const line = (g, pts, w, c) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.lineWidth = w; g.strokeStyle = c; g.lineCap = g.lineJoin = 'round'; g.stroke(); };
const oval = (g, x, y, a, b = a, r = 0) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); };

/** two-part arm: shoulder -> elbow (bend side s) -> hand; sleeve, cuff, hand with thumb and fingers */
function arm(g, sx, sy, hx, hy, s, col, dark, skin, o = {}) {
  const L = o.len || 172, dx = hx - sx, dy = hy - sy, d = Math.min(Math.hypot(dx, dy), 2 * L - 2), a = Math.atan2(dy, dx), b = Math.acos(d / 2 / L);
  const ex = sx + Math.cos(a + s * b) * L, ey = sy + Math.sin(a + s * b) * L, fx = sx + Math.cos(a) * d, fy = sy + Math.sin(a) * d;
  const p = (w, c) => { g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(ex, ey, lerp(ex, fx, .55), lerp(ey, fy, .55)); g.lineTo(fx, fy); g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
  const an = Math.atan2(fy - ey, fx - ex);
  g.save(); g.translate(fx, fy); g.rotate(an);                                  // the hand
  g.fillStyle = skin; oval(g, 40, 0, 36, 31); g.fill();
  if (o.point) line(g, [[60, -6], [112, -8]], 20, skin);
  else for (let i = 0; i < 3; i++) line(g, [[56, -18 + i * 16], [76, -16 + i * 14]], 19, skin);
  line(g, [[34, 20 * -s], [52, 40 * -s]], 19, skin); g.restore();
  p(82, col);
  g.save(); g.globalAlpha = .22; g.beginPath(); g.moveTo(sx, sy + 26); g.quadraticCurveTo(ex, ey + 24, fx - Math.cos(an) * 14, fy + 24); g.lineWidth = 20; g.strokeStyle = dark; g.stroke(); g.restore();
  line(g, [[fx - Math.sin(an) * 34, fy + Math.cos(an) * 34], [fx + Math.sin(an) * 34, fy - Math.cos(an) * 34]], 20, dark);
}

function eye(g, x, y, o, r = 25) {
  const bl = clamp(o.blink || 0), wd = o.wide || 1;
  if (bl > .85) { line(g, [[x - r, y + 4], [x, y + 11], [x + r, y + 4]], 8, C.ink); return; }
  g.save(); oval(g, x, y, r * (wd > 1 ? 1.08 : 1), r * 1.18 * wd * (1 - bl)); g.fillStyle = '#fff'; g.fill(); g.clip();
  const lx = (o.look?.[0] || 0) * 12, ly = (o.look?.[1] || 0) * 13;
  oval(g, x + lx, y + ly, 14.5, 16); fill(g, C.ink); oval(g, x + lx + 5, y + ly - 6, 5); fill(g, '#fff');
  if (o.lid) { g.fillStyle = o.skinD; g.fillRect(x - r - 4, y - r * 1.5 - 4, 2 * r + 8, r * 1.5 + 4 - r * (1 - o.lid * 1.6)); }
  g.restore();
}

function mouth(g, x, y, m) {
  g.save(); g.translate(x, y); g.lineCap = 'round';
  const dark = '#5b1b21';
  if (m === 'smile') { g.beginPath(); g.moveTo(-36, -4); g.quadraticCurveTo(2, 34, 40, -10); g.lineWidth = 9; g.strokeStyle = C.ink; g.stroke(); }
  else if (m === 'grin') { g.beginPath(); g.moveTo(-44, -10); g.quadraticCurveTo(0, 58, 48, -14); g.closePath(); fill(g, dark); g.save(); g.clip(); g.fillStyle = '#fff'; g.fillRect(-50, -20, 100, 24); oval(g, 6, 34, 26, 15); fill(g, '#f0727c'); g.restore(); }
  else if (m === 'flat') line(g, [[-30, 2], [32, 0]], 9, C.ink);
  else if (m === 'wave') { g.beginPath(); g.moveTo(-36, 6); g.bezierCurveTo(-18, -14, -8, 20, 8, 4); g.bezierCurveTo(20, -8, 28, 12, 38, 0); g.lineWidth = 9; g.strokeStyle = C.ink; g.stroke(); }
  else if (m === 'sad') { g.beginPath(); g.moveTo(-34, 16); g.quadraticCurveTo(0, -20, 36, 14); g.lineWidth = 9; g.strokeStyle = C.ink; g.stroke(); }
  else if (m === 'o') { oval(g, 0, 8, 17, 23); fill(g, dark); oval(g, 0, 20, 11, 8); fill(g, '#f0727c'); }
  else if (m === 'shout') { rr(g, -36, -14, 74, 50, 24); fill(g, dark); g.save(); g.clip(); g.fillStyle = '#fff'; g.fillRect(-40, -16, 84, 17); oval(g, 4, 38, 26, 15); fill(g, '#f0727c'); g.restore(); }
  g.restore();
}

/** o: x,y (neck), s scale, lean, tilt, look, blink, wide, brow [left,right] (+ up), browA (+ worried), mouth, L/R hand targets, front(g), behind(g) */
function person(g, who, o) {
  const T = who === 'tom', skin = T ? '#f6c9a4' : '#c98a5e', skinD = T ? '#e2a67c' : '#a86c44', cloth = T ? '#f2a71b' : '#e8553f', dark = T ? '#b9700c' : '#a8301f', hair = T ? '#9a4a1f' : '#23171c';
  g.save(); g.translate(o.x, o.y); g.scale((o.flip ? -1 : 1) * o.s, o.s); g.rotate(o.lean || 0);
  const br = Math.sin((o.t || 0) * 2.4) * 3;
  o.behind?.(g);
  if (!T) { const w = Math.sin((o.t || 0) * 3) * 8; g.save(); g.rotate((o.tilt || 0)); g.beginPath(); g.moveTo(-112, -230); g.bezierCurveTo(-196, -70, -150 + w, 10, -128 + w, 40); g.lineTo(128 + w, 40); g.bezierCurveTo(168 + w, -20, 172, -120, 104, -240); g.closePath(); fill(g, hair); g.restore(); }
  // body
  g.beginPath(); g.moveTo(-64, 26 + br); g.bezierCurveTo(-150, 40 + br, -178, 84 + br, -186, 180); g.lineTo(-176, 640); g.lineTo(176, 640); g.lineTo(186, 180); g.bezierCurveTo(178, 84 + br, 150, 40 + br, 64, 26 + br); g.closePath(); fill(g, cloth);
  g.save(); g.clip(); g.globalAlpha = .2; g.fillStyle = dark; g.beginPath(); g.moveTo(60, 0); g.bezierCurveTo(130, 160, 90, 400, 120, 660); g.lineTo(260, 660); g.lineTo(260, 0); g.fill(); g.restore();
  if (T) { // hoodie: hood, strings, pocket
    line(g, [[-26, 86 + br], [-34, 176]], 9, C.cream); line(g, [[30, 86 + br], [26, 158]], 9, C.cream);
    g.beginPath(); g.moveTo(-108, 60 + br); g.quadraticCurveTo(0, 138 + br, 108, 58 + br); g.lineWidth = 40; g.strokeStyle = dark; g.lineCap = 'round'; g.stroke();
  } else { // open jacket over a cream tee
    g.beginPath(); g.moveTo(-56, 28 + br); g.lineTo(-34, 640); g.lineTo(64, 640); g.lineTo(56, 28 + br); g.closePath(); fill(g, C.cream);
    line(g, [[-58, 34 + br], [-44, 330], [-38, 640]], 12, dark); line(g, [[58, 34 + br], [70, 330], [68, 640]], 12, dark);
    g.beginPath(); g.moveTo(-62, 30); g.lineTo(-104, 122); g.lineTo(-54, 152); g.closePath(); fill(g, dark); g.beginPath(); g.moveTo(62, 30); g.lineTo(104, 122); g.lineTo(62, 152); g.closePath(); fill(g, dark);
  }
  rr(g, -44, -46, 88, 104, 34); fill(g, skinD);
  // head
  g.save(); g.translate(0, -26); g.rotate(o.tilt || 0); g.translate(0, br * .5);
  const hw = T ? 104 : 108, hh = T ? 252 : 226, hy = -hh - 2;
  oval(g, -hw - 2, hy + hh * .56, 24, 32); fill(g, skin); oval(g, hw + 2, hy + hh * .56, 24, 32); fill(g, skinD);
  rr(g, -hw, hy, hw * 2, hh, T ? 88 : 100); fill(g, skin);
  g.save(); g.clip(); g.globalAlpha = .35; g.fillStyle = skinD; g.beginPath(); g.moveTo(hw * .62, hy); g.quadraticCurveTo(hw * .95, hy + hh * .6, hw * .2, hy + hh + 6); g.lineTo(hw + 20, hy + hh + 6); g.lineTo(hw + 20, hy); g.fill();
  g.globalAlpha = .3; oval(g, -58, hy + hh * .68, 28, 18); fill(g, '#ff6f61'); oval(g, 62, hy + hh * .68, 26, 18); fill(g, '#ff6f61'); g.restore();
  const ey = hy + hh * (T ? .5 : .52), eo = { look: o.look, blink: o.blink, wide: o.wide, lid: o.lid, skinD: skin };
  eye(g, -44, ey, eo); eye(g, 46, ey, eo);
  if (T) { // glasses
    g.lineWidth = 9; g.strokeStyle = '#2b2f36'; oval(g, -45, ey, 43); g.stroke(); oval(g, 47, ey, 43); g.stroke(); line(g, [[-3, ey - 6], [5, ey - 6]], 9, '#2b2f36'); line(g, [[-88, ey - 4], [-108, ey - 12]], 9, '#2b2f36'); line(g, [[90, ey - 4], [106, ey - 12]], 9, '#2b2f36');
    g.save(); g.globalAlpha = o.glow ? .5 : .16; g.fillStyle = o.glow ? '#bfe6ff' : '#fff'; for (const x of [-45, 47]) { g.beginPath(); g.moveTo(x - 30, ey + 14); g.lineTo(x - 2, ey - 34); g.lineTo(x + 14, ey - 34); g.lineTo(x - 18, ey + 28); g.fill(); } g.restore();
  } else for (const [x, s] of [[-44, -1], [46, 1]]) { line(g, [[x + s * 20, ey - 16], [x + s * 36, ey - 25]], 7, C.ink); }
  // nose, brows, mouth
  g.beginPath(); if (T) { g.moveTo(6, ey + 6); g.quadraticCurveTo(46, ey + 50, 2, ey + 52); } else { g.moveTo(4, ey + 22); g.quadraticCurveTo(24, ey + 42, 0, ey + 43); } g.lineWidth = 8; g.strokeStyle = skinD; g.lineCap = 'round'; g.stroke();
  const b = o.brow || [0, 0], ba = (o.browA || 0) * 14, by = ey - (T ? 62 : 50);
  line(g, [[-74, by - b[0] * 22 + ba], [-46, by - 8 - b[0] * 24], [-18, by - b[0] * 22 - ba]], 13, hair); line(g, [[20, by - b[1] * 22 - ba], [48, by - 8 - b[1] * 24], [76, by - b[1] * 22 + ba]], 13, hair);
  mouth(g, 4, hy + hh * (T ? .83 : .8), o.mouth || 'smile');
  // hair
  if (T) { const c = [[-96, 40, 40], [-74, 2, 50], [-30, -22, 56], [24, -26, 58], [72, -4, 52], [100, 38, 40], [-104, 78, 24], [108, 78, 24], [46, 22, 34], [-44, 24, 34], [4, 18, 34]]; for (const [x, y, r] of c) { oval(g, x, hy + y + 6, r); fill(g, hair); } g.globalAlpha = .28; for (const [x, y, r] of [[-40, -30, 26], [22, -40, 28], [72, -16, 20]]) { oval(g, x, hy + y, r); fill(g, '#e08a4a'); } g.globalAlpha = 1; line(g, [[10, hy - 72], [30, hy - 108 - (o.hairUp || 0) * 40]], 16, hair); }
  else { g.beginPath(); g.moveTo(-114, hy + 126); g.bezierCurveTo(-134, hy - 20, -60, hy - 44, 6, hy - 42); g.bezierCurveTo(90, hy - 40, 132, hy + 10, 114, hy + 126); g.bezierCurveTo(100, hy + 76, 60, hy + 54, 26, hy + 40); g.bezierCurveTo(-20, hy + 66, -90, hy + 70, -114, hy + 126); g.closePath(); fill(g, hair);
    g.save(); g.globalAlpha = .3; g.beginPath(); g.moveTo(-60, hy - 6); g.quadraticCurveTo(0, hy - 34, 62, hy - 4); g.lineWidth = 12; g.strokeStyle = '#8b5a5f'; g.stroke(); g.restore();
    g.lineWidth = 8; for (const x of [-46, 50]) { rr(g, x - 42, hy - 40, 84, 50, 24); fill(g, '#2a3a4a'); g.strokeStyle = C.gold; g.stroke(); g.save(); g.globalAlpha = .4; line(g, [[x - 20, hy - 6], [x - 2, hy - 28]], 9, '#fff'); g.restore(); } line(g, [[-5, hy - 18], [9, hy - 18]], 8, C.gold);
    for (const x of [-hw - 4, hw + 4]) { oval(g, x, hy + hh * .74, 9); fill(g, C.gold); } }
  if (o.sweat) { const k = ((o.t || 0) * 1.3) % 1; g.globalAlpha = 1 - k; oval(g, 98, hy + 60 + k * 90, 9, 14); fill(g, '#8fd6f5'); g.globalAlpha = 1; }
  g.restore();
  const hand = (h, side) => h && arm(g, side * 146, 116 + br, h[0], h[1], h[2] ?? side, cloth, dark, skin, h[3] || {});
  if (!o.armsBehind) o.front?.(g);
  hand(o.L, -1); hand(o.R, 1);
  if (o.armsBehind) o.front?.(g);
  o.top?.(g);
  g.restore();
}

/** a cut-out: the drawing with a cream paper edge and a soft shadow */
const S1 = mk(), S2 = mk();
function sticker(g, draw, edge = 11) {
  const a = S1.getContext('2d'), b = S2.getContext('2d');
  a.clearRect(0, 0, W, H); a.save(); draw(a); a.restore();
  b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, W, H);
  for (let i = 0; i < 16; i++) b.drawImage(S1, Math.cos(i * Math.PI / 8) * edge, Math.sin(i * Math.PI / 8) * edge);
  b.globalCompositeOperation = 'source-in'; b.fillStyle = '#04120f'; b.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = .10; for (const [x, y] of [[8, 12], [14, 20], [20, 30]]) g.drawImage(S2, x, y); g.restore();
  b.fillStyle = C.cream; b.fillRect(0, 0, W, H);
  g.drawImage(S2, 0, 0); g.drawImage(S1, 0, 0);
}

const F = (w, z) => `${w} ${z}px Brico`, FT = (w, z) => `${w} ${z}px Fig`;
/** a browser tab/window card, x,y = centre */
function tab(g, x, y, w, h, title, o = {}) {
  g.save(); g.translate(x, y); g.rotate(o.rot || 0); g.scale(o.sc ?? 1, o.sc ?? 1);
  g.fillStyle = 'rgba(4,18,15,.28)'; rr(g, -w / 2 + 8, -h / 2 + 14, w, h, 22); g.fill();
  rr(g, -w / 2, -h / 2, w, h, 22); fill(g, '#fff'); g.save(); g.clip();
  g.fillStyle = o.bar || '#dfe5ea'; g.fillRect(-w / 2, -h / 2, w, 66);
  rr(g, -w / 2 + 16, -h / 2 + 12, Math.min(w * .74, w - 120), 70, 16); fill(g, '#fff');
  oval(g, -w / 2 + 44, -h / 2 + 40, 11); fill(g, o.dot || C.red); g.fillStyle = '#2b3138'; g.font = FT(600, 27); g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText(o.n || '', -w / 2 + 66, -h / 2 + 41);
  line(g, [[w / 2 - 44, -h / 2 + 24], [w / 2 - 26, -h / 2 + 42]], 6, '#67717c'); line(g, [[w / 2 - 26, -h / 2 + 24], [w / 2 - 44, -h / 2 + 42]], 6, '#67717c');
  g.fillStyle = '#101820'; let z = o.z || 46; g.font = F(800, z); const ls = title.split('\n'); while (ls.some((l) => g.measureText(l).width > w - 56)) g.font = F(800, --z);
  ls.forEach((l, i) => g.fillText(l, -w / 2 + 28, -h / 2 + 112 + i * z * 1.12));
  const y0 = -h / 2 + 112 + ls.length * z * 1.12; for (let i = 0; y0 + i * 34 < h / 2 - 8 && !o.bare; i++) { rr(g, -w / 2 + 28, y0 - 6 + i * 34, (w - 56) * (.95 - .3 * rnd(i + w)), 14, 7); fill(g, '#dde3e8'); }
  o.body?.(g, w, h); g.restore(); g.restore();
}
function laptop(g, x, y, s, open = 1, glow = 0) { // seen from behind; open 1..0
  g.save(); g.translate(x, y); g.scale(s, s);
  const h = 230 * open; if (open > .04) { g.beginPath(); g.moveTo(-190 + 10 * (1 - open), -h); g.lineTo(190 - 10 * (1 - open), -h); g.lineTo(204, 0); g.lineTo(-204, 0); g.closePath(); fill(g, '#c3ccd4'); g.save(); g.clip(); g.globalAlpha = .35; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-190, -h); g.lineTo(-40, -h); g.lineTo(-130, 0); g.lineTo(-204, 0); g.fill(); g.restore();
    g.save(); g.scale(1, open); oval(g, 0, -120, 30); fill(g, C.red); g.fillStyle = '#fff'; g.font = F(800, 34); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('31', 0, -118); g.restore(); }
  rr(g, -222, -8, 444, 30, 12); fill(g, '#98a4ae'); g.restore();
}
function phoneProp(g, x, y, s, rot = 0) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); rr(g, -52, -98, 104, 196, 20); fill(g, '#12201d'); rr(g, -43, -88, 86, 176, 13); fill(g, C.cream); rr(g, -34, -76, 68, 44, 8); fill(g, C.green); rr(g, -34, -24, 68, 14, 7); fill(g, '#d8d2c4'); rr(g, -34, 0, 46, 14, 7); fill(g, '#d8d2c4'); rr(g, -34, 40, 68, 28, 14); fill(g, C.gold); g.restore(); }
function car(g, x, y, s, col, o = {}) { // side view, facing right
  g.save(); g.translate(x, y); g.scale(s * (o.flip ? -1 : 1), s); g.rotate(o.rot || 0);
  o.roof?.(g);
  g.beginPath(); g.moveTo(-250, -60); g.bezierCurveTo(-250, -120, -215, -124, -190, -126); g.bezierCurveTo(-160, -236, -130, -246, -60, -248); g.lineTo(40, -248); g.bezierCurveTo(100, -244, 130, -190, 158, -130); g.bezierCurveTo(230, -124, 256, -104, 256, -50); g.lineTo(256, -10); g.lineTo(-250, -10); g.closePath(); fill(g, col);
  g.save(); g.clip(); g.globalAlpha = .16; g.fillStyle = '#000'; g.fillRect(-260, -56, 530, 60); g.restore();
  g.beginPath(); g.moveTo(-150, -134); g.bezierCurveTo(-126, -210, -112, -218, -60, -220); g.lineTo(-24, -220); g.lineTo(-24, -134); g.closePath(); fill(g, o.win || C.sky); g.beginPath(); g.moveTo(0, -220); g.lineTo(38, -220); g.bezierCurveTo(78, -218, 98, -180, 120, -134); g.lineTo(0, -134); g.closePath(); fill(g, o.win || C.sky);
  o.inside?.(g);
  line(g, [[-12, -120], [-12, -30]], 6, 'rgba(0,0,0,.25)'); line(g, [[20, -104], [52, -104]], 9, 'rgba(0,0,0,.4)'); rr(g, 226, -100, 28, 30, 10); fill(g, '#fff3c4'); rr(g, -252, -96, 20, 34, 8); fill(g, C.red);
  for (const wx of [-150, 150]) { oval(g, wx, -8, 52); fill(g, '#16211f'); g.save(); g.translate(wx, -8); g.rotate(o.spin || 0); oval(g, 0, 0, 25); fill(g, '#cfd6da'); for (let i = 0; i < 5; i++) { g.rotate(Math.PI * .4); line(g, [[0, 0], [0, -19]], 6, '#7f8b92'); } g.restore(); }
  g.restore();
}
function cow(g, x, y, s, t, moo) {
  g.save(); g.translate(x, y); g.scale(s, s); const c = Math.sin(t * 7) * 7;
  g.beginPath(); g.ellipse(210, 330, 330, 210, 0, 0, 7); fill(g, '#fffaf2'); g.save(); g.clip(); g.globalAlpha = 1; oval(g, 330, 240, 130, 90, .4); fill(g, '#5a3a2a'); oval(g, 130, 440, 90, 70); fill(g, '#5a3a2a'); g.restore();
  for (const d of [-1, 1]) { g.save(); g.scale(d, 1); g.rotate(.1 + .06 * Math.sin(t * 5 + d)); oval(g, 170, -40, 74, 34, .25); fill(g, d < 0 ? '#5a3a2a' : '#fffaf2'); oval(g, 172, -36, 44, 18, .25); fill(g, '#f3b2a6'); g.restore(); line(g, [[d * 76, -118], [d * 106, -164], [d * 92, -196]], 26, '#e9d9b0'); }
  g.beginPath(); g.moveTo(-112, -110); g.bezierCurveTo(-60, -150, 60, -150, 112, -110); g.bezierCurveTo(124, 20, 104, 100, 96, 150); g.lineTo(-96, 150); g.bezierCurveTo(-104, 100, -124, 20, -112, -110); fill(g, '#fffaf2');
  g.save(); g.clip(); oval(g, -86, -60, 78, 110, .2); fill(g, '#5a3a2a'); g.restore();
  for (const d of [-1, 1]) { oval(g, d * 54, -30, 21, 25); fill(g, '#fff'); oval(g, d * 54 - 6, -28, 13, 17); fill(g, C.ink); oval(g, d * 54 - 2, -35, 5); fill(g, '#fff'); g.save(); g.beginPath(); g.rect(d * 54 - 30, -64, 60, 26); g.clip(); oval(g, d * 54, -30, 24, 27); fill(g, d < 0 ? '#6f4a37' : '#efe5d6'); g.restore(); }
  rr(g, -112 + c * .4, 66, 224, 134, 64); fill(g, '#f3b2a6'); for (const d of [-1, 1]) { oval(g, d * 44 + c * .4, 108, 14, 19); fill(g, '#a85f58'); }
  if (moo) { oval(g, c * .4, 172, 34, 30 * moo + 6); fill(g, '#5b1b21'); } else line(g, [[-44 + c, 166], [0 + c, 176], [46 + c, 164]], 9, '#a85f58');
  line(g, [[-84, 224], [84, 224]], 26, C.red); oval(g, 0, 258, 36, 40); fill(g, C.gold); oval(g, 0, 292, 10); fill(g, '#a8730f');
  g.restore();
}
