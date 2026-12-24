// Deterministic frame renderer: serves scene.html + build data, steps the timeline frame by frame,
// captures each frame (WebGL + HTML overlays) and pipes it into ffmpeg.
// usage: node render.cjs <w> <h> <out.mp4|stills:t1,t2,..> [buildDir] [threeDir]
const http = require('http'), fs = require('fs'), path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const [W, H] = [+process.argv[2], +process.argv[3]];
const OUT = process.argv[4];
const BUILD = process.argv[5] || '/tmp/lf/build';
const THREE = process.argv[6] || '/tmp/lf/render/node_modules/three';
const FPS = 30, T = 40;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.bin': 'application/octet-stream' };

const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  let f = null;
  if (u === '/' || u === '/scene.html') f = path.join(__dirname, 'scene.html');
  else if (u.startsWith('/build/')) f = path.join(BUILD, u.slice(7));
  else if (u.startsWith('/three/')) f = path.join(THREE, u.slice(7));
  if (!f || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});

(async () => {
  await new Promise(r => server.listen(0, r));
  const port = server.address().port;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('console', m => console.log('[page]', m.text()));
  page.on('pageerror', e => console.log('[pageerror]', e.message));
  await page.goto(`http://127.0.0.1:${port}/?w=${W}&h=${H}`);
  await page.waitForFunction(() => window.ready === true, null, { timeout: 300000 });
  const t0 = Date.now();
  if (OUT.startsWith('stills:')) {
    const [, list, dir] = OUT.match(/^stills:([^@]+)@?(.*)$/);
    for (const t of list.split(',').map(Number)) {
      await page.evaluate(t => window.renderAt(t), t);
      await page.screenshot({ path: path.join(dir || '.', `still_${W}x${H}_${String(t).padStart(4, '0')}.png`) });
      console.log('still', t, ((Date.now() - t0) / 1000).toFixed(1) + 's');
    }
  } else {
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
    const N = FPS * T;
    for (let i = 0; i < N; i++) {
      await page.evaluate(t => window.renderAt(t), i / FPS);
      const buf = await page.screenshot({ type: 'jpeg', quality: 97 });
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (i % 60 === 0) console.log(`frame ${i}/${N} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
  }
  console.log('render time', ((Date.now() - t0) / 1000).toFixed(1), 's');
  await browser.close(); server.close();
})();
