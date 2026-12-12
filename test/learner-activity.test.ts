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
  it("gives the dashboard everything in one call: scoreboard, model, lessons, post-mortems, signals, advice", async () => {
    const { learnerReport } = await import("../src/agents/learnerView.js");
    const now = new Date();
    await db.journalEntry.create({ data: { key: "sig:r1", domain: "trade", kind: "signal", symbol: "X", label: "XCOIN", market: "solana", at: now, features: {}, score: 72, decision: "enter", reason: "instappen (72): liquiditeit boven $1M +20", scoredAt: now } });
    await db.lesson.create({ data: { domain: "crypto", key: "trend=onder", label: "onder het 200-daags gemiddelde", origin: "patroon", direction: "lose", status: "kept", n: 40, winRate: 0.3, baseWinRate: 0.5, keptAt: now, testFrom: now } });
    const r = await learnerReport(now);
    expect(r.signals[0]).toMatchObject({ label: "XCOIN", decision: "enter", score: 72 });
    expect(r.lessons[0]).toMatchObject({ domain: "crypto", status: "kept", direction: "lose", n: 40 });
    expect(r.scoreboard.readiness).toMatchObject({ needed: 3, ready: false });
    expect(r.advice.map((a) => a.domain)).toEqual(["crypto", "stock"]);
    expect(r.journal).toContainEqual({ domain: "trade", kind: "signal", n: 1 });
    expect(r.activity.today.signalsScored).toBe(1);
  });
  it("a failed job is no longer 'busy' and shows in the feed as a warning", async () => {
    const { agents } = await import("../src/agents/index.js");
    const { learnerAgent } = await import("../src/agents/learner.js");
    expect(agents.get("learner")).toBe(learnerAgent);
    await busy("model opnieuw trainen");
    const { failed } = await import("../src/agents/learnerActivity.js");
    await failed("hertrainen", "database weg");
    expect(await loadActivity()).toMatchObject({ busy: false, now: expect.stringMatching(/hertrainen mislukte: database weg/) });
    const log = await db.log.findFirstOrThrow({ where: { agentId: "learner" }, orderBy: { createdAt: "desc" } });
    expect(log).toMatchObject({ level: "warn" });
  });
});
