/* Episode 3: Munich to Neuschwanstein, "His ticket is in tab 23." (29 Dec 2026)
   Trip: roamgem.com/trips/cmy8xh0if00494jad0seh4lvj, planned live as our own traffic. Every page shown is that trip.
   Facts (trip page): day 1, 13:00 Oberammergau and its painted walls; day 2, 9:00 the castle, with the link "Tickets for sights in
   Neuschwanstein Castle"; Wasserfallweg Nesselwang 4.8 by 226 Google reviewers = the free gem of day 2; three places to sleep, 4.7-4.8.
   Second sources: hohenschwangau.de (buy online ahead, tickets on the day can sell out in the morning); Bergwelten, AllTrails, Komoot
   (the waterfall trail). The queue for the toilets, tab 23 and the tent of tabs are jokes; everybody is a drawing.
   Footage: Pixabay 299717, 114600, 120404, 48881, 278381. World: castle from the air. Camera: vertical and quick, one whip pan. Music: a march. */
EP = { bg: { k: 180, q: 122, n: 151, d: 180, e: 270 }, img: ['nine.png', 'link.png', 'ober.png', 'gem.png', 'sleep.png'], flash: [2, 4],
  cap: {
    h1: ['Tom is at |*Neuschwanstein.*', 'Tom is at |*Neuschwanstein.*'], h2: ['His ticket is in *tab 23.*', 'His ticket: *tab 23.*'],
    r1: ['So he joins the queue.', 'So he joins the queue.'], r2: ["*It's for the toilets.*", "*It's for the toilets.*"],
    n1: ["Nina's plan says 9 a.m., *castle.*", "Nina's plan: |9:00, *castle.*"], n2: ['With a link for the *tickets.*', 'And a *ticket link.*'],
    o1: ['And the day before: a village with *painted walls.*', 'Day 1: a village with *painted walls.*'],
    g1: ['Every day has a gem. This one is *a waterfall walk.*', '1 gem every day. |*A waterfall walk.*'], g2: ['*4.8 stars.*', '*4.8 stars.*'],
    w1: ['Tom found *running water,* too.', 'Tom found *running water,* too.'],
    s1: ['Her nights? *Three places* to choose from.', 'Her nights: *3 places* to choose.'], s2: ['His night? *Tab 24.*', 'His night? *Tab 24.*'],
    e1: ['Tom closes the laptop.', 'Tom closes the laptop.'], e3: ["*Don't, Tom.*", "*Don't, Tom.*"] },
  build() {
    scene(0, async (t) => { // the castle in the mist; Tom below, very proud
      const h2 = at('h2'), a = t - h2; bg(await bgFrame('k', t * 30), 1.16 - .028 * t, .5, .1 + .06 * t); const hit = a > .9, up = back(seg(t, -.2, .25));
      sticker(G, (g) => person(g, 'tom', { t, x: 540, y: 1560 + (1 - up) * 300, s: 1.14, tilt: hit ? .12 : -.06, look: a > .2 ? (hit ? [0, .1] : [-.7, -.8]) : [0, -.3], wide: hit ? 1.25 : 1, browA: hit ? 1 : 0, brow: [.8, .8], mouth: hit ? 'wave' : a > .2 ? 'flat' : 'grin', sweat: hit, L: a > .1 ? [-150, 380, 1] : [-330, -130 + 14 * Math.sin(t * 12), -1], R: a > .1 ? [250, -40, 1, { point: 1 }] : [330, -130 + 14 * Math.cos(t * 12), 1] }));
      const b = back(seg(a, .1, .35)); if (b > 0) for (let i = 4; i >= 0; i--) tab(G, 540 + i * 26 - 40, 1000 - i * 44, 760, 400, i ? '' : 'Your basket\nhas expired.', { sc: b, rot: -.03 + i * .012, n: 'tab ' + (23 + i), z: 88, dot: DOT[i], bare: i });
      place('NEUSCHWANSTEIN, GERMANY', t);
    });
    scene(at('r1') - .12, async (t, u) => { // the queue; one whip pan to its head
      const r2 = at('r2') - at('r1') + .02, p = ease(seg(u, r2, r2 + .3)), X = -1500 * p, bl = Math.sin(p * Math.PI); bg(await bgFrame('q', u * 30), 1.3, .25 + p * .6, .3, .05); G.save(); G.translate(0, 8 * Math.sin(u * 3)); G.fillStyle = '#c9b78e'; G.fillRect(-20, 1780, W + 40, 200);
      const Q = [[620, 1380, 1.0, '#3b6fb5', '#5a3a2a', { pack: '#2f9e74' }], [880, 1300, 1.0, '#7a4f9a', '#d9b36a', { hat: '#ff5a48' }], [1130, 1400, 1.0, '#2f6f5c', '#23171c', {}], [1390, 1330, 1.0, '#d98f10', '#8a8a8a', { pack: '#7a4a2a' }], [1650, 1390, 1.0, '#4b545c', '#9a4a1f', { hat: '#2f8fd0' }], [1890, 1350, 1.0, '#a8301f', '#23171c', {}]];
      if (p > 0) { G.save(); G.translate(2230 + X, 0); G.fillStyle = 'rgba(2,12,10,.25)'; G.fillRect(-210, 700, 470, 1100); G.fillStyle = '#8a5a34'; G.fillRect(-230, 680, 470, 1120); for (let i = 0; i < 6; i++) { G.fillStyle = 'rgba(0,0,0,.12)'; G.fillRect(-230 + i * 78, 680, 7, 1120); } rr(G, -120, 1060, 250, 740, 14); fill(G, '#5e3b20'); oval(G, 88, 1440, 16); fill(G, C.gold); G.beginPath(); G.moveTo(-290, 700); G.lineTo(5, 540); G.lineTo(300, 700); fill(G, '#6c3820'); const k = 1 + .08 * Math.sin(u * 9); G.save(); G.translate(5, 880); G.scale(k, k); rr(G, -140, -100, 280, 200, 26); fill(G, '#2a63d6'); G.lineWidth = 12; G.strokeStyle = '#fff'; G.stroke(); text(G, 'WC', 0, 8, 150, '#fff'); G.restore(); G.restore(); }
      sticker(G, (g) => { for (const [x, y, s, c, h, o] of Q) if (x + X > -260 && x + X < W + 260) back2(g, x + X, y + 6 * Math.sin(u * 4 + x), s, c, h, { ...o, lean: .02 * Math.sin(u * 2 + x) }); });
      if (X > -700) sticker(G, (g) => person(g, 'tom', { t, x: 300 + X, y: 1440, s: 1.12, lean: .03, tilt: .08, look: [.9, -.4], blink: blink(u, 1.4, .3), brow: [.6, .6], mouth: 'smile', L: [-110, 360, 1], R: [230, 210, 1], top: (g) => laptop(g, 196, 330, .5, 0) }));
      if (p > .9) { const k = back(seg(u, r2 + .4, r2 + .65)); if (k > 0) sticker(G, (g) => { g.translate(150, 1500); g.scale(k, k); person(g, 'tom', { t, x: 0, y: 0, s: 1.12, lean: .16, tilt: .1, look: [.95, -.7], wide: 1.25, browA: 1, brow: [.8, .8], mouth: 'flat' }); }); }
      if (bl > .15) { G.globalAlpha = .4 * bl; for (let i = 0; i < 14; i++) { rr(G, -100, 380 + i * 104, 1300, 22, 11); fill(G, '#fff'); } G.globalAlpha = 1; } G.restore();
    });
    scene(at('n1') - .12, async (t, u) => { // her plan: the hour and the link
      bg(await bgFrame('n', 40 + u * 24), 1.05 + .02 * u, .5, .1 + u * .06); const b = back(seg(u, .1, .4)), n2 = at('n2') - at('n1') + .12, l = back(seg(u, n2 - .1, n2 + .18)); pageCard(IMG.nine, 560, 830, 880, b, -.012); if (b > .9) ring(150, 588, 190, 92, seg(u, 1.0, 1.25)); pageCard(IMG.link, 560, 1230, 880, l, .015, C.red); finger(860, 1240, u - n2 - .75);
      const n = back(seg(u, .25, .6)); sticker(G, (g) => person(g, 'nina', { t, flip: 1, x: 800, y: lerp(2500, 1640, n), s: 1.0, tilt: .08, look: [.6, -.9], blink: blink(u, 2.3, .5), lid: .1, brow: [.3, .7], mouth: u > n2 ? 'grin' : 'smile', R: [170, 60, 1], L: [-110, 330, 1] })); place('DAY 2 · 9:00', u);
    });
    scene(at('o1') - .12, async (t, u) => { // painted walls
      const g0 = G.createLinearGradient(0, 0, 0, 1300); g0.addColorStop(0, '#5fb3e6'); g0.addColorStop(1, '#e8f6fb'); G.fillStyle = g0; G.fillRect(0, 0, W, H); G.beginPath(); G.moveTo(0, 1300); [[130, 820], [300, 960], [470, 660], [560, 740], [700, 900], [880, 700], [1080, 900], [1080, 1300]].forEach((p) => G.lineTo(...p)); fill(G, '#8fb0c4'); G.beginPath(); G.moveTo(-20, 1250); G.quadraticCurveTo(500, 980, 1100, 1220); G.lineTo(1100, 1950); G.lineTo(-20, 1950); fill(G, '#7cc06f'); G.fillStyle = '#d8cbb0'; G.fillRect(-20, 1500, W + 40, 460);
      const z = 1 + .035 * u; G.save(); G.translate(540, 1500); G.scale(z, z); G.translate(-540, -1500); [[840, '#fbe3a8', '#c4542f'], [250, '#fff3df', '#3b6fb5']].forEach(([x, w, a], i) => { const k = back(seg(u, .05 + i * .16, .4 + i * .16)); if (k > 0) sticker(G, (g) => { g.translate(0, (1 - k) * 700); paintedHouse(g, x, 1540, .93, w, a); }); }); G.restore();
      pageCard(IMG.ober, 620, 1430, 760, back(seg(u, .75, 1.05)), .015); const n = back(seg(u, .4, .75)); sticker(G, (g) => person(g, 'nina', { t, x: 190, y: lerp(2600, 1650, n), s: .84, tilt: -.1, look: [.4, -1], blink: blink(u, 2.2, .6), brow: [.8, .8], mouth: 'o', L: [-120, 330, 1], R: [140, 340, -1] })); place('DAY 1 · OBERAMMERGAU', u);
    });
    scene(at('g1') - .12, async (t, u) => { // up the gorge
      waterfall(G, t, ease(u / 4.2)); const g2 = at('g2') - at('g1') + .12, n = back(seg(u, .3, .7)); sticker(G, (g) => person(g, 'nina', { t, x: 270, y: lerp(2500, 1610, n), s: 1.02, tilt: .1, look: [.6, -1], wide: 1.1, blink: blink(u, 2.6, .5), brow: [.9, .9], mouth: u > g2 ? 'grin' : 'o', L: [-90, 380, 1], R: [150, 330, -1] }));
      pageCard(IMG.gem, 660, 1190, 700, back(seg(u, 1.75, 2.05)), .02); const b = back(seg(u, g2 - .04, g2 + .24)); if (b > 0) { G.save(); G.translate(690, 890); G.rotate(-.05); G.scale(b, b); rr(G, -300, -92, 600, 184, 50); fill(G, C.cream); G.lineWidth = 9; G.strokeStyle = C.gold; G.stroke(); text(G, '4.8', -160, 6, 118, C.ink); stars(-22, 2, u - g2 - .15, 26, 60); G.restore(); } place('NESSELWANG, GERMANY', u);
    });
    scene(at('w1') - .12, async (t, u) => { // his waterfall: the hand dryer wins
      G.fillStyle = '#cfe6e4'; G.fillRect(-20, -20, W + 40, H + 40); for (let y = 0; y < 14; y++) for (let x = 0; x < 8; x++) { rr(G, x * 144 - 20, y * 144, 136, 136, 10); fill(G, (x + y) % 5 === 0 ? '#9fd0cc' : '#e6f4f2'); }
      const dry = u > 1.05, w = dry ? Math.sin(t * 40) * 6 : 0; sticker(G, (g) => { rr(g, 700, 620, 270, 300, 50); fill(g, '#dfe5ea'); rr(g, 730, 650, 210, 60, 26); fill(g, '#98a4ae'); oval(g, 835, 810, 44); fill(g, dry ? C.red : '#98a4ae'); rr(g, 790, 916, 100, 34, 10); fill(g, '#4b545c'); });
      if (dry) { G.globalAlpha = .75; for (let i = 0; i < 7; i++) { const k = (t * 3 + i / 7) % 1; line(G, [[838 - k * 220 - i * 8, 960 + k * 210 + i * 12], [780 - k * 260 - i * 8, 1010 + k * 230 + i * 12]], 13, '#fff'); } G.globalAlpha = 1; }
      sticker(G, (g) => person(g, 'tom', { t, x: 440 + w, y: 1370, s: 1.16, lean: dry ? -.1 : 0, tilt: dry ? -.16 : .08, look: dry ? [-.6, .1] : [.1, 1], wide: dry ? 1.3 : 1, blink: dry ? 0 : blink(u, 1.2, .8), browA: dry ? 1 : .1, brow: dry ? [1, 1] : [.3, .3], mouth: dry ? 'shout' : 'smile', hairUp: dry ? 2.2 : 0, L: [-90, 330, 1], R: [110, 330, -1] }));
      sticker(G, (g) => { rr(g, 130, 1730, 640, 260, 60); fill(g, '#fff'); rr(g, 170, 1760, 560, 40, 20); fill(g, '#cfd9dd'); line(g, [[660, 1740], [660, 1610], [500, 1610], [500, 1650]], 44, '#98a4ae'); }); for (let i = 0; i < 5; i++) { const k = (t * 2.6 + i / 5) % 1; rr(G, 486 + rnd(i) * 14, 1672 + k * 80, 15, 40, 8); fill(G, '#7fd0ea'); }
    });
    scene(at('s1') - .12, async (t, u) => { // three places
      bg(await bgFrame('d', u * 30), 1.04 + .02 * u, .5, .3, .15); const y = lerp(2000, 520, back(seg(u, 0, .32))), sc = 820 / 360; phoneScreen(IMG.sleep, { x: 60, w: 820, y, h: 1330, sy: 88, rot: .012, over: () => { [148, 322, 511].forEach((yy) => bedPic(49 * sc, (yy - 88) * sc, 73 * sc)); [[105, 148], [266, 176], [455, 176]].forEach(([yy, h], i) => ring(34 * sc, (yy - 88) * sc, 294 * sc, h * sc, seg(u, .65 + i * .3, .9 + i * .3))); } });
      const n = back(seg(u, .25, .6)); sticker(G, (g) => person(g, 'nina', { t, flip: 1, x: lerp(1400, 950, n), y: 1700, s: .92, tilt: .1, look: [.7, -.5], blink: blink(u, 2.2, .4), lid: .1, brow: [.3, .5], mouth: 'smile', R: [180, 60, 1, { point: 1 }] }));
    });
    scene(at('s2') - .1, async (t, u) => { // the tent of tabs
      G.fillStyle = '#0f2233'; G.fillRect(-20, -20, W + 40, H + 40); oval(G, 830, 620, 96); fill(G, '#fdf3cf'); oval(G, 790, 600, 84); fill(G, '#0f2233'); for (let i = 0; i < 40; i++) { oval(G, rnd(i) * W, 60 + rnd(i + 9) * 900, 3 + rnd(i + 2) * 4); fill(G, `rgba(255,255,255,${.4 + .5 * Math.sin(t * 3 + i) ** 2})`); } G.beginPath(); G.moveTo(0, 1250); for (let x = 0; x <= W; x += 60) G.lineTo(x, 1210 - (x / 60 % 2) * 90 - rnd(x) * 60); G.lineTo(W, 1300); G.lineTo(0, 1300); fill(G, '#16344a'); G.fillStyle = '#20483f'; G.fillRect(-20, 1280, W + 40, 700);
      const f = Math.sin(t * 6) * .012, fall = ease(seg(u, 1.05, 1.3)); sticker(G, (g) => person(g, 'tom', { t, x: 540, y: 1570, s: 1.02, tilt: .05 * Math.sin(t * 9), look: fall > .5 ? [.3, .6] : [.8, -.7], blink: blink(u, 1.3, .8), lid: .3, browA: .8, brow: [.2, .2], mouth: 'wave', glow: 1, hairUp: .3, L: [-110, 320, 1], R: [110, 320, -1] }));
      tab(G, 270 + fall * 60, 1150 + fall * 90, 620, 440, 'Cosy cabin,\nsleeps 12', { rot: -.52 + f + fall * .12, n: 'tab 24', z: 62, dot: '#2f9e74' }); tab(G, 810 - fall * 40, 1150 + fall * 90, 620, 440, 'Hotels\n(page 14)', { rot: .52 - f - fall * .16, n: 'tab 25', z: 62, dot: '#9b59d0' });
    });
    POP = at('e1') + 2.32;
    const pair = (t, tom, nina) => { sticker(G, (g) => person(g, 'nina', { t, x: 800, y: 1470, s: 1, flip: 1, ...nina })); sticker(G, (g) => person(g, 'tom', { t, x: 330, y: 1450, s: 1, ...tom })); rampart(G, 1760, '#d9d4c8', '#a9a394'); };
    scene(at('e1') - .12, async (t, u) => { // he closes it. Almost.
      const pu = t - POP, [sx, sy] = pu > 0 && pu < .3 ? shake(t, 10 * (1 - pu / .3)) : [0, 0]; G.save(); G.translate(sx, sy); bg(await bgFrame('e', u * 26), 1.05, .5, .25);
      const op = 1 - ease(seg(u, .7, 1.2)), calm = u > 1.3 && pu < 0, sus = pu > .15, stop = t > at('e3') - .02;
      pair(t, { tilt: calm ? -.05 : .06, look: sus ? [.9, -.6] : [0, calm ? -.3 : .9], blink: calm ? seg(u, 1.5, 1.65) : 0, wide: sus ? 1.2 : 1, browA: calm ? 0 : .8, brow: sus ? [.9, .9] : [.3, .3], mouth: calm ? 'smile' : sus ? (stop ? 'wave' : 'o') : 'flat', hairUp: 1.6 - 1.2 * seg(u, 1, 2), R: [150, lerp(170, 250, 1 - op), -1], L: sus ? null : [-150, lerp(170, 250, 1 - op), 1], top: (g) => laptop(g, 0, 235, .84, op) },
        { tilt: stop ? .12 : -.02, look: sus ? [.9, stop ? .1 : -.4] : [.7, .1], blink: blink(u, 2.6), lid: sus ? .32 : .08, browA: stop ? -1 : 0, brow: sus ? [.1, .1] : [.5, .5], mouth: sus ? 'flat' : 'smile', L: [-110, 330, 1], R: stop ? [270, 90, 1, { point: 1 }] : [130, 320, -1] });
      if (pu > -.02) { popup(back(seg(pu, 0, .22)), seg(pu, .3, .8) > .95 ? 1 : 0); reachArm(pu, t, 190, 1570); } G.restore();
    });
    scene(at('z1') - .18, async (t, u) => { bg(await bgFrame('e', 118 + u * 26), 1.05, .5, .25); endWords(u);
      pair(t, { tilt: .05, look: u < .9 ? [.8, -.6] : [.7, .7], blink: blink(u, 2.2, .1), brow: [.5, .5], mouth: 'grin', L: [-110, 330, 1], R: [205, 150, -1], top: (g) => phoneProp(g, 262, 80, 1.05, .1) }, { tilt: -.05, look: [u > 1 ? 0 : .6, 0], blink: blink(u, 1.9, .4), brow: [.6, .6], mouth: 'grin', R: [150, 330, -1], L: [-110, 330, 1] }); });
  } };
