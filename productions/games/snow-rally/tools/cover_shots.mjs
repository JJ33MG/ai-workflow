// Finds a moment in a real race and draws it from a camera beside the road, without the numbers on screen: the frames of the covers.
// node tools/cover_shots.mjs out w h '[{"n":"a","kind":"aurora","level":"amateur","from":480,"to":560,"near":8,"side":1,"views":[[angle,dist,height,fov,aimUp,aimSide]]}]' [supersampling]
// Pass 1 drives without drawing and keeps the best moment (own car sideways, a rival close by); pass 2 drives the same race again and draws it.
import { launch, serve } from "./pw.mjs"; import { mkdirSync } from "node:fs";
const [out, w = "640", h = "360", plan = "[]", ss = "1"] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const S = await serve(), b = await launch(), p = await b.newPage({ viewport: { width: +w, height: +h } }); p.setDefaultTimeout(280000); p.on("pageerror", (e) => console.log("PAGE", e)); await p.goto(`${S.url}index.html?dev=1&q=3`); await p.waitForFunction(() => window.__rally?.state === "title", null, { timeout: 240000 });
await p.addStyleTag({ content: "#hud,#btns,#skip,#over,#front,#load,#career{display:none!important}" });
await p.evaluate(() => { let fov = null, own = __rally.camera.fov; Object.defineProperty(__rally.camera, "fov", { get: () => fov ?? own, set: (v) => { own = v; } }); window.setFov = (v) => { fov = v; }; });
for (const j of JSON.parse(plan)) {
  const r = await p.evaluate(async (j) => {
    const R = __rally; R.setLevel(j.level ?? "amateur"); R.app.data.follow = {}; R.noDraw = true; await R.play(j.kind);
    // a driver who waits behind the next car and throws the car into the bend
    let hold = 0; const drive = (m, d, T) => { const i = d(m), g = Math.min(...R.rivals.map((a) => a.s - m.s).filter((x) => x > 0), 99), k = T.K[Math.min(T.n - 1, Math.round((m.s + m.speed * 0.35) / 2))]; if (g < (j.near ?? 8)) i.gas = 0; if (g > 30 && j.slow) R.rivals.forEach((a) => 0); if (m.s > j.from - 60 && m.s < j.to && Math.abs(k) > (j.k ?? 0.012) && !m.air) { i.hand = true; i.brake = 0; i.steer = Math.sign(k); } return i; };
    const score = () => { const m = R.me, g = Math.min(...R.rivals.map((a) => Math.hypot(a.x - m.x, a.z - m.z))), up = m.y - R.T.yAt(m.s); return m.down > 0 || m.s < j.from || m.s > j.to || R.rivals.some((a) => a.down > 0 && Math.abs(a.s - m.s) < 20) ? -99 : (j.air ? Math.min(3, up) : 3 * Math.min(0.75, Math.abs(m.slip))) - (j.close ?? 0.06) * Math.max(0, g - 5) - (g < 3 ? 1 : 0); };
    const go = (stop) => { R.app.data.follow = {}; R.auto = drive; R.begin(); let n = 0, best = [-98, 0]; while (R.me.s < j.to && R.state !== "done" && n < 9000) { R.frame(1 / 60); n++; const c = score(); if (c > best[0]) best = [c, n]; if (n === stop) return best; } return best; };
    const best = go(0); go(j.frame ?? best[1] + (j.shift ?? 0)); const m = R.me; return { frame: j.frame ?? best[1] + (j.shift ?? 0), score: best[0], s: m.s | 0, d: +m.d.toFixed(1), slip: +m.slip.toFixed(2), kmh: m.speed * 3.6 | 0, y: +(m.y - R.T.yAt(m.s)).toFixed(1), place: R.place, rivals: R.rivals.map((a) => [(a.s - m.s).toFixed(1), a.d.toFixed(1)].join("/")) };
  }, j); console.log(j.n, JSON.stringify(r));
  for (const [i, v] of j.views.entries()) { await p.evaluate(([v, ss, calm]) => { const R = __rally, m = R.me, [ang, dist, up, fov, au = 0.7, as = 0] = v, tr = Math.atan2(m.vx, m.vz), a = tr + ang, x = m.x + Math.sin(a) * dist, z = m.z + Math.cos(a) * dist; setFov(fov); const min = Math.min; if (ss > 1) { Math.min = () => { Math.min = min; return ss; }; R.applyQuality(); Math.min = min; } /* finer than any screen, then scaled down by the browser */ const L = R.T.locate(x, z, m.s), gy = R.T.height(L.s, L.d, x, z), g = Math.max(m.y, Number.isFinite(gy) && gy > m.y - 4 ? gy : m.y); R.view = [[x, g + up, z], [m.x + Math.cos(a) * as, m.y + au, m.z - Math.sin(a) * as]]; R.noDraw = false; const speed = m.speed; if (calm) m.speed = Math.min(speed, 14); /* less of the speed blur: a still picture */ R.frame(0); m.speed = speed; R.noDraw = true; }, [v, +ss, j.calm]); await p.screenshot({ path: `${out}/${j.n}_${i}.png` }); }
  await p.evaluate(() => { __rally.view = null; setFov(null); });
}
await b.close(); S.close();
