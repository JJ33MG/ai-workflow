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
  let onChannel: string[] = [];
  const deps = async () => {
    const { requestUpload, scheduleUpload } = await import("../src/agents/youtubeUpload.js");
    return {
      scheduleUpload,
      onChannel: async () => onChannel,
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
    await setSetting("autonomy", { clipping: { instagram: true } });  // the clip steps below need it; it is off by default since 30 Dec
    await setSetting("youtube.links", { UC1: { title: "The Black Box Files", refresh: { iv: "", tag: "", data: "" }, linkedAt: "x" } });
    sent.length = 0; videos.length = 0; captions.length = 0; published.length = 0; checked.length = 0; clips = []; verdict = {}; cfg.dryRun = false; onChannel = [];
    await db.setting.deleteMany({ where: { key: "youtube.uploadStarted" } });
  });
  const bb = async (n: string, title = `Black Box Files 9: KLM (Short ${n})`) => {
    await keepVideo({ business: "black-box-files", title, videoUrl: V(n), note: "KLM 867, 1989, ash over Alaska" });
    await setUploadKit(V(n), { ytTitle: `Ash over Alaska ${n}`, ytDescription: "x #aviation #aviationsafety #klm", ytTags: "klm" });
  };

  it("defaults follow Jarne's list of 12 Dec and can be switched", async () => {
    await db.setting.deleteMany({ where: { key: "autonomy" } });
    expect(await autonomy()).toMatchObject({ "black-box-files": { youtube: true }, whatif: { youtube: true }, "the-sticks": { youtube: true },
      routify: { youtube: true, instagram: true, facebook: true }, "etsy-pod": { instagram: true, facebook: true } });
    expect((await autonomy()).clipping).toEqual({ instagram: false });  // 30 Dec: that Instagram is PlotFlight's now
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

  it("asks nobody while the checking model gives no answer, and sends the waiting card itself once it works (2 Jan)", async () => {
    const { CheckUnavailable } = await import("../src/lib/videoCheck.js");
    await bb("1"); await bb("2");
    verdict[V("1")] = bad("tekstcontrole mislukt (400 credit balance is too low)");
    await autopostTask({ videoUrl: V("1") }, { log }, await deps(), AFTERNOON);  // as it went on 2 Jan: a card for Jarne
    expect(await pending()).toHaveLength(1); videos.length = 0;
    const down = { ...(await deps()), check: async () => { throw new CheckUnavailable("tekstcontrole kan nu niet"); } };
    expect(await autopostTask({}, { log }, down, AFTERNOON)).toMatchObject({ auto: 0, toJarne: 0 });
    expect(videos).toEqual([]); expect(await db.approval.count()).toBe(1);
    verdict = {};
    expect(await autopostTask({}, { log }, await deps(), AFTERNOON)).toMatchObject({ auto: 2, toJarne: 0 });
    expect(await pending()).toHaveLength(0);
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

  // 21 Dec (Jarne: the three RoamGem pilots as the daily mix): version A (voice) to YouTube, version B (no voice, big
  // captions + music) to Instagram and Facebook. Each file is checked itself and goes out once.
  const rg = async (n: string) => {
    await setSetting("youtube.links", { UC1: { title: "The Black Box Files", refresh: { iv: "", tag: "", data: "" }, linkedAt: "x" },
      UC2: { title: "RoamGem", refresh: { iv: "", tag: "", data: "" }, linkedAt: "x" } });
    await keepVideo({ business: "routify", title: `RoamGem ${n}: Skip the tolls (0:30)`, videoUrl: V(`${n}a`), note: "Zagreb-Split, toll-free saves 27 EUR" });
    await setUploadKit(V(`${n}a`), { ytTitle: "Skip the tolls", ytDescription: "x #roadtrip #croatia #roamgem", ytTags: "tolls",
      social: { videoUrl: V(`${n}b`), caption: "Skip Croatia's tolls. #roadtrip", sound: "Mixkit 135" } });
  };

  it("a RoamGem video goes to YouTube as version A and to Instagram + Facebook as version B, each checked, each once", async () => {
    await rg("61");
    const r = await autopostTask({}, { log }, await deps(), AFTERNOON);
    expect(r).toMatchObject({ auto: 2, toJarne: 0 });
    expect(checked.sort()).toEqual([V("61a"), V("61b")]);
    const asks = await db.approval.findMany({ orderBy: { createdAt: "asc" } });
    expect(asks.map((a) => [a.kind, (a.payload as Record<string, unknown>).videoUrl, a.status]).sort()).toEqual([
      ["video_post", V("61b"), "executed"], ["youtube_upload", V("61a"), "executed"]]);
    expect(videos).toEqual([]);  // nothing shown to Jarne
    const list = await approvedVideos();
    expect(list).toHaveLength(1);
    expect(list[0]).toMatchObject({ videoUrl: V("61b"), business: "routify", caption: "Skip Croatia's tolls. #roadtrip", platforms: ["instagram", "facebook"], sound: "Mixkit 135" });
    expect(((await getSetting<{ videoUrl: string }[]>("youtube.planned")) ?? []).map((p) => p.videoUrl)).toEqual([V("61a")]);
    await autopostTask({}, { log }, await deps(), AFTERNOON);
    expect(await db.approval.count()).toBe(2);
    expect(await db.task.count({ where: { type: "video_publish" } })).toBe(1);
  });

  it("version B waits while Instagram and Facebook are paused or need Jarne, and then goes only where it may", async () => {
    await setPlatformPause("routify", "instagram", "pauze");
    await setPlatformPause("routify", "facebook", "pauze");
    await rg("62");
    await autopostTask({}, { log }, await deps(), AFTERNOON);
    expect(checked).toEqual([V("62a")]);
    expect(await db.approval.count({ where: { kind: "video_post" } })).toBe(0);
    expect(videos).toEqual([]);  // not shown to Jarne either: it just waits
    await setPlatformPause("routify", "facebook", null);
    await setAutonomy("routify", "instagram", false);
    await setPlatformPause("routify", "instagram", null);
    await autopostTask({}, { log }, await deps(), AFTERNOON);
    const post = await db.approval.findFirstOrThrow({ where: { kind: "video_post" } });
    expect((post.payload as Record<string, unknown>).platforms).toEqual(["facebook"]);
    expect(post.status).toBe("executed");
  });

  it("a version B that fails the check goes to Jarne with the reasons; version A still goes on its own", async () => {
    await rg("63");
    verdict[V("63b")] = bad("te stil: -21 LUFS");
    expect(await autopostTask({}, { log }, await deps(), AFTERNOON)).toMatchObject({ auto: 1, toJarne: 1 });
    expect(videos).toEqual([V("63b")]);
    const post = await db.approval.findFirstOrThrow({ where: { kind: "video_post" } });
    expect(post).toMatchObject({ status: "pending" });
    expect(post.details).toMatch(/te stil/);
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

  // 22 Dec (audit): the 3 oldest reels failed and were re-checked at every reel moment; 39 newer reels never got a turn.
  it("walks past reels that failed before with the same version and posts the first newer one that passes", async () => {
    clips = [1, 2, 3, 4, 5].map((n) => ({ videoUrl: V(`r${n}`), title: `Reel ${n}`, platform: "instagram", at: `2026-12-12T0${n}:00:00Z` }));
    for (const n of [1, 2, 3]) verdict[V(`r${n}`)] = { ...bad("tekst: noemt 20% korting", `sig-r${n}`), target: "clip" };
    const SLOT = new Date("2026-12-12T11:50:00Z");  // 12:50 Prague
    await autopostTask({}, { log }, await deps(), SLOT);
    expect(published).toEqual([V("r4")]);
    checked.length = 0;
    await autopostTask({}, { log }, await deps(), new Date("2026-12-12T16:50:00Z"));
    expect(published).toEqual([V("r4"), V("r5")]);
    // the failed ones are not reported again while their version is unchanged
    expect(sent.filter((s) => /Reel 1/.test(s.text))).toHaveLength(1);
    // a fixed reel (new version) gets its turn
    verdict[V("r1")] = { ...ok("sig-r1b"), target: "clip" };
    await autopostTask({}, { log }, await deps(), new Date("2026-12-12T19:50:00Z"));
    expect(published).toEqual([V("r4"), V("r5"), V("r1")]);
  });

  it("a reel held back only for its peaks gets its sound lowered and is checked again in the same run", async () => {
    clips = [{ videoUrl: V("pk"), title: "Reel pk", platform: "instagram", at: "2026-12-12T03:00:00Z" }];
    verdict[V("pk")] = { ...bad("pieken te hoog: -0.8 dBTP (hoogstens -1)", "sig-pk"), target: "clip" };
    const tamed: string[] = [];
    await autopostTask({}, { log }, { ...(await deps()), tamePeaks: async (u: string) => { tamed.push(u); verdict[u] = { ...ok("sig-pk2"), target: "clip" }; return true; } }, new Date("2026-12-12T11:50:00Z"));
    expect(tamed).toEqual([V("pk")]);
    expect(published).toEqual([V("pk")]);
  });

  it("gives the clip check the campaign brief as a source", async () => {
    const seen: unknown[] = [];
    clips = [{ videoUrl: V("cb"), title: "Reel cb", platform: "instagram", at: "2026-12-12T03:00:00Z", campaignId: "plotsy" } as never];
    const d = { ...(await deps()), check: async (videoUrl: string, o: unknown) => { seen.push(o); return ok(); }, campaignFacts: async (id: string) => (id === "plotsy" ? "Brief: 20% off" : "") };
    await autopostTask({}, { log }, d, new Date("2026-12-12T11:50:00Z"));
    expect(seen[0]).toMatchObject({ target: "clip", sources: "Brief: 20% off" });
  });

  it("gives the clip check the campaign's required caption text, so it is never judged as an offer", async () => {
    const seen: unknown[] = [];
    clips = [{ videoUrl: V("dr"), title: "Reel dr", platform: "instagram", at: "2026-12-12T03:00:00Z", campaignId: "dune" } as never];
    const d = { ...(await deps()), check: async (videoUrl: string, o: unknown) => { seen.push(o); return ok(); }, campaignFacts: async () => "Campaign Dune", campaignRequired: async (id: string) => (id === "dune" ? ["@duneawakening Now up to 50% off. Blood and Ice expansion free."] : []) };
    await autopostTask({}, { log }, d, new Date("2026-12-12T11:50:00Z"));
    expect(seen[0]).toMatchObject({ target: "clip", sources: "Campaign Dune", required: ["@duneawakening Now up to 50% off. Blood and Ice expansion free."] });
  });

  it("What If uploads planned on the dropped 20:30 slot move to the next free slot, and their jobs with them (25 Dec: back to 2 a day)", async () => {
    const { compactUploadPlan } = await import("../src/agents/youtubeUpload.js");
    const { enqueue } = await import("../src/lib/tasks.js");
    const now = new Date("2026-12-22T09:00:00Z");
    const plan = ["a", "b", "c"].map((n, i) => ({ videoUrl: V(`wi${n}`), channelId: "UCW", at: ["2026-12-22T11:45:00.000Z", "2026-12-22T16:30:00.000Z", "2026-12-22T19:30:00.000Z"][i] }));
    for (const p of plan) {
      await keepVideo({ business: "whatif", title: `What If ${p.videoUrl}`, videoUrl: p.videoUrl, note: "n" });
      await enqueue("marketing", "youtube_upload", { videoUrl: p.videoUrl, channelId: "UCW" }, { maxAttempts: 2, runAfter: new Date(p.at) });
    }
    await setSetting("youtube.planned", plan);
    expect(await compactUploadPlan(now)).toBe(1);
    const after = (await getSetting<{ videoUrl: string; at: string }[]>("youtube.planned"))!;
    expect(after.find((p) => p.videoUrl === V("wic"))!.at).toBe("2026-12-23T11:45:00.000Z");
    const t = await db.task.findFirstOrThrow({ where: { type: "youtube_upload", payload: { path: ["videoUrl"], equals: V("wic") } } });
    expect(t.runAfter.toISOString()).toBe("2026-12-23T11:45:00.000Z");
    expect(await compactUploadPlan(now)).toBe(0);
  });

  it("a video taken out of the library loses its slot and its job; the next one moves up (24 Dec, old RoamGem videos)", async () => {
    const { compactUploadPlan } = await import("../src/agents/youtubeUpload.js");
    const { enqueue } = await import("../src/lib/tasks.js");
    const now = new Date("2026-12-24T20:00:00Z");
    await keepVideo({ business: "routify", title: "RoamGem 44", videoUrl: V("rg44"), note: "n" });
    const plan = [
      { videoUrl: V("old-red"), channelId: "UCR", at: "2026-12-25T11:15:00.000Z" },
      { videoUrl: V("rg44"), channelId: "UCR", at: "2026-12-25T18:45:00.000Z" },
    ];
    for (const p of plan) await enqueue("marketing", "youtube_upload", { videoUrl: p.videoUrl, channelId: "UCR" }, { maxAttempts: 2, runAfter: new Date(p.at) });
    await setSetting("youtube.planned", plan);
    await compactUploadPlan(now);
    const after = (await getSetting<{ videoUrl: string; at: string }[]>("youtube.planned"))!;
    expect(after.map((p) => p.videoUrl)).toEqual([V("rg44")]);
    expect(after[0].at).toBe("2026-12-25T11:15:00.000Z");
    const old = await db.task.findFirstOrThrow({ where: { type: "youtube_upload", payload: { path: ["videoUrl"], equals: V("old-red") } } });
    expect(old.status).toBe("dismissed");
    const kept = await db.task.findFirstOrThrow({ where: { type: "youtube_upload", payload: { path: ["videoUrl"], equals: V("rg44") } } });
    expect(kept.status).toBe("pending");
    expect(kept.runAfter.toISOString()).toBe("2026-12-25T11:15:00.000Z");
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
    expect(text).toMatch(/History's Bad Endings\n• vandaag niets online\n• volgende: YouTube .*Ash over Alaska 6/);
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
  // 21 Dec (Jarne: "upload eerst wat we hebben"): three Black Box videos Jarne had approved on 12 and 14 Dec never went up.
  // Their upload jobs ended without a YouTube link (the Shorts pause of 12 Dec, a slot moved past its 24 hours), and the
  // library loop skips every video that was ever asked, so nothing planned them again.
  const ep = async (n: number, short: boolean, savedAt: string) => {
    const url = V(`ep${n}${short ? "s" : "l"}`);
    await keepVideo({ business: "black-box-files", title: `Black Box Files ${n}: Flight ${n} (${short ? "Short, 1:19" : "lange video, 9:47"})`, videoUrl: url, note: `Flight ${n}` });
    await setUploadKit(url, { ytTitle: `Flight ${n}${short ? " #shorts" : " | long"}`, ytDescription: "x #aviation #aviationsafety #a", ytTags: "a" });
    await db.setting.update({ where: { key: "video.library" }, data: { value: ((await getSetting<{ videoUrl: string }[]>("video.library")) ?? []).map((v) => (v.videoUrl === url ? { ...v, savedAt } : v)) as object } });
    return url;
  };
  /** Approved by Jarne, then the job ended without a link and the slot expired. */
  const stranded = async (url: string) => {
    const { requestUpload } = await import("../src/agents/youtubeUpload.js");
    const a = await requestUpload(url, { quiet: false, checkNote: "🔎 De controle hield hem tegen" });
    await decide(a.id, true);
    await db.task.updateMany({ where: { type: "youtube_upload" }, data: { status: "done" } });
    await db.setting.deleteMany({ where: { key: "youtube.planned" } });
    return a.id;
  };
  const pragueDay = (d: Date) => d.toLocaleString("en-CA", { timeZone: "Europe/Prague", hour12: false }).slice(0, 17);

  it("plans an upload Jarne approved again when its job ended without a link: one a day at 18:00, episode order, long before Short", async () => {
    const s15 = await ep(15, true, "2026-12-10T02:01:00Z");
    const s13 = await ep(13, true, "2026-12-09T01:30:00Z");
    const l13 = await ep(13, false, "2026-12-09T01:30:00Z");
    for (const u of [s15, s13, l13]) await stranded(u);
    videos.length = 0;
    const before = await db.approval.count();
    const r = await autopostTask({}, { log }, await deps(), AFTERNOON);
    expect(r).toMatchObject({ replanned: 3 });
    expect(checked).toEqual([]);  // Jarne approved them himself: no new check, no new request
    expect(await db.approval.count()).toBe(before);
    expect(videos).toEqual([]);
    const tasks = await db.task.findMany({ where: { type: "youtube_upload", status: "pending" }, orderBy: { runAfter: "asc" } });
    expect(tasks.map((t) => (t.payload as { videoUrl: string }).videoUrl)).toEqual([l13, s13, s15]);
    expect(tasks.map((t) => pragueDay(t.runAfter))).toEqual(["2026-12-12, 18:00", "2026-12-13, 18:00", "2026-12-14, 18:00"]);
    expect((await autopostLog()).filter((e) => e.outcome === "replanned").map((e) => e.videoUrl)).toEqual([l13, s13, s15]);
    // Never twice: the next run finds them planned.
    expect(await autopostTask({}, { log }, await deps(), AFTERNOON)).toMatchObject({ replanned: 0 });
    expect(await db.task.count({ where: { type: "youtube_upload", status: "pending" } })).toBe(3);
  });

  it("does not plan again what Jarne turned down, what is already on the channel, or an upload that started without a link", async () => {
    const a = await ep(1, false, "2026-12-01T00:00:00Z");
    const b = await ep(2, false, "2026-12-02T00:00:00Z");
    const c = await ep(3, false, "2026-12-03T00:00:00Z");
    const d = await ep(4, false, "2026-12-04T00:00:00Z");
    for (const u of [a, b, c]) await stranded(u);
    const { requestUpload } = await import("../src/agents/youtubeUpload.js");
    await decide((await requestUpload(d, { quiet: false, checkNote: "x" })).id, false);  // Jarne said no
    onChannel = ["Flight 2 | long"];                                                     // b is on YouTube already
    await setSetting("youtube.uploadStarted", { [c]: { at: "2026-12-14T17:00:00Z" } });  // c: maybe on YouTube, Studio first
    const r = await autopostTask({}, { log }, await deps(), AFTERNOON);
    expect(r).toMatchObject({ replanned: 1 });
    const tasks = await db.task.findMany({ where: { type: "youtube_upload", status: "pending" } });
    expect(tasks.map((t) => (t.payload as { videoUrl: string }).videoUrl)).toEqual([a]);
  });

  it("a failed upload job is set aside when its video is planned again, so it never runs twice", async () => {
    const a = await ep(5, false, "2026-12-05T00:00:00Z");
    await stranded(a);
    await db.task.updateMany({ where: { type: "youtube_upload" }, data: { status: "escalated", error: "quota" } });
    await autopostTask({}, { log }, await deps(), AFTERNOON);
    expect(await db.task.count({ where: { type: "youtube_upload", status: "pending" } })).toBe(1);
    expect(await db.task.count({ where: { type: "youtube_upload", status: "escalated" } })).toBe(0);
    expect((await db.task.findFirstOrThrow({ where: { type: "youtube_upload", status: "dismissed" } })).error).toMatch(/opnieuw ingepland/);
  });

  it("the YouTube queue per channel: how many wait, the next upload and when the last one goes", async () => {
    const { uploadQueue } = await import("../src/agents/youtubeUpload.js");
    const s13 = await ep(13, true, "2026-12-09T01:30:00Z");
    const l13 = await ep(13, false, "2026-12-09T01:30:00Z");
    const l16 = await ep(16, false, "2026-12-11T00:00:00Z");  // never asked: the check comes first, and it fails
    verdict[l16] = bad("te stil: -19.45 LUFS (moet tussen -18 en -11)");
    for (const u of [s13, l13]) await stranded(u);
    await autopostTask({}, { log }, await deps(), AFTERNOON);
    const q = (await uploadQueue(AFTERNOON)).find((c) => c.business === "black-box-files")!;
    expect(q).toMatchObject({ label: "History's Bad Endings", linked: true, slots: ["18:00"], waiting: 3, planned: 2 });
    expect(q.next).toMatchObject({ title: "Flight 13 | long" });
    expect(pragueDay(new Date(q.next!.at))).toBe("2026-12-12, 18:00");
    expect(q.items.map((i) => i.title)).toEqual(["Flight 13 | long", "Flight 13 #shorts", "Flight 16 | long"]);
    expect(q.items.map((i) => i.state)).toEqual(["planned", "planned", "jarne"]);
    expect(pragueDay(new Date(q.lastAt!))).toBe("2026-12-13, 18:00");
    expect(pragueDay(new Date(q.freeSlot))).toBe("2026-12-14, 18:00");
  });

});
