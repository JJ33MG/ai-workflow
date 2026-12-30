// PlotFlight on YouTube (Jarne, 30 Dec): the old clips channel becomes PlotFlight's. The channel is recognised by its id,
// nothing goes up while it still carries the clips' name, and the old clips never count as PlotFlight's.
import { beforeEach, describe, expect, it, vi } from "vitest";

const settings = new Map<string, unknown>();
vi.mock("../src/db.js", () => ({ db: {}, getSetting: async (k: string) => settings.get(k) ?? null, setSetting: async (k: string, v: unknown) => { settings.set(k, v); },
  updateSetting: async (k: string, f: (c: unknown) => unknown) => { const v = f(settings.get(k) ?? null); settings.set(k, v); return v; }, lockSetting: async () => undefined }));
const asked: unknown[] = [];
vi.mock("../src/lib/approvals.js", () => ({ requestApproval: async (a: unknown) => { asked.push(a); return { id: "x" }; }, registerApprovalExecutor: () => undefined }));
vi.mock("../src/lib/tasks.js", () => ({ enqueue: async () => ({}) }));
vi.mock("../src/lib/notify.js", () => ({ toDigest: async () => undefined, urgent: async () => undefined, queueApproval: async () => undefined, showPending: async () => "" }));
process.env.YOUTUBE_CLIENT_ID = "cid";
process.env.YOUTUBE_CLIENT_SECRET = "csecret";
process.env.COPYTRADE_SECRET_KEY = "test secret";

const { PLOTFLIGHT_CHANNEL, businessForChannel, channelFor, ownVideos, renamePending, videoResource } = await import("../src/lib/youtube.js");
const { UPLOAD_SLOTS, requestUpload, slotsOf, statsTask, uploadTask } = await import("../src/agents/youtubeUpload.js");
const { nextFreeSlot } = await import("../src/lib/postSlot.js");
const { autonomy } = await import("../src/lib/autonomy.js");
const { textRules, wantsShort } = await import("../src/lib/videoCheck.js");
const { RESET_CHANNELS } = await import("../src/agents/youtubeReset.js");
const { seal } = await import("../src/lib/seal.js");
const log = { info: async () => undefined, warn: async () => undefined, error: async () => undefined } as never;

const ID = "UCxCvZrFRBi13gXM5iwEUnvg";
const URL1 = "https://brain.example/files/videos/a.mp4";
const vid = (id: string, publishedAt: string, views: number, privacy = "public") => ({ id, title: id, publishedAt, privacy, seconds: 46, views, likes: 0, comments: 0, thumb: "" });
beforeEach(() => { settings.clear(); asked.length = 0; });

describe("which channel is PlotFlight's", () => {
  it("goes by the channel id, before and after the rename, and never to the stopped clips business", () => {
    expect(PLOTFLIGHT_CHANNEL).toBe(ID);
    for (const title of ["clipzss", "PlotFlight"]) {
      const links = { UC9: { title: "The Sticks" }, [ID]: { title } };
      expect(channelFor("plotflight", links)).toBe(ID);
      expect(channelFor("clipping", links)).toBeNull();
      expect(businessForChannel(title, ID)).toBe("plotflight");
    }
    // another channel with a name like it is not ours, and a clips channel with another id still works by name
    expect(channelFor("plotflight", { UC1: { title: "PlotFlight" } })).toBeNull();
    expect(channelFor("clipping", { UC1: { title: "clipzss" } })).toBe("UC1");
    expect(businessForChannel("PlotFlight")).toBe("plotflight");
  });
  it("goes up public, in Education", () => {
    const r = videoResource({ business: "plotflight", ytTitle: "x", ytDescription: "", ytTags: "" });
    expect(r.snippet.categoryId).toBe("27");
    expect(r.status.privacyStatus).toBe("public");
  });
});

describe("nothing goes up under the clips' name", () => {
  const video = { business: "plotflight", title: "PlotFlight (16:9)", videoUrl: URL1, savedAt: "2026-12-30T00:00:00Z", ytTitle: "T", ytDescription: "D" };
  it("refuses the request and the upload until the channel is renamed", async () => {
    expect(renamePending(ID, "clipzss")).toMatch(/PlotFlight/);
    expect(renamePending(ID, "PlotFlight")).toBeNull();
    expect(renamePending("UC1", "clipzss")).toBeNull();
    settings.set("video.library", [video]);
    settings.set("youtube.links", { [ID]: { title: "clipzss", refresh: seal("r", "test secret"), linkedAt: "x" } });
    await expect(requestUpload(URL1)).rejects.toThrow(/naam/);
    const r = await uploadTask({ videoUrl: URL1, channelId: ID }, { log } as never, { refreshAccess: async () => { throw new Error("must not be reached"); } } as never, false);
    expect(r).toMatchObject({ skipped: expect.stringMatching(/naam/) });
    expect(asked).toHaveLength(0);
  });
});

describe("the numbers", () => {
  const api = (title: string) => ({
    refreshAccess: async () => "tok",
    channelStats: async () => ({ subscribers: 2, views: 900, videos: 29, title }),
    channelUploads: async () => [{ id: "old", title: "old" }, { id: "oldPrivate", title: "p" }, { id: "new", title: "new" }],
    videoStats: async () => [vid("old", "2026-12-15T10:00:00Z", 219), vid("oldPrivate", "2026-12-21T02:12:00Z", 0, "private"), vid("new", "2027-01-04T15:15:00Z", 31)],
  });
  it("leaves the old clips out of list, views and count, says how many are still public, and learns the new name", async () => {
    settings.set("youtube.links", { [ID]: { title: "clipzss", refresh: seal("r", "test secret"), linkedAt: "x" } });
    await statsTask({}, { log } as never, api("PlotFlight") as never, new Date("2027-01-05T12:00:00Z"));
    const c = (settings.get("youtube.stats") as { channels: Record<string, unknown>[] }).channels[0];
    expect(c).toMatchObject({ business: "plotflight", title: "PlotFlight", subscribers: 2, views: 31, videos: 1, old: { videos: 2, public: 1, views: 219 } });
    expect((c.list as { id: string }[]).map((v) => v.id)).toEqual(["new"]);
    expect((settings.get("youtube.links") as Record<string, { title: string }>)[ID].title).toBe("PlotFlight");
  });
  it("also cleans numbers stored before this rule when a fetch fails", async () => {
    settings.set("youtube.links", { [ID]: { title: "clipzss", refresh: seal("r", "test secret"), linkedAt: "x" } });
    settings.set("youtube.stats", { at: "2026-12-29T00:00:00Z", channels: [{ id: ID, title: "clipzss", business: "clipping", subscribers: 0, views: 870, videos: 28, list: [vid("old", "2026-12-15T10:00:00Z", 219)] }] });
    await statsTask({}, { log } as never, { ...api("x"), channelStats: async () => { throw new Error("quota"); } } as never, new Date("2026-12-30T12:00:00Z"));
    expect((settings.get("youtube.stats") as { channels: unknown[] }).channels[0]).toMatchObject({ business: "plotflight", views: 0, videos: 0, list: [], fetchError: "quota", old: { videos: 1, public: 1 } });
  });
  it("touches no other channel", () => {
    const c = { id: "UC1", business: "whatif", views: 9, videos: 1, list: [vid("a", "2026-12-01T00:00:00Z", 9)] };
    expect(ownVideos(c)).toBe(c);
  });
});

describe("when and whether it goes by itself", () => {
  it("one a day at 21:00 Prague on weekdays (15:00 in New York), at least 45 minutes from every other channel", () => {
    expect(UPLOAD_SLOTS.plotflight).toEqual([[21, 0]]);
    const others = [...Object.entries(UPLOAD_SLOTS).filter(([b]) => b !== "plotflight").flatMap(([, s]) => s), [12, 15], [19, 45]].map(([h, m]) => h * 60 + m);
    for (const o of others) expect(Math.abs(o - 1260)).toBeGreaterThanOrEqual(45);
    // Friday after the slot -> Monday
    expect(nextFreeSlot(new Date("2027-01-08T21:00:00Z"), [], slotsOf("plotflight")).toISOString()).toBe("2027-01-11T20:00:00.000Z");
  });
  it("is off until switched on, the other channels stay as they were", async () => {
    const a = await autonomy();
    expect(a.plotflight).toEqual({ youtube: false, instagram: false });
    expect(a.whatif).toEqual({ youtube: true });
  });
});

describe("the check", () => {
  it("reads (16:9) as a lying film although it is shorter than 3 minutes", () => {
    expect(wantsShort("PlotFlight: canyon (16:9)")).toBe(false);
    expect(wantsShort("PlotFlight: canyon (Short)")).toBe(true);
    expect(wantsShort("What If compilation week 52")).toBeNull();
  });
  it("stops a text that sells the land, or does not say it is an example", () => {
    const t = { business: "plotflight", title: "x (Short)", target: "youtube" as const, ytTitle: "160 acres", ytDescription: "An example film, not for sale. #a #b #c" };
    expect(textRules(t)).toEqual([]);
    expect(textRules({ ...t, ytDescription: "A canyon in Texas. #a #b #c" }).join()).toMatch(/niet te koop/);
    expect(textRules({ ...t, ytTitle: "160 acres for sale" }).join()).toMatch(/te koop/);
    expect(textRules({ ...t, business: "whatif", ytDescription: "x #a #b #c" })).toEqual([]);
  });
});

it("the old clips can be made private through the existing reset, also before the rename", () => {
  expect(RESET_CHANNELS.plotflight).toMatchObject({ business: "plotflight", label: "PlotFlight", libraryBusinesses: ["plotflight"] });
  expect(RESET_CHANNELS.plotflight.isNew("anything")).toBe(true);
});
