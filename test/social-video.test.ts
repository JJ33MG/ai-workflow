// Automatic posting (Jarne, 5 Dec): after his one Approve on Telegram, a finished video goes to every platform asked for:
// an Instagram Reel and a Facebook Reel on the business's OWN Page, and a YouTube Short on its own channel, at a good time.
// Nothing goes out without that Approve, and nothing at all while DRY_RUN is on.
import { beforeEach, describe, expect, it, vi } from "vitest";

const settings = new Map<string, unknown>();
const queued: { agent: string; type: string; payload: Record<string, unknown>; opts?: { runAfter?: Date } }[] = [];
const executors = new Map<string, (p: Record<string, unknown>) => Promise<string>>();
let dryRun = false;
vi.mock("../src/config.js", async (orig) => {
  const real = (await orig()) as { config: Record<string, unknown> };
  return { config: new Proxy(real.config, { get: (t, k) => (k === "dryRun" ? dryRun : (t as Record<string | symbol, unknown>)[k]) }) };
});
vi.mock("../src/db.js", () => ({ db: {}, getSetting: async (k: string) => settings.get(k) ?? null, setSetting: async (k: string, v: unknown) => { settings.set(k, v); } }));
vi.mock("../src/lib/approvals.js", () => ({
  requestApproval: async () => ({ id: "ap1" }),
  registerApprovalExecutor: (k: string, fn: (p: Record<string, unknown>) => Promise<string>) => executors.set(k, fn),
}));
vi.mock("../src/lib/tasks.js", () => ({
  enqueue: async (agent: string, type: string, payload: Record<string, unknown>, opts?: { runAfter?: Date }) => { queued.push({ agent, type, payload, opts }); return {}; },
}));

const meta = await import("../src/integrations/meta.js");
const social = await import("../src/lib/socialVideo.js");
const { keepVideo } = await import("../src/lib/videoPosts.js");

const VIDEO = "https://brain.example/files/videos/r5.mp4";
const approved = { business: "routify", title: "RoamGem 3: Christmas markets", videoUrl: VIDEO, caption: "Six markets, one road trip. Coming soon: roamgem.com #roadtrip", platforms: ["instagram", "facebook", "youtube"], sound: "Mixkit 135" };
const log = { info: async () => undefined, warn: async () => undefined, error: async () => undefined } as never;

beforeEach(() => { settings.clear(); queued.length = 0; dryRun = false; vi.unstubAllGlobals(); });

describe("each business posts on its own Page", () => {
  it("RoamGem videos go to the Page called RoamGem, never to the shop's Page", () => {
    expect(meta.pageNameFor("routify")).toBe("RoamGem");
    expect(meta.pageNameFor("roadgem")).toBe("RoamGem");
    expect(meta.pageNameFor("etsy-pod")).toBe("All You Can Wish");
    const shop = { id: "1", name: "All You Can Wish", access_token: "t1" };
    const roam = { id: "2", name: "RoamGem", access_token: "t2" };
    expect(meta.pickPage([shop, roam], "", "RoamGem", false)?.id).toBe("2");
    // a single Page with another name is never taken for RoamGem
    expect(meta.pickPage([shop], "", "RoamGem", false)).toBeNull();
  });

  it("keeps the shop's connection where it was and RoamGem's apart", async () => {
    settings.set("meta.connection", { pageId: "1", pageName: "All You Can Wish", pageToken: "t1", instagramId: null, instagramUsername: null });
    settings.set("meta.connection.routify", { pageId: "2", pageName: "RoamGem", pageToken: "t2", instagramId: "ig2", instagramUsername: "roam_gem" });
    expect((await meta.metaConnectionFor("etsy-pod"))?.pageId).toBe("1");
    expect((await meta.metaConnectionFor("routify"))?.instagramUsername).toBe("roam_gem");
    expect((await meta.metaConnectionFor("roadgem"))?.pageId).toBe("2");
  });
});

describe("Reels", () => {
  const c = { pageId: "2", pageName: "RoamGem", pageToken: "t2", instagramId: "ig2", instagramUsername: "roam_gem" };

  it("an Instagram Reel: a REELS container from the video's address, wait until processed, then publish", async () => {
    const calls: string[] = [];
    let polls = 0;
    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
      const u = new URL(String(url)); const body = new URLSearchParams(String(init?.body ?? ""));
      const p = u.pathname.replace(/^\/v[\d.]+/, "");
      calls.push(`${init?.method ?? "GET"} ${p}`);
      if (p === "/ig2/media") {
        expect(body.get("media_type")).toBe("REELS");
        expect(body.get("video_url")).toBe(VIDEO);
        expect(body.get("share_to_feed")).toBe("true");
        return Response.json({ id: "cont1" });
      }
      if (p === "/cont1") return Response.json({ status_code: ++polls < 2 ? "IN_PROGRESS" : "FINISHED" });
      if (p === "/ig2/media_publish") return Response.json({ id: "media9" });
      if (p === "/media9") return Response.json({ permalink: "https://www.instagram.com/reel/abc/" });
      throw new Error(`unexpected ${p}`);
    });
    const r = await meta.postReelToInstagram(c, VIDEO, approved.caption, 0);
    expect(r).toEqual({ id: "media9", url: "https://www.instagram.com/reel/abc/" });
    expect(calls).toEqual(["POST /ig2/media", "GET /cont1", "GET /cont1", "POST /ig2/media_publish", "GET /media9"]);
  });

  it("a Facebook Reel: start, let Meta fetch the video from its address, then publish with the text", async () => {
    const calls: string[] = [];
    vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
      const u = new URL(String(url));
      const body = new URLSearchParams(String(init?.body ?? ""));
      calls.push(`${init?.method ?? "GET"} ${u.host} ${u.pathname.replace(/^\/v[\d.]+/, "")}`);
      if (u.host === "rupload.facebook.com") {
        const h = new Headers(init?.headers);
        expect(h.get("file_url")).toBe(VIDEO);
        expect(h.get("authorization")).toBe("OAuth t2");
        return Response.json({ success: true });
      }
      if (body.get("upload_phase") === "start") return Response.json({ video_id: "v77" });
      if (body.get("upload_phase") === "finish") {
        expect(body.get("video_state")).toBe("PUBLISHED");
        expect(body.get("description")).toBe(approved.caption);
        return Response.json({ success: true });
      }
      throw new Error("unexpected");
    });
    const r = await meta.postReelToFacebook(c, VIDEO, approved.caption);
    expect(r).toEqual({ id: "v77", url: "https://www.facebook.com/reel/v77" });
    expect(calls.map((x) => x.split(" ").slice(0, 2).join(" "))).toEqual(["POST graph.facebook.com", "POST rupload.facebook.com", "POST graph.facebook.com"]);
  });
});

describe("a good time to post", () => {
  it("the next of 12:15 and 19:45 Prague time, at least a few minutes ahead", () => {
    // 5 Dec 2026, Prague is UTC+1
    expect(social.nextPostSlot(new Date("2026-12-05T08:00:00Z")).toISOString()).toBe("2026-12-05T11:15:00.000Z");
    expect(social.nextPostSlot(new Date("2026-12-05T12:00:00Z")).toISOString()).toBe("2026-12-05T18:45:00.000Z");
    expect(social.nextPostSlot(new Date("2026-12-05T18:43:00Z")).toISOString()).toBe("2026-12-06T11:15:00.000Z");
    // summer: Prague is UTC+2
    expect(social.nextPostSlot(new Date("2027-06-01T05:00:00Z")).toISOString()).toBe("2027-06-01T10:15:00.000Z");
  });
});

describe("several approved videos", () => {
  it("each gets its own slot: the next free one, never two at the same time", () => {
    const now = new Date("2026-12-05T08:00:00Z");
    const first = social.nextFreeSlot(now, []);
    expect(first.toISOString()).toBe("2026-12-05T11:15:00.000Z");
    expect(social.nextFreeSlot(now, [first]).toISOString()).toBe("2026-12-05T18:45:00.000Z");
    expect(social.nextFreeSlot(now, [first, new Date("2026-12-05T18:45:00Z")]).toISOString()).toBe("2026-12-06T11:15:00.000Z");
  });

  it("approving three videos plans them on three different slots; 'asap' goes out within minutes", async () => {
    const run = executors.get("video_post")!;
    await run({ ...approved, videoUrl: "https://b/1.mp4", asap: true });
    await run({ ...approved, videoUrl: "https://b/2.mp4" });
    await run({ ...approved, videoUrl: "https://b/3.mp4" });
    const times = queued.map((q) => q.opts!.runAfter!.getTime());
    expect(new Set(times).size).toBe(3);
    expect(times[0] - Date.now()).toBeLessThan(5 * 60_000);
    const list = settings.get("video.approved") as { plannedAt?: string }[];
    expect(list.every((v) => v.plannedAt)).toBe(true);
  });
});

describe("after Approve", () => {
  it("plans the post for the next good time; DRY_RUN plans nothing", async () => {
    const run = executors.get("video_post")!;
    dryRun = true;
    expect(await run(approved)).toMatch(/DRY_RUN/);
    expect(queued).toHaveLength(0);
    dryRun = false;
    const msg = await run(approved);
    expect(queued).toHaveLength(1);
    expect(queued[0]).toMatchObject({ agent: "marketing", type: "video_publish", payload: { videoUrl: VIDEO } });
    expect(queued[0].opts?.runAfter).toBeInstanceOf(Date);
    expect(msg).toMatch(/ingepland/);
  });

  it("posts to Instagram and Facebook on the business's own Page, YouTube through the channel upload, and never twice", async () => {
    await keepVideo({ business: "routify", title: approved.title, videoUrl: VIDEO });
    settings.set("video.approved", [{ ...approved, approvedAt: "2026-12-05T17:00:00Z" }]);
    settings.set("meta.connection.routify", { pageId: "2", pageName: "RoamGem", pageToken: "t2", instagramId: "ig2", instagramUsername: "roam_gem" });
    const posted: string[] = [];
    const deps = {
      instagram: async (c: { pageName: string }) => { posted.push(`ig:${c.pageName}`); return { id: "m1", url: "https://www.instagram.com/reel/m1/" }; },
      facebook: async (c: { pageName: string }) => { posted.push(`fb:${c.pageName}`); return { id: "v1", url: "https://www.facebook.com/reel/v1" }; },
      youtubeChannel: async (business: string) => (business === "routify" ? "UCroam" : null),
    };
    const r1 = await social.publishVideoTask({ videoUrl: VIDEO }, { log }, deps) as { done: string[] };
    expect(posted).toEqual(["ig:RoamGem", "fb:RoamGem"]);
    expect(queued).toEqual([expect.objectContaining({ type: "youtube_upload", payload: { videoUrl: VIDEO, channelId: "UCroam" } })]);
    expect(r1.done.sort()).toEqual(["facebook", "instagram", "youtube"]);
    const kept = (settings.get("video.approved") as { posted?: Record<string, string> }[])[0];
    expect(kept.posted).toMatchObject({ instagram: "https://www.instagram.com/reel/m1/", facebook: "https://www.facebook.com/reel/v1" });
    // the Short gets a title and text from the caption when it has no YouTube kit yet
    const lib = settings.get("video.library") as { ytTitle?: string; ytDescription?: string }[];
    expect(lib[0].ytTitle).toBeTruthy();
    expect(lib[0].ytDescription).toContain("roamgem.com");
    // run again (a retry): nothing twice
    await social.publishVideoTask({ videoUrl: VIDEO }, { log }, deps);
    expect(posted).toHaveLength(2);
    expect(queued).toHaveLength(1);
  });

  it("one platform failing does not stop the others, and the task fails so it is retried for that one", async () => {
    settings.set("video.approved", [{ ...approved, platforms: ["instagram", "facebook"], approvedAt: "x" }]);
    settings.set("meta.connection.routify", { pageId: "2", pageName: "RoamGem", pageToken: "t2", instagramId: "ig2", instagramUsername: "roam_gem" });
    const deps = {
      instagram: async () => { throw new Error("Instagram could not process the video"); },
      facebook: async () => ({ id: "v1", url: "https://www.facebook.com/reel/v1" }),
      youtubeChannel: async () => null,
    };
    await expect(social.publishVideoTask({ videoUrl: VIDEO }, { log }, deps)).rejects.toThrow(/instagram/);
    expect((settings.get("video.approved") as { posted?: Record<string, string> }[])[0].posted).toEqual({ facebook: "https://www.facebook.com/reel/v1" });
  });

  it("never posts to the shop's Page when RoamGem's Page is not linked", async () => {
    settings.set("video.approved", [{ ...approved, platforms: ["instagram"], approvedAt: "x" }]);
    settings.set("meta.connection", { pageId: "1", pageName: "All You Can Wish", pageToken: "t1", instagramId: "ig1", instagramUsername: "allyoucanwish" });
    const deps = { instagram: async () => { throw new Error("must not post"); }, facebook: async () => { throw new Error("must not post"); }, youtubeChannel: async () => null };
    await expect(social.publishVideoTask({ videoUrl: VIDEO }, { log }, deps)).rejects.toThrow(/RoamGem.*niet gekoppeld|koppel/i);
  });

  it("DRY_RUN posts nothing", async () => {
    dryRun = true;
    settings.set("video.approved", [{ ...approved, approvedAt: "x" }]);
    const deps = { instagram: async () => { throw new Error("no"); }, facebook: async () => { throw new Error("no"); }, youtubeChannel: async () => "UC" };
    expect(await social.publishVideoTask({ videoUrl: VIDEO }, { log }, deps)).toMatchObject({ skipped: expect.stringMatching(/DRY_RUN/) });
  });
});
