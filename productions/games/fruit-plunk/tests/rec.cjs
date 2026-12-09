// Records a preview of real play (mouse drags; the solver picks the shots) for the store videos.
// Usage: node tests/rec.cjs <width> <height> <outdir>  -> prints the second the gameplay starts at.
const { chromium } = require('playwright');
const path = require('path');
const [W, H, dir] = [Number(process.argv[2]), Number(process.argv[3]), process.argv[4]];
const file = 'file://' + path.resolve(__dirname, '..', 'build/index.html') + '#test';
(async () => {
  const b = await chromium.launch(); const t0 = Date.now();
  const ctx = await b.newContext({ viewport: { width: W, height: H }, recordVideo: { dir, size: { width: W, height: H } } });
  const p = await ctx.newPage(); await p.goto(file); await p.addStyleTag({ content: '*{cursor:none!important}' });
  await p.evaluate(() => window.__fp.go(2)); await p.waitForTimeout(700);
  const start = (Date.now() - t0) / 1000;
  // drag slowly to the aim, then let go (for moving things: let go at a moment the shot wins)
  const shot = async (deg, pw, hold = 250, timed = false) => {
    await p.waitForFunction(() => window.__fp.S.state === 'aim');
    const [sx, sy, ex, ey] = await p.evaluate(([d, q]) => window.__fp.dragFor(d, q), [deg, pw]);
    await p.mouse.move(sx, sy); await p.mouse.down();
    for (let k = 1; k <= 18; k++) { const e = 1 - Math.pow(1 - k / 18, 2); await p.mouse.move(sx + (ex - sx) * e, sy + (ey - sy) * e); await p.waitForTimeout(22); }
    await p.waitForTimeout(hold);
    if (timed) await p.evaluate(() => new Promise(res => { const F = window.__fp; const tick = () => { const a = F.S.aim; if (a && F.simulate(F.LV(), a.ang, a.p, F.S.clock).kind === 'fruit') { F.fire(a.ang * 180 / Math.PI, a.p); res(); } else requestAnimationFrame(tick); }; tick(); }));
    await p.mouse.up();
  };
  const best = (i, t) => p.evaluate(([i, t]) => { const F = window.__fp; const s = F.solve(i, t ?? F.S.clock); return [s.best.deg, s.best.p]; }, [i, t]);
  const find = (kind) => p.evaluate(kind => { const F = window.__fp; for (let a = 30; a > 0; a -= 0.5) for (let q = 0.5; q <= 1; q += 0.01) if (F.simulate(F.LV(), a * Math.PI / 180, q, F.S.clock + 0.9).kind === kind) return [a, q]; return [20, 0.8]; }, kind);
  // 1. Orchard, fence: first arrow sticks in the fence, the second plunks the apple
  let s = await find('fence'); await shot(s[0], s[1]); await p.waitForTimeout(900);
  s = await best(2); await shot(s[0], s[1]); await p.waitForTimeout(1800);
  // 2. Windy Hill, the bird: timed win
  await p.evaluate(() => window.__fp.go(9)); await p.waitForTimeout(400);
  s = await p.evaluate(() => { const F = window.__fp; const t = F.S.clock + 0.75; const r = F.solve(9, t); return [r.best.deg, r.best.p]; });
  await shot(s[0], s[1], 100, true); await p.waitForTimeout(1800);
  // 3. Beach, rolling Lulu: a bonk (suction cup on the forehead, she faints)
  await p.evaluate(() => window.__fp.go(11)); await p.waitForTimeout(400);
  s = await find('head'); await shot(s[0], s[1]); await p.waitForTimeout(2100);
  // 4. Sunset Fair, Bert on the trampoline: cherry plunked
  await p.evaluate(() => window.__fp.go(17)); await p.waitForTimeout(400);
  s = await p.evaluate(() => { const F = window.__fp; const r = F.solve(17, F.S.clock + 0.75); return [r.best.deg, r.best.p]; });
  await shot(s[0], s[1], 100, true); await p.waitForTimeout(2800);
  console.log(start.toFixed(2), ((Date.now() - t0) / 1000).toFixed(2));
  await ctx.close(); await b.close();
})();
