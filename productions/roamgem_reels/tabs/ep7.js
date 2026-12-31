/* Episode 7: Split to Dubrovnik, "Tom's map is missing a bridge." (31 Dec 2026)
   Trip: roamgem.com/trips/cmyb115rl003dfyytkbf40ksb, planned live as our own traffic (2 days by car, hotels, 8 to 10 June 2027). Read from the live page:
   day 1 Split to Dubrovnik 235 km, 3 h 00; 19:00 "Stroll Dubrovnik Old Town and waterfront dinner"; day 2, 13:00 "Walk the City Walls & visit Lokrum Island",
   19:00 "Sunset cable car ride & dinner in Dubrovnik"; gem of day 2: Lookout Elaphites, rated 4.9 by 158 Google reviewers. The page's own map (zoomed in, nothing
   changed) shows the route over the sea to Peljesac, past Neum. The Peljesac Bridge opened on 26 July 2022 (European Commission, Wikipedia), so a map from 2019 does not have it;
   the old coast road crosses Bosnia and Herzegovina at Neum, with a border check in and out.
   Tabs for papers, the stamp and the mirror are jokes; no country, uniform or officer is shown. Footage: Pixabay 94167, 12864 (both Dubrovnik). Bridge, border post, cable car and lookout: own drawings.
   World: one long sunset and a white bridge. Camera: pulls back, looks down on a map, rides along the bridge. Music: 3 + 3 + 2 on mandolin, a stamp on the beat. */
EP = { bg: { d: 150, e: 269, s: 150 }, img: ['map.png', 'drive.png', 'old.png', 'walls.png', 'cable.png', 'gem.png'], flash: [3],
  cap: {
    h1: ["Tom's map to |*Dubrovnik* is missing |*a bridge.*", "Tom's map to |*Dubrovnik* |has *no bridge.*"], h2: ["It's from *2019.*", "It's from |*2019.*"],
    r1: ['So he drives through |*another country.*', 'So he drives |through *another |country.*'], r2: ['The border asks for |*papers.* Tom has *tabs.*', 'Border: *papers.* |Tom: *tabs.*'],
    n1: ["Nina's plan goes |*over the bridge.*", "Nina's plan goes |*over the bridge.*"], n2: ['Split to Dubrovnik. |*No border.*', 'Split to Dubrovnik. |*No border.*'],
    p1: ["By seven, she's in |*the old town.*", '19:00 |*The old town.*'], t1: ['Tom is at the |*second border.*', 'Tom: |*second border.*'],
    p2: ['Day 2: *the city walls.* |Then the *cable car.*', 'Day 2: *city walls,* |then *cable car.*'], g1: ['Her gem: a lookout, |*4.9 stars.*', 'Her gem: |*4.9 stars.*'],
    t2: ['Tom sees |*the sunset,* too.', 'Tom sees |*the sunset,* too.'], t3: ['*In his mirror.*', '*In his mirror.*'],
    e1: ['Tom closes the laptop.', 'Tom closes the laptop.'], e3: ["*Don't, Tom.*", "*Don't, Tom.*"] },
  build() {
    const tomIn = (t, o) => (g) => { person(g, 'tom', { t, x: 0, y: -70, s: .84, L: [-96, 300, 1], R: [96, 300, -1], ...o }); g.save(); g.translate(0, 40); oval(g, 0, 0, 150, 60); g.lineWidth = 30; g.strokeStyle = '#1c2628'; g.stroke(); g.restore(); };
    const paper = (g, w, h) => { g.fillStyle = '#f4e6c3'; g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, -h / 2 + 14); g.lineTo(w / 2 - 8, h / 2); g.lineTo(-w / 2 + 10, h / 2 - 12); g.closePath(); g.fill(); g.save(); g.clip(); // the old map: two coasts, a road that stops at the water
      g.fillStyle = '#9ed0de'; g.fillRect(-w / 2, -h / 2, w, h); g.beginPath(); g.moveTo(-w / 2, -h / 2 - 10); g.lineTo(w / 2, -h / 2 - 10); g.lineTo(w / 2, h * .06); g.bezierCurveTo(w * .3, -h * .06, w * .12, -h * .02, -w * .02, -h * .12); g.bezierCurveTo(-w * .2, -h * .2, -w * .34, -h * .16, -w / 2, -h * .28); g.closePath(); fill(g, '#efdca8'); g.beginPath(); g.moveTo(-w / 2, h * .16); g.bezierCurveTo(-w * .2, h * .1, w * .04, h * .2, w / 2, h * .42); g.lineTo(w / 2, h / 2 + 10); g.lineTo(-w / 2, h / 2 + 10); g.closePath(); fill(g, '#efdca8');
      line(g, [[-w * .46, -h * .4], [-w * .22, -h * .3], [-w * .1, -h * .19]], 13, '#d2603f'); line(g, [[-w * .06, h * .19], [w * .1, h * .3], [w * .42, h * .47]], 13, '#d2603f'); g.setLineDash([16, 18]); line(g, [[-w * .095, -h * .15], [-w * .065, h * .15]], 7, '#7a6a55'); g.setLineDash([]); text(g, '?', -w * .02, 0, h * .2, '#d2603f'); for (const X of [-w / 4, 0, w / 4]) { g.fillStyle = 'rgba(90,60,20,.13)'; g.fillRect(X, -h / 2, 7, h); } g.fillStyle = 'rgba(90,60,20,.10)'; g.fillRect(-w / 2, 0, w, 7);
      oval(g, w * .3, -h * .3, h * .13); g.lineWidth = 9; g.strokeStyle = 'rgba(140,90,40,.35)'; g.stroke(); g.restore(); };
    const seaWorld = (y, t, sx) => { sunset(G, y, sx); dusk(G, y, t, sx); };

    scene(0, async (t) => { // he studies the map; the bridge stands right behind him
      const h2 = at('h2'), k = ease(seg(t, 1.5, 2.35)), z = lerp(1.32, 1, k); seaWorld(1130, t, 250); G.save(); G.translate(540, 1500); G.scale(z, z); G.translate(-540, -1500 + lerp(-60, 0, k)); bridge(G, 830, 150 + t * 10, .92, 1200); G.restore(); G.beginPath(); G.moveTo(-40, H); G.lineTo(-40, 1560); G.quadraticCurveTo(500, 1470, W + 40, 1580); G.lineTo(W + 40, H); fill(G, '#5c6f4c');
      const tap = t > h2, tw = back(seg(t, h2 - .05, h2 + .2)); sticker(G, (g) => { const y = lerp(1300, 1380, k), mw = lerp(820, 740, k); person(g, 'tom', { t, x: 540, y, s: lerp(1.12, 1, k), tilt: -.04 + .03 * Math.sin(t * 2), look: [Math.sin(t * 3.2) * .6, .9], blink: blink(t, 1.9, .5), brow: tap ? [.9, .9] : [.2, .7], browA: tap ? 1 : 0, mouth: tap ? 'flat' : 'wave', sweat: tap ? 1 : 0, hairUp: .6, front: (q) => { q.save(); q.translate(0, 300); q.rotate(.02 * Math.sin(t * 2.6)); paper(q, mw, 470); if (tw > 0) { q.save(); q.translate(mw * .27, 128); q.rotate(-.12); q.scale(tw * 1.0, tw); rr(q, -140, -62, 280, 124, 18); fill(q, '#fff8e4'); q.lineWidth = 12; q.strokeStyle = C.red; q.stroke(); text(q, '2019', 0, 4, 108, C.red); q.restore(); } q.restore(); }, L: [-mw / 2 + 4, 290, 1], R: [mw / 2 - 4, 300, -1] }); });
      place('CROATIA', V === 'b' ? t - h2 : t);
    });
    scene(at('r1') - .12, async (t, u) => { // from above: a strip of another country across the coast road
      const p = ease(seg(u, 0, 2.3)), cam = lerp(-500, 620, p); G.fillStyle = '#e5d6a6'; G.fillRect(-20, -20, W + 40, H + 40); G.save(); G.translate(0, cam);
      const by = [820, 260]; G.fillStyle = '#c9b6de'; G.fillRect(-20, by[1], W + 40, by[0] - by[1]); for (let i = 0; i < 26; i++) tree(G, 700 + rnd(i) * 420, -1000 + i * 130 + rnd(i + 3) * 60, 34 + rnd(i + 5) * 30); 
      G.beginPath(); G.moveTo(-40, -1600); G.lineTo(210, -1600); G.bezierCurveTo(130, -700, 330, -200, 220, 300); G.bezierCurveTo(130, 700, 330, 1000, 190, 2600); G.lineTo(-40, 2600); G.closePath(); fill(G, '#4fa7c4'); G.lineWidth = 26; G.strokeStyle = '#f7edcf'; G.stroke();
      const road = [[500, 2600], [500, 1100], [540, 700], [500, 300], [540, -200], [500, -1600]]; line(G, road, 190, '#5b656c'); G.setLineDash([60, 50]); line(G, road, 12, '#fff'); G.setLineDash([]);
      for (const y of by) { G.setLineDash([54, 34]); line(G, [[-20, y], [W + 20, y]], 22, '#7b4fa3'); G.setLineDash([]); } G.restore();
      const y0 = (by[0] + by[1]) / 2 + cam; if (y0 > 400 && y0 < 2100) { G.save(); G.translate(812, y0); G.rotate(-.05); rr(G, -230, -96, 460, 192, 30); fill(G, '#7b4fa3'); text(G, 'ANOTHER', 0, -38, 74, '#fff'); text(G, 'COUNTRY', 0, 40, 74, C.gold); G.restore(); }
      sticker(G, (g) => { g.translate(520 + Math.sin(u * 3) * 8, 1330); g.rotate(Math.sin(u * 3) * .03); g.scale(1.12, 1.12); carTop(g); });
    });
    const border = (t, u, o) => { G.save(); const [sx, sy] = o.hit != null && u > o.hit && u < o.hit + .16 ? shake(t, 9) : [0, 0]; G.translate(sx, sy); skyG(G, o.sky, 1300); G.beginPath(); G.moveTo(-40, 1350); G.bezierCurveTo(200, 980, 460, 1180, 700, 1040); G.lineTo(W + 40, 1160); G.lineTo(W + 40, 1500); G.lineTo(-40, 1500); fill(G, o.hill); G.fillStyle = o.road; G.fillRect(-20, 1340, W + 40, 700); };
    scene(at('r2') - .12, async (t, u) => { // papers, please. He has 31 of them.
      const tb = at('r2') + 1.72 - at('r2') + .12, hit = tb + .62; border(t, u, { hit, sky: ['#6b6ea8', '#e8a07f', '#ffd9a0'], hill: '#8a7f8f', road: '#6d6f78' });
      sticker(G, (g) => booth(g, 900, 1620, 1.1)); const c = out(seg(u, 0, .4)), x = lerp(-420, 380, c); sticker(G, (g) => carFront(g, x, 1440 + Math.sin(u * 34) * 2.4, .84, tomIn(t, { tilt: u > tb ? .06 : -.04, look: u > hit ? [.6, -.8] : [.9, -.4], wide: u > hit ? 1.2 : 1, blink: blink(u, 1.7, .4), brow: u > tb ? [.9, .9] : [.6, .6], browA: u > hit ? .9 : 0, mouth: u > hit ? 'o' : u > tb ? 'grin' : 'smile' }), { col: '#f2a71b', dark: '#b9700c' }));
      sticker(G, (g) => barrier(g, 830, 1800, 1840, 'STOP'));
      const n = back(seg(u, tb, tb + .28)); if (n > 0) { for (let i = 2; i >= 0; i--) tab(G, 420 + i * 34, lerp(1500, 830 - i * 40, n), 520, 330, ['Split to\nDubrovnik', 'border??\nforum', 'parking\nDubrovnik'][i], { rot: -.06 + i * .07, n: 'tab ' + (31 - i), dot: DOT[i], sc: 1.12 * n }); }
      const h = u < hit ? lerp(720, 850, ease(seg(u, hit - .16, hit))) : lerp(850, 730, ease(seg(u, hit + .12, hit + .4))); if (u > hit) { G.save(); G.translate(430, 860); G.rotate(-.14); rr(G, -230, -80, 460, 160, 22); G.lineWidth = 14; G.strokeStyle = C.red; G.fillStyle = 'rgba(255,255,255,.75)'; G.fill(); G.stroke(); text(G, 'NOT PAPERS', 0, 4, 70, C.red); G.restore(); } if (u > tb + .1) sticker(G, (g) => stamper(g, u < hit ? 480 : lerp(480, 790, seg(u, hit + .12, hit + .4)), h, 1.15, 880, 960)); G.restore();
    });
    scene(at('n1') - .12, async (t, u) => { // the long ride over the water
      const cam = u * 900; seaWorld(1240, t, 760); G.beginPath(); G.moveTo(-40, 1240); G.bezierCurveTo(200, 1120, 420, 1180, 640, 1210); G.lineTo(700, 1240); fill(G, '#5a4a72'); bridge(G, 1330, cam, 1.12, 1760); G.fillStyle = 'rgba(255,255,255,.95)'; G.fillRect(-20, 1282, W + 40, 10);
      const x = lerp(-420, 520, out(seg(u, 0, .8))); sticker(G, (g) => car(g, x, 1316 + Math.sin(t * 20) * 2, 1.7, '#ff5a48', { spin: u * 12, inside: (q) => { q.save(); q.beginPath(); q.moveTo(0, -220); q.lineTo(38, -220); q.bezierCurveTo(78, -218, 98, -180, 120, -134); q.lineTo(0, -134); q.closePath(); q.clip(); person(q, 'nina', { t, x: 50, y: -104, s: .33, look: [.8, -.1], blink: blink(u, 2.1, .4), mouth: 'grin', brow: [.6, .6] }); q.restore(); } })); sea(G, 1690, t, '#4b4f86', .75, 10); place('NINA, ON THE BRIDGE', u);
    });
    scene(at('n2') - .12, async (t, u) => { // the page's own map: straight over the water
      seaWorld(1240, t, 760); bridge(G, 1500, 300 + u * 200, .8, 1760); const w = 820, h = w * IMG.map.height / IMG.map.width, y = 1020; pageCard(IMG.map, 540, y, w, back(seg(u, .02, .34)), -.012); const s = w / IMG.map.width, mx = 540 - w / 2, my = y - h / 2; ring(mx + 322 * s * .985 + 24, my + 655 * s - 14, 104, 158, seg(u, .75, 1.0)); const f = back(seg(u, 1.15, 1.45)); pageCard(IMG.drive, 540, 1560, 700, f, .014);
    });
    scene(at('p1') - .12, async (t, u) => { // seven o'clock, day one
      bg(await bgFrame('e', u * 26), 1.04 + .02 * u, .5, .4); pageCard(IMG.old, 540, 640, 900, back(seg(u, .2, .5)), -.014); ring(108, 548, 190, 86, seg(u, .75, 1)); const n = back(seg(u, 0, .35)); sticker(G, (g) => person(g, 'nina', { t, x: 720, y: lerp(2500, 1470, n), s: 1.04, tilt: -.06, look: [-.6, -.7], blink: blink(u, 1.8, .4), brow: [.7, .7], mouth: 'grin', L: [-190, 60, -1], R: [150, 330, -1], front: (q) => { q.save(); q.translate(-196, 30); q.beginPath(); q.moveTo(-34, -40); q.lineTo(34, -40); q.lineTo(0, 90); q.closePath(); fill(q, '#d99a52'); oval(q, 0, -62, 46); fill(q, '#ffb3c1'); oval(q, 6, -122, 38); fill(q, '#fff3df'); q.restore(); } })); place('DUBROVNIK', u);
    });
    scene(at('t1') - .12, async (t, u) => { // the same window again, only darker
      const hits = [.35, .8, 1.25, 1.62], H0 = hits.filter((h) => u > h).pop(); border(t, u, { hit: H0, sky: ['#23264f', '#6a4a7a', '#c0705f'], hill: '#3d3a5c', road: '#454858' });
      sticker(G, (g) => booth(g, 900, 1620, 1.1, 1)); sticker(G, (g) => { rr(g, 804, 1300, 268, 170, 22); fill(g, '#fff'); text(g, 'BORDER', 938, 1346, 60, C.ink); text(g, 'NO. 2', 938, 1418, 66, C.red); });
      sticker(G, (g) => carFront(g, 350, 1480 + Math.sin(u * 34) * 2, .84, tomIn(t, { tilt: .12, look: [.6, -.7], lid: .4, blink: blink(u, 1.5, .4), brow: [.1, .5], mouth: 'flat' }), { col: '#f2a71b', dark: '#b9700c', lights: 1, glass: '#8fb6cc' })); sticker(G, (g) => barrier(g, 830, 1820, 1840, 'STOP'));
      const n = hits.filter((h) => u > h).length; for (let i = 0; i <= n; i++) { tab(G, 400 + (i % 2) * 26, 900 - i * 34, 480, 300, ['hotels', 'route', 'ferry?', 'which\nroad', 'tab 31'][i], { rot: (i % 2 ? .06 : -.05), n: 'tab ' + (27 + i), dot: DOT[i % 5], sc: 1.05 }); if (i < n) { G.save(); G.translate(470, 900 - i * 34); G.rotate(-.12); text(G, 'STAMP', 0, 20, 76, 'rgba(226,58,44,.9)'); G.restore(); } }
      const nx = hits.find((h) => u <= h) ?? 9, up = Math.min(1, Math.min((H0 != null ? u - H0 : 9), nx - u) / .14); sticker(G, (g) => stamper(g, 500, lerp(930 - n * 34, 730, ease(up)), 1.1, 880, 960)); G.restore();
    });
    const cc = at('p2') - .12 + 1.62; scene(at('p2') - .12, async (t, u) => { // on the walls
      bg(await bgFrame('d', u * 26), 1.04, .5, .5); pageCard(IMG.walls, 540, 640, 900, back(seg(u, .12, .42)), .012); ring(108, 562, 190, 86, seg(u, .7, .95)); const x = 300 + u * 190; sticker(G, (g) => { g.save(); g.beginPath(); g.rect(-20, -20, W + 40, 1756); g.clip(); person(g, 'nina', { t, x, y: 1440 - Math.abs(Math.sin(u * 7)) * 16, s: .92, lean: .03, tilt: -.04, look: [.8, -.2], blink: blink(u, 1.9, .5), brow: [.6, .6], mouth: 'grin', L: [-150, 300 + 40 * Math.sin(u * 7), 1], R: [150, 300 - 40 * Math.sin(u * 7), -1] }); g.restore(); }); sticker(G, (g) => rampart(g, 1640, '#d9c9a8', '#a8926c'));
    });
    scene(cc, async (t, u) => { // up at sunset
      bg(await bgFrame('s', 20 + u * 24), 1.05, .5, .3); const x = lerp(200, 700, u / 1.7), y = lerp(1420, 1180, u / 1.7); line(G, [[-40, 1060], [1120, 505]], 12, '#20282c'); sticker(G, (g) => cableCar(g, x, y + 10 * Math.sin(u * 4), .95, (q) => person(q, 'nina', { t, x: -10, y: 60, s: .74, look: [-.7, .1], blink: blink(u, 2, .4), brow: [.8, .8], mouth: 'grin', L: [-150, 200, 1], R: [130, 210, -1] }))); pageCard(IMG.cable, 540, 640, 900, back(seg(u, .1, .4)), -.012); ring(108, 556, 190, 86, seg(u, .6, .85));
    });
    scene(at('g1') - .12, async (t, u) => { // the gem on the road
      sunset(G, 1150, 240); dusk(G, 1040, t, 240); lookout(G, 1270, u * 22); const n = out(seg(u, 0, .5)); sticker(G, (g) => person(g, 'nina', { t, flip: 1, x: lerp(1400, 780, n), y: 1430, s: 1, lean: 0, tilt: -.08, look: [.7, -.5], blink: blink(u, 2.3, .5), brow: [.7, .7], mouth: 'grin', L: [-140, 300, 1], R: [240, -40, 1] })); 
      const w = 860, h = w * IMG.gem.height / IMG.gem.width; pageCard(IMG.gem, 530, 700, w, back(seg(u, .25, .57)), -.012); ring(530 - w / 2 + 70, 700 - h / 2 + 194, 700, 150, seg(u, 1.45, 1.7)); if (u > 1.7) stars(600, 700 - h / 2 + 56, u - 1.7, 32, 70); place('NEAR DUBROVNIK', u);
    });
    scene(at('t2') - .12, async (t, u) => { // a lovely sunset, and then the camera pulls back
      const cX = (q) => 540 + 250 * q * q, t3 = at('t3') - at('t2') + .12, k = ease(seg(u, t3 - .25, t3 + .15)), s = lerp(2.5 - .12 * u, 1, k) * (1 + .012 * Math.sin(u * 5)), cx = 560, cy = 720; skyG(G, ['#1c2348', '#3a3560', '#5a4a6e'], 1200); G.fillStyle = '#2b2f45'; G.fillRect(-20, 1130, W + 40, 900); G.beginPath(); G.moveTo(430, 1130); G.lineTo(650, 1130); G.lineTo(1300, 1950); G.lineTo(-220, 1950); fill(G, '#3c4056');
      for (let i = 4; i >= 0; i--) { const q = 1 - i / 5.2, y = 1150 + 390 * q * q, w = 40 + 330 * q * q; { rr(G, cX(q) - w / 2, y - w * .62, w, w * .62, w * .12); fill(G, ['#54597a', '#6b4f63', '#4d6272'][i % 3]); for (const d of [-1, 1]) { rr(G, cX(q) + d * w * .36 - w * .09, y - w * .34, w * .18, w * .12, 5); fill(G, Math.sin(u * 4 + i * 1.3) > -.2 ? '#ff4a3a' : '#a8352f'); } } }
      sticker(G, (g) => back2(g, 270, 1560 + Math.sin(u * 3) * 5, 1.12, '#f2a71b', '#9a4a1f', { lean: .02 * Math.sin(u * 2.2) })); G.beginPath(); G.moveTo(-20, H + 20); G.lineTo(-20, 1770); G.quadraticCurveTo(540, 1690, W + 20, 1770); G.lineTo(W + 20, H + 20); fill(G, '#171c26');
      G.save(); G.translate(lerp(540, cx, k), lerp(960, cy, k)); G.scale(s, s); line(G, [[0, -300], [0, -120]], 30, '#141a20'); rr(G, -390, -170, 780, 340, 90); fill(G, '#141a20'); rr(G, -362, -142, 724, 284, 66); G.save(); G.clip(); G.translate(-540, -1000); G.scale(1, 1); sunset(G, 1010, 700, 76); dusk(G, 1010, t, 700); G.beginPath(); G.moveTo(150, 1012); G.bezierCurveTo(260, 960, 360, 980, 470, 1012); fill(G, '#5a4a72'); for (let i = 0; i < 2; i++) line(G, [[330 + i * 60, 900 + i * 14 + Math.sin(t * 3) * 4], [348 + i * 60, 908 + i * 14], [366 + i * 60, 898 + i * 14 + Math.sin(t * 3) * 4]], 5, '#3a2f55'); G.restore(); G.restore();
    });
    POP = at('e1') + 2.32;
    const wall = () => sticker(G, (g) => rampart(g, 1720, '#c9b590', '#937c58'));
    const pair = (t, tom, nina) => { sticker(G, (g) => person(g, 'nina', { t, x: 800, y: 1470, s: 1, flip: 1, ...nina })); sticker(G, (g) => person(g, 'tom', { t, x: 330, y: 1450, s: 1, ...tom })); wall(); };
    scene(at('e1') - .12, async (t, u) => { // night over the harbour. Almost peace.
      const pu = t - POP, [sx, sy] = pu > 0 && pu < .3 ? shake(t, 10 * (1 - pu / .3)) : [0, 0]; G.save(); G.translate(sx, sy); bg(await bgFrame('s', 60 + u * 14), 1.05, .5, .3);
      const op = 1 - ease(seg(u, .7, 1.2)), calm = u > 1.3 && pu < 0, sus = pu > .15, stop = t > at('e3') - .02;
      pair(t, { tilt: calm ? -.05 : .06, look: sus ? [.9, -.6] : [0, calm ? -.3 : .9], blink: calm ? seg(u, 1.5, 1.65) : 0, wide: sus ? 1.2 : 1, browA: calm ? 0 : .8, brow: sus ? [.9, .9] : [.3, .3], mouth: calm ? 'smile' : sus ? (stop ? 'wave' : 'o') : 'flat', hairUp: 1.6 - 1.2 * seg(u, 1, 2), R: [150, lerp(170, 250, 1 - op), -1], L: sus ? null : [-150, lerp(170, 250, 1 - op), 1], top: (g) => laptop(g, 0, 235, .84, op) },
        { tilt: stop ? .12 : -.02, look: sus ? [.9, stop ? .1 : -.4] : [.7, .1], blink: blink(u, 2.6), lid: sus ? .32 : .08, browA: stop ? -1 : 0, brow: sus ? [.1, .1] : [.5, .5], mouth: sus ? 'flat' : 'smile', L: [-110, 330, 1], R: stop ? [270, 90, 1, { point: 1 }] : [130, 320, -1] });
      if (pu > -.02) { popup(back(seg(pu, 0, .22)), seg(pu, .3, .8) > .95 ? 1 : 0); reachArm(pu, t, 190, 1570); } G.restore();
    });
    scene(at('z1') - .18, async (t, u) => { bg(await bgFrame('d', 10 + u * 26), 1.05, .5, .3); endWords(u, 'Your route, hour by hour. No account.');
      pair(t, { tilt: .05, look: u < .9 ? [.8, -.6] : [.7, .7], blink: blink(u, 2.2, .1), brow: [.5, .5], mouth: 'grin', L: [-110, 330, 1], R: [205, 150, -1], top: (g) => phoneProp(g, 262, 80, 1.05, .1) }, { tilt: -.05, look: [u > 1 ? 0 : .6, 0], blink: blink(u, 1.9, .4), brow: [.6, .6], mouth: 'grin', R: [150, 330, -1], L: [-110, 330, 1] }); });
  } };
