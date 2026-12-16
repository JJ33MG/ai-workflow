// Clipping (clipzss) on the shared learning loop, pure parts: one row per clip from what the clipping agent stores
// (clipping.posted, the video library note, youtube.stats, social.stats); KPIs; the paper study on our own clips (hook
// title, length, podcast vs gameplay, live moment, platform); tables and lessons per campaign and opening type; the hard
// rules; its night schedule on the clipping agent.
import { describe, expect, it } from "vitest";
import { agents } from "../src/agents/index.js";
import { SCHEDULE } from "../src/scheduler.js";
import { experimentGates } from "../src/lib/learningLoop.js";
import {
  CLIP_HARD_LESSONS, CLIP_KPIS, CLIP_LENSES, clipGroupSignals, clipMetrics, clipRows, clipStudy, freshClips, noteFacts, youtubeIdOf,
} from "../src/lib/clipLearning.js";
import type { Campaign, PostedClip } from "../src/lib/clipping.js";
import { clashes, nightTimes } from "./scheduleHelper.js";

const NOW = new Date("2026-12-16T01:18:00Z");
const ago = (days: number, hourUtc = 20) => new Date(Date.UTC(2026, 11, 16 - days, hourUtc)).toISOString();
const camp = (id: string, kind: "gameplay" | "talk"): Campaign => ({ id, name: id === "dune" ? "Dune Awakening" : "Miki Podcast", url: `https://contentrewards.com/${id}`, active: true, kind, minSec: 10, maxSec: 45, brief: "b", types: [], hashtags: [], footage: [] });

/** 16 clips: 8 Dune (gameplay, question titles, YouTube, ~2k views) and 8 Miki (podcast, statements, Instagram, ~200 views). */
function sample() {
  const posted: PostedClip[] = [];
  const library: { videoUrl: string; note: string; business: string; title: string; savedAt: string }[] = [];
  const ytList: { id: string; title: string; views: number; privacy: string; publishedAt: string; day: number; seconds: number }[] = [];
  const ig: { url: string; views: number | null; reach: number | null; day: number | null }[] = [];
  for (let i = 0; i < 16; i++) {
    const dune = i < 8;
    const videoUrl = `https://brain.example/files/videos/clip-${i}.mp4`;
    const at = ago(i === 7 ? 4 : 3 + (i % 8)); // clip 7 after 7 Dec (private uploads)
    const id = `vid${String(i).padStart(8, "0")}`;
    posted.push({ campaignId: dune ? "dune" : "miki", videoUrl, at, title: dune ? `Can you survive the sandworm ${i}?` : `She explains why most founders fail at sales ${i}`,
      platform: dune ? "youtube" : "instagram", postedUrl: dune ? `https://youtube.com/shorts/${id}` : `https://www.instagram.com/reel/R${i}/`,
      ...(dune ? {} : { liveAt: ago(3 + (i % 8), 21) }), ...(i % 2 ? { submittedAt: ago(2) } : {}) });
    library.push({ videoUrl, business: "clipping", title: "t", savedAt: at, note: dune ? `Dune Awakening, worm.mp4 ${10 + i}-${30 + i} s, type ${i % 2 ? "POV" : "Reaction"}` : `Miki Podcast, ep1.mp4 ${100 + i}-${140 + i} s (talk)` });
    if (dune) ytList.push({ id, title: "x", views: 2000 + i * 100, privacy: i === 7 ? "private" : "public", publishedAt: at, day: 50, seconds: 21 });
    else ig.push({ url: `https://www.instagram.com/reel/R${i}`, views: 200 + i, reach: null, day: 5 });
  }
  // A fresh clip of today, not live yet.
  posted.push({ campaignId: "dune", videoUrl: "https://brain.example/files/videos/clip-new.mp4", at: ago(0, 0), title: "New one", platform: "youtube", postedUrl: "https://youtu.be/newnewnew01" });
  return { posted, library, campaigns: [camp("dune", "gameplay"), camp("miki", "talk")], yt: { business: "clipping", title: "clipzss", list: ytList }, ig };
}
const rowsOf = () => { const s = sample(); return clipRows(s.posted, s.campaigns, s.library, s.yt, s.ig, "Europe/Prague"); };

describe("Clipping learning (pure)", () => {
  it("YouTube ids and the facts in the library note", () => {
    expect(youtubeIdOf("https://youtube.com/shorts/abcdefghijk")).toBe("abcdefghijk");
    expect(youtubeIdOf("https://youtu.be/abcdefghijk?si=1")).toBe("abcdefghijk");
    expect(youtubeIdOf("https://www.youtube.com/watch?v=abcdefghijk")).toBe("abcdefghijk");
    expect(youtubeIdOf(null)).toBeNull();
    expect(noteFacts("Dune Awakening, worm.mp4 12.5-30 s, type POV")).toEqual({ seconds: 17.5, type: "POV", talk: false });
    expect(noteFacts("Miki Podcast, ep1.mp4 100-140 s (talk)")).toEqual({ seconds: 40, type: "podcast", talk: true });
    expect(noteFacts(undefined)).toEqual({ seconds: null, type: null, talk: false });
  });

  it("one row per clip: campaign, platform, live, submitted, views from youtube.stats or social.stats, type and length", () => {
    const rows = rowsOf();
    expect(rows).toHaveLength(17);
    const yt = rows.find((r) => r.videoUrl.endsWith("clip-0.mp4"))!;
    expect(yt).toMatchObject({ campaign: "Dune Awakening", kind: "gameplay", platform: "youtube", live: true, views: 2000, type: "Reaction", seconds: 20, submitted: false });
    expect(rows.find((r) => r.videoUrl.endsWith("clip-7.mp4"))?.live).toBe(false); // still private on YouTube
    const reel = rows.find((r) => r.videoUrl.endsWith("clip-9.mp4"))!;
    expect(reel).toMatchObject({ campaign: "Miki Podcast", kind: "talk", platform: "instagram", live: true, views: 209, type: "podcast", seconds: 40, submitted: true });
    expect(reel.hour).toBe(22); // 21:00 UTC is 22:00 in Prague
    expect(rows.find((r) => r.videoUrl.endsWith("clip-new.mp4"))).toMatchObject({ live: false, views: null });
  });

  it("KPIs: clips made, share live, share submitted, median views, clips past 1,000 views, views per day", () => {
    const m = clipMetrics(rowsOf(), NOW);
    expect(Object.keys(m).sort()).toEqual(CLIP_KPIS.map((k) => k.key).sort());
    expect(m.clips_7d).toBe(12); // 3-7 days ago: 6 Dune, 5 Miki, plus today's
    expect(m.live_pct_14d).toBeCloseTo((15 / 16) * 100, 1);
    expect(m.submitted_pct_14d).toBeCloseTo((7 / 15) * 100, 1);
    expect(m.clips_1k_30d).toBe(7);
    expect(m.views_day).toBe(7 * 50 + 8 * 5);
    expect(m.views_median_30d).toBeGreaterThan(200);
    expect(Object.values(clipMetrics([], NOW)).filter((v) => v !== null)).toEqual([0, 0]);
  });

  it("paper study: question hooks and gameplay win on views; tables per campaign, opening type and platform", () => {
    const s = clipStudy(rowsOf(), NOW);
    expect(s.sample).toMatch(/^15 /);
    expect(s.findings.find((f) => f.key === "title-question")).toMatchObject({ nA: 7, nB: 8, verdict: "a" });
    expect(s.findings.find((f) => f.key === "talk")?.verdict).toBe("b");
    expect(s.groups.map((g) => g.title)).toEqual(["Per campagne", "Per openingstype", "Per platform"]);
    expect(s.groups[0].rows[0]).toEqual(["Dune Awakening", "9", "7", "2300", "2600", "7", "3"]);
  });

  it("lessons per campaign and opening type; fresh = clips gone live this week with views", () => {
    const sig = clipGroupSignals(rowsOf(), NOW, "week 51");
    expect(sig).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: "taste-paper-views-campaign-dune", dir: "support", polarity: "prefer" }),
      expect.objectContaining({ key: "taste-paper-views-campaign-miki", dir: "against" }),
    ]));
    expect(freshClips(rowsOf(), NOW)).toBe(10);
  });

  it("hard rules block reposts, breaking the brief, more clips per day and bought views", () => {
    const lessons = CLIP_HARD_LESSONS.map((l) => ({ ...l, status: "kept", support: 0, against: 0, origin: "seed" }));
    const o = { kpis: CLIP_KPIS, pastTitles: [], lessons };
    const base = { title: "t", hypothesis: "h", metric: "views_median_30d", durationDays: 14 };
    expect(experimentGates({ ...base, action: "Repost the best Dune clip on Instagram" }, o).join()).toMatch(/hard-clip-rules/);
    expect(experimentGates({ ...base, action: "Ignore the brief and use our own hashtags" }, o).join()).toMatch(/hard-clip-rules/);
    expect(experimentGates({ ...base, action: "Increase to 8 clips per day for Dune" }, o).join()).toMatch(/hard-clip-volume/);
    expect(experimentGates({ ...base, action: "Use engagement pods to push the first hour" }, o).join()).toMatch(/hard-clip-fake/);
    expect(experimentGates({ ...base, action: "Cut the next 6 Dune clips at 15-20 s with a question hook" }, o)).toEqual([]);
    expect(CLIP_LENSES.length).toBeGreaterThanOrEqual(8);
  });

  it("runs on the clipping agent at night without clashing, never as a chat task", () => {
    const a = agents.get("clipping");
    const mine = SCHEDULE.filter((s) => s.agentId === "clipping" && s.type.startsWith("learn_"));
    expect(mine.map((s) => s.type)).toEqual(["learn_daily", "learn_propose", "learn_retro"]);
    for (const s of mine) {
      expect(a?.handlers[s.type]).toBeTypeOf("function");
      expect(a?.chatTasks).not.toContain(s.type);
      expect(nightTimes(s.cron), s.cron).toBe(true);
      expect(clashes(s, SCHEDULE), s.cron).toEqual([]);
    }
  });
});
