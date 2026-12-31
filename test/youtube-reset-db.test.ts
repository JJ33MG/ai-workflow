// RoamGem reset (Jarne, 22 Dec): old public videos of the RoamGem channel go private (recorded, undoable), the new
// format stays; never another channel; nothing while DRY_RUN. And a library video taken away leaves the plan: its slot,
// jobs and open approvals, so newer videos move forward. Needs the test database (TEST_DATABASE_URL).
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
process.env.YOUTUBE_CLIENT_ID = "cid";
process.env.YOUTUBE_CLIENT_SECRET = "csecret";
process.env.COPYTRADE_SECRET_KEY = "test secret";
const cfg = vi.hoisted(() => ({ dryRun: false }));
vi.mock("../src/config.js", async (orig) => {
  const real = (await orig()) as { config: Record<string, unknown> };
  return { config: new Proxy(real.config, { get: (t, k) => (k === "dryRun" ? cfg.dryRun : t[k as string]) }) };
});
vi.mock("../src/lib/notify.js", async (orig) => ({ ...((await orig()) as object), queueApproval: async () => undefined, toDigest: async () => undefined }));

const V = (n: string) => `https://brain.example/files/videos/${n}.mp4`;
const KEYS = ["video.library", "youtube.planned", "video.approved", "youtube.links", "youtube.privatized", "autonomy"];

describe.skipIf(!url)("RoamGem reset", async () => {
  const { db, setSetting, getSetting } = await import("../src/db.js");
  const { seal } = await import("../src/lib/seal.js");
  const { keepVideo, markPosted, setUploadKit, videoLibrary } = await import("../src/lib/videoPosts.js");
  const { enqueue } = await import("../src/lib/tasks.js");
  const reset = await import("../src/agents/youtubeReset.js");

  // The RoamGem channel on YouTube: 3 old public, 1 old already private, 1 new-format public (in the library), 1 kept by id.
  const uploads = [
    { id: "oldA111", title: "Do you need a vignette in Austria?" },
    { id: "oldB222", title: "Famous or hidden?" },
    { id: "oldC333", title: "Plitvice or hidden?" },
    { id: "oldP444", title: "Already private" },
    { id: "newN555", title: "Zagreb to Split: the toll-free road" },
    { id: "keepK66", title: "Channel trailer" },
  ];
  const privacy: Record<string, string> = {};
  const calls: string[] = [];
  let failQuotaAfter = Infinity;
  const api = {
    refreshAccess: async () => "tok",
    channelUploads: async () => uploads,
    videoStats: async (_t: string, ids: string[]) => ids.map((id) => ({ id, title: "", publishedAt: "", privacy: privacy[id], seconds: 30, views: 1, likes: 0, comments: 0, thumb: "" })),
    setPrivate: async (_t: string, id: string) => {
      if (calls.filter((c) => c.startsWith("private")).length >= failQuotaAfter) throw new Error("YouTube weigerde het privé zetten (403): quotaExceeded");
      calls.push(`private:${id}`); privacy[id] = "private";
    },
    setPublic: async (_t: string, id: string) => { calls.push(`public:${id}`); privacy[id] = "public"; },
  };

  beforeAll(async () => {
    await db.agent.upsert({ where: { id: "marketing" }, create: { id: "marketing", name: "marketing", phase: 1 }, update: {} });
  });
  beforeEach(async () => {
    await db.approval.deleteMany(); await db.task.deleteMany();
    await db.setting.deleteMany({ where: { key: { in: KEYS } } });
    await setSetting("youtube.links", {
      UCR: { title: "RoamGem", refresh: seal("refresh-r", "test secret"), linkedAt: "x" },
      UCW: { title: "What If", refresh: seal("refresh-w", "test secret"), linkedAt: "x" },
    });
    Object.assign(privacy, { oldA111: "public", oldB222: "public", oldC333: "public", oldP444: "private", newN555: "public", keepK66: "public" });
    calls.length = 0; failQuotaAfter = Infinity; cfg.dryRun = false;
    await keepVideo({ business: "routify", title: "RoamGem 41", videoUrl: V("rg41"), note: "n" });
    await markPosted(V("rg41"), "https://www.youtube.com/shorts/newN555");
  });

  it("sets only the old public videos private, keeps the new format and the given ids, and records each", async () => {
    const r = await reset.privatizeChannel({ channel: "roamgem", keepVideoIds: ["keepK66"] }, api, false);
    expect(r.made.map((m) => m.id)).toEqual(["oldA111", "oldB222", "oldC333"]);
    expect(r.kept.map((k) => k.id).sort()).toEqual(["keepK66", "newN555"]);
    expect(r.notPublic).toBe(1);
    expect(r.quotaUnits).toBe(150);
    expect(calls).toEqual(["private:oldA111", "private:oldB222", "private:oldC333"]);
    const saved = (await getSetting<{ videoId: string; title: string; previous: string; at: string; channel: string }[]>(reset.PRIVATIZED_KEY))!;
    expect(saved.map((e) => [e.videoId, e.previous, e.channel])).toEqual([["oldA111", "public", "roamgem"], ["oldB222", "public", "roamgem"], ["oldC333", "public", "roamgem"]]);
    expect(saved[0].title).toBe("Do you need a vignette in Austria?");
    // a second run changes nothing
    calls.length = 0;
    const again = await reset.privatizeChannel({ channel: "roamgem", keepVideoIds: ["keepK66"] }, api, false);
    expect(again.made).toEqual([]);
    expect(calls).toEqual([]);
    expect(await reset.privatizeStatus("roamgem")).toMatchObject({ private: 3, restored: 0 });
  });

  it("recognises a new-format upload by its library YouTube title too", async () => {
    await keepVideo({ business: "routify", title: "RoamGem 42", videoUrl: V("rg42"), note: "n" });
    await setUploadKit(V("rg42"), { ytTitle: "Plitvice or hidden?" });
    const r = await reset.privatizeChannel({ channel: "roamgem", dryRun: true }, api, false);
    expect(r.made.map((m) => m.id)).toEqual(["oldA111", "oldB222", "keepK66"]);
  });

  // Live dry run of 22 Dec kept all 27 old videos: their library rows (RoamGem 1-37) were still there and posted.
  it("an old-format library row (before RoamGem 39) does not protect its upload", async () => {
    await keepVideo({ business: "routify", title: "RoamGem 20: Vignette in Austria?", videoUrl: V("rg20"), note: "n" });
    await markPosted(V("rg20"), "https://www.youtube.com/shorts/oldA111");
    await setUploadKit(V("rg20"), { ytTitle: "Do you need a vignette in Austria?" });
    const r = await reset.privatizeChannel({ channel: "roamgem", dryRun: true }, api, false);
    expect(r.made.map((m) => m.id)).toContain("oldA111");
    expect(r.kept.map((k) => k.id)).toContain("newN555");
  });

  it("only lists in a dry run or while DRY_RUN, and records nothing", async () => {
    const r = await reset.privatizeChannel({ channel: "roamgem", dryRun: true }, api, false);
    expect(r).toMatchObject({ dryRun: true, quotaUnits: 0 });
    expect(r.made).toHaveLength(4);
    const r2 = await reset.privatizeChannel({ channel: "roamgem" }, api, true);
    expect(r2.dryRun).toBe(true);
    expect(calls).toEqual([]);
    expect(await getSetting(reset.PRIVATIZED_KEY)).toBeNull();
  });

  it("never touches another channel", async () => {
    await expect(reset.privatizeChannel({ channel: "whatif" }, api, false)).rejects.toThrow(/Alleen/);
    await expect(reset.unprivatizeChannel({ channel: "the-sticks" }, api, false)).rejects.toThrow(/Alleen/);
    await expect(reset.privatizeChannel({ channel: "clipping" }, api, false)).rejects.toThrow(/Alleen/);
    expect(calls).toEqual([]);
  });

  // Black Box repurposed (Jarne, 22 Dec: "alles verwijderen en nieuwe video's uploaden"; 23 Dec: Wild Logic for 3 weeks):
  // 31 Dec: the animals go private too, only the Bad Endings films stay; the RoamGem channel and its records are not touched.
  it("black-box-files: only the Black Box channel, keeps Bad Endings uploads, recorded and undoable apart from RoamGem", async () => {
    const bbUploads = [
      { id: "bbOld111", title: "Why did Flight 447 fall from the sky?" },
      { id: "bbOld222", title: "The pilot who landed on the Hudson" },
      { id: "bbWild33", title: "Why do crows never forget your face? #shorts" },
      { id: "bbWild44", title: "Ants farming fungus #shorts" },
    ];
    Object.assign(privacy, { bbOld111: "public", bbOld222: "public", bbWild33: "public", bbWild44: "public" });
    const tokens: string[] = [];
    const bbApi = { ...api, refreshAccess: async (r: string) => { tokens.push(r); return "tok-bb"; }, channelUploads: async () => bbUploads };
    await setSetting("youtube.links", {
      UCR: { title: "RoamGem", refresh: seal("refresh-r", "test secret"), linkedAt: "x" },
      UCB: { title: "The Black Box Files", refresh: seal("refresh-b", "test secret"), linkedAt: "x" },
    });
    // an old aviation or animal library row does not protect its upload; a Bad Endings row (by link or by its YouTube title) does
    await keepVideo({ business: "black-box-files", title: "Black Box 12: Flight 447", videoUrl: V("bb12"), note: "n" });
    await markPosted(V("bb12"), "https://www.youtube.com/shorts/bbOld111");
    await keepVideo({ business: "black-box-files", title: "Wild Logic 1: Why crows never forget your face (0:58)", videoUrl: V("wl0"), note: "n" });
    await keepVideo({ business: "black-box-files", title: "Bad Endings 1: Four rulers (22:15)", videoUrl: V("wl1"), note: "n" });
    await markPosted(V("wl1"), "https://www.youtube.com/shorts/bbWild33");
    await keepVideo({ business: "black-box-files", title: "Bad Endings 2: Three queens (23:00)", videoUrl: V("wl2"), note: "n" });
    await setUploadKit(V("wl2"), { ytTitle: "Ants farming fungus #shorts" });

    const r = await reset.privatizeChannel({ channel: "black-box-files" }, bbApi, false);
    expect(tokens).toEqual(["refresh-b"]);
    expect(r.channelId).toBe("UCB");
    expect(r.made.map((m) => m.id)).toEqual(["bbOld111", "bbOld222"]);
    expect(r.kept.map((k) => k.id).sort()).toEqual(["bbWild33", "bbWild44"]);
    expect(calls).toEqual(["private:bbOld111", "private:bbOld222"]);
    expect(await reset.privatizeStatus("black-box-files")).toMatchObject({ channel: "black-box-files", private: 2 });
    expect(await reset.privatizeStatus("roamgem")).toMatchObject({ private: 0 });
    // undoing RoamGem leaves the Black Box records alone; undoing Black Box restores them
    calls.length = 0;
    expect((await reset.unprivatizeChannel({ channel: "roamgem" }, api, false)).restored).toEqual([]);
    const back = await reset.unprivatizeChannel({ channel: "black-box-files" }, bbApi, false);
    expect(back.restored.map((x) => x.id)).toEqual(["bbOld111", "bbOld222"]);
    expect(calls).toEqual(["public:bbOld111", "public:bbOld222"]);
  });

  it("black-box-files: a Black Box channel that is not linked is refused, never another channel used", async () => {
    await expect(reset.privatizeChannel({ channel: "black-box-files", dryRun: true }, api, false)).rejects.toThrow(/Black Box/);
    expect(calls).toEqual([]);
  });

  it("stops at a quota error and keeps what it did undoable", async () => {
    failQuotaAfter = 1;
    const r = await reset.privatizeChannel({ channel: "roamgem", keepVideoIds: ["keepK66"] }, api, false);
    expect(r.made.map((m) => m.id)).toEqual(["oldA111"]);
    expect(r.failed).toHaveLength(1);
    expect(r.remaining).toBe(1);
    expect((await reset.privatizeStatus("roamgem")).private).toBe(1);
  });

  it("undoes: all, or only the given ids", async () => {
    await reset.privatizeChannel({ channel: "roamgem", keepVideoIds: ["keepK66"] }, api, false);
    calls.length = 0;
    const one = await reset.unprivatizeChannel({ channel: "roamgem", videoIds: ["oldB222"] }, api, false);
    expect(one.restored.map((x) => x.id)).toEqual(["oldB222"]);
    expect(calls).toEqual(["public:oldB222"]);
    expect(await reset.privatizeStatus("roamgem")).toMatchObject({ private: 2, restored: 1 });
    const rest = await reset.unprivatizeChannel({ channel: "roamgem" }, api, false);
    expect(rest.restored.map((x) => x.id)).toEqual(["oldA111", "oldC333"]);
    expect(privacy).toMatchObject({ oldA111: "public", oldB222: "public", oldC333: "public" });
    expect(await reset.privatizeStatus("roamgem")).toMatchObject({ private: 0, restored: 3 });
    // made private again later: undoable again
    await reset.privatizeChannel({ channel: "roamgem", keepVideoIds: ["keepK66"] }, api, false);
    expect((await reset.privatizeStatus("roamgem")).private).toBe(3);
  });

  it("dropping a library video withdraws its slot, jobs and approvals, and later videos move forward", async () => {
    const now = new Date("2026-12-22T09:00:00Z");  // 10:00 Prague; RoamGem slots 12:15 and 19:45
    const plan = [
      { videoUrl: V("old7"), channelId: "UCR", at: "2026-12-22T11:15:00.000Z" },
      { videoUrl: V("rg43"), channelId: "UCR", at: "2026-12-22T18:45:00.000Z" },
      { videoUrl: V("rg44"), channelId: "UCR", at: "2026-12-23T11:15:00.000Z" },
    ];
    for (const [n, i] of [["old7", 7], ["rg43", 43], ["rg44", 44]] as const) {
      await keepVideo({ business: "routify", title: `RoamGem ${i}`, videoUrl: V(n), note: "n" });
      await enqueue("marketing", "youtube_upload", { videoUrl: V(n), channelId: "UCR" }, { runAfter: new Date(plan.find((p) => p.videoUrl === V(n))!.at) });
    }
    await setUploadKit(V("old7"), { social: { videoUrl: V("old7b"), caption: "c", sound: "s" } });
    await setSetting("youtube.planned", plan);
    // the social version B of old7 and of rg43 are approved for Instagram/Facebook
    await setSetting("video.approved", [
      { business: "routify", title: "RoamGem 7", videoUrl: V("old7b"), caption: "c", platforms: ["instagram"], sound: "s", approvedAt: "x", plannedAt: "2026-12-22T11:15:00.000Z" },
      { business: "routify", title: "RoamGem 43", videoUrl: V("rg43b"), caption: "c", platforms: ["instagram"], sound: "s", approvedAt: "x", plannedAt: "2026-12-22T18:45:00.000Z" },
    ]);
    await enqueue("marketing", "video_publish", { videoUrl: V("old7b") }, { runAfter: new Date("2026-12-22T11:15:00.000Z") });
    await enqueue("marketing", "video_publish", { videoUrl: V("rg43b") }, { runAfter: new Date("2026-12-22T18:45:00.000Z") });
    const ask = await db.approval.create({ data: { agentId: "marketing", kind: "video_post", title: "t", details: "d", payload: { videoUrl: V("old7b") } } });
    const other = await db.approval.create({ data: { agentId: "marketing", kind: "youtube_upload", title: "t", details: "d", payload: { videoUrl: V("rg44") } } });

    const r = await reset.dropLibraryVideo(V("old7"), now);
    expect(r).toMatchObject({ removed: true, slots: 1, socialSlots: 1, tasks: 2, approvals: 1 });
    expect((await videoLibrary()).some((v) => v.videoUrl === V("old7"))).toBe(false);
    // newer videos moved forward: rg43 to 12:15 today, rg44 to 19:45 today; their jobs with them
    const after = (await getSetting<{ videoUrl: string; at: string }[]>("youtube.planned"))!;
    expect(after.map((p) => [p.videoUrl, p.at])).toEqual([[V("rg43"), "2026-12-22T11:15:00.000Z"], [V("rg44"), "2026-12-22T18:45:00.000Z"]]);
    const job = await db.task.findFirstOrThrow({ where: { type: "youtube_upload", payload: { path: ["videoUrl"], equals: V("rg44") } } });
    expect(job.runAfter.toISOString()).toBe("2026-12-22T18:45:00.000Z");
    const social = (await getSetting<{ videoUrl: string; plannedAt: string }[]>("video.approved"))!;
    expect(social.map((a) => [a.videoUrl, a.plannedAt])).toEqual([[V("rg43b"), "2026-12-22T11:15:00.000Z"]]);
    const pub = await db.task.findFirstOrThrow({ where: { type: "video_publish", payload: { path: ["videoUrl"], equals: V("rg43b") } } });
    expect(pub.runAfter.toISOString()).toBe("2026-12-22T11:15:00.000Z");
    expect(await db.task.count({ where: { status: "dismissed" } })).toBe(2);
    expect((await db.approval.findUniqueOrThrow({ where: { id: ask.id } })).status).toBe("rejected");
    expect((await db.approval.findUniqueOrThrow({ where: { id: other.id } })).status).toBe("pending");
    expect(r.moved).toBe(3);
  });

  it("keeps a social post that already went online as history", async () => {
    await keepVideo({ business: "routify", title: "RoamGem 6", videoUrl: V("old6"), note: "n" });
    await setSetting("video.approved", [{ business: "routify", title: "RoamGem 6", videoUrl: V("old6"), caption: "c", platforms: ["instagram"], sound: "s", approvedAt: "x", plannedAt: "2026-12-10T11:15:00.000Z", posted: { instagram: "https://instagram.com/p/x" } }]);
    const r = await reset.dropLibraryVideo(V("old6"), new Date("2026-12-22T09:00:00Z"));
    expect(r).toMatchObject({ removed: true, socialSlots: 0 });
    expect((await getSetting<unknown[]>("video.approved"))!).toHaveLength(1);
  });
});

describe("RoamGem reset: dashboard line", async () => {
  const { resetSummary, LOW_STOCK } = await import("../src/dashboard/js/roamgemReset.js");
  it("says how many went private and how many new ones wait, and warns below 10", () => {
    const s = resetSummary({ private: 27, restored: 0, firstAt: "2026-12-22T15:00:00Z" }, { waiting: 5, planned: 3 });
    expect(s.headline).toBe("Opnieuw gestart op 22 dec: 27 oude video's privé, 5 nieuwe in de wachtrij");
    expect(s.warning).toMatch(/nog maar 5 nieuwe video's/);
    expect(s.canUndo).toBe(true);
    const ok = resetSummary({ private: 0, restored: 27, firstAt: "2026-12-22T15:00:00Z" }, { waiting: LOW_STOCK, planned: 4 });
    expect(ok.warning).toBeNull();
    expect(ok.canUndo).toBe(false);
    expect(resetSummary({ private: 0, restored: 0, firstAt: null }, null).headline).toBe("Nieuw formaat: 0 video's in de wachtrij");
  });
});
