// Nordlight Rally (productions/games/snow-rally): the pure logic behind the daily stage, the medals and the ghost.
import { describe, expect, it } from "vitest";
// @ts-expect-error plain JavaScript module of the game, no types
import * as L from "../productions/games/snow-rally/src/logic.js";
// @ts-expect-error plain JavaScript module of the game, no types
import { makeTrack } from "../productions/games/snow-rally/src/track.js";
// @ts-expect-error plain JavaScript module of the game, no types
import { referenceRun } from "../productions/games/snow-rally/src/physics.js";

describe("snow rally: daily stage", () => {
  it("is the same all day (UTC) and new the next day", () => {
    const a = new Date("2026-12-30T00:00:01Z"), b = new Date("2026-12-30T23:59:59Z"), c = new Date("2026-12-31T00:00:00Z");
    expect(L.dailySeed(a)).toBe(L.dailySeed(b));
    expect(L.dailySeed(c)).not.toBe(L.dailySeed(b));
    expect(L.untilNextDay(b)).toBe(1000);
    expect(L.stageName(L.dailySeed(a))).toBe(L.stageName(L.dailySeed(b)));
  });
  it("can be driven to the finish in 60 to 100 seconds on every day of a month", () => {
    for (let d = 1; d <= 31; d++) {
      const r = referenceRun(makeTrack(L.dailySeed(new Date(Date.UTC(2027, 0, d)))));
      expect(r.done, `day ${d}`).toBe(true);
      expect(r.time, `day ${d}`).toBeGreaterThan(60);
      expect(r.time, `day ${d}`).toBeLessThan(100);
    }
  });
});

describe("snow rally: medals", () => {
  const m = L.medalTimes(80);
  it("gives gold, silver, bronze or nothing", () => {
    expect(m).toEqual({ gold: 85.6, silver: 92.8, bronze: 99.2 });
    expect([85.6, 85.61, 92.81, 99.21].map((t) => L.medalFor(t, m))).toEqual(["gold", "silver", "bronze", null]);
    expect(L.medalFor(0, m)).toBeNull();
  });
  it("names the next medal and what is missing", () => {
    expect(L.nextMedal(94.8, m)).toEqual({ medal: "silver", missing: 2 });
    expect(L.nextMedal(120, m).medal).toBe("bronze");
    expect(L.nextMedal(80, m)).toBeNull();
  });
  it("writes times without rounding into 60 seconds", () => {
    expect(L.formatTime(59.999)).toBe("1:00.00");
    expect(L.formatTime(87.128)).toBe("1:27.13");
    expect(L.formatDelta(-0.4)).toBe("−0.40");
  });
});

describe("snow rally: ghost", () => {
  const rec = new L.GhostRecorder();
  for (let i = 1; i <= 600; i++) rec.push(i / 60, i * 0.5, 1.5, 0, 0.1); // 30 m/s for 10 s
  const g = JSON.parse(JSON.stringify(rec.pack(10)));
  it("plays back the recorded run", () => {
    expect(L.validGhost(g)).toBe(true);
    const p = L.ghostAt(g, 5);
    expect(p.s).toBeCloseTo(150, 0); expect(p.d).toBeCloseTo(1.5); expect(p.yaw).toBeCloseTo(0.1);
    expect(L.ghostAt(g, 99).s).toBeCloseTo(300, 0);
    expect(L.ghostTimeAt(g, 150)).toBeCloseTo(5, 1);
    expect(L.ghostTimeAt(g, 9999)).toBeNull();
  });
  it("keeps the faster run and refuses broken saves", () => {
    const slow = { ...g, time: 12 };
    expect(L.betterGhost(g, slow)).toBe(g); expect(L.betterGhost(slow, g)).toBe(g); expect(L.betterGhost(null, slow)).toBe(slow);
    for (const bad of [null, {}, { v: 1, time: 5, data: [1, 2, 3] }, { v: 2, time: 5, data: g.data }]) expect(L.validGhost(bad)).toBe(false);
  });
});
