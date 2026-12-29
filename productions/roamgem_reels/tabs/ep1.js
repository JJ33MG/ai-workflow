/* "31 tabs", episode 1: Venice to Lake Bled (29 Dec 2026, pilot for Jarne; nothing published).
   Trip: roamgem.com/trips/cmy8ve5rq0049snwjtd0tik5r, planned live as our own traffic. Every page shown is that trip.
   Facts and sources: petrol 31, tolls 7, vignette 16 (also ADAC, autopay), hotel 110, day 164 euro: trip page, an estimate for
   2 travellers. Jamnik church 4.9 by 624 reviewers, the free gem of day 1. Boat to the island at 9:00 (bled.si; island open 9-19).
   Tom's tabs, sold-out hotel, spreadsheet and cow are jokes; the friends are drawings, no customers.
   Footage: Pixabay 306680-306683, 94984, 223273, 123960, 123961, 123963 (Pixabay licence). Jamnik photo: Ajznponar, CC0, Wikimedia
   Commons. Music and effects: our own (sound.py). Voice: voicekit.py, voice 1, then atempo 1.07.
   Build: prep.py <work> -> vo.py -> render.cjs <work> a|b silent.mp4 -> sound.py <work> a|b silent.mp4 out.mp4 */
// Episode 1: Venice to Lake Bled. Times come from the voice (tl.json), so A and B cut the same.
let G, V = 'a', TL = {}, IMG = {}, TOTAL = 44.45, ROUTE = [];
const at = (k) => TL[k].start, end = (k) => TL[k].end;
const BG = { h: 60, n: 60, e: 163, z: 144, d: 96, l: 90, g: 90, s: 114, i: 132 };
const bgCache = {};
async function bgFrame(n, i) { const k = `${n}/${String(Math.max(1, Math.min(BG[n], i + 1))).padStart(4, '0')}`; if (bgCache.k !== k) { const im = new Image(); im.src = `/w/bg/${k}.jpg`; await im.decode(); bgCache.k = k; bgCache.im = im; } return bgCache.im; }
function bg(im, z = 1, cx = .5, cy = .5, dark = 0) { const w = W / z, h = H / z; G.drawImage(im, (W - w) * cx, (H - h) * cy, w, h, -20, -20, W + 40, H + 40); if (dark) { G.fillStyle = `rgba(3,14,20,${dark})`; G.fillRect(0, 0, W, H); } }
function shake(t, a) { return [Math.sin(t * 61) * a, Math.cos(t * 47) * a]; }
const blink = (t, p = 2.7, o = 0) => { const k = ((t + o) % p); return k < .12 ? 1 - Math.abs(k - .06) / .06 : 0; };

// ---- captions: top of the frame, clear of the Shorts and Reels buttons ----
const CAP = {
  h1: ['Tom has *31 tabs* open for Lake Bled.', '*31 tabs* open. For *one* lake.'], n1: ['Nina has *one.*', 'Nina has *one.*'],
  p1: ['Venice to Bled, three days.', 'Venice to Bled, 3 days.'], p2: ['*Every day, planned.*', '*Every day, planned.*'],
  r1: ["Tom's tab 9 says left.", 'Tab 9: go left.'], r2: ['Tab 12 says *right.*', 'Tab 12: go *right.*'],
  g1: ['Her plan stops *here.*', 'Her plan stops *here.*'], g2: ['4.9 stars.', '4.9 stars.'], g3: ['Tom stops too. For *directions.*', 'Tom stops too. For *directions.*'],
  s1: ['Night one. Her plan lists *three hotels.*', 'Night 1. Her plan: *3 hotels.*'], s2: ['His was in tab 19.', 'His was in tab 19.'], s3: ['*Sold out.*', '*Sold out.*'],
  c1: ['Day one costs her *€164,* hotel included.', 'Her day 1: *€164,* hotel included.'], c2: ['His spreadsheet says *error.*', 'His spreadsheet:'],
  d1: ['9 a.m. Her plan says: *take the boat.*', '9:00. Her plan: *take the boat.*'], d2: ['His says: best time, *7 a.m.*', 'His: best time, *7 a.m.*'],
  e1: ['So Tom closes the laptop.', 'So Tom closes the laptop.'], e3: ["*Don't, Tom.*", "*Don't, Tom.*"],
};
function caption(t) {
  const ks = Object.keys(CAP).filter((k) => k === 'h1' || at(k) - .06 <= t); if (!ks.length) return; const k = ks[ks.length - 1], nx = Object.keys(TL)[Object.keys(TL).indexOf(k) + 1];
  const stop = Math.min(end(k) + (k === 'e1' ? .25 : .5), nx ? at(nx) - .06 : 99, CUTS.find((c) => c > at(k) + .1) ?? 99); if (t >= stop) return;
  const u = t - at(k) + .06, txt = CAP[k][V === 'a' ? 0 : 1], z = V === 'a' ? 82 : 104, maxw = 930;
  G.font = F(800, z); let gold = false; const ws = txt.split(' ').map((w) => { if (w.startsWith('*')) gold = true; const r = { w: w.replace(/\*/g, ''), gold }; if (w.endsWith('*')) gold = false; r.l = G.measureText(r.w).width; return r; });
  const sp = z * .24, tot = ws.reduce((a, w) => a + w.l + sp, -sp), n = Math.ceil(tot / maxw); let rows = [[]], x = 0;
  for (const w of ws) { if (x > 0 && (x + w.l > maxw || (rows.length < n && x + w.l * .55 > tot / n))) { rows.push([]); x = 0; } rows[rows.length - 1].push(w); x += w.l + sp; }
  G.textBaseline = 'middle'; G.textAlign = 'left'; G.lineJoin = 'round'; let i = 0, tiny = Math.min(.13, (end(k) - at(k)) * .5 / ws.length);
  rows.forEach((r, j) => { const rw = r.reduce((a, w) => a + w.l + sp, -sp); let px = W / 2 - rw / 2; for (const w of r) { const a = k === 'h1' ? 1 : back(seg(u, i * tiny, i * tiny + .2)), y = 330 + (j - (rows.length - 1) / 2) * z * 1.1 + (V === 'b' ? 20 : 0);
    if (a > 0) { G.save(); G.translate(px + w.l / 2, y); G.scale(a, a); G.lineWidth = z * .26; G.strokeStyle = C.ink; G.strokeText(w.w, -w.l / 2, 0); G.fillStyle = w.gold ? C.gold : '#fff'; G.fillText(w.w, -w.l / 2, 0); G.restore(); } px += w.l + sp; i++; } });
}
function place(txt, u) { const k = out(seg(u, .1, .45)); if (!k) return; G.font = FT(800, 34); const w = G.measureText(txt).width + 86; G.save(); G.translate(-w * (1 - k), 0); rr(G, 60, 132, w, 62, 31); fill(G, C.ink); oval(G, 94, 163, 9); fill(G, C.gold); G.fillStyle = '#fff'; G.textAlign = 'left'; G.textBaseline = 'middle'; G.fillText(txt, 116, 165); G.restore(); }

/** the live page on a big phone. y = top of the phone on screen */
function phoneScreen(img, o) { const x = o.x ?? 110, w = o.w ?? 860, y = o.y, h = o.h ?? 1200, sc = w / 1080; G.save(); G.translate(x + w / 2, y + h / 2); G.rotate(o.rot || 0); G.translate(-w / 2, -h / 2);
  for (const [q, a] of [[30, .1], [18, .14]]) { rr(G, -14 + q * .3, -14 + q, w + 28, h + 28, 80); G.fillStyle = `rgba(2,12,10,${a})`; G.fill(); }
  rr(G, -18, -18, w + 36, h + 36, 84); fill(G, '#0d1614'); rr(G, 0, 0, w, h, 66); G.save(); G.clip(); G.fillStyle = '#f5f0e6'; G.fillRect(0, 0, w, h);
  if (o.draw) o.draw(w, h, sc); else G.drawImage(img, 0, (o.sy || 0) * 3, 1080, h / sc, 0, 0, w, h); G.restore(); G.restore(); }
function ring(x, y, w, h, k, col = C.gold) { if (k <= 0) return; const q = 40 * (1 - out(k)); G.globalAlpha = clamp(k * 2); rr(G, x - q, y - q, w + 2 * q, h + 2 * q, 30); G.lineWidth = 12; G.strokeStyle = col; G.stroke(); G.globalAlpha = 1; }
function finger(x, y, k) { if (k < -.35 || k > .5) return; const yy = y + (k < 0 ? 220 * (1 - out((k + .35) / .3)) : 0); if (k >= 0) { oval(G, x, y, 40 + 190 * out(k / .5)); G.lineWidth = 12; G.strokeStyle = `rgba(255,198,79,${1 - k / .5})`; G.stroke(); } oval(G, x, yy, k >= 0 && k < .12 ? 36 : 44); G.fillStyle = 'rgba(255,198,79,.9)'; G.fill(); G.lineWidth = 7; G.strokeStyle = '#fff'; G.stroke(); }

const TABS = ['Bled: 10 best\nviews', 'Lake Bled\nparking??', 'Is Bled worth it?', 'Venice to Bled:\ndrive or fly', '27 things to do\nin Slovenia', 'Bled cake: which\ncafé is REAL', 'Hotels (page 14)', 'Forum: "do NOT\ngo in July"', 'Forum: "ONLY\ngo in July"', 'Boat or swim?', 'Toll or sticker?', 'budget_FINAL_v7', 'Top 50 lakes', 'Bled vs Bohinj', 'Packing list (92)', 'What is a pletna'];
const DOT = ['#ff5a48', '#2f9e74', '#3c7df0', '#f2a71b', '#9b59d0'];
let CUTS = [];
const SC = [];
const scene = (a, f) => { SC.push({ a, f }); CUTS.push(a); };

function build() {
  scene(0, async (t) => { // A: tabs bury the lake
    const im = await bgFrame('h', Math.floor(t * 20)), [sx, sy] = shake(t, 5 * (1 - clamp(t / 3) * .3)); G.save(); G.translate(sx, sy); bg(im, 1.04 + t * .05, .5, .42);
    for (let i = 0; i < 26; i++) { const t0 = -.75 + i * .115 - (i > 12 ? (i - 12) * .012 : 0), k = seg(t, t0, t0 + .2); if (k <= 0) continue; const side = i % 2 ? 1 : -1, ang = rnd(i + 4) * 6.28, tx = 540 + side * (170 + 300 * rnd(i + 9)), ty = 700 + 1050 * rnd(i * 3 + 1), b = back(k);
      tab(G, lerp(tx + Math.cos(ang) * 900, tx, b), lerp(ty + Math.sin(ang) * 900, ty, b), 470, 300, TABS[i % 16], { rot: side * .03 + (rnd(i + 20) - .5) * .26, n: 'tab ' + (i + 5), dot: DOT[i % 5], sc: .95 + rnd(i + 7) * .25 }); }
    const p = clamp(t / 3), l = Math.sin(t * 9);
    sticker(G, (g) => person(g, 'tom', { t, x: 540, y: 1260 + 10 * Math.sin(t * 14), s: 1.28, tilt: .05 * Math.sin(t * 7), look: [l, .55 * Math.cos(t * 5)], wide: 1.12 + p * .12, browA: 1, brow: [.7, .7], mouth: t < 1.6 ? 'wave' : 'shout', sweat: 1, hairUp: p, L: [-175, 372 + 12 * Math.sin(t * 34), 1], R: [175, 372 + 12 * Math.cos(t * 34), -1], top: (g) => laptop(g, 0, 470, 1.02) }));
    for (let i = 0; i < 4; i++) { const t0 = 1.9 + i * .22, k = seg(t, t0, t0 + .2); if (k > 0) { const b = back(k), s = i % 2 ? 1 : -1; tab(G, lerp(540 + s * 1200, 540 + s * 330, b), [1000, 1190, 1480, 1700][i], 480, 290, TABS[(i + 11) % 16], { rot: s * .1, n: 'tab ' + (28 + i), dot: DOT[i] }); } }
    G.restore();
  });
  scene(at('n1') - .1, async (t, u) => { // B: one swipe
    bg(await bgFrame('n', Math.floor(u * 30)), 1.05 + u * .04, .5, .4); const w = out(seg(u, .12, .5));
    for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1; const k = seg(u, .12 + rnd(i) * .1, .5 + rnd(i) * .15); if (k < 1) tab(G, 540 + s * (170 + 300 * rnd(i + 9)) - k * k * 1700, 700 + 1050 * rnd(i * 3 + 1) - k * 200, 470, 300, TABS[i % 16], { rot: s * .03 - k * 1.4, n: 'tab ' + (i + 5), dot: DOT[i % 5] }); }
    const up = back(seg(u, .55, .85));
    sticker(G, (g) => person(g, 'nina', { t, x: lerp(1500, 560, w), y: 1230, s: 1.3, lean: (1 - w) * -.18, tilt: -.05, look: [u > .6 ? .5 : -.8, 0], blink: blink(u, 3, 1.95), lid: .15, brow: [.1, .8], mouth: 'smile', L: [lerp(-420, -120, ease(seg(u, .4, .7))), lerp(120, 360, ease(seg(u, .4, .7))), 1], R: [lerp(200, 250, up), lerp(420, 60, up), 1], top: (g) => up > 0 && phoneProp(g, lerp(200, 286, up), lerp(420, -20, up), 1.25, .1) }));
  });
  scene(at('p1') - .1, async (t, u) => { // C: the real planner, then the real days
    bg(await bgFrame('i', Math.floor(u * 30)), 1.1, .5, .4, .35); const tap = at('p2') - at('p1') - .22, f = u < .4 ? 0 : u < .85 ? 1 : u < 1.25 ? 2 : 3, y = lerp(2000, 520, back(seg(u, -.12, .3)));
    if (u < tap + .28) phoneScreen(0, { y, h: 1040, rot: lerp(.12, 0, out(u / .3)), draw: (w, h, s) => { const im = IMG['form' + f]; G.drawImage(im, 0, 274 * 3, 1080, 296 * 3, 0, 70, w, 296 * 3 * s); G.drawImage(im, 0, 1024 * 3, 1080, 64 * 3, 0, 100 + 296 * 3 * s, w, 64 * 3 * s); } });
    if (u < tap + .28) finger(790, 520 + 100 + 296 * 3 * .796 + 34 * 3 * .796, u - tap);
    const v = u - tap - .2; if (v > 0) for (let i = 0; i < 3; i++) { const b = back(seg(v, i * .22, i * .22 + .32)); if (b > 0) { const Y = 520 + i * 428, im = IMG[`d${i + 1}head`], w = 900, s = w / 1080; G.save(); G.translate(540 + (1 - b) * (i % 2 ? 1100 : -1100), Y + 200); G.rotate((i % 2 ? 1 : -1) * .018 * b); G.fillStyle = 'rgba(2,12,10,.3)'; rr(G, -w / 2 + 6, -200 + 18, w, 402, 44); G.fill(); rr(G, -w / 2, -200, w, 402, 44); fill(G, '#fdf9f0'); G.save(); G.clip(); G.drawImage(im, 0, 84 * 3, 1080, 402 / s, -w / 2, -200, w, 402); G.restore(); rr(G, -w / 2, -200, w, 402, 44); G.lineWidth = 8; G.strokeStyle = [C.gold, '#7fd3c4', '#ff9d8f'][i]; G.stroke(); G.restore(); } }
  });
  scene(at('r1') - .12, async (t, u) => { // D: the fork
    const r2 = at('r2') - at('r1') + .12; G.fillStyle = '#a9d58c'; G.fillRect(0, 0, W, H); const sc = (u * 420) % 260;
    for (let i = 0; i < 60; i++) { const x = rnd(i) * 1080, y = ((rnd(i + 50) * 2400 + u * 260) % 2400) - 240; if (Math.abs(x - 540) < 260) continue; oval(G, x + 10, y + 14, 46); G.fillStyle = 'rgba(20,70,40,.25)'; G.fill(); oval(G, x, y, 44); fill(G, '#4f9a58'); oval(G, x - 10, y - 10, 24); fill(G, '#6cb56b'); }
    const fy = 900 + Math.min(u, 3.4) * 26; for (const [w, c] of [[300, '#f3ead6'], [260, '#4b545c']]) { line(G, [[540, 2100], [540, fy + 260]], w, c); for (const s of [-1, 1]) { G.beginPath(); G.moveTo(540, fy + 300); G.bezierCurveTo(540, fy, 540 + s * 180, fy - 120, 540 + s * 820, fy - 330); G.lineWidth = w; G.strokeStyle = c; G.stroke(); } }
    for (let y = fy + 330 + (sc % 130) * .5; y < 2000; y += 130) line(G, [[540, y], [540, y + 58]], 12, '#fff');
    const dir = u < r2 ? -1 : 1, st = u < r2 ? ease(seg(u, .25, .9)) : ease(seg(u, r2, r2 + .45)), prev = u < r2 ? 0 : -1, lr = lerp(prev, dir, st) * (u < r2 + .9 ? 1 : 1) + (u > r2 + .85 ? Math.sin(u * 19) * .35 - .9 * ease(seg(u, r2 + .85, r2 + 1.15)) : 0);
    // Tom's car from above
    sticker(G, (g) => { g.translate(540 + lr * 110, 1500 + 6 * Math.sin(u * 30)); g.rotate(lr * .3); g.scale(1.25, 1.25); for (const [x, y] of [[-118, -120], [118, -120], [-118, 130], [118, 130]]) { rr(g, x - 20, y - 42, 40, 84, 14); fill(g, '#16211f'); } rr(g, -112, -220, 224, 440, 74); fill(g, '#f2a71b'); rr(g, -88, -104, 176, 92, 26); fill(g, C.sky); rr(g, -84, 120, 168, 56, 20); fill(g, C.sky); rr(g, -92, -6, 184, 122, 26); fill(g, '#d98f10'); oval(g, -72, -206, 18, 10); fill(g, '#fff3c4'); oval(g, 72, -206, 18, 10); fill(g, '#fff3c4'); g.rotate(-.12); rr(g, -74, 8, 150, 100, 8); fill(g, '#fff'); for (let i = 0; i < 4; i++) { rr(g, -60, 24 + i * 20, 110 - i * 16, 9, 4); fill(g, '#cfd6dc'); } g.fillStyle = C.red; g.font = F(800, 30); g.textAlign = 'center'; g.fillText('?', 52, 92); });
    const a = back(seg(u, .1, .38)), b = back(seg(u, r2, r2 + .25)); const arrow = (s) => (g, w, h) => { g.save(); g.scale(s, 1); line(g, [[90, 62], [-70, 62]], 34, C.red); line(g, [[-20, 12], [-74, 62], [-20, 112]], 34, C.red); g.restore(); };
    if (a > 0) tab(G, 300, 820, 440, 340, 'LEFT here', { sc: a, rot: -.07, n: 'tab 9', bare: 1, body: arrow(1), z: 54 }); if (b > 0) tab(G, 780, 850, 440, 340, 'RIGHT here', { sc: b, rot: .07, n: 'tab 12', bare: 1, body: arrow(-1), z: 54, dot: '#3c7df0' });
    place('DAY 1 · VENICE TO BLED', u);
  });
  scene(at('g1') - .14, async (t, u) => { // E: the gem, a real photo in two layers
    const k = ease(u / 4), z = 1.12 - .23 * k, S = IMG.jam_sky, P = IMG.jam_fg, dy = lerp(-520, 0, out(u / 1.5));
    const put = (im, zz, x, y) => G.drawImage(im, 540 - im.width * zz / 2 + x, 1920 - im.height * zz + y, im.width * zz, im.height * zz);
    G.fillStyle = '#5b7fb0'; G.fillRect(0, 0, W, H); put(S, 1.06 + (z - .9) * .3, -40 + 50 * k, dy * .12 + 60);
    put(P, z, 60 - 60 * k, Math.max(4, -dy * .5) + 4);
    const ni = back(seg(u, .55, .95)); sticker(G, (g) => person(g, 'nina', { t, x: 250, y: lerp(2300, 1560, ni), s: 1.05, tilt: .12, look: [.8, -.9], blink: blink(u, 2.4), wide: 1.1, brow: [.8, .8], mouth: u < 2 ? 'o' : 'grin', L: [-90, 380, 1], R: [150, 330, -1] }));
    const g2 = at('g2') - at('g1') + .14, b = back(seg(u, g2 - .02, g2 + .28)); if (b > 0) { G.save(); G.translate(716, 1470); G.rotate(-.045); G.scale(b, b); G.fillStyle = 'rgba(2,12,10,.3)'; rr(G, -290, -128, 590, 300, 40); G.fill(); rr(G, -300, -146, 590, 300, 40); fill(G, C.cream); G.fillStyle = C.ink; G.font = F(800, 118); G.textAlign = 'left'; G.textBaseline = 'middle'; G.fillText('4.9', -266, -62); for (let i = 0; i < 5; i++) { const s = back(seg(u, g2 + .2 + i * .07, g2 + .38 + i * .07)); G.save(); G.translate(-40 + i * 64, -66); G.scale(s, s); G.beginPath(); for (let q = 0; q < 10; q++) { const r = q % 2 ? 13 : 30, a = q * Math.PI / 5 - Math.PI / 2; G.lineTo(Math.cos(a) * r, Math.sin(a) * r); } G.closePath(); fill(G, '#f2a71b'); G.restore(); } G.fillStyle = C.green; G.font = FT(800, 36); G.fillText('624 Google reviewers', -264, 28); G.fillStyle = '#5d6b68'; G.font = FT(600, 32); G.fillText('In the free plan, on day 1', -264, 88); G.restore(); }
    place('JAMNIK, SLOVENIA', u);
  });
  scene(at('g3') - .1, async (t, u) => { // F: the cow
    const g0 = G.createLinearGradient(0, 0, 0, 1200); g0.addColorStop(0, '#7cc4ea'); g0.addColorStop(1, '#e6f5f7'); G.fillStyle = g0; G.fillRect(0, 0, W, H);
    const hill = (y, a, f, p, c) => { G.beginPath(); G.moveTo(0, H); for (let x = 0; x <= W; x += 20) G.lineTo(x, y + Math.sin(x / f + p) * a); G.lineTo(W, H); fill(G, c); }; G.beginPath(); G.moveTo(0, 980); [[150, 700], [270, 830], [430, 610], [600, 830], [760, 680], [930, 850], [1080, 730], [1080, 1200], [0, 1200]].forEach((p) => G.lineTo(...p)); fill(G, '#8fb4c9'); hill(960, 50, 200, 0, '#7fc07a'); hill(1130, 40, 260, 2, '#5fa964'); hill(1420, 26, 340, 1, '#4a9355');
    sticker(G, (g) => car(g, 300, 1290, .92, '#f2a71b', { roof: (g) => { for (let i = 0; i < 6; i++) { g.save(); g.translate(-60 + (rnd(i) - .5) * 40, -262 - i * 24); g.rotate((rnd(i + 3) - .5) * .2); rr(g, -90, -12, 190, 22, 5); fill(g, i % 2 ? '#fff' : '#dfe5ea'); g.restore(); } } }));
    const moo = Math.max(0, Math.sin(seg(u, 1.3, 1.95) * Math.PI)); sticker(G, (g) => cow(g, 790, 1330, .98, u, moo));
    sticker(G, (g) => person(g, 'tom', { t, x: 330, y: 1400, s: 1.12, lean: .06, tilt: .1, look: [u > 1.4 && u < 1.9 ? .4 : 1, .1], blink: blink(u, 1.5, .7), browA: .9, brow: [.5, .8], mouth: u < 1.25 ? 'shout' : 'flat', L: [-60, 330, 1], R: [330, 150 + 12 * Math.sin(u * 9), 1, u < 1.25 ? { point: 1 } : {}], top: (g) => { g.save(); g.translate(20, 390); g.rotate(-.1); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-190 + i * 95, i % 2 ? -110 : -90); g.lineTo(-95 + i * 95, i % 2 ? -90 : -110); g.lineTo(-95 + i * 95, i % 2 ? 110 : 90); g.lineTo(-190 + i * 95, i % 2 ? 90 : 110); g.closePath(); fill(g, i % 2 ? '#e7ddc4' : '#f7efdb'); } line(g, [[-150, 50], [-60, -30], [40, 30], [150, -50]], 9, C.red); g.restore(); } }));
    if (moo > .15) { G.save(); G.translate(800, 960); G.rotate(.08); G.scale(.8 + moo * .3, .8 + moo * .3); rr(G, -150, -70, 300, 130, 60); fill(G, '#fff'); G.beginPath(); G.moveTo(-20, 50); G.lineTo(-4, 108); G.lineTo(40, 52); fill(G, '#fff'); G.fillStyle = C.ink; G.font = F(800, 76); G.textAlign = 'center'; G.textBaseline = 'middle'; G.fillText('Moo.', 0, -2); G.restore(); }
  });
  scene(at('s1') - .12, async (t, u) => { // G: three hotels, the live page
    bg(await bgFrame('g', Math.floor(u * 30)), 1.05 + .03 * u, .5, .4, .25); const y = lerp(1950, 500, back(seg(u, 0, .35))), sc = 860 / 1080;
    phoneScreen(IMG.sleep, { x: 60, w: 860, y, h: 1330, sy: 112, rot: -.012 });
    G.save(); G.translate(60 + 430, y + 665); G.rotate(-.012); G.translate(-430, -665); for (let i = 0; i < 3; i++) ring(46, ([129, 318, 479][i] - 112) * 3 * sc, 768, [178, 150, 178][i] * 3 * sc, seg(u, .8 + i * .28, 1.05 + i * .28)); G.restore();
    const n = back(seg(u, .3, .7)); sticker(G, (g) => person(g, 'nina', { t, flip: 1, x: lerp(1400, 960, n), y: 1700, s: .92, tilt: .1, look: [.7, -.5], blink: blink(u, 2.2, .4), lid: .1, brow: [.3, .5], mouth: 'smile', R: [180, 60, 1, { point: 1 }] }));
    place('BLED, SLOVENIA', u);
  });
  scene(at('s2') - .1, async (t, u) => { // H: the car hotel
    bg(await bgFrame('s', Math.floor(u * 30)), 1.03 + .02 * u, .5, .5, .42); 
    G.beginPath(); G.moveTo(0, 1590); G.quadraticCurveTo(540, 1540, 1080, 1600); G.lineTo(1080, 1920); G.lineTo(0, 1920); fill(G, '#152420'); const so = at('s3') - at('s2') + .1, hit = u - so;
    sticker(G, (g) => { g.translate(540, 1640); g.scale(1.9, 1.9); g.translate(0, 3 * Math.sin(u * 5)); car(g, 0, 0, 1, '#d9930f', { win: '#1c3440', inside: (g) => { g.save(); g.beginPath(); g.moveTo(-150, -134); g.bezierCurveTo(-126, -210, -112, -218, -60, -220); g.lineTo(38, -220); g.bezierCurveTo(78, -218, 98, -180, 120, -134); g.closePath(); g.clip(); const gr = g.createRadialGradient(10, -140, 0, 10, -140, 120); gr.addColorStop(0, 'rgba(170,225,255,.85)'); gr.addColorStop(1, 'rgba(170,225,255,0)'); g.fillStyle = gr; g.fillRect(-150, -240, 280, 120); person(g, 'tom', { t, x: -40, y: -106, s: .34, tilt: hit > 0 ? .2 : .05, look: hit > .3 ? [0, .8] : [1, .3], wide: hit > 0 && hit < .3 ? 1.25 : 1, lid: hit > .3 ? .35 : 0, browA: 1, brow: [.4, .4], mouth: hit > 0 ? 'sad' : 'wave', glow: 1, hairUp: .4 }); g.restore(); } }); });
    const b = back(seg(u, .2, .5)); if (b > 0) tab(G, 540, 850, 720, 400, 'Cute lake hotel,\n1 room left!', { sc: b, rot: -.03, n: 'tab 19', z: 66, dot: '#2f9e74' });
    if (hit > 0) { const k = out(hit / .14), [sx, sy] = hit < .4 ? shake(t, 12 * (1 - hit / .4)) : [0, 0]; G.save(); G.translate(540 + sx, 890 + sy); G.rotate(-.14); G.scale(lerp(3, 1, k), lerp(3, 1, k)); G.globalAlpha = k; rr(G, -350, -92, 700, 184, 26); fill(G, 'rgba(253,249,240,.94)'); G.lineWidth = 16; G.strokeStyle = C.red; G.stroke(); G.fillStyle = C.red; G.font = F(800, 128); G.textAlign = 'center'; G.textBaseline = 'middle'; G.fillText('SOLD OUT', 0, 6); G.restore(); }
  });
  scene(at('c1') - .14, async (t, u) => { // I: the bill, the live page line by line
    G.fillStyle = C.green; G.fillRect(0, 0, W, H); G.save(); G.globalAlpha = .1; for (let i = -2; i < 14; i++) line(G, [[i * 160 + (u * 40) % 160 - 300, 0], [i * 160 + (u * 40) % 160 + 200, 1920]], 60, '#fff'); G.restore();
    const zz = 1 + .075 * back(seg(u, 2.0, 2.35)); G.save(); G.translate(540, 1100); G.scale(zz, zz); G.translate(-540, -1100);
    const im = IMG.cost, w = 960, s = w / 1080, X = 60, Y = 560, rows = [[0, 62], [62, 106], [106, 150], [150, 194], [194, 238], [238, 292]], T0 = [0, .35, .62, .89, 1.2, 1.75], hh = 292 * 3 * s;
    G.save(); G.translate(0, lerp(1500, 0, back(seg(u, 0, .32)))); G.fillStyle = 'rgba(2,12,10,.3)'; G.fillRect(X + 10, Y + 20, w, hh + 50); G.fillStyle = '#fdf9f0'; G.beginPath(); G.moveTo(X, Y); G.lineTo(X + w, Y); G.lineTo(X + w, Y + hh + 40); for (let i = 24; i >= 0; i--) G.lineTo(X + i * w / 24, Y + hh + (i % 2 ? 66 : 40)); G.closePath(); G.fill();
    rows.forEach(([a, b], i) => { const k = back(seg(u, T0[i], T0[i] + .22)); if (k <= 0) return; G.save(); G.beginPath(); G.rect(X, Y + a * 3 * s, w, (b - a) * 3 * s); G.clip(); G.globalAlpha = clamp(k); G.drawImage(im, 0, (a + 18) * 3, 1080, (b - a) * 3, X + (1 - k) * 260, Y + a * 3 * s, w, (b - a) * 3 * s); G.restore(); });
    ring(X + 34, Y + 235 * 3 * s, w - 68, 44 * 3 * s, seg(u, 2.0, 2.3), C.red); G.restore();
    G.restore(); const sip = ease(seg(u, 2.75, 3.1)), n = back(seg(u, .5, .9)); sticker(G, (g) => person(g, 'nina', { t, x: 760, y: lerp(2400, 1660, n), s: 1.05, tilt: -.08, look: [-.4, u < 2.2 ? -1 : 0], blink: u > 3.1 ? 1 : blink(u, 2.6, .3), lid: .12, brow: [.2, u > 2.2 ? 1 : .2], mouth: u > 2.2 ? 'grin' : 'smile', L: [-120 + 100 * sip, 210 - 216 * sip, 1], R: [170, 330, -1], top: (g) => { g.save(); g.translate(108 * sip, -206 * sip); g.rotate(-.12 * sip); rr(g, -192, 108, 92, 96, 14); fill(g, C.cream); g.lineWidth = 12; g.strokeStyle = C.cream; oval(g, -196, 150, 22, 26); g.stroke(); g.globalAlpha = .5; line(g, [[-160, 92], [-150 + 8 * Math.sin(t * 4), 62], [-162, 34]], 8, '#fff'); line(g, [[-128, 92], [-136 + 8 * Math.sin(t * 4), 58], [-126, 30]], 8, '#fff'); g.globalAlpha = 1; g.restore(); } }));
  });
  scene(at('c2') - .1, async (t, u) => { // J: #REF!
    const hit = at('c2') + 1.05 - at('c2') + .1, h = u - hit; const [sx, sy] = h > 0 && h < .5 ? shake(t, 16 * (1 - h / .5)) : [0, 0]; G.save(); G.translate(sx, sy); G.fillStyle = '#fff'; G.fillRect(-20, -20, W + 40, H + 40); const z = 1 + .16 * ease(u / 2); G.translate(540, 1000); G.scale(z, z); G.translate(-540, -1000);
    G.fillStyle = '#1f7a4d'; G.fillRect(-100, 0, 1300, 430); const cw = 300, ch = 128; G.font = FT(600, 40); G.textBaseline = 'middle'; const cell = [['Petrol', '31?', 'or 45'], ['Tolls', 'ask forum', '???'], ['Hotel', 'tab 19', 'sold out'], ['Cake', '12', '12'], ['Cake (2)', '24', 'worth it'], ['TOTAL', '', ''], ['', '', ''], ['', '', ''], ['', '', '']];
    cell.forEach((r, j) => r.forEach((c, i) => { const x = 100 + i * cw, y = 500 + j * ch; G.lineWidth = 3; G.strokeStyle = '#cfd6dc'; G.strokeRect(x, y, cw, ch); G.fillStyle = '#2b3138'; G.textAlign = 'left'; G.fillText(c, x + 24, y + ch / 2 + 2); if (h > 0 && i > 0 && j !== 5) { G.fillStyle = `rgba(255,90,72,${.16 + .1 * Math.sin(u * 30 + i + j)})`; G.fillRect(x, y, cw, ch); } }));
    if (h > 0) { const k = out(h / .13); G.save(); G.translate(540, 1190); G.rotate(-.05); G.scale(lerp(.3, 1, back(h / .22)), lerp(.3, 1, back(h / .22))); rr(G, -440, -170, 880, 340, 30); fill(G, C.red); G.lineWidth = 14; G.strokeStyle = '#fff'; G.stroke(); G.fillStyle = '#fff'; G.font = F(800, 240); G.textAlign = 'center'; G.fillText('#REF!', 0, 14); G.restore(); } G.restore();
    const p = back(seg(u, .1, .45)); sticker(G, (g) => person(g, 'tom', { t, x: 540, y: lerp(2500, 1790, p), s: 1.2, tilt: h > 0 ? -.06 : .06, look: [0, -1], wide: h > 0 ? 1.3 : 1, hairUp: h > 0 ? 1.4 : 0, browA: 1, brow: [1, 1], mouth: 'flat', L: h > 0 ? [-190, -150, 1] : null, R: h > 0 ? [190, -150, -1] : null }));
  });
  const boat = (g, x, y, s, u, who) => { // a pletna: flat wooden boat with a striped canopy
    g.save(); g.translate(x, y + 9 * Math.sin(u * 2.4)); g.rotate(.018 * Math.sin(u * 2.1)); g.scale(s, s);
    for (const px of [-300, 300]) line(g, [[px, -20], [px * .94, -470]], 20, '#7a4a24'); g.save(); g.beginPath(); g.rect(-700, -1200, 1400, 1260); g.clip(); who(g); g.restore();
    g.beginPath(); g.moveTo(-390, -440); g.quadraticCurveTo(0, -590, 390, -440); g.lineTo(390, -396); for (let i = 0; i < 10; i++) g.quadraticCurveTo(390 - 78 * i - 39, -346, 390 - 78 * (i + 1), -396); g.closePath(); fill(g, '#fff'); g.save(); g.clip(); for (let i = 0; i < 5; i++) { g.fillStyle = C.red; g.fillRect(-390 + i * 156, -620, 78, 300); } g.restore();
    g.beginPath(); g.moveTo(-470, -70); g.quadraticCurveTo(0, 10, 470, -78); g.quadraticCurveTo(420, 120, 300, 140); g.lineTo(-300, 140); g.quadraticCurveTo(-420, 120, -470, -70); fill(g, '#a9672f'); g.save(); g.clip(); for (const k of [30, 84]) { g.beginPath(); g.moveTo(-480, -80 + k); g.quadraticCurveTo(0, k + 16, 480, -88 + k); g.lineWidth = 7; g.strokeStyle = '#7d4819'; g.stroke(); } g.restore(); g.beginPath(); g.moveTo(-470, -70); g.quadraticCurveTo(0, 10, 470, -78); g.lineWidth = 22; g.strokeStyle = '#d99a52'; g.stroke(); g.restore(); };
  const water = (y, u, a = .8) => { for (let i = 0; i < 9; i++) { G.beginPath(); const yy = y + i * 24, w = 480 - i * 30, o = Math.sin(u * 2 + i) * 26; G.moveTo(540 - w + o, yy); G.quadraticCurveTo(540 + o, yy + 16, 540 + w + o, yy); G.lineWidth = 9 - i * .7; G.strokeStyle = `rgba(215,255,250,${a * (.55 - i * .05)})`; G.stroke(); } };
  scene(at('d1') - .14, async (t, u) => { // K: nine o'clock, the boat
    const im = await bgFrame('d', Math.floor(u * 30)); bg(im, 1.02 + .05 * u, .5, .3); const by = 1690, bx = lerp(700, 520, ease(u / 2.7)); 
    sticker(G, (g) => boat(g, bx, by, .98, u, (g) => person(g, 'nina', { t, x: -40, y: -150, s: .82, tilt: .06, look: [.6, -.5], blink: blink(u, 2.4, 1), brow: [.6, .6], mouth: 'grin', R: [u > 1.2 ? 230 : 160, u > 1.2 ? -90 + 26 * Math.sin(u * 13) : 300, 1], L: [-120, 330, 1] }))); water(1812, u);
    const b = back(seg(u, .12, .42)), k = 1 - ease(seg(u, 2.2, 2.45)) * 0; if (b > 0) { const w = 960, s = w / 1080, hh = 218 * 3 * s * .98; G.save(); G.translate(540, 810 + (1 - b) * -900); G.rotate(.012); G.fillStyle = 'rgba(2,12,10,.3)'; rr(G, -w / 2 + 8, -hh / 2 + 20, w, hh, 40); G.fill(); rr(G, -w / 2, -hh / 2, w, hh, 40); fill(G, '#fdf9f0'); G.save(); G.clip(); G.drawImage(IMG.boat, 0, 6 * 3, 1080, 214 * 3, -w / 2, -hh / 2, w, 214 * 3 * s); G.restore(); G.translate(-w / 2, -hh / 2); ring(72, 18, 150, 78, seg(u, .5, .75)); ring(322, 240, 580, 150, seg(u, 1.45, 1.7)); G.restore(); }
  });
  scene(at('d2') - .1, async (t, u) => { // L: two hours late
    bg(await bgFrame('l', Math.floor(u * 30)), 1.04 + .03 * u, .5, .4); const b = back(seg(u, .12, .4));
    tab(G, 380, 800, 620, 380, 'Best time to go:', { sc: Math.max(b, .001), rot: -.05, n: 'tab 27', z: 60, bare: 1, body: (g) => { const k = back(seg(u, 1.15, 1.4)); g.save(); g.translate(0, 92); g.scale(k, k); g.fillStyle = C.green; g.font = F(800, 150); g.textAlign = 'center'; g.fillText('7:00', 0, 0); g.restore(); } });
    G.save(); G.translate(856, 940); G.rotate(.06); G.scale(b, b); oval(G, 10, 18, 158); G.fillStyle = 'rgba(2,12,10,.3)'; G.fill(); oval(G, 0, 0, 158); fill(G, C.red); oval(G, 0, 0, 130); fill(G, '#fff'); for (let i = 0; i < 12; i++) { G.save(); G.rotate(i * Math.PI / 6); line(G, [[0, -112], [0, i % 3 ? -102 : -92]], 9, C.ink); G.restore(); } const mn = seg(u, 0, 2.6) * .35; G.save(); G.rotate(-Math.PI / 2 + mn / 12); line(G, [[0, 10], [0, -62]], 17, C.ink); G.restore(); G.save(); G.rotate(mn); line(G, [[0, 14], [0, -92]], 11, C.ink); G.restore(); oval(G, 0, 0, 13); fill(G, C.red); G.restore();
    const see = u > 1.35; sticker(G, (g) => { person(g, 'tom', { t, x: 520, y: 1520, s: 1.22, tilt: see ? -.1 : .1, look: see ? [.75, -.9] : [-.5, -.6], lid: see ? 0 : .42, wide: see ? 1.2 : 1, hairUp: 1.2, browA: see ? 1 : .2, brow: see ? [1, 1] : [0, 0], mouth: see ? 'sad' : 'flat', L: [-120, 330, 1], R: [140, 340, -1], top: (g) => { g.beginPath(); g.moveTo(-240, 190); g.quadraticCurveTo(0, 120, 240, 190); g.lineTo(250, 640); g.lineTo(-250, 640); g.closePath(); fill(g, '#3b6fb5'); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-250, 260 + i * 90); g.quadraticCurveTo(0, 210 + i * 90, 250, 260 + i * 90); g.lineWidth = 9; g.strokeStyle = '#2d568e'; g.stroke(); } g.beginPath(); g.moveTo(-240, 190); g.quadraticCurveTo(0, 120, 240, 190); g.lineWidth = 34; g.strokeStyle = C.gold; g.stroke(); } }); });
  });
  const POP = at('e1') - .12 + 3.0 - .1; // time of the pop-up (absolute)
  scene(at('e1') - .12, async (t, u) => { // M: he closes it. Almost.
    const im = await bgFrame('e', Math.floor(u * 30)); const pu = t - POP; const [sx, sy] = pu > 0 && pu < .3 ? shake(t, 10 * (1 - pu / .3)) : [0, 0]; G.save(); G.translate(sx, sy); bg(im, 1 + .03 * u, .5, .4);
    const op = 1 - ease(seg(u, 1.0, 1.55)), calm = u > 1.6 && pu < 0, sus = pu > .25, reach = ease(seg(pu, .45, 1.0)), stop = t > at('e3') - .02;
    sticker(G, (g) => boat(g, 540, 1660, 1.12, u, (g) => {
      person(g, 'nina', { t, x: 170, y: -150, s: .8, flip: 1, tilt: stop ? .12 : sus ? .05 : -.02, look: sus ? [.9, stop ? .1 : -.4] : [calm ? -.1 : .7, calm ? -.4 : .2], blink: calm ? seg(u, 1.9, 2.05) : blink(u, 2.6), lid: sus ? .32 : .05, browA: stop ? -1 : 0, brow: sus ? [.1, .1] : [.5, .5], mouth: sus ? 'flat' : 'smile', L: [-110, 330, 1], R: stop ? [250, 120, 1, { point: 1 }] : [130, 340, -1] });
      person(g, 'tom', { t, x: -170, y: -160, s: .8, tilt: calm ? -.05 : sus ? .04 : .08, look: sus ? [stop ? .95 : .5, stop ? .1 : -.95] : [0, calm ? -.3 : .8], blink: calm ? seg(u, 1.8, 1.95) : 0, wide: sus ? 1.2 : 1, browA: calm ? 0 : .8, brow: sus ? [.9, .9] : [.3, .3], mouth: calm ? 'smile' : sus ? (stop ? 'wave' : 'o') : 'flat', R: sus ? [120, 330, -1] : [150, lerp(120, 200, ease(seg(u, .7, 1.5))), -1], L: sus ? null : [-150, lerp(120, 200, ease(seg(u, .7, 1.5))), 1], top: (g) => laptop(g, 0, 148, .8, op) });
    })); water(1812, u);
    if (pu > -.02) { const b = back(seg(pu, 0, .22)); popup(b, reach > .9 ? 1 : 0); if (sus) sticker(G, (g) => { g.translate(0, 9 * Math.sin(u * 2.4)); g.scale(.9, .9); arm(g, 232, 1762, lerp(330, 372, reach), lerp(1640, 1235 + 9 * Math.sin(t * 24), reach), -1, '#f2a71b', '#b9700c', '#f6c9a4', { point: 1, len: lerp(172, 300, reach) }); }); } G.restore();
  });
  const popup = (b, hov) => { if (b <= 0) return; G.save(); G.translate(560, 930); G.scale(b, b); G.fillStyle = 'rgba(2,12,10,.35)'; rr(G, -390, -170, 800, 370, 40); G.fill(); rr(G, -400, -190, 800, 370, 40); fill(G, '#fff'); G.fillStyle = '#101820'; G.font = F(800, 74); G.textAlign = 'center'; G.textBaseline = 'middle'; G.fillText('Restore 31 tabs?', 0, -96); rr(G, -350, 10, 340, 120, 60); fill(G, hov ? '#2a63d6' : '#3c7df0'); if (hov) { G.lineWidth = 10; G.strokeStyle = C.gold; G.stroke(); } rr(G, 20, 10, 330, 120, 60); fill(G, '#e6ebef'); G.font = FT(800, 48); G.fillStyle = '#fff'; G.fillText('Restore', -180, 74); G.fillStyle = '#101820'; G.fillText('No', 185, 74); G.restore(); };
  scene(at('z1') - .18, async (t, u) => { // N: where to go
    bg(await bgFrame('z', Math.floor(u * 30)), 1.04 + .015 * u, .5, .4); const g0 = G.createLinearGradient(0, 200, 0, 1080); g0.addColorStop(0, 'rgba(4,32,27,.72)'); g0.addColorStop(.75, 'rgba(4,32,27,.45)'); g0.addColorStop(1, 'rgba(4,32,27,0)'); G.fillStyle = g0; G.fillRect(0, 0, W, 1080);
    const row = (txt, y, z, col, a, f = F) => { const k = back(seg(u, a, a + .25)); if (k <= 0) return; G.save(); G.translate(540, y); G.scale(k, k); G.font = f(800, z); G.textAlign = 'center'; G.textBaseline = 'middle'; G.lineJoin = 'round'; G.lineWidth = z * .2; G.strokeStyle = C.ink; G.strokeText(txt, 0, 0); G.fillStyle = col; G.fillText(txt, 0, 0); G.restore(); };
    row('Plan yours free', 330, 112, '#fff', 0); const k = back(seg(u, .75, 1.05)); if (k > 0) { G.save(); G.translate(540, 512); G.rotate(-.02); G.scale(k, k); rr(G, -455, -98, 910, 196, 46); fill(G, C.gold); G.lineWidth = 12; G.strokeStyle = C.cream; G.stroke(); G.fillStyle = C.ink; G.font = F(800, 116); G.textAlign = 'center'; G.textBaseline = 'middle'; G.fillText('roamgem.com', 0, 4); G.restore(); }
    row('Your days, stops and costs. No account.', 688, 48, '#fff', 1.3, FT);
    const s = back(seg(u, 1.9, 2.2)); if (s > 0) { G.save(); G.translate(540, 830); G.scale(s, s); rr(G, -350, -54, 700, 108, 54); fill(G, C.cream); G.fillStyle = C.ink; G.font = FT(800, 46); G.textAlign = 'center'; G.textBaseline = 'middle'; G.fillText('Know a Tom? Send him this.', 0, 3); G.restore(); }
    const fly = seg(u, .1, .75), lx = lerp(330, 1300, fly), ly = 1300 - 1500 * fly + 1500 * fly * fly;
    sticker(G, (g) => boat(g, 540, 1660, 1.12, u + 5, (g) => {
      person(g, 'nina', { t, x: 170, y: -150, s: .8, flip: 1, tilt: -.05, look: [u > 1 ? 0 : .6, 0], blink: blink(u, 1.9, .4), brow: [.6, .6], mouth: 'grin', R: [150, 330, -1], L: [-110, 330, 1] });
      person(g, 'tom', { t, x: -170, y: -160, s: .8, tilt: .05, look: u < .9 ? [.8, -.6] : [.6, .7], blink: blink(u, 2.2, .1), brow: [.5, .5], mouth: 'grin', L: [-110, 330, 1], R: [170, 200, -1], top: (g) => phoneProp(g, 236, 140, 1.05, .1) });
    })); water(1812, u + 5);
    if (u < .5) { G.globalAlpha = 1 - u / .5; G.save(); G.translate(900 * ease(u / .5), 0); popup(1, 0); G.restore(); G.globalAlpha = 1; }
  });
}
async function draw(t) { const s = SC.filter((q) => q.a <= t + 1e-6).pop(); G.setTransform(1, 0, 0, 1, 0, 0); G.globalAlpha = 1; await s.f(t, t - s.a); G.setTransform(1, 0, 0, 1, 0, 0); G.globalAlpha = 1; caption(t);
  const last = CUTS.filter((c) => c <= t && c > 0).pop(); if (last !== undefined && t - last < .067 && [1, 4, 9].includes(CUTS.indexOf(last))) { G.fillStyle = `rgba(255,255,255,${.5 * (1 - (t - last) / .067)})`; G.fillRect(0, 0, W, H); } }
async function init(v) { V = v; G = document.getElementById('c').getContext('2d'); G.imageSmoothingQuality = 'high'; const d = await (await fetch('/w/vo/tl.json')).json(); d.lines.forEach((l) => (TL[l.key] = l)); TOTAL = d.total;
  await Promise.all([['Brico', 'bricolage-grotesque', 800], ['Brico', 'bricolage-grotesque', 700], ['Fig', 'figtree', 600], ['Fig', 'figtree', 800]].map(async ([n, f, w]) => { const q = new FontFace(n, `url(/w/fonts/${f}-latin-${w}-normal.woff2)`, { weight: String(w) }); await q.load(); document.fonts.add(q); }));
  for (const n of ['form0', 'form1', 'form2', 'form3', 'd1head', 'd2head', 'd3head', 'sleep', 'cost', 'boat', 'jam_fg']) { const i = new Image(); i.src = `/w/assets/${n}.png`; await i.decode(); IMG[n] = i; } { const i = new Image(); i.src = '/w/assets/jam_sky.jpg'; await i.decode(); IMG.jam_sky = i; }
  build(); return { total: TOTAL, cuts: CUTS }; }
