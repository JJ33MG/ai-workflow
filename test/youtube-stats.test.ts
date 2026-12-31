// YouTube statistics on the dashboard (Jarne, 6 Dec): per linked channel its subscribers and totals, and per video its views,
// likes and comments, with how many views it gained in the last day and week. Reads only; nothing is changed on YouTube.
import { beforeEach, describe, expect, it, vi } from "vitest";

const settings = new Map<string, unknown>();
vi.mock("../src/db.js", () => ({ db: {}, getSetting: async (k: string) => settings.get(k) ?? null, setSetting: async (k: string, v: unknown) => { settings.set(k, v); } }));
vi.mock("../src/lib/approvals.js", () => ({ requestApproval: async () => ({ id: "x" }), registerApprovalExecutor: () => undefined }));
vi.mock("../src/lib/tasks.js", () => ({ enqueue: async () => ({}) }));
vi.mock("../src/lib/notify.js", () => ({ toDigest: async () => undefined, urgent: async () => undefined, queueApproval: async () => undefined, showPending: async () => "" }));
process.env.YOUTUBE_CLIENT_ID = "cid";
process.env.YOUTUBE_CLIENT_SECRET = "csecret";
process.env.COPYTRADE_SECRET_KEY = "test secret";

const yt = await import("../src/integrations/youtube.js");
const stats = await import("../src/lib/youtubeStats.js");
const { statsTask } = await import("../src/agents/youtubeUpload.js");
const { seal } = await import("../src/lib/seal.js");
const log = { info: async () => undefined, warn: async () => undefined, error: async () => undefined } as never;

beforeEach(() => { settings.clear(); vi.unstubAllGlobals(); });

describe("reading YouTube", () => {
  it("reads views, likes, comments, privacy, length and thumbnail of each video, 50 at a time", async () => {
    const asked: string[] = [];
    const fetchImpl = (async (url: string) => {
      const u = new URL(url);
      asked.push(u.searchParams.get("id") ?? "");
      const ids = (u.searchParams.get("id") ?? "").split(",");
      return Response.json({ items: ids.map((id) => ({
        id,
        snippet: { title: `T ${id}`, publishedAt: "2026-12-01T10:00:00Z", thumbnails: { medium: { url: `https://i.ytimg.com/${id}.jpg` } } },
        statistics: { viewCount: "1200", likeCount: "45", commentCount: "6" },
        status: { privacyStatus: id === "v0" ? "private" : "public" },
        contentDetails: { duration: id === "v0" ? "PT10M5S" : "PT58S" },
      })) });
    }) as typeof fetch;
    const ids = Array.from({ length: 60 }, (_, i) => `v${i}`);
    const out = await yt.videoStats("tok", ids, fetchImpl);
    expect(asked).toHaveLength(2);
    expect(asked[0].split(",")).toHaveLength(50);
    expect(out).toHaveLength(60);
    expect(out[0]).toEqual({ id: "v0", title: "T v0", publishedAt: "2026-12-01T10:00:00Z", privacy: "private", seconds: 605, views: 1200, likes: 45, comments: 6, thumb: "https://i.ytimg.com/v0.jpg" });
    expect(out[1].seconds).toBe(58);
  });

  it("reads the channel's subscribers, total views and number of videos", async () => {
    const fetchImpl = (async () => Response.json({ items: [{ statistics: { subscriberCount: "321", viewCount: "45000", videoCount: "12" } }] })) as typeof fetch;
    expect(await yt.channelStats("tok", fetchImpl)).toEqual({ subscribers: 321, views: 45000, videos: 12 });
  });
  // Jarne, 14 Dec: per video where the views come from (Shorts feed, search, suggested...), to tell feed from search.
  it("reads one video's views per traffic source from YouTube Analytics", async () => {
    let asked: URL | null = null;
    const fetchImpl = (async (url: string) => {
      asked = new URL(url);
      return Response.json({ rows: [["SHORTS", 1100], ["YT_SEARCH", 90], ["RELATED_VIDEO", 40], ["NO_LINK_OTHER", 19], ["EXTERNAL", 0]] });
    }) as typeof fetch;
    const out = await yt.trafficSources("tok", "v1", fetchImpl, new Date("2026-12-14T00:00:00Z"));
    const u = asked as unknown as URL;
    expect(u.searchParams.get("dimensions")).toBe("insightTrafficSourceType");
    expect(u.searchParams.get("filters")).toBe("video==v1");
    expect(u.searchParams.get("metrics")).toBe("views");
    expect(u.searchParams.get("endDate")).toBe("2026-12-14");
    expect(out).toEqual([
      { source: "SHORTS", views: 1100, share: 88 },
      { source: "YT_SEARCH", views: 90, share: 7 },
      { source: "RELATED_VIDEO", views: 40, share: 3 },
      { source: "NO_LINK_OTHER", views: 19, share: 2 },
    ]);
  });
});

describe("growth", () => {
  it("views gained in the last day and the last week come from the daily snapshots", () => {
    const history = { "2026-11-29": { a: 100 }, "2026-12-05": { a: 900, b: 10 } };
    const g = stats.growth(history, "2026-12-06", { a: 1000, b: 50, c: 7 });
    expect(g.a).toEqual({ day: 100, week: 900 });
    expect(g.b).toEqual({ day: 40, week: null });
    expect(g.c).toEqual({ day: null, week: null });  // too new to compare
  });

  it("keeps one snapshot a day, for five weeks", () => {
    let h: Record<string, Record<string, number>> = {};
    for (let d = 1; d <= 40; d++) h = stats.remember(h, `2026-11-${String(d).padStart(2, "0")}`.replace(/-11-(3[1-9]|40)$/, (_, n) => `-12-${String(Number(n) - 30).padStart(2, "0")}`), { a: d });
    expect(Object.keys(h)).toHaveLength(35);
    expect(Object.keys(h).sort()[0]).toBe("2026-11-06");
  });
});

describe("the stats task", () => {
  // Jarne, 7 Dec: how long people watch each video, from YouTube Analytics (needs one re-link per channel).
  it("adds the average watch time and the share of the video watched when Analytics allows it", async () => {
    settings.set("youtube.links", { UCbb: { title: "The Black Box Files", refresh: seal("r", "test secret"), linkedAt: "x" } });
    const api = {
      refreshAccess: async () => "tok",
      channelStats: async () => ({ subscribers: 1, views: 10, videos: 1 }),
      channelUploads: async () => [{ id: "v1", title: "A" }],
      videoStats: async () => [{ id: "v1", title: "A", publishedAt: "2026-12-01T00:00:00Z", privacy: "public", seconds: 600, views: 9, likes: 0, comments: 0, thumb: "" }],
      videoAnalytics: async () => ({ v1: { avgSeconds: 150, avgPercent: 25, minutes: 22 } }),
    };
    await statsTask({}, { log }, api, new Date("2026-12-07T12:00:00Z"));
    const s = settings.get("youtube.stats") as { channels: { analytics: boolean; list: Record<string, unknown>[] }[] };
    expect(s.channels[0].analytics).toBe(true);
    expect(s.channels[0].list[0]).toMatchObject({ avgSeconds: 150, avgPercent: 25, minutes: 22 });
    // without the Analytics permission the rest still works, and the dashboard says a re-link is needed
    await statsTask({}, { log }, { ...api, videoAnalytics: async () => { throw new Error("403 insufficient scopes"); } }, new Date("2026-12-07T12:00:00Z"));
    const t = settings.get("youtube.stats") as { channels: { analytics: boolean; list: Record<string, unknown>[] }[] };
    expect(t.channels[0].analytics).toBe(false);
    expect(t.channels[0].list[0].views).toBe(9);
  });

  it("a channel whose fetch fails keeps its last good numbers, marked with the error (23 Dec)", async () => {
    settings.set("youtube.links", { UCbb: { title: "The Black Box Files", refresh: seal("r", "test secret"), linkedAt: "x" } });
    const api = {
      refreshAccess: async () => "tok",
      channelStats: async () => ({ subscribers: 1, views: 10, videos: 1 }),
      channelUploads: async () => [{ id: "v1", title: "A" }],
      videoStats: async () => [{ id: "v1", title: "A", publishedAt: "2026-12-01T00:00:00Z", privacy: "public", seconds: 600, views: 9, likes: 0, comments: 0, thumb: "" }],
    };
    await statsTask({}, { log }, api, new Date("2026-12-23T16:41:00Z"));
    await statsTask({}, { log }, { ...api, channelStats: async () => { throw new Error("quotaExceeded"); } }, new Date("2026-12-23T17:41:00Z"));
    const s = settings.get("youtube.stats") as { channels: { at: string; error?: string; fetchError?: string; fetchErrorAt?: string; list: { views: number }[] }[] };
    expect(s.channels[0]).toMatchObject({ at: "2026-12-23T16:41:00.000Z", fetchError: "quotaExceeded", fetchErrorAt: "2026-12-23T17:41:00.000Z" });
    expect(s.channels[0].error).toBeUndefined();
    expect(s.channels[0].list[0].views).toBe(9);
    // a good fetch afterwards clears the mark
    await statsTask({}, { log }, api, new Date("2026-12-23T18:41:00Z"));
    expect((settings.get("youtube.stats") as typeof s).channels[0].fetchError).toBeUndefined();
  });

  it("adds each video's traffic sources, asks again at most once a day and only when the views changed, and fails soft", async () => {
    settings.set("youtube.links", { UCbb: { title: "The Black Box Files", refresh: seal("r", "test secret"), linkedAt: "x" } });
    let views: Record<string, number> = { v1: 1249, v2: 0, v3: 30 };
    const asked: string[] = [];
    const api = {
      refreshAccess: async () => "tok",
      channelStats: async () => ({ subscribers: 1, views: 10, videos: 3 }),
      channelUploads: async () => [{ id: "v1", title: "A" }, { id: "v2", title: "B" }, { id: "v3", title: "C" }],
      videoStats: async () => Object.entries(views).map(([id, n]) => ({ id, title: id, publishedAt: "2026-12-01T00:00:00Z", privacy: "public", seconds: 40, views: n, likes: 0, comments: 0, thumb: "" })),
      videoAnalytics: async () => ({}),
      trafficSources: async (_t: string, id: string) => { asked.push(id); return [{ source: "SHORTS", views: 9, share: 90 }, { source: "YT_SEARCH", views: 1, share: 10 }]; },
    };
    await statsTask({}, { log }, api, new Date("2026-12-14T00:00:00Z"));
    expect(asked.sort()).toEqual(["v1", "v3"]);  // a video without views has no sources to ask for
    const s = settings.get("youtube.stats") as { channels: { traffic: boolean; list: { id: string; traffic?: unknown; trafficAt?: string }[] }[] };
    expect(s.channels[0].traffic).toBe(true);
    expect(s.channels[0].list.find((v) => v.id === "v1")).toMatchObject({ traffic: [{ source: "SHORTS", views: 9, share: 90 }, { source: "YT_SEARCH", views: 1, share: 10 }], trafficAt: "2026-12-14T00:00:00.000Z" });
    expect(s.channels[0].list.find((v) => v.id === "v2")?.traffic).toBeUndefined();

    // 6 hours later: Analytics only updates once a day, so the stored sources are shown without asking again
    asked.length = 0;
    views = { v1: 1300, v2: 0, v3: 30 };
    await statsTask({}, { log }, api, new Date("2026-12-14T06:00:00Z"));
    expect(asked).toEqual([]);
    const t = settings.get("youtube.stats") as typeof s;
    expect(t.channels[0].list.find((v) => v.id === "v1")?.traffic).toHaveLength(2);

    // a day later: only the video whose views changed is asked again
    await statsTask({}, { log }, api, new Date("2026-12-15T01:00:00Z"));
    expect(asked).toEqual(["v1"]);

    // no permission / quota spent: the rest of the stats still come, with the error kept for the dashboard
    views = { v1: 1400, v2: 0, v3: 31 };
    await statsTask({}, { log }, { ...api, trafficSources: async () => { throw new Error("YouTube Analytics 403: quotaExceeded"); } }, new Date("2026-12-16T02:00:00Z"));
    const u = settings.get("youtube.stats") as { channels: { trafficError?: string; list: { id: string; views: number; traffic?: unknown }[] }[] };
    expect(u.channels[0].trafficError).toMatch(/quotaExceeded/);
    expect(u.channels[0].list.find((v) => v.id === "v1")).toMatchObject({ views: 1400, traffic: [{ source: "SHORTS", views: 9, share: 90 }, { source: "YT_SEARCH", views: 1, share: 10 }] });
  });

  it("asks for at most 40 videos per channel per run, the most-viewed new ones first", async () => {
    settings.set("youtube.links", { UCbb: { title: "The Black Box Files", refresh: seal("r", "test secret"), linkedAt: "x" } });
    const ids = Array.from({ length: 60 }, (_, i) => `v${i}`);
    const asked: string[] = [];
    await statsTask({}, { log }, {
      refreshAccess: async () => "tok",
      channelStats: async () => ({ subscribers: 1, views: 10, videos: 60 }),
      channelUploads: async () => ids.map((id) => ({ id, title: id })),
      videoStats: async () => ids.map((id, i) => ({ id, title: id, publishedAt: "2026-12-01T00:00:00Z", privacy: "public", seconds: 40, views: i + 1, likes: 0, comments: 0, thumb: "" })),
      videoAnalytics: async () => ({}),
      trafficSources: async (_t: string, id: string) => { asked.push(id); return []; },
    }, new Date("2026-12-14T00:00:00Z"));
    expect(asked).toHaveLength(40);
    expect(asked[0]).toBe("v59");
  });

  it("fetches every linked channel, stores the stats with growth, and the day's snapshot", async () => {
    const sealed = seal("refresh-token", "test secret");
    settings.set("youtube.links", { UCbb: { title: "The Black Box Files", refresh: sealed, linkedAt: "x" } });
    settings.set("youtube.stats.history", { "2026-12-05": { v1: 100 } });
    const api = {
      refreshAccess: async () => "tok",
      channelStats: async () => ({ subscribers: 40, views: 900, videos: 2, longUploads: "eligible" }),
      channelUploads: async () => [{ id: "v1", title: "A" }, { id: "v2", title: "B" }],
      videoStats: async (_t: string, ids: string[]) => ids.map((id) => ({ id, title: id, publishedAt: "2026-12-01T00:00:00Z", privacy: "public", seconds: 600, views: id === "v1" ? 250 : 5, likes: 1, comments: 0, thumb: "" })),
    };
    await statsTask({}, { log }, api, new Date("2026-12-06T12:00:00Z"));
    const s = settings.get("youtube.stats") as { at: string; channels: { id: string; business: string | null; subscribers: number; list: { id: string; views: number; day: number | null }[] }[] };
    expect(s.channels[0]).toMatchObject({ id: "UCbb", title: "The Black Box Files", business: "black-box-files", subscribers: 40, longUploads: "eligible" });
    expect(s.channels[0].list.find((v) => v.id === "v1")).toMatchObject({ views: 250, day: 150, url: "https://www.youtube.com/watch?v=v1" });
    expect((settings.get("youtube.stats.history") as Record<string, Record<string, number>>)["2026-12-06"]).toEqual({ v1: 250, v2: 5 });
  });

  it("one channel failing does not stop the others", async () => {
    const sealed = seal("r", "test secret");
    settings.set("youtube.links", { UCa: { title: "The Sticks", refresh: sealed, linkedAt: "x" }, UCb: { title: "roamgem", refresh: sealed, linkedAt: "x" } });
    let n = 0;
    const api = {
      refreshAccess: async () => { if (n++ === 0) throw new Error("token revoked"); return "tok"; },
      channelStats: async () => ({ subscribers: 1, views: 1, videos: 0 }),
      channelUploads: async () => [],
      videoStats: async () => [],
    };
    await statsTask({}, { log }, api, new Date("2026-12-06T12:00:00Z"));
    const s = settings.get("youtube.stats") as { channels: { title: string; error?: string; business: string | null }[] };
    expect(s.channels.find((c) => c.title === "The Sticks")?.error).toMatch(/token revoked/);
    expect(s.channels.find((c) => c.title === "roamgem")).toMatchObject({ business: "routify", subscribers: 1 });
  });
});
