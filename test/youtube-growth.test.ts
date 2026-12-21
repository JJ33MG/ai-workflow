// Jarne, 21 Dec: "the last-7-days views on the dashboard are already wrong". What If showed +243 in 7 days while its
// Shorts of that week had ~10,000 views: a video published inside the window had no old snapshot and counted 0, and
// "24 u" compared with yesterday's last run instead of 24 hours ago. These pin the corrected measurement.
import { describe, expect, it, vi } from "vitest";

const settings = new Map<string, unknown>();
vi.mock("../src/db.js", () => ({ db: {}, getSetting: async (k: string) => settings.get(k) ?? null, setSetting: async (k: string, v: unknown) => { settings.set(k, v); } }));
import { gainOver, rememberSnapshot, viewsOf, withGrowth, type Snapshot } from "../src/lib/youtubeStats.js";
import { refreshYoutubeGrowth } from "../src/lib/youtubeGrowth.js";

const AT = "2026-12-21T15:41:00.000Z";

describe("views gained in a window", () => {
  it("a video published inside the window counts all its views", () => {
    expect(gainOver({ snaps: [], daily: {}, at: AT, hours: 24 * 7, id: "a", views: 1353, publishedAt: "2026-12-20T11:46:00Z" })).toBe(1353);
    expect(gainOver({ snaps: [], daily: {}, at: AT, hours: 24, id: "a", views: 1353, publishedAt: "2026-12-20T11:46:00Z" })).toBeNull(); // older than 24 h, no snapshot
  });

  it("measures against the timed snapshot closest to exactly 24 hours and 7 days ago", () => {
    const snaps: Snapshot[] = [
      { at: "2026-12-14T14:41:00.000Z", views: { a: 100 } },
      { at: "2026-12-14T17:41:00.000Z", views: { a: 130 } },
      { at: "2026-12-20T09:41:00.000Z", views: { a: 800 } },
      { at: "2026-12-20T15:41:00.000Z", views: { a: 900 } },
      { at: "2026-12-21T14:41:00.000Z", views: { a: 990 } },
    ];
    const daily = { "2026-12-20": { a: 950 } }; // last run of the day: further from 24 h ago than the 15:41 snapshot
    expect(gainOver({ snaps, daily, at: AT, hours: 24, id: "a", views: 1000, publishedAt: "2026-12-01T00:00:00Z" })).toBe(100);
    expect(gainOver({ snaps, daily, at: AT, hours: 24 * 7, id: "a", views: 1000, publishedAt: "2026-12-01T00:00:00Z" })).toBe(900);
  });

  it("falls back to the daily snapshots (last run of the day) while no timed ones exist", () => {
    const daily = { "2026-12-14": { a: 200 }, "2026-12-13": { a: 150 }, "2026-12-20": { a: 900 }, "2026-12-21": { a: 999 } };
    expect(gainOver({ snaps: [], daily, at: AT, hours: 24 * 7, id: "a", views: 1000, publishedAt: "2026-11-01T00:00:00Z" })).toBe(800);
    expect(gainOver({ snaps: [], daily, at: AT, hours: 24, id: "a", views: 1000, publishedAt: "2026-11-01T00:00:00Z" })).toBe(100);
  });

  it("gives null when nothing close enough is known, and never a negative gain", () => {
    expect(gainOver({ snaps: [{ at: "2026-12-10T00:00:00.000Z", views: { a: 1 } }], daily: {}, at: AT, hours: 24 * 7, id: "a", views: 5, publishedAt: "2026-12-01T00:00:00Z" })).toBeNull();
    expect(gainOver({ snaps: [{ at: "2026-12-20T15:41:00.000Z", views: { a: 50 } }], daily: {}, at: AT, hours: 24, id: "a", views: 40, publishedAt: "2026-12-01T00:00:00Z" })).toBe(0);
  });
});

describe("timed snapshots", () => {
  it("keeps every snapshot of the last day, one per 3 hours up to 8 days, none older", () => {
    let snaps: Snapshot[] = [];
    const start = Date.parse("2026-12-10T00:41:00Z");
    for (let h = 0; h <= 11 * 24; h++) snaps = rememberSnapshot(snaps, new Date(start + h * 3600_000).toISOString(), { a: h });
    const last = Date.parse(snaps.at(-1)!.at);
    const ages = snaps.map((s) => (last - Date.parse(s.at)) / 3600_000);
    expect(ages.filter((a) => a <= 26)).toHaveLength(27);
    expect(Math.max(...ages)).toBeLessThanOrEqual(8 * 24 + 12);
    expect(snaps.length).toBeLessThanOrEqual(27 + 60);
    // the 7-day base is still within an hour or two of exactly a week ago
    expect(Math.min(...ages.map((a) => Math.abs(a - 168)))).toBeLessThanOrEqual(2);
  });

  it("a second run in the same minute replaces the first", () => {
    const s = rememberSnapshot(rememberSnapshot([], AT, { a: 1 }), AT, { a: 2 });
    expect(s).toEqual([{ at: AT, views: { a: 2 } }]);
  });
});

describe("the stats as the dashboard reads them", () => {
  it("every channel's videos get day and week measured again, so the channel sums are right", () => {
    const stats = {
      at: AT,
      channels: [{ business: "whatif", list: [
        { id: "new", views: 1353, publishedAt: "2026-12-20T11:46:00Z", day: 56, week: null },
        { id: "old", views: 500, publishedAt: "2026-12-01T10:00:00Z", day: 0, week: null },
      ] }, { business: "x", error: "boom", list: [] }],
    };
    const snaps: Snapshot[] = [{ at: "2026-12-14T15:41:00.000Z", views: { old: 300 } }, { at: "2026-12-20T15:41:00.000Z", views: { new: 1000, old: 480 } }];
    const out = withGrowth(stats, snaps, {});
    expect(out.channels[0].list.map((v) => [v.id, v.day, v.week])).toEqual([["new", 353, 1353], ["old", 20, 200]]);
    expect(out.channels[1]).toEqual(stats.channels[1]);
    expect(viewsOf(stats)).toEqual({ new: 1353, old: 500 });
  });
});

describe("after every stats run", () => {
  it("corrects the stored stats and keeps a timed snapshot; a second pass changes nothing", async () => {
    settings.clear();
    settings.set("youtube.stats", { at: AT, channels: [{ list: [{ id: "new", views: 1353, publishedAt: "2026-12-20T11:46:00Z", day: 56, week: null }] }] });
    settings.set("youtube.stats.history", { "2026-12-20": { new: 1290 } });
    expect(await refreshYoutubeGrowth()).toEqual({ videos: 1 });
    const s = settings.get("youtube.stats") as { channels: { list: { day: number; week: number }[] }[] };
    expect(s.channels[0].list[0]).toMatchObject({ day: 63, week: 1353 });
    expect(settings.get("youtube.stats.snapshots")).toEqual([{ at: AT, views: { new: 1353 } }]);
    await refreshYoutubeGrowth();
    expect(settings.get("youtube.stats")).toEqual(s);
    expect(settings.get("youtube.stats.snapshots")).toEqual([{ at: AT, views: { new: 1353 } }]);
  });
});
