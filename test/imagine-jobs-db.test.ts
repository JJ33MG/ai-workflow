// Grok Imagine job records against a real PostgreSQL (skipped without TEST_DATABASE_URL). 23 Dec: five video shots
// started in parallel lost one job record (read-modify-write without a lock), so its status answered "onbekende
// video-opdracht" although xAI made and billed the shot. Every parallel save must keep every job.
import { describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("imagine job records (DB)", async () => {
  const { db, getSetting } = await import("../src/db.js");
  const im = await import("../src/lib/imagine.js");

  it("keeps every job when five are saved at the same time", async () => {
    await db.setting.deleteMany({ where: { key: "imagine.jobs" } });
    const t = "2026-12-23T15:00:00.000Z";
    await Promise.all([1, 2, 3, 4, 5].map((i) => im.saveJob({ requestId: `r${i}`, estimateCents: 10, startedAt: t, agentId: "x", note: "", businessId: "roadgem" } as never)));
    const all = (await getSetting<Record<string, unknown>>("imagine.jobs")) ?? {};
    expect(Object.keys(all).sort()).toEqual(["r1", "r2", "r3", "r4", "r5"]);
  });
});
