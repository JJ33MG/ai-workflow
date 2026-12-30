// Is the car always in the picture when it stands with its tail (or side) against a rock? node tools/camera.mjs [out] [course]
import { launch, serve } from "./pw.mjs";
import { mkdirSync } from "node:fs";
const out = process.argv[2] ?? "/dev/shm/rally/cam", kind = process.argv[3] ?? "canyon"; mkdirSync(out, { recursive: true });
const S = await serve(), b = await launch(); let bad = 0;
for (const [n, w, h] of [["phone", 390, 844], ["wide", 907, 510]]) {
  const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.on("pageerror", (e) => { bad++; console.log("PAGE", e); }); await p.goto(`${S.url}index.html?dev=1&q=0`); await p.waitForFunction(() => window.__rally?.state === "title", null, { timeout: 200000 }); await p.evaluate((k) => __rally.play(k), kind);
  const list = await p.evaluate(() => { // beside solid things along the course: rocks, walls, tunnels
    const R = __rally, T = R.T, res = []; R.auto = false; R.run(150); R.noDraw = true;
    const solids = [], seen = new Set(); for (let s = 60; s < T.finish; s += 6) for (const d of [-14, 0, 14]) { const q = T.pos(s, d); for (const o of T.solidsNear(q.x, q.z)) if (!seen.has(o.id) && /rock|tunnel|cliff/.test(o.kind) && o.poly && (o.h ?? 9) > (T.world === "desert" ? 1.6 : 0.9)) { seen.add(o.id); solids.push(o); } }
    const step = Math.max(1, Math.floor(solids.length / 14));
    for (let i = 0; i < solids.length; i += step) for (const turn of [0, 0.7, 1.57, -0.7]) { const o = solids[i], me = R.me, L = T.locate(o.x, o.z), c = T.at(L.s), h0 = Math.atan2(c.x - o.x, c.z - o.z), r = Math.max(...o.poly.map(([x, z]) => (x - o.x) * Math.sin(h0) + (z - o.z) * Math.cos(h0))) + 2.3;
      me.x = o.x + Math.sin(h0) * r; me.z = o.z + Math.cos(h0) * r; const q = T.locate(me.x, me.z, L.s); me.s = q.s; me.d = q.d; me.h = h0 + turn; me.y = me.ground = T.height(q.s, q.d, me.x, me.z); me.vx = me.vz = me.speed = me.vf = me.vy = me.yaw = 0; me.air = false; me.down = 0; me.stuck = 0; me.safe = 0; if (T.gapAt(q.s, 6) || q.s > T.finish - 90) continue;
      const at = [me.x, me.z]; for (let k = 0; k < 110; k++) R.frame(1 / 60);
      R.camera.updateMatrixWorld(); let x0 = 9, x1 = -9, y0 = 9, y1 = -9, front = true; const C = R.camera, V = C.position.clone(), sn = Math.sin(me.h), cs = Math.cos(me.h); for (const a of [-0.85, 0.85]) for (const f of [-2, 2]) for (const u of [0.1, 1.3]) { V.set(me.x + cs * a + sn * f, me.y + u, me.z - sn * a + cs * f).project(C); if (V.z > 1) front = false; x0 = Math.min(x0, V.x); x1 = Math.max(x1, V.x); y0 = Math.min(y0, V.y); y1 = Math.max(y1, V.y); }
      const cx = Math.max(0, Math.min(1, x1) - Math.max(-1, x0)) * Math.max(0, Math.min(1, y1) - Math.max(-1, y0)) / Math.max(1e-6, (x1 - x0) * (y1 - y0)); res.push({ at: [me.x, me.y, me.z], h: me.h, s: Math.round(me.s), turn, seen: front ? +cx.toFixed(2) : 0, box: [x0, x1, y0, y1].map((v) => +v.toFixed(2)) }); }
    R.noDraw = false; return res; });
  list.sort((a, c) => a.seen - c.seen); const poor = list.filter((x) => x.seen < 0.8); bad += poor.length; if (list.length < 10) bad++; console.log(`${n}: ${list.length} places, ${poor.length} with less than 80% of the car in the picture; worst`, JSON.stringify(list.slice(0, 3)));
  if (list.length) for (const [i, x] of [list[0], list[Math.floor(list.length / 2)]].entries()) { await p.evaluate((x) => { const R = __rally, me = R.me; [me.x, me.y, me.z] = x.at; const q = R.T.locate(me.x, me.z, x.s); me.s = q.s; me.d = q.d; me.h = x.h; me.vx = me.vz = me.speed = 0; me.down = 0; R.noDraw = true; for (let k = 0; k < 74; k++) R.frame(1 / 60); R.noDraw = false; R.frame(1 / 60); }, x); await p.waitForTimeout(400); await p.screenshot({ path: `${out}/${n}_${i}.png` }); }
}
await b.close(); S.close(); console.log(bad ? `${bad} FAILED` : "all passed"); process.exit(bad ? 1 : 0);
