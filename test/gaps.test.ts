// Jarne, 31 Dec: the Onderzoeker looks for the holes in the Brain itself and closes them.
import { describe, expect, it } from "vitest";
const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const { findGaps, gapFindings } = await import("../src/lib/gaps.js");
const now = new Date("2027-01-10T12:00:00Z"), ago = (h: number) => new Date(now.getTime() - h * 3_600_000);
const none = { now, jobs: [], waiting: [], work: [], unmeasured: [], chainless: [] };
const job = { key: "a:x", label: "elk uur", staleAfterMin: 120, knownSince: ago(500) };
const item = { key: "seo:1", title: "T", impact: "high", status: "open", since: ago(1), cameBack: false };
describe("holes in the Brain", () => {
  it("a healthy Brain has none", () => {
    expect(findGaps({ ...none, jobs: [{ ...job, lastDone: ago(1) }], waiting: [{ key: "a:x", since: ago(1) }], work: [item] })).toEqual([]);
  });
  it("sees a silent job, but gives a new one its time", () => {
    expect(findGaps({ ...none, jobs: [{ ...job, lastDone: ago(5) }] })[0]).toMatchObject({ key: "job:a:x" });
    expect(findGaps({ ...none, jobs: [{ ...job, lastDone: null }] })[0].problem).toMatch(/nooit/);
    expect(findGaps({ ...none, jobs: [{ ...job, lastDone: null, knownSince: ago(1) }] })).toEqual([]);
  });
  it("sees a stuck queue, heavy work nobody took, half work and what came back", () => {
    const keys = findGaps({ ...none, waiting: [{ key: "a:x", since: ago(3) }], work: [{ ...item, since: ago(50) }, { ...item, status: "doing", since: ago(80) }, { ...item, key: "seo:2", cameBack: true }] }).map((g) => g.key);
    expect(keys).toEqual(["queue", "unsolved", "half", "back:seo:2"]);
  });
  it("sees a business nobody follows, and every hole is work without a question", () => {
    const g = findGaps({ ...none, chainless: [{ businessId: "x", name: "X" }], unmeasured: [{ businessId: "y", name: "Y", steps: ["klanten"] }] });
    expect(g.map((x) => x.key)).toEqual(["nochain:x", "blind:y"]);
    expect(gapFindings(g).every((f) => f.autonomy === "zelf" && f.key.startsWith("gap:"))).toBe(true);
  });
});
describe.skipIf(!url)("from the database", async () => {
  const { db } = await import("../src/db.js");
  const { readGaps } = await import("../src/agents/gaps.js");
  const { syncAgents } = await import("../src/agents/index.js");
  it("finds a task that never started, and right after the first look no job is called silent", async () => {
    await syncAgents();
    await db.setting.deleteMany({ where: { key: "gaps.jobsKnownSince" } });
    const t = await db.task.create({ data: { agentId: "debug", type: "check", runAfter: new Date(Date.now() - 5 * 3_600_000) } });
    const gaps = await readGaps();
    await db.task.delete({ where: { id: t.id } });
    expect(gaps.some((g) => g.key === "queue")).toBe(true);
    expect(gaps.filter((g) => g.problem.startsWith("Nog nooit"))).toEqual([]);
    expect(gaps.filter((g) => g.key.startsWith("nochain:"))).toEqual([]);
  });
});
