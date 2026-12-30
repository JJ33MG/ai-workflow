// In the real browser build: (1) is the drawn rock where the test thinks it is, (2) does any drawn car, at 30 and at 144 Hz,
// get into something, (3) photographs of the car resting nose-in, side-on and tail-in. node tools/rest.mjs outDir
import { launch, serve } from "./pw.mjs"; import { mkdirSync } from "node:fs";
import { makeTrack } from "../src/track.js"; import { skin, drawn, depthOf, COURSES } from "./solid.mjs"; import * as P from "../src/physics.js";
const out = process.argv[2]; mkdirSync(out, { recursive: true }); const S = await serve(), b = await launch(); let bad = 0; const ok = (n, v, x) => { console.log(v ? "ok  " : "FAIL", n, x); if (!v) bad++; };
const T = makeTrack(COURSES.desert), sk = skin(T), dr = drawn(T);
for (const [w, h] of [[1280, 720], [390, 844]]) {
  const phone = w < 600, p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: phone }); p.on("pageerror", (e) => ok("page error", false, String(e.stack).slice(0, 500)));
  await p.goto(`${S.url}index.html?dev=1&q=2&stage=canyon&level=amateur`); await p.waitForFunction(() => window.__rally, null, { timeout: 90000 });
  await p.evaluate(() => { const R = window.__rally; document.getElementById("load").style.display = "none"; R.begin(); R.run(170); R.noDraw = true; for (const a of R.rivals) a.s = 2600; });
  if (!phone) {
    const pts = await p.evaluate(() => { const R = window.__rally, g = []; R.scene.traverse((m) => { if (m.isMesh && m.geometry.attributes.aSD && m.geometry.index && m.name !== "ice") g.push(m.geometry); });
      const res = []; for (let s = 850.4; s < 1420; s += 17.3) for (const d of [-13, -10.4, -9, -8, 8, 9, 10.4, 13]) { const q = R.T.pos(s, d); let y = -1e9; for (const e of g) { const bs = e.boundingSphere; if (Math.hypot(q.x - bs.center.x, q.z - bs.center.z) > bs.radius) continue; const P = e.attributes.position.array, I = e.index.array; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; if (Math.abs(P[a] - q.x) > 9 || Math.abs(P[a + 2] - q.z) > 9) continue; const x1 = P[b] - P[a], z1 = P[b + 2] - P[a + 2], x2 = P[c] - P[a], z2 = P[c + 2] - P[a + 2], D = x1 * z2 - x2 * z1; if (Math.abs(D) < 1e-9) continue; const px = q.x - P[a], pz = q.z - P[a + 2], u = (px * z2 - x2 * pz) / D, v = (x1 * pz - px * z1) / D; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; y = Math.max(y, P[a + 1] + u * (P[b + 1] - P[a + 1]) + v * (P[c + 1] - P[a + 1])); } } res.push([s, d, y]); } return res; });
    // what counts is where the rock begins: on the steep face a hand's width sideways is a metre in height
    const low = pts.filter(([s, d]) => Math.abs(d) < T.rockAt(s, d) + 0.8), off = pts.map(([s, d, y]) => [Math.abs(y - sk(s, d)), s, d, +(Math.abs(d) - T.rockAt(s, d)).toFixed(1)]).sort((a, b) => b[0] - a[0]); console.log("    largest", JSON.stringify(off.slice(0, 4)));
    const diff = low.map(([s, d, y]) => Math.abs(y - sk(s, d))).sort((a, b) => a - b), most = diff[Math.floor(diff.length * 0.95)]; ok("drawn rock = measured rock", most < 0.1 && diff[diff.length - 1] < 0.35, `${low.length} points, 95% within ${(most * 100).toFixed(0)} cm in height, worst ${(diff[diff.length - 1] * 100).toFixed(0)} cm`);
    for (const hz of [30, 60, 144]) { let worst = 0, what = null, frames = 0, ends = [];
      for (const [s, a, v] of [[870, 0.5, 34], [900, -0.8, 25], [950, 1.57, 14], [1010, -1.2, 40], [1040, 2.6, 20], [1180, 0.2, 42], [1240, -2.2, 16], [1330, 1, 45], [1380, -0.4, 45]]) {
        const poses = await p.evaluate(([hz, s, a, v]) => { const R = window.__rally, m = R.me, w = R.T.pos(s, 0), l = []; Object.assign(m, { x: w.x, z: w.z, h: w.h + a, s, d: 0, vx: Math.sin(w.h + a) * v, vz: Math.cos(w.h + a) * v, vy: 0, yaw: 0, down: 0, tum: 0, stun: 0, safe: 0, air: false, free: null, stuck: 0, y: R.T.height(s, 0, w.x, w.z, 0), ground: null, speed: v }); m.ground = m.y; R.run(1); R.auto = () => ({ steer: 0, gas: 1, brake: 0, hand: false }); for (let i = 0; i < hz * 2.2; i++) { R.frame(1 / hz); const o = R.cars[0].root, e = o.rotation; if (i > 1 && !m.respawned && !(m.safe > 0)) l.push([o.position.x, m.y, o.position.z, e.y, m.s, m.d, m.air]); } return { l, end: [m.s, m.d, m.crashes] }; }, [hz, s, a, v]);
        for (const [x, y, z, h, s2, d, air] of poses.l) { frames++; const q = depthOf(T, sk, dr, { x, y, z, h, s: s2, d, air }); if (q.worst > worst) { worst = q.worst; what = q.what; } } ends.push(poses.end.map((q) => q.toFixed(3)).join("/")); }
      ok(`${hz} Hz: drawn car stays out`, worst < 0.1, `${frames} frames, worst ${(worst * 100).toFixed(1)} cm ${what ?? ""}`); console.log("    ends", ends.join(" ")); }
  }
  // resting: driven gently into the rock, then the picture
  for (const [name, turn, gas] of [["nose", 1.45, 0.5], ["side", 0.12, 0.5], ["tail", -1.75, -1]]) {
    const r = await p.evaluate(([turn, gas]) => { const R = window.__rally, m = R.me, s = 1010, w = R.T.pos(s, 2.5); Object.assign(m, { x: w.x, z: w.z, h: w.h + turn, s, d: 2.5, vx: 0, vz: 0, vy: 0, yaw: 0, down: 0, tum: 0, stun: 0, safe: 0, air: false, free: null, stuck: 0, y: R.T.height(s, 2.5, w.x, w.z, 0), speed: 0 }); m.ground = m.y; m.steer = 0; R.run(1); R.noDraw = true; let n = 0; R.auto = (c) => ({ steer: Math.abs(turn) < 0.5 ? 0.35 : 0, gas: gas > 0 && c.speed < 6 ? gas : 0, brake: gas < 0 ? 1 : 0, hand: false }); for (let i = 0; i < 200; i++) { R.frame(1 / 60); m.stuck = 0; n++; } R.auto = () => ({ steer: 0, gas: 0, brake: 0, hand: false }); for (let i = 0; i < 25; i++) R.frame(1 / 60); R.noDraw = false; R.frame(1 / 60); return { x: m.x, y: m.y, z: m.z, h: m.h, s: m.s, d: m.d, cam: R.camera.position.toArray() }; }, [turn, gas]);
    const q = depthOf(T, sk, dr, r), c = T.locate(r.cam[0], r.cam[2], r.s); ok(`${name} ${w}x${h}`, q.worst < 0.1 && sk(c.s, c.d) < r.cam[1] - 0.2, `d ${r.d.toFixed(2)} foot ${T.rockAt(r.s, 1).toFixed(2)} depth ${(q.worst * 100).toFixed(1)} cm, camera ${(r.cam[1] - sk(c.s, c.d)).toFixed(2)} m above the ground`);
    await p.screenshot({ path: `${out}/${name}_${w}x${h}.png` });
    // the same moment from beside the car, so the contact itself can be seen
    await p.evaluate(() => { const R = window.__rally, m = R.me, w = R.T.pos(m.s + (Math.abs(Math.sin(m.h - R.T.at(m.s).h)) > 0.7 ? -5.5 : -6.5), m.d - 2.6); const t = R.T.pos(m.s + 0.6, m.d + 0.8); R.view = [[w.x, m.y + 2.2, w.z], [t.x, m.y + 0.6, t.z]]; R.frame(1 / 240); R.view = null; });
    await p.screenshot({ path: `${out}/${name}_close_${w}x${h}.png` });
  }
  await p.close();
}
await b.close(); S.close(); console.log(bad ? bad + " FAILED" : "all ok"); process.exit(bad ? 1 : 0);
