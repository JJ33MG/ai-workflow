// What the learning trader is doing (Jarne, 12 Dec): "nu bezig met …", the last runs, today's counts and the feed.
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("learning trader activity", async () => {
  const { db } = await import("../src/db.js");
  const { syncAgents } = await import("../src/agents/index.js");
  const { busy, done, loadActivity } = await import("../src/agents/learnerActivity.js");
  const { activityView } = await import("../src/agents/learnerView.js");
  const reset = async () => {
    await db.journalEntry.deleteMany();
    await db.lesson.deleteMany();
    await db.log.deleteMany({ where: { agentId: "learner" } });
    await db.setting.deleteMany({ where: { key: "learner.activity" } });
  };
  beforeEach(async () => { await syncAgents(); await reset(); });
  afterAll(reset);

  it("shows what it is busy with, then the finished step in the feed with today's counts", async () => {
    const now = new Date();
    await busy("model opnieuw trainen", now);
    expect(await loadActivity()).toMatchObject({ now: "model opnieuw trainen", busy: true });
    await db.journalEntry.createMany({ data: [
      { key: "sig:a1", domain: "trade", kind: "signal", symbol: "X", at: now, features: {}, decision: "enter", scoredAt: now },
      { key: "sig:a2", domain: "trade", kind: "signal", symbol: "Y", at: now, features: {}, decision: "skip", scoredAt: now },
      { key: "sig:a3", domain: "trade", kind: "signal", symbol: "Z", at: now, features: {}, decision: "skip", scoredAt: now },
    ] });
    await db.lesson.create({ data: { domain: "trade", key: "liq=>1M", label: "x", origin: "patroon", direction: "win", status: "kept", keptAt: now, testFrom: now } });
    await done("retrain", "Model opnieuw getraind op 3 gesloten trades", undefined, undefined, now);
    const v = await activityView(now);
    expect(v).toMatchObject({ busy: false, today: { signalsScored: 3, decisions: { instappen: 1, overslaan: 2, twijfel: 0 }, lessonsAdded: 1, lessonsDropped: 0 } });
    expect(v.now).toMatch(/wacht op nieuwe signalen/);
    expect(v.lastRetrain?.summary).toMatch(/Model opnieuw getraind/);
    expect(v.feed[0].message).toMatch(/Model opnieuw getraind/);
    expect(v.lastSignalAt).not.toBeNull();
    expect(Object.keys(v.next)).toContain("postmortem");
  });
});
