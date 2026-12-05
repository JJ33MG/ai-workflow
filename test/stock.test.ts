// Jarne, 5 Dec: RoamGem videos in the style of the "Alps Roadtrip" example need real footage. Pexels gives no new keys,
// so the Brain fetches free Pixabay clips with its own key (PIXABAY_API_KEY in Railway) and serves them to the video kit.
import { describe, expect, it } from "vitest";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pickRendition, fetchStock } from "../src/lib/stock.js";

const hit = (id: number, large: number, medium: number) => ({
  id, duration: 12, tags: "mountain, road", pageURL: `https://pixabay.com/videos/x-${id}/`, user: "someone",
  videos: {
    large: { url: large ? `https://cdn.pixabay.com/${id}/large.mp4` : "", width: large, height: large ? 1080 : 0, size: 9 },
    medium: { url: `https://cdn.pixabay.com/${id}/medium.mp4`, width: medium, height: 720, size: 5 },
  },
});

describe("stock footage", () => {
  it("takes the 1920 version when there is one, else the next size down", () => {
    expect(pickRendition(hit(1, 1920, 1280))?.url).toMatch(/large/);
    expect(pickRendition(hit(2, 0, 1280))?.url).toMatch(/medium/);
  });

  it("searches Pixabay with the key, downloads the clips once, and says where they came from", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "stock-"));
    const calls: string[] = [];
    const fake = (async (url: string) => {
      calls.push(url);
      if (url.startsWith("https://pixabay.com/api/videos/")) return new Response(JSON.stringify({ hits: [hit(7, 1920, 1280), hit(8, 0, 1280)] }));
      return new Response(new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112]));
    }) as typeof fetch;
    const r = await fetchStock("dolomites road", 2, { key: "K", dir, publicUrl: "https://brain.example", fetchImpl: fake });
    expect(calls[0]).toContain("key=K");
    expect(calls[0]).toContain("q=dolomites+road");
    expect(r.map((c) => c.url)).toEqual(["https://brain.example/files/stock/pixabay-7.mp4", "https://brain.example/files/stock/pixabay-8.mp4"]);
    expect(r[0]).toMatchObject({ source: "https://pixabay.com/videos/x-7/", license: "Pixabay Content License" });
    expect((await readFile(path.join(dir, "pixabay-7.mp4"))).length).toBe(8);
    calls.length = 0;
    await fetchStock("dolomites road", 2, { key: "K", dir, publicUrl: "https://brain.example", fetchImpl: fake });
    expect(calls.filter((u) => u.includes("cdn.pixabay.com"))).toEqual([]); // already on disk
  });

  it("refuses without a key", async () => {
    await expect(fetchStock("x", 1, { key: "", dir: "/tmp", publicUrl: "x" })).rejects.toThrow(/PIXABAY_API_KEY/);
  });
});

import { parseMixkit } from "../src/lib/stock.js";
describe("music from Mixkit", () => {
  it("finds the tracks and their mp3 files on a Mixkit tag page", () => {
    const html = `<div data-test-id="music"><h2 class="item-grid-card__title">Sun and Hope</h2>
      <div data-audio-player-preview-url-value="https://assets.mixkit.co/music/123/123.mp3"></div></div>
      <h2 class="item-grid-card__title">Road Trip</h2><div data-audio-player-preview-url-value="https://assets.mixkit.co/music/456/456.mp3"></div>
      <a href="https://evil.example/x.mp3">x</a>`;
    expect(parseMixkit(html)).toEqual([
      { id: "123", title: "Sun and Hope", mp3: "https://assets.mixkit.co/music/123/123.mp3" },
      { id: "456", title: "Road Trip", mp3: "https://assets.mixkit.co/music/456/456.mp3" },
    ]);
  });
});
