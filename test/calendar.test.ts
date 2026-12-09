// The calendar (Jarne, 9 Dec): per day what happened and what is planned, for every business; no bug fixes.
import { describe, expect, it } from "vitest";
import { addEntry, buildCalendar, dayOf, type CalendarEntry } from "../src/lib/calendar.js";

describe("calendar", () => {
  it("counts the videos made per day and business, in Prague time", () => {
    const videos = [
      { business: "black-box-files", title: "Ep 13", savedAt: "2026-12-09T01:30:00Z" },
      { business: "black-box-files", title: "Short 13", savedAt: "2026-12-09T01:40:00Z" },
      { business: "clipping", title: "Clip", savedAt: "2026-12-08T23:30:00Z" }, // 00:30 in Prague: the 9th
    ];
    const days = buildCalendar({ entries: [], videos, sales: [], from: "2026-12-09", to: "2026-12-09" });
    expect(days).toEqual([{ date: "2026-12-09", items: [
      { business: "black-box-files", text: "2 video's gemaakt", kind: "done", auto: true },
      { business: "clipping", text: "1 video gemaakt", kind: "done", auto: true },
    ] }]);
  });

  it("adds sales and the entries Claude writes, planned ones too", () => {
    const entries: CalendarEntry[] = [
      { id: "a", date: "2026-12-10", business: "games", text: "3 nieuwe spellen klaar om in te dienen", kind: "planned" },
    ];
    const sales = [{ business: "roadgem", amountCents: 499, occurredAt: "2026-12-10T10:00:00Z" }, { business: "roadgem", amountCents: 900, occurredAt: "2026-12-10T12:00:00Z" }];
    const days = buildCalendar({ entries, videos: [], sales, from: "2026-12-10", to: "2026-12-11" });
    expect(days[0].items).toEqual([
      { business: "games", text: "3 nieuwe spellen klaar om in te dienen", kind: "planned", auto: false, id: "a" },
      { business: "roadgem", text: "2 verkopen, €13,99", kind: "done", auto: true },
    ]);
    expect(days[1]).toEqual({ date: "2026-12-11", items: [] });
  });

  it("keeps entries tidy: a valid day, text up to 200 characters, newest last", () => {
    const list = addEntry([], { date: "2026-12-09", business: "whatif", text: " Kanaal gekoppeld ", kind: "done" }, () => "x1");
    expect(list).toEqual([{ id: "x1", date: "2026-12-09", business: "whatif", text: "Kanaal gekoppeld", kind: "done" }]);
    expect(() => addEntry([], { date: "9 dec", business: "whatif", text: "x", kind: "done" })).toThrow();
    expect(() => addEntry([], { date: "2026-12-09", business: "whatif", text: "  ", kind: "done" })).toThrow();
  });

  it("knows the Prague day of a moment", () => {
    expect(dayOf("2026-12-09T23:30:00Z")).toBe("2026-12-10");
  });
});
