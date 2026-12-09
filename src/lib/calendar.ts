// The calendar (Jarne, 9 Dec): per day what happened and what is planned for every business. Videos made and sales
// come from the database by themselves; the rest (new things built, launches, games ready) is written by Claude and by
// the nightly jobs as entries. Only what is interesting for Jarne: no bug fixes.
import { randomUUID } from "node:crypto";

export interface CalendarEntry { id: string; date: string; business: string; text: string; kind: "done" | "planned" }
export interface CalendarItem { business: string; text: string; kind: "done" | "planned"; auto: boolean; id?: string }
export interface CalendarDay { date: string; items: CalendarItem[] }

const TZ = "Europe/Prague";
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The day (YYYY-MM-DD) of a moment in Prague time. */
export const dayOf = (iso: string | Date) => new Date(iso).toLocaleDateString("en-CA", { timeZone: TZ });

const euro = (cents: number) => `€${(cents / 100).toFixed(2).replace(".", ",")}`;

/** Every day from `from` to `to` with its items: Claude's entries first, then the counted facts. */
export function buildCalendar(i: {
  entries: CalendarEntry[];
  videos: { business: string; savedAt: string }[];
  sales: { business: string; amountCents: number; occurredAt: string | Date }[];
  from: string;
  to: string;
}): CalendarDay[] {
  const days: CalendarDay[] = [];
  for (let d = new Date(`${i.from}T12:00:00Z`); dayOf(d) <= i.to; d.setUTCDate(d.getUTCDate() + 1)) {
    const date = dayOf(d);
    const items: CalendarItem[] = i.entries
      .filter((e) => e.date === date)
      .map((e) => ({ business: e.business, text: e.text, kind: e.kind, auto: false, id: e.id }));
    const made = new Map<string, number>();
    for (const v of i.videos) if (dayOf(v.savedAt) === date) made.set(v.business, (made.get(v.business) ?? 0) + 1);
    for (const [business, n] of [...made].sort()) items.push({ business, text: n === 1 ? "1 video gemaakt" : `${n} video's gemaakt`, kind: "done", auto: true });
    const sold = new Map<string, { n: number; cents: number }>();
    for (const s of i.sales) {
      if (dayOf(s.occurredAt) !== date) continue;
      const t = sold.get(s.business) ?? { n: 0, cents: 0 };
      sold.set(s.business, { n: t.n + 1, cents: t.cents + s.amountCents });
    }
    for (const [business, t] of [...sold].sort()) items.push({ business, text: `${t.n === 1 ? "1 verkoop" : `${t.n} verkopen`}, ${euro(t.cents)}`, kind: "done", auto: true });
    days.push({ date, items });
  }
  return days;
}

/** One new entry, checked; the list keeps at most 2000 entries. */
export function addEntry(list: CalendarEntry[], e: Omit<CalendarEntry, "id">, newId: () => string = randomUUID): CalendarEntry[] {
  const text = String(e.text ?? "").trim().slice(0, 200);
  if (!DAY.test(String(e.date))) throw new Error("date moet YYYY-MM-DD zijn");
  if (!text) throw new Error("text is verplicht");
  if (!e.business) throw new Error("business is verplicht");
  const kind: CalendarEntry["kind"] = e.kind === "planned" ? "planned" : "done";
  return [...list, { id: newId(), date: e.date, business: String(e.business), text, kind }].slice(-2000);
}
