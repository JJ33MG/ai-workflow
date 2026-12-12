// One in-game day lasts DAY_SECONDS of play. The game starts at 07:00.
export const DAY_SECONDS = 420;
export const START = 7 / 24;

export const dayFraction = (t) => (START + t / DAY_SECONDS) % 1;
export const dayNumber = (t) => 1 + Math.floor((START + t / DAY_SECONDS));
export function clockText(t) {
  const m = Math.floor(dayFraction(t) * 24 * 60);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}
export const isNight = (t) => { const f = dayFraction(t); return f < 5.5 / 24 || f > 20.5 / 24; };

// 0 at day, up to 0.62 in deep night, with smooth dusk (19-21h) and dawn (5-7h).
export function darkness(t) {
  const h = dayFraction(t) * 24;
  const s = (a, b, x) => Math.min(1, Math.max(0, (x - a) / (b - a)));
  const n = h >= 12 ? s(18.5, 21, h) : 1 - s(5, 7, h);
  return 0.62 * n * n * (3 - 2 * n);
}
// Seconds until the next 06:00 (sleeping skips to it).
export function untilMorning(t) {
  const f = dayFraction(t), target = 6 / 24;
  return ((target - f + 1) % 1) * DAY_SECONDS;
}
