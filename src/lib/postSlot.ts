// When a social post goes online (5 Dec): the next of 12:15 and 19:45 Prague time, the two daily peaks in
// the marketing plan (12–13 h and 19–21 h), at least five minutes from now.
export type Slots = readonly (readonly [number, number])[];
const SLOTS: Slots = [[12, 15], [19, 45]];

/** Minutes Prague is ahead of UTC at that moment (60 in winter, 120 in summer). */
function pragueOffset(at: Date): number {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Prague", hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(at).map((x) => [x.type, x.value]));
  return Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - at.getTime()) / 60000);
}

export function nextPostSlot(now: Date = new Date(), slots: Slots = SLOTS): Date {
  const earliest = now.getTime() + 5 * 60_000;
  const local = new Date(now.getTime() + pragueOffset(now) * 60_000);  // Prague wall clock, read with UTC getters
  for (let day = 0; day < 3; day++) {
    for (const [h, m] of slots) {
      const wall = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + day, h, m);
      const at = new Date(wall - pragueOffset(new Date(wall)) * 60_000);
      if (at.getTime() >= earliest) return at;
    }
  }
  return new Date(earliest);
}

/** The next slot no other planned post already has (one post per slot). */
export function nextFreeSlot(now: Date, taken: Date[], slots: Slots = SLOTS): Date {
  const busy = new Set(taken.map((d) => Math.round(d.getTime() / 60_000)));
  let at = nextPostSlot(now, slots);
  for (let i = 0; i < 400 && busy.has(Math.round(at.getTime() / 60_000)); i++) {
    at = nextPostSlot(new Date(at.getTime() - 4 * 60_000), slots);  // the slot after this one
  }
  return at;
}
