// Clipping (6 Dec): the Brain fetches a campaign's own footage (Google Drive, Dropbox) and the speech model, only from a
// short list of hosts, and Drive links become direct downloads.
import { describe, expect, it } from "vitest";
import { allowedSource, directUrl, downloadError, fetchSource, parseDriveFolder, streamArgs, twitchVod, videoSource } from "../src/lib/clipSource.js";

describe("campaign footage", () => {
  it("only fetches from the allowed hosts", () => {
    expect(allowedSource("https://drive.google.com/file/d/abc/view")).toBe(true);
    expect(allowedSource("https://www.dropbox.com/s/x/a.mp4?dl=0")).toBe(true);
    expect(allowedSource("https://huggingface.co/Systran/faster-whisper-base/resolve/main/model.bin")).toBe(true);
    expect(allowedSource("https://evil.example/drive.google.com")).toBe(false);
    expect(allowedSource("http://drive.google.com/file/d/abc/view")).toBe(false);
    expect(allowedSource("https://169.254.169.254/latest")).toBe(false);
  });

  it("turns a Drive or Dropbox share link into a direct download", () => {
    expect(directUrl("https://drive.google.com/file/d/1glTrGbI_bcBmnQ1nrG937jTjr_9hycmW/view?usp=drive_link"))
      .toBe("https://drive.usercontent.google.com/download?id=1glTrGbI_bcBmnQ1nrG937jTjr_9hycmW&export=download&confirm=t");
    expect(directUrl("https://drive.google.com/open?id=XYZ")).toBe("https://drive.usercontent.google.com/download?id=XYZ&export=download&confirm=t");
    expect(directUrl("https://www.dropbox.com/s/x/a.mp4?dl=0")).toBe("https://www.dropbox.com/s/x/a.mp4?dl=1");
    expect(directUrl("https://huggingface.co/a/b/resolve/main/c.bin")).toBe("https://huggingface.co/a/b/resolve/main/c.bin");
  });

  it("lists the files of a shared Drive folder", () => {
    const html = '<div class="flip-entry" id="entry-AAA111"><a href="https://drive.google.com/file/d/AAA111/view?usp=drive_web"><div class="flip-entry-title">YouTube watermark.png</div></a></div>'
      + '<div class="flip-entry" id="entry-BBB222"><a href="https://drive.google.com/file/d/BBB222/view"><div class="flip-entry-title">TikTok watermark.png</div></a></div>';
    expect(parseDriveFolder(html)).toEqual([{ id: "AAA111", name: "YouTube watermark.png" }, { id: "BBB222", name: "TikTok watermark.png" }]);
    const sub = '<div class="flip-entry"><a href="https://drive.google.com/drive/folders/1QWW" target="_blank"><div class="flip-entry-visual"></div><div class="flip-entry-title">B-roll</div></a></div>';
    expect(parseDriveFolder(sub)).toEqual([{ id: "1QWW", name: "B-roll", folder: true }]);
  });
});

describe("twitch streams", () => {
  it("knows a Twitch VOD link", () => {
    expect(twitchVod("https://www.twitch.tv/videos/2951415949")).toBe("2951415949");
    expect(twitchVod("https://twitch.tv/videos/2951415949?t=1h2m")).toBe("2951415949");
    expect(twitchVod("https://www.twitch.tv/lacy")).toBeNull();
    expect(twitchVod("https://evil.example/videos/123")).toBeNull();
  });
  it("downloads only the campaign's part of the stream, at 720p at most", () => {
    const a = streamArgs("https://www.twitch.tv/videos/2951415949", 2860, 6460, "/data/clips/x.mp4");
    expect(a).toContain("--download-sections");
    expect(a[a.indexOf("--download-sections") + 1]).toBe("*2860-6460");
    expect(a.join(" ")).toContain("height<=720");
    expect(a.slice(-3)).toEqual(["-o", "/data/clips/x.mp4", "https://www.twitch.tv/videos/2951415949"]);
  });
});

describe("video sources", () => {
  it("accepts Twitch VODs and YouTube videos, as one clean link", () => {
    expect(videoSource("https://www.twitch.tv/videos/2951415949?t=1h")).toBe("https://www.twitch.tv/videos/2951415949");
    expect(videoSource("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=30")).toBe("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    expect(videoSource("https://youtu.be/dQw4w9WgXcQ")).toBe("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    expect(videoSource("https://www.youtube.com/live/dQw4w9WgXcQ")).toBe("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    expect(videoSource("https://www.youtube.com/@FoltynGaming3/videos")).toBeNull();
    expect(videoSource("https://evil.example/watch?v=dQw4w9WgXcQ")).toBeNull();
  });
});

describe("failed downloads", () => {
  it("are remembered, so the clip maker stops waiting at once (Drive: quota exceeded)", async () => {
    const page = async () => new Response("<html>Quota exceeded</html>", { headers: { "content-type": "text/html" } });
    const name = `quota-test-${Date.now()}.mp4`;
    const r = await fetchSource("https://drive.google.com/file/d/abc/view", name, page as unknown as typeof fetch);
    expect(r.status).toBe("downloading");
    for (let i = 0; i < 50 && !downloadError(r.file); i++) await new Promise((ok) => setTimeout(ok, 10));
    expect(downloadError(r.file)).toMatch(/webpagina|quota/i);
  });
});
