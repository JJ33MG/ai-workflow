'use strict';
// The Sticks: Tiny Town — art. Everything is drawn in code, in world units (the strip is 160 units tall).
// The family looks exactly like the series: white round heads, one colour per person, thin ink limbs.

const WH = 160, GROUND = 128, WORLD_MIN = 1048;
const P = {
  ink: '#221E26', paper: '#FFFFFF', cream: '#FFF8EE',
  rob: '#F08028', lena: '#56966E', mia: '#8C60BE', finn: '#F8C832', oma: '#B48FD6',
  dog: '#C49662', dog2: '#966C46', cat: '#3B3444',
  grass: '#8DC163', grass2: '#73A955', grassDark: '#5E9348', path: '#EBD5A4', path2: '#DABF89', soil: '#B98B5E', soil2: '#946B47',
  leaf: '#5FA55A', leaf2: '#7DBE6A', leafDark: '#4A8A4C', trunk: '#8B5E3C',
  wall: '#F7E8D2', roof: '#D6463C', door: '#78543C', glass: '#B4D6EC', wood: '#A87A52', wood2: '#8A6040',
  block: '#F2B65A', blockTop: '#FFDB8E', blockSide: '#D4923C', gold: '#FFC93C', red: '#D6463C', snow: '#F4F8FF',
};

// ---------- small helpers
const rand = (a, b) => a + Math.random() * (b - a);
const irand = (a, b) => Math.floor(rand(a, b + 1));
const pick = (a) => a[(Math.random() * a.length) | 0];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutBack = (t) => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const _rgb = {};
function rgb(hex) {
  if (_rgb[hex]) return _rgb[hex];
  const n = parseInt(hex.slice(1), 16);
  return (_rgb[hex] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]);
}
function mixRGB(a, b, t) { const A = rgb(a), B = rgb(b); return [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)]; }
function css(c, a = 1) { return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`; }
function mix(a, b, t) { return css(mixRGB(a, b, t)); }
function mixArr(A, B, t) { return [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)]; }
// a seeded random so the scenery is the same on every visit
function seeded(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ---------- primitive drawing (ctx is in world units)
function line(ctx, x1, y1, x2, y2, w = 1.5, col = P.ink) {
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}
function poly(ctx, pts, fill, stroke = P.ink, w = 1.2) {
  ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.stroke(); }
}
function rrect(ctx, x, y, w, h, r, fill, stroke = P.ink, lw = 1.2) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
function circle(ctx, x, y, r, fill, stroke = P.ink, lw = 1.2) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); }
}
// A union of circles with one clean outline (bushes, clouds, tree tops): ink first, a bit bigger, then the fill.
function blob(ctx, circles, fill, lw = 1.3, hi) {
  ctx.fillStyle = P.ink;
  for (const c of circles) { ctx.beginPath(); ctx.arc(c[0], c[1], c[2] + lw, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = fill;
  for (const c of circles) { ctx.beginPath(); ctx.arc(c[0], c[1], c[2], 0, Math.PI * 2); ctx.fill(); }
  if (hi) { ctx.fillStyle = hi; for (const c of circles) { ctx.beginPath(); ctx.arc(c[0] - c[2] * 0.28, c[1] - c[2] * 0.32, c[2] * 0.5, 0, Math.PI * 2); ctx.fill(); } }
}
function shadow(ctx, x, y, w, a = 0.16) {
  ctx.fillStyle = `rgba(34,30,38,${a})`; ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.22, 0, 0, Math.PI * 2); ctx.fill();
}
// the golden wooden block: the currency
function cube(ctx, x, y, s) {
  const d = s * 0.32;
  ctx.lineJoin = 'round';
  poly(ctx, [x, y, x + s, y, x + s, y - s, x, y - s], P.block, P.ink, 0.8);
  poly(ctx, [x, y - s, x + d, y - s - d, x + s + d, y - s - d, x + s, y - s], P.blockTop, P.ink, 0.8);
  poly(ctx, [x + s, y, x + s + d, y - d, x + s + d, y - s - d, x + s, y - s], P.blockSide, P.ink, 0.8);
}

// ---------- the Sticks
// Angles in degrees from straight down; positive points the way the Stick faces.
function limb(x, y, a1, a2, l1, l2, dir) {
  const r1 = (a1 * Math.PI) / 180, r2 = ((a1 + a2) * Math.PI) / 180;
  const kx = x + Math.sin(r1) * l1 * dir, ky = y + Math.cos(r1) * l1;
  return [kx, ky, kx + Math.sin(r2) * l2 * dir, ky + Math.cos(r2) * l2];
}
const BASE_POSE = { lh: 6, lk: 0, rh: -6, rk: 0, ls: 14, le: 6, rs: -14, re: -6, lean: 0, bob: 0 };

// Pose of a person for an action at time t (seconds). Returns joint angles.
function poseFor(c, t) {
  const p = { ...BASE_POSE };
  const a = c.act;
  if (c.moving) {
    const sp = c.moving === 2 ? 15 : 9.5;
    const ph = c.walkPh;
    const sw = c.moving === 2 ? 38 : 26;
    p.lh = Math.sin(ph) * sw; p.rh = -p.lh;
    p.lk = Math.max(0, -Math.sin(ph)) * 34; p.rk = Math.max(0, Math.sin(ph)) * 34;
    p.ls = -Math.sin(ph) * sw * 0.9 + 8; p.rs = Math.sin(ph) * sw * 0.9 - 8; p.le = 20; p.re = 20;
    p.bob = Math.abs(Math.cos(ph)) * -0.9;
    p.lean = c.moving === 2 ? 9 : 2;
    void sp;
  } else if (a === 'chop' || a === 'hammer') {
    const k = (c.actT * (a === 'hammer' ? 2.4 : 1.8)) % 1;
    const up = k < 0.55 ? easeOutCubic(k / 0.55) : 1 - easeOutCubic((k - 0.55) / 0.45);
    p.ls = lerp(70, 165, up); p.le = lerp(10, 20, up); p.rs = lerp(60, 150, up); p.re = 15; p.lean = lerp(8, -4, up);
    p.lh = 14; p.rh = -10;
  } else if (a === 'carry') {
    p.ls = 168; p.le = 12; p.rs = 172; p.re = -12;
  } else if (a === 'throw') {
    p.ls = 140; p.le = -20; p.rs = 120; p.re = -10; p.lean = 6;
  } else if (a === 'wave') {
    p.ls = 150 + Math.sin(t * 12) * 18; p.le = 20; p.rs = -10;
  } else if (a === 'cheer') {
    const j = Math.abs(Math.sin(c.actT * 8));
    p.ls = 160; p.rs = 160; p.le = -15; p.re = 15; p.bob = -j * 4; p.lh = 10; p.rh = -10;
  } else if (a === 'phone' || a === 'drink' || a === 'eat') {
    p.ls = 120; p.le = 95; p.rs = -6;
  } else if (a === 'selfie') {
    p.ls = 135; p.le = -5; p.rs = -8;
  } else if (a === 'water') {
    p.ls = 70; p.le = 10; p.rs = 60; p.re = 10; p.lean = 5;
  } else if (a === 'pick') {
    p.ls = 55; p.rs = 40; p.lean = 28; p.lh = 18; p.lk = -20; p.rh = 6; p.rk = -10;
  } else if (a === 'sit') {
    p.lh = 85; p.lk = -85; p.rh = 80; p.rk = -80; p.ls = 40; p.le = 40; p.rs = 30; p.re = 40;
  } else if (a === 'fist') {
    p.ls = 150 + Math.sin(t * 20) * 14; p.le = 30; p.rs = -20; p.lean = 4;
  } else if (a === 'strain') {
    p.ls = 60; p.rs = 55; p.le = 20; p.re = 20; p.lean = 22 + Math.sin(t * 40) * 2; p.lh = 24; p.lk = -30; p.rh = -16; p.rk = 10;
  } else if (a === 'poke') {
    p.ls = 85; p.le = 0; p.rs = -10;
  } else if (a === 'stagger') {
    p.ls = -50; p.rs = 130; p.le = 30; p.re = -30; p.lean = -14 + Math.sin(t * 25) * 4;
  } else if (a === 'hold') {
    p.ls = 40; p.le = 60; p.rs = 30; p.re = 60;
  } else if (a === 'hop') {
    const j = Math.abs(Math.sin(c.actT * 9));
    p.bob = -j * 5; p.ls = 70; p.le = 80; p.rs = 60; p.re = 90; p.lh = 30; p.lk = -60; p.rh = -6;
  } else if (a === 'shrug') {
    p.ls = 60; p.le = -90; p.rs = 60; p.re = -90;
  } else if (a === 'knit') {
    p.lh = 85; p.lk = -85; p.rh = 80; p.rk = -80; p.ls = 50 + Math.sin(t * 9) * 8; p.le = 60; p.rs = 45 - Math.sin(t * 9) * 8; p.re = 70;
  } else if (a === 'doze') {
    p.ls = 6; p.rs = -4; p.le = 2; p.re = 2; p.lean = 6 + Math.sin(t * 1.5) * 4;
  } else if (a === 'umbrella') {
    p.ls = 150; p.le = 15;
  } else if (a === 'crouch') {
    p.lh = 50; p.lk = -100; p.rh = 40; p.rk = -90; p.ls = 70; p.le = 10; p.lean = 18;
  }
  if (!c.moving && !['chop', 'hammer', 'cheer', 'stagger', 'strain', 'hop', 'fist', 'wave'].includes(a)) p.bob += Math.sin(t * 2 + c.seed) * 0.25; // breathing
  return p;
}

const PERSON = {
  rob: { size: 1.0, shirt: P.rob },
  lena: { size: 0.96, shirt: P.lena },
  mia: { size: 0.93, shirt: P.mia },
  finn: { size: 0.7, shirt: P.finn, head: 1.18 },
  oma: { size: 0.9, shirt: P.oma },
};

// Draw a person with feet at (x, y). c: { who, dir, act, actT, mood, blink, tool, carry, rot, sq ... }
function drawPerson(ctx, c, x, y, t) {
  const def = PERSON[c.who];
  const s = def.size * (c.zScale || 1);
  const dir = c.dir;
  const p = poseFor(c, t);
  ctx.save();
  ctx.translate(x, y);
  if (c.rot) ctx.rotate(c.rot * dir);
  const sq = c.sq || 0; // squash (+) or stretch (-)
  ctx.scale(s * (1 + sq * 0.25), s * (1 - sq * 0.3));
  const legL = 7, hipY = -14.5 + p.bob + (c.act === 'sit' || c.act === 'knit' ? 6 : 0) + (c.act === 'crouch' ? 5 : 0) + (c.act === 'pick' ? 2 : 0);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // legs
  const legs = [[p.rh, p.rk], [p.lh, p.lk]];
  for (const [h, k] of legs) {
    const q = limb(0, hipY, h, k, legL, legL, dir);
    ctx.strokeStyle = P.ink; ctx.lineWidth = 1.55;
    ctx.beginPath(); ctx.moveTo(0, hipY); ctx.lineTo(q[0], q[1]); ctx.lineTo(q[2], q[3]); ctx.stroke();
  }
  ctx.save();
  ctx.translate(0, hipY); ctx.rotate(((p.lean * Math.PI) / 180) * dir);
  const torsoH = 12.5, tw = 6.4;
  const neckY = -torsoH;
  const shY = neckY + 2.4;
  const arm = (sh, el, side) => {
    const sx = side * 1.6 * dir;
    const q = limb(sx, shY, sh, el, 6, 5.6, dir);
    ctx.strokeStyle = P.ink; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(sx, shY); ctx.lineTo(q[0], q[1]); ctx.lineTo(q[2], q[3]); ctx.stroke();
    return [q[2], q[3]];
  };
  const back = arm(p.rs, p.re, -1);
  // shirt
  rrect(ctx, -tw / 2, neckY + 0.6, tw, torsoH + 0.6, 3, def.shirt, P.ink, 1.1);
  if (c.who === 'mia') rrect(ctx, -1.8, -6.2, 3.6, 2.8, 0.9, null, P.ink, 0.7);
  if (c.who === 'lena') { ctx.strokeStyle = P.ink; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.arc(0, neckY + 0.8, 1.7, 0.15, Math.PI - 0.15); ctx.stroke(); }
  if (c.who === 'oma') { ctx.fillStyle = '#fff'; for (const yy of [-9, -6, -3]) { ctx.beginPath(); ctx.arc(0.8 * dir, yy, 0.45, 0, 7); ctx.fill(); } }
  // carried thing above the head
  const front = arm(p.ls, p.le, 1);
  // head
  const hr = 6.1 * (def.head || 1);
  const hx = 0, hy = neckY - hr + 0.4;
  drawTool(ctx, c, front, back, dir, t, hy - hr);
  circle(ctx, hx, hy, hr, P.paper, P.ink, 1.25);
  drawHair(ctx, c.who, hx, hy, hr, dir, c);
  drawFace(ctx, c, hx, hy, hr, dir, t);
  ctx.restore();
  ctx.restore();
}

function drawHair(ctx, who, hx, hy, r, dir, c) {
  ctx.lineCap = 'round';
  if (who === 'rob') {
    if (!c.noCap) {
      ctx.beginPath(); ctx.arc(hx, hy - 0.5, r + 0.4, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = P.rob; ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 1.1; ctx.stroke();
      rrect(ctx, dir > 0 ? hx + 1 : hx - r - 4.5, hy - 1.7, r + 3.5, 1.9, 0.9, P.rob, P.ink, 1);
    }
  } else if (who === 'lena') {
    circle(ctx, hx - 1.4 * dir, hy - r - 1.3, 2.3, P.ink, null);
    ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(hx, hy, r + 0.3, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  } else if (who === 'mia') {
    ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(hx, hy - 0.4, r + 0.6, Math.PI, 0); ctx.closePath(); ctx.fill();
    line(ctx, hx - r - 0.2, hy - 1, hx - r - 0.9, hy + 7.5, 1.9); line(ctx, hx + r + 0.2, hy - 1, hx + r + 0.9, hy + 7.5, 1.9);
  } else if (who === 'finn') {
    for (const k of [-1.8, 0, 1.8]) line(ctx, hx + k, hy - r + 0.4, hx + k * 1.4 + 0.6, hy - r - 2.6, 0.9);
  } else if (who === 'oma') {
    ctx.fillStyle = '#C9C4CF'; ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9;
    ctx.beginPath(); ctx.arc(hx, hy - 0.4, r + 0.5, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    circle(ctx, hx - 1.2 * dir, hy - r - 1.6, 2.4, '#C9C4CF', P.ink, 0.9);
  }
}

function drawFace(ctx, c, hx, hy, r, dir, t) {
  const front = c.front;
  const ex = hx + (front ? 0 : 1.4 * dir), ey = hy + 0.2;
  const mood = c.mood || 'neutral';
  const closed = mood === 'sleep' || mood === 'bliss' || (c.blink > 0 && c.blink < 0.13);
  ctx.fillStyle = P.ink; ctx.strokeStyle = P.ink; ctx.lineCap = 'round';
  for (const dx of [-2.1, 2.1]) {
    if (closed) { ctx.lineWidth = 0.75; ctx.beginPath(); ctx.moveTo(ex + dx - 0.9, ey); ctx.quadraticCurveTo(ex + dx, ey + (mood === 'bliss' ? -0.9 : 0.7), ex + dx + 0.9, ey); ctx.stroke(); }
    else if (mood === 'dizzy') { ctx.lineWidth = 0.6; line(ctx, ex + dx - 0.8, ey - 0.8, ex + dx + 0.8, ey + 0.8, 0.6); line(ctx, ex + dx - 0.8, ey + 0.8, ex + dx + 0.8, ey - 0.8, 0.6); }
    else { const big = mood === 'shock' ? 1.05 : 0.78; ctx.beginPath(); ctx.ellipse(ex + dx, ey - 0.2, big * 0.85, big, 0, 0, 7); ctx.fill(); }
  }
  if (c.who === 'oma') { ctx.lineWidth = 0.55; for (const dx of [-2.1, 2.1]) { ctx.beginPath(); ctx.arc(ex + dx, ey - 0.2, 1.6, 0, 7); ctx.stroke(); } line(ctx, ex - 0.5, ey - 0.2, ex + 0.5, ey - 0.2, 0.55); }
  // brows for some moods
  if (mood === 'angry' || mood === 'sad' || mood === 'proud') {
    const tilt = mood === 'angry' ? 1 : mood === 'sad' ? -1 : -0.4;
    for (const side of [-1, 1]) line(ctx, ex + side * 3.1, ey - 2.4 - tilt * 0.5, ex + side * 1.1, ey - 2.4 + tilt * 0.6, 0.65);
  }
  const mx = ex, my = hy + 3;
  ctx.lineWidth = 0.75;
  if (mood === 'happy' || mood === 'proud' || mood === 'bliss') {
    ctx.beginPath(); ctx.moveTo(mx - 2, my - 0.5); ctx.quadraticCurveTo(mx, my + 2.6, mx + 2, my - 0.5); ctx.closePath(); ctx.fill();
    if (c.who === 'finn') { ctx.fillStyle = P.paper; ctx.fillRect(mx + 0.1, my - 0.4, 0.75, 0.75); }
  } else if (mood === 'shock' || mood === 'yell') {
    ctx.beginPath(); ctx.ellipse(mx, my + 0.4, 1.1, mood === 'yell' ? 1.7 : 1.3, 0, 0, 7); ctx.fill();
  } else if (mood === 'sad' || mood === 'angry') {
    ctx.beginPath(); ctx.moveTo(mx - 1.6, my + 1); ctx.quadraticCurveTo(mx, my - 0.6, mx + 1.6, my + 1); ctx.stroke();
  } else if (mood === 'sleep') {
    ctx.beginPath(); ctx.arc(mx, my + 0.5, 0.6, 0, 7); ctx.stroke();
  } else if (mood === 'meh') {
    line(ctx, mx - 1.4, my + 0.5, mx + 1.4, my + 0.3, 0.7);
  } else {
    ctx.beginPath(); ctx.arc(mx, my - 0.8, 1.9, 0.35, Math.PI - 0.35); ctx.stroke();
  }
  if (c.blush) { ctx.fillStyle = 'rgba(240,110,120,0.45)'; for (const dx of [-3.2, 3.2]) { ctx.beginPath(); ctx.ellipse(ex + dx, hy + 2, 1.2, 0.7, 0, 0, 7); ctx.fill(); } }
}

function drawTool(ctx, c, front, back, dir, t, headTop) {
  const [fx, fy] = front;
  const tool = c.tool;
  if (c.carry) {
    if (c.carry === 'veg') {
      rrect(ctx, -4.5, headTop - 5.5, 9, 4.6, 1.2, '#C8925A', P.ink, 0.8);
      circle(ctx, -2, headTop - 6, 1.6, '#E9772F', P.ink, 0.6); circle(ctx, 1.4, headTop - 6.4, 1.8, '#7DBE6A', P.ink, 0.6);
    } else if (c.carry === 'big') {
      ctx.save(); ctx.translate(-6, headTop + 1 + Math.sin(t * 30) * 0.4); cube(ctx, 0, 0, 12); ctx.restore();
    } else if (c.carry === 'stack') {
      for (let i = 0; i < 3; i++) cube(ctx, -3.2 + Math.sin(t * 6 + i) * 0.8 * i, headTop - 0.5 - i * 6, 6);
    } else {
      const sz = c.carry === 'small' ? 4.4 : 6;
      cube(ctx, -sz / 2 - 0.5, headTop - 0.4 + Math.sin(t * 9) * 0.3, sz);
    }
  }
  if (!tool) return;
  ctx.save();
  ctx.translate(fx, fy);
  if (tool === 'axe') {
    const ang = Math.atan2(fy - 0, fx) ;
    void ang;
    ctx.rotate(dir > 0 ? -0.3 : 0.3);
    line(ctx, 0, 0, 0, -7, 1.3, '#8B5E3C');
    poly(ctx, [0, -7, 3.2 * dir, -8.4, 3.2 * dir, -4.6, 0, -5.4], '#C7CDD6', P.ink, 0.6);
  } else if (tool === 'hammer') {
    line(ctx, 0, 0, 0, -5.5, 1.2, '#8B5E3C');
    rrect(ctx, -2.2, -7, 4.4, 2, 0.4, '#9AA3AE', P.ink, 0.6);
  } else if (tool === 'phone' || tool === 'selfie') {
    rrect(ctx, -1.2, -3.8, 2.4, 3.9, 0.5, '#2E2A36', null);
    ctx.fillStyle = tool === 'selfie' && c.flash ? '#fff' : '#9FD3FF'; ctx.fillRect(-0.8, -3.4, 1.6, 2.9);
  } else if (tool === 'cup') {
    rrect(ctx, -1.6, -3.3, 3.2, 3.5, 0.6, '#fff', P.ink, 0.6);
  } else if (tool === 'sandwich') {
    poly(ctx, [-2.4, -0.2, 2.4, -0.2, 0, -3.6], '#F3D9A0', P.ink, 0.6); line(ctx, -1.9, -0.9, 1.9, -0.9, 0.6, '#7DBE6A');
  } else if (tool === 'can') {
    rrect(ctx, -2, -1, 4.4, 3.4, 0.8, '#6FA0C8', P.ink, 0.6); line(ctx, 2.3 * dir, 0, 4.6 * dir, -1.6, 0.7);
  } else if (tool === 'umbrella') {
    line(ctx, 0, 1.5, 0, -12, 0.7);
    const col = PERSON[c.who] ? PERSON[c.who].shirt : P.red;
    ctx.beginPath();
    if (c.flipped) { ctx.moveTo(-8, -20); ctx.quadraticCurveTo(0, -9, 8, -20); ctx.lineTo(0, -12); }
    else { ctx.moveTo(-9, -11); ctx.quadraticCurveTo(0, -21, 9, -11); ctx.quadraticCurveTo(4.5, -13, 0, -11); ctx.quadraticCurveTo(-4.5, -13, -9, -11); }
    ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 0.8; ctx.stroke();
  } else if (tool === 'flashlight') {
    rrect(ctx, -1, -3.5, 2, 4, 0.5, '#555', null);
  } else if (tool === 'sketch') {
    rrect(ctx, -3.5, -5, 7, 5, 0.5, '#fff', P.ink, 0.6);
    if (c.showDrawing) { circle(ctx, 0, -3.4, 0.9, null, P.ink, 0.35); line(ctx, 0, -2.5, 0, -1.2, 0.35); }
  } else if (tool === 'snowball') {
    circle(ctx, 0, -1, 1.5, '#fff', P.ink, 0.6);
  } else if (tool === 'apple') {
    circle(ctx, 0, -1, 1.5, '#D9473C', P.ink, 0.5);
  } else if (tool === 'needles') {
    line(ctx, -2, -3, 2, 1, 0.5, '#888'); line(ctx, 2, -3, -2, 1, 0.5, '#888'); circle(ctx, 0, 1.6, 1.8, '#E86A7A', P.ink, 0.5);
  } else if (tool === 'stick') {
    line(ctx, -1, 1, 1, -5, 1, '#8B5E3C');
  }
  ctx.restore();
  void back;
}

// ---------- animals
function drawDog(ctx, d, x, y, t) {
  const dir = d.dir;
  const s = 0.82 * (d.zScale || 1);
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir * (1 + (d.sq || 0) * 0.2), s * (1 - (d.sq || 0) * 0.25));
  ctx.lineCap = 'round';
  const lying = d.act === 'sleep' || d.act === 'lie';
  const sit = d.act === 'sit';
  const run = d.moving;
  const ph = d.walkPh;
  const bodyY = lying ? -4.5 : sit ? -8 : -8.5 + (run ? Math.abs(Math.sin(ph)) * -0.8 : 0);
  // legs
  if (!lying) {
    const legs = sit ? [[-4.6, 0], [-2.6, 0], [3.6, 0], [5.4, 0]] : [[-4.6, 1], [-2.4, -1], [3.4, 1], [5.4, -1]];
    for (const [lx, k] of legs) {
      const sw = run ? Math.sin(ph + k * 1.6) * 2.4 : 0;
      line(ctx, lx, bodyY + 2, lx + (sit && lx < 0 ? -1.5 : sw), 0, 1.45);
    }
  }
  // tail
  const wag = d.wag ? Math.sin(t * 18) * 0.6 : Math.sin(t * 2) * 0.15;
  ctx.strokeStyle = P.ink; ctx.lineWidth = 1.2; ctx.beginPath();
  ctx.moveTo(-7.4, bodyY - 1); ctx.quadraticCurveTo(-10, bodyY - 4 + wag * 3, -10.5 + wag * 2.5, bodyY - 6.5); ctx.stroke();
  // body
  rrect(ctx, -8, bodyY - 3.6, 15.5, 6.4, 3.2, P.dog, P.ink, 1.1);
  // head
  const hx = 8.2, hy = bodyY - 5.8 + (lying ? 3 : 0);
  circle(ctx, hx, hy, 4.4, P.dog, P.ink, 1.1);
  // snout: grey muzzle (he is old)
  ctx.fillStyle = '#D8C7B3'; ctx.beginPath(); ctx.ellipse(hx + 2.6, hy + 1.6, 2.1, 1.5, 0, 0, 7); ctx.fill();
  circle(ctx, hx + 4.1, hy + 0.9, 0.9, P.ink, null);
  // ear (floppy)
  const ear = d.moving ? Math.sin(ph * 2) * 0.3 : 0;
  ctx.save(); ctx.translate(hx - 2, hy - 2.6); ctx.rotate(0.35 + ear);
  ctx.beginPath(); ctx.ellipse(0, 2.4, 1.6, 3.3, 0, 0, 7); ctx.fillStyle = P.dog2; ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9; ctx.stroke();
  ctx.restore();
  // eye
  if (d.mood === 'sleep' || d.blink > 0 && d.blink < 0.13) line(ctx, hx + 0.6, hy - 0.8, hx + 2.2, hy - 0.8, 0.6);
  else circle(ctx, hx + 1.4, hy - 0.9, 0.7, P.ink, null);
  if (d.carry) { ctx.save(); ctx.translate(hx + 4.2, hy + 2.6); if (d.carry === 'block') cube(ctx, -1.5, 2, 3.5); else if (d.carry === 'cap') rrect(ctx, -2.5, -1, 5, 2.6, 1.2, P.rob, P.ink, 0.6); else if (d.carry === 'sock') rrect(ctx, -1, -1, 2.2, 4, 1, '#E86A7A', P.ink, 0.5); else line(ctx, -3, 0, 3, 0.6, 1, '#8B5E3C'); ctx.restore(); }
  ctx.restore();
}

function drawCat(ctx, d, x, y, t) {
  const dir = d.dir;
  const s = 0.72 * (d.zScale || 1);
  ctx.save(); ctx.translate(x, y); ctx.scale(s * dir, s);
  ctx.lineCap = 'round';
  const lying = d.act === 'sleep';
  const sit = d.act === 'sit' || d.act === 'lick';
  const ph = d.walkPh;
  const by = lying ? -3.4 : sit ? -6 : -7;
  if (!lying && !sit) for (const [lx, k] of [[-4, 0], [-2.2, 1], [3, 1], [4.6, 0]]) line(ctx, lx, by + 2, lx + (d.moving ? Math.sin(ph + k * 2) * 1.8 : 0), 0, 1.3);
  // tail: up and curly, very judgmental
  const tw = Math.sin(t * 1.6) * 1.5;
  ctx.strokeStyle = P.ink; ctx.lineWidth = 2.1; ctx.beginPath();
  ctx.moveTo(-5, by); ctx.bezierCurveTo(-9, by - 2, -8 + tw, by - 9, -5.5 + tw, by - 10.5); ctx.stroke();
  ctx.strokeStyle = P.cat; ctx.lineWidth = 1.1; ctx.stroke();
  if (sit) { ctx.beginPath(); ctx.ellipse(-0.5, by - 1, 5.4, 5.4, 0, 0, 7); ctx.fillStyle = P.cat; ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 1; ctx.stroke(); }
  else rrect(ctx, -6, by - 3, 12, 5.8, 2.9, P.cat, P.ink, 1);
  const hx = sit ? 3 : 6, hy = by - (sit ? 6.5 : 4) + (lying ? 2 : 0);
  // ears
  poly(ctx, [hx - 3.4, hy - 1.4, hx - 2.8, hy - 5.6, hx - 0.6, hy - 2.8], P.cat, P.ink, 0.8);
  poly(ctx, [hx + 0.6, hy - 2.8, hx + 2.6, hy - 5.6, hx + 3.4, hy - 1.4], P.cat, P.ink, 0.8);
  circle(ctx, hx, hy, 3.6, P.cat, P.ink, 1);
  // eyes: half closed, unimpressed
  ctx.fillStyle = '#E7D35B';
  if (lying || d.mood === 'sleep') { line(ctx, hx - 1.9, hy - 0.4, hx - 0.4, hy - 0.4, 0.55, '#E7D35B'); line(ctx, hx + 0.6, hy - 0.4, hx + 2.1, hy - 0.4, 0.55, '#E7D35B'); }
  else { ctx.fillRect(hx - 2, hy - 0.9, 1.5, 0.9); ctx.fillRect(hx + 0.6, hy - 0.9, 1.5, 0.9); }
  // white socks
  ctx.fillStyle = '#fff'; if (!lying && !sit) for (const lx of [-4, 4.6]) { ctx.beginPath(); ctx.arc(lx, -0.2, 0.9, 0, 7); ctx.fill(); }
  if (d.act === 'lick') { ctx.fillStyle = '#E86A7A'; ctx.beginPath(); ctx.ellipse(hx + 1, hy + 2.2, 0.6, 0.9 + Math.sin(t * 14) * 0.3, 0, 0, 7); ctx.fill(); }
  ctx.restore();
}

function drawGull(ctx, g, t) {
  ctx.save(); ctx.translate(g.x, g.y); ctx.scale(g.dir * 0.9, 0.9);
  const flap = Math.sin(t * 16) * 0.8;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.ellipse(0, 0, 5.5, 2.6, 0, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 0.9; ctx.stroke();
  circle(ctx, 5, -2, 2.3, '#fff', P.ink, 0.9);
  poly(ctx, [6.8, -2.3, 9.8, -1.6, 6.8, -1], '#F2A33A', P.ink, 0.5);
  circle(ctx, 5.6, -2.6, 0.45, P.ink, null);
  ctx.beginPath(); ctx.moveTo(-1, -1); ctx.quadraticCurveTo(-3, -6 - flap * 4, -7, -4 - flap * 5); ctx.quadraticCurveTo(-3, -2.4, 1.5, -1.2);
  ctx.fillStyle = '#C9D1DA'; ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 0.8; ctx.stroke();
  if (g.carry) { ctx.save(); ctx.translate(9.4, 0.6); poly(ctx, [-2.4, -0.2, 2.4, -0.2, 0, -3.6], '#F3D9A0', P.ink, 0.5); ctx.restore(); }
  ctx.restore();
}

function drawBird(ctx, b, t) {
  ctx.save(); ctx.translate(b.x, b.y); ctx.scale(b.dir * 0.8, 0.8);
  const flying = b.state !== 'perch';
  const flap = flying ? Math.sin(t * 30) : 0;
  circle(ctx, 0, -2, 2.4, '#5DA9E9', P.ink, 0.7);
  circle(ctx, 2, -3.6, 1.5, '#5DA9E9', P.ink, 0.7);
  poly(ctx, [3.3, -3.8, 4.8, -3.4, 3.3, -3], '#F2A33A', null);
  circle(ctx, 2.4, -4, 0.35, P.ink, null);
  ctx.beginPath(); ctx.moveTo(-0.5, -2.5); ctx.lineTo(-2.5, -4 - flap * 3); ctx.lineTo(-2.8, -1.6); ctx.closePath(); ctx.fillStyle = '#3F86C9'; ctx.fill();
  if (!flying) { line(ctx, -0.4, 0.2, -0.4, 1, 0.4); line(ctx, 0.6, 0.2, 0.6, 1, 0.4); }
  ctx.restore();
}

// ---------- scenery
function drawTree(ctx, tr, t, wind, snow) {
  const x = tr.x, y = GROUND + tr.z;
  const s = tr.size;
  const sway = (Math.sin(t * 1.3 + tr.seed) * 0.6 + wind * (1.5 + Math.sin(t * 3 + tr.seed) * 0.8)) * 0.02 + tr.shake * Math.sin(t * 40) * 0.05;
  shadow(ctx, x, y, 11 * s, 0.13);
  ctx.save(); ctx.translate(x, y);
  poly(ctx, [-2.2 * s, 0, -1.4 * s, -18 * s, 1.4 * s, -18 * s, 2.2 * s, 0], P.trunk, P.ink, 1.1);
  ctx.rotate(sway);
  const k = tr.kind;
  if (k === 'pine') {
    for (let i = 0; i < 3; i++) {
      const w = (12 - i * 3) * s, yy = (-12 - i * 8) * s;
      poly(ctx, [-w, yy, 0, yy - 13 * s, w, yy], i % 2 ? P.leafDark : '#4F9152', P.ink, 1.1);
      if (snow > 0.2) poly(ctx, [-w * 0.45, yy - 7 * s, 0, yy - 13 * s, w * 0.45, yy - 7 * s], P.snow, null);
    }
  } else {
    const cs = tr.blobs.map((b) => [b[0] * s, b[1] * s - 22 * s, b[2] * s]);
    blob(ctx, cs, tr.col, 1.2, tr.hi);
    if (tr.apples) for (const a of tr.apples) circle(ctx, a[0] * s, a[1] * s - 22 * s, 1.3, '#D9473C', P.ink, 0.5);
    if (snow > 0.2) { ctx.fillStyle = P.snow; for (const c of cs) if (c[1] < -26 * s) { ctx.beginPath(); ctx.ellipse(c[0], c[1] - c[2] * 0.62, c[2] * 0.7, c[2] * 0.32, 0, 0, 7); ctx.fill(); } }
  }
  ctx.restore();
}

function makeTree(x, z, kind, seed) {
  const r = seeded(seed);
  const s = 0.9 + r() * 0.45;
  const blobs = [];
  const n = 4 + ((r() * 3) | 0);
  for (let i = 0; i < n; i++) blobs.push([(r() - 0.5) * 14, -r() * 14, 6 + r() * 4.5]);
  blobs.push([0, -6, 8.5]);
  const col = pick([P.leaf, '#6AAE5B', '#5B9F57']);
  const apples = kind === 'apple' ? [[-4, -3], [5, -8], [1, -13]] : null;
  return { x, z, kind, seed, size: s, blobs, col, hi: 'rgba(255,255,255,0.13)', shake: 0, apples };
}

function drawCloud(ctx, cl, dark) {
  const col = mix('#FFFFFF', '#9AA6B6', dark);
  ctx.save(); ctx.translate(cl.x, cl.y); ctx.scale(cl.s, cl.s);
  ctx.globalAlpha = 0.95;
  blob(ctx, cl.parts, col, 1.1, null);
  ctx.globalAlpha = 1;
  ctx.restore();
}
