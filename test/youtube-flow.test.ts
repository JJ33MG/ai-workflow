// The YouTube flow: link a channel, ask Jarne on Telegram with the video itself, upload only after Approve, never twice.
import { describe, expect, it, vi, beforeEach } from "vitest";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const settings = new Map<string, unknown>();
const asked: Record<string, unknown>[] = [];
const queued: unknown[] = [];
const executors: Record<string, (p: Record<string, unknown>) => Promise<string>> = {};
const open = { approval: 0, task: 0 };
vi.mock("../src/db.js", () => ({ db: { approval: { count: async () => open.approval }, task: { count: async () => open.task } }, getSetting: async (k: string) => settings.get(k) ?? null, setSetting: async (k: string, v: unknown) => { settings.set(k, v); }, updateSetting: async (k: string, fn: (c: unknown) => unknown) => { const v = await fn(structuredClone(settings.get(k) ?? null)); settings.set(k, v); return v; } }));
vi.mock("../src/lib/approvals.js", () => ({
  requestApproval: async (a: Record<string, unknown>) => { asked.push(a); return { id: "ap1" }; },
  registerApprovalExecutor: (k: string, fn: (p: Record<string, unknown>) => Promise<string>) => { executors[k] = fn; },
}));
vi.mock("../src/lib/tasks.js", () => ({ enqueue: async (...a: unknown[]) => { queued.push(a); return {}; } }));
vi.mock("../src/lib/notify.js", () => ({ toDigest: async () => undefined, urgent: async () => undefined, queueApproval: async () => undefined, showPending: async () => "" }));
const dir = await mkdtemp(path.join(tmpdir(), "yt-"));
process.env.STORAGE_DIR = dir;
process.env.YOUTUBE_CLIENT_ID = "cid";
process.env.YOUTUBE_CLIENT_SECRET = "csecret";
process.env.YOUTUBE_CLIENT_ID_2 = "cid2";
process.env.YOUTUBE_CLIENT_SECRET_2 = "csecret2";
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
    expect((settings.get("youtube.oauthState") as { state: string }[]).at(-1)?.state).toBe(new URL(url).searchParams.get("state"));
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
    expect(queued[0]).toMatchObject(["marketing", "youtube_upload", { videoUrl: VIDEO, channelId: "UC2" }, { maxAttempts: 2, runAfter: expect.any(Date) }]);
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
  it("a RoamGem description goes up with the YouTube UTM on its roamgem.com link (22 Dec), also for videos already in the library", async () => {
    const RV = "https://brain.example/files/videos/rg123.mp4";
    await keepVideo({ business: "routify", title: "RoamGem 61 (Short)", videoUrl: RV });
    await setUploadKit(RV, { ytTitle: "Skip Croatia's tolls", ytDescription: "Plan yours free at roamgem.com\n#roadtrip #croatia #tolls", ytTags: "roadtrip" });
    settings.set("youtube.links", { UC2: { title: "RoamGem", refresh: seal("r", "test secret"), linkedAt: "x" } });
    const { mkdir } = await import("node:fs/promises");
    await mkdir(path.join(dir, "videos"), { recursive: true });
    await writeFile(path.join(dir, "videos", "rg123.mp4"), Buffer.from("fake mp4"));
    let resource: { snippet?: { description?: string } } = {};
    const api = { refreshAccess: async () => "access", uploadVideo: async (_a: string, r: object) => { resource = r as typeof resource; return { id: "vr", privacyStatus: "public" }; }, setThumbnail: async () => undefined };
    await yt.uploadTask({ videoUrl: RV, channelId: "UC2" }, { log: { info: async () => undefined, warn: async () => undefined } } as never, api as never, false);
    expect(resource.snippet?.description).toContain("https://roamgem.com/?utm_source=youtube&utm_medium=shorts&utm_campaign=launch&utm_content=skip-croatia-s-tolls");
  });

  it("refuses a second upload while an earlier one started without a recorded result (deploy between upload and link)", async () => {
    settings.set("youtube.links", { UC2: { title: "The Black Box Files", refresh: seal("r", "test secret"), linkedAt: "x" } });
    const { mkdir } = await import("node:fs/promises");
    await mkdir(path.join(dir, "videos"), { recursive: true });
    await writeFile(path.join(dir, "videos", "abcd1234.mp4"), Buffer.from("fake mp4"));
    let uploads = 0;
    // The process dies right after YouTube took the video: the link is never saved.
    const dying = { refreshAccess: async () => "access", uploadVideo: async () => { uploads++; throw new Error("SIGTERM"); }, setThumbnail: async () => undefined };
    await expect(yt.uploadTask({ videoUrl: VIDEO, channelId: "UC2" }, { log: { info: async () => undefined } } as never, dying, false)).rejects.toThrow("SIGTERM");
    expect((settings.get("youtube.uploadStarted") as Record<string, unknown>)[VIDEO]).toBeTruthy();
    const ok = { refreshAccess: async () => "access", uploadVideo: async () => { uploads++; return { id: "v2", privacyStatus: "public" }; }, setThumbnail: async () => undefined };
    await expect(yt.uploadTask({ videoUrl: VIDEO, channelId: "UC2" }, { log: { info: async () => undefined } } as never, ok, false)).rejects.toThrow(/al gestart/);
    expect(uploads).toBe(1);
  });
  it("clears the marker when YouTube refused to start the upload (nothing went up), and after a recorded result", async () => {
    settings.set("youtube.links", { UC2: { title: "The Black Box Files", refresh: seal("r", "test secret"), linkedAt: "x" } });
    const { mkdir } = await import("node:fs/promises");
    await mkdir(path.join(dir, "videos"), { recursive: true });
    await writeFile(path.join(dir, "videos", "abcd1234.mp4"), Buffer.from("fake mp4"));
    const refused = { refreshAccess: async () => "access", uploadVideo: async () => { throw new Error("YouTube weigerde de upload te starten (HTTP 403): quota"); }, setThumbnail: async () => undefined };
    await expect(yt.uploadTask({ videoUrl: VIDEO, channelId: "UC2" }, { log: { info: async () => undefined } } as never, refused, false)).rejects.toThrow(/weigerde/);
    expect((settings.get("youtube.uploadStarted") as Record<string, unknown>)[VIDEO]).toBeUndefined();
    const ok = { refreshAccess: async () => "access", uploadVideo: async () => ({ id: "v3", privacyStatus: "public" }), setThumbnail: async () => undefined };
    await yt.uploadTask({ videoUrl: VIDEO, channelId: "UC2" }, { log: { info: async () => undefined } } as never, ok, false);
    expect((settings.get("youtube.uploadStarted") as Record<string, unknown>)[VIDEO]).toBeUndefined();
  });
  it("does not upload while the channel's YouTube is paused (12 Dec: Black Box Shorts on hold)", async () => {
    settings.set("youtube.links", { UC2: { title: "The Black Box Files", refresh: seal("r", "test secret"), linkedAt: "x" } });
    settings.set("social.paused", { "black-box-files:youtube": "even stil" });
    let uploads = 0;
    const api = { refreshAccess: async () => "access", uploadVideo: async () => { uploads++; return { id: "x", privacyStatus: "private" }; }, setThumbnail: async () => undefined };
    const r = await yt.uploadTask({ videoUrl: VIDEO, channelId: "UC2" }, { log: { info: async () => undefined } } as never, api, false);
    expect(r).toMatchObject({ skipped: expect.stringContaining("gepauzeerd") });
    expect(uploads).toBe(0);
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

  // Jarne, 7 Dec: one Google project per channel, so each channel gets its own daily upload quota (±6 uploads).
  it("links a channel through another Google project and keeps using that project's key for it", async () => {
    expect(yt.youtubeProjects()).toBe(2);
    const url = await yt.startLink(2);
    expect(new URL(url).searchParams.get("client_id")).toBe("cid2");
    await expect(yt.startLink(3)).rejects.toThrow(/project 3/);
    const used: string[] = [];
    const fetchImpl = (async (u: string, init?: { body?: URLSearchParams }) => {
      if (String(u).includes("oauth2")) { used.push(String(init?.body?.get("client_id"))); return new Response(JSON.stringify({ access_token: "a", refresh_token: "r2" })); }
      return new Response(JSON.stringify({ items: [{ id: "UC9", snippet: { title: "clipzss" } }] }));
    }) as unknown as typeof fetch;
    const state = new URL(url).searchParams.get("state")!;
    expect(await yt.finishLink("code", state, fetchImpl)).toBe("clipzss");
    expect(used).toEqual(["cid2"]);
    expect((settings.get("youtube.links") as Record<string, { client: number }>).UC9.client).toBe(2);
    expect((await yt.linkedChannels())[0]).toMatchObject({ title: "clipzss", project: 2 });
    // every later call for that channel uses project 2's key; an older link without a project uses the first
    const seen: string[] = [];
    const api = { refreshAccess: async (_r: string, id: string) => { seen.push(id); return "access"; }, uploadVideo: async () => ({ id: "v", privacyStatus: "public" }), setThumbnail: async () => undefined };
    const { mkdir } = await import("node:fs/promises");
    await mkdir(path.join(dir, "videos"), { recursive: true });
    await writeFile(path.join(dir, "videos", "abcd1234.mp4"), Buffer.from("fake mp4"));
    await yt.uploadTask({ videoUrl: VIDEO, channelId: "UC9" }, { log: { info: async () => undefined } } as never, api, false);
    expect(seen).toEqual(["cid2"]);
    expect(yt.clientFor({ title: "x", refresh: seal("r", "test secret"), linkedAt: "x" }).id).toBe("cid");
  });

  // Jarne, 7 Dec: approve several at once; the Brain spreads them over the days: The Sticks one a day at 19:45,
  // The Black Box Files four a day, every other channel its own slots. Never two in the same slot of one channel.
  it("plans each approved upload in the next free slot of its channel", async () => {
    settings.set("youtube.links", { UC2: { title: "The Black Box Files", refresh: seal("r", "test secret"), linkedAt: "x" }, UC3: { title: "The Sticks", refresh: seal("r", "test secret"), linkedAt: "x" } });
    const now = new Date("2026-12-07T20:00:00Z"); // 21:00 Prague
    const a = await yt.planUpload("https://b/1.mp4", "UC3", "the-sticks", now);
    const b = await yt.planUpload("https://b/2.mp4", "UC3", "the-sticks", now);
    expect(a.toISOString()).toBe("2026-12-08T18:45:00.000Z"); // 19:45 Prague tomorrow
    expect(b.toISOString()).toBe("2026-12-09T18:45:00.000Z");
    // Jarne, 12 Dec: The Black Box Files back to one a day (four a day stayed at 0-1 views), at 18:00 Prague
    const c = await yt.planUpload("https://b/3.mp4", "UC2", "black-box-files", now);
    const d = await yt.planUpload("https://b/4.mp4", "UC2", "black-box-files", now);
    expect(c.toISOString()).toBe("2026-12-08T17:00:00.000Z"); // 18:00 Prague tomorrow
    expect(d.toISOString()).toBe("2026-12-09T17:00:00.000Z");
    // What If: three a day since 21 Dec (12:45, 17:30 and 20:30 Prague)
    const w1 = await yt.planUpload("https://b/w1.mp4", "UC5", "whatif", now);
    const w2 = await yt.planUpload("https://b/w2.mp4", "UC5", "whatif", now);
    const w3 = await yt.planUpload("https://b/w3.mp4", "UC5", "whatif", now);
    expect([w1, w2, w3].map((x) => x.toISOString())).toEqual(["2026-12-08T11:45:00.000Z", "2026-12-08T16:30:00.000Z", "2026-12-08T19:30:00.000Z"]);
    // the same video approved twice keeps its slot
    expect((await yt.planUpload("https://b/1.mp4", "UC3", "the-sticks", now)).toISOString()).toBe(a.toISOString());
  });

  it("an upload planned under the old four-a-day slots moves to the next free day when the channel already had one today", async () => {
    settings.set("youtube.links", { UC2: { title: "The Black Box Files", refresh: seal("r", "test secret"), linkedAt: "x" } });
    const now = new Date();
    settings.set("youtube.planned", [
      { videoUrl: "https://b/earlier.mp4", channelId: "UC2", at: new Date(now.getTime() - 3 * 3600_000).toISOString() },
      { videoUrl: VIDEO, channelId: "UC2", at: new Date(now.getTime() - 60_000).toISOString() },
    ]);
    const uploaded: unknown[] = [];
    const api = { refreshAccess: async () => "a", uploadVideo: async () => { uploaded.push(1); return { id: "x" }; }, setThumbnail: async () => undefined };
    const r = await yt.uploadTask({ videoUrl: VIDEO, channelId: "UC2" }, { log: { info: async () => undefined } } as never, api as never, false);
    expect(uploaded).toHaveLength(0);
    expect(r).toMatchObject({ moved: expect.any(String) });
    const again = queued.at(-1) as [string, string, Record<string, unknown>, { runAfter: Date }];
    expect(again[1]).toBe("youtube_upload");
    expect(again[3].runAfter.getTime()).toBeGreaterThan(now.getTime() + 3600_000);
  });

  it("publishes a waiting clip on clipzss when Jarne clicks Publish", async () => {
    settings.set("youtube.links", { UC9: { title: "clipzss", refresh: seal("r", "test secret"), linkedAt: "x" } });
    const CLIP = "https://brain.example/files/videos/clip0001.mp4";
    await keepVideo({ business: "clipping", title: "gnome", videoUrl: CLIP });
    const { markPosted } = await import("../src/lib/videoPosts.js");
    await markPosted(CLIP, "https://www.youtube.com/watch?v=abcDEF12345");
    const made: string[] = [];
    await yt.publishClip(CLIP, { refreshAccess: async () => "access", setPublic: async (_t: string, id: string) => { made.push(id); } });
    expect(made).toEqual(["abcDEF12345"]);
    await expect(yt.publishClip(VIDEO, { refreshAccess: async () => "a", setPublic: async () => undefined })).rejects.toThrow(/clip/);
  });

  it("links Shorts and the long video of the same episode both ways", async () => {
    settings.set("youtube.links", { UC2: { title: "The Black Box Files", refresh: seal("r", "test secret"), linkedAt: "x" } });
    const { mkdir } = await import("node:fs/promises");
    await mkdir(path.join(dir, "videos"), { recursive: true });
    const LONG = "https://brain.example/files/videos/long0001.mp4";
    const SHORT = "https://brain.example/files/videos/short001.mp4";
    for (const f of ["long0001.mp4", "short001.mp4"]) await writeFile(path.join(dir, "videos", f), Buffer.from("mp4"));
    await keepVideo({ business: "black-box-files", title: "Black Box Files 12: Test (Short, 0:59)", videoUrl: SHORT });
    await setUploadKit(SHORT, { ytTitle: "No engines #shorts", ytDescription: "Glide. Full story on the channel.", ytTags: "x" });
    await keepVideo({ business: "black-box-files", title: "Black Box Files 12: Test (lange video, 9:00)", videoUrl: LONG });
    await setUploadKit(LONG, { ytTitle: "Long", ytDescription: "Long story", ytTags: "x" });
    const sent: { description: string }[] = [];
    const updated: { id: string; description: string }[] = [];
    let n = 0;
    const api = {
      refreshAccess: async () => "access",
      uploadVideo: async (_t: string, r: unknown) => { sent.push((r as { snippet: { description: string } }).snippet); n++; return { id: n === 1 ? "SHORTid0001" : "LONGid00001", privacyStatus: "public" }; },
      setThumbnail: async () => undefined,
      updateSnippet: async (_t: string, id: string, sn: unknown) => { updated.push({ id, description: (sn as { description: string }).description }); },
    };
    const ctx = { log: { info: async () => undefined } } as never;
    await yt.uploadTask({ videoUrl: SHORT, channelId: "UC2" }, ctx, api, false);
    expect(sent[0].description).toBe("Glide. Full story on the channel."); // the long one is not online yet
    await yt.uploadTask({ videoUrl: LONG, channelId: "UC2" }, ctx, api, false);
    expect(updated).toEqual([{ id: "SHORTid0001", description: "Glide. Full story: https://www.youtube.com/watch?v=LONGid00001" }]);
  });

  it("gives Shorts that are already online the link of their long video, once", async () => {
    settings.set("youtube.links", { UC2: { title: "The Black Box Files", refresh: seal("r", "test secret"), linkedAt: "x" } });
    const { markPosted } = await import("../src/lib/videoPosts.js");
    const L = "https://brain.example/files/videos/long0013.mp4", SH = "https://brain.example/files/videos/shrt0013.mp4";
    await keepVideo({ business: "black-box-files", title: "Black Box Files 13: X (lange video, 9:00)", videoUrl: L });
    await keepVideo({ business: "black-box-files", title: "Black Box Files 13: X (Short, 0:59)", videoUrl: SH });
    await setUploadKit(SH, { ytTitle: "Short", ytDescription: "Full story on the channel.", ytTags: "" });
    await markPosted(L, "https://www.youtube.com/watch?v=LONG0000013");
    await markPosted(SH, "https://www.youtube.com/shorts/SHRT0000013");
    const done: string[] = [];
    const api = { refreshAccess: async () => "a", updateSnippet: async (_t: string, id: string, sn: unknown) => { done.push(`${id}|${(sn as { description: string }).description}`); } };
    await yt.linkShortsTask({}, { log: { info: async () => undefined } } as never, api);
    await yt.linkShortsTask({}, { log: { info: async () => undefined } } as never, api);
    expect(done.filter((x) => x.startsWith("SHRT0000013"))).toEqual(["SHRT0000013|Full story: https://www.youtube.com/watch?v=LONG0000013"]);
  });

  it("brings a video that is already online up to date with its kit: title, description, tags and thumbnail", async () => {
    settings.set("youtube.links", { UC2: { title: "The Black Box Files", refresh: seal("r", "test secret"), linkedAt: "x" } });
    const { markPosted } = await import("../src/lib/videoPosts.js");
    const { mkdir } = await import("node:fs/promises");
    await mkdir(path.join(dir, "videos"), { recursive: true });
    await writeFile(path.join(dir, "videos", "thmb0001.jpg"), Buffer.from("jpg"));
    await setUploadKit(VIDEO, { ytDescription: "New\n\nChapters\n0:00 Intro", thumbUrl: "https://brain.example/files/videos/thmb0001.jpg" });
    await markPosted(VIDEO, "https://www.youtube.com/watch?v=ONLINE00001");
    const calls: string[] = [];
    await yt.refreshOnline(VIDEO, { refreshAccess: async () => "a", updateSnippet: async (_t: string, id: string, sn: unknown) => { calls.push(`snippet ${id} ${(sn as { description: string }).description.split("\n")[0]}`); }, setThumbnail: async (_t: string, id: string) => { calls.push(`thumb ${id}`); } });
    expect(calls).toEqual(["snippet ONLINE00001 New", "thumb ONLINE00001"]);
  });

  // 8 Dec (blueprint rule 6, go global): every upload also carries its title and description in 5 languages.
  it("sends the title and description in five more languages, and still uploads when translating fails", async () => {
    settings.set("youtube.links", { UC2: { title: "The Black Box Files", refresh: seal("r", "test secret"), linkedAt: "x" } });
    const { mkdir } = await import("node:fs/promises");
    await mkdir(path.join(dir, "videos"), { recursive: true });
    await writeFile(path.join(dir, "videos", "abcd1234.mp4"), Buffer.from("fake mp4"));
    const sent: { localizations?: Record<string, { title: string }> }[] = [];
    const base = { refreshAccess: async () => "access", setThumbnail: async () => undefined,
      uploadVideo: async (_t: string, r: unknown) => { sent.push(r as never); return { id: "vidL", privacyStatus: "public" }; } };
    const loc = { es: { title: "Cuatro motores", description: "d" }, pt: { title: "Quatro", description: "d" }, de: { title: "Vier", description: "d" }, fr: { title: "Quatre", description: "d" }, hi: { title: "चार", description: "d" } };
    const forBusiness: unknown[] = [];
    await yt.uploadTask({ videoUrl: VIDEO, channelId: "UC2" }, { log: { info: async () => undefined } } as never, { ...base, translate: async (_t: string, _d: string, business?: string) => { forBusiness.push(business); return loc; } }, false);
    // The translation's cost is counted for the video's own business (13 Dec), not for the company-wide marketing agent.
    expect(forBusiness).toEqual(["black-box-files"]);
    expect(Object.keys(sent[0].localizations ?? {})).toEqual(["es", "pt", "de", "fr", "hi"]);
    expect(sent[0].localizations?.es.title).toBe("Cuatro motores");
    const V2 = "https://brain.example/files/videos/abcd5678.mp4";
    await writeFile(path.join(dir, "videos", "abcd5678.mp4"), Buffer.from("fake mp4"));
    await keepVideo({ business: "black-box-files", title: "BA9 again", videoUrl: V2 });
    await setUploadKit(V2, { ytTitle: "Again", ytDescription: "d", ytTags: "" });
    await yt.uploadTask({ videoUrl: V2, channelId: "UC2" }, { log: { info: async () => undefined } } as never, { ...base, translate: async () => { throw new Error("budget"); } }, false);
    expect(sent[1].localizations).toBeUndefined();
  });

  it("does nothing in dry run", async () => {
    settings.set("youtube.links", { UC2: { title: "The Black Box Files", refresh: seal("r", "test secret"), linkedAt: "x" } });
    const api = { refreshAccess: vi.fn(), uploadVideo: vi.fn(), setThumbnail: vi.fn() };
    const r = await yt.uploadTask({ videoUrl: VIDEO, channelId: "UC2" }, { log: { info: async () => undefined } } as never, api as never, true);
    expect(r).toMatchObject({ skipped: expect.any(String) });
    expect(api.uploadVideo).not.toHaveBeenCalled();
  });
});

describe("replace a library video's file (12 Dec)", () => {
  const NEW = "https://brain.example/files/videos/abcd5678.mp4";
  it("swaps the file and keeps the YouTube kit", async () => {
    open.approval = 0; open.task = 0;
    expect(await yt.replaceLibraryFile(VIDEO, NEW)).toBe(true);
    expect((await videoLibrary()).find((v) => v.videoUrl === NEW)).toMatchObject({ title: "BA9", ytTitle: "All Four Engines Stopped", ytTags: "ba9, 747" });
  });
  it("refuses while an approval, a queued job or an upload slot still points at the old file", async () => {
    open.approval = 1;
    await expect(yt.replaceLibraryFile(VIDEO, NEW)).rejects.toThrow(/goedkeuring/);
    open.approval = 0; open.task = 1;
    await expect(yt.replaceLibraryFile(VIDEO, NEW)).rejects.toThrow(/taak/);
    open.task = 0;
    settings.set("youtube.planned", [{ videoUrl: VIDEO, channelId: "UC2", at: new Date().toISOString() }]);
    await expect(yt.replaceLibraryFile(VIDEO, NEW)).rejects.toThrow(/upload-moment/);
    expect((await videoLibrary()).some((v) => v.videoUrl === VIDEO)).toBe(true);
  });
});
