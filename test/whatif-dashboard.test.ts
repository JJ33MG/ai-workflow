// The "What If-optimalisatie" block (Jarne, 22 Dec): the sweet-spot table per factor, what is tested now, the best
// combination so far and a plain line when Analytics needs a relink. Pure rows from GET /api/whatif/optimiser.
import { describe, expect, it } from "vitest";
import { DEFAULT_BANDS, type ShortRow, analyse, briefOf, slotsForDay } from "../src/lib/whatifOptimiser.js";
// @ts-expect-error plain JS module without types
import { analyticsLine, bestCombination, sweetSpotRows, testingNow } from "../src/dashboard/js/whatifModel.js";

const row = (id: string, length: ShortRow["labels"]["length"], h48: number): ShortRow => ({
  id, title: id, publishedAt: "2026-12-24T11:45:00Z", seconds: 60,
  labels: { slot: "12:45", length, hook: "vraag", topic: "schaal", subscribe: "ja", end: "volgende" }, milestones: { h48 }, avgPercent: 72,
});
const rotation = { round: 1, startedOn: "2026-12-23", bands: DEFAULT_BANDS };
const hm = (s: [number, number][]) => s.map(([h, m]) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);

function view(rows: ShortRow[]) {
  const analysis = analyse(rows, { rotation });
  return { at: "2026-12-30T10:00:00Z", rules: { minN: 6, minLiftPct: 15, maxP: 0.1 }, analysis, brief: briefOf(analysis),
    rotation: { ...rotation, today: hm(slotsForDay(rotation, "2026-12-30")), tomorrow: hm(slotsForDay(rotation, "2026-12-31")) },
    analytics: { ok: true, engagedViews: true }, audience: null };
}

describe("What If-optimalisatie block", () => {
  it("the sweet-spot table marks the winner; the best combination says what is proven and what is still the current way", () => {
    const v = view([...Array.from({ length: 6 }, (_, i) => row(`s${i}`, "≤45 s", 1700 + i)), ...Array.from({ length: 6 }, (_, i) => row(`l${i}`, "61-75 s", 1100 + i))]);
    const rows = sweetSpotRows(v.analysis);
    const win = rows.find((r: { winner: boolean }) => r.winner);
    expect(win).toMatchObject({ group: "≤45 s", n: "6", views48: "1.703", pct: "72%" });
    expect(win.verdict).toMatch(/🏆/);
    const best = bestCombination(v);
    expect(best.length).toBe("≤45 s ✓, mik op 40-45 s");
    expect(best.hook).toBe("vraag (huidig)");
    expect(best.slots).toBe("12:45 (nog testen), 17:30 (nog testen), 20:30 (nog testen)");
  });
  it("what is tested now: today's and tomorrow's slots, each band, and the next Shorts' varied labels", () => {
    const lines = testingNow(view([]));
    expect(lines[0]).toMatch(/ronde 1 .*vandaag \d\d:\d\d, \d\d:\d\d, \d\d:\d\d, morgen/);
    expect(lines.some((l: string) => /middag: roteert 11:00 \/ 12:45 \/ 14:00/.test(l))).toBe(true);
    expect(lines.at(-1)).toMatch(/^Volgende 5 Shorts \(productie\): controle · hook=zonder what if · controle · topic=verdwijnt/); // the control arm needs Shorts too (W1: om en om)
  });
  it("a permission refusal tells Jarne the one step; a temporary error only says the old numbers stay", () => {
    expect(analyticsLine({ analytics: { ok: false, relink: true, error: "403" } })).toMatch(/koppel What If één keer opnieuw/);
    expect(analyticsLine({ analytics: { ok: false, error: "YouTube Analytics 500" } })).toMatch(/vorige cijfers blijven/);
    expect(analyticsLine({ analytics: { ok: true, engagedViews: true } })).toBeNull();
  });
});
