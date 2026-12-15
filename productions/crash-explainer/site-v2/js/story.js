// The scroll story: maps scroll progress p (0..1 over the pinned scene) to scenario time, camera shot and panel mode.
// No three.js here, so the HTML panel can use it before (or without) the 3D scene.
//
// Phases (scroll is 1:1 with scenario time inside each phase):
//   intro    establishing shot, clock held at T -5.0 s
//   real     T -5.0 -> +1.5 s, real time; camera from the oblique view down to top-down by contact
//   rewind   quick scrub back to T -1.5 s
//   replay   T -1.5 -> +1.0 s at 0.25x: four times as much scroll per scenario second as "real"
//   overview cars at rest, camera pulls back to a raised view from the other side

const REAL = [0.11, 0.35];          // T -5.0 .. +1.5 (6.5 s)  -> 0.0369 of p per second
const REWIND = [0.35, 0.38];
const REPLAY = [0.38, 0.75];        // T -1.5 .. +1.0 (2.5 s)  -> 0.148 of p per second = 0.25x
const OVERVIEW = [0.75, 1.0];
const T_REAL = [-5.0, 1.5];
const T_REPLAY = [-1.5, 1.0];

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, k) => a + (b - a) * k;
const span = (p, [a, b]) => clamp01((p - a) / (b - a));
export const smooth = (x) => { x = clamp01(x); return x * x * (3 - 2 * x); };

export const PHASES = [
  { id: "real", label: "Real time", range: REAL },
  { id: "replay", label: "Replay at 0.25× speed", range: [REWIND[0], REPLAY[1]] },
  { id: "overview", label: "Overview", range: OVERVIEW },
];

/**
 * @returns {{t:number, mode:string, modeLabel:string, shot:{from:string,to:string,k:number}, top:number, phaseProgress:number[]}}
 *  t: scenario time in seconds (T 0 = first contact); shot: blend between two named cameras (scene.js);
 *  top: 0 = oblique, 1 = straight down (drives the camera's up vector).
 */
export function storyAt(p) {
  p = clamp01(p);
  let t, mode, modeLabel, shot;
  if (p < REAL[0]) {
    t = T_REAL[0]; mode = "intro"; modeLabel = "Real time";
    shot = { from: "establish", to: "oblique", k: smooth(span(p, [0, REAL[0]])) };
  } else if (p < REAL[1]) {
    const k = span(p, REAL);
    t = lerp(T_REAL[0], T_REAL[1], k); mode = "real"; modeLabel = "Real time";
    // stay oblique while V2 starts its turn, then go top-down so the view is straight down at contact
    shot = { from: "oblique", to: "top", k: smooth((t - -2.6) / 2.6) };
  } else if (p < REWIND[1]) {
    const k = smooth(span(p, REWIND));
    t = lerp(T_REAL[1], T_REPLAY[0], k); mode = "rewind"; modeLabel = "Rewind";
    shot = { from: "top", to: "topClose", k };
  } else if (p < REPLAY[1]) {
    t = lerp(T_REPLAY[0], T_REPLAY[1], span(p, REPLAY)); mode = "replay"; modeLabel = "Replay at 0.25× speed";
    shot = { from: "topClose", to: "topClose", k: 0 };
  } else {
    const k = span(p, OVERVIEW);
    t = lerp(T_REPLAY[1], 1.5, clamp01(k * 2)); mode = "overview"; modeLabel = "Overview";
    shot = { from: "topClose", to: "final", k: smooth(k / 0.8) };
  }
  const top = shot.from.startsWith("top") && shot.to.startsWith("top") ? 1
    : shot.to.startsWith("top") ? shot.k : shot.from.startsWith("top") ? 1 - shot.k : 0;
  const phaseProgress = PHASES.map((ph) => span(p, ph.range));
  return { t, mode, modeLabel, shot, top, phaseProgress };
}

/** "T -3.2 s" with a real minus sign, as the films label it. */
export function clockLabel(t) {
  if (Math.abs(t) < 0.05) return "T 0.0 s";
  return `T ${t < 0 ? "−" : "+"}${Math.abs(t).toFixed(1)} s`;
}

/** Sample of a car at time t (linear between the 30 Hz samples): [x, y, heading, mph]. */
export function carAt(data, car, t) {
  const f = (Math.max(data.t0, Math.min(data.t1, t)) - data.t0) * data.rate;
  const i = Math.min(car.samples.length - 2, Math.floor(f)), k = f - i;
  const a = car.samples[i], b = car.samples[i + 1];
  let dh = b[2] - a[2];
  if (dh > Math.PI) dh -= 2 * Math.PI; else if (dh < -Math.PI) dh += 2 * Math.PI;
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), a[2] + dh * k, k < 0.5 ? a[3] : b[3]];
}

/** Index of the last event at or before t (-1 before the first). */
export function eventIndex(data, t) {
  let idx = -1;
  data.events.forEach((e, i) => { if (t >= e.t - 0.02) idx = i; });
  return idx;
}
