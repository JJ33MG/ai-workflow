// The YouTube coaches (What If, The Sticks, RoamGem YouTube) on the shared learning loop, pure parts: KPIs from the stored
// YouTube numbers of their own channel only, the paper study on their own videos (titles, length, upload time), the
// hard rules, and their place in the agents and the night schedule (never a chat task, never a clash with another job).
import { describe, expect, it } from "vitest";
import { agents } from "../src/agents/index.js";
import { SCHEDULE } from "../src/scheduler.js";
import { experimentGates } from "../src/lib/learningLoop.js";
import { BUSINESSES } from "../src/businesses.js";
import { deriveLive } from "../src/lib/liveStatus.js";
import { COACH_CHANNELS, YT_HARD_LESSONS, YT_KPIS, channelOf, learningsSection, videoLines, waitingVideos, ytMetrics, ytStudy } from "../src/lib/youtubeCoach.js";
import { clashes, nightTimes } from "./scheduleHelper.js";

const NOW = new Date("2026-12-16T03:03:00Z");
const daysAgo = (d: number, hourUtc = 9) => new Date(Date.UTC(2026, 11, 16 - d, hourUtc)).toISOString();
// Ten public Shorts of What If: question titles do clearly better; one private and one brand-new video are left out of the study.
const vids = [
  { id: "q1", title: "What if the Moon fell?", publishedAt: daysAgo(4, 17), privacy: "public", seconds: 30, views: 900, day: 40, avgPercent: 80, avgSeconds: 24, traffic: [{ source: "SHORTS", views: 800, share: 89 }, { source: "YT_SEARCH", views: 100, share: 11 }] },
  { id: "q2", title: "What if Earth stopped spinning?", publishedAt: daysAgo(5, 18), privacy: "public", seconds: 35, views: 1100, day: 30, avgPercent: 70, avgSeconds: 25 },
  { id: "q3", title: "Could you jump off the ISS?", publishedAt: daysAgo(6, 19), privacy: "public", seconds: 28, views: 800, day: 10, avgPercent: 75, avgSeconds: 21 },
  { id: "q4", title: "What if you fell into Jupiter?", publishedAt: daysAgo(8, 20), privacy: "public", seconds: 40, views: 1000, day: 5, avgPercent: 60, avgSeconds: 24 },
  { id: "s1", title: "Throwing a ball at light speed", publishedAt: daysAgo(4, 8), privacy: "public", seconds: 50, views: 200, day: 3, avgPercent: 40, avgSeconds: 20 },
  { id: "s2", title: "The Moon gets closer", publishedAt: daysAgo(7, 9), privacy: "public", seconds: 55, views: 250, day: 2, avgPercent: 45, avgSeconds: 25 },
  { id: "s3", title: "Falling for one hour", publishedAt: daysAgo(9, 10), privacy: "public", seconds: 45, views: 300, day: 1, avgPercent: 50, avgSeconds: 22 },
  { id: "s4", title: "A day on Venus", publishedAt: daysAgo(10, 7), privacy: "public", seconds: 60, views: 150, day: 0, avgPercent: 35, avgSeconds: 21 },
  { id: "p1", title: "Private draft?", publishedAt: daysAgo(5), privacy: "private", seconds: 30, views: 0, day: 0 },
  { id: "n1", title: "What if the Sun vanished?", publishedAt: daysAgo(1), privacy: "public", seconds: 30, views: 60, day: 60 },
];
const yt = { channels: [
  { business: "whatif", title: "What If", subscribers: 120, list: vids },
  { business: "the-sticks", title: "The Sticks", subscribers: 99, list: [{ title: "Ep 1", views: 5000, day: 900, publishedAt: daysAgo(3), seconds: 60 }] },
  { business: "routify", title: "RoamGem", subscribers: 41, list: [] },
] };
const coach = (slug: string) => COACH_CHANNELS.find((c) => c.slug === slug)!;

describe("YouTube coaches (pure)", () => {
  it("has three coaches, each on its own business and channel", () => {
    expect(COACH_CHANNELS.map((c) => [c.agentId, c.businessId])).toEqual([["yt-whatif", "whatif"], ["yt-sticks", "cartoon-content"], ["yt-roamgem", "roadgem"]]);
    expect(channelOf(yt, coach("whatif"))?.title).toBe("What If");
    expect(channelOf(yt, coach("sticks"))?.title).toBe("The Sticks");
    expect(channelOf(yt, coach("roamgem"))?.title).toBe("RoamGem");
    expect(channelOf({ channels: [{ title: "The Sticks UK", list: [] }] }, coach("sticks"))?.title).toBe("The Sticks UK");
    expect(channelOf(null, coach("whatif"))).toBeNull();
    for (const c of COACH_CHANNELS) expect(c.lenses.length).toBeGreaterThanOrEqual(8);
  });

  it("reads every KPI from its own channel, null where the numbers are missing", () => {
    const m = ytMetrics(channelOf(yt, coach("whatif")), NOW);
    expect(Object.keys(m).sort()).toEqual(YT_KPIS.map((k) => k.key).sort());
    expect(m.views_day).toBe(151);
    expect(m.subscribers).toBe(120);
    expect(m.uploads_7d).toBe(6); // public, published in the last 7 days (q1, q2, q3, s1, s2... n1); not the private one
    expect(m.recent_views).toBe(800); // median of the 5 newest public videos at least 2 days old: 900, 1100, 800, 200, 250
    expect(m.shorts_feed_pct).toBe(88.9);
    expect(m.avg_view_pct).toBe(65.6);
    expect(m.avg_view_sec).toBe(23.4);
    expect(Object.values(ytMetrics(null, NOW)).every((v) => v === null)).toBe(true);
  });

  it("paper study: question titles and evening uploads win on our own videos; private and new videos left out", () => {
    const s = ytStudy(channelOf(yt, coach("whatif")), NOW);
    expect(s.sample).toMatch(/^8 /);
    const q = s.findings.find((f) => f.key === "question")!;
    expect(q).toMatchObject({ nA: 4, nB: 4, valueA: 950, valueB: 225, verdict: "a" });
    expect(s.findings.find((f) => f.key === "evening")?.verdict).toBe("a");
    expect(s.findings.find((f) => f.key === "short")?.verdict).toBe("a");
    expect(s.findings.map((f) => f.key)).toEqual(expect.arrayContaining(["question", "title-short", "number", "short", "evening", "weekend"]));
    expect(ytStudy(null, NOW).findings.every((f) => f.verdict === "unclear")).toBe(true);
  });

  it("lists the best and worst videos for prompts, and the ready videos not yet online", () => {
    const l = videoLines(channelOf(yt, coach("whatif")), NOW, 2);
    expect(l.top[0]).toMatch(/^What if Earth stopped spinning\?: 1100 views/);
    expect(l.bottom[0]).toMatch(/^A day on Venus: 150 views/);
    const lib = [{ business: "whatif", title: "Moon", ytTitle: "What if the Moon was gone?", videoUrl: "a", savedAt: "x" }, { business: "whatif", title: "Old", videoUrl: "b", savedAt: "x", postedUrl: "y" }, { business: "routify", title: "R", videoUrl: "c", savedAt: "x" }];
    expect(waitingVideos(lib, coach("whatif"))).toEqual(["What if the Moon was gone?"]);
  });

  it("finds the channel's own section in LEARNINGS.md", () => {
    const md = "# L\n## All channels\nx\n## What If\nquestion hooks win\n## clipzss\ny\n";
    expect(learningsSection(md, "What If")).toBe("question hooks win");
    expect(learningsSection(md, "Nope")).toBe("");
  });

  it("hard rules block bought views and misleading titles in proposals", () => {
    const lessons = YT_HARD_LESSONS.map((l) => ({ ...l, status: "kept", support: 0, against: 0, origin: "seed" }));
    const o = { kpis: YT_KPIS, pastTitles: [], lessons };
    const base = { title: "t", hypothesis: "h", metric: "views_day", durationDays: 14 };
    expect(experimentGates({ ...base, action: "Buy views for the best Short" }, o).join()).toMatch(/hard-yt-no-fake/);
    expect(experimentGates({ ...base, action: "Use a misleading clickbait thumbnail" }, o).join()).toMatch(/hard-yt-honest/);
    expect(experimentGates({ ...base, action: "Re-upload a viral clip from another channel" }, o).join()).toMatch(/hard-yt-own-work/);
    expect(experimentGates({ ...base, action: "Title the next 5 Shorts as a question" }, o)).toEqual([]);
  });

  it("a coach that only learns never changes its channel's derived status (not live because it ran, not paused because it is off)", () => {
    const now = new Date("2026-12-16T12:00:00Z");
    const base = { now, businesses: BUSINESSES.filter((b) => ["whatif", "cartoon-content"].includes(b.id)), pauses: {}, autonomy: {}, channels: [], library: [], sales: [], games: [], products: {} };
    const before = deriveLive({ ...base, agents: [] });
    for (const enabled of [true, false]) {
      const after = deriveLive({ ...base, agents: COACH_CHANNELS.slice(0, 2).map((c) => ({ id: c.agentId, businessId: c.businessId, enabled, health: enabled ? "ok" : "paused", lastRunAt: now, learningOnly: agents.get(c.agentId)?.learningOnly })) });
      expect(after.whatif.state).toBe(before.whatif.state);
      expect(after["cartoon-content"].state).toBe(before["cartoon-content"].state);
    }
  });

  it("is registered and scheduled at night (02:00-05:30 Prague) without clashing with any other job, no chat tasks", () => {
    for (const c of COACH_CHANNELS) {
      const a = agents.get(c.agentId);
      expect(a?.businessId).toBe(c.businessId);
      expect(a?.chatTasks).toEqual([]);
      const mine = SCHEDULE.filter((s) => s.agentId === c.agentId);
      expect(mine.map((s) => s.type)).toEqual(["coach_daily", "coach_propose", "coach_retro"]);
      for (const s of mine) {
        expect(a?.handlers[s.type]).toBeTypeOf("function");
        expect(nightTimes(s.cron), s.cron).toBe(true);
        expect(clashes(s, SCHEDULE), s.cron).toEqual([]);
      }
    }
  });
});
