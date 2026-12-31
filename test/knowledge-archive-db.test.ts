// 31 Dec: notes of stopped businesses and overtaken notes no longer reach the agents; nothing is deleted.
import { afterAll, describe, expect, it } from "vitest";
const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
describe.skipIf(!url)("shared notes", async () => {
  const { db } = await import("../src/db.js");
  const { ARCHIVED_TAG, CURRENT_KNOWLEDGE, archiveKnowledge } = await import("../src/lib/knowledge.js");
  const ids: string[] = [];
  afterAll(async () => { await db.knowledge.deleteMany({ where: { id: { in: ids } } }); });
  it("puts away the old ones once, and keeps what still holds", async () => {
    await db.agent.upsert({ where: { id: "ceo" }, update: {}, create: { id: "ceo", name: "CEO", phase: 1 } });
    const add = async (kind: string, title: string, createdAt: string) => { const k = await db.knowledge.create({ data: { agentId: "ceo", kind, title, body: "x", tags: ["chat"], createdAt: new Date(createdAt) } }); ids.push(k.id); return k.id; };
    const old = [await add("niche", "Cat lovers", "2026-11-30"), await add("note", 'Regel: RoamGem-posts vóór de lancering vermelden "coming soon"', "2026-12-05")];
    const keep = [await add("product", "SafetyWing-reisverzekering op elke RoamGem-trip", "2026-12-05"), await add("niche", "Cat lovers", "2026-12-30")];
    expect(await archiveKnowledge()).toBeGreaterThanOrEqual(2);
    expect(await archiveKnowledge()).toBe(0);
    const left = (await db.knowledge.findMany({ where: { AND: [CURRENT_KNOWLEDGE, { id: { in: ids } }] } })).map((k) => k.id);
    expect(left.sort()).toEqual(keep.sort());
    expect((await db.knowledge.findUniqueOrThrow({ where: { id: old[0] } })).tags).toEqual(["chat", ARCHIVED_TAG]);
  });
});
