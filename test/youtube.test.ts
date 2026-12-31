// Jarne, 1 Dec: the Brain puts finished videos on YouTube itself, but only after his Approve on Telegram.
import { describe, expect, it } from "vitest";
import { openSealed, seal } from "../src/lib/seal.js";
import { YT_SCOPES, authUrl, businessForChannel, channelFor, episodeKey, fullStoryLink, videoResource } from "../src/lib/youtube.js";
import { setPublic, uploadCaptions, uploadVideo } from "../src/integrations/youtube.js";
import { withLocalizations } from "../src/lib/youtube.js";

describe("seal: tokens are stored encrypted", () => {
  it("round-trips with the key and refuses without it", () => {
    const s = seal("1//refresh-token", "a long secret phrase");
    expect(JSON.stringify(s)).not.toContain("refresh-token");
    expect(openSealed(s, "a long secret phrase")).toBe("1//refresh-token");
    expect(() => openSealed(s, "wrong")).toThrow();
  });
});

describe("youtube: linking and what is sent", () => {
  it("asks for upload and channel access, offline, and always the consent screen (so a refresh token comes back)", () => {
    const u = new URL(authUrl("cid.apps.googleusercontent.com", "https://brain.example/api/youtube/callback", "st4te"));
    expect(u.origin + u.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(u.searchParams.get("scope")).toBe(YT_SCOPES.join(" "));
    expect(YT_SCOPES).toContain("https://www.googleapis.com/auth/youtube.force-ssl"); // captions need it
    expect(YT_SCOPES).toContain("https://www.googleapis.com/auth/yt-analytics.readonly"); // watch time per video (7 Dec)
    expect(u.searchParams.get("access_type")).toBe("offline");
    expect(u.searchParams.get("prompt")).toBe("consent select_account");
    expect(u.searchParams.get("state")).toBe("st4te");
  });
  it("sends the kit's title, description and tags, not for kids, in the right category", () => {
    const r = videoResource({ business: "black-box-files", ytTitle: "Air Transat 236", ytDescription: "Sources: GPIAA", ytTags: "aviation, a330, glide" });
    expect(r).toEqual({
      snippet: { title: "Air Transat 236", description: "Sources: GPIAA", tags: ["aviation", "a330", "glide"], categoryId: "27", defaultLanguage: "en", defaultAudioLanguage: "en" },
      status: { privacyStatus: "public", selfDeclaredMadeForKids: false, embeddable: true },
    });
    expect(videoResource({ business: "the-sticks", ytTitle: "x", ytDescription: "", ytTags: "" }).snippet.categoryId).toBe("1");
    // clipzss (7 Dec): Content Rewards takes a clip only within 30 minutes of going live, so clips go up private and
    // become public when Jarne clicks Publish, right before he submits it.
    expect(videoResource({ business: "clipping", ytTitle: "x", ytDescription: "", ytTags: "" }).status.privacyStatus).toBe("private");
    expect(videoResource({ business: "the-sticks", ytTitle: "x".repeat(150), ytDescription: "", ytTags: "" }).snippet.title).toHaveLength(100);
  });
  it("finds the linked channel for a business by its name", () => {
    const links = { UC1: { title: "The Sticks", refresh: {} }, UC2: { title: "The Black Box Files", refresh: {} } };
    expect(channelFor("the-sticks", links)).toBe("UC1");
    expect(channelFor("black-box-files", links)).toBe("UC2");
    // 29 Dec: renamed to History's Bad Endings; both names stay ours
    expect(channelFor("black-box-files", { UC2: { title: "History's Bad Endings" } })).toBe("UC2");
    expect(businessForChannel("History’s Bad Endings")).toBe("black-box-files");
    // 8 Dec: the fifth channel, What If (any name with "what if" in it), Science & Technology
    expect(channelFor("whatif", { UC5: { title: "What If Lab" } })).toBe("UC5");
    expect(businessForChannel("What If Lab")).toBe("whatif");
    expect(videoResource({ business: "whatif", ytTitle: "x", ytDescription: "", ytTags: "" }).snippet.categoryId).toBe("28");
    expect(channelFor("routify", links)).toBeNull();
  });
});

describe("youtube: the resumable upload", () => {
  it("starts a session with the metadata, then sends the bytes to the session address", async () => {
    const calls: { url: string; method: string; headers: Record<string, string>; body?: unknown }[] = [];
    const f = (async (url: string, init: RequestInit) => {
      calls.push({ url, method: String(init.method), headers: init.headers as Record<string, string>, body: init.body });
      if (calls.length === 1) return new Response("", { status: 200, headers: { location: "https://upload.example/session/1" } });
      return new Response(JSON.stringify({ id: "vid123", status: { privacyStatus: "private", uploadStatus: "uploaded" } }), { status: 200 });
    }) as unknown as typeof fetch;
    const r = await uploadVideo("tok", { snippet: { title: "t" } }, Buffer.from("mp4bytes"), f);
    expect(r).toEqual({ id: "vid123", privacyStatus: "private" });
    expect(calls[0].url).toContain("uploadType=resumable");
    expect(calls[0].headers.authorization).toBe("Bearer tok");
    expect(JSON.parse(String(calls[0].body))).toEqual({ snippet: { title: "t" } });
    expect(calls[1]).toMatchObject({ url: "https://upload.example/session/1", method: "PUT" });
  });
  // 31 Dec: a film of 22 minutes is hundreds of MB; it goes in pieces and never twice.
  it("sends a long film in pieces, goes on where YouTube stopped after a broken connection, in one session", async () => {
    const film = Buffer.from("0123456789"), got = Buffer.alloc(10), ranges: string[] = [];
    let sessions = 0, had = 0, broke = false;
    const f = (async (url: string, init: RequestInit) => {
      if (init.method === "POST") { sessions++; return new Response("", { status: 200, headers: { location: "https://upload.example/s" } }); }
      const range = (init.headers as Record<string, string>)["content-range"];
      ranges.push(range);
      const m = /^bytes (\d+)-(\d+)\/10$/.exec(range);
      if (m) {
        expect(Number(m[1])).toBe(had);
        const b = Buffer.from(init.body as Uint8Array);
        if (had === 4 && !broke) { broke = true; b.subarray(0, 2).copy(got, 4); had = 6; throw new Error("reset"); }
        b.copy(got, had); had += b.length;
      }
      if (had === 10) return new Response(JSON.stringify({ id: "long1", status: { privacyStatus: "public" } }), { status: 200 });
      return new Response(null, { status: 308, headers: { range: `bytes=0-${had - 1}` } });
    }) as unknown as typeof fetch;
    const r = await uploadVideo("tok", {}, { length: 10, read: async (a, b) => film.subarray(a, b) }, f, 4, 0);
    expect(r).toEqual({ id: "long1", privacyStatus: "public" });
    expect(got.toString()).toBe("0123456789");
    expect(ranges).toEqual(["bytes 0-3/10", "bytes 4-7/10", "bytes */10", "bytes 6-9/10"]);
    expect(sessions).toBe(1);
  });
  it("gives up after five breaks, and passes on YouTube's refusal", async () => {
    const open = new Response("", { status: 200, headers: { location: "https://upload.example/s" } });
    const down = (async (_u: string, i: RequestInit) => (i.method === "POST" ? open : new Response("", { status: 503 }))) as unknown as typeof fetch;
    await expect(uploadVideo("tok", {}, Buffer.alloc(10), down, 4, 0)).rejects.toThrow(/5 keer/);
    const no = (async (_u: string, i: RequestInit) => (i.method === "POST" ? open : new Response(JSON.stringify({ error: { message: "quota" } }), { status: 403 }))) as unknown as typeof fetch;
    await expect(uploadVideo("tok", {}, Buffer.alloc(10), no, 4, 0)).rejects.toThrow(/403.*quota/);
  });
});

describe("youtube: captions", () => {
  it("sends the captions as English, with the video id, in one multipart request", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fake = (async (url: string, init: RequestInit) => { calls.push({ url, init }); return new Response(JSON.stringify({ id: "cap1" }), { status: 200 }); }) as unknown as typeof fetch;
    await uploadCaptions("tok", "vid9", "1\n00:00:00,000 --> 00:00:01,000\nHi\n\n", fake);
    expect(calls[0].url).toBe("https://www.googleapis.com/upload/youtube/v3/captions?part=snippet&uploadType=multipart");
    const body = String(calls[0].init.body);
    expect(body).toContain('"videoId":"vid9"');
    expect(body).toContain('"language":"en"');
    expect(body).toContain("00:00:00,000 --> 00:00:01,000");
    expect((calls[0].init.headers as Record<string, string>)["content-type"]).toMatch(/^multipart\/related; boundary=/);
  });
  it("says to link again when the old link lacks the caption permission", async () => {
    const fake = (async () => new Response(JSON.stringify({ error: { message: "Request had insufficient authentication scopes." } }), { status: 403 })) as unknown as typeof fetch;
    await expect(uploadCaptions("tok", "vid9", "x", fake)).rejects.toThrow(/opnieuw/);
  });
  it("makes a private video public (clips, 7 Dec)", async () => {
    const calls: { url: string; method?: string; body?: string }[] = [];
    const f = (async (url: string, init?: { method?: string; body?: string }) => { calls.push({ url, method: init?.method, body: init?.body }); return new Response(JSON.stringify({ id: "v1", status: { privacyStatus: "public" } })); }) as unknown as typeof fetch;
    await setPublic("tok", "v1", f);
    expect(calls[0].url).toBe("https://www.googleapis.com/youtube/v3/videos?part=status");
    expect(calls[0].method).toBe("PUT");
    expect(JSON.parse(calls[0].body!)).toEqual({ id: "v1", status: { privacyStatus: "public", selfDeclaredMadeForKids: false, embeddable: true } });
  });
  // 7 Dec: the Shorts get the views; their description points to the long video with its real link.
  it("puts the long video's link in a Short's description", () => {
    expect(fullStoryLink("Both engines gone. Full story on the channel.\n\nSource: SHK", "https://youtu.be/x"))
      .toBe("Both engines gone. Full story: https://youtu.be/x\n\nSource: SHK");
    expect(fullStoryLink("No link line here.", "https://youtu.be/x")).toBe("Full story: https://youtu.be/x\n\nNo link line here.");
    expect(fullStoryLink("Full story: https://youtu.be/x\n\nNo link line here.", "https://youtu.be/x")).toBe("Full story: https://youtu.be/x\n\nNo link line here.");
    expect(episodeKey("Black Box Files 10: SAS 751 (Short 2, 1:03)")).toBe("Black Box Files 10:");
    expect(episodeKey("The Sticks S1E7: Finn Says It")).toBeNull();
  });
  it("adds translations as YouTube localizations and asks for that part on upload (8 Dec)", async () => {
    const r = withLocalizations(videoResource({ business: "the-sticks", ytTitle: "t", ytDescription: "d", ytTags: "" }), { es: { title: "x".repeat(150), description: "y" } });
    expect(r.localizations.es.title).toHaveLength(100);
    const urls: string[] = [];
    const f = (async (url: string) => { urls.push(url); return urls.length === 1 ? new Response("", { headers: { location: "https://up/x" } }) : new Response(JSON.stringify({ id: "v", status: { privacyStatus: "public" } })); }) as unknown as typeof fetch;
    await uploadVideo("tok", r, Buffer.from("m"), f);
    expect(urls[0]).toContain("part=snippet,status,localizations");
  });
});

describe("uploadOrder (21 Dec: upload what we have, oldest episode first, the long video before its Shorts)", async () => {
  const { uploadOrder } = await import("../src/lib/youtube.js");
  it("puts episodes oldest first and each long video before its Shorts; other videos by age", () => {
    const v = (title: string, savedAt: string) => ({ title, savedAt });
    const list = [
      v("Black Box Files 15: Air Canada 759 (Short, 1:44)", "2026-12-10T02:01:00Z"),
      v("Black Box Files 15: Air Canada 759 (lange video, 10:01)", "2026-12-10T02:01:00Z"),
      v("Black Box Files 13: British Airways 2276 (Short, 1:19)", "2026-12-14T05:45:00Z"),  // remastered later
      v("Black Box Files 13: British Airways 2276 (lange video, 9:47)", "2026-12-09T01:30:00Z"),
      v("What If 2", "2026-12-12T00:00:00Z"),
      v("What If 1", "2026-12-11T00:00:00Z"),
    ];
    expect(uploadOrder(list).map((x) => x.title)).toEqual([
      "Black Box Files 13: British Airways 2276 (lange video, 9:47)",
      "Black Box Files 13: British Airways 2276 (Short, 1:19)",
      "Black Box Files 15: Air Canada 759 (lange video, 10:01)",
      "Black Box Files 15: Air Canada 759 (Short, 1:44)",
      "What If 1",
      "What If 2",
    ]);
  });
});
