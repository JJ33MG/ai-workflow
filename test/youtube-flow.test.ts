// The YouTube flow: link a channel, ask Jarne on Telegram with the video itself, upload only after Approve, never twice.
import { describe, expect, it, vi, beforeEach } from "vitest";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const settings = new Map<string, unknown>();
const asked: Record<string, unknown>[] = [];
const queued: unknown[] = [];
const executors: Record<string, (p: Record<string, unknown>) => Promise<string>> = {};
vi.mock("../src/db.js", () => ({ db: {}, getSetting: async (k: string) => settings.get(k) ?? null, setSetting: async (k: string, v: unknown) => { settings.set(k, v); } }));
vi.mock("../src/lib/approvals.js", () => ({
  requestApproval: async (a: Record<string, unknown>) => { asked.push(a); return { id: "ap1" }; },
  registerApprovalExecutor: (k: string, fn: (p: Record<string, unknown>) => Promise<string>) => { executors[k] = fn; },
}));
vi.mock("../src/lib/tasks.js", () => ({ enqueue: async (...a: unknown[]) => { queued.push(a); return {}; } }));
vi.mock("../src/lib/telegram.js", () => ({ notify: async () => undefined }));
const dir = await mkdtemp(path.join(tmpdir(), "yt-"));
process.env.STORAGE_DIR = dir;
process.env.YOUTUBE_CLIENT_ID = "cid";
process.env.YOUTUBE_CLIENT_SECRET = "csecret";
process.env.COPYTRADE_SECRET_KEY = "test secret";
const yt = await import("../src/agents/youtubeUpload.js");
const { keepVideo, setUploadKit, videoLibrary } = await import("../src/lib/videoPosts.js");
const { seal } = await import("../src/lib/seal.js");

const VIDEO = "https://brain.example/files/videos/abcd1234.mp4";
beforeEach(async () => {
  settings.clear(); asked.length = 0; queued.length = 0;
  await keepVideo({ business: "black-box-files", title: "BA9", videoUrl: VIDEO });
  await setUploadKit(VIDEO, { ytTitle: "All Four Engines Stopped", ytDescription: "Sources: …", ytTags: "ba9, 747" });
});

describe("youtube flow", () => {
  it("gives a Google link and remembers its state", async () => {
    const url = await yt.startLink();
    expect(url).toContain("accounts.google.com");
    expect((settings.get("youtube.oauthState") as { state: string }).state).toBe(new URL(url).searchParams.get("state"));
  });
  it("refuses a callback with a wrong state", async () => {
    await yt.startLink();
    await expect(yt.finishLink("code", "forged")).rejects.toThrow(/verlopen of ongeldig/);
  });
  it("asks Jarne first, with the video itself, and only for a linked channel", async () => {
    await expect(yt.requestUpload(VIDEO)).rejects.toThrow(/Koppel eerst/);
    settings.set("youtube.links", { UC2: { title: "The Black Box Files", refresh: seal("r", "test secret"), linkedAt: "x" } });
    await yt.requestUpload(VIDEO);
    expect(asked[0]).toMatchObject({ kind: "youtube_upload", payload: { videoUrl: VIDEO, channelId: "UC2" } });
    expect(String(asked[0].title)).toMatch(/The Black Box Files/);
    expect(queued).toHaveLength(0); // nothing goes up before the Approve
    await executors.youtube_upload({ videoUrl: VIDEO, channelId: "UC2" });
    expect(queued[0]).toEqual(["marketing", "youtube_upload", { videoUrl: VIDEO, channelId: "UC2" }, { maxAttempts: 2 }]);
  });
  it("uploads after the Approve, sets the link, and never uploads the same video twice", async () => {
    settings.set("youtube.links", { UC2: { title: "The Black Box Files", refresh: seal("r", "test secret"), linkedAt: "x" } });
    await writeFile(path.join(dir, "videos", "abcd1234.mp4"), Buffer.from("fake mp4")).catch(async () => {
      const { mkdir } = await import("node:fs/promises"); await mkdir(path.join(dir, "videos"), { recursive: true }); await writeFile(path.join(dir, "videos", "abcd1234.mp4"), Buffer.from("fake mp4"));
    });
    let uploads = 0;
    const api = {
      refreshAccess: async () => "access",
      uploadVideo: async () => { uploads++; return { id: "vid9", privacyStatus: "private" }; },
      setThumbnail: async () => undefined,
    };
    const log = { info: vi.fn(async () => undefined), warn: vi.fn(async () => undefined) };
    const r = await yt.uploadTask({ videoUrl: VIDEO, channelId: "UC2" }, { log } as never, api, false);
    expect(r).toMatchObject({ id: "vid9", privacyStatus: "private" });
    expect((await videoLibrary()).find((v) => v.videoUrl === VIDEO)?.postedUrl).toBe("https://www.youtube.com/watch?v=vid9");
    await yt.uploadTask({ videoUrl: VIDEO, channelId: "UC2" }, { log } as never, api, false);
    expect(uploads).toBe(1);
  });
  it("sends the captions along after the upload", async () => {
    settings.set("youtube.links", { UC2: { title: "The Black Box Files", refresh: seal("r", "test secret"), linkedAt: "x" } });
    const { mkdir } = await import("node:fs/promises");
    await mkdir(path.join(dir, "videos"), { recursive: true });
    await writeFile(path.join(dir, "videos", "abcd1234.mp4"), Buffer.from("fake mp4"));
    await writeFile(path.join(dir, "videos", "0123456789abcdef.srt"), "1\n00:00:00,000 --> 00:00:01,000\nHi\n\n");
    await setUploadKit(VIDEO, { captionsUrl: "https://brain.example/files/videos/0123456789abcdef.srt" });
    const sent: string[] = [];
    const api = {
      refreshAccess: async () => "access",
      uploadVideo: async () => ({ id: "vid7", privacyStatus: "public" }),
      setThumbnail: async () => undefined,
      uploadCaptions: async (_t: string, id: string, srt: string) => { sent.push(`${id}:${srt.split("\n")[2]}`); },
    };
    await yt.uploadTask({ videoUrl: VIDEO, channelId: "UC2" }, { log: { info: async () => undefined } } as never, api, false);
    expect(sent).toEqual(["vid7:Hi"]);
  });

  it("adds captions to a video that is already online", async () => {
    settings.set("youtube.links", { UC2: { title: "The Black Box Files", refresh: seal("r", "test secret"), linkedAt: "x" } });
    const { mkdir } = await import("node:fs/promises");
    await mkdir(path.join(dir, "videos"), { recursive: true });
    await writeFile(path.join(dir, "videos", "0123456789abcdef.srt"), "1\n00:00:00,000 --> 00:00:01,000\nHi\n\n");
    await setUploadKit(VIDEO, { captionsUrl: "https://brain.example/files/videos/0123456789abcdef.srt" });
    const { markPosted } = await import("../src/lib/videoPosts.js");
    await markPosted(VIDEO, "https://www.youtube.com/shorts/abcDEF12345");
    const sent: string[] = [];
    const api = { refreshAccess: async () => "access", uploadCaptions: async (_t: string, id: string) => { sent.push(id); } };
    const r = await yt.captionsTask({ videoUrl: VIDEO }, { log: { info: async () => undefined } } as never, api as never, false);
    expect(sent).toEqual(["abcDEF12345"]);
    expect(r).toMatchObject({ videoId: "abcDEF12345" });
  });

  it("does nothing in dry run", async () => {
    settings.set("youtube.links", { UC2: { title: "The Black Box Files", refresh: seal("r", "test secret"), linkedAt: "x" } });
    const api = { refreshAccess: vi.fn(), uploadVideo: vi.fn(), setThumbnail: vi.fn() };
    const r = await yt.uploadTask({ videoUrl: VIDEO, channelId: "UC2" }, { log: { info: async () => undefined } } as never, api as never, true);
    expect(r).toMatchObject({ skipped: expect.any(String) });
    expect(api.uploadVideo).not.toHaveBeenCalled();
  });
});
