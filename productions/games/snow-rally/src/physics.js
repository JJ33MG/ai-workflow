// Car handling (arcade, tuned for long controllable slides), the rivals and the reference driver. Runs in node too.
import { DS, HALF, smooth, speedProfile } from "./track.js";
import { rng } from "./logic.js";

export const STEP = 1 / 60;
export const VMAX = 47;
const G = 21;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const wrap = (a) => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };

export function makeCar(T, s, d) {
  const p = T.pos(s, d);
  return { x: p.x, z: p.z, y: T.height(s, d, p.x, p.z, 0), h: p.h, vx: 0, vz: 0, vy: 0, yaw: 0, steer: 0, s, d, slip: 0, speed: 0, vf: 0, ice: 0, air: false, airTime: 0, landed: 0, wall: 0, bump: 0, spin: 0, gear: 1, rpm: 0.2, roll: 0, pitch: 0, comp: 0, throttle: 0, braking: 0 };
}

/** One fixed step. input: { steer: -1..1 (+ = left), gas: 0..1, brake: 0..1, hand: bool } */
export function stepCar(c, input, T, dt = STEP) {
  const wide = T.lakeHalf(c.s);
  c.ice = wide > 0 ? T.ice(c.s, c.d) : 0;
  const off = smooth(HALF - 0.4, HALF + 1.4, Math.abs(c.d)) * (1 - smooth(0, 10, wide));
  // steering eases in and lets go faster, so a tap is a nudge and a hold is a turn
  const target = clamp(input.steer, -1, 1), rate = Math.abs(target) < Math.abs(c.steer) || target * c.steer < 0 ? 9 : 4.6;
  c.steer += clamp(target - c.steer, -rate * dt, rate * dt);
  const sin = Math.sin(c.h), cos = Math.cos(c.h);
  let vf = c.vx * sin + c.vz * cos, vr = c.vx * cos - c.vz * sin;
  const v = Math.hypot(vf, vr);
  c.throttle = input.gas; c.braking = input.brake;
  if (!c.air) {
    const mu = (16.5 - 6.8 * c.ice - 5 * off) * (input.hand ? 0.72 : 1);
    // engine, brakes, drag
    let a = input.gas * (vf < 0 ? 20 : 12.5 * (1 - Math.pow(Math.max(0, vf) / VMAX, 2.2)) * (1 - 0.25 * c.ice));
    if (input.brake) a -= vf > 0.5 ? input.brake * (15 - 6 * c.ice) : input.brake * 6 * (vf > -9 ? 1 : 0);
    if (input.hand && vf > 0) a -= 7;
    a -= vf * (0.03 + 0.42 * off) + (input.gas ? 0 : Math.sign(vf) * Math.min(1.6, Math.abs(vf) * 2));
    vf += a * dt;
    // side grip: strong until it lets go, then it slides at a constant force
    const lat = clamp(vr * 7, -mu, mu);
    vr -= lat * dt;
    // a slide costs little speed: give back most of what the sideways force takes from the total
    const v2 = Math.hypot(vf, vr); if (v2 > 1 && input.gas && !input.hand) { const lost = Math.max(0, v - v2) * 0.55; vf += lost; }
    // yaw: asks for more rotation than the tyres can turn, so the tail steps out and the car aligns itself again
    const beta = v > 3 ? Math.atan2(vr, Math.max(0.5, vf)) : 0;
    const low = clamp(vf / 7, -1, 1), want = c.steer * low * Math.min(1.9, (mu * (input.hand ? 3.1 : 2.05)) / Math.max(9, v));
    const align = beta * (input.hand ? 0.5 : 1.55 + 1.5 * (1 - Math.abs(c.steer)) + 5 * smooth(0.6, 1.05, Math.abs(beta)));
    c.yaw += (want + align - c.yaw) * Math.min(1, (7.5 - 2.5 * c.ice) * dt);
    c.slip = beta;
  } else { c.yaw *= 1 - 0.8 * dt; }
  c.h = wrap(c.h + c.yaw * dt);
  // turning the nose does not turn the direction of travel: only the grip above does that, so the car really slides
  c.vx = vf * sin + vr * cos; c.vz = vf * cos - vr * sin;
  c.x += c.vx * dt; c.z += c.vz * dt;
  const q = T.locate(c.x, c.z, c.s); c.s = q.s; c.d = q.d;
  // snow bank: soft push, then a wall that takes some speed; never lost in the woods
  c.wall = Math.max(0, c.wall - dt * 4);
  const lim = T.limit(c.s) + 1.7, a = Math.abs(c.d);
  if (a > lim - 1.3) {
    const h = T.at(c.s).h, sg = Math.sign(c.d), nx = Math.cos(h) * sg, nz = -Math.sin(h) * sg, out = c.vx * nx + c.vz * nz;
    const push = (a - lim + 1.3) * 20; c.vx -= nx * push * dt; c.vz -= nz * push * dt;
    if (a > lim) {
      c.x -= nx * (a - lim); c.z -= nz * (a - lim); c.d = sg * lim;
      if (out > 0) {
        c.vx -= nx * out * 1.22; c.vz -= nz * out * 1.22;
        const k = 1 - clamp(out * 0.024, 0, 0.3); c.vx *= k; c.vz *= k;
        if (out > 1.5) { c.wall = Math.max(c.wall, clamp(out / 9, 0.2, 1)); c.bump = Math.max(c.bump, clamp(out / 12, 0, 1)); }
        // the bank turns the nose back along the road
        c.yaw += clamp(wrap(h - c.h), -0.6, 0.6) * 1.4;
      }
    }
  }
  // height: springs over crests and lands again
  const ground = T.height(c.s, c.d, c.x, c.z, 0), gv = clamp((ground - (c.ground ?? ground)) / dt, -14, 14);
  c.ground = ground; c.landed = 0;
  if (c.air) {
    c.vy -= G * dt; c.y += c.vy * dt; c.airTime += dt;
    if (c.y <= ground) { c.landed = clamp((gv - c.vy) / 9, 0, 1.2); c.y = ground; c.air = false; c.vy = gv; c.comp = Math.max(c.comp, c.landed); }
  } else {
    if (gv < c.vy - G * dt - 0.35 && c.vy > 0.5 && v > 18) { c.air = true; c.airTime = 0; c.vy = Math.min(c.vy, 7); c.y += c.vy * dt; } else { c.vy = gv; c.y = ground; }
  }
  c.comp *= 1 - 5 * dt; c.bump *= 1 - 4 * dt;
  c.vf = vf; c.speed = Math.hypot(c.vx, c.vz);
  // gears are only for the ears and the rev bar
  const ratio = [0, 11, 19, 27, 36, 50], sp = Math.abs(vf);
  if (sp > ratio[c.gear] * 0.97 && c.gear < 5) c.gear++; else if (c.gear > 1 && sp < ratio[c.gear - 1] * 0.72) c.gear--;
  const wheel = clamp(sp / ratio[c.gear], 0.12, 1) + (c.ice * 0.15 + Math.min(0.25, Math.abs(c.slip) * 0.4)) * input.gas;
  c.rpm += (Math.min(1.06, wheel) - c.rpm) * Math.min(1, 9 * dt);
}

/** Drives like a decent player: looks ahead, brakes for the corner, countersteers. Used for medal times and tests. */
export function makeDriver(T, { mu = 17.5, skill = 1 } = {}) {
  const prof = speedProfile(T, { mu, vmax: 46, accel: 9, brake: 10.5 });
  return (c) => {
    const look = 7 + c.speed * 0.42, s1 = Math.min(T.length - 5, c.s + look), at = T.at(Math.min(T.length - 5, s1 + 12));
    const line = clamp(at.k * 95, -1, 1) * Math.min(3, T.limit(c.s) - 3) , p = T.pos(s1, line);
    const dir = Math.atan2(p.x - c.x, p.z - c.z), travel = c.speed > 4 ? Math.atan2(c.vx, c.vz) : c.h;
    const steer = clamp(wrap(dir - travel) * 5.2 + wrap(dir - c.h) * 0.6 - c.yaw * 0.12, -1, 1);
    const want = prof[clamp(Math.round((c.s + c.speed * 0.12) / DS), 0, T.n - 1)] * skill;
    return { steer, gas: c.speed < want + 0.6 ? 1 : 0, brake: c.speed > want + 2.2 ? 1 : 0, hand: false };
  };
}

/** Keys and thumbs only know left, right or nothing. This adds a light hand on the wheel: it follows the road a little by
 *  itself and softens a turn that is already enough; against the road the player always wins. */
export function helpSteer(c, steer, T, hand) {
  if (hand || c.speed < 4) return steer;
  const s1 = Math.min(T.length - 5, c.s + 8 + c.speed * 0.42), lim = Math.max(2.2, T.limit(c.s) - 4), p = T.pos(s1, clamp(c.d, -lim, lim) * 0.8), travel = Math.atan2(c.vx, c.vz);
  const need = clamp(wrap(Math.atan2(p.x - c.x, p.z - c.z) - travel) * 4.6 - c.yaw * 0.12, -1, 1);
  if (!steer) return need * 0.12;
  return Math.sign(need) === Math.sign(steer) ? steer * (0.68 + 0.32 * Math.abs(need)) : steer * 0.72;
}

/** The reference time of a stage: our own driver, alone, on the real physics. */
export function referenceRun(T, maxTime = 200) {
  const c = makeCar(T, T.start, 0), drive = makeDriver(T);
  let t = 0, top = 0, slip = 0, wall = 0, air = 0;
  while (c.s < T.finish && t < maxTime) { stepCar(c, drive(c), T); t += STEP; top = Math.max(top, c.speed); slip = Math.max(slip, Math.abs(c.slip)); if (c.wall === 1 || c.bump > 0.3) wall++; if (c.air) air += STEP; }
  return { time: t, top, slip, wall, air, done: c.s >= T.finish };
}

// ---------------------------------------------------------------- rivals
/** Rivals follow the road in (s, d) with real speeds, pick a side to pass, make room and can be bumped. */
export function makeRivals(T, refTime, seed, n = 4) {
  const r = rng(seed ^ 0xca75), base = speedProfile(T, { mu: 17, vmax: 44.5, accel: 8, brake: 10 });
  let natural = 0; for (let i = Math.round(T.start / DS); i * DS < T.finish; i++) natural += DS / Math.max(3, base[i]);
  // finishing times against the reference driver: the first is close to a gold run, the last a gentle first victim
  const pace = [1.09, 1.15, 1.21, 1.28].slice(0, n);
  return pace.map((k, i) => {
    const s = T.start + 34 - i * 9.5, d = i % 2 ? 2.2 : -2.2;
    return { id: i, s, d, want: d, v: 0, factor: natural / (refTime * k), base, dv: 0, push: 0, wob: r() * 9, slip: 0, h: 0, x: 0, y: 0, z: 0, yawOff: 0, finished: null, air: false, vy: 0, lane: d, spray: 0 };
  });
}
export function stepRivals(list, player, T, time, dt = STEP) {
  for (const a of list) {
    const i = clamp(Math.round(a.s / DS), 0, T.n - 1);
    // soft catch-up: far ahead they ease off a little, far behind they push a little
    const gap = a.s - player.s, elastic = 1 - clamp((gap - 28) / 600, 0, 0.13) + clamp((-gap - 22) / 700, 0, 0.085);
    let target = a.base[i] * a.factor * elastic * (1 + 0.025 * Math.sin(a.s * 0.013 + a.wob)), k = T.K[clamp(i + 5, 0, T.n - 1)];
    // racing line inside the corner, plus an own preference
    let want = clamp(k * 80, -2.6, 2.6) + Math.sin(a.s * 0.008 + a.wob) * 1.5 * (T.lakeHalf(a.s) > 20 ? 3 : 1);
    for (const o of [...list, player]) {
      if (o === a) continue;
      const ds = o.s - a.s, dd = o.d - a.d;
      const ov = o === player ? player.speed : o.v;
      if (ds > 0 && ds < 16 && Math.abs(dd) < 2.5) { want = o.d + (o.d > 0 ? -3.4 : 3.4); if (ds < 6.2) target = Math.min(target, ov * 0.98); }
      else if (Math.abs(ds) < 5.5 && Math.abs(dd) < 3) want = a.d - Math.sign(dd || 1) * 1.4;
    }
    const lim = T.limit(a.s) - 1.2;
    a.want = clamp(want, -lim, lim);
    a.v += clamp(target - a.v, -11 * dt, (11.5 * (1 - Math.pow(a.v / 52, 2)) + 0.5) * dt);
    a.push *= 1 - 3 * dt;
    a.dv += (clamp((a.want - a.d) * 1.1, -3.4, 3.4) + a.push - a.dv) * Math.min(1, 4 * dt);
    a.d = clamp(a.d + a.dv * dt * Math.min(1, a.v / 8), -lim - 1.4, lim + 1.4);
    a.s += a.v * dt / (1 - clamp(T.K[i] * a.d, -0.4, 0.4));
    const p = T.pos(a.s, a.d), kk = T.K[i], ice = T.ice(a.s, a.d);
    a.x = p.x; a.z = p.z;
    // looks: the tail hangs out in corners, more on the ice
    const drift = clamp(kk * a.v * (0.42 + ice * 0.5), -0.55, 0.55);
    a.yawOff += (drift + Math.atan2(a.dv, Math.max(6, a.v)) * 0.8 - a.yawOff) * Math.min(1, 5 * dt);
    a.h = p.h + a.yawOff; a.slip = Math.abs(drift); a.ice = ice;
    const g = T.height(a.s, a.d, p.x, p.z, 0), gv = clamp((g - (a.ground ?? g)) / dt, -14, 14); a.ground = g;
    if (a.air) { a.vy -= G * dt; a.y += a.vy * dt; if (a.y <= g) { a.y = g; a.air = false; a.vy = gv; } } else if (gv < a.vy - G * dt - 0.35 && a.vy > 0.5 && a.v > 18) { a.air = true; a.vy = Math.min(a.vy, 7); a.y += a.vy * dt; } else { a.vy = gv; a.y = g; }
    if (a.finished == null && a.s >= T.finish) a.finished = time;
  }
}
/** Car against car: pushes both apart; returns how hard it was (0..1). */
export function collide(player, list, T) {
  let hit = 0;
  for (const a of list) {
    const dx = player.x - a.x, dz = player.z - a.z;
    if (dx * dx + dz * dz > 30 || Math.abs(player.y - a.y) > 1.6) continue;
    // in the rival's frame: boxes 1.85 x 4.1 m
    const s = Math.sin(a.h), c = Math.cos(a.h), f = dx * s + dz * c, r = dx * c - dz * s, ox = 1.86 - Math.abs(r), oz = 4.1 - Math.abs(f);
    if (ox <= 0 || oz <= 0) continue;
    if (ox < oz * 0.55) {
      const g = Math.sign(r) || 1, nx = c * g, nz = -s * g, rel = player.vx * nx + player.vz * nz - a.dv * g;
      player.x += nx * ox * 0.6; player.z += nz * ox * 0.6; a.d -= g * ox * 0.4;
      if (rel < 0) { player.vx -= nx * rel * 0.75; player.vz -= nz * rel * 0.75; a.push += rel * g * 1.1; hit = Math.max(hit, clamp(-rel / 6, 0.05, 1)); }
    } else {
      const g = Math.sign(f) || 1, ah = a.v, pf = player.vx * s + player.vz * c, rel = pf - ah;
      player.x += s * oz * g * 0.6; player.z += c * oz * g * 0.6; a.s -= g * oz * 0.4;
      if (rel * g < 0) { const j = rel * 0.62; player.vx -= s * j; player.vz -= c * j; a.v = Math.max(0, a.v + j * 0.9); hit = Math.max(hit, clamp(Math.abs(rel) / 9, 0.05, 1)); }
    }
  }
  return hit;
}
