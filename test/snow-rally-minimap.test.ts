// Nordlight Rally, the small map: the line is the real road ahead, on every course, over the lap line and up to the end of the drive.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
// @ts-expect-error plain JavaScript module of the game, no types
import { AHEAD, BEHIND, CSS, makeMinimap, readRoad, roadAhead, STEP, toMap, upAt } from "../productions/games/snow-rally/src/minimap.js";
// @ts-expect-error plain JavaScript module of the game, no types
import { ORDER, courseOf } from "../productions/games/snow-rally/src/courses.js";
// @ts-expect-error plain JavaScript module of the game, no types
import { makeTrack } from "../productions/games/snow-rally/src/track.js";

type P = { s: number; x: number; z: number; bend: number };
const tracks = ORDER.map((k: string) => [k, makeTrack(courseOf(k))] as [string, any]), loops = tracks.filter(([, T]: [string, any]) => T.loop), stages = tracks.filter(([, T]: [string, any]) => !T.loop);

describe.each(tracks as [string, any][])("snow rally map: %s", (_k: string, T: any) => {
  const road = readRoad(T);
  it("draws the road the car really drives, in order, 300 m far", () => {
    for (let s = T.start; s < T.finish - 1; s += 37) {
      const p: P[] = roadAhead(road, s); expect(p[0]!.s).toBeCloseTo(Math.max(0, s - BEHIND)); expect(p.at(-1)!.s).toBeCloseTo(Math.min(s + AHEAD, T.finish));
      p.forEach((q, i) => { const on = T.locate(q.x, q.z, q.s); expect(Math.abs(on.d)).toBeLessThan(0.3); expect(Math.abs(on.s - q.s)).toBeLessThan(1.5); if (i) { expect(q.s).toBeGreaterThan(p[i - 1]!.s); expect(Math.hypot(q.x - p[i - 1]!.x, q.z - p[i - 1]!.z)).toBeLessThan(STEP + 0.3); } });
    }
  });
  it("never lets two parts of the drawn stretch meet", () => {
    for (let s = T.start; s < T.finish; s += 25) { const p: P[] = roadAhead(road, s); for (let i = 0; i < p.length; i += 2) for (let j = i + 20; j < p.length; j += 2) if (Math.hypot(p[i]!.x - p[j]!.x, p[i]!.z - p[j]!.z) < 30) throw new Error(`${s}: ${p[i]!.s} meets ${p[j]!.s}`); }
  });
  it("runs up from the car, and a bend to the right goes right", () => {
    for (let s = T.start + 20; s < T.finish - 60; s += 31) {
      const me = T.pos(s, 1.5), up = upAt(T, s), a = T.at(s + 15), m = toMap(up, me, a.x, a.z); expect(m.v, `${s}`).toBeGreaterThan(8); const far = T.at(s + 40), hand = T.pos(s, 5), h = toMap(up, me, hand.x, hand.z); expect(h.u, "d > 0 is the left hand").toBeLessThan(0);
      const turn = Math.atan2(Math.sin(T.at(s + 40).h - T.at(s).h), Math.cos(T.at(s + 40).h - T.at(s).h)); if (Math.abs(turn) > 0.5 && Math.sign(T.at(s + 10).k) === Math.sign(T.at(s + 30).k)) expect(Math.sign(toMap(up, T.at(s), far.x, far.z).u), `${s}`).toBe(-Math.sign(turn));
    }
  });
  it("colours the sharpest bends most and leaves straights plain", () => {
    const at = (i: number) => Math.abs(T.at(i * STEP).k), by = [0, 1, 2].map((c) => [...road.bend.keys()].filter((i) => road.bend[i] === c)), mean = by.map((l) => l.reduce((a, i) => a + at(i), 0) / l.length);
    expect(mean[0]).toBeLessThan(mean[1]!); expect(mean[1]).toBeLessThan(mean[2]!); expect(by[0]!.length / road.bend.length).toBeGreaterThan(0.5); expect(by[2]!.length).toBeGreaterThan(5); expect(road.jumps.length).toBeGreaterThan(0);
  });
});

describe("snow rally map: where it ends", () => {
  it.each(loops as [string, any][])("%s goes on over the lap line, the same road every lap", (_k: string, T: any) => {
    const road = readRoad(T), a: P[] = roadAhead(road, T.loop - 40), b: P[] = roadAhead(road, 2 * T.loop - 40); expect(a.at(-1)!.s).toBeCloseTo(T.loop - 40 + AHEAD); expect(a.length).toBe(b.length); a.forEach((p, i) => expect(Math.hypot(p.x - b[i]!.x, p.z - b[i]!.z)).toBeLessThan(0.5));
  });
  it.each(stages as [string, any][])("%s stops at the finish", (_k: string, T: any) => { const road = readRoad(T); expect(roadAhead(road, T.finish - 50).at(-1).s).toBe(T.finish); expect(roadAhead(road, T.finish + 100)).toEqual([]); });
  it("stops at the line of a qualifying lap", () => { const T: any = loops[0]![1], end = 66 + T.loop, road = readRoad(T, end); expect(roadAhead(road, end - 100).at(-1).s).toBe(end); expect(Math.max(...road.jumps)).toBeLessThan(end); });
});

describe("snow rally map: the drawing", () => {
  const keep = { document: (globalThis as any).document, RO: (globalThis as any).ResizeObserver }; let calls: [string, number[]][] = [], reads = 0, size: (e: unknown) => void = () => {};
  beforeAll(() => {
    const g = new Proxy({}, { get: (_t, k: string) => (...a: number[]) => { calls.push([k, a]); }, set: () => true });
    const el = () => ({ style: {}, setAttribute() {}, append() {}, remove() {}, getContext: () => g, getBoundingClientRect() { reads++; }, get offsetWidth() { reads++; return 1; }, get clientWidth() { reads++; return 1; } });
    (globalThis as any).document = { createElement: el }; (globalThis as any).ResizeObserver = class { constructor(f: (e: unknown) => void) { size = f; } observe() {} disconnect() {} };
  });
  afterAll(() => { (globalThis as any).document = keep.document; (globalThis as any).ResizeObserver = keep.RO; });
  it("keeps the whole stretch inside the frame, at most 30 times a second, without reading the page", () => {
    for (const [k, T] of tracks as any) {
      const m = makeMinimap({ root: { append() {} } }); m.set(T); size([{ contentRect: { width: 116, height: 124 } }]); let now = 1000, n = 0, out = 0, all = 0;
      for (let s = T.start; s < T.finish + 60; s += 0.75) { const p = T.pos(s, 2); calls = []; now += 1000 / 60; if (m.draw({ s, x: p.x, z: p.z, h: p.h }, [{ s: s + 20, x: p.x, z: p.z }], now)) { n++; for (const [c, a] of calls) if (c === "lineTo" || c === "moveTo") { if (Math.abs(a[0]!) < 10 && Math.abs(a[1]!) < 10) continue; all++; if (!(a[0]! >= 0 && a[0]! <= 116 && a[1]! >= 0 && a[1]! <= 124)) out++; } } }
      expect(n / ((now - 1000) / 1000), k).toBeLessThan(31); expect(n / ((now - 1000) / 1000), k).toBeGreaterThan(25); expect(out / all, k).toBeLessThan(0.02); m.show(false); expect(m.draw({ s: 50, x: 0, z: 0, h: 0 }, [], now + 1e3)).toBe(false);
    }
    expect(reads).toBe(0);
  }, 20_000);
  it("never takes a touch and says nothing", () => { expect(CSS).toMatch(/\.mm\{[^}]*pointer-events:none/); expect(readFileSync(new URL("../productions/games/snow-rally/src/minimap.js", import.meta.url), "utf8")).not.toMatch(/fillText|innerHTML|[\u2013\u2014]/); });
});
