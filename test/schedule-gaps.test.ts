// 31 Dec: four SEO checks at 11:03 and 17:03 were called "stands still" every morning: the limit was shorter than the night
// between two runs. Every limit must be at least the longest pause its own times contain.
import { describe, expect, it } from "vitest";
const { SCHEDULE } = await import("../src/scheduler.js");

const field = (f: string, min: number, max: number) => new Set(f.split(",").flatMap((p) => {
  const [range, step] = p.split("/"), [a, b] = range === "*" ? [min, max] : range.split("-").map(Number);
  const to = b ?? (step ? max : a);
  return Array.from({ length: Math.floor((to - a) / Number(step ?? 1)) + 1 }, (_, i) => a + i * Number(step ?? 1));
}));
/** The longest pause in minutes over 5 weeks, for all times of one job together. */
function longestPause(crons: string[]): number {
  const sets = crons.map((c) => c.split(" ")).map(([mi, h, d, mo, w]) => ({ mi: field(mi, 0, 59), h: field(h, 0, 23), d: field(d, 1, 31), dAny: d === "*", mo: field(mo, 1, 12), w: field(w.replace(/7/g, "0"), 0, 6) }));
  let last = -1, widest = 0;
  for (let m = 0; m < 35 * 1440; m++) {
    const t = new Date(Date.UTC(2027, 0, 4) + m * 60_000);
    if (!sets.some((s) => s.mi.has(t.getUTCMinutes()) && s.h.has(t.getUTCHours()) && s.d.has(t.getUTCDate()) && s.mo.has(t.getUTCMonth() + 1) && s.w.has(t.getUTCDay()))) continue;
    if (last >= 0) widest = Math.max(widest, m - last);
    last = m;
  }
  return widest;
}

describe("a job is only called silent after its own longest pause", () => {
  it("knows the pause", () => {
    expect(longestPause(["3 11,17 * * *"])).toBe(18 * 60);
    expect(longestPause(["*/30 * * * *"])).toBe(30);
  });
  it("holds for the whole schedule", () => {
    const jobs = new Map<string, { crons: string[]; limit: number }>();
    for (const s of SCHEDULE) {
      const k = `${s.agentId}:${s.type}`, had = jobs.get(k);
      jobs.set(k, { crons: [...(had?.crons ?? []), s.cron], limit: Math.max(s.staleAfterMin, had?.limit ?? 0) });
    }
    const short = [...jobs].map(([k, j]) => ({ k, limit: j.limit, pause: longestPause(j.crons) })).filter((x) => x.limit < x.pause);
    expect(short).toEqual([]);
  });
});
