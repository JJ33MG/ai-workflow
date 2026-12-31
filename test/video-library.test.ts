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
  setSetting: async (k: string, v: unknown) => { settings.set(k, v); }, updateSetting: async (k: string, fn: (c: unknown) => unknown) => { const v = await fn(structuredClone(settings.get(k) ?? null)); settings.set(k, v); return v; },
}));
const { keepVideo, videoLibrary, dropVideo } = await import("../src/lib/videoPosts.js");
const { setUploadKit } = await import("../src/lib/videoPosts.js");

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

  // 13 Dec: notes were cut at 500 characters, so the video check never saw the calculations and sources and sent
  // nearly every What If and RoamGem reel to Jarne ("not in the sources").
  it("keeps the whole note (calculations and sources) and lets the kit replace it", async () => {
    const long = "Way 1: ".padEnd(3000, "x") + " Paris 28 m, under 38 m of water.";
    await keepVideo({ business: "whatif", title: "What If 17", videoUrl: "https://x/files/videos/w17.mp4", note: long });
    expect((await videoLibrary()).find((v) => v.title === "What If 17")?.note).toBe(long);
    const fuller = long + " Source: NOAA.";
    expect(await setUploadKit("https://x/files/videos/w17.mp4", { note: fuller })).toBe(true);
    expect((await videoLibrary()).find((v) => v.title === "What If 17")?.note).toBe(fuller);
    await keepVideo({ business: "whatif", title: "Huge", videoUrl: "https://x/files/videos/huge.mp4", note: "y".repeat(20000) });
    expect((await videoLibrary()).find((v) => v.title === "Huge")?.note?.length).toBe(8000);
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

const { saveThumb } = await import("../src/lib/videoPosts.js");
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

describe("video library: thumbnail and upload text per video (Jarne, 1 Dec)", () => {
  const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(100)]);
  it("stores a JPEG or PNG thumbnail and refuses anything else", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "thumb-"));
    const r = await saveThumb(jpeg, { dir, publicUrl: "https://x" });
    expect(r.url).toMatch(/^https:\/\/x\/files\/videos\/[0-9a-f]{16}\.jpg$/);
    await expect(saveThumb(Buffer.from("<svg/>"), { dir, publicUrl: "https://x" })).rejects.toThrow();
  });
  it("keeps the thumbnail, title, description and tags with the video", async () => {
    await keepVideo({ business: "black-box-files", title: "BA9", videoUrl: "https://x/files/videos/ba9.mp4" });
    expect(await setUploadKit("https://x/files/videos/ba9.mp4", { thumbUrl: "https://x/files/videos/abc.jpg", ytTitle: "All Four Engines Stopped", ytDescription: "24 June 1982 …", ytTags: "ba9, 747" })).toBe(true);
    const v = (await videoLibrary()).find((x) => x.videoUrl.endsWith("ba9.mp4"))!;
    expect(v).toMatchObject({ thumbUrl: "https://x/files/videos/abc.jpg", ytTitle: "All Four Engines Stopped", ytTags: "ba9, 747" });
    // 31 Dec: three PlotFlight kits came in with their tags as a list; the upload at 21:00 broke on it.
    await setUploadKit("https://x/files/videos/ba9.mp4", { ytTags: ["ba9", " 747 "] as unknown as string });
    expect((await videoLibrary()).find((x) => x.videoUrl === "https://x/files/videos/ba9.mp4")?.ytTags).toBe("ba9, 747");
    await expect(setUploadKit("https://x/files/videos/ba9.mp4", { thumbUrl: "https://evil/x.jpg" })).rejects.toThrow();
    expect(await setUploadKit("https://x/files/videos/none.mp4", { ytTitle: "x" })).toBe(false);
  });
});

describe("video library: captions per video (2 Dec: AI search reads them)", () => {
  const srt = "1\n00:00:00,250 --> 00:00:05,836\nThe twenty-fourth of August.\n\n";
  // 21 Dec (Jarne: the three RoamGem pilots as a mix): version A (voice) goes to YouTube, version B (no voice, big captions
  // + music) to Instagram and Facebook. B is kept with A's entry, so it shares A's note, title and number.
  it("keeps a separate Instagram/Facebook version with the video, its caption and sound", async () => {
    await keepVideo({ business: "routify", title: "RoamGem 60: Pilot (0:30)", videoUrl: "https://x/files/videos/rga.mp4", note: "facts" });
    const social = { videoUrl: "https://x/files/videos/rgb.mp4", caption: "Skip the tolls. #roadtrip", sound: "Mixkit 135" };
    expect(await setUploadKit("https://x/files/videos/rga.mp4", { social })).toBe(true);
    expect((await videoLibrary()).find((v) => v.videoUrl === "https://x/files/videos/rga.mp4")?.social).toEqual(social);
    await expect(setUploadKit("https://x/files/videos/rga.mp4", { social: { ...social, videoUrl: "https://evil/x.mp4" } })).rejects.toThrow(/eigen opslag/);
    await expect(setUploadKit("https://x/files/videos/rga.mp4", { social: { ...social, sound: " " } })).rejects.toThrow(/geluid/);
    await expect(setUploadKit("https://x/files/videos/rga.mp4", { social: { ...social, caption: "" } })).rejects.toThrow(/caption/);
    await expect(setUploadKit("https://x/files/videos/rga.mp4", { social: { ...social, videoUrl: "https://x/files/videos/rga.mp4" } })).rejects.toThrow(/ander bestand/);
  });

  it("stores an .srt file and refuses anything that is not one", async () => {
    const { saveCaptions } = await import("../src/lib/videoPosts.js");
    const dir = await mkdtemp(path.join(tmpdir(), "srt-"));
    const r = await saveCaptions(srt, { dir, publicUrl: "https://x" });
    expect(r.url).toMatch(/^https:\/\/x\/files\/videos\/[0-9a-f]{16}\.srt$/);
    await expect(saveCaptions("<script>", { dir, publicUrl: "https://x" })).rejects.toThrow();
  });
  it("keeps the captions with the video", async () => {
    await keepVideo({ business: "black-box-files", title: "AT236", videoUrl: "https://x/files/videos/at.mp4" });
    expect(await setUploadKit("https://x/files/videos/at.mp4", { captionsUrl: "https://x/files/videos/0123456789abcdef.srt" })).toBe(true);
    expect((await videoLibrary()).find((x) => x.videoUrl.endsWith("at.mp4"))?.captionsUrl).toBe("https://x/files/videos/0123456789abcdef.srt");
    await expect(setUploadKit("https://x/files/videos/at.mp4", { captionsUrl: "https://evil/x.srt" })).rejects.toThrow();
  });
});

describe("video library: replace a video's file, keep its kit (12 Dec, What If sound fix)", () => {
  it("points the entry at the new file and keeps title, note, savedAt and the upload kit", async () => {
    const { replaceVideoFile } = await import("../src/lib/videoPosts.js");
    await keepVideo({ business: "whatif", title: "What If 1", videoUrl: "https://x/files/videos/w1old.mp4", note: "round Earth" });
    await setUploadKit("https://x/files/videos/w1old.mp4", { ytTitle: "What if?", ytDescription: "desc", ytTags: "a, b", captionsUrl: "https://x/files/videos/c1.srt" });
    const before = (await videoLibrary()).find((x) => x.videoUrl.endsWith("w1old.mp4"))!;
    expect(await replaceVideoFile("https://x/files/videos/w1old.mp4", "https://x/files/videos/w1new.mp4")).toBe(true);
    const lib = await videoLibrary();
    expect(lib.some((x) => x.videoUrl.endsWith("w1old.mp4"))).toBe(false);
    const v = lib.find((x) => x.videoUrl.endsWith("w1new.mp4"))!;
    expect(v).toMatchObject({ business: "whatif", title: "What If 1", note: "round Earth", savedAt: before.savedAt, ytTitle: "What if?", ytDescription: "desc", ytTags: "a, b", captionsUrl: "https://x/files/videos/c1.srt" });
    expect(v.replacedAt).toMatch(/^\d{4}-/);
    expect(lib.indexOf(v)).toBe(0);
  });
  it("refuses a file elsewhere, one already in the library, and a video already online", async () => {
    const { replaceVideoFile } = await import("../src/lib/videoPosts.js");
    await keepVideo({ business: "whatif", title: "What If 2", videoUrl: "https://x/files/videos/w2.mp4" });
    await expect(replaceVideoFile("https://x/files/videos/w2.mp4", "https://evil/x.mp4")).rejects.toThrow();
    await expect(replaceVideoFile("https://x/files/videos/w2.mp4", "https://x/files/videos/w1new.mp4")).rejects.toThrow(/al in de bibliotheek/);
    await markPosted("https://x/files/videos/w2.mp4", "https://www.youtube.com/shorts/abc");
    await expect(replaceVideoFile("https://x/files/videos/w2.mp4", "https://x/files/videos/w2new.mp4")).rejects.toThrow(/online/);
    expect(await replaceVideoFile("https://x/files/videos/none.mp4", "https://x/files/videos/w3.mp4")).toBe(false);
  });
});
