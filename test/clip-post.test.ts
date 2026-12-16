// The clipping channel posts without approval (Jarne, 6 Dec); every other business still needs his Approve.
import { beforeEach, describe, expect, it, vi } from "vitest";
const settings = new Map<string, unknown>();
const asked: unknown[] = [];
const queued: unknown[][] = [];
vi.mock("../src/db.js", () => ({ db: {}, getSetting: async (k: string) => settings.get(k) ?? null, setSetting: async (k: string, v: unknown) => { settings.set(k, v); }, updateSetting: async (k: string, fn: (c: unknown) => unknown) => { const v = await fn(structuredClone(settings.get(k) ?? null)); settings.set(k, v); return v; } }));
vi.mock("../src/lib/approvals.js", () => ({ requestApproval: async (a: unknown) => { asked.push(a); return { id: "a" }; }, registerApprovalExecutor: () => undefined }));
vi.mock("../src/lib/tasks.js", () => ({ enqueue: async (...a: unknown[]) => { queued.push(a); return {}; } }));
vi.mock("../src/lib/notify.js", () => ({ toDigest: async () => undefined, urgent: async () => undefined, queueApproval: async () => undefined, showPending: async () => "" }));
process.env.COPYTRADE_SECRET_KEY = "test secret";
const { postClip } = await import("../src/agents/youtubeUpload.js");
const { keepVideo, setUploadKit } = await import("../src/lib/videoPosts.js");
const { seal } = await import("../src/lib/seal.js");

beforeEach(() => { settings.clear(); asked.length = 0; queued.length = 0; settings.set("youtube.links", { UCclip: { title: "clipzss", refresh: seal("r", "test secret"), linkedAt: "x" }, UCroam: { title: "roamgem", refresh: seal("r", "test secret"), linkedAt: "x" } }); });

describe("posting a clip", () => {
  it("goes straight to clipzss, without asking Jarne", async () => {
    await keepVideo({ business: "clipping", title: "Trollheim leaf", videoUrl: "https://brain.example/files/videos/c1.mp4" });
    await setUploadKit("https://brain.example/files/videos/c1.mp4", { ytTitle: "you bought the game just to fly on a leaf", ytDescription: "#trollheim", ytTags: "trollheim" });
    await postClip("https://brain.example/files/videos/c1.mp4");
    expect(asked).toHaveLength(0);
    expect(queued[0]).toEqual(["marketing", "youtube_upload", { videoUrl: "https://brain.example/files/videos/c1.mp4", channelId: "UCclip" }, { maxAttempts: 2 }]);
  });
  it("refuses any other business: those keep the Approve", async () => {
    await keepVideo({ business: "routify", title: "RoamGem 9", videoUrl: "https://brain.example/files/videos/r9.mp4" });
    await setUploadKit("https://brain.example/files/videos/r9.mp4", { ytTitle: "t", ytDescription: "d", ytTags: "" });
    await expect(postClip("https://brain.example/files/videos/r9.mp4")).rejects.toThrow(/goedkeuring|Approve/);
    expect(queued).toHaveLength(0);
  });
});
