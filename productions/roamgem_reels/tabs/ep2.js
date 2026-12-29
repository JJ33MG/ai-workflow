/* Episode 2: Paris to Mont-Saint-Michel, "Not one about the tide." (29 Dec 2026)
   Trip: roamgem.com/trips/cmy8xcil5003r4jad8f07xour, planned live as our own traffic. Every page shown is that trip.
   Facts (trip page): three days, the hours of day 1, Château de Maintenon 4.8 by 1,988 Google reviewers = the free gem of day 1, day 3 "Walk the ramparts
   and explore the village". The page has NO tide times and does not show the plan's note "Check tide tables": so Nina looks the tide up herself, and the
   paper "TIDE TIMES" is our drawing without numbers. "An island again on the biggest tides": Normandy tourism, France.fr (how long differs per source: not said).
   Jokes: the tabs, the sea round his chair, five rounds. Footage: Pixabay 255420, 256978, 259879, 272820; the castle is drawn.
   World: a wide, calm sky and rising water. Camera: slow. Music: a waltz. */
EP = { bg: { m: 180, e: 180, n: 210, p: 150, d: 240 }, img: ['gem.png', 'day.png', 'wall.png'], flash: [2, 5],
  cap: {
    h1: ['Tom read *31 tabs* about |Mont-Saint-Michel.', '*31 tabs* about |Mont-Saint-Michel.'], h2: ['Not one about the *tide.*', 'Not one about the *tide.*'],
    n1: ['Nina read *one page.*', 'Nina read *one page.*'], p1: ['Paris to the coast, |3 days, *hour by hour.*', '3 days, *hour by hour.*'],
    g1: ['Day 1: a castle *on the way.*', 'Day 1: a castle *on the way.*'], g2: ['*4.8 stars.*', '*4.8 stars.*'],
    r1: ["Tom's day 1: a *roundabout.*", "Tom's day 1: a *roundabout.*"], r2: ['*Five* times.', '*Five* times.'],
    d1: ['Day 3: a walk on *the old walls.*', 'Day 3: |*the old walls.*'], t1: ['And the tide? *She looked that up* herself.', 'The tide? |*She looked it up.*'], d2: ["On the biggest tides, it's *an island again.*", 'Biggest tides: |*an island again.*'], d3: ['*So is Tom.*', '*So is Tom.*'],
    e1: ['Tom closes the laptop.', 'Tom closes the laptop.'], e3: ["*Don't, Tom.*", "*Don't, Tom.*"] },
  build() {
    const NM = ['Mont-Saint-Michel:\n12 best photos', 'Bus or walk??', 'The omelette:\nworth it?', 'Abbey opening\nhours (2009)', 'Where to park\n(page 9)', 'Is it a castle?', 'Forum: "too busy"', 'Forum: "too quiet"', 'Top 50 islands', 'budget_FINAL_v7', 'Packing list (92)', 'Best croissant'];
    const h2 = at('h2');
    scene(0, async (t) => { // a deck chair on the sand, tabs everywhere; then the water comes
      const up = ease(seg(t, h2 - .25, h2 + 1.5)), [sx, sy] = shake(t, 3); G.save(); G.translate(sx * .5, sy * .5); bg(await bgFrame('m', t * 28), 1.02 + t * .018, .5, .62);
      const fl = (i) => up * (-60 - 150 * rnd(i)) + (up > .1 ? Math.sin(t * 3 + i) * 16 : 0);
      tabStorm(t, 12, NM, { t0: -.9, step: .1, y: 1190, h: 560, dy: fl, dr: (i) => up * Math.sin(t * 2 + i) * .1 }); sand(G, 1700);
      const l = Math.sin(t * 8), wet = t > h2 + .25;
      sticker(G, (g) => person(g, 'tom', { t, x: 540, y: 1410, s: 1.06, tilt: wet ? .1 : .05 * Math.sin(t * 5), look: wet ? [0, 1] : [l, .6], wide: wet ? 1.28 : 1, browA: wet ? 1 : .2, brow: wet ? [1, 1] : [.5, .5], mouth: wet ? (t > h2 + .9 ? 'wave' : 'o') : 'grin', hairUp: wet ? 1 : 0, L: [-170, 262 - up * 60, 1], R: [170, 262 - up * 60, -1], behind: deckChair, top: (g) => laptop(g, 0, 340 - up * 60, .98) }));
      if (up > 0) { sea(G, lerp(1960, 1590, up), t); sticker(G, (g) => { g.translate(lerp(1250, 900, ease(seg(t, h2 + .4, h2 + 1.6))), 1612 + 10 * Math.sin(t * 3)); g.rotate(.08 * Math.sin(t * 2.4)); oval(g, 0, 0, 96, 74); fill(g, C.gold); oval(g, 62, -76, 46); fill(g, C.gold); g.beginPath(); g.moveTo(96, -84); g.lineTo(146, -70); g.lineTo(96, -58); fill(g, C.red); oval(g, 74, -86, 8); fill(g, C.ink); }, 9); }
      G.restore(); if (t > .6 || 1) place('MONT-SAINT-MICHEL, FRANCE', t);
    });
    scene(at('n1') - .12, async (t, u) => { // Nina, dry, on the wall
      bg(await bgFrame('n', u * 30), 1.03 + u * .02, .4, .5); const n = back(seg(u, .05, .4)); rampart(G, 1650);
      sticker(G, (g) => person(g, 'nina', { t, x: 470, y: lerp(2300, 1300, n), s: 1.18, tilt: -.06, look: [.9, -.1], blink: blink(u, 2.4, 1.4), lid: .12, brow: [.2, .8], mouth: 'smile', L: [-120, 380, 1], R: [262, 110, 1], top: (g) => phoneProp(g, 296, 30, 1.3, .1) }));
      G.save(); G.beginPath(); G.rect(0, 1700, W, 300); G.clip(); rampart(G, 1650); G.restore();
    });
    scene(at('p1') - .1, async (t, u) => { // the live day, scrolling by its hours
      bg(await bgFrame('p', u * 30), 1.05, .5, .5, .2); const y = lerp(2000, 560, back(seg(u, 0, .34))), sy = 262 * ease(seg(u, .95, 2.1)), sc = 860 / 360;
      phoneScreen(IMG.day, { x: 80, w: 860, y, h: 1210, sy, rot: .012, over: () => { [[87, .45], [309, 1.15], [585, 2.0]].forEach(([yy, a]) => ring(62, (yy - sy) * sc - 28, 146, 84, seg(u, a, a + .22))); } });
    });
    scene(at('g1') - .12, async (t, u) => { // the castle on the way: a paper stage that slides past the car
      const g0 = G.createLinearGradient(0, 0, 0, 1300); g0.addColorStop(0, '#f3a47c'); g0.addColorStop(1, '#fde8c4'); G.fillStyle = g0; G.fillRect(0, 0, W, H); oval(G, 820, 690, 120); fill(G, '#fff2c9');
      const p = ease(seg(u, 0, 1.0)); for (const [y, c, v] of [[1040, '#e3b65b', 60], [1160, '#c9c45e', 130]]) { G.beginPath(); G.moveTo(0, H); for (let x = 0; x <= W; x += 20) G.lineTo(x, y + Math.sin((x + u * v) / 190) * 26); G.lineTo(W, H); fill(G, c); }
      sticker(G, (g) => chateau(g, lerp(1500, 545, back(p)), 1255, 1.08)); for (let i = 0; i < 9; i++) tree(G, ((i * 170 - u * 90) % 1400 + 1400) % 1400 - 120, 1275 + rnd(i) * 18, 52 + rnd(i) * 18, '#5c9a58', '#7cb873');
      G.fillStyle = '#4b545c'; G.fillRect(0, 1700, W, 260); for (let x = -((u * 900) % 220); x < W; x += 220) { G.fillStyle = '#fff'; G.fillRect(x, 1826, 120, 13); }
      const g2 = at('g2') - at('g1') + .12, slow = u < g2 ? 0 : 1; sticker(G, (g) => { g.translate(lerp(-420, 330, out(seg(u, .1, 1))), 1770 + 4 * Math.sin(u * 34) * (1 - slow)); car(g, 0, 0, 1.05, '#d6453a', { spin: u * 14, inside: (g) => { g.save(); g.beginPath(); g.moveTo(0, -220); g.lineTo(38, -220); g.bezierCurveTo(78, -218, 98, -180, 120, -134); g.lineTo(0, -134); g.clip(); person(g, 'nina', { t, x: 46, y: -104, s: .33, look: [.6, -.9], mouth: slow ? 'o' : 'smile', brow: [.8, .8] }); g.restore(); } }); });
      const b = back(seg(u, g2 - .04, g2 + .26)); pageCard(IMG.gem, 560, 1345, 880, b, -.025); if (b > .6) { G.save(); G.translate(700, 705); G.rotate(.05); G.scale(b, b); rr(G, -300, -92, 600, 184, 50); fill(G, C.cream); G.lineWidth = 9; G.strokeStyle = C.gold; G.stroke(); text(G, '4.8', -160, 6, 118, C.ink); stars(-22, 2, u - g2 - .15, 26, 60); G.restore(); }
      place('MAINTENON, FRANCE', u);
    });
    scene(at('r1') - .12, async (t, u) => { // round and round, from above; the camera turns with him
      const r2 = at('r2') - at('r1') + .12, a = -1.2 + u * 5.2 * (u < r2 ? 1 : 1.25), sp = Math.min(5, 1 + Math.floor((u * 5.2) / 3.0)); G.save(); G.translate(540, 1120); G.rotate(-a * .06); const z = .93 + .03 * u; G.scale(z, z); G.translate(-540, -1120); G.fillStyle = '#a9d58c'; G.fillRect(-500, -500, 2200, 3000);
      for (let i = 0; i < 46; i++) { const q = rnd(i) * 6.28, d = 640 + rnd(i + 7) * 620; if (Math.min(...[0, 1.57, 3.14, 4.71].map((k) => Math.abs(((q - k + 3.14 + 6.28) % 6.28) - 3.14))) < .32) continue; tree(G, 540 + Math.cos(q) * d, 1120 + Math.sin(q) * d, 44); }
      for (const [w, c] of [[250, '#f3ead6'], [214, '#4b545c']]) { line(G, [[540, -500], [540, 2700]], w, c); line(G, [[-700, 1120], [1800, 1120]], w, c); oval(G, 540, 1120, w === 250 ? 498 : 480); fill(G, c); }
      oval(G, 540, 1120, 226); fill(G, '#f3ead6'); oval(G, 540, 1120, 208); fill(G, '#7cc06f'); for (let i = 0; i < 10; i++) { oval(G, 540 + Math.cos(i * .628) * 140, 1120 + Math.sin(i * .628) * 140, 22); fill(G, ['#ff8fa0', '#fff', C.gold][i % 3]); }
      for (let i = 0; i < 16; i++) { G.save(); G.translate(540, 1120); G.rotate(i * .3927); G.fillStyle = 'rgba(255,255,255,.75)'; G.fillRect(346, -26, 11, 52); G.restore(); }
      sticker(G, (g) => { g.translate(540 + Math.cos(a) * 352, 1120 + Math.sin(a) * 352); g.rotate(a + Math.PI + .06); g.scale(.86, .86); carTop(g); });
      G.save(); G.translate(540, 1120); G.rotate(a * .06); const k = back(seg(u, .3, .55)); G.scale(k, k); text(G, String(u < r2 ? Math.min(4, sp) : 5), 0, 8, 250, '#fff', { st: C.ink }); G.restore(); G.restore();
      if (u > r2) { const q = back(seg(u, r2, r2 + .22)); G.save(); G.translate(540, 1680); G.rotate(-.05); G.scale(q, q); rr(G, -330, -66, 660, 132, 34); fill(G, '#fff'); G.lineWidth = 9; G.strokeStyle = C.red; G.stroke(); text(G, 'Exit 3? Exit 4?', 0, 4, 70, '#101820'); G.restore(); }
    });
    scene(at('d1') - .12, async (t, u) => { // the walk from her page; the tide she looks up herself (RoamGem does not know the tide of a date)
      const t1 = at('t1') - at('d1') + .12, q = back(seg(u, t1 - .06, t1 + .24)); bg(await bgFrame('n', 20 + u * 24), 1.12 - u * .02, .36 + u * .02, .52); rampart(G, 1720); pageCard(IMG.wall, 560, 830, 880, back(seg(u, .12, .42)) * (1 - ease(seg(u, t1 - .2, t1 - .04))), -.012, '#7fd3c4');
      if (q > 0) { G.save(); G.translate(500, 880); G.rotate(.02); G.scale(q, q); rr(G, -394, -252, 800, 530, 30); fill(G, 'rgba(2,12,10,.3)'); rr(G, -400, -270, 800, 530, 30); fill(G, '#fff'); G.save(); G.clip(); G.fillStyle = '#2a63a8'; G.fillRect(-400, -270, 800, 140); text(G, 'TIDE TIMES', 0, -196, 92, '#fff'); G.beginPath(); G.moveTo(-400, 270); for (let x = -400; x <= 400; x += 10) G.lineTo(x, 60 - 92 * Math.sin(x / 88 + u * 1.1)); G.lineTo(400, 270); fill(G, '#7fc6dd'); G.restore(); for (const X of [-262, 14, 290]) { rr(G, X - 60, 190, 120, 26, 13); fill(G, '#fff'); } G.restore(); }
      const n = back(seg(u, .3, .65)), up = q > .5; sticker(G, (g) => person(g, 'nina', { t, x: 720, y: lerp(2400, 1590, n), s: 1.02, tilt: up ? -.04 : .05, look: [-.8, up ? -.9 : -.6], blink: blink(u, 2.1, .2), lid: .1, brow: up ? [.2, .7] : [.4, .4], mouth: 'smile', L: up ? [-250, -20, -1, { point: 1 }] : [-60, 330, 1], R: [70, 320, -1] })); G.save(); G.beginPath(); G.rect(0, 1764, W, 200); G.clip(); rampart(G, 1720); G.restore();
      if (u < t1) place('DAY 3', u);
    });
    const d3 = at('d3') - .08;
    scene(at('d2') - .12, async (t, u) => { // the water comes round the island
      const y = lerp(2050, 1500, ease(u / 2.5)); bg(await bgFrame('d', u * 30), 1.35 - .1 * u, .62, .5); sea(G, y, t, '#7f97a0', .8, 18);
    });
    scene(d3, async (t, u) => { // so is Tom
      bg(await bgFrame('m', 60 + u * 28), 1.1, .5, .62); const sq = Math.max(0, Math.sin(seg(u, .5, .95) * Math.PI));
      sticker(G, (g) => { person(g, 'tom', { t, x: 520, y: 1500 + 12 * Math.sin(t * 2.4), s: 1.2, tilt: .05 * Math.sin(t * 2), look: [u > .45 ? .3 : 0, u > .45 ? -1 : .2], blink: blink(u, 1.2, .9), browA: .6, brow: [.3, .3], mouth: 'flat', behind: deckChair, L: [-215, -120, 1], R: [215, -120, -1], top: (g) => laptop(g, 0, -245, 1) }); });
      sticker(G, (g) => gull(g, 520 + 330, 1262 + 12 * Math.sin(t * 2.4), 1.15, t, sq), 9); sea(G, 1520, t, '#2f9fb0', .86); if (sq > .1) { G.save(); G.translate(790, 1030); G.scale(.7 + .4 * sq, .7 + .4 * sq); rr(G, -150, -66, 300, 124, 56); fill(G, '#fff'); text(G, 'Mine.', 0, 0, 74, C.ink); G.restore(); }
    });
    POP = at('e1') + 2.32;
    const pair = (t, tom, nina) => { sticker(G, (g) => person(g, 'nina', { t, x: 800, y: 1470, s: 1, flip: 1, ...nina })); sticker(G, (g) => person(g, 'tom', { t, x: 330, y: 1450, s: 1, ...tom })); rampart(G, 1760); };
    scene(at('e1') - .12, async (t, u) => { // he closes it. Almost.
      const pu = t - POP, [sx, sy] = pu > 0 && pu < .3 ? shake(t, 10 * (1 - pu / .3)) : [0, 0]; G.save(); G.translate(sx, sy); bg(await bgFrame('e', u * 28), 1.03 + .015 * u, .5, .6);
      const op = 1 - ease(seg(u, .7, 1.2)), calm = u > 1.3 && pu < 0, sus = pu > .15, stop = t > at('e3') - .02, dr = (u * 1.6) % 1;
      pair(t, { tilt: calm ? -.05 : .06, look: sus ? [.9, -.6] : [0, calm ? -.3 : .9], blink: calm ? seg(u, 1.5, 1.65) : 0, wide: sus ? 1.2 : 1, browA: calm ? 0 : .8, brow: sus ? [.9, .9] : [.3, .3], mouth: calm ? 'smile' : sus ? (stop ? 'wave' : 'o') : 'flat', hairUp: 0, R: [150, lerp(170, 250, 1 - op), -1], L: sus ? null : [-150, lerp(170, 250, 1 - op), 1], top: (g) => { laptop(g, 0, 235, .84, op); for (let i = 0; i < 4; i++) { const k = (dr + i * .27) % 1; g.globalAlpha = 1 - k; oval(g, -130 + i * 88, 262 + k * 120, 9, 14); fill(g, '#8fd6f5'); g.globalAlpha = 1; } oval(g, -92, -262, 22, 15, .5); fill(g, '#4f9a58'); line(g, [[-92, -262], [-128, -226], [-116, -190]], 15, '#4f9a58'); } },
        { tilt: stop ? .12 : -.02, look: sus ? [.9, stop ? .1 : -.4] : [.7, .1], blink: blink(u, 2.6), lid: sus ? .32 : .08, browA: stop ? -1 : 0, brow: sus ? [.1, .1] : [.5, .5], mouth: sus ? 'flat' : 'smile', L: [-110, 330, 1], R: stop ? [270, 90, 1, { point: 1 }] : [130, 320, -1] });
      if (pu > -.02) { popup(back(seg(pu, 0, .22)), seg(pu, .3, .8) > .95 ? 1 : 0); reachArm(pu, t, 190, 1570); } G.restore();
    });
    scene(at('z1') - .18, async (t, u) => { bg(await bgFrame('e', 60 + u * 28), 1.05 + .012 * u, .5, .6); endWords(u);
      pair(t, { tilt: .05, look: u < .9 ? [.8, -.6] : [.7, .7], blink: blink(u, 2.2, .1), brow: [.5, .5], mouth: 'grin', L: [-110, 330, 1], R: [205, 150, -1], top: (g) => phoneProp(g, 262, 80, 1.05, .1) }, { tilt: -.05, look: [u > 1 ? 0 : .6, 0], blink: blink(u, 1.9, .4), brow: [.6, .6], mouth: 'grin', R: [150, 330, -1], L: [-110, 330, 1] }); });
  } };
