// 3D frames for "It never stops": node render.cjs <times.json> <outdir> stills hook:0.1,grow:2 | part 0/3   (1080x1920 JPEGs named <shot>_<frame>.jpg)
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const [times, out, mode, arg] = process.argv.slice(2), FPS = 30, T = JSON.parse(fs.readFileSync(times));
const root = path.join(__dirname, '../../games/snow-rally/node_modules/three'), img = '/home/user/roadgem/frontend/node_modules/three-globe/example/img';
const srv = http.createServer((q, r) => {
  const u = q.url.split('?')[0]; const f = u === '/' ? null : u.startsWith('/three/') ? path.join(root, u.slice(7)) : u.startsWith('/img/') ? path.join(img, path.basename(u)) : path.join(__dirname, path.basename(u));
  if (!f) { r.writeHead(200, { 'Content-Type': 'text/html' }); return r.end('<body style="margin:0"><script type="importmap">{"imports":{"three":"/three/build/three.module.js"}}</script><script type="module" src="/scene.js"></script>'); }
  if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : 'image/jpeg' }); fs.createReadStream(f).pipe(r);
});
(async () => {
  fs.mkdirSync(out, { recursive: true }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
  p.on('pageerror', e => { console.log('[err]', e.message); process.exit(3); }); p.on('console', m => { if (m.type() === 'error') console.log('[page]', m.text()); });
  await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => window.ready, null, { timeout: 120000 });
  let jobs = [];
  if (mode === 'stills') for (const x of arg.split(',')) { const [n, t] = x.split(':'); jobs.push([n, Math.round(+t * FPS)]); }
  else { const [k, n] = arg.split('/').map(Number); for (const [name, len] of T) for (let i = 0; i <= Math.ceil(len * FPS); i++) jobs.push([name, i]); const a = Math.floor(jobs.length * k / n), z = Math.floor(jobs.length * (k + 1) / n); jobs = jobs.slice(a, z); }
  const len = Object.fromEntries(T), t0 = Date.now(); let n = 0;
  for (const [name, i] of jobs) {
    const f = path.join(out, `${name}_${String(i).padStart(4, '0')}.jpg`); if (mode !== 'stills' && fs.existsSync(f)) continue;
    const d = await p.evaluate(([name, t, T]) => window.frame(name, t, T), [name, i / FPS, len[name]]); fs.writeFileSync(f + '.tmp', Buffer.from(d.split(',')[1], 'base64')); fs.renameSync(f + '.tmp', f);
    if (++n % 60 === 0) console.log(n, '/', jobs.length, ((Date.now() - t0) / n / 1000).toFixed(2), 's per frame');
  }
  console.log('done', n, ((Date.now() - t0) / Math.max(1, n) / 1000).toFixed(2), 's per frame'); await b.close(); srv.close();
})();
