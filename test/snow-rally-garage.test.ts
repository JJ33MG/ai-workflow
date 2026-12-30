// Nordlight Rally, the garage: opening cars, tuning, the save, how the cars compare on the real physics and what their bodies fill.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain JavaScript module of the game, no types
import * as G from "../productions/games/snow-rally/src/garage.js";
// @ts-expect-error plain JavaScript module of the game, no types
import { BODY_KEYS, carModel, shapeOf } from "../productions/games/snow-rally/src/bodies.js";
// @ts-expect-error plain JavaScript module of the game, no types
import { HW, HL } from "../productions/games/snow-rally/src/contact.js";
// @ts-expect-error plain JavaScript module of the game, no types
import { ORDER, courseOf } from "../productions/games/snow-rally/src/courses.js";
// @ts-expect-error plain JavaScript module of the game, no types
import { LEVEL_KEYS, medalFor, medalTimes } from "../productions/games/snow-rally/src/logic.js";
// @ts-expect-error plain JavaScript module of the game, no types
import { SPEC, referenceRun } from "../productions/games/snow-rally/src/physics.js";
// @ts-expect-error plain JavaScript module of the game, no types
import { makeTrack } from "../productions/games/snow-rally/src/track.js";
// @ts-expect-error plain JavaScript module of the game, no types
import { mean, solo } from "../productions/games/snow-rally/tools/garage.mjs";

type Spec = Record<string, number>;
const KEYS: string[] = G.CARS.map((c: { key: string }) => c.key), WORLDS: string[] = G.WORLD_KEYS, fresh = G.newGarage();
const OLD_BRAKKA = { vmax: 0.985, accel: 0.99, brake: 1.15, grip: 0.99, ice: 1.2, rough: 1, hand: 1, turn: 0.96, mass: 1.1 }; // as it was when it hung
const everything = () => G.award(fresh, { medals: 36 }).garage;

describe("snow rally garage: cars and numbers", () => {
  it("the first car with its first settings is exactly today's car, in every world", () => {
    for (const w of [null, ...WORLDS]) expect(G.specOf(fresh, w)).toEqual(SPEC);
    expect(G.liveryOf(fresh)).toMatchObject({ paint: "#00979b", second: "#00979b", stripe: "#f4502f", rim: "#f8efdc", trim: "#0c3f49", num: "27", name: "NORDLIGHT" });
    expect(shapeOf("pikko")).toBeUndefined();
  });
  it("never leaves a car rocking against a bank: these two runs once hung until the time limit", async () => {
    // @ts-expect-error plain JavaScript module of the game, no types
    const { solo } = await import("../productions/games/snow-rally/tools/garage.mjs");
    for (const [k, car, seed] of [["gorge", "brakka", 41], ["aurora", "vindra", 10]] as const) { const T = makeTrack(courseOf(k)), r = solo(T, { ...G.specOf(fresh, T.world ?? "snow", car), ...(car === "brakka" ? OLD_BRAKKA : {}) }, "beginner", seed); expect(r.done, k).toBe(true); }
  });
  it("no car is better than another in everything", () => {
    const all = (k: string) => WORLDS.flatMap((w) => { const { mass: _m, ...s } = G.specOf(fresh, w, k) as Spec; return Object.values(s); });
    for (const a of KEYS) for (const b of KEYS) if (a !== b) expect(all(a).some((v, i) => v < all(b)[i]!), `${a} against ${b}`).toBe(true);
  });
  it("every setting gives something and takes something, and no mix leaves the safe range", () => {
    for (const t of G.TUNES) for (const o of t.options) if (o.key !== t.base) {
      const g = G.change(fresh, { [t.key]: o.key }), d = WORLDS.flatMap((w) => { const s = G.specOf(g, w) as Spec; return Object.values(s).map((v) => v - 1); });
      expect(Math.max(...d), `${t.key} ${o.key}`).toBeGreaterThan(0.01); expect(Math.min(...d), `${t.key} ${o.key}`).toBeLessThan(-0.01);
      expect(JSON.stringify(G.barsOf(g)), `${t.key} ${o.key} is seen in a bar`).not.toBe(JSON.stringify(G.barsOf(fresh)));
    }
    const [A, B, C, D] = G.TUNES.map((t: { options: { key: string }[] }) => t.options.map((o) => o.key));
    for (const k of KEYS) for (const gear of A) for (const tyre of B) for (const susp of C) for (const brake of D) { const g = G.change(everything(), { gear, tyre, susp, brake }, k); for (const w of WORLDS) for (const [n, v] of Object.entries(G.specOf(g, w, k) as Spec)) { const [lo, hi] = G.SAFE[n]; expect(v >= lo && v <= hi).toBe(true); } }
  });
});

describe("snow rally garage: opening cars", () => {
  it("needs medals only, the first new car after two, and always shows the next goal", () => {
    let g = fresh; const opened: number[] = [];
    for (let medals = 0; medals <= ORDER.length * LEVEL_KEYS.length; medals++) { const r = G.award(g, { medals }); g = r.garage; if (r.unlocked.length) opened.push(medals); const n = G.nextGoal(g, { medals }); if (g.open.length < 6) { expect(n.missing).toBeGreaterThan(0); expect(n.missing).toBeLessThanOrEqual(6); } else expect(n).toBeNull(); }
    expect(opened).toEqual([2, 5, 9, 14, 20]); expect(G.nextGoal(fresh, { medals: 1 }).text).toBe("1 more medal"); expect(G.nextGoal(fresh, { medals: 0 }).text).toBe("2 more medals");
  });
  it("never closes a car again and only drives an open one", () => {
    const g = G.award(fresh, { medals: 5 }).garage; expect(g.open).toEqual(["pikko", "brakka", "skarv"]); expect(G.award(g, { medals: 0 }).garage.open).toEqual(g.open);
    expect(G.choose(g, "vindra").car).toBe("pikko"); expect(G.choose(g, "skarv").car).toBe("skarv"); expect(G.hasNew(g)).toBe(true); expect(G.hasNew(G.markSeen(g))).toBe(false);
  });
  it("counts the medals of the twelve courses, not the daily one", () => {
    const store: Record<string, string> = { "medal.aurora-2.beginner": "gold", "medal.aurora-2.amateur": "bronze", "medal.daily-2026-12-30.beginner": "gold" };
    expect(G.countMedals((k: string, d: unknown) => store[k] ?? d, ORDER, LEVEL_KEYS)).toEqual({ medals: 2 });
  });
});

describe("snow rally garage: the save", () => {
  it("survives being written and read, and repairs anything broken", () => {
    const g = G.change(G.choose(everything(), "bjarg"), { paint: "blue", num: 77, tyre: "mud", susp: "soft" }); expect(G.cleanGarage(JSON.parse(JSON.stringify(g)))).toEqual(g); expect(G.setupOf(g).num).toBe(77); expect(fresh.cars).toEqual({});
    for (const bad of [null, 5, "x", [], { car: "tank", open: "all" }, { open: ["vindra", "tank"], car: "bjarg", cars: { vindra: { num: 1e9, paint: "<b>", tune: { gear: "warp" } }, tank: {} } }, { cars: 3 }]) { const c = G.cleanGarage(bad); expect(c.open).toContain("pikko"); expect(c.car).toBe("pikko"); for (const k of KEYS) for (const v of Object.values(G.specOf(c, "snow", k))) expect(Number.isFinite(v)).toBe(true); }
  });
});

describe("snow rally garage: on the road", () => {
  const T = Object.fromEntries(["aurora", "eight", "barn", "crater"].map((k) => [k, makeTrack(courseOf(k))])), RUNS = 8, time = (key: string, k: string, g = fresh) => mean(T[k], G.specOf(g, courseOf(k).world, key), "average", RUNS).t as number;
  it("all six stay within a few percent for an average driver, and each world has its own car that beats the starter", () => {
    const t = Object.fromEntries(KEYS.map((c) => [c, Object.keys(T).map((k) => time(c, k))])), total = KEYS.map((c) => t[c]!.reduce((a, b) => a + b, 0));
    expect(Math.max(...total) / Math.min(...total)).toBeLessThan(1.03);
    Object.keys(T).forEach((k, i) => { const all = KEYS.map((c) => t[c]![i]!); expect(Math.max(...all) / Math.min(...all), k).toBeLessThan(1.055); });
    ["brakka", "skarv", "langfar", "bjarg"].forEach((c, i) => expect(t[c]![i]!, `${c} at home`).toBeLessThan(t.pikko![i]!));
  }, 30_000);
  it("the first two races of an average player on Beginner both give a medal, so the first car opens then", () => {
    for (const k of ["aurora", "eight"]) { const ref = referenceRun(T[k]).time; for (const seed of [1, 2, 3]) expect(medalFor(solo(T[k], SPEC, "average", seed).t, medalTimes(ref, "beginner")), k).not.toBeNull(); }
  }, 30_000);
});

describe("snow rally garage: bodies", () => {
  const point = (key: string) => { const g = key === "pikko" ? carModel(G.liveryOf(fresh), { ghost: true }).body.children[0].geometry : shapeOf(key)(null, G.liveryOf(everything(), key)); return g.attributes.position as { count: number; getX(i: number): number; getY(i: number): number; getZ(i: number): number }; };
  const seen = Object.fromEntries(KEYS.map((k) => [k, point(k)])), aerial = 1.62;
  it("fill the outline that hits things: nothing sticks out more than 8 cm, no side is more than 12 cm short", () => {
    for (const k of KEYS) { const p = seen[k]!, e = { x: 0, front: 0, back: 0, out: 0, long: 0 };
      for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)), y = p.getY(i), z = p.getZ(i); if (y < 0.75) { e.x = Math.max(e.x, x); e.front = Math.max(e.front, z); e.back = Math.max(e.back, -z); } if (y < aerial) { e.out = Math.max(e.out, x - HW); e.long = Math.max(e.long, Math.abs(z) - HL); } }
      e.x = Math.max(e.x, 0.785 + 0.115); expect(e.out, `${k} wide`).toBeLessThan(0.08); expect(e.long, `${k} long`).toBeLessThan(k === "pikko" ? 0.12 : 0.08) /* the tip of today's exhaust */; expect(HW - e.x, `${k} width`).toBeLessThan(0.12); expect(HL - e.front, `${k} front`).toBeLessThan(0.12); expect(HL - e.back, `${k} back`).toBeLessThan(0.12); }
  });
  it("are one mesh each, no heavier than today's car by more than a tenth", () => { for (const k of BODY_KEYS) { expect(seen[k]!.count).toBeLessThanOrEqual(seen.pikko!.count * 1.1); for (let i = 0; i < seen[k]!.count; i += 7) expect(Number.isFinite(seen[k]!.getY(i))).toBe(true); } });
  it("are six different side views", () => {
    const roof = (k: string) => { const p = seen[k]!, r = Array(22).fill(0) as number[]; for (let i = 0; i < p.count; i += 3) { const y = [0, 1, 2].map((j) => p.getY(i + j)), z = [0, 1, 2].map((j) => p.getZ(i + j)); if (Math.max(...y) > aerial) continue; const a = Math.max(0, Math.floor((Math.min(...z) + 2.2) * 5)), b = Math.min(21, Math.floor((Math.max(...z) + 2.2) * 5)); for (let q = a; q <= b; q++) r[q] = Math.max(r[q]!, Math.min(...y)); } return r; }, R = KEYS.map(roof);
    for (let a = 0; a < 6; a++) for (let b = 0; b < a; b++) expect(R[a]!.reduce((s, y, i) => s + Math.abs(y - R[b]![i]!), 0) / 22, `${KEYS[a]} ${KEYS[b]}`).toBeGreaterThan(0.05);
  });
});

it("snow rally garage: the texts are plain and short, without long dashes", () => {
  const src = ["garage.js", "garage-ui.js", "bodies.js"].map((f) => readFileSync(new URL(`../productions/games/snow-rally/src/${f}`, import.meta.url), "utf8")).join(""); expect(src).not.toMatch(/[\u2013\u2014]/); expect(src).not.toMatch(/innerHTML|https?:\/\/(?!www\.w3\.org)/);
  for (const c of G.CARS) expect(c.line.length).toBeLessThan(48); for (const t of G.TUNES) for (const o of t.options) expect(o.line.length).toBeLessThan(48);
});
