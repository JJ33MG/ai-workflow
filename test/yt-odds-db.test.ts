// The daily step of the subject study against a real PostgreSQL (skipped without TEST_DATABASE_URL); YouTube and Claude faked.
import { beforeEach, describe, expect, it } from "vitest";
import type { OddsState } from "../src/lib/ytOdds.js";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const D0 = new Date("2026-12-30T08:24:30Z"), day = (n: number, s = 0) => new Date(D0.getTime() + n * 86_400_000 - s * 1000);
const iso = (d: number) => new Date(D0.getTime() - d * 86_400_000).toISOString();

describe.skipIf(!url)("the subject study (DB)", async () => {
  const { getSetting, setSetting } = await import("../src/db.js");
  const { oddsTask } = await import("../src/agents/ytOdds.js");
  const ctx = { log: { info: async () => undefined, warn: async () => undefined } as never, taskId: undefined as never };
  const state = async () => (await getSetting<OddsState>("youtube.odds"))!;
  const views: Record<string, number | null> = { flop: 3, win: 9000, odd: 50 };
  let q = 0;
  const api = (over = {}) => ({ access: async () => ({ auth: { key: "k" }, via: "t" }), sample: async () => (q++ === 0 ? ["win", "flop", "odd"] : []),
    profiles: async (_a: unknown, ids: string[]) => ids.map((id) => ({ id, title: id, uploads: id, subscribers: 1, videos: 1, createdAt: iso(30), views: 0, country: null, about: "a million fans" })),
    uploads: async (_a: unknown, u: string) => [u], videos: async (_a: unknown, ids: string[]) => ids.filter((i) => views[i] != null).map((id) => ({ id, title: `Video ${id}`, publishedAt: iso(4), seconds: 900, views: views[id]! })), ...over }) as never;
  const prompts: string[] = [];
  const json = (async (o: { prompt: string; model: string }) => { prompts.push(o.prompt); const first = prompts.length === 1; return { channels: [{ id: "win", fits: true }, { id: "flop", fits: true }, { id: "odd", fits: first }] }; }) as never;
  beforeEach(async () => { await setSetting("youtube.odds", null); q = 0; prompts.length = 0; Object.assign(views, { flop: 3, win: 9000, odd: 50 }); });

  it("enrols without showing numbers to the judges, once a day; reads the same videos 30 days later", async () => {
    expect(await oddsTask({}, ctx, { api: api(), json, now: D0 })).toMatchObject({ added: 3, followed: 0, failed: 0 });
    expect(prompts.join()).not.toMatch(/9000|views|million/);
    expect((await state()).channels.map((c) => [c.id, c.fits])).toEqual([["win", true], ["flop", true], ["odd", null]]);
    expect(await oddsTask({}, ctx, { api: api(), json, now: day(0) })).toHaveProperty("skipped");
    views.flop = null;                                                    // deleted meanwhile
    q = 1;
    expect(await oddsTask({}, ctx, { api: api(), json, now: day(30, 20) })).toMatchObject({ followed: 3, added: 0 });   // 20 s earlier in the day still counts; 29 Jan is past the last day of new channels
    expect((await state()).channels.map((c) => c.result!.median)).toEqual([9000, 0, 50]);
  });
  it("a failed read stores nothing, never a fake zero", async () => {
    await oddsTask({}, ctx, { api: api(), json, now: D0 });
    await expect(oddsTask({}, ctx, { api: api({ videos: async () => { throw new Error("HTTP 500"); } }), json, now: day(30) })).rejects.toThrow("500");
    await expect(oddsTask({}, ctx, { api: api({ videos: async () => [] }), json, now: day(30) })).rejects.toThrow(/geen enkele/);
    expect((await state()).channels.every((c) => !c.result)).toBe(true);
  });
  it("one failed search leaves that subject for tomorrow", async () => {
    await expect(oddsTask({}, ctx, { api: api({ sample: async () => { throw new Error("quota exceeded"); } }), json, now: D0 })).rejects.toThrow(/quota/);
    expect(await getSetting("youtube.odds")).toBeNull();
  });
  it("2 Jan: no answer from the model stops after one subject, without a retry, so the quota stays for the uploads", async () => {
    const broke = (async () => { throw new Error('400 {"error":{"message":"Your credit balance is too low"}}'); }) as never;
    const r = await oddsTask({}, ctx, { api: api(), json: broke, now: D0 }) as { units: number; failed: number };
    expect(r).toMatchObject({ added: 0, failed: 1 });
    expect(r.units).toBeLessThan(700);
    expect(await getSetting("youtube.odds")).toBeNull();
  });
  it("the quick look stores its own data, stays within its budget and leaves the study alone", async () => {
    const { oddsQuickTask } = await import("../src/agents/ytOdds.js");
    const many = Array.from({ length: 900 }, (_, i) => `c${i}`);
    Object.assign(views, Object.fromEntries(many.map((m) => [m, 7])));
    let i = 0;
    const r = await oddsQuickTask({}, ctx, { api: api({ sample: async () => many.slice(i, (i += 75)) }), json: (async () => ({ channels: [] })) as never, now: D0 });
    expect(r.units).toBeLessThanOrEqual(1700);
    expect(await getSetting("youtube.odds")).toBeNull();
    const kept = (await getSetting<{ channels: { topic: string }[] }>("youtube.odds.quick"))!.channels, per = [...new Set(kept.map((c) => c.topic))].map((t) => kept.filter((c) => c.topic === t).length);
    expect(Math.max(...per) - Math.min(...per)).toBeLessThanOrEqual(1);
  });
});
