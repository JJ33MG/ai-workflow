// When a social post goes online (5 Dec): the next of 12:15 and 19:45 Prague time, the two daily peaks in
// the marketing plan (12–13 h and 19–21 h), at least five minutes from now.
export type Slots = readonly (readonly [number, number])[];
/** 22 Dec (What If upload-time test): slots that differ per Prague day (YYYY-MM-DD). */
export type SlotsByDay = (pragueDay: string) => Slots;
export type SlotPlan = Slots | SlotsByDay;
const SLOTS: Slots = [[12, 15], [19, 45]];

/** Minutes Prague is ahead of UTC at that moment (60 in winter, 120 in summer). */
function pragueOffset(at: Date): number {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Prague", hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(at).map((x) => [x.type, x.value]));
  return Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - at.getTime()) / 60000);
}

export function nextPostSlot(now: Date = new Date(), slots: SlotPlan = SLOTS): Date {
  const earliest = now.getTime() + 5 * 60_000;
  const local = new Date(now.getTime() + pragueOffset(now) * 60_000);  // Prague wall clock, read with UTC getters
  for (let day = 0; day < 3; day++) {
    const date = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + day)).toISOString().slice(0, 10);
    for (const [h, m] of typeof slots === "function" ? slots(date) : slots) {
      const wall = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + day, h, m);
      const at = new Date(wall - pragueOffset(new Date(wall)) * 60_000);
      if (at.getTime() >= earliest) return at;
    }
  }
  return new Date(earliest);
}

/** The next slot no other planned post already has (one post per slot). */
export function nextFreeSlot(now: Date, taken: Date[], slots: SlotPlan = SLOTS): Date {
  const busy = new Set(taken.map((d) => Math.round(d.getTime() / 60_000)));
  let at = nextPostSlot(now, slots);
  for (let i = 0; i < 400 && busy.has(Math.round(at.getTime() / 60_000)); i++) {
    at = nextPostSlot(new Date(at.getTime() - 4 * 60_000), slots);  // the slot after this one
  }
  return at;
}

/**
 * (22 Dec, audit: What If went to 3 a day, but videos planned under the old 2 slots left 20:30 empty from 27 Dec)
 * Planned posts of one channel moved forward into free slots, in the same order. Nothing moves later, and one due
 * within 15 minutes (about to run) keeps its time. Returns the whole list in time order; unchanged when already compact.
 * 27 Dec: `first` marks uploads that go before the rest (What If's weekly compilation: its week is old news after the
 * queue of weeks); the others then move one slot back, in the same order. No slot is ever added.
 */
export function compactPlan<T extends { videoUrl: string; at: string }>(items: T[], now: Date, slots: SlotPlan = SLOTS, first: (p: T) => boolean = () => false): T[] {
  const locked = (p: T) => Date.parse(p.at) <= now.getTime() + 15 * 60_000;
  const rank = (p: T) => (locked(p) ? 0 : first(p) ? 1 : 2);
  const sorted = [...items].sort((a, b) => rank(a) - rank(b) || a.at.localeCompare(b.at));
  const taken = sorted.filter(locked).map((p) => new Date(p.at));
  // 25 Dec: a time that is no slot of this plan any more (the channel got fewer or other slots), or one an earlier
  // upload just took, is re-slotted even when that is later; an upload on a valid free slot only ever moves earlier.
  const isSlot = (at: Date) => nextFreeSlot(new Date(at.getTime() - 60_000), [], slots).getTime() === at.getTime();
  return sorted.map((p) => {
    if (locked(p)) return p;
    const slot = nextFreeSlot(now, taken, slots);
    const own = new Date(p.at);
    const keep = isSlot(own) && !taken.some((t) => t.getTime() === own.getTime()) && slot.getTime() >= own.getTime();
    const at = keep ? own : slot;
    taken.push(at);
    return at.getTime() === Date.parse(p.at) ? p : { ...p, at: at.toISOString() };
  });
}

/**
 * Uploads that go before the rest of their channel's queue: the weekly compilation, and a What If in the new look
 * (Jarne, 29 Dec: "maak het vanaf nu in deze stijl"): its note starts with "Nieuwe stijl"; the older ones only fill gaps.
 */
export const goesFirst = (v: { business: string; title: string; note?: string | null }) =>
  /^What If compilation /.test(v.title) || (v.business === "whatif" && /^Nieuwe stijl\b/.test(v.note ?? ""));

/**
 * (24 Dec, audit: RoamGem's channel had no upload 23-25 Dec while 9 videos waited from 26 Dec) A future slot whose video
 * no longer waits (gone from the library, already online, or Jarne said no) and has no job keeps holding that slot, and
 * compactPlan keeps it first. These go; past entries stay (they only age out).
 */
export function dropStale<T extends { videoUrl: string; at: string }>(items: T[], now: Date, live: (videoUrl: string) => boolean): T[] {
  return items.filter((p) => Date.parse(p.at) <= now.getTime() || live(p.videoUrl));
}
