// The small server summary behind "Vandaag" (Jarne, 16 Dec): Crash Explainer's mails, replies and orders, the
// Datawinkel's users and runs, and YouTube views of the last 7 days per channel; and the business of every lesson and
// decision on /api/dashboard, so stopped or parked businesses can be folded away. Needs TEST_DATABASE_URL.
import { afterAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("Vandaag summary (database)", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const { todayFigures } = await import("../src/lib/today.js");
  const MARK = "today-test";
  const reset = async () => {
    await db.crashEmail.deleteMany({ where: { lead: { source: MARK } } });
    await db.crashLead.deleteMany({ where: { source: MARK } });
    await db.crashOrder.deleteMany({ where: { caseSummary: MARK } });
    await db.knowledge.deleteMany({ where: { title: { startsWith: MARK } } });
    await db.approval.deleteMany({ where: { title: { startsWith: MARK } } });
    await db.setting.deleteMany({ where: { key: "youtube.stats" } });
  };
  afterAll(reset);

  it("counts mails, replies and orders, and sums views per channel", async () => {
    await reset();
    const now = new Date("2026-12-16T12:00:00Z");
    const day = 86_400_000;
    const before = await todayFigures(now, { apify: async () => ({ actors: [] }) });
    const lead = (n: number, status: string) => db.crashLead.create({ data: { firmName: `F${n}`, email: `t${n}@${MARK}.test`, website: "x", sourceUrl: "x", source: MARK, status } });
    const [a, b, c] = await Promise.all([lead(1, "sent"), lead(2, "replied"), lead(3, "new")]);
    await db.crashEmail.createMany({ data: [
      { leadId: a.id, subject: "s", body: "b", status: "sent", sentAt: new Date(now.getTime() - 2 * day) },
      { leadId: b.id, subject: "s", body: "b", status: "sent", sentAt: new Date(now.getTime() - 10 * day) },
      { leadId: c.id, subject: "s", body: "b", status: "draft" },
    ] });
    await db.crashOrder.createMany({ data: [
      { firmName: "F", email: "o@x.test", caseSummary: MARK, filesLink: "x", status: "new", paidAt: now },
      { firmName: "F", email: "o@x.test", caseSummary: MARK, filesLink: "x", status: "cancelled" },
    ] });
    await setSetting("youtube.stats", { at: now.toISOString(), channels: [
      { business: "the-sticks", title: "The Sticks", list: [{ week: 100 }, { week: 20 }, { week: null }] },
      { business: "whatif", title: "What If", error: "token weg", list: [] },
    ] });
    const apify = async () => ({ actors: [
      { status: "live", live: { isPublic: true, users30d: 9, totalRuns: 400 } },
      { status: "building", live: null },
    ] });
    const f = await todayFigures(now, { apify: apify as never });
    expect(f.crash.sent7d - before.crash.sent7d).toBe(1);
    expect(f.crash.sentTotal - before.crash.sentTotal).toBe(2);
    expect(f.crash.replies - before.crash.replies).toBe(1);
    expect(f.crash.orders - before.crash.orders).toBe(1);
    expect(f.crash.paidOrders - before.crash.paidOrders).toBe(1);
    expect(f.datawinkel).toEqual({ live: 1, actors: 2, users30d: 9, runs: 400 });
    expect(f.youtube.channels).toEqual([
      { business: "the-sticks", title: "The Sticks", week: 120, error: null },
      { business: "whatif", title: "What If", week: null, error: "token weg" },
    ]);
  });

  it("survives a Datawinkel that cannot be reached", async () => {
    const f = await todayFigures(new Date(), { apify: async () => { throw new Error("offline"); } });
    expect(f.datawinkel).toBeNull();
    expect(f.errors).toContain("Datawinkel: offline");
  });

  it("gives every lesson and decision on the dashboard its business", async () => {
    const { syncAgents } = await import("../src/agents/index.js");
    const { buildDashboard } = await import("../src/dashboard.js");
    await syncAgents();
    await db.knowledge.create({ data: { agentId: "marketing", kind: "lesson", title: `${MARK} etsy`, body: "x", tags: ["etsy", "stats"] } });
    await db.approval.create({ data: { agentId: "crash-explainer", kind: "x", title: `${MARK} beslissing`, details: "", payload: {} } });
    const d = await buildDashboard();
    expect(d.knowledge.find((k) => k.title === `${MARK} etsy`)?.businessId).toBe("etsy-pod");
    expect(d.approvals.find((a) => a.title === `${MARK} beslissing`)?.businessId).toBe("crash-explainer");
  }, 60_000);
});
