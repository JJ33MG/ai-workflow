// Pure game logic (no browser, no three.js): seeds, medals, ghost. Tested in test/snow-rally.test.ts.

/** Small seeded random generator (mulberry32): the same seed gives the same stage on every device. */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The day everyone shares: UTC, so the whole world drives the same daily stage. */
export const dayKey = (date = new Date()) => date.toISOString().slice(0, 10);

export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export const dailySeed = (date = new Date()) => hashSeed("rally-" + dayKey(date));

/** Milliseconds until the next daily stage. */
export function untilNextDay(date = new Date()) {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1) - date.getTime();
}

const PLACES_A = ["Raven", "Frost", "Wolf", "Birch", "Ember", "Silver", "Hollow", "Thunder", "Lantern", "Otter", "Falcon", "Winter"];
const PLACES_B = ["Pass", "Ridge", "Valley", "Fell", "Crossing", "Gorge", "Pines", "Saddle", "Run", "Heights"];
export function stageName(seed) { const r = rng(seed ^ 0x51ab); return `${PLACES_A[Math.floor(r() * PLACES_A.length)]} ${PLACES_B[Math.floor(r() * PLACES_B.length)]}`; }

/** Three levels. pace: finishing times of the four rivals against our reference driver, without mistakes; slips: how many
 *  mistakes each makes; medals: gold, silver and bronze against the same reference time. */
export const LEVELS = {
  beginner: { name: "Beginner", pace: [1.465, 1.54, 1.62, 1.72], slips: [2, 3, 3, 4], medals: [1.22, 1.40, 1.62] },
  amateur: { name: "Amateur", pace: [1.12, 1.16, 1.21, 1.27], slips: [2, 2, 3, 3], medals: [1.09, 1.16, 1.25] },
  professional: { name: "Professional", pace: [1.055, 1.075, 1.10, 1.14], slips: [0, 1, 1, 2], medals: [1.03, 1.08, 1.15] },
};
export const LEVEL_KEYS = Object.keys(LEVELS);

/** Medal times from the time our reference driver needs on exactly this stage, rounded to a tenth. */
export function medalTimes(refSeconds, level = "amateur") {
  const [gold, silver, bronze] = LEVELS[level].medals.map((k) => Math.round(refSeconds * k * 10) / 10);
  return { gold, silver, bronze };
}
export function medalFor(seconds, times) {
  if (!(seconds > 0)) return null;
  return seconds <= times.gold ? "gold" : seconds <= times.silver ? "silver" : seconds <= times.bronze ? "bronze" : null;
}
/** The next medal to go for and how many seconds are missing; null with gold in hand. */
export function nextMedal(seconds, times) {
  const now = medalFor(seconds, times);
  if (now === "gold") return null;
  const medal = now === "silver" ? "gold" : now === "bronze" ? "silver" : "bronze";
  return { medal, missing: Math.max(0, seconds - times[medal]) };
}

export function formatTime(s) {
  if (!Number.isFinite(s)) return "--:--.--";
  const c = Math.round(s * 100), m = Math.floor(c / 6000);
  return `${m}:${String(Math.floor((c % 6000) / 100)).padStart(2, "0")}.${String(c % 100).padStart(2, "0")}`;
}
export const formatDelta = (d) => `${d < 0 ? "−" : "+"}${Math.abs(d).toFixed(2)}`;

// ---------------------------------------------------------------- ghost
// A sample every 0.1 s: progress along the road and offset (cm), height above the road (cm), heading against the road (mrad).
export const GHOST_STEP = 0.1;
export class GhostRecorder {
  constructor() { this.data = []; }
  /** Call every simulation step with the race time; stores the samples that are due. */
  push(time, s, d, up, yaw) {
    while (this.data.length / 4 * GHOST_STEP <= time + 1e-9) this.data.push(Math.round(s * 100), Math.round(d * 100), Math.round(up * 100), Math.round(yaw * 1000));
  }
  pack(time) { return { v: 1, time, data: this.data }; }
}
export function validGhost(g) {
  return !!g && g.v === 1 && g.time > 0 && Array.isArray(g.data) && g.data.length >= 8 && g.data.length % 4 === 0 && g.data.every(Number.isFinite);
}
/** Where the ghost is at `time` (linear between samples; stands at its last sample after that). */
export function ghostAt(g, time) {
  const n = g.data.length / 4, f = Math.min(n - 1, Math.max(0, time / GHOST_STEP)), i = Math.min(n - 2, Math.floor(f)), k = f - i;
  const v = (c) => g.data[i * 4 + c] + (g.data[(i + 1) * 4 + c] - g.data[i * 4 + c]) * k;
  return { s: v(0) / 100, d: v(1) / 100, up: v(2) / 100, yaw: v(3) / 1000 };
}
/** The race time at which the ghost passed progress s (for the live split); null when it never got there. */
export function ghostTimeAt(g, s) {
  const n = g.data.length / 4, c = s * 100;
  let lo = 0, hi = n - 1;
  if (c > g.data[hi * 4] || c < g.data[0]) return null;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (g.data[m * 4] <= c) lo = m; else hi = m; }
  const a = g.data[lo * 4], b = g.data[hi * 4];
  return (lo + (b > a ? (c - a) / (b - a) : 0)) * GHOST_STEP;
}
/** Keep the faster of two runs. */
export const betterGhost = (old, run) => (!validGhost(old) || run.time < old.time ? run : old);
