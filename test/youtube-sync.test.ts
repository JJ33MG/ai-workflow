// Jarne, 5 Dec: "send me nothing, check the channels yourself": the Brain reads the linked channels' uploads and marks
// the library videos that are already online, by their YouTube title; their captions follow automatically.
import { describe, expect, it, beforeEach, vi } from "vitest";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { matchUploads, normTitle } from "../src/lib/youtube.js";

describe("matching uploads to the library", () => {
  it("ignores case, hashtags and punctuation", () => {
    expect(normTitle("Both engines lost at 2,818 ft. Over New York. #shorts")).toBe(normTitle("both engines lost at 2818 ft over new york"));
  });
  it("marks only unposted videos whose YouTube title matches one upload, and never the same upload twice", () => {
    const lib = [
      { videoUrl: "a", ytTitle: "No Engines, One River | US Airways 1549" },
      { videoUrl: "b", ytTitle: "Both engines lost. #shorts" },
      { videoUrl: "c", ytTitle: "Already online", postedUrl: "https://www.youtube.com/watch?v=old" },
      { videoUrl: "d" },
    ];
    const ups = [{ id: "X1", title: "No engines, one river | US Airways 1549" }, { id: "X2", title: "Already online" }, { id: "X3", title: "Something else" }];
    expect(matchUploads(lib, ups)).toEqual([{ videoUrl: "a", postedUrl: "https://www.youtube.com/watch?v=X1", videoId: "X1" }]);
  });
  it("skips a title two library videos share", () => {
    expect(matchUploads([{ videoUrl: "a", ytTitle: "Same" }, { videoUrl: "b", ytTitle: "Same" }], [{ id: "X", title: "Same" }])).toEqual([]);
  });
});

const settings = new Map<string, unknown>();
const queued: unknown[][] = [];
const told: string[] = [];
vi.mock("../src/db.js", () => ({ db: {}, getSetting: async (k: string) => settings.get(k) ?? null, setSetting: async (k: string, v: unknown) => { settings.set(k, v); }, updateSetting: async (k: string, fn: (c: unknown) => unknown) => { const v = await fn(structuredClone(settings.get(k) ?? null)); settings.set(k, v); return v; } }));
vi.mock("../src/lib/approvals.js", () => ({ requestApproval: async () => ({ id: "ap" }), registerApprovalExecutor: () => undefined }));
vi.mock("../src/lib/tasks.js", () => ({ enqueue: async (...a: unknown[]) => { queued.push(a); return {}; } }));
vi.mock("../src/lib/notify.js", () => ({ toDigest: async (_g: string, t: string) => { told.push(t); }, urgent: async () => undefined, queueApproval: async () => undefined, showPending: async () => "" }));
const dir = await mkdtemp(path.join(tmpdir(), "yts-"));
process.env.STORAGE_DIR = dir;
process.env.YOUTUBE_CLIENT_ID = "cid";
process.env.YOUTUBE_CLIENT_SECRET = "csecret";
process.env.COPYTRADE_SECRET_KEY = "test secret";
const yt = await import("../src/agents/youtubeUpload.js");
const { keepVideo, setUploadKit, videoLibrary } = await import("../src/lib/videoPosts.js");
const { seal } = await import("../src/lib/seal.js");

const LONG = "https://brain.example/files/videos/aaaa1111.mp4";
const STICK = "https://brain.example/files/videos/bbbb2222.mp4";
beforeEach(async () => {
  settings.clear(); queued.length = 0; told.length = 0;
  await keepVideo({ business: "black-box-files", title: "BB long", videoUrl: LONG });
  await setUploadKit(LONG, { ytTitle: "No Engines, One River", captionsUrl: "https://brain.example/files/videos/0123456789abcdef.srt" });
  await keepVideo({ business: "the-sticks", title: "Sticks 1", videoUrl: STICK });
  await setUploadKit(STICK, { ytTitle: "Five Minutes Late" });
  settings.set("youtube.links", {
    UCB: { title: "The Black Box Files", refresh: seal("rb", "test secret"), linkedAt: "x" },
    UCS: { title: "The Sticks", refresh: seal("rs", "test secret"), linkedAt: "x" },
  });
});

describe("syncing the channels", () => {
  it("marks what each channel has online, only for that channel's business, and queues its captions", async () => {
    const api = {
      refreshAccess: async (r: string) => `tok-${r}`,
      channelUploads: async (tok: string) => tok === "tok-rb"
        ? [{ id: "B1", title: "No engines, one river" }, { id: "B2", title: "Five Minutes Late" }]
        : [{ id: "S1", title: "Five minutes late" }],
    };
    const r = await yt.syncPostedTask({}, { log: { info: async () => undefined } } as never, api);
    const lib = await videoLibrary();
    expect(lib.find((v) => v.videoUrl === LONG)?.postedUrl).toBe("https://www.youtube.com/watch?v=B1");
    expect(lib.find((v) => v.videoUrl === STICK)?.postedUrl).toBe("https://www.youtube.com/watch?v=S1");
    expect(r).toMatchObject({ marked: 2 });
    expect(queued).toEqual([["marketing", "youtube_captions", { videoUrl: LONG }, { maxAttempts: 1 }]]);
    expect(told).toHaveLength(1);
  });
  it("is quiet when nothing new is online", async () => {
    const api = { refreshAccess: async () => "t", channelUploads: async () => [] };
    expect(await yt.syncPostedTask({}, { log: { info: async () => undefined } } as never, api)).toMatchObject({ marked: 0 });
    expect(told).toEqual([]);
  });
});
