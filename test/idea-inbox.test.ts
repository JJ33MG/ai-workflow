// "Stuur het naar het lab" (Jarne, 22 Dec), the pure parts: which Telegram messages go to the lab, robots.txt, the
// official oEmbed endpoints, page text, frame moments, the prompt and the 3-line reply; reading a link over a fake
// network (robots.txt respected, Instagram never fetched); and real frames from a small local test video (ffmpeg).
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  TG_MAX_DOWNLOAD, extractUrl, frameTimes, inboxPrompt, isNoFetch, labRoute, oembedFor, pageText, parseOembed, robotsAllows, verdictReply,
} from "../src/lib/ideaInbox.js";

describe("Telegram routing to the lab", () => {
  it("videos (also video notes and video files) go to the lab; too big for the bot is flagged", () => {
    expect(labRoute({ video: { file_id: "v1", file_size: 5_000_000, mime_type: "video/mp4" }, caption: "kijk dit" })).toEqual({ kind: "video", fileId: "v1", name: "video.mp4", mime: "video/mp4", size: 5_000_000, note: "kijk dit", tooBig: false });
    expect(labRoute({ video_note: { file_id: "n1" } })).toMatchObject({ kind: "video", fileId: "n1" });
    expect(labRoute({ document: { file_id: "d1", mime_type: "video/quicktime", file_name: "clip.mov" } })).toMatchObject({ kind: "video", name: "clip.mov" });
    expect(labRoute({ video: { file_id: "big", file_size: TG_MAX_DOWNLOAD + 1 } })).toMatchObject({ tooBig: true });
  });

  it("a text with a link goes to the lab; commands, photos, PDFs and plain chat do not", () => {
    expect(labRoute({ text: "Is dit iets? https://www.tiktok.com/@a/video/123?is_from_webapp=1." })).toEqual({ kind: "link", url: "https://www.tiktok.com/@a/video/123?is_from_webapp=1", note: "Is dit iets?" });
    expect(labRoute({ text: "/idee https://x.com" })).toBeNull();
    expect(labRoute({ text: "hallo" })).toBeNull();
    expect(labRoute({ photo: [{}], caption: "https://a.com" })).toBeNull();
    expect(labRoute({ document: { file_id: "p", mime_type: "application/pdf" } })).toBeNull();
    expect(labRoute(undefined)).toBeNull();
    expect(extractUrl("zie (https://a.com/b)")).toBe("https://a.com/b");
  });
});

describe("reading links politely", () => {
  it("robots.txt: our group or *, longest rule wins, Allow wins a tie, wildcards", () => {
    const txt = "User-agent: *\nDisallow: /private\nAllow: /private/ok\nDisallow: /*.pdf$\n\nUser-agent: GPTBot\nDisallow: /";
    expect(robotsAllows(txt, "/blog/post")).toBe(true);
    expect(robotsAllows(txt, "/private/x")).toBe(false);
    expect(robotsAllows(txt, "/private/ok/1")).toBe(true);
    expect(robotsAllows(txt, "/a/file.pdf")).toBe(false);
    expect(robotsAllows("User-agent: brain-idea-lab\nDisallow: /\n\nUser-agent: *\nAllow: /", "/x")).toBe(false);
    expect(robotsAllows("", "/x")).toBe(true);
    expect(robotsAllows("User-agent: *\nDisallow:", "/x")).toBe(true);
  });

  it("official oEmbed for TikTok, YouTube and Vimeo; Instagram and Facebook are never fetched", () => {
    expect(oembedFor("https://www.tiktok.com/@a/video/1")?.url).toBe("https://www.tiktok.com/oembed?url=https%3A%2F%2Fwww.tiktok.com%2F%40a%2Fvideo%2F1");
    expect(oembedFor("https://youtu.be/abc")?.provider).toBe("YouTube");
    expect(oembedFor("https://example.com")).toBeNull();
    expect(isNoFetch("https://www.instagram.com/reel/xyz/")).toBe(true);
    expect(isNoFetch("https://example.com")).toBe(false);
    expect(parseOembed({ title: "Side hustle", author_name: "@a", thumbnail_url: "https://p.tiktokcdn.com/t.jpg" })).toEqual({ title: "Side hustle", author: "@a", thumbnail: "https://p.tiktokcdn.com/t.jpg" });
    expect(parseOembed({})).toBeNull();
  });

  it("page text: og title and description, scripts dropped", () => {
    const p = pageText(`<html><head><title>T</title><meta property="og:title" content="Big &amp; bold"><meta name="description" content="We sell exhibits"><meta property="og:image" content="https://a.com/i.png"></head>
      <body><script>var x = "secret";</script><h1>Hello</h1><p>Lawyers pay $900 per exhibit.</p></body></html>`);
    expect(p).toMatchObject({ title: "Big & bold", description: "We sell exhibits", image: "https://a.com/i.png" });
    expect(p.text).toContain("Lawyers pay $900 per exhibit.");
    expect(p.text).not.toContain("secret");
  });
});

describe("the analysis text", () => {
  it("frame moments spread evenly, never more than the video allows", () => {
    expect(frameTimes(24)).toEqual([1, 3, 5, 7, 9, 11, 13, 15, 17, 19, 21, 23]);
    expect(frameTimes(1)).toEqual([0.25, 0.75]);
    expect(frameTimes(0)).toEqual([0]);
  });

  it("the prompt says what was seen and what not; the reply is 3 lines and the link", () => {
    const p = inboxPrompt({ kind: "video", note: "werkt dit?", frames: 12, duration: 31, transcript: null, transcriptNote: "geen lokaal spraakmodel" });
    expect(p).toContain("12 frames");
    expect(p).toContain("No transcript: geen lokaal spraakmodel");
    expect(p).toContain('His note: "werkt dit?"');
    const r = verdictReply({ title: "AI-avatar UGC-advertenties", verdict: "adapt", why: "Consumenten, maar de techniek past bij letselkantoren.", businessModel: "Merken betalen $50 per video",
      claims: [{ claim: "$30k per maand", verifiable: false, why: "screenshot" }, { claim: "werkt op TikTok", verifiable: true, why: "zichtbaar" }] }, "https://brain/dashboard/#ideas?inbox=1");
    const lines = r.split("\n");
    expect(lines).toHaveLength(4);
    expect(lines[0]).toBe("🧪 🔁 Aanpassen: AI-avatar UGC-advertenties");
    expect(lines[1]).toContain("(1 claim niet te checken)");
    expect(lines[3]).toBe("https://brain/dashboard/#ideas?inbox=1");
  });
});

describe("video frames (local ffmpeg, no network)", () => {
  it("takes about 12 PNG frames and sees whether there is sound", async () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "inbox-"));
    try {
      const file = path.join(dir, "t.mp4");
      execFileSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "testsrc=size=320x240:rate=10:duration=6", "-f", "lavfi", "-i", "sine=frequency=440:duration=6", "-shortest", "-pix_fmt", "yuv420p", file]);
      const { extractFrames } = await import("../src/lib/videoFrames.js");
      const r = await extractFrames(file);
      expect(r.frames).toHaveLength(12);
      expect(r.frames[0].subarray(1, 4).toString()).toBe("PNG");
      expect(r.audio).toBe(true);
      expect(r.duration).toBeCloseTo(6, 0);
      await expect(extractFrames(path.join(dir, "missing.mp4"))).rejects.toThrow();
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }, 60_000);
});
