// Every RoamGem video goes to Jarne on Telegram first: the video itself, its sound, caption and platforms (rule of
// 27 Nov, extended to videos on 29 Nov). After his Approve it is planned for posting (5 Dec), once.
import { beforeEach, describe, expect, it, vi } from "vitest";

const asked: { kind: string; title: string; details: string; payload: Record<string, unknown> }[] = [];
const executors = new Map<string, (p: Record<string, unknown>) => Promise<string>>();
const settings = new Map<string, unknown>();
vi.mock("../src/config.js", async (orig) => {
  const real = (await orig()) as { config: Record<string, unknown> };
  return { config: { ...real.config, dryRun: false } };
});
vi.mock("../src/lib/approvals.js", () => ({
  requestApproval: async (a: (typeof asked)[number]) => { asked.push(a); return { id: `a${asked.length}` }; },
  registerApprovalExecutor: (kind: string, fn: (p: Record<string, unknown>) => Promise<string>) => executors.set(kind, fn),
}));
const queued: unknown[][] = [];
vi.mock("../src/lib/tasks.js", () => ({ enqueue: async (...a: unknown[]) => { queued.push(a); return {}; } }));
vi.mock("../src/db.js", () => ({
  getSetting: async (k: string) => settings.get(k) ?? null,
  setSetting: async (k: string, v: unknown) => { settings.set(k, v); }, updateSetting: async (k: string, fn: (c: unknown) => unknown) => { const v = await fn(structuredClone(settings.get(k) ?? null)); settings.set(k, v); return v; },
}));

const video = { agentId: "routify", business: "roadgem", title: "Christmas markets in 15 seconds", videoUrl: "https://cdn.example/v1.mp4", caption: "Six markets, one road trip. #roadtrip", platforms: ["tiktok", "youtube"], sound: "Mixkit: Christmas Magic (upbeat)" };

describe("videos wait for Jarne's approval", () => {
  beforeEach(() => { asked.length = 0; settings.clear(); });

  it("asks with the video, the sound, the caption and the platforms, and posts nothing yet", async () => {
    const { requestVideoPost } = await import("../src/lib/videoPosts.js");
    await requestVideoPost(video);
    expect(asked).toHaveLength(1);
    expect(asked[0].kind).toBe("video_post");
    expect(asked[0].payload).toMatchObject({ videoUrl: video.videoUrl, caption: video.caption, platforms: ["tiktok", "youtube"], sound: video.sound });
    expect(asked[0].details).toContain("Geluid: Mixkit: Christmas Magic (upbeat)");
    expect(asked[0].details).toContain("TikTok, YouTube Shorts");
    expect(settings.size).toBe(0);
  });

  it("never asks for a silent video, a video without address, or one without platforms", async () => {
    const { requestVideoPost } = await import("../src/lib/videoPosts.js");
    await expect(requestVideoPost({ ...video, sound: " " })).rejects.toThrow(/geluid/);
    await expect(requestVideoPost({ ...video, videoUrl: "file:///tmp/v.mp4" })).rejects.toThrow(/https/);
    await expect(requestVideoPost({ ...video, platforms: [] })).rejects.toThrow(/platform/);
    expect(asked).toHaveLength(0);
  });

  it("after Approve keeps the video and plans its posting, once (a second tap plans nothing)", async () => {
    const { requestVideoPost, approvedVideos } = await import("../src/lib/videoPosts.js");
    await requestVideoPost(video);
    const run = executors.get("video_post")!;
    expect(await run(asked[0].payload)).toMatch(/ingepland/);
    await run(asked[0].payload);
    expect(queued).toHaveLength(1);
    expect(queued[0].slice(0, 2)).toEqual(["marketing", "video_publish"]);
    const list = await approvedVideos();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ title: video.title, videoUrl: video.videoUrl, platforms: ["tiktok", "youtube"] });
  });
});

describe("storing a finished video so Telegram can play it (30 Nov)", () => {
  it("keeps an mp4 under its own name, with a public address, and refuses anything else", async () => {
    const fs = await import("node:fs/promises");
    const os = await import("node:os");
    const path = await import("node:path");
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), "vid-"));
    const { saveVideo } = await import("../src/lib/videoPosts.js");
    const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 0x20]), Buffer.from("ftypisom"), Buffer.alloc(64)]);
    const v = await saveVideo(mp4, { dir, publicUrl: "https://brain.example" });
    expect(v.url).toMatch(/^https:\/\/brain\.example\/files\/videos\/[a-z0-9]{16}\.mp4$/);
    expect((await fs.readFile(path.join(dir, v.name))).equals(mp4)).toBe(true);
    await expect(saveVideo(Buffer.from("<html>"), { dir, publicUrl: "https://brain.example" })).rejects.toThrow(/mp4/);
  });
});
