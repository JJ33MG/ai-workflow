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

  it("fetches every linked channel, stores the stats with growth, and the day's snapshot", async () => {
    const sealed = seal("refresh-token", "test secret");
    settings.set("youtube.links", { UCbb: { title: "The Black Box Files", refresh: sealed, linkedAt: "x" } });
    settings.set("youtube.stats.history", { "2026-12-05": { v1: 100 } });
    const api = {
      refreshAccess: async () => "tok",
      channelStats: async () => ({ subscribers: 40, views: 900, videos: 2 }),
      channelUploads: async () => [{ id: "v1", title: "A" }, { id: "v2", title: "B" }],
      videoStats: async (_t: string, ids: string[]) => ids.map((id) => ({ id, title: id, publishedAt: "2026-12-01T00:00:00Z", privacy: "public", seconds: 600, views: id === "v1" ? 250 : 5, likes: 1, comments: 0, thumb: "" })),
    };
    await statsTask({}, { log }, api, new Date("2026-12-06T12:00:00Z"));
    const s = settings.get("youtube.stats") as { at: string; channels: { id: string; business: string | null; subscribers: number; list: { id: string; views: number; day: number | null }[] }[] };
    expect(s.channels[0]).toMatchObject({ id: "UCbb", title: "The Black Box Files", business: "black-box-files", subscribers: 40 });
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
