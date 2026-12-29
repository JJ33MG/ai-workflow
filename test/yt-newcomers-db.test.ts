// The nightly search for example channels against a real PostgreSQL (skipped without TEST_DATABASE_URL); YouTube and Claude faked.
import { beforeEach, describe, expect, it } from "vitest";
import { NICHE_QUERIES } from "../src/lib/ytNewcomers.js";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const NOW = new Date("2026-12-29T14:00:00Z");
const ago = (d: number) => new Date(NOW.getTime() - d * 86_400_000).toISOString();
const ch = (id: string, age: number, views: number, videos = 10) => ({ id, title: id, uploads: `UU${id}`, subscribers: 100, videos, createdAt: ago(age), views, country: null, about: "" });
const vid = (id: string, d: number, views: number, seconds = 600) => ({ id, title: id, publishedAt: ago(d), seconds, views });

describe.skipIf(!url)("the nightly step (DB)", async () => {
  const { getSetting, setSetting } = await import("../src/db.js");
  const { newcomersNightly } = await import("../src/agents/ytNewcomers.js");
  beforeEach(async () => { for (const k of ["youtube.newcomers", "youtube.newcomers.judged", "youtube.referenceChannels"]) await setSetting(k, null); });
  it("fills the empty reference lists with what fits, asks the model once per channel, keeps Jarne's channel", async () => {
    await setSetting("youtube.referenceChannels", { "black-box-files": ["@mine"] });
    const good = "UC" + "g".repeat(22), bad = "UC" + "b".repeat(22);
    let asked = 0;
    const log = { info: async () => undefined, warn: async () => undefined } as never;
    const api = { access: async () => ({ auth: { key: "k" }, via: "t" }), search: async (_a: unknown, q: string) => (NICHE_QUERIES["black-box-files"].queries.includes(q) ? [good, bad] : []),
      profiles: async (_a: unknown, ids: string[]) => ids.map((i) => ch(i, 30, 100_000)), uploads: async (_a: unknown, u: string) => [u], videos: async (_a: unknown, [u]: string[]) => [1, 4, 8, 12, 20].map((d) => vid(`${u}${d}`, d, 9000, 1500)) } as never;
    const json = (async () => { asked++; return { channels: [{ id: good, fits: true, why: "ok" }, { id: bad, fits: false, why: "recap" }] }; }) as never;
    const run = () => newcomersNightly({}, { log, taskId: undefined as never }, { api, json, now: NOW });
    expect(await run()).toMatchObject({ "black-box-files": 1, whatif: 0, failed: 0 });
    await run();
    expect(asked).toBe(1);
    expect((await getSetting<Record<string, { input: string }[]>>("youtube.referenceChannels"))!["black-box-files"].map((r) => r.input)).toEqual(["@mine", good]);
  });
});
