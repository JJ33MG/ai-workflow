// Where the car stands while the garage is open: a flat piece of road with nothing between the car and the camera, on any
// course. The camera keeps still and the car turns, so what was free stays free. Pure: no three.js.
const FAR = 19; // the furthest the garage camera ever stands (a narrow phone)

/** Metres of free view beside the line from the car to the camera at angle a; below 0: something stands in it. */
export function freeView(T, s, a) {
  const c = T.pos(s, 0), y = T.yAt(s), sx = Math.sin(a), sz = Math.cos(a); let free = 9;
  const need = (f) => 2.9 * (1 - f / FAR) + 0.7; // as wide as the car near it, narrow at the camera
  const test = (o, r) => { const dx = o.x - c.x, dz = o.z - c.z, f = dx * sx + dz * sz; if (f < -3.2 || f > FAR + 1) return; free = Math.min(free, Math.abs(dx * sz - dz * sx) - r - need(Math.max(0, Math.min(FAR, f)))); };
  const S = T.scenery; for (const t of S.trees) test(t, t.w * 0.5); for (const o of S.rocks) test(o, o.k * 1.2); for (const o of S.items) test(o, 1.4 + (o.len ?? 0) / 2); for (const o of S.houses ?? []) test(o, 5 * (o.k ?? 1)); for (const o of S.crowd ?? []) if (Number.isFinite(o.x)) test(o, 0.6);
  // the ground: under the line from the camera (as low as 0.2 of its distance above the car) to the wheels
  let hint = s; for (let f = 2; f <= FAR; f += 1.5) for (const e of [-1, 0, 1]) { const w = e * need(f) * 0.8, x = c.x + sx * f + sz * w, z = c.z + sz * f - sx * w, q = T.locate(x, z, hint); if (!e) hint = q.s; if (T.height(q.s, q.d, x, z) > y + 0.25 + f * 0.19) return -1; }
  return free;
}
const cache = new WeakMap();
/** { s, x, y, z, a }: place of the car and the angle at which the camera stands. */
export function garageSpot(T) {
  if (cache.has(T)) return cache.get(T); let best = null;
  const closed = (s) => (T.tunnels ?? []).some((t) => s > t.a - 30 && s < t.b + 30) || (T.gaps ?? []).some((g) => s > g.a - 45 && s < g.b + 25) || (T.bridges ?? []).some((b) => s > b.a - 22 && s < b.b + 22) || (T.marks.jumps ?? []).some((j) => s > j.s - 34 && s < j.s + 58) || Math.abs(s - T.start - 40) < 32 || Math.abs(s - T.finish) < 32 || (T.loop && Math.abs(s - T.marks.line) < 32);
  for (let s = T.start + 80; s < T.finish - 40 && !(best?.free > 1.5); s += 12) {
    if (closed(s) || Math.abs(T.yAt(s + 6) - T.yAt(s - 6)) > 0.55) continue; const h = T.at(s).h, p = T.pos(s, 0);
    for (const o of [0, 0.12, -0.12, 0.25, -0.25]) for (const back of [0, Math.PI]) { const a = h + o + back, free = freeView(T, s, a); if (!best || free > best.free) best = { s, x: p.x, y: T.yAt(s), z: p.z, a, free }; }
  }
  cache.set(T, best); return best;
}
