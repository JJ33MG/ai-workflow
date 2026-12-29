// [EP=2] node render.cjs <work> <a|b> <out.mp4>      the film (silent); EP = episode number, default 1
// node render.cjs <work> <a|b> <out_dir> 0.5,3.2,…   stills
const { chromium } = require('/opt/node-tools/node_modules/playwright'), http = require('http'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const [W, V, OUT, AT] = process.argv.slice(2), FPS = 30, E = process.env.EP || '1';
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(u.startsWith('/w/') ? W : __dirname, path.normalize(u.slice(2))); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise((r) => srv.once('listening', r));
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); p.on('pageerror', (e) => console.error('PAGE', e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/k/${E === '1' ? 'ep1.html' : `ep.html?${E}`}`); const info = await p.evaluate((v) => init(v), V); console.log(JSON.stringify(info));
  const frame = async (t) => Buffer.from((await p.evaluate(async (t) => { await draw(t); return document.getElementById('c').toDataURL('image/jpeg', .94); }, t)).split(',')[1], 'base64');
  if (AT) { fs.mkdirSync(OUT, { recursive: true }); for (const t of AT.split(',')) fs.writeFileSync(`${OUT}/${V}_${(+t).toFixed(2).padStart(5, '0')}.jpg`, await frame(+t)); }
  else { const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', FPS, '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-threads', '2', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', OUT], { stdio: ['pipe', 'inherit', 'inherit'] });
    const n = Math.round(info.total * FPS), t0 = Date.now(); for (let i = 0; i < n; i++) { if (!ff.stdin.write(await frame(i / FPS))) await new Promise((r) => ff.stdin.once('drain', r)); if (i % 150 === 0) console.log(i, n, ((Date.now() - t0) / 1000).toFixed(0) + 's'); }
    ff.stdin.end(); await new Promise((r) => ff.on('close', r)); }
  await b.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
