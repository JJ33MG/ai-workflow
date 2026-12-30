// Jarne, 14 Dec ("alles wat fout was, wil ik dat je eerst aanpast"): he approved videos whose sound peaked too high. A
// remastered file (sound only, same picture, same length, passes the check) takes the old one's place everywhere it
// waits to go online: library, approval, planned YouTube slot, social plan and queued jobs. The slot and the approval
// stay. Refused once any platform has it online, and for any file that changes the picture or the length.
// Needs the test database (TEST_DATABASE_URL) and ffmpeg.
import { execFile } from "node:child_process";
import { copyFile, mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const dir = await mkdtemp(path.join(tmpdir(), "remaster-"));
process.env.STORAGE_DIR = dir;
// 44 MB of test videos per run: without this they filled the disk (27 Dec: 5 GB of them).
afterAll(() => rm(dir, { recursive: true, force: true }));
vi.mock("../src/lib/notify.js", async (orig) => ({ ...((await orig()) as object), queueApproval: async () => undefined, toDigest: async () => undefined }));

const run = promisify(execFile);
const ff = (args: string[]) => run("ffmpeg", ["-v", "error", "-y", ...args]);
const V = (n: string) => `https://brain.example/files/videos/${n}.mp4`;
const F = (n: string) => path.join(dir, "videos", `${n}.mp4`);
const SLOT = "2026-12-14T11:15:00.000Z";

describe.skipIf(!url)("remaster an approved video's file (14 Dec)", async () => {
  const { db, getSetting, setSetting } = await import("../src/db.js");
  const { remasterLibraryFile } = await import("../src/agents/youtubeUpload.js");
  const { keepVideo, setUploadKit, videoLibrary, markPosted, APPROVED_KEY } = await import("../src/lib/videoPosts.js");

  beforeAll(async () => {
    const { syncAgents } = await import("../src/agents/index.js"); await syncAgents();
    await mkdir(path.join(dir, "videos"), { recursive: true });
    // The approved file: a vertical reel whose sound peaks above -1 dBTP.
    await ff(["-f", "lavfi", "-i", "testsrc2=s=1080x1920:r=30:d=6", "-f", "lavfi", "-i", "anoisesrc=c=pink:a=0.9:d=6:seed=42,volume=3dB",
      "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", F("old")]);
    // The remaster: the picture copied untouched, the sound through a limiter.
    await ff(["-i", F("old"), "-c:v", "copy", "-af", "alimiter=limit=0.5:level=false", "-c:a", "aac", F("fixed")]);
    // Not allowed: other pictures with the good sound, a shorter cut, and the old (too loud) sound again.
    await ff(["-f", "lavfi", "-i", "testsrc=s=1080x1920:r=30:d=6", "-i", F("fixed"), "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "copy", "-shortest", F("otherpic")]);
    await ff(["-i", F("fixed"), "-t", "5", "-c", "copy", F("shorter")]);
    await copyFile(F("old"), F("stillloud"));
  }, 60_000); // five encodes: 10 s is too short when the machine is busy

  beforeEach(async () => {
    await db.approval.deleteMany(); await db.task.deleteMany(); await db.log.deleteMany();
    await db.setting.deleteMany({ where: { key: { in: ["video.library", "youtube.planned", "video.approved", "video.checks"] } } });
    await keepVideo({ business: "routify", title: "RoamGem 11", videoUrl: V("old"), note: "Lake Bled" });
    await setUploadKit(V("old"), { ytTitle: "Lake Bled at dawn", ytDescription: "d #a #b #c", ytTags: "bled" });
    // What Jarne's Approve left behind: the approvals, the YouTube slot, the social plan and the queued jobs.
    await db.approval.create({ data: { agentId: "marketing", kind: "youtube_upload", title: "YouTube · RoamGem: Lake Bled", details: "x", status: "executed", payload: { videoUrl: V("old"), channelId: "UC9" } } });
    await db.approval.create({ data: { agentId: "routify", kind: "video_post", title: "Video voor Instagram Reels, Facebook: RoamGem 11", details: "x", status: "executed", payload: { business: "routify", videoUrl: V("old"), caption: "Bled", platforms: ["instagram", "facebook"] } } });
    await db.task.create({ data: { agentId: "marketing", type: "youtube_upload", payload: { videoUrl: V("old"), channelId: "UC9" }, runAfter: new Date(SLOT), maxAttempts: 2 } });
    await db.task.create({ data: { agentId: "marketing", type: "video_publish", payload: { videoUrl: V("old") }, runAfter: new Date("2026-12-14T18:45:00Z"), maxAttempts: 3 } });
    await db.task.create({ data: { agentId: "marketing", type: "youtube_upload", payload: { videoUrl: V("other") }, runAfter: new Date(SLOT) } });
    await setSetting("youtube.planned", [{ videoUrl: V("old"), channelId: "UC9", at: SLOT }, { videoUrl: V("other"), channelId: "UC9", at: "2026-12-14T18:45:00.000Z" }]);
    await setSetting(APPROVED_KEY, [{ business: "routify", title: "RoamGem 11", videoUrl: V("old"), caption: "Bled", platforms: ["instagram", "facebook"], sound: "Mixkit", approvedAt: "2026-12-14T00:10:00.000Z", plannedAt: "2026-12-14T18:45:00.000Z" }]);
  });

  const unchanged = async () => {
    expect((await videoLibrary()).map((v) => v.videoUrl)).toEqual([V("old")]);
    expect((await db.task.findMany({ where: { type: "video_publish" } }))[0].payload).toMatchObject({ videoUrl: V("old") });
    expect(((await getSetting<{ videoUrl: string }[]>("youtube.planned")) ?? [])[0].videoUrl).toBe(V("old"));
    expect(((await getSetting<{ videoUrl: string }[]>(APPROVED_KEY)) ?? [])[0].videoUrl).toBe(V("old"));
    expect((await db.approval.findMany()).every((a) => (a.payload as Record<string, unknown>).videoUrl === V("old"))).toBe(true);
  };

  it("swaps the file everywhere it waits, keeping the approval, the slots and the kit", async () => {
    const r = await remasterLibraryFile(V("old"), V("fixed"));
    expect(r.replaced).toBe(true);
    const [v] = await videoLibrary();
    expect(v).toMatchObject({ videoUrl: V("fixed"), replacedFrom: V("old"), title: "RoamGem 11", note: "Lake Bled", ytTitle: "Lake Bled at dawn", ytTags: "bled" });
    expect(v.replacedAt).toMatch(/^\d{4}-/);
    const approvals = await db.approval.findMany({ orderBy: { createdAt: "asc" } });
    expect(approvals.map((a) => a.status)).toEqual(["executed", "executed"]);
    for (const a of approvals) expect(a.payload).toMatchObject({ videoUrl: V("fixed"), remasteredFrom: V("old") });
    expect(approvals[0].payload).toMatchObject({ channelId: "UC9" });
    const tasks = await db.task.findMany({ orderBy: [{ createdAt: "asc" }, { id: "asc" }] });
    expect(tasks.map((t) => [t.type, (t.payload as Record<string, unknown>).videoUrl, t.runAfter.toISOString(), t.status])).toEqual([
      ["youtube_upload", V("fixed"), SLOT, "pending"],
      ["video_publish", V("fixed"), "2026-12-14T18:45:00.000Z", "pending"],
      ["youtube_upload", V("other"), SLOT, "pending"],
    ]);
    expect(await getSetting("youtube.planned")).toEqual([{ videoUrl: V("fixed"), channelId: "UC9", at: SLOT }, { videoUrl: V("other"), channelId: "UC9", at: "2026-12-14T18:45:00.000Z" }]);
    expect((await getSetting<Record<string, unknown>[]>(APPROVED_KEY))![0]).toMatchObject({ videoUrl: V("fixed"), approvedAt: "2026-12-14T00:10:00.000Z", plannedAt: "2026-12-14T18:45:00.000Z", caption: "Bled" });
    const [log] = await db.log.findMany({ where: { agentId: "marketing" } });
    expect(log.message).toMatch(/RoamGem 11.*geremasterd/);
    // Doing it again finds nothing left to swap.
    expect((await remasterLibraryFile(V("old"), V("fixed"))).replaced).toBe(false);
  });

  it("refuses a file that changes the picture or the length, or still fails the sound check", async () => {
    await expect(remasterLibraryFile(V("old"), V("otherpic"))).rejects.toThrow(/beeld/);
    await expect(remasterLibraryFile(V("old"), V("shorter"))).rejects.toThrow(/duur|lengte/);
    await expect(remasterLibraryFile(V("old"), V("stillloud"))).rejects.toThrow(/pieken te hoog/);
    await expect(remasterLibraryFile(V("old"), V("missing"))).rejects.toThrow(/controle/);
    await expect(remasterLibraryFile(V("old"), "https://evil.example/x.mp4")).rejects.toThrow(/eigen opslag/);
    await unchanged();
  });

  it("refuses once any platform has it online, or while its job runs", async () => {
    const list = (await getSetting<Record<string, unknown>[]>(APPROVED_KEY))!;
    list[0].posted = { instagram: "https://www.instagram.com/reel/abc/", youtube: "queued" };
    await setSetting(APPROVED_KEY, list);
    await expect(remasterLibraryFile(V("old"), V("fixed"))).rejects.toThrow(/Instagram/);
    list[0].posted = { youtube: "queued" };
    await setSetting(APPROVED_KEY, list);
    await db.task.updateMany({ where: { type: "video_publish" }, data: { status: "running" } });
    await expect(remasterLibraryFile(V("old"), V("fixed"))).rejects.toThrow(/bezig/);
    await db.task.updateMany({ where: { type: "video_publish" }, data: { status: "pending" } });
    await markPosted(V("old"), "https://www.youtube.com/watch?v=abcdef");
    await expect(remasterLibraryFile(V("old"), V("fixed"))).rejects.toThrow(/online/);
    expect((await videoLibrary())[0].videoUrl).toBe(V("old"));
    expect(await db.log.count()).toBe(0);
  });
});
