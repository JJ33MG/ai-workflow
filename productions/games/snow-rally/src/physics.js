// Car handling (arcade, tuned for long controllable slides), the rivals and the reference driver. Runs in node too.
import { DS, HALF, smooth, speedProfile } from "./track.js";
import { rng, LEVELS } from "./logic.js";
import { HW, HL, overlap, outline, rolled, shape, boxOut } from "./contact.js";

export const STEP = 1 / 60;
export const VMAX = 47;
const G = 21, G_AIR = 16.5; // a flight hangs a little longer than the springs would like
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };

/** What a car can be better or worse at, as multipliers on the starter car (garage.js makes them from car and tuning). */
export const SPEC = { vmax: 1, accel: 1, brake: 1, grip: 1, ice: 1, rough: 1, hand: 1, turn: 1, mass: 1 };
/** How a rival drives, neutral values (drivers.js gives each driver an own set; see makeRivals and stepRivals). */
export const STYLE = { corner: 1, straight: 1, slide: 1, brake: 1, jump: 1, line: 0, slips: 1, wild: 0, defend: 0, bold: 0, rough: 1, start: 1, finish: 1 };

export function makeCar(T, s, d, spec = null) {
  const p = T.pos(s, d);
  return { spec: { ...SPEC, ...spec }, x: p.x, z: p.z, y: T.height(s, d, p.x, p.z, 0), h: p.h, vx: 0, vz: 0, vy: 0, yaw: 0, steer: 0, s, d, slip: 0, speed: 0, vf: 0, ice: 0, air: false, airTime: 0, landed: 0, wall: 0, bump: 0, spin: 0, gear: 1, rpm: 0.2, roll: 0, pitch: 0, comp: 0, throttle: 0, braking: 0,
    stun: 0, down: 0, tum: 0, tumRate: 0, safe: 0, stuck: 0, noWay: 0, wayS: s, event: null, land: null, respawned: false, crashes: 0, hits: 0, scrapes: 0, airTotal: 0, airBest: 0 };
}

// ---------------------------------------------------------------- crashes
/** How bad it is, from the speed and the angle of the impact (0 = along the obstacle, PI/2 = head on). Only the part of
 *  the speed that goes INTO the obstacle counts: 60 km/h or more straight in ends the run-up, the rest you can hold. */
export const HIT = 6.5, CRASH = 16.5;
export function crashGrade(speed, angle = Math.PI / 2) {
  const n = Math.abs(speed * Math.sin(angle));
  return n >= CRASH ? "crash" : n >= HIT ? "hit" : "scrape";
}
const CRASH_TIME = 1.5, SAFE_TIME = 1.7;
/** A hard crash: the car tumbles on with what speed is left, then comes back on the road. */
function goDown(c, n, side) { if (c.down > 0) return; c.down = CRASH_TIME; c.crashes++; c.tum = 0; c.tumRate = (side || 1) * clamp(4 + n * 0.16, 5, 10); c.vy = Math.max(c.vy, clamp(n * 0.2, 3, 6)); c.air = true; c.airTime = 0; c.vx *= 0.45; c.vz *= 0.45; c.bump = 1; }
/** A spot on the road, on the free line, never in front of an obstacle's nose or short of a canyon run-up. */
export function respawnSpot(T, s) {
  let q = Math.max(T.start, s - 7);
  const m = T.sm(q);
  for (const g of T.tunnels) if (m > g.a - 12 && m < g.a + 6) q += g.a - 14 - m; // clear of the wall's nose
  for (const g of T.gaps) if (m > g.a - 84 && m < g.b + 1) q += g.a - 86 - m;
  return { s: q, d: T.lane(q).line };
}
export function respawn(c, T) {
  const p = respawnSpot(T, c.s), w = T.pos(p.s, p.d), v = 13;
  Object.assign(c, { x: w.x, z: w.z, h: w.h, s: p.s, d: p.d, vx: Math.sin(w.h) * v, vz: Math.cos(w.h) * v, vy: 0, yaw: 0, steer: 0, slip: 0, speed: v, vf: v, air: false, airTime: 0, down: 0, tum: 0, stun: 0, stuck: 0, safe: SAFE_TIME, comp: 0, bump: 0, respawned: true, gear: 1, lost: false, free: null });
  c.y = c.ground = T.height(c.s, c.d, c.x, c.z, 0);
}
/** Apply an impact: normal (nx, nz) points away from the obstacle. Nothing here turns the car back to the road. */
export function impact(c, nx, nz, kind = "rock") {
  const n = -(c.vx * nx + c.vz * nz); if (n <= 0) return null;
  let grade = crashGrade(n); const v = Math.hypot(c.vx, c.vz), side = Math.sign(nx * Math.cos(c.h) - nz * Math.sin(c.h)) || 1;
  if (kind === "log" && grade === "crash") grade = "hit"; // you bounce over a log
  if (kind === "log") { const k = grade === "hit" ? 0.66 : 0.9; c.vx *= k; c.vz *= k; if (!c.air && v > 9) { c.air = true; c.airTime = 0; c.vy = 3.4; } }
  else {
    c.vx += nx * n * (grade === "scrape" ? 1.02 : 1.18); c.vz += nz * n * (grade === "scrape" ? 1.02 : 1.18);
    const k = grade === "scrape" ? 1 - n * 0.012 : 0.74; c.vx *= k; c.vz *= k;
  }
  if (n > 1) c.wall = Math.max(c.wall, clamp(n / 9, 0.2, 1));
  c.bump = Math.max(c.bump, clamp(n / 13, 0, 1));
  if (grade === "hit") { c.hits++; c.stun = Math.max(c.stun, 0.55 + n * 0.035); c.yaw += side * clamp(n * 0.26, 1.4, 3.4) * (kind === "log" ? 0.35 : 1); }
  if (grade === "crash") goDown(c, n, side);
  if (n > 1.2) { if (grade === "scrape") c.scrapes++; if (!c.event || c.event.n < n) c.event = { grade, kind, n, x: c.x - nx, z: c.z - nz }; }
  return grade;
}
const SIDES = outline(), STEP_UP = 0.6;
/** The deepest place where the car is inside the canyon rock: { nx, nz, depth, rx, rz } or null. */
function inRock(c, T, hw) {
  if (T.rockAt(c.s, 1) === Infinity && T.rockAt(Math.min(T.length, c.s + 3), 1) === Infinity && T.rockAt(Math.max(0, c.s - 3), 1) === Infinity) return null;
  const sin = Math.sin(c.h), cos = Math.cos(c.h), pts = hw === HW ? SIDES : outline(hw); let best = null;
  for (const [r, f] of pts) {
    const rx = cos * r + sin * f, rz = -sin * r + cos * f, q = T.locate(c.x + rx, c.z + rz, c.s), sg = q.d < 0 ? -1 : 1, foot = T.rockAt(q.s, sg), over = Math.abs(q.d) - foot;
    if (!(over > 0.04) || (best && over <= best.depth)) continue;
    const e = T.pos(q.s, sg * (foot + 2.8)); if (T.height(q.s, sg * (foot + 2.8), e.x, e.z, 0) < c.y + 0.35) continue; // only a low rim here: nothing to hit
    // straight out of the rock: across the road, turned by how fast the rock comes closer
    const h = T.at(q.s).h, k = clamp((T.rockAt(q.s + 0.75, sg) - T.rockAt(q.s - 0.75, sg)) / 1.5 || 0, -1.2, 1.2), l = Math.hypot(1, k), a = -sg / l, b = k / l;
    best = { nx: Math.cos(h) * a + Math.sin(h) * b, nz: -Math.sin(h) * a + Math.cos(h) * b, depth: over / l, rx, rz };
  }
  return best;
}
const settled = (c, T, hw) => { if ((inRock(c, T, hw)?.depth ?? 0) > 0.06) return false; for (const o of T.solidsNear(c.x, c.z)) if (o.kind !== "soft" && o.kind !== "log" && !T.gone.has(o.id) && c.y < o.y + o.h && c.y + 1.9 > o.y && (overlap(c.x, c.z, c.h, hw, HL, o)?.depth ?? 0) > 0.04) return false; return true; };
/** Barrels, snowmen, crates and boards fly, a log rolls away. */
function knock(c, T, o, vx = c.vx, vz = c.vz) {
  const v = Math.hypot(vx, vz), k = v > 0.01 ? Math.max(1, 5 / v) : 1; // away in front of the bumper, however slow it is met
  let push = 0; if (v > 0.01) while (push < 2.4 && overlap(c.x, c.z, c.h, HW, HL, { ...o, x: o.x + vx / v * push, z: o.z + vz / v * push, poly: o.poly?.map(([x, z]) => [x + vx / v * push, z + vz / v * push]) })) push += 0.2;
  T.gone.add(o.id); T.knocked.push({ item: o.item, vx: vx * k, vz: vz * k, dx: v > 0.01 ? vx / v * push : 0, dz: v > 0.01 ? vz / v * push : 0 });
}
/** Keeps every part of the car out of everything solid and makes the bump that belongs to it. `hw`: half its width now
 *  (more while it rolls); `quiet`: only out of the way, no damage (just after a respawn, or already tumbling). */
function contacts(c, T, hw = HW, quiet = false, landing = false) {
  const old = c.free, tried = new Set(); let turn = 0;
  for (let pass = 0; pass < 8; pass++) {
    let hit = landing ? null : inRock(c, T, hw), kind = "wall", key = "wall"; if (hit && hit.depth > 2.6) { c.lost = true; return; }
    const sin = Math.sin(c.h), cos = Math.cos(c.h);
    for (const o of T.solidsNear(c.x, c.z)) {
      if (T.gone.has(o.id) || c.y > o.y + o.h || c.y + 1.9 < o.y) continue;
      const q = overlap(c.x, c.z, c.h, hw, HL, o); if (!q) continue;
      if (o.kind === "soft" || o.kind === "log") {
        const heavy = o.kind === "log"; knock(c, T, o); if (quiet) continue;
        if (heavy) { const a = Math.atan2(c.vx, c.vz); impact(c, -Math.sin(a), -Math.cos(a), "log"); continue; }
        if (o.light) { if (!c.event) c.event = { grade: "scrape", kind: "pole", n: 2, x: o.x, z: o.z }; continue; }
        { const k = 0.93 ** (1 / (c.spec?.mass ?? 1)); c.vx *= k; c.vz *= k; } c.bump = Math.max(c.bump, 0.25); c.yaw += (Math.sign((c.x - o.x) * cos - (c.z - o.z) * sin) || 1) * 0.35; c.scrapes++;
        if (!c.event) c.event = { grade: "scrape", kind: T.scenery.items[o.item].kind, n: 5, x: o.x, z: o.z };
        continue;
      }
      if ((landing ? c.landed > 0 || c.air : c.air && c.vy < 0) && c.y > o.y + o.h - 0.55 && o.kind !== "leg" && o.kind !== "tree") { // comes down on top of it: bounces on
        c.y = o.y + o.h + 0.02; const n = -c.vy; c.vy = 4; c.air = true; c.vx *= 0.8; c.vz *= 0.8; if (!quiet) { c.bump = 1; c.hits++; c.stun = Math.max(c.stun, 0.6); c.event = { grade: "hit", kind: o.kind, n: Math.max(HIT, n), x: o.x, z: o.z }; } continue;
      }
      if (!hit || q.depth > hit.depth) { hit = q; kind = o.kind === "rail" || o.kind === "leg" || o.kind === "house" ? "wall" : o.kind; key = o.id; }
    }
    if (!hit) break;
    c.x += hit.nx * (hit.depth + 0.004); c.z += hit.nz * (hit.depth + 0.004);
    if (!tried.has(key)) {
      tried.add(key);
      // the end that touches is pushed away: a nose that slides along a wall turns along with it
      if (hit.rx == null) { let m = 1e9; for (const [r, f] of SIDES.slice(0, 4)) { const rx = cos * r + sin * f, rz = -sin * r + cos * f, p = rx * hit.nx + rz * hit.nz; if (p < m - 0.05) { m = p; hit.rx = rx; hit.rz = rz; } } if (Math.abs(hit.nx * sin + hit.nz * cos) > 0.985 || Math.abs(hit.nx * cos - hit.nz * sin) > 0.985) hit.rx = hit.rz = 0; }
      const n = -(c.vx * hit.nx + c.vz * hit.nz); if (n > 0) turn += clamp((hit.rz * hit.nx - hit.rx * hit.nz) / HL, -1, 1) * Math.min(1.1, 0.25 + n * 0.09);
      if (quiet) { if (n > 0) { c.vx += hit.nx * n * 1.1; c.vz += hit.nz * n * 1.1; } } else impact(c, hit.nx, hit.nz, kind);
    } else { const n = -(c.vx * hit.nx + c.vz * hit.nz); if (n > 0) { c.vx += hit.nx * n; c.vz += hit.nz * n; } }
  }
  if (tried.size) {
    c.yaw += turn;
    if (!settled(c, T, hw) && old) { c.x = old.x; c.z = old.z; c.h = old.h; c.vx *= 0.2; c.vz *= 0.2; c.yaw = 0; } // wedged: back to where it still fitted
    const q = T.locate(c.x, c.z, c.s); c.s = q.s; c.d = q.d;
  }
  if (!T.solidsNear(c.x, c.z).length || settled(c, T, hw)) c.free = { x: c.x, z: c.z, h: c.h };
}
/** The edge of a canyon gap: the front that comes too low hits the cliff and drops, a little too low still scrapes over. */
function lip(c, T, tumbling) {
  const g = T.gapNear(c.s); if (!g) return false;
  const sin = Math.sin(c.h), cos = Math.cos(c.h), rise = () => { let m = -1e9, at = 0; for (const [r, f] of SIDES) { const x = c.x + cos * r + sin * f, z = c.z - sin * r + cos * f, q = T.locate(x, z, c.s), y = T.height(q.s, q.d, x, z, 0) - c.y; if (y > m) { m = y; at = T.sm(q.s); } } return { m, at }; };
  let q = rise(); if (q.m <= 0.05) return false; const far = q.at > (g.a + g.b) / 2; if (!tumbling && !far && c.s < g.a - 0.5) return false; // still on the ramp, which rises in front of it
  const on = T.height(c.s, c.d, c.x, c.z, 0) > c.y - 0.4;
  if (g.floor && on && far && T.sm(c.s) > g.b + 1.5) return false; // down beyond the edge, on the shoulder of the dam
  if (!tumbling && q.m <= STEP_UP) { if (!on && far && c.vy < 0) { c.y += q.m; c.vy = 0; } return false; }
  if (q.m <= STEP_UP && on) return false;
  const h = T.at(c.s).h, e = far ? -1 : 1, nx = Math.sin(h) * e, nz = Math.cos(h) * e; for (let i = 0; i < 40 && q.m > 0.3; i++) { c.x += nx * 0.15; c.z += nz * 0.15; q = rise(); }
  const n = -(c.vx * nx + c.vz * nz); if (n > 0) { c.vx += nx * n * 1.12; c.vz += nz * n * 1.12; }
  const p = T.locate(c.x, c.z, c.s); c.s = p.s; c.d = p.d; if (tumbling) return true;
  if (n > 3) { goDown(c, 20, 1); c.vy = 0; c.event = { grade: "crash", kind: "wall", n: 20, x: c.x - nx * 2, z: c.z - nz * 2 }; return true; }
  return false;
}
/** Lying in the snow: slides and rolls on, then back to the road. */
function tumble(c, T, dt) {
  c.down -= dt; c.tum += c.tumRate * dt; c.tumRate *= 1 - 1.1 * dt; c.h = wrap(c.h + c.yaw * dt); c.yaw *= 1 - 1.5 * dt;
  c.vy -= G * dt; c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.vy * dt;
  const q = T.locate(c.x, c.z, c.s); c.s = q.s; c.d = q.d;
  if (Math.abs(c.d) > Math.max(10.5, T.limit(c.s) + 4)) { const h = T.at(c.s).h, sg = Math.sign(c.d), o = (c.vx * Math.cos(h) - c.vz * Math.sin(h)) * sg; if (o > 0) { c.vx -= Math.cos(h) * sg * o; c.vz += Math.sin(h) * sg * o; } } // never into the people
  contacts(c, T, rolled(c.tum).hw, true); const hitLip = lip(c, T, true), pit = T.gapNear(c.s); if (c.lost || (pit?.floor && (hitLip || (T.sm(c.s) > pit.a && T.sm(c.s) < pit.b + 8 && c.y < T.yAt(pit.a) - 2.2)))) c.down = 0; // rolled into the pit: that was it
  const g = T.height(c.s, c.d, c.x, c.z, 0); c.ground = g; if (T.pitLost(c)) c.down = 0; // onto the rails or into the lava
  if (c.y <= g && !(T.gapAt(c.s) && g < T.yAt(c.s) - 3)) { c.y = g; if (c.vy < -2.5) { c.vy *= -0.38; c.comp = Math.max(c.comp, 0.5); } else c.vy = 0; const k = 1 - 1.6 * dt; c.vx *= k; c.vz *= k; }
  c.vf = c.speed = Math.hypot(c.vx, c.vz); c.throttle = c.braking = 0; c.slip = 0; c.rpm += (0.15 - c.rpm) * 3 * dt; c.gear = 1;
  c.bump *= 1 - 4 * dt; c.comp *= 1 - 5 * dt; c.wall = 0;
  if (c.down <= 0) respawn(c, T);
}

/** The avalanche: its front starts behind you and comes down the slope. Who dawdles is caught in the snow, once. */
function snowSlide(c, T, dt) {
  const w = T.snow; if (!w || (w.front == null && (c.s < T.slide.a || c.s > T.slide.a + 60)) || w.front > T.slide.b + 80) return;
  w.front = w.front == null ? c.s - 64 : Math.max(w.front + w.speed * dt, Math.min(c.s, T.slide.b) - 78);
  if (!w.hit && c.s < w.front && c.s < T.slide.b && c.s > T.slide.a && !(c.safe > 0)) { w.hit = true; w.t = 1.3; c.hits++; c.bump = 1; c.event = { grade: "hit", kind: "snow", n: 13, x: c.x, z: c.z }; }
  if (w.t > 0) { w.t -= dt; const k = 1 - 1.5 * dt; c.vx *= k; c.vz *= k; }
}
/** One fixed step. input: { steer: -1..1 (+ = left), gas: 0..1, brake: 0..1, hand: bool } */
export function stepCar(c, input, T, dt = STEP) {
  c.event = null; c.land = null; c.respawned = false; c.safe = Math.max(0, c.safe - dt);
  if (c.down > 0) return tumble(c, T, dt);
  c.stun = Math.max(0, c.stun - dt); const sp = c.spec ?? SPEC;
  c.ice = T.ice(c.s, c.d);
  // beside the road: loose snow or sand, deeper further out. It costs time, it does not steer you back.
  const off = T.off(c.s, c.d), deep = off * smooth(HALF + 1.5, HALF + 8, Math.abs(c.d)), dizzy = clamp(c.stun * 1.6, 0, 1);
  // steering eases in and lets go faster, so a tap is a nudge and a hold is a turn
  const target = clamp(input.steer, -1, 1), rate = (Math.abs(target) < Math.abs(c.steer) || target * c.steer < 0 ? 9 : 4.6) * sp.turn;
  c.steer += clamp(target - c.steer, -rate * dt, rate * dt);
  const sin = Math.sin(c.h), cos = Math.cos(c.h);
  let vf = c.vx * sin + c.vz * cos, vr = c.vx * cos - c.vz * sin;
  const v = Math.hypot(vf, vr);
  c.throttle = input.gas; c.braking = input.brake;
  if (!c.air) {
    const mu = (16.5 * sp.grip - 6.8 * c.ice * (2 - sp.ice) - 3.2 * off * (2 - sp.rough) - 1.8 * deep * (2 - sp.rough)) * (input.hand ? 0.72 : 1) * (1 - 0.45 * dizzy);
    // engine, brakes, drag
    let a = input.gas * (1 - 0.6 * dizzy) * (vf < 0 ? 20 : 12.5 * sp.accel * (1 - Math.pow(Math.max(0, vf) / (VMAX * sp.vmax), 2.2)) * (1 - 0.25 * c.ice));
    if (input.brake) a -= vf > 0.5 ? input.brake * (15 - 6 * c.ice) * sp.brake : input.brake * 6 * (vf > -9 ? 1 : 0);
    if (input.hand && vf > 0) a -= 7;
    a -= vf * (0.03 + 0.2 * off * (2 - sp.rough) + 0.45 * deep * (2 - sp.rough)) + (input.gas ? 0 : Math.sign(vf) * Math.min(1.6, Math.abs(vf) * 2));
    vf += a * dt;
    // side grip: strong until it lets go, then it slides at a constant force
    const lat = clamp(vr * 7, -mu, mu);
    vr -= lat * dt;
    // a slide costs little speed: give back most of what the sideways force takes from the total
    const v2 = Math.hypot(vf, vr); if (v2 > 1 && input.gas && !input.hand) { const lost = Math.max(0, v - v2) * 0.55; vf += lost; }
    // yaw: asks for more rotation than the tyres can turn, so the tail steps out and the car aligns itself again
    const beta = v > 3 ? Math.atan2(vr, Math.max(0.5, vf)) : 0;
    const low = clamp(vf / 7, -1, 1), want = c.steer * low * Math.min(1.9 * sp.turn, (mu * (input.hand ? 3.1 * sp.hand : 2.05)) / Math.max(9, v));
    const align = beta * (input.hand ? 0.5 : 1.55 + 1.5 * (1 - Math.abs(c.steer)) + 5 * smooth(0.6, 1.05, Math.abs(beta)));
    c.yaw += (want + align - c.yaw) * Math.min(1, (7.5 - 2.5 * c.ice) * dt);
    c.slip = beta;
  } else { c.yaw += (c.steer * 1.1 - c.yaw) * Math.min(1, 1.6 * dt); }
  c.h = wrap(c.h + c.yaw * dt);
  // turning the nose does not turn the direction of travel: only the grip above does that, so the car really slides
  c.vx = vf * sin + vr * cos; c.vz = vf * cos - vr * sin;
  c.x += c.vx * dt; c.z += c.vz * dt;
  const q = T.locate(c.x, c.z, c.s); c.s = q.s; c.d = q.d;
  // the ploughed edge: going through it brakes, more the straighter you go in. No push back, the nose stays yours.
  c.wall = Math.max(0, c.wall - dt * 4);
  const ad = Math.abs(c.d), was = c.offWas ?? 0; c.offWas = off;
  if (off > 0.5 && was <= 0.5 && !c.air && c.speed > 6) {
    const h = T.at(c.s).h, sg = Math.sign(c.d), n = Math.max(0, (c.vx * Math.cos(h) - c.vz * Math.sin(h)) * sg), k = 1 - clamp(n * 0.016, 0.02, 0.28);
    c.vx *= k; c.vz *= k; c.wall = Math.max(c.wall, clamp(n / 11, 0.15, 0.8)); c.bump = Math.max(c.bump, clamp(n / 20, 0, 0.6)); c.scrapes++;
    c.event = { grade: "scrape", kind: "bank", n: Math.max(2, n), x: c.x, z: c.z };
  }
  snowSlide(c, T, dt);
  contacts(c, T, HW, c.safe > 0); if (c.lost) { respawn(c, T); return; }
  if (c.down > 0) return;
  // height: springs over crests and lands again
  const ground = T.height(c.s, c.d, c.x, c.z, 0), gv = clamp((ground - (c.ground ?? ground)) / dt, -T.steep, 14), y0 = c.y;
  c.ground = ground; c.landed = 0;
  if (c.air) {
    c.vy -= G_AIR * dt; c.y += c.vy * dt; c.airTime += dt;
    if (lip(c, T)) return; // short: into the far cliff
    if (c.y <= ground) {
      const down = gv - c.vy; c.landed = clamp(down / 9, 0, 1.2); c.y = ground; c.air = false; c.vy = gv; c.comp = Math.max(c.comp, c.landed);
      const sp = Math.hypot(c.vx, c.vz), side = Math.abs(wrap(Math.atan2(c.vx, c.vz) - c.h)), t = c.airTime;
      c.airTotal += t; c.airBest = Math.max(c.airBest, t);
      if (t > 0.45) { // a real jump: nose along the flight and on the road gives speed, sideways or in the rough takes it
        const good = side < 0.16 && off < 0.3 && down < (T.steep > 14 && t > 1.7 ? 24 : 12.5), bad = side > 0.5 || off > 0.7, k = good ? 1 + 1.6 / Math.max(12, sp) : bad ? 0.8 : 1;
        c.vx *= k; c.vz *= k; if (bad) { c.stun = Math.max(c.stun, 0.6); c.hits++; }
        c.land = { time: t, grade: good ? "clean" : bad ? "rough" : "ok" };
      }
    }
  } else if ((gv < c.vy - G * dt - 0.35 && c.vy > 0.5 && v > 18) || ground < c.y - 0.45 || (T.gapAt(c.s, -0.1)?.floor && ground < T.yAt(c.s) + 1)) { c.air = true; c.airTime = 0; c.vy = Math.min(c.vy, 11); c.y += c.vy * dt; } else { c.vy = gv; c.y = ground; }
  if (Math.abs(c.y - y0) > 0.03 && T.solidsNear(c.x, c.z).length) contacts(c, T, HW, c.safe > 0, true); // came down on something
  if (c.down > 0) return;
  // back to the road only when it is hopeless: down in the canyon, far off, or standing still against something
  const pit = T.gapAt(c.s, 6), lost = T.pitLost(c) || (pit && !pit.floor && c.y < T.yAt(pit.a) - 9) || (T.deckAt(c.s) && c.y < T.yAt(c.s) - 3.2) || T.drowned(c.s, c.d, c.x, c.z, c.y), onRim = T.marks.canyon0 && !c.air && Math.abs(c.d) > 11 && c.s > T.marks.canyon0 - 60 && c.s < T.marks.canyon1 + 40 && c.y > T.yAt(c.s) + 5, far = onRim || Math.abs(c.d) > T.limit(c.s) + 27; // onRim: climbed up beside the canyon
  // (or bouncing on top of something: hanging in the air without moving on)
  c.stuck = Math.hypot(c.vx, c.vz) < 1.6 && (c.air ? c.airTime > 1.2 : input.gas > 0.3) ? c.stuck + dt : Math.max(0, c.stuck - dt * 2);
  if (lost) { c.event = { grade: "crash", kind: pit?.floor === "lava" || T.pool ? "lava" : T.sea && c.y < T.sea.y ? "sea" : "fall", n: 20, x: c.x, z: c.z }; c.crashes++; respawn(c, T); c.speed = c.vf; return; }
  // rocking against a bank: five seconds of trying without three metres of progress
  if (Math.abs(c.s - c.wayS) > 3) { c.wayS = c.s; c.noWay = 0; } else if (input.gas > 0.3 || input.brake > 0.3) c.noWay += dt;
  if (far || c.stuck > 1.6 || c.noWay > 5) { c.noWay = 0; respawn(c, T); return; }
  c.comp *= 1 - 5 * dt; c.bump *= 1 - 4 * dt;
  c.vf = vf; c.speed = Math.hypot(c.vx, c.vz);
  // gears are only for the ears and the rev bar
  const ratio = [0, 11, 19, 27, 36, 50], av = Math.abs(vf);
  if (av > ratio[c.gear] * 0.97 && c.gear < 5) c.gear++; else if (c.gear > 1 && av < ratio[c.gear - 1] * 0.72) c.gear--;
  const wheel = clamp(av / ratio[c.gear], 0.12, 1) + (c.ice * 0.15 + Math.min(0.25, Math.abs(c.slip) * 0.4)) * input.gas;
  c.rpm += (Math.min(1.06, wheel) - c.rpm) * Math.min(1, 9 * dt);
}

/** Drives like a decent player: looks ahead, brakes for the corner, countersteers. Used for medal times and tests. */
export function makeDriver(T, { mu = 17.5, skill = 1, list = [], far = 0.42, gain = 5.2, damp = 0.12 } = {}) {
  const prof = speedProfile(T, { mu, vmax: 46, accel: 9, brake: 10.5 });
  return (c) => {
    const look = 7 + c.speed * far, s1 = Math.min(T.length - 5, c.s + look);
    const ln = T.lane(Math.min(T.length - 5, s1 + 4)); let aim = ln.line;
    for (const o of list) { const ds = o.s - c.s; if (ds > 1 && ds < 26 && !(o.down > 0) && Math.abs(o.d - aim) < 2.6) aim = clamp(o.d + (o.d > (ln.lo + ln.hi) / 2 ? -3 : 3), ln.lo, ln.hi); }
    const p = T.pos(s1, aim);
    const dir = Math.atan2(p.x - c.x, p.z - c.z), travel = c.speed > 4 ? Math.atan2(c.vx, c.vz) : c.h;
    const steer = clamp(wrap(dir - travel) * gain + wrap(dir - c.h) * 0.6 - c.yaw * damp, -1, 1);
    const want = prof[clamp(Math.round((c.s + c.speed * 0.12) / DS), 0, T.n - 1)] * skill;
    const m = T.sm(c.s); if (T.gaps.some((g) => m > g.a - 80 && m < g.a)) return { steer, gas: 1, brake: 0, hand: false }; // a canyon wants full throttle
    return { steer, gas: c.speed < want + 0.6 ? 1 : 0, brake: c.speed > want + 2.2 ? 1 : 0, hand: false };
  };
}

/** Keys and thumbs only know left, right or nothing. This adds a light hand on the wheel: it follows the road a little by
 *  itself and softens a turn that is already enough; against the road the player always wins. */
export function helpSteer(c, steer, T, hand) {
  if (hand || c.speed < 4) return steer;
  const s1 = Math.min(T.length - 5, c.s + 8 + c.speed * 0.42), lim = Math.max(2.2, T.limit(c.s) - 4), ln = T.lane(s1), p = T.pos(s1, clamp(clamp(c.d, -lim, lim) * 0.8, ln.lo, ln.hi)), travel = Math.atan2(c.vx, c.vz);
  const need = clamp(wrap(Math.atan2(p.x - c.x, p.z - c.z) - travel) * 4.6 - c.yaw * 0.12, -1, 1);
  if (!steer) return need * 0.12;
  return Math.sign(need) === Math.sign(steer) ? steer * (0.68 + 0.32 * Math.abs(need)) : steer * 0.72;
}

/** Put every barrel, crate and snowman back up. */
export function resetField(T, level) { T.snow = T.slide ? { front: null, speed: { beginner: 24, professional: 29 }[level] ?? 27, t: 0, hit: false } : null; T.gone = new Set(level === "beginner" ? T.scenery.easy.ids : []); T.knocked = []; }

/** The reference time of a stage: our own driver, alone, on the real physics. */
export function referenceRun(T, maxTime = 200) {
  let best = null;
  for (const o of [{ far: 0.7, gain: 4, mu: 16, damp: 0.3 }, { far: 0.55, gain: 4, mu: 16, damp: 0.3 }, { far: 0.42, gain: 4, mu: 16, damp: 0.3 }, { far: 0.8, gain: 3, mu: 16, damp: 0.3 }]) {
    resetField(T); const c = makeCar(T, T.start, 0), drive = makeDriver(T, o); let t = 0, top = 0;
    while (c.s < T.finish && t < Math.min(maxTime, best?.time ?? maxTime)) { stepCar(c, drive(c), T); t += STEP; top = Math.max(top, c.speed); }
    if (c.s >= T.finish && (!best || t < best.time)) best = { time: t, top, crashes: c.crashes, hits: c.hits, airBest: c.airBest, done: true };
  }
  resetField(T); if (best) best.time *= T.ease; return best ?? { time: maxTime, top: 0, crashes: 0, hits: 0, airBest: 0, done: false };
}

/** The stage of a day: the first course from its seed that our own driver finishes without a crash (about 1 in 20 is
 *  skipped). The same for everyone, because nothing here is random. */
export function dailyTrack(seed, world, make) {
  let T, ref; for (let i = 0; i < 8; i++) { T = make({ seed: (seed + i * 7919) >>> 0, world }); ref = referenceRun(T); if (ref.done && !ref.crashes && ref.hits < 3) break; }
  return { T, ref };
}

// ---------------------------------------------------------------- rivals
/** Rivals follow the road in (s, d) with real speeds, pick a side to pass, make room and can be bumped. Each level sets
 *  their pace and how often they get it wrong: running wide, spinning, or a real crash with the same rules as yours. */
export function makeRivals(T, refTime, seed, level = "beginner", n = 4, drivers = [], grid = null) {
  const L = LEVELS[level], r = rng(seed ^ 0xca75), base = speedProfile(T, { mu: 17, vmax: 44.5, accel: 8, brake: 10 });
  let natural = 0; for (let i = Math.round(T.start / DS); i * DS < T.finish; i++) natural += DS / Math.max(3, base[i]);
  // places where it goes wrong: tight corners, never on a jump, a bridge or in the last 250 m
  const spots = []; for (let i = 100; i * DS < T.finish - 250; i++) { const k = Math.abs(T.K[i]); if (k > 0.014 && k >= Math.abs(T.K[i - 1]) && k > Math.abs(T.K[i + 1]) && !T.lakeHalf(i * DS) && !T.gaps.some((g) => Math.abs(T.sm(i * DS) - g.a) < 130)) spots.push(i * DS); }
  const fair = T.fair?.[level] ?? 1; // the same chance on every course
  return L.pace.slice(0, n).map((k0, i) => { const who = drivers[i], st = { ...STYLE, ...who?.style }, k = k0 * fair * (who?.pace ?? 1);
    // the own way through corners, along straights and on the brakes is in the speeds they aim for
    const own = st.corner === 1 && st.straight === 1 && st.brake === 1 ? base : speedProfile(T, { mu: 17 * st.corner ** 2, vmax: 44.5 * st.straight, accel: 8, brake: 10 * st.brake });
    // the player always starts at T.start, so times stay comparable; the others stand in front of or behind that place
    const rel = grid ? grid.player - grid.rivals[i] : 4 - i, s = T.start + (rel > 0 ? 5.5 + (rel - 1) * 9.5 : rel * 5.5), d = rel % 2 ? (rel > 0 ? 2.2 : -2.2) : rel > 0 ? -2.2 : 2.2, count = Math.min(spots.length, Math.round(L.slips[i] * st.slips + Math.max(0, st.slips - 1) * 0.5)), slips = [];
    for (let j = 0; j < count; j++) { const a = Math.floor(spots.length * j / count), b = Math.max(a + 1, Math.floor(spots.length * (j + 1) / count)), u = r(); slips.push({ s: spots[a + Math.floor(r() * (b - a))], kind: u < 0.5 * (1 - st.wild) ? "wide" : u < 0.8 * (1 - st.wild) ? "spin" : "crash" }); }
    return { id: i, who: who?.id ?? null, style: st, airTime: 0, airTotal: 0, airBest: 0, slideMax: 0, blocks: 0, s, d, want: d, v: 0, factor: natural / (refTime * k), base: own, dv: 0, push: 0, wob: r() * 9, slip: 0, h: 0, x: 0, y: 0, z: 0, yawOff: 0, finished: null, air: false, vy: 0, lane: d, spray: 0, slips, spin: 0, wide: 0, down: 0, tum: 0, safe: 0, crashes: 0, hits: 0, event: null };
  });
}
/** The same three grades for a rival. */
export function rivalImpact(a, n, kind = "car") {
  let g = crashGrade(kind === "car" ? n * 0.5 : n); // two cars share the blow
  if (a.down > 0 || a.spin > 0) return g;
  if (g === "crash") { a.down = CRASH_TIME; a.tum = 0; a.crashes++; a.vy = 4.5; a.air = true; a.v *= 0.5; a.event = { grade: g, n, x: a.x, z: a.z }; }
  else if (g === "hit") { a.spin = 1.1; a.hits++; a.event = { grade: g, n, x: a.x, z: a.z }; }
  return g;
}
/** The same outline and the same rocks for a rival; what it knocks over flies too. */
function rivalContacts(a, T) {
  const hw = a.down > 0 ? rolled(a.tum).hw : HW, x0 = a.x, z0 = a.z;
  for (let pass = 0; pass < 6; pass++) {
    let hit = inRock(a, T, hw);
    for (const o of T.solidsNear(a.x, a.z)) {
      if (T.gone.has(o.id) || a.y > o.y + o.h || a.y + 1.5 < o.y) continue; const q = overlap(a.x, a.z, a.h, hw, HL, o); if (!q) continue;
      if (o.kind === "soft" || o.kind === "log") { if (!(a.safe > 0)) knock(a, T, o, Math.sin(a.h) * a.v, Math.cos(a.h) * a.v); continue; }
      if (!hit || q.depth > hit.depth) hit = q;
    }
    if (!hit) break; a.x += hit.nx * (hit.depth + 0.004); a.z += hit.nz * (hit.depth + 0.004);
  }
  if (a.x === x0 && a.z === z0) return;
  const q = T.locate(a.x, a.z, a.s), back = a.s - q.s; if (back > 0.05) a.v = Math.max(4, a.v - 60 * STEP); // against its nose: slower, and round it
  a.s = q.s; a.d = q.d; const ln = T.lane(a.s); if (back > 0.05) a.d += clamp((ln.lo + ln.hi) / 2 - a.d, -0.05, 0.05);
}
export function stepRivals(list, player, T, time, dt = STEP) {
  for (const a of list) {
    a.event = null; a.safe = Math.max(0, a.safe - dt); const st = a.style ?? STYLE;
    const i = clamp(Math.round(a.s / DS), 0, T.n - 1);
    if (a.down > 0) { a.down -= dt; a.tum += 6.5 * dt; a.v *= 1 - 1.5 * dt; if (a.down <= 0) { a.tum = 0; a.v = 13; a.safe = SAFE_TIME; const p = respawnSpot(T, a.s); a.s = p.s; a.d = p.d; a.dv = 0; a.air = false; a.ground = null; a.yawOff = 0; } }
    while (a.slips.length && a.s > a.slips[0].s) { const m = a.slips.shift(); if (m.kind === "wide") a.wide = 1.5; else rivalImpact(a, m.kind === "spin" ? 9 : 18, "rock"); }
    // honest: nearly their own pace all the way. Far ahead they ease off a touch, far behind they push a touch.
    const gap = a.s - player.s, elastic = 1 - clamp((gap - 60) / 1500, 0, 0.05) + clamp((-gap - 40) / 1500, 0, 0.03), m = T.sm(a.s), run = T.gaps.some((g) => m > g.a - 90 && m < g.b + 4);
    let target = a.base[i] * a.factor * elastic * (1 + 0.025 * Math.sin(a.s * 0.013 + a.wob));
    const ice0 = T.ice(a.s, a.d), done = a.s - T.start;
    if (st.start !== 1 && done < 400) target *= st.start;
    if (st.finish !== 1 && a.s > T.finish - 500) target *= st.finish;
    if (st.rough !== 1) target *= 1 + (st.rough - 1) * Math.max(ice0, T.deckAt(a.s) ? 1 : 0);
    if (st.jump !== 1 && T.ramps.some((x) => m > x - 90 && m < x)) target *= st.jump;
    if (run) target = Math.max(target, 36);
    const ln = T.lane(Math.min(T.length - 5, a.s + a.v * 0.55 + 4));
    // racing line, plus an own preference, always inside the free lane
    let want = ln.line + Math.sin(a.s * 0.008 + a.wob) * 1.5 * (T.lakeHalf(a.s) > 20 ? 3 : 1);
    if (st.line) want += Math.sin(a.s * 0.021 + a.wob) * 2.2 * st.line - Math.sign(T.K[i]) * smooth(0.004, 0.014, Math.abs(T.K[i])) * 3 * st.line;
    // keeps the door shut for a player close behind
    if (st.defend && !run && gap > 3 && gap < 24 && !(player.down > 0) && player.speed > a.v - 3) { want += (player.d - want) * st.defend; a.blocks += a.v * dt; }
    for (const o of [...list, player]) {
      if (o === a || o.down > 0) continue;
      const ds = o.s - a.s, dd = o.d - a.d;
      const ov = o === player ? player.speed : o.v;
      if (ds > 0 && ds < 16 - 6 * st.bold && Math.abs(dd) < 2.5) { want = o.d + (o.d > (ln.lo + ln.hi) / 2 ? -3.4 : 3.4); if (ds < 6.2 - 1.4 * st.bold && !run) target = Math.min(target, ov * (0.98 + 0.03 * st.bold)); }
      else if (Math.abs(ds) < 5.5 && Math.abs(dd) < 3) want = a.d - Math.sign(dd || 1) * 1.4;
    }
    a.want = clamp(want, ln.lo, ln.hi);
    if (a.wide > 0) { a.wide -= dt; a.want = -Math.sign(T.K[i] || 1) * (T.limit(a.s) + 1.6); target *= 0.62; }
    if (a.spin > 0) { a.spin = Math.max(0, a.spin - dt); target = Math.min(target, 10); a.want = -Math.sign(T.K[i] || 1) * (T.limit(a.s) + 1); }
    if (!(a.down > 0)) a.v += clamp(target - a.v, -11 * Math.max(1, st.brake) * dt, (11.5 * (1 - Math.pow(a.v / 52, 2)) + 0.5) * dt);
    a.push *= 1 - 3 * dt;
    a.dv += (clamp((a.want - a.d) * 1.1, -3.4, 3.4) * (a.down > 0 ? 0 : 1) + a.push - a.dv) * Math.min(1, 4 * dt);
    const lim = T.limit(a.s) + 1.8;
    a.d = clamp(a.d + a.dv * dt * Math.min(1, a.v / 8), -lim, lim);
    a.s = Math.min(T.length - 6, a.s + a.v * dt / (1 - clamp(T.K[i] * a.d, -0.4, 0.4)));
    const p = T.pos(a.s, a.d), kk = T.K[i], ice = T.ice(a.s, a.d);
    a.x = p.x; a.z = p.z;
    // looks: the tail hangs out in corners, more on the ice
    const drift = clamp(kk * a.v * (0.42 + ice * 0.5) * st.slide, -0.55 * Math.max(1, st.slide * 0.8), 0.55 * Math.max(1, st.slide * 0.8)); if (!a.air && !(a.down > 0)) a.slideMax = Math.max(a.slideMax, Math.abs(drift));
    a.yawOff += (drift + Math.atan2(a.dv, Math.max(6, a.v)) * 0.8 - a.yawOff) * Math.min(1, 5 * dt);
    a.h = p.h + a.yawOff + (a.spin > 0 ? (1 - a.spin / 1.1) * Math.PI * 2 : 0); a.slip = a.spin > 0 ? 0.8 : Math.abs(drift); a.ice = ice;
    rivalContacts(a, T);
    const over = T.gapAt(a.s), g = over || T.deckAt(a.s) ? T.yAt(a.s) : T.height(a.s, a.d, a.x, a.z, 0), gv = clamp((g - (a.ground ?? g)) / dt, -T.steep, 14); a.ground = g;
    if (a.air) { a.vy -= G_AIR * dt; a.y += a.vy * dt; if (a.y <= g) { a.y = g; a.air = false; a.vy = gv; } } else if (gv < a.vy - G * dt - 0.35 && a.vy > 0.5 && a.v > 18) { a.air = true; a.vy = Math.min(a.vy, 11); a.y += a.vy * dt; } else { a.vy = gv; a.y = g; }
    if (a.air && !(a.down > 0)) { a.airTime += dt; a.airTotal += dt; a.airBest = Math.max(a.airBest, a.airTime); } else a.airTime = 0;
    if (a.finished == null && a.s >= T.finish) a.finished = time;
  }
}
function bang(player, a, n, side) {
  const g = rivalImpact(a, n); if (g === "scrape") return;
  if (g === "crash") { goDown(player, n, side); player.event = { grade: "crash", kind: "car", n, x: a.x, z: a.z }; }
  else { player.hits++; player.stun = Math.max(player.stun, 0.5); player.yaw += side * 1.2; player.event = { grade: "hit", kind: "car", n, x: a.x, z: a.z }; }
}
/** Car against car: pushes both apart; returns how hard it was (0..1). */
export function collide(player, list, T) {
  let hit = 0; const x0 = player.x, z0 = player.z, m = player.spec?.mass ?? 1;
  if (player.safe > 0 || player.down > 0) return 0;
  for (const a of list) {
    if (a.safe > 0 || a.down > 0) continue;
    const dx = player.x - a.x, dz = player.z - a.z;
    if (dx * dx + dz * dz > 30 || Math.abs(player.y - a.y) > 1.6) continue;
    // two real outlines: the shortest way apart says whether it was a door or a bumper
    const s = Math.sin(a.h), c = Math.cos(a.h), box = shape(boxOut(HW, HL), a.x, a.z, a.h, 1), q = overlap(player.x, player.z, player.h, HW, HL, box); if (!q) continue;
    const f = dx * s + dz * c, r = dx * c - dz * s, push = q.depth + 0.004;
    player.x += q.nx * push * 0.6; player.z += q.nz * push * 0.6; a.x -= q.nx * push * 0.4; a.z -= q.nz * push * 0.4; { const w = T.locate(a.x, a.z, a.s); a.s = w.s; a.d = w.d; }
    if (Math.abs(q.nx * c - q.nz * s) > 0.7) {
      const g = Math.sign(r) || 1, nx = c * g, nz = -s * g, rel = player.vx * nx + player.vz * nz - a.dv * g;
      if (rel < 0) { player.vx -= nx * rel * 0.75 / m; player.vz -= nz * rel * 0.75 / m; a.push += rel * g * 1.1 * m; hit = Math.max(hit, clamp(-rel / 6, 0.05, 1)); bang(player, a, -rel, g); }
    } else {
      const g = Math.sign(f) || 1, ah = a.v, pf = player.vx * s + player.vz * c, rel = pf - ah;
      if (rel * g < 0) { const j = rel * 0.62; player.vx -= s * j / m; player.vz -= c * j / m; a.v = Math.max(0, a.v + j * 0.9 * m); hit = Math.max(hit, clamp(Math.abs(rel) / 9, 0.05, 1)); bang(player, a, Math.abs(rel), Math.sign(r) || 1); }
    }
    rivalContacts(a, T);
  }
  if (player.x !== x0 || player.z !== z0) contacts(player, T, player.down > 0 ? rolled(player.tum).hw : HW, true); // never pushed into a rock
  // between two cars or against a wall: whatever still overlaps, the other car gives way
  if (player.x !== x0 || player.z !== z0) for (let n = 0; n < 3; n++) { let still = false;
    for (const a of list) {
      if (a.safe > 0 || a.down > 0 || (player.x - a.x) ** 2 + (player.z - a.z) ** 2 > 30 || Math.abs(player.y - a.y) > 1.6) continue;
      const q = overlap(player.x, player.z, player.h, HW, HL, shape(boxOut(HW, HL), a.x, a.z, a.h, 1)); if (!q || q.depth < 0.01) continue;
      still = true; a.x -= q.nx * (q.depth + 0.004); a.z -= q.nz * (q.depth + 0.004); rivalContacts(a, T); const w = T.locate(a.x, a.z, a.s); a.s = w.s; a.d = w.d;
    } if (!still) break; }
  return hit;
}
