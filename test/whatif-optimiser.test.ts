// What If-optimalisatie (Jarne, 22 Dec: "de perfecte sweet spot van uploadtijd met speeltijd"), pure parts: labels per
// Short, views at 1/6/24/48 h from the hourly snapshots, the rank test, the per-factor verdict (never on fewer than
// MIN_N), the upload-time rotation (3 a day, never at night, never next to another channel) and the production brief.
import { describe, expect, it } from "vitest";
import {
  DEFAULT_BANDS, MIN_N, type Rotation, type ShortRow, analyse, awakeScore, briefOf, chooseBands, compareFactor, endType, hookType, labelsOf,
  lengthBucket, mannWhitney, parseTestLabels, regionSplit, roundDays, settleBands, slotIssues, slotOf, slotsForDay, topicClass, updateMilestones,
  viewsAt, views48Kpi,
} from "../src/lib/whatifOptimiser.js";
import { UPLOAD_SLOTS } from "../src/agents/youtubeUpload.js";

const KNOWN = ["12:45", "17:30", "20:30"];

describe("labels", () => {
  it("hook type: What if alone, with a claim after it, or no What if (W1)", () => {
    expect(hookType("What if you dug to the centre of the Earth with a shovel? #shorts")).toBe("vraag");
    expect(hookType("What if the Earth were a basketball? Half its air is thinner than paper")).toBe("vraag+bewering");
    expect(hookType("One grain of sand, at ninety-nine percent of the speed of light.")).toBe("zonder what if");
  });

  it("ep49: the title says 'What if' but the voice opens without it, so the captions decide", () => {
    const srt = "1\n00:00:00,150 --> 00:00:03,964\nOne grain of sand, at ninety-nine percent of the speed of light.\n\n2\n00:00:03,964 --> 00:00:05,454\nCould it wipe out a city?\n\n" +
      "17\n00:01:00,597 --> 00:01:01,761\nWhich what if next?\n\n18\n00:01:01,761 --> 00:01:03,782\nSubscribe for tomorrow's what if.\n";
    const l = labelsOf({ title: "What if a grain of sand hit Earth at 99% of the speed of light? #short", seconds: 64, publishedAt: "2026-12-22T19:31:00Z", captions: srt, knownSlots: KNOWN });
    expect(l).toEqual({ slot: "20:30", length: "61-75 s", hook: "zonder what if", topic: "schaal", subscribe: "ja", end: "volgende" });
  });

  it("topic classes (W2), end questions (W6), length buckets (W4)", () => {
    expect(topicClass("What if the Moon disappeared?")).toBe("verdwijnt");
    expect(topicClass("What if Earth suddenly stopped moving around the Sun?")).toBe("verdwijnt");
    expect(topicClass("What if you never cut your hair?")).toBe("lichaam");
    expect(topicClass("What if you dropped a coin from the top of the Burj Khalifa?")).toBe("schaal");
    expect(topicClass("What if you flew to the nearest star?")).toBe("overig");
    expect(endType("Assumptions: average distances. Which what if next? Subscribe for tomorrow's what if.")).toBe("volgende");
    expect(endType("Coin or teaspoon: which scares you more?")).toBe("keuze");
    expect(endType("That is the whole trip.")).toBe("geen");
    expect([30, 45, 46, 60, 70, 76].map(lengthBucket)).toEqual(["≤45 s", "≤45 s", "46-60 s", "46-60 s", "61-75 s", ">75 s"]);
    expect(lengthBucket(null)).toBeNull();
  });

  it("the slot: nearest known slot within 20 min (Prague), else to the quarter; winter and summer time", () => {
    expect(slotOf("2026-12-22T11:47:00Z", KNOWN)).toBe("12:45");
    expect(slotOf("2026-12-22T13:05:00Z", KNOWN)).toBe("14:00");
    expect(slotOf("2026-07-01T10:46:00Z", KNOWN)).toBe("12:45"); // CEST
  });

  it("a 'Test:' line in the library note overrides the guess; anything else is ignored", () => {
    expect(parseTestLabels("Ep 51\nTest: hook=zonder-what-if; topic=lichaam; end=keuze")).toEqual({ hook: "zonder what if", topic: "lichaam", end: "keuze" });
    expect(parseTestLabels("Test: hook=whatever; topic=space")).toEqual({});
    expect(parseTestLabels("hook=vraag (not a Test line)")).toEqual({});
    const l = labelsOf({ title: "What if you never cut your hair?", seconds: 50, publishedAt: "2026-12-22T11:45:00Z", note: "Test: topic=schaal", knownSlots: KNOWN });
    expect(l.topic).toBe("schaal");
    expect(l.subscribe).toBeNull(); // no captions: unknown, not "nee"
  });
});

describe("milestones from the hourly snapshots", () => {
  const pub = "2026-12-20T11:45:00Z";
  const snaps: { at: string; views: Record<string, number> }[] = [
    { at: "2026-12-20T11:41:00Z", views: {} },
    { at: "2026-12-20T12:41:00Z", views: { v: 50 } },
    { at: "2026-12-20T13:41:00Z", views: { v: 110 } },
    { at: "2026-12-20T17:41:00Z", views: { v: 400 } },
    { at: "2026-12-21T11:41:00Z", views: { v: 900 } },
    { at: "2026-12-21T12:41:00Z", views: { v: 920 } },
    { at: "2026-12-22T10:41:00Z", views: { v: 1100 } },
    { at: "2026-12-22T13:41:00Z", views: { v: 1130 } },
  ];
  it("interpolates between the snapshots around 1 h, 6 h, 24 h and 48 h", () => {
    expect(viewsAt(snaps, "v", pub, 1)).toBe(50);   // the 12:41 snapshot is within 5 min of 12:45: taken as is
    expect(viewsAt(snaps, "v", pub, 1.5)).toBe(Math.round(50 + (60 * 34) / 60)); // 13:15: between 12:41 and 13:41
    expect(viewsAt(snaps, "v", pub, 6)).toBe(400); // the 17:41 snapshot is within 5 min of 17:45
    expect(viewsAt(snaps, "v", pub, 24)).toBe(900);
    expect(viewsAt(snaps, "v", pub, 48)).toBe(Math.round(1100 + 30 * 64 / 180));
    expect(viewsAt(snaps, "v", pub, 168)).toBeNull(); // not reached yet
  });
  it("6 h with an 18-hour hole is not measured; stored values stay", () => {
    const holes = snaps.filter((s) => s.at !== "2026-12-20T17:41:00Z");
    expect(viewsAt(holes, "v", pub, 6)).toBeNull();
    const m = updateMilestones({ h1: 7 }, snaps, "v", pub);
    expect(m.h1).toBe(7);
    expect(m.h48).toBe(viewsAt(snaps, "v", pub, 48));
  });
});

describe("the rank test", () => {
  it("6 vs 6 with every A above every B is clearly different; equal groups are not", () => {
    expect(mannWhitney([10, 11, 12, 13, 14, 15], [1, 2, 3, 4, 5, 6]).p).toBeLessThan(0.01);
    expect(mannWhitney([1, 2, 3, 4, 5, 6], [1, 2, 3, 4, 5, 6]).p).toBeGreaterThan(0.9);
    expect(mannWhitney([], [1]).p).toBe(1);
  });
});

const row = (id: string, labels: Partial<ShortRow["labels"]>, h48: number | null, publishedAt = "2026-12-24T11:45:00Z"): ShortRow => ({
  id, title: id, publishedAt, seconds: 65,
  labels: { slot: "12:45", length: "61-75 s", hook: "vraag", topic: "schaal", subscribe: "ja", end: "volgende", ...labels },
  milestones: h48 == null ? {} : { h48 }, avgPercent: 70, engagement: { views: 1000, engagedViews: 600, subscribersGained: 2 },
});

describe("per-factor verdict", () => {
  it("never concludes on fewer than MIN_N per group", () => {
    const rows = [...Array.from({ length: MIN_N - 1 }, (_, i) => row(`a${i}`, { length: "≤45 s" }, 3000)), ...Array.from({ length: 8 }, (_, i) => row(`b${i}`, {}, 1000))];
    const r = compareFactor(rows, "length", { values: ["≤45 s", "61-75 s"] });
    expect(r.winner).toBeNull();
    expect(r.confidence).toBe("te weinig");
    expect(r.note).toMatch(/≤45 s 5/);
  });
  it("a clear, big difference with n >= MIN_N wins; a small one does not", () => {
    const big = [...Array.from({ length: 6 }, (_, i) => row(`a${i}`, { length: "≤45 s" }, 1500 + i * 10)), ...Array.from({ length: 6 }, (_, i) => row(`b${i}`, {}, 1100 + i * 10))];
    const r = compareFactor(big, "length");
    expect(r.winner).toBe("≤45 s");
    expect(r.confidence).toBe("sterk");
    expect(r.groups[0]).toMatchObject({ value: "≤45 s", n: 6, median48: 1525, medianPct: 70, engagedPct: 60, subsPer1000: 2 });
    const small = [...Array.from({ length: 6 }, (_, i) => row(`a${i}`, { length: "≤45 s" }, 1150 + i * 10)), ...Array.from({ length: 6 }, (_, i) => row(`b${i}`, {}, 1100 + i * 10))];
    expect(compareFactor(small, "length").winner).toBeNull();
    expect(compareFactor(small, "length").confidence).toBe("geen verschil");
  });
  it("Shorts younger than 48 h wait, they never count as 0", () => {
    const r = compareFactor([row("x", {}, null), row("y", {}, 1000)], "hook", { values: ["vraag", "zonder what if"] });
    expect(r.groups.find((g) => g.value === "vraag")).toMatchObject({ n: 1, waiting: 1 });
    expect(r.groups.find((g) => g.value === "zonder what if")).toMatchObject({ n: 0 });
  });
  it("Shorts before the 18 Dec jump are left out; the slot is judged per band, inside the round", () => {
    const rot: Rotation = { round: 1, startedOn: "2026-12-23", bands: DEFAULT_BANDS };
    const rows = [row("old", {}, 200, "2026-12-15T11:45:00Z"), row("pre", { slot: "12:45" }, 1100, "2026-12-20T11:45:00Z"), row("in", { slot: "11:00" }, 1200)];
    const res = analyse(rows, { rotation: rot });
    const mid = res.find((r) => r.factor === "slot" && r.scope === "middag")!;
    expect(mid.groups.map((g) => [g.value, g.n])).toEqual([["11:00", 1], ["12:45", 0], ["14:00", 0]]);
    expect(res.find((r) => r.factor === "hook")!.groups.find((g) => g.value === "vraag")!.n).toBe(2);
  });
});

describe("the upload-time rotation", () => {
  const others = Object.entries(UPLOAD_SLOTS).filter(([b]) => b !== "whatif").flatMap(([, s]) => s.map(([h, m]) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`)).concat(["12:15", "19:45"]);
  it("every default candidate is outside 01:00-06:30 and at least 30 min from another channel's slot", () => {
    for (const b of DEFAULT_BANDS) for (const c of b.candidates) expect(slotIssues(c, others)).toEqual([]);
    expect(slotIssues("03:00", [])).toEqual(["valt in de nacht (01:00-06:30)"]);
    expect(slotIssues("18:15", ["18:00"])[0]).toMatch(/te dicht bij 18:00/);
    expect(roundDays(DEFAULT_BANDS)).toBe(3 * MIN_N + 2);
  });
  it("3 slots every day, each candidate once every 3 days, spaced apart, fixed bands stay", () => {
    const rot: Rotation = { round: 1, startedOn: "2026-12-23", bands: DEFAULT_BANDS };
    const seen = new Map<string, number>();
    for (let d = 0; d < 18; d++) {
      const day = new Date(Date.UTC(2026, 11, 23 + d)).toISOString().slice(0, 10);
      const s = slotsForDay(rot, day);
      expect(s).toHaveLength(3);
      const mins = s.map(([h, m]) => h * 60 + m);
      expect(mins[1] - mins[0]).toBeGreaterThanOrEqual(90);
      expect(mins[2] - mins[1]).toBeGreaterThanOrEqual(90);
      for (const [h, m] of s) { const k = `${h}:${m}`; seen.set(k, (seen.get(k) ?? 0) + 1); }
    }
    expect([...seen.values()].every((n) => n === MIN_N)).toBe(true);
    expect(seen.size).toBe(9);
    const fixed = { ...rot, bands: rot.bands.map((b) => ({ ...b, fixed: b.control })) };
    expect(slotsForDay(fixed, "2026-12-30")).toEqual([[12, 45], [17, 30], [20, 30]]);
    expect(slotsForDay(rot, "2026-12-22")).toEqual([[12, 45], [17, 30], [20, 30]]); // the day before the round: Jarne's slots
  });
  it("the audience decides the candidates: a mostly-US audience keeps the late slots, a mostly-India audience drops them (the control always stays)", () => {
    const us = [{ country: "US", share: 60 }, { country: "GB", share: 10 }, { country: "DE", share: 5 }];
    const ind = [{ country: "IN", share: 85 }, { country: "PK", share: 10 }];
    expect(awakeScore(us, "23:30")!).toBeGreaterThan(awakeScore(us, "11:00")!);
    expect(awakeScore([], "12:00")).toBeNull();
    expect(chooseBands(us, []).bands.find((b) => b.name === "avond")!.candidates).toEqual(["20:30", "22:00", "23:30"]);
    const c = chooseBands(ind, []);
    expect(c.bands.find((b) => b.name === "avond")!.candidates).toEqual(["20:30", "23:30"]); // 22:00 = 02:30 in India
    expect(c.note).toMatch(/IN 85%.*22:00 weg/);
    expect(chooseBands(us, []).bands.find((b) => b.name === "middag")!.candidates).toEqual(["12:45", "14:00"]); // 11:00 = 05:00 New York
    const only = chooseBands(ind, [], [{ name: "x", control: "20:30", candidates: ["20:30", "22:00"] }]).bands[0];
    expect(only).toMatchObject({ candidates: ["20:30"], fixed: "20:30" });
    expect(chooseBands(null, []).bands.map((b) => b.candidates)).toEqual(DEFAULT_BANDS.map((b) => b.candidates));
  });
  it("a band settles on its winner, on its control after 2 x MIN_N without a difference, or after 42 days", () => {
    const rot: Rotation = { round: 1, startedOn: "2026-12-23", bands: DEFAULT_BANDS };
    const g = (value: string, n: number) => ({ value, n, median48: 1000, medianPct: null, engagedPct: null, subsPer1000: null, waiting: 0 });
    const res = [
      { factor: "slot" as const, label: "", scope: "middag", groups: [g("11:00", 6), g("12:45", 6), g("14:00", 6)], winner: "14:00", liftPct: 20, p: 0.03, confidence: "sterk" as const, note: "14:00 wint" },
      { factor: "slot" as const, label: "", scope: "namiddag", groups: [g("15:30", 12), g("16:30", 12), g("17:30", 12)], winner: null, liftPct: 2, p: 0.8, confidence: "geen verschil" as const, note: "" },
      { factor: "slot" as const, label: "", scope: "avond", groups: [g("20:30", 7), g("22:00", 7), g("23:30", 7)], winner: null, liftPct: 5, p: 0.5, confidence: "geen verschil" as const, note: "" },
    ];
    const r = settleBands(rot, res, "2027-01-12");
    expect(r.rotation.bands.map((b) => b.fixed ?? null)).toEqual(["14:00", "17:30", null]);
    expect(r.settled.map((s) => [s.band, s.won])).toEqual([["middag", true], ["namiddag", false]]);
    expect(r.rotation.settledOn).toBeUndefined();
    const late = settleBands(r.rotation, res, "2027-02-05");
    expect(late.rotation.bands[2].fixed).toBe("20:30");
    expect(late.rotation.settledOn).toBe("2027-02-05");
  });
});

describe("the brief for the nightly production", () => {
  it("keeps the controls, fills the least-measured test arms first, one factor per Short, with an exact Test line", () => {
    const rows = Array.from({ length: 8 }, (_, i) => row(`b${i}`, {}, 1100));
    const res = analyse(rows);
    const b = briefOf(res, 4);
    expect(b.keep).toMatchObject({ hook: "vraag", topic: "schaal", length: "61-75 s", end: "volgende" });
    expect(b.lengthSeconds).toBe("60-70 s");
    // Arms at 0: zonder what if, verdwijnt, lichaam, ≤45 s, keuze. Each next Short changes one thing.
    expect(b.next.map((x) => Object.entries(x).filter(([k, v]) => v !== (b.keep as Record<string, unknown>)[k]).length)).toEqual([1, 1, 1, 1]);
    expect(b.noteLines[0]).toMatch(/^Test: hook=/);
    expect(parseTestLabels(b.noteLines[0])).toMatchObject({ hook: b.next[0].hook });
  });
  it("a winner becomes what production keeps", () => {
    const rows = [...Array.from({ length: 6 }, (_, i) => row(`a${i}`, { length: "≤45 s" }, 1600 + i)), ...Array.from({ length: 6 }, (_, i) => row(`b${i}`, {}, 1100 + i))];
    const b = briefOf(analyse(rows));
    expect(b.keep.length).toBe("≤45 s");
    expect(b.lengthSeconds).toBe("40-45 s");
    expect(b.keep.why[0]).toMatch(/≤45 s wint/);
  });
});

describe("KPI and audience", () => {
  it("views at 48 h of the Shorts of the last week, median; US vs EU split", () => {
    const now = new Date("2026-12-30T12:00:00Z");
    expect(views48Kpi([row("a", {}, 1000, "2026-12-27T11:45:00Z"), row("b", {}, 1400, "2026-12-26T11:45:00Z"), row("c", {}, 9999, "2026-12-10T11:45:00Z")], now)).toBe(1200);
    expect(regionSplit({ US: 50, CA: 5, GB: 10, DE: 10, IN: 25 })).toEqual({ us: 55, eu: 20, other: 25 });
    expect(regionSplit(null)).toBeNull();
  });
});
