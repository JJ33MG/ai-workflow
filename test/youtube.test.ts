// Jarne, 1 Dec: the Brain puts finished videos on YouTube itself, but only after his Approve on Telegram.
import { describe, expect, it } from "vitest";
import { openSealed, seal } from "../src/lib/seal.js";
import { YT_SCOPES, authUrl, channelFor, videoResource } from "../src/lib/youtube.js";
import { uploadVideo } from "../src/integrations/youtube.js";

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
    expect(u.searchParams.get("access_type")).toBe("offline");
    expect(u.searchParams.get("prompt")).toBe("consent select_account");
    expect(u.searchParams.get("state")).toBe("st4te");
  });
  it("sends the kit's title, description and tags, not for kids, in the right category", () => {
    const r = videoResource({ business: "black-box-files", ytTitle: "Air Transat 236", ytDescription: "Sources: GPIAA", ytTags: "aviation, a330, glide" });
    expect(r).toEqual({
      snippet: { title: "Air Transat 236", description: "Sources: GPIAA", tags: ["aviation", "a330", "glide"], categoryId: "28", defaultLanguage: "en", defaultAudioLanguage: "en" },
      status: { privacyStatus: "public", selfDeclaredMadeForKids: false, embeddable: true },
    });
    expect(videoResource({ business: "the-sticks", ytTitle: "x", ytDescription: "", ytTags: "" }).snippet.categoryId).toBe("1");
    expect(videoResource({ business: "the-sticks", ytTitle: "x".repeat(150), ytDescription: "", ytTags: "" }).snippet.title).toHaveLength(100);
  });
  it("finds the linked channel for a business by its name", () => {
    const links = { UC1: { title: "The Sticks", refresh: {} }, UC2: { title: "The Black Box Files", refresh: {} } };
    expect(channelFor("the-sticks", links)).toBe("UC1");
    expect(channelFor("black-box-files", links)).toBe("UC2");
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
});
