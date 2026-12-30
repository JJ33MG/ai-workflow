// The stage: centre line, height profile and ground height, all from one seed (no three.js, runs in node too).
import { rng } from "./logic.js";

export const DS = 2;            // metres between stations
export const HALF = 6.2;        // half width of the driveable road
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

/** Value noise in the plane, 0..1, fixed per seed. */
export function makeNoise(seed) {
  const r = rng(seed), p = new Float32Array(4096);
  for (let i = 0; i < 4096; i++) p[i] = r();
  const at = (x, y) => p[(Math.imul(x, 73856093) ^ Math.imul(y, 19349663)) & 4095];
  const n = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return lerp(lerp(at(xi, yi), at(xi + 1, yi), u), lerp(at(xi, yi + 1), at(xi + 1, yi + 1), u), v);
  };
  n.fbm = (x, y, o = 4) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { s += n(x, y) * a; t += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; } return s / t; };
  return n;
}

/** Corner list per part of the stage: [length, degrees]. Straight = 0 degrees. The heading always comes back towards north. */
function corners(seed) {
  const r = rng(seed), list = [], marks = {};
  let h = 0, len = 0;
  const add = (l, a) => { list.push([l, a]); h += a; len += l; };
  let side = r() < 0.5 ? -1 : 1;
  const turn = (lMin, lMax, aMin, aMax, straight) => {
    const l = lerp(lMin, lMax, r());
    let a = lerp(aMin, aMax, r()) * side;
    if (Math.abs(h + a) > 66) a = Math.sign(a) * Math.max(14, 66 - Math.abs(h)) * (Math.abs(h) > 52 ? -1 : 1);
    add(l, a); side = -side;
    if (r() < 0.18) side = -side;
    if (Math.abs(h) > 30) side = -Math.sign(h);
    if (straight) add(lerp(straight[0], straight[1], r()), 0);
  };
  add(118, 0);
  turn(110, 125, 22, 32, [10, 30]);
  while (len < 760) turn(82, 125, 34, 66, r() < 0.4 ? [20, 55] : null);
  marks.climb = len;
  while (len < 1500) turn(84, 112, 48, 84, r() < 0.3 ? [16, 40] : null);
  marks.crest = len;
  turn(120, 150, 26, 40, [20, 30]);
  add(110, -h * 0.75);
  marks.lake0 = len + 10;
  add(130, -h);
  turn(190, 210, 40, 54, null);
  turn(190, 210, 50, 62, null);
  marks.lake1 = len - 5;
  add(70, -h * 0.4);
  marks.night = len;
  while (len < 2820) turn(78, 118, 36, 74, r() < 0.45 ? [20, 60] : null);
  add(110, -h * 0.6);
  add(60, 0);
  marks.finish = len - 20;
  add(260, 0);
  return { list, marks, length: len };
}

export function makeTrack(seed) {
  const r = rng(seed ^ 0x9e37), { list, marks, length } = corners(seed);
  const n = Math.floor(length / DS) + 1;
  const X = new Float32Array(n), Z = new Float32Array(n), Y = new Float32Array(n), H = new Float32Array(n), K = new Float32Array(n);
  // curvature: every corner is a sin² bump, so the steering builds up and fades out
  let s0 = 0;
  for (const [l, a] of list) {
    if (a) for (let i = Math.ceil(s0 / DS); i * DS < s0 + l && i < n; i++) K[i] += (a * Math.PI / 180) * 2 / l * Math.sin(Math.PI * (i * DS - s0) / l) ** 2;
    s0 += l;
  }
  for (let i = 1; i < n; i++) {
    H[i] = H[i - 1] + (K[i] + K[i - 1]) / 2 * DS;
    const h = (H[i] + H[i - 1]) / 2;
    X[i] = X[i - 1] + Math.sin(h) * DS; Z[i] = Z[i - 1] + Math.cos(h) * DS;
  }
  const { climb, crest, lake0, lake1, finish } = marks;
  // height: rolling forest, a real climb, down to the lake, rolling night forest; some crests are jumps
  const jumps = [];
  const straightest = (a, b) => { let best = a, bk = 9; for (let s = a; s < b; s += 6) { let k = 0; for (let q = -24; q <= 50; q += 6) k = Math.max(k, Math.abs(K[clamp(Math.round((s + q) / DS), 0, n - 1)])); if (k < bk) { bk = k; best = s; } } return best; };
  jumps.push(straightest(240, 470), straightest(500, climb - 40), straightest(lake1 + 130, lake1 + 420), straightest(lake1 + 470, finish - 140));
  const ph = r() * TAU;
  for (let i = 0; i < n; i++) {
    const s = i * DS;
    let y = 46 * smooth(climb - 40, crest, s) - 34 * smooth(crest + 30, lake0 - 26, s) + 10 * smooth(lake1 + 60, lake1 + 420, s);
    const roll = smooth(40, 160, s) * (1 - smooth(lake0 - 90, lake0 - 40, s)) + smooth(lake1 + 40, lake1 + 130, s) * (1 - smooth(finish - 70, finish - 10, s));
    y += roll * (1.7 * Math.sin(s / 61 + ph) + 0.9 * Math.sin(s / 27 + ph * 2));
    for (const j of jumps) { const q = s - j; y += 2.0 * smooth(-34, -2, q) * (1 - smooth(1, 26, q)); }
    Y[i] = y;
  }
  const lakeY = Y[Math.round((lake0 + lake1) / 2 / DS)];
  const climbSide = r() < 0.5 ? 1 : -1;
  const noise = makeNoise(seed ^ 0x77);
  const T = { seed, n, X, Y, Z, H, K, length, marks, jumps, lakeY, climbSide, noise, finish, start: 26 };

  T.at = (s) => {
    const f = clamp(s / DS, 0, n - 1.001), i = Math.floor(f), k = f - i;
    return { x: lerp(X[i], X[i + 1], k), y: lerp(Y[i], Y[i + 1], k), z: lerp(Z[i], Z[i + 1], k), h: lerp(H[i], H[i + 1], k), k: lerp(K[i], K[i + 1], k) };
  };
  T.yAt = (s) => { const f = clamp(s / DS, 0, n - 1.001), i = Math.floor(f); return lerp(Y[i], Y[i + 1], f - i); };
  /** World position of (s, d); d > 0 is to the left hand of the driving direction's x axis (see `right`). */
  T.pos = (s, d) => { const p = T.at(s); return { x: p.x + Math.cos(p.h) * d, y: p.y, z: p.z - Math.sin(p.h) * d, h: p.h, k: p.k }; };
  T.lakeHalf = (s) => { const u = (s - lake0) / (lake1 - lake0); return u <= 0 || u >= 1 ? 0 : 92 * Math.pow(Math.sin(Math.PI * u), 0.55); };
  /** 1 on the ice, 0 on snow. */
  T.ice = (s, d) => smooth(0, 5, T.lakeHalf(s) - Math.abs(d));
  /** How far from the centre line a car may go. */
  T.limit = (s) => Math.max(HALF, Math.min(24, T.lakeHalf(s) - 6));
  const near = (x, z, i) => { const dx = x - X[i], dz = z - Z[i]; return dx * dx + dz * dz; };
  const refine = (x, z, i) => {
    // project on the two segments around station i
    let s = i * DS, d = 0, best = 1e18;
    for (const j of [i - 1, i]) {
      if (j < 0 || j >= n - 1) continue;
      const ex = X[j + 1] - X[j], ez = Z[j + 1] - Z[j], l2 = ex * ex + ez * ez, t = clamp(((x - X[j]) * ex + (z - Z[j]) * ez) / l2, 0, 1);
      const px = x - X[j] - ex * t, pz = z - Z[j] - ez * t, q = px * px + pz * pz;
      if (q < best) { best = q; const h = lerp(H[j], H[j + 1], t); s = (j + t) * DS; d = px * Math.cos(h) - pz * Math.sin(h); }
    }
    return { s, d };
  };
  /** Road coordinates of a world point; `hint` (the last s) makes it cheap for cars. */
  T.locate = (x, z, hint) => {
    let bi = 0, b = 1e18;
    if (hint != null) {
      const c = Math.round(hint / DS);
      for (let i = Math.max(0, c - 14); i <= Math.min(n - 1, c + 14); i++) { const q = near(x, z, i); if (q < b) { b = q; bi = i; } }
    } else {
      for (let i = 0; i < n; i += 10) { const q = near(x, z, i); if (q < b) { b = q; bi = i; } }
      const c = bi; for (let i = Math.max(0, c - 10); i <= Math.min(n - 1, c + 10); i++) { const q = near(x, z, i); if (q < b) { b = q; bi = i; } }
    }
    return refine(x, z, bi);
  };
  const parts = (s) => ({ climb: smooth(climb - 60, climb + 90, s) * (1 - smooth(crest + 60, crest + 190, s)), lake: smooth(lake0 - 90, lake0, s) * (1 - smooth(lake1, lake1 + 80, s)) });
  T.parts = parts;
  /** Ground height. `fine` adds the lumps of the ploughed snow bank (used by the road mesh). */
  T.height = (s, d, x, z, fine = 1) => {
    const a = Math.abs(d), base = T.yAt(s), W = T.lakeHalf(s);
    const p = parts(s);
    let y = base;
    // the road itself: almost flat, a little crown
    y += 0.05 * (noise(x * 0.35, z * 0.35) - 0.5) * smooth(0, 3, a);
    // ploughed bank: steep, lumpy, then falling back to the untouched snow
    const open = smooth(0, 14, W);
    const bankAt = HALF - 0.1 + (noise(s * 0.06, d > 0 ? 3 : 8) - 0.5) * 1.1;
    const lump = noise(x * 0.75, z * 0.75) * 0.65 + noise(x * 2.1, z * 2.1) * 0.35;
    const bank = smooth(bankAt, bankAt + 2.1, a) * (0.85 + (noise(s * 0.045, d > 0 ? 21 : 34)) * 0.8 + (lump - 0.4) * 0.85 * fine) - 0.45 * smooth(bankAt + 2.3, bankAt + 7, a);
    y += bank * (1 - open);
    const o = Math.max(0, a - 9);
    if (o > 0) {
      const rough = noise.fbm(x * 0.022, z * 0.022, 3);
      const forest = smooth(0, 46, o) * (1.5 + rough * 9) + o * 0.05;
      const side = Math.sign(d) === climbSide;
      const steep = side ? Math.min(o, 80) * 0.52 + rough * 8 * smooth(4, 40, o) + Math.max(0, o - 80) * 0.15 : -(smooth(2, 70, o) * 30 + Math.max(0, o - 60) * 0.1) + rough * 6 * smooth(6, 40, o);
      const flat = W > 0 ? 0 : rough * 1.6 * smooth(0, 20, o);
      y += lerp(lerp(forest, steep, p.climb), flat, p.lake) + (lump - 0.5) * 0.5 * fine * (1 - open);
    }
    if (W > 0) {
      const out = a - W;                       // metres outside the shore line
      y = lerp(y, lakeY + (out < 0 ? 0 : 0.5 * smooth(0, 5, out) + smooth(4, 70, out) * (2 + noise.fbm(x * 0.03, z * 0.03, 3) * 9)), smooth(0, 14, W));
    }
    // far from the road the hills round off, so the land never ends in a cut edge
    if (a > 95 && a > W + 60) y -= smooth(95, 165, a) * Math.max(0, y - base + 12);
    return y;
  };
  return T;
}

/** Fastest sensible speed per station: grip in the corner, braking before it, pulling out of it. */
export function speedProfile(T, { mu = 15.5, vmax = 45, accel = 7, brake = 11 } = {}) {
  const v = new Float32Array(T.n);
  for (let i = 0; i < T.n; i++) {
    const ice = T.ice(i * DS, 0), m = lerp(mu, mu * 0.62, ice);
    v[i] = Math.min(vmax, Math.sqrt(m / Math.max(1e-4, Math.abs(T.K[i]))));
  }
  for (let i = T.n - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * brake * DS));
  for (let i = 1; i < T.n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] ** 2 + 2 * accel * DS));
  return v;
}
