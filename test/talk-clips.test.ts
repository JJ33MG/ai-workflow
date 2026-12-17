// Jarne, 8 Dec: clips from podcasts and talks. The Brain writes down what is said (speech to text on the server), picks
// a self-contained moment from the words, and burns the words in as captions.
import { describe, expect, it } from "vitest";
import { srtFor, talkWindows } from "../src/lib/clipping.js";

const segs = [
  { start: 0, end: 6, text: "Welcome back to the show." },
  { start: 6, end: 14, text: "So the first company I sold, I sold for nothing." },
  { start: 14, end: 25, text: "And that taught me the one thing about pricing nobody tells you." },
  { start: 25, end: 38, text: "You never price for the customer you have, you price for the one you want." },
  { start: 38, end: 47, text: "Anyway, let's take a break." },
  { start: 47, end: 70, text: "We're back, and today's guest built a billion dollar app." },
];

describe("talk clips", () => {
  it("windows of whole sentences between the minimum and maximum length, never over a used part", () => {
    const w = talkWindows(segs, [], { min: 20, max: 40 });
    expect(w.length).toBeGreaterThan(0);
    for (const x of w) {
      expect(x.end - x.start).toBeGreaterThanOrEqual(20);
      expect(x.end - x.start).toBeLessThanOrEqual(40);
      expect(segs.some((s) => s.start === x.start)).toBe(true); // starts at the start of a sentence
    }
    expect(talkWindows(segs, [[0, 47]], { min: 20, max: 40 }).map((x) => x.start)).toEqual([47]); // only after the used part
    expect(w[0].text).toContain("sold");
  });

  it("captions for the window, timed from its start", () => {
    const srt = srtFor(segs, { start: 6, end: 38 });
    expect(srt).toContain("1\n00:00:00,000 --> 00:00:08,000\nSo the first company I sold, I sold for nothing.");
    expect(srt).toContain("3\n00:00:19,000 --> 00:00:32,000\n");
    expect(srt).not.toContain("Welcome");
  });
  it("splits long sentences into short caption pieces (at most N words), timed by length, when asked", () => {
    const srt = srtFor(segs, { start: 6, end: 14 }, 5);
    const blocks = srt.trim().split(/\n\n/);
    expect(blocks.length).toBe(2);
    expect(blocks[0]).toBe("1\n00:00:00,000 --> 00:00:04,000\nSo the first company I");
    expect(blocks[1]).toBe("2\n00:00:04,000 --> 00:00:08,000\nsold, I sold for nothing.");
    // without a limit: whole segments, as before
    expect(srtFor(segs, { start: 6, end: 14 }).trim().split(/\n\n/).length).toBe(1);
  });
});
