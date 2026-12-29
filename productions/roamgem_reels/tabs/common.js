/* Tom & Nina: what every episode shares (from episode 2 on). An episode file sets EP = { bg:{name:frames}, img:[files in assets/],
   cap:{key:[A,B]}, flash:[scene numbers], sub, build() }. Loaded after kit.js; times come from the voice (vo/tl.json). */
let G, V = 'a', TL = {}, IMG = {}, TOTAL = 0, CUTS = [], EP = {};
const SC = [], at = (k) => TL[k].start, end = (k) => TL[k].end;
const scene = (a, f) => { SC.push({ a, f }); CUTS.push(a); };
const bgCache = {};
async function bgFrame(n, i) { const k = `${n}/${String(Math.max(1, Math.min(EP.bg[n], Math.floor(i) + 1))).padStart(4, '0')}`; if (bgCache.k !== k) { const im = new Image(); im.src = `/w/bg/${k}.jpg`; await im.decode(); bgCache.k = k; bgCache.im = im; } return bgCache.im; }
/** background with a 20 px margin so a shake never shows an edge */
function bg(im, z = 1, cx = .5, cy = .5, dark = 0) { const w = W / z, h = H / z; G.drawImage(im, (W - w) * clamp(cx), (H - h) * clamp(cy), w, h, -20, -20, W + 40, H + 40); if (dark) { G.fillStyle = `rgba(3,14,20,${dark})`; G.fillRect(-20, -20, W + 40, H + 40); } }
const shake = (t, a) => [Math.sin(t * 61) * a, Math.cos(t * 47) * a];
const blink = (t, p = 2.7, o = 0) => { const k = ((t + o) % p); return k < .12 ? 1 - Math.abs(k - .06) / .06 : 0; };
const text = (g, s, x, y, z, col, o = {}) => { g.save(); g.font = (o.f || F)(o.w || 800, z); g.textAlign = o.al || 'center'; g.textBaseline = 'middle'; if (o.st) { g.lineJoin = 'round'; g.lineWidth = z * .22; g.strokeStyle = o.st; g.strokeText(s, x, y); } g.fillStyle = col; g.fillText(s, x, y); g.restore(); };

/** captions: top of the frame, clear of the Shorts and Reels buttons; *gold*; " |word" = new row; the first line stands from frame 1 */
function caption(t) {
  const ks = Object.keys(EP.cap).filter((k, i) => !i || at(k) - .06 <= t), k = ks[ks.length - 1], nx = Object.keys(TL)[Object.keys(TL).indexOf(k) + 1];
  const stop = Math.min(end(k) + .5, nx ? at(nx) - .06 : 99, CUTS.find((c) => c > at(k) + .1) ?? 99, POP); if (t >= stop && !(k === 'e3' && t < end(k) + .3)) return;
  const u = t - at(k) + .06, txt = EP.cap[k][V === 'a' ? 0 : 1], z = V === 'a' ? 82 : 104, maxw = 930, first = k === Object.keys(EP.cap)[0];
  G.font = F(800, z); let gold = false; const brk = txt.includes('|'), ws = txt.split(' ').map((w) => { const nl = w.startsWith('|'); if (nl) w = w.slice(1); if (w.startsWith('*')) gold = true; const r = { w: w.replace(/\*/g, ''), gold, nl }; if (w.endsWith('*')) gold = false; r.l = G.measureText(r.w).width; return r; });
  const sp = z * .24, tot = ws.reduce((a, w) => a + w.l + sp, -sp), n = Math.ceil(tot / maxw); let rows = [[]], x = 0;
  for (const w of ws) { if (x > 0 && (w.nl || x + w.l > maxw + 60 || (!brk && rows.length < n && x + w.l * .55 > tot / n))) { rows.push([]); x = 0; } rows[rows.length - 1].push(w); x += w.l + sp; }
  G.textBaseline = 'middle'; G.textAlign = 'left'; G.lineJoin = 'round'; let i = 0, tiny = Math.min(.13, (end(k) - at(k)) * .5 / ws.length);
  rows.forEach((r, j) => { const rw = r.reduce((a, w) => a + w.l + sp, -sp); let px = W / 2 - rw / 2; for (const w of r) { const a = first ? 1 : back(seg(u, i * tiny, i * tiny + .2)), y = 340 + (j - (rows.length - 1) / 2) * z * 1.1 + (V === 'b' ? 20 : 0);
    if (a > 0) { G.save(); G.translate(px + w.l / 2, y); G.scale(a, a); G.lineWidth = z * .26; G.strokeStyle = C.ink; G.strokeText(w.w, -w.l / 2, 0); G.fillStyle = w.gold ? C.gold : '#fff'; G.fillText(w.w, -w.l / 2, 0); G.restore(); } px += w.l + sp; i++; } });
}
function place(txt, u) { const k = out(seg(u, .1, .45)); if (!k) return; G.font = FT(800, 34); const w = G.measureText(txt).width + 86; G.save(); G.translate(-w * (1 - k), 0); rr(G, 60, 132, w, 62, 31); fill(G, C.ink); oval(G, 94, 163, 9); fill(G, C.gold); G.fillStyle = '#fff'; G.textAlign = 'left'; G.textBaseline = 'middle'; G.fillText(txt, 116, 165); G.restore(); }

/** the live page on a big phone (img = a 3x capture, 1080 px wide; sy = css px to scroll) */
function phoneScreen(img, o) { const x = o.x ?? 110, w = o.w ?? 860, y = o.y, h = o.h ?? 1200, sc = w / 1080; G.save(); G.translate(x + w / 2, y + h / 2); G.rotate(o.rot || 0); G.translate(-w / 2, -h / 2);
  for (const [q, a] of [[30, .1], [18, .14]]) { rr(G, -14 + q * .3, -14 + q, w + 28, h + 28, 80); G.fillStyle = `rgba(2,12,10,${a})`; G.fill(); }
  rr(G, -18, -18, w + 36, h + 36, 84); fill(G, '#0d1614'); rr(G, 0, 0, w, h, 66); G.save(); G.clip(); G.fillStyle = '#f5f0e6'; G.fillRect(0, 0, w, h);
  if (o.draw) o.draw(w, h, sc); else G.drawImage(img, 0, (o.sy || 0) * 3, 1080, h / sc, 0, 0, w, h); o.over?.(w, h, sc * 3); G.restore(); G.restore(); }
/** a cut from the live page as a paper card, centre x,y, width w */
function pageCard(img, x, y, w, k, rot = 0, col = C.gold) { if (k <= 0) return; const h = img.height * w / img.width; G.save(); G.translate(x, y); G.rotate(rot); G.scale(k, k); G.fillStyle = 'rgba(2,12,10,.3)'; rr(G, -w / 2 + 6, -h / 2 + 18, w, h, 40); G.fill(); rr(G, -w / 2, -h / 2, w, h, 40); fill(G, '#fdf9f0'); G.save(); G.clip(); G.drawImage(img, -w / 2, -h / 2, w, h); G.restore(); rr(G, -w / 2, -h / 2, w, h, 40); G.lineWidth = 9; G.strokeStyle = col; G.stroke(); G.restore(); }
function ring(x, y, w, h, k, col = C.gold) { if (k <= 0) return; const q = 40 * (1 - out(k)); G.globalAlpha = clamp(k * 2); rr(G, x - q, y - q, w + 2 * q, h + 2 * q, 30); G.lineWidth = 12; G.strokeStyle = col; G.stroke(); G.globalAlpha = 1; }
function finger(x, y, k) { if (k < -.35 || k > .5) return; const yy = y + (k < 0 ? 220 * (1 - out((k + .35) / .3)) : 0); if (k >= 0) { oval(G, x, y, 40 + 190 * out(k / .5)); G.lineWidth = 12; G.strokeStyle = `rgba(255,198,79,${1 - k / .5})`; G.stroke(); } oval(G, x, yy, k >= 0 && k < .12 ? 36 : 44); G.fillStyle = 'rgba(255,198,79,.9)'; G.fill(); G.lineWidth = 7; G.strokeStyle = '#fff'; G.stroke(); }
function stars(x, y, u, r = 30, gap = 64) { for (let i = 0; i < 5; i++) { const s = back(seg(u, i * .07, .18 + i * .07)); G.save(); G.translate(x + i * gap, y); G.scale(s, s); G.beginPath(); for (let q = 0; q < 10; q++) { const R = q % 2 ? r * .43 : r, a = q * Math.PI / 5 - Math.PI / 2; G.lineTo(Math.cos(a) * R, Math.sin(a) * R); } G.closePath(); fill(G, '#f2a71b'); G.restore(); } }
/** rating card; only for the gem a visitor sees for free */
function ratingCard(x, y, k, u, score, who, l3) { if (k <= 0) return; G.save(); G.translate(x, y); G.rotate(-.045); G.scale(k, k); G.fillStyle = 'rgba(2,12,10,.3)'; rr(G, -290, -128, 590, 300, 40); G.fill(); rr(G, -300, -146, 590, 300, 40); fill(G, C.cream); text(G, score, -266, -62, 118, C.ink, { al: 'left' }); stars(-40, -66, u - .2); text(G, who, -264, 28, 36, C.green, { al: 'left', f: FT }); text(G, l3, -264, 88, 32, '#5d6b68', { al: 'left', f: FT, w: 600 }); G.restore(); }
/** the flood of tabs around Tom: n of them, from time t0 */
const DOT = ['#ff5a48', '#2f9e74', '#3c7df0', '#f2a71b', '#9b59d0'];
function tabStorm(u, n, names, o = {}) { for (let i = 0; i < n; i++) { const t0 = (o.t0 ?? -.75) + i * (o.step ?? .1), k = seg(u, t0, t0 + .2); if (k <= 0) continue; const side = i % 2 ? 1 : -1, ang = rnd(i + 4) * 6.28, tx = 540 + side * (190 + 290 * rnd(i + 9)), ty = (o.y ?? 700) + (o.h ?? 900) * rnd(i * 3 + 1), b = back(k);
  tab(G, lerp(tx + Math.cos(ang) * 900, tx, b), lerp(ty + Math.sin(ang) * 900, ty, b) + (o.dy?.(i) || 0), 450, 280, names[i % names.length], { rot: side * .03 + (rnd(i + 20) - .5) * .26 + (o.dr?.(i) || 0), n: 'tab ' + (i + 5), dot: DOT[i % 5], sc: .95 + rnd(i + 7) * .2 }); } }

// ---- the running joke: the laptop closes, "Restore 31 tabs?", Tom's finger goes, Nina: "Don't, Tom." ----
let POP = 99; // absolute time of the pop-up; an episode sets it (e1 end + about .55)
function popup(b, hov, y = 930) { if (b <= 0) return; G.save(); G.translate(560, y); G.scale(b, b); G.fillStyle = 'rgba(2,12,10,.35)'; rr(G, -390, -170, 800, 370, 40); G.fill(); rr(G, -400, -190, 800, 370, 40); fill(G, '#fff'); text(G, 'Restore 31 tabs?', 0, -96, 74, '#101820'); rr(G, -350, 10, 340, 120, 60); fill(G, hov ? '#2a63d6' : '#3c7df0'); if (hov) { G.lineWidth = 10; G.strokeStyle = C.gold; G.stroke(); } rr(G, 20, 10, 330, 120, 60); fill(G, '#e6ebef'); text(G, 'Restore', -180, 74, 48, '#fff', { f: FT }); text(G, 'No', 185, 74, 48, '#101820', { f: FT }); G.restore(); }
/** Tom's long arm over everything: from shoulder x,y to the Restore button; pu = seconds since the pop-up */
function reachArm(pu, t, x, y, py = 930) { const r = ease(seg(pu, .3, .8)); if (r <= 0) return 0; sticker(G, (g) => { g.scale(.9, .9); arm(g, x / .9, y / .9, lerp(x / .9 + 60, 372, r), lerp(y / .9 - 60, (py + 180) / .9 + 9 * Math.sin(t * 24), r), -1, '#f2a71b', '#b9700c', '#f6c9a4', { point: 1, len: lerp(172, Math.max(300, Math.hypot(x / .9 - 372, y / .9 - (py + 180) / .9) * .56), r) }); }); return r; }
/** the end card's words; the scene under it belongs to the episode */
function endWords(u, sub = EP.sub || 'Your days, stops and costs. No account.') {
  const g0 = G.createLinearGradient(0, 200, 0, 1080); g0.addColorStop(0, 'rgba(4,32,27,.72)'); g0.addColorStop(.75, 'rgba(4,32,27,.45)'); g0.addColorStop(1, 'rgba(4,32,27,0)'); G.fillStyle = g0; G.fillRect(0, 0, W, 1080);
  const row = (txt, y, z, col, a, f = F) => { const k = back(seg(u, a, a + .25)); if (k <= 0) return; G.save(); G.translate(540, y); G.scale(k, k); text(G, txt, 0, 0, z, col, { f, st: C.ink }); G.restore(); };
  row('Plan yours free', 330, 112, '#fff', 0); const k = back(seg(u, .6, .9)); if (k > 0) { G.save(); G.translate(540, 512); G.rotate(-.02); G.scale(k, k); rr(G, -455, -98, 910, 196, 46); fill(G, C.gold); G.lineWidth = 12; G.strokeStyle = C.cream; G.stroke(); text(G, 'roamgem.com', 0, 4, 116, C.ink); G.restore(); }
  row(sub, 688, 48, '#fff', 1.1, FT); const s = back(seg(u, 1.6, 1.9)); if (s > 0) { G.save(); G.translate(540, 830); G.scale(s, s); rr(G, -350, -54, 700, 108, 54); fill(G, C.cream); text(G, 'Know a Tom? Send him this.', 0, 3, 46, C.ink, { f: FT }); G.restore(); }
  if (u < .5) { G.save(); G.globalAlpha = 1 - u / .5; G.translate(900 * ease(u / .5), 0); popup(1, 0); G.restore(); }
}

async function draw(t) { const s = SC.filter((q) => q.a <= t + 1e-6).pop(); G.setTransform(1, 0, 0, 1, 0, 0); G.globalAlpha = 1; await s.f(t, t - s.a); G.setTransform(1, 0, 0, 1, 0, 0); G.globalAlpha = 1; caption(t);
  const last = CUTS.filter((c) => c <= t && c > 0).pop(); if (last !== undefined && t - last < .067 && (EP.flash || []).includes(CUTS.indexOf(last))) { G.fillStyle = `rgba(255,255,255,${.5 * (1 - (t - last) / .067)})`; G.fillRect(0, 0, W, H); } }
async function init(v) { V = v; G = document.getElementById('c').getContext('2d'); G.imageSmoothingQuality = 'high'; const d = await (await fetch('/w/vo/tl.json')).json(); d.lines.forEach((l) => (TL[l.key] = l)); TOTAL = d.total;
  await Promise.all([['Brico', 'bricolage-grotesque', 800], ['Fig', 'figtree', 600], ['Fig', 'figtree', 800]].map(async ([n, f, w]) => { const q = new FontFace(n, `url(/k/fonts/${f}-latin-${w}-normal.woff2)`, { weight: String(w) }); await q.load(); document.fonts.add(q); }));
  for (const n of EP.img || []) { const i = new Image(); i.src = `/w/assets/${n}`; await i.decode(); IMG[n.replace(/\..*/, '')] = i; }
  EP.build(); return { total: TOTAL, cuts: CUTS }; }
