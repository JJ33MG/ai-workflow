// Zelf plaatsen (Jarne, 12 Dec): a checked video of a channel that may go on its own is approved exactly as his Approve
// would; a video that fails the check goes to him on Telegram with the reasons. Never twice, never to a paused platform,
// nothing at night, nothing while DRY_RUN. Needs the test database (TEST_DATABASE_URL).
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const cfg = vi.hoisted(() => ({ dryRun: false }));
vi.mock("../src/config.js", async (orig) => {
  const real = (await orig()) as { config: Record<string, unknown> };
  return { config: new Proxy(real.config, { get: (t, k) => (k === "dryRun" ? cfg.dryRun : t[k as string]) }) };
});
const sent: { text: string; buttons?: unknown }[] = [];
const videos: string[] = [];
// 12 Dec: approvals are queued for Jarne's Telegram (lib/notify.ts) and other notes are digest lines. Recorded here:
// the video of every approval shown to him, its short caption, and the digest lines.
const captions: string[] = [];
vi.mock("../src/lib/notify.js", async (orig) => ({
  ...((await orig()) as object),
  queueApproval: async (id: string) => {
    const { db } = await import("../src/db.js");
    const { approvalCaption } = await import("../src/lib/approvalView.js");
    const a = await db.approval.findUniqueOrThrow({ where: { id } });
    videos.push(String((a.payload as Record<string, unknown>).videoUrl));
    captions.push(approvalCaption(a));
  },
  toDigest: async (_group: string, text: string) => { sent.push({ text }); },
}));

// Saturday 12 Dec 2026, 14:50 Prague (13:50 UTC): a normal afternoon run.
const AFTERNOON = new Date("2026-12-12T13:50:00Z");
const NIGHT = new Date("2026-12-12T02:50:00Z");  // 03:50 Prague
const V = (n: string) => `https://brain.example/files/videos/${n}.mp4`;
const log = { info: async () => undefined, warn: async () => undefined, error: async () => undefined };

describe.skipIf(!url)("autopost", async () => {
  const { db, setSetting, getSetting } = await import("../src/db.js");
  await import("../src/agents/youtubeUpload.js");  // registers the youtube_upload executor, as the server does
  const { autopostTask, autopostLog, dailyOverviewText, dailyOverviewLines } = await import("../src/lib/autopost.js");
  const { setAutonomy, autonomy } = await import("../src/lib/autonomy.js");
  const { keepVideo, setUploadKit, requestVideoPost, approvedVideos, markPosted } = await import("../src/lib/videoPosts.js");
  const { setPlatformPause } = await import("../src/lib/socialVideo.js");
  const { decide } = await import("../src/lib/approvals.js");
  type Check = { ok: boolean; reasons: string[]; passed: string[]; at: string; sig: string; target: "youtube" | "social" | "clip" };

  let verdict: Record<string, Check>;
  const ok = (sig = "s1"): Check => ({ ok: true, reasons: [], passed: ["geluid -14 LUFS", "geen piep"], at: "x", sig, target: "youtube" });
  const bad = (reason: string, sig = "s2"): Check => ({ ok: false, reasons: [reason], passed: [], at: "x", sig, target: "youtube" });
  const published: string[] = [];
  let clips: { videoUrl: string; title: string; platform?: string; liveAt?: string; caption?: string; at: string }[] = [];
  const checked: string[] = [];
  const deps = async () => {
    const { requestUpload } = await import("../src/agents/youtubeUpload.js");
    return {
      check: async (videoUrl: string) => { checked.push(videoUrl); return verdict[videoUrl] ?? ok(); },
      youtubeChannel: async (b: string) => (["black-box-files", "whatif", "the-sticks", "routify"].includes(b) ? "UC1" : null),
      requestUpload,
      publishClip: async (videoUrl: string) => { published.push(videoUrl); return "Bezig met posten"; },
      loadClips: async () => clips,
    };
  };
  const pending = () => db.approval.findMany({ where: { status: "pending" } });

  beforeAll(async () => { const { syncAgents } = await import("../src/agents/index.js"); await syncAgents(); });
  beforeEach(async () => {
    await db.approval.deleteMany(); await db.task.deleteMany(); await db.log.deleteMany();
    await db.setting.deleteMany({ where: { key: { in: ["video.library", "youtube.planned", "video.approved", "autopost.log", "autonomy", "social.paused", "youtube.links", "video.checks"] } } });
    await setSetting("youtube.links", { UC1: { title: "The Black Box Files", refresh: { iv: "", tag: "", data: "" }, linkedAt: "x" } });
    sent.length = 0; videos.length = 0; captions.length = 0; published.length = 0; checked.length = 0; clips = []; verdict = {}; cfg.dryRun = false;
  });
  const bb = async (n: string, title = `Black Box Files 9: KLM (Short ${n})`) => {
    await keepVideo({ business: "black-box-files", title, videoUrl: V(n), note: "KLM 867, 1989, ash over Alaska" });
    await setUploadKit(V(n), { ytTitle: `Ash over Alaska ${n}`, ytDescription: "x #aviation #aviationsafety #klm", ytTags: "klm" });
  };

  it("defaults follow Jarne's list of 12 Dec and can be switched", async () => {
    expect(await autonomy()).toMatchObject({ "black-box-files": { youtube: true }, whatif: { youtube: true }, "the-sticks": { youtube: true },
      routify: { youtube: true, instagram: true, facebook: true }, "etsy-pod": { instagram: true, facebook: true }, clipping: { instagram: true } });
    expect((await setAutonomy("roadgem", "instagram", false)).routify.instagram).toBe(false);
    await expect(setAutonomy("etsy-pod", "youtube", true)).rejects.toThrow(/Onbekend/);
  });

  it("a library video that passes is planned exactly as after Jarne's Approve, unseen, and only once", async () => {
    await bb("1");
    const r = await autopostTask({}, { log }, await deps(), AFTERNOON);
    expect(r).toMatchObject({ auto: 1, toJarne: 0 });
    const [a] = await db.approval.findMany();
    expect(a).toMatchObject({ kind: "youtube_upload", status: "executed" });
    expect(a.details).toMatch(/Automatisch goedgekeurd na controle: geluid -14 LUFS; geen piep/);
    expect((a.payload as Record<string, unknown>).autoCheck).toMatchObject({ by: "auto-approved after check" });
    expect(videos).toEqual([]);  // nothing shown to Jarne
    const tasks = await db.task.findMany({ where: { type: "youtube_upload" } });
    expect(tasks).toHaveLength(1);
    expect(tasks[0].runAfter.getTime()).toBeGreaterThan(Date.now());
    expect(((await getSetting<{ videoUrl: string }[]>("youtube.planned")) ?? []).map((p) => p.videoUrl)).toEqual([V("1")]);
    expect((await autopostLog())[0]).toMatchObject({ outcome: "auto", kind: "youtube", business: "black-box-files" });
    await autopostTask({}, { log }, await deps(), AFTERNOON);
    expect(await db.approval.count()).toBe(1);
    expect(await db.task.count({ where: { type: "youtube_upload" } })).toBe(1);
  });

  it("a video that fails goes to Jarne once, with the reasons, and goes on its own once fixed", async () => {
    await bb("2");
    verdict[V("2")] = bad("een piep: een zuivere toon van 1.1 s rond 387 Hz");
    expect(await autopostTask({}, { log }, await deps(), AFTERNOON)).toMatchObject({ auto: 0, toJarne: 1 });
    const [a] = await pending();
    expect(a.details).toMatch(/controle hield hem tegen[\s\S]*387 Hz/);
    expect(videos).toEqual([V("2")]);
    expect(captions.at(-1)).toMatch(/⚠️ een piep/);  // the reason, short, under the video
    expect(captions.at(-1)!.split("\n").length).toBeLessThanOrEqual(3);
    await autopostTask({}, { log }, await deps(), AFTERNOON);
    expect(await db.approval.count()).toBe(1);
    expect(videos).toHaveLength(1);  // not shown twice
    verdict[V("2")] = ok("s3");  // remade file: a new check passes
    expect(await autopostTask({}, { log }, await deps(), AFTERNOON)).toMatchObject({ auto: 1 });
    expect((await db.approval.findFirstOrThrow()).status).toBe("executed");
    expect(await db.task.count({ where: { type: "youtube_upload" } })).toBe(1);
  });

  it("leaves videos of a business that must wait for Jarne, posted ones, and ones Jarne turned down", async () => {
    await setAutonomy("whatif", "youtube", false);
    await keepVideo({ business: "whatif", title: "What If 1", videoUrl: V("w1"), note: "n" });
    await setUploadKit(V("w1"), { ytTitle: "W", ytDescription: "d #a #b #c" });
    await bb("3"); await markPosted(V("3"), "https://www.youtube.com/watch?v=abcdef");
    await bb("4");
    const { requestUpload } = await import("../src/agents/youtubeUpload.js");
    const asked = await requestUpload(V("4"), { quiet: false });
    await decide(asked.id, false);
    await autopostTask({}, { log }, await deps(), AFTERNOON);
    expect(checked).toEqual([]);
    expect(await db.approval.count()).toBe(1);
  });

  it("decides open social requests the same way: same caption and platforms; a paused platform is never posted to", async () => {
    await setPlatformPause("routify", "instagram", "account geschorst");
    await keepVideo({ business: "roadgem", title: "RoamGem 20", videoUrl: V("r1"), note: "Lake Bled" });
    await requestVideoPost({ agentId: "routify", business: "roadgem", title: "RoamGem 20", videoUrl: V("r1"), caption: "Lake Bled. #roadtrip", platforms: ["instagram", "facebook"], sound: "Mixkit" });
    expect(videos).toEqual([]);  // quiet: every platform may go on its own
    await autopostTask({}, { log }, await deps(), AFTERNOON);
    const list = await approvedVideos();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ caption: "Lake Bled. #roadtrip", platforms: ["instagram", "facebook"] });
    expect((await autopostLog())[0]).toMatchObject({ outcome: "auto", platforms: ["facebook"] });
    expect(await db.task.count({ where: { type: "video_publish" } })).toBe(1);
    // the publisher itself skips the paused platform (socialVideo.publishVideoTask), so Instagram is never tried.
  });

  it("a quiet request that may no longer go on its own is shown to Jarne the normal way", async () => {
    await keepVideo({ business: "routify", title: "Lake reel", videoUrl: V("r1"), note: "lake" });
    await requestVideoPost({ agentId: "marketing", business: "routify", title: "Lake reel", videoUrl: V("r1"), caption: "Lake", platforms: ["facebook"], sound: "Mixkit" });
    expect(videos).toEqual([]);
    await setAutonomy("routify", "facebook", false);
    await autopostTask({}, { log }, await deps(), AFTERNOON);
    expect(videos).toEqual([V("r1")]);
    expect((await pending())).toHaveLength(1);
    await autopostTask({}, { log }, await deps(), AFTERNOON);
    expect(videos).toHaveLength(1);
  });

  it("leaves an open request of the stopped Etsy shop alone: not posted, not checked, not shown again (Jarne, 15 Dec)", async () => {
    await keepVideo({ business: "etsy-pod", title: "Mug reel", videoUrl: V("e1"), note: "mug" });
    await requestVideoPost({ agentId: "marketing", business: "etsy-pod", title: "Mug reel", videoUrl: V("e1"), caption: "Mug", platforms: ["instagram"], sound: "Mixkit" });
    expect(videos).toEqual([V("e1")]); // may not go on its own any more, so asked the normal way
    await autopostTask({}, { log }, await deps(), AFTERNOON);
    await autopostTask({}, { log }, await deps(), AFTERNOON);
    expect(checked).toEqual([]);
    expect(videos).toHaveLength(1);
    expect((await pending())).toHaveLength(1);
    expect(await db.task.count({ where: { type: "video_publish" } })).toBe(0);
  });

  it("a request that also goes somewhere not on the list keeps Jarne's Approve", async () => {
    await keepVideo({ business: "the-sticks", title: "Sticks reel", videoUrl: V("s1"), note: "n" });
    await requestVideoPost({ agentId: "marketing", business: "the-sticks", title: "Sticks reel", videoUrl: V("s1"), caption: "c", platforms: ["instagram"], sound: "Mixkit" });
    expect(videos).toEqual([V("s1")]);  // asked normally
    await autopostTask({}, { log }, await deps(), AFTERNOON);
    expect(checked).toEqual([]);
    expect((await pending())).toHaveLength(1);
  });

  it("posts one waiting clipzss reel per run, only at the 3 reel moments (12:50, 17:50, 20:50 Prague), never twice", async () => {
    const SLOT = new Date("2026-12-12T11:50:00Z");  // 12:50 Prague
    clips = [
      { videoUrl: V("c1"), title: "Clip 1", platform: "instagram", at: "2026-12-12T03:00:00Z", caption: "wow" },
      { videoUrl: V("c2"), title: "Clip 2", platform: "instagram", at: "2026-12-12T04:00:00Z" },
      { videoUrl: V("c3"), title: "Clip 3", platform: "youtube", at: "2026-12-12T01:00:00Z" },
    ];
    await autopostTask({}, { log }, await deps(), new Date("2026-12-12T08:50:00Z"));  // 09:50 Prague: too early
    expect(published).toEqual([]);
    await autopostTask({}, { log }, await deps(), AFTERNOON);  // 14:50 Prague: between the reel moments
    expect(published).toEqual([]);
    await autopostTask({}, { log }, await deps(), SLOT);
    await autopostTask({}, { log }, await deps(), new Date("2026-12-12T16:50:00Z"));  // 17:50 Prague
    expect(published).toEqual([V("c1"), V("c2")]);
    await setPlatformPause("clipping", "instagram", "x");
    clips.push({ videoUrl: V("c4"), title: "Clip 4", platform: "instagram", at: "2026-12-12T05:00:00Z" });
    await autopostTask({}, { log }, await deps(), new Date("2026-12-12T19:50:00Z"));  // 20:50 Prague
    expect(published).toHaveLength(2);
  });

  it("a clip that fails waits for Jarne's Publish tap and he hears why, once", async () => {
    clips = [{ videoUrl: V("c5"), title: "Clip 5", platform: "instagram", at: "2026-12-12T03:00:00Z" }];
    verdict[V("c5")] = bad("geen geluid (geen audiospoor)");
    const SLOT = new Date("2026-12-12T16:50:00Z");  // 17:50 Prague, a reel moment
    await autopostTask({}, { log }, await deps(), SLOT);
    await autopostTask({}, { log }, await deps(), SLOT);
    expect(published).toEqual([]);
    expect(sent.filter((s) => /Clip 5/.test(s.text))).toHaveLength(1);
  });

  it("does nothing at night and decides nothing while DRY_RUN", async () => {
    await bb("5");
    expect(await autopostTask({}, { log }, await deps(), NIGHT)).toMatchObject({ skipped: expect.stringMatching(/nacht/) });
    cfg.dryRun = true;
    expect(await autopostTask({}, { log }, await deps(), AFTERNOON)).toMatchObject({ dryRun: true, wouldCheck: 1 });
    expect(await db.approval.count()).toBe(0);
    expect(await db.task.count()).toBe(0);
  });

  it("the daily overview: per channel what went online and what comes next, and what went back to Jarne and why", async () => {
    await bb("6"); await bb("7");
    verdict[V("7")] = bad("te stil: -24 LUFS (moet tussen -18 en -11)");
    await autopostTask({}, { log }, await deps(), AFTERNOON);
    await keepVideo({ business: "whatif", title: "What If 3", videoUrl: V("w3"), note: "n" });
    await markPosted(V("w3"), "https://www.youtube.com/watch?v=whatif3");
    const text = await dailyOverviewText(new Date(), [{ videoUrl: V("c9"), title: "Clip 9", platform: "instagram", liveAt: new Date().toISOString() }]);
    expect(text).toMatch(/The Black Box Files\n• vandaag niets online\n• volgende: YouTube .*Ash over Alaska 6/);
    expect(text).toMatch(/What If\n• online: YouTube: What If 3/);
    expect(text).toMatch(/clipzss\n• online: Instagram: Clip 9/);
    expect(text).toMatch(/1 zelf goedgekeurd, 1 naar jou teruggestuurd/);
    expect(text).toMatch(/Ash over Alaska 7 — te stil: -24 LUFS/);
    // 12 Dec: in the evening digest it is two short lines, counts first.
    const lines = await dailyOverviewLines(new Date(), [{ videoUrl: V("c9"), title: "Clip 9", platform: "instagram", liveAt: new Date().toISOString() }]);
    expect(lines).toEqual([
      { group: "video", line: "Vandaag online: What If 1 · controle: 1 zelf, 1 naar jou" },
      { group: "clipzss", line: "1 reel(s) online vandaag" },
    ]);
  });
});
