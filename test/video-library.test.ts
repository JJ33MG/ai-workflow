// Jarne, 30 Nov: keep every RoamGem video made so far, good or not, so posting can start once the accounts are there.
// Keeping one asks no approval; posting still goes through his Approve on Telegram.
import { describe, expect, it, vi } from "vitest";

const settings = new Map<string, unknown>();
const asked: unknown[] = [];
vi.mock("../src/lib/approvals.js", () => ({
  requestApproval: async (a: unknown) => { asked.push(a); return { id: "x" }; },
  registerApprovalExecutor: () => undefined,
}));
vi.mock("../src/db.js", () => ({
  getSetting: async (k: string) => settings.get(k) ?? null,
  setSetting: async (k: string, v: unknown) => { settings.set(k, v); },
}));
const { keepVideo, videoLibrary, dropVideo } = await import("../src/lib/videoPosts.js");

describe("video library", () => {
  it("keeps a video once, newest first, without asking approval", async () => {
    await keepVideo({ business: "routify", title: "Eerste", videoUrl: "https://x/files/videos/a.mp4", note: "stockbeelden" });
    await keepVideo({ business: "routify", title: "Tweede", videoUrl: "https://x/files/videos/b.mp4" });
    await keepVideo({ business: "routify", title: "Eerste opnieuw", videoUrl: "https://x/files/videos/a.mp4" });
    const lib = await videoLibrary();
    expect(lib.map((v) => v.title)).toEqual(["Tweede", "Eerste"]);
    expect(lib[1].note).toBe("stockbeelden");
    expect(lib[0].savedAt).toMatch(/^\d{4}-/);
    expect(asked).toHaveLength(0);
  });

  it("refuses a video that is not on our own storage", async () => {
    await expect(keepVideo({ business: "routify", title: "x", videoUrl: "http://elders/v.mp4" })).rejects.toThrow();
  });

  it("takes a video off the list (the file stays on the server)", async () => {
    await keepVideo({ business: "the-sticks", title: "Oude versie", videoUrl: "https://x/files/videos/old.mp4" });
    expect(await dropVideo("https://x/files/videos/old.mp4")).toBe(true);
    expect((await videoLibrary()).some((v) => v.videoUrl.endsWith("old.mp4"))).toBe(false);
    expect(await dropVideo("https://x/files/videos/nope.mp4")).toBe(false);
  });
});

const { markPosted } = await import("../src/lib/videoPosts.js");

describe("video library: posted on YouTube (Jarne, 1 Dec)", () => {
  it("keeps the YouTube link with the video", async () => {
    await keepVideo({ business: "black-box-files", title: "Gimli", videoUrl: "https://x/files/videos/gimli.mp4" });
    expect(await markPosted("https://x/files/videos/gimli.mp4", "https://www.youtube.com/watch?v=pnbnZywpe-I")).toBe(true);
    expect((await videoLibrary()).find((v) => v.videoUrl.endsWith("gimli.mp4"))?.postedUrl).toBe("https://www.youtube.com/watch?v=pnbnZywpe-I");
  });
  it("only takes a YouTube, TikTok or Instagram link, and only for a video in the library", async () => {
    await expect(markPosted("https://x/files/videos/gimli.mp4", "https://evil.example/x")).rejects.toThrow();
    expect(await markPosted("https://x/files/videos/nope.mp4", "https://www.youtube.com/shorts/abc")).toBe(false);
  });
});
