// Deterministic renderer for scene.html: serves the scene + a build dir, steps the timeline frame by frame,
// captures each frame (WebGL + HTML overlays) and pipes it to ffmpeg; or makes stills; or runs the frame checks.
// usage:
//   node render.cjs video  <w> <h> <out.mp4>          [build] [query]
//   node render.cjs stills <w> <h> <t1,t2,..> <dir>  [build] [query]   (jpg if query has &jpg=1)
//   node render.cjs check  <w> <h> <out.json>         [build] [query]
// env PF_THREE = path to node_modules/three
const http = require('http'), fs = require('fs'), path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const [mode, W, H] = [process.argv[2], +process.argv[3], +process.argv[4]];
let rest = process.argv.slice(5);
const OUT = rest[0];
const DIR = mode === 'stills' ? rest[1] : null;
if (mode === 'stills') rest = rest.slice(1);
const BUILD = rest[1] || '/tmp/lf/build';
const QS = rest[2] || '';
const THREE = process.env.PF_THREE || '/tmp/lf/render/node_modules/three';
const FPS = 30, T = +((QS.match(/[?&]T=([\d.]+)/) || [])[1] || 46);     // a v2 film says how long it is (film_v2.pick_total)
// a piece of the film: &from=12&to=9 renders second 12 back to second 9 (backwards), &dur=2.4 = in how many seconds
const num = k => +((QS.match(new RegExp('[?&]' + k + '=([\\d.]+)')) || [])[1] ?? NaN), F0 = num('from') || 0, F1 = num('to') || (num('to') === 0 ? 0 : T), LEN = num('dur') || (QS.includes('to=') || QS.includes('from=') ? Math.abs(F1 - F0) : T);
const V2 = /[?&]v=2(&|$)/.test(QS);           // film look v2: scene_v2.html (overlay.json from film_v2.py)
const HOUSE = /[?&]scene=house(&|$)/.test(QS); // the house in 3D: scene_house.html (house3d/)
const FONTS = process.env.PF_FONTS || '';     // the site's type pair, fetched into the cache by make_order.py
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.bin': 'application/octet-stream', '.png': 'image/png' };

const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  let f = null;
  if (u === '/' || u === '/scene.html') f = path.join(__dirname, HOUSE ? 'scene_house.html' : V2 ? 'scene_v2.html' : 'scene.html');
  else if (u.startsWith('/fonts/') && FONTS) f = path.join(FONTS, path.basename(u));
  else if (u.startsWith('/build/')) f = path.join(BUILD, path.normalize(u.slice(7)).replace(/^(\.\.[/\\])+/, ''));
  else if (u.startsWith('/three/')) f = path.join(THREE, path.normalize(u.slice(7)).replace(/^(\.\.[/\\])+/, ''));
  if (!f || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const port = server.address().port;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', e => { console.log('[pageerror]', e.message); process.exitCode = 3; if (HOUSE) process.exit(3); });
  page.on('console', m => { if (m.type() === 'error') console.log('[page]', m.text()); });
  await page.goto(`http://127.0.0.1:${port}/?w=${W}&h=${H}${QS}`);
  await page.waitForFunction(() => window.ready === true, null, { timeout: 600000 });
  const t0 = Date.now();
  if (mode === 'check') {
    const res = await page.evaluate((T) => { const o = []; for (let t = 0; t <= T; t += 0.5) o.push(window.checkAt(t)); return o; }, T);
    fs.writeFileSync(OUT, JSON.stringify(res));
  } else if (mode === 'stills') {
    const jpg = QS.includes('jpg=1');
    for (const t of OUT.split(',').map(Number)) {
      await page.evaluate(t => window.renderAt(t), t);
      const p = path.join(DIR, `still_${W}x${H}_${String(t).padStart(4, '0')}.${jpg ? 'jpg' : 'png'}`);
      await page.screenshot(jpg ? { path: p, type: 'jpeg', quality: 93 } : { path: p });
    }
  } else {
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
    const N = Math.round(FPS * LEN);
    for (let i = 0; i < N; i++) {
      await page.evaluate(t => window.renderAt(t), F0 + (F1 - F0) * i / Math.max(1, N));
      const buf = await page.screenshot({ type: 'jpeg', quality: 95 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (i % 150 === 0) console.log(`[${W}x${H}] frame ${i}/${N} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
  }
  console.log(`[${W}x${H}] ${mode} done in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(2); });
