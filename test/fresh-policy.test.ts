// Fresh on every refresh (Jarne, 23 Dec: "dat ik zo goed als elke refresh altijd nieuwe gegevens zie"): the policy per
// number source, when a view may start a background refresh, the YouTube quota cap and "keep the last good numbers".
import { describe, expect, it } from "vitest";
import {
  FRESH_SOURCES, YT_STATS_UNITS_PER_CHANNEL, YT_STATS_DAILY_UNITS, dueForRefresh, freshInfo, keepLastGood, sourceById, youtubeRunCap,
  type SourceState,
} from "../src/lib/freshPolicy.js";
import { SCHEDULE } from "../src/scheduler.js";

const NOW = new Date("2026-12-23T17:47:00Z");
const ago = (min: number) => new Date(NOW.getTime() - min * 60_000).toISOString();
const st = (s: Partial<SourceState> = {}): SourceState => ({ okAt: null, failedAt: null, error: null, triedAt: null, inFlight: false, runs24h: 0, ...s });

describe("freshness policy", () => {
  it("has the agreed maximum ages while Jarne looks", () => {
    expect(sourceById("roamgem-stats")?.maxAgeMin).toBe(5);
    expect(sourceById("roamgem-ads")?.maxAgeMin).toBe(15);
    expect(sourceById("youtube")?.maxAgeMin).toBeLessThanOrEqual(60);
    expect(new Set(FRESH_SOURCES.map((s) => s.id)).size).toBe(FRESH_SOURCES.length);
  });

  it("every source's job is also scheduled, at least 3 times a day", () => {
    for (const s of FRESH_SOURCES) {
      const entry = SCHEDULE.find((e) => e.agentId === s.agentId && e.type === s.type);
      expect(entry, `${s.id} has a scheduled job`).toBeTruthy();
    }
    const every = (agentId: string, type: string) => SCHEDULE.find((e) => e.agentId === agentId && e.type === type)!.cron;
    expect(every("routify", "sync_stats")).toBe("*/10 * * * *");
    expect(every("routify", "ads_read")).toMatch(/^\d+,\d+ \* \* \* \*$/);
    // ads_watch (stop rules, digest) keeps its own rhythm
    expect(every("routify", "ads_watch")).toBe("17 8,14,20 * * *");
  });

  it("refreshes only what is older than its max age", () => {
    const src = sourceById("roamgem-stats")!;
    expect(dueForRefresh(src, st({ okAt: ago(3), triedAt: ago(3) }), NOW).due).toBe(false);
    expect(dueForRefresh(src, st({ okAt: ago(6), triedAt: ago(6) }), NOW).due).toBe(true);
    expect(dueForRefresh(src, st(), NOW).due).toBe(true); // never fetched
  });

  it("never twice at once and never more often than the policy, also after failures", () => {
    const src = sourceById("roamgem-stats")!;
    expect(dueForRefresh(src, st({ okAt: ago(60), inFlight: true }), NOW)).toMatchObject({ due: false, why: "bezig" });
    // the last try (failed) was 2 minutes ago: wait until the max age has passed since that try
    expect(dueForRefresh(src, st({ okAt: ago(60), failedAt: ago(2), triedAt: ago(2) }), NOW).due).toBe(false);
    expect(dueForRefresh(src, st({ okAt: ago(60), failedAt: ago(6), triedAt: ago(6) }), NOW).due).toBe(true);
  });

  it("keeps YouTube within its share of the 10,000 daily quota units", () => {
    // 5 channels on one Google project: at most 10 units each per run -> 50 a run -> 40 runs within 2,000 units
    expect(youtubeRunCap([5])).toBe(Math.floor(YT_STATS_DAILY_UNITS / (5 * YT_STATS_UNITS_PER_CHANNEL)));
    expect(youtubeRunCap([2, 3])).toBe(Math.floor(YT_STATS_DAILY_UNITS / (3 * YT_STATS_UNITS_PER_CHANNEL)));
    expect(youtubeRunCap([])).toBe(0);
    expect(youtubeRunCap([5]) * 5 * YT_STATS_UNITS_PER_CHANNEL).toBeLessThanOrEqual(2_000);
    const yt = sourceById("youtube")!;
    expect(dueForRefresh(yt, st({ okAt: ago(120), triedAt: ago(120), runs24h: 40 }), NOW, { runCap: 40 })).toMatchObject({ due: false, why: "quotum" });
    expect(dueForRefresh(yt, st({ okAt: ago(120), triedAt: ago(120), runs24h: 39 }), NOW, { runCap: 40 }).due).toBe(true);
    // the hourly schedule alone stays inside the cap even for 5 channels on one project
    expect(24).toBeLessThan(youtubeRunCap([5]));
  });

  it("says honestly when the last try failed after the last good fetch", () => {
    expect(freshInfo(sourceById("roamgem-stats")!, st({ okAt: ago(30), failedAt: ago(5), error: "HTTP 502", triedAt: ago(5) }))).toMatchObject({
      okAt: ago(30), failedAt: ago(5), error: "HTTP 502", maxAgeMin: 5,
    });
    // an older failure that was followed by a good fetch is no longer news
    expect(freshInfo(sourceById("roamgem-stats")!, st({ okAt: ago(3), failedAt: ago(30), error: "x" }))).toMatchObject({ failedAt: null, error: null });
  });

  it("keeps the last good numbers when a fetch fails", () => {
    const prev = { followers: 120, posts: [{ id: "a" }] };
    expect(keepLastGood(prev, "token expired", ago(0))).toEqual({ followers: 120, posts: [{ id: "a" }], fetchError: "token expired", fetchErrorAt: ago(0) });
    // nothing good to keep: the error itself, never an empty list dressed up as numbers
    expect(keepLastGood(null, "token expired", ago(0))).toBeNull();
    expect(keepLastGood({ error: "old failure", posts: [] }, "again", ago(0))).toBeNull();
  });
});

describe("refresh on view", async () => {
  const { refreshStale, resetFreshLooks } = await import("../src/lib/freshRefresh.js");
  const deps = (states: Record<string, Partial<SourceState>>, over: Record<string, unknown> = {}) => {
    const enqueued: string[] = [];
    return {
      enqueued,
      d: {
        states: async () => new Map(Object.entries(states).map(([k, v]) => [k, st(v)])),
        enabled: async () => true,
        enqueue: async (agentId: string, type: string) => { enqueued.push(`${agentId}:${type}`); },
        youtubeCap: async () => 40,
        runnable: () => true,
        ...over,
      },
    };
  };

  it("queues only the too-old sources, once, and looks at most every 20 seconds", async () => {
    resetFreshLooks();
    const { d, enqueued } = deps({ "roamgem-stats": { okAt: ago(12), triedAt: ago(12) }, "roamgem-ads": { okAt: ago(4), triedAt: ago(4) } });
    expect(await refreshStale(["roamgem-stats", "roamgem-ads"], NOW, d)).toEqual(["roamgem-stats"]);
    expect(enqueued).toEqual(["routify:sync_stats"]);
    // a second view 5 seconds later does not even look
    expect(await refreshStale(["roamgem-stats"], new Date(NOW.getTime() + 5_000), d)).toEqual([]);
    expect(enqueued).toHaveLength(1);
  });

  it("skips a paused agent, a stopped business and YouTube over its quota cap", async () => {
    resetFreshLooks();
    const a = deps({ "roamgem-stats": {} }, { enabled: async () => false });
    expect(await refreshStale(["roamgem-stats"], NOW, a.d)).toEqual([]);
    resetFreshLooks();
    const b = deps({ "roamgem-stats": {} }, { runnable: () => false });
    expect(await refreshStale(["roamgem-stats"], NOW, b.d)).toEqual([]);
    resetFreshLooks();
    const c = deps({ youtube: { okAt: ago(120), triedAt: ago(120), runs24h: 40 } });
    expect(await refreshStale(["youtube"], NOW, c.d)).toEqual([]);
  });

  it("never fails the request: kickRefresh swallows errors", async () => {
    const { kickRefresh } = await import("../src/lib/freshRefresh.js");
    expect(() => kickRefresh(["nope"])).not.toThrow();
  });
});
