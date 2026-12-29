// The PlotFlight house ad (29 Dec): the storyboard and the document say the same, can be read in time and promise nothing we cannot prove.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

interface Shot { start: number; end: number; text: string; sub?: string; footage: { from_s: number; to_s: number; reversed: boolean; labels: string } }
interface Cut { id: string; version: string; aspect: string; width: number; height: number; seconds: number; utm_content: string; voice: string | null; shots: Shot[] }
const sb = JSON.parse(readFileSync("productions/plotflight_ads/house_ad/storyboard.json", "utf8")) as { cuts: Cut[]; always: { line: string }; variables: { PRICE_USD: number | null } };
const doc = readFileSync("docs/plotflight-advertentie-huizen-dec-2026.md", "utf8");
const words = (t: string) => t.split(/\s+/).filter(Boolean).length;

describe("PlotFlight house ad", () => {
  it("has 15 s and 30 s upright and 30 s wide for both versions, each with its own label", () => {
    expect(sb.cuts.map((c) => c.id)).toEqual(["a15v", "a30v", "a30w", "b15v", "b30v", "b30w"]);
    for (const c of sb.cuts) { expect(c.utm_content).toBe(c.id); expect(doc).toContain(`\`${c.id}\``); expect(c.width / c.height).toBeCloseTo(c.aspect === "9:16" ? 9 / 16 : 16 / 9); }
  });
  it("runs without gaps, opens on the open house and ends on the free still", () => {
    for (const c of sb.cuts) {
      c.shots.forEach((s, i) => { expect(s.start).toBe(i ? c.shots[i - 1].end : 0); expect(s.footage.reversed).toBe(s.footage.from_s > s.footage.to_s); for (const t of [s.footage.from_s, s.footage.to_s]) { expect(t).toBeGreaterThanOrEqual(0); expect(t).toBeLessThanOrEqual(19); } });
      expect(c.shots.at(-1)!.end).toBe(c.seconds);
      expect(c.shots[0].footage.from_s).toBeGreaterThan(11); expect(c.shots[0].footage.from_s).toBeLessThan(13.6);
      expect(c.shots.at(-1)!.text).toMatch(/^Free:/); expect(c.shots.at(-1)!.sub).toBe("plotflight.com");
      expect(c.shots.some((s) => /photos and floor plan/.test(s.text))).toBe(true); // the open house needs a floor plan
    }
  });
  it("can be read: at most 3 words a second on screen, 2.8 in the voice", () => {
    for (const c of sb.cuts) {
      for (const s of c.shots) expect((words(s.text) + words(s.sub ?? "")) / (s.end - s.start), `${c.id}: ${s.text}`).toBeLessThanOrEqual(3);
      if (c.voice) expect(words(c.voice) / c.seconds).toBeLessThanOrEqual(2.8);
    }
  });
  it("names the example as an example, and claims no speed, price or result", () => {
    expect(sb.always.line).toMatch(/museum house, not a listing/);
    if (sb.variables.PRICE_USD === null) expect(JSON.stringify(sb.cuts)).not.toMatch(/\$\d/);
    for (const c of sb.cuts) expect([c.voice, ...c.shots.map((s) => s.text)].join(" ")).not.toMatch(/faster|sells?\b|%|24 ?h|hours|best|guarantee|review/i);
  });
  it("the document shows every line, and the ad texts fit Google's limits", () => {
    for (const c of sb.cuts) { for (const s of c.shots) expect(doc).toContain(s.text); if (c.voice) expect(doc).toContain(c.voice); }
    const block = (h: string) => new RegExp(`${h}[^\\n]*\\n\\n\`\`\`\\n([\\s\\S]*?)\\n\`\`\``).exec(doc)![1].split("\n");
    expect(block("Koppen")).toHaveLength(3); for (const h of block("Koppen")) expect(h.length, h).toBeLessThanOrEqual(40);
    for (const d of block("Beschrijvingen")) expect(d.length, d).toBeLessThanOrEqual(90);
  });
});
