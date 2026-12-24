// Planner watch (Jarne, 24 Dec: "dit mag echt niet nog eens gebeuren… er zijn redelijk wat bezoekers bijgekomen die
// gewoon geen trip konden plannen"): the Anthropic credit ran out at ~23:00 UTC on 23 Dec, the planner failed ~13 hours
// while the paid ads ran, and nobody was told.
import { describe, expect, it, vi } from "vitest";

vi.mock("../src/db.js", () => ({ db: {}, getSetting: async () => null, setSetting: async () => undefined }));
vi.mock("../src/lib/notify.js", () => ({ urgent: async () => undefined, toDigest: async () => undefined }));
vi.mock("../src/lib/tasks.js", () => ({ enqueueOnce: async () => undefined }));

import {
  BILLING_URL, PAUSE_REASON, creditEstimate, creditFailure, planIncident, plannerChecks, recoveryAt, shouldWarnCredit,
  type Incident, type PlannerSignals, type RoamgemPlanner,
} from "../src/lib/plannerWatch.js";
import { parseCreditBody, runPlannerWatch, type WatchDeps } from "../src/agents/plannerWatch.js";

const now = new Date("2026-12-24T00:10:00Z");
const ago = (min: number) => new Date(now.getTime() - min * 60_000);
const healthy: RoamgemPlanner = { lastOkAt: ago(120).toISOString(), lastFailAt: null, failReason: null, failed24h: 0, failedPaid24h: 0, failedCredit30m: 0, ok24h: 5, creditExhausted: false, creditExhaustedSince: null };
const out: RoamgemPlanner = { ...healthy, lastFailAt: ago(2).toISOString(), failReason: "credit_exhausted", failed24h: 6, failedPaid24h: 4, failedCredit30m: 4, ok24h: 1, creditExhausted: true, creditExhaustedSince: ago(70).toISOString() };
const sig = (p: Partial<PlannerSignals> = {}): PlannerSignals => ({ now, roamgem: healthy, roamgemAt: ago(3), brainCreditErrorAt: null, brainLastOkAt: ago(30), ...p });
const active = { status: "active" };

describe("creditFailure", () => {
  it("sees RoamGem's creditExhausted, ≥ 3 credit failures in 30 min, or the Brain's own credit error", () => {
    expect(creditFailure(sig())).toBeNull();
    expect(creditFailure(sig({ roamgem: out }))?.sources).toEqual(["roamgem"]);
    expect(creditFailure(sig({ roamgem: { ...healthy, failReason: "credit_exhausted", lastFailAt: ago(1).toISOString(), failedCredit30m: 3 } }))?.sources).toEqual(["roamgem"]);
    expect(creditFailure(sig({ roamgem: { ...healthy, failedCredit30m: 2 } }))).toBeNull();
    expect(creditFailure(sig({ roamgem: null, brainCreditErrorAt: ago(5), brainLastOkAt: ago(60) }))?.sources).toEqual(["brain"]);
    // A Brain credit error older than 6 hours, or followed by a success, is no incident.
    expect(creditFailure(sig({ brainCreditErrorAt: ago(400), brainLastOkAt: ago(500) }))).toBeNull();
    expect(creditFailure(sig({ brainCreditErrorAt: ago(10), brainLastOkAt: ago(5) }))).toBeNull();
  });
});

describe("planIncident", () => {
  it("23 Dec replayed: one urgent with the billing link, and the active ads paused with the planner reason", () => {
    const { next, actions } = planIncident(null, sig({ roamgem: out }), active);
    expect(next).toMatchObject({ status: "down", since: ago(70).toISOString(), adsPausedByUs: true, failed: 6, failedPaid: 4 });
    expect(actions.map((a) => a.kind)).toEqual(["urgent", "pause_ads"]);
    const text = (actions[0] as { text: string }).text;
    expect(text).toContain(BILLING_URL);
    expect(text).toContain("zet automatisch bijvullen aan");
    expect(text).toContain("4 via de reclame");
    expect(actions[1]).toEqual({ kind: "pause_ads", reason: PAUSE_REASON });
  });

  it("sends nothing again while the incident lasts", () => {
    const first = planIncident(null, sig({ roamgem: out }), active).next;
    const again = planIncident(first, sig({ roamgem: { ...out, failed24h: 9 }, now: new Date(now.getTime() + 300_000) }), { status: "paused", note: PAUSE_REASON });
    expect(again.actions).toEqual([]);
    expect(again.next).toMatchObject({ status: "down", failed: 9 });
  });

  it("does not pause ads that were not running", () => {
    const { next, actions } = planIncident(null, sig({ roamgem: out }), { status: "paused", note: "gepauzeerd met de knop op het dashboard" });
    expect(actions.map((a) => a.kind)).toEqual(["urgent"]);
    expect(next.adsPausedByUs).toBe(false);
  });

  it("recovers on a successful trip after the last failure, resumes only its own pause, one digest line", () => {
    const down = planIncident(null, sig({ roamgem: out }), active).next;
    const later = new Date(now.getTime() + 3_600_000);
    const back: RoamgemPlanner = { ...out, lastOkAt: new Date(later.getTime() - 60_000).toISOString() };
    const { next, actions } = planIncident(down, sig({ now: later, roamgem: back }), { status: "paused", note: PAUSE_REASON });
    expect(next.status).toBe("ok");
    expect(next.last).toMatchObject({ adsResumed: true, failed: 6 });
    expect(actions.map((a) => a.kind)).toEqual(["resume_ads", "digest"]);
    expect((actions[1] as { text: string }).text).toContain("reclame weer aangezet");
  });

  it("recovers on a successful Brain Claude call too (the credit is shared)", () => {
    const down = planIncident(null, sig({ roamgem: out }), active).next;
    const later = new Date(now.getTime() + 600_000);
    expect(recoveryAt(sig({ now: later, roamgem: out, brainLastOkAt: new Date(later.getTime() - 1000) }), new Date(down.since!))).not.toBeNull();
    // A Brain success from before RoamGem's latest credit failure proves nothing.
    expect(recoveryAt(sig({ now: later, roamgem: out, brainLastOkAt: ago(5) }), new Date(down.since!))).toBeNull();
  });

  it("never resumes a pause by Jarne or by the stop rules", () => {
    const down = planIncident(null, sig({ roamgem: out }), active).next;
    const later = new Date(now.getTime() + 3_600_000);
    const back = { ...out, lastOkAt: later.toISOString() };
    const { actions } = planIncident(down, sig({ now: later, roamgem: back }), { status: "paused", note: "gepauzeerd met de knop op het dashboard" });
    expect(actions.map((a) => a.kind)).toEqual(["digest"]);
    expect((actions[0] as { text: string }).text).toContain("reclame blijft uit");
  });

  it("after recovery, RoamGem's stale creditExhausted is no new incident; a fresh failure is", () => {
    const recovered: Incident = { status: "ok", checkedAt: now.toISOString(), recoveredAt: ago(1).toISOString() };
    expect(planIncident(recovered, sig({ roamgem: out }), active).actions).toEqual([]);
    const fresh = { ...out, lastFailAt: now.toISOString() };
    expect(planIncident(recovered, sig({ roamgem: fresh }), active).actions.map((a) => a.kind)).toEqual(["urgent", "pause_ads"]);
  });
});

describe("credit estimate", () => {
  const setting = { balanceEur: 20, setAt: new Date(now.getTime() - 3 * 86_400_000).toISOString() };
  it("balance minus Brain and RoamGem spend since it was set; low under 3 days", () => {
    const roamgem = { ...healthy, usage: { todayUsd: 1, last7dUsd: 7, last30dUsd: 7, calls7d: 50, byDay: [{ day: "2026-12-21", usd: 2, calls: 10 }, { day: "2026-12-23", usd: 2, calls: 10 }, { day: "2026-12-24", usd: 1, calls: 5 }] } };
    const e = creditEstimate({ setting, now, brainSinceEurCents: 900, brain7dEurCents: 1400, roamgem, usdToEur: 1 })!;
    expect(e.spentEur).toBe(14); // €9 Brain + $5 RoamGem since 21 Dec
    expect(e.remainingEur).toBe(6);
    expect(e.perDayEur).toBeCloseTo(4.67, 1); // spent over 3 days beats the 7-day average of €3
    expect(e.daysLeft).toBeLessThan(3);
    expect(e.low).toBe(true);
    expect(e.roamgemCounted).toBe(true);
    expect(shouldWarnCredit(e, null)).toBe(true);
    expect(shouldWarnCredit(e, { setAt: setting.setAt })).toBe(false);
  });
  it("is null without a balance, and not low with plenty left", () => {
    expect(creditEstimate({ setting: null, now, brainSinceEurCents: 0, brain7dEurCents: 0, roamgem: null, usdToEur: 0.92 })).toBeNull();
    const e = creditEstimate({ setting: { balanceEur: 100, setAt: setting.setAt }, now, brainSinceEurCents: 300, brain7dEurCents: 700, roamgem: null, usdToEur: 0.92 })!;
    expect(e.low).toBe(false);
    expect(e.roamgemCounted).toBe(false);
  });
  it("parses the balance Jarne or Claude posts", () => {
    expect(parseCreditBody({ balanceEur: "25,50" }, now)).toEqual({ balanceEur: 25.5, setAt: now.toISOString() });
    expect(parseCreditBody({ balanceEur: -1 })).toHaveProperty("error");
    expect(parseCreditBody({})).toHaveProperty("error");
  });
});

describe("plannerChecks (Systemen)", () => {
  it("shows the incident as an error with the fix and the update time", () => {
    const inc = planIncident(null, sig({ roamgem: out }), active).next;
    const [p, c] = plannerChecks({ incident: inc, roamgem: out, roamgemAt: ago(3), estimate: null, now });
    expect(p).toMatchObject({ id: "roamgem-planner", status: "error" });
    expect(p.detail).toContain("bijgewerkt om");
    expect(p.fix).toContain(BILLING_URL);
    expect(c).toMatchObject({ id: "anthropic-credit", status: "off" });
  });
  it("says plainly when RoamGem does not report the planner yet", () => {
    expect(plannerChecks({ incident: null, roamgem: null, roamgemAt: null, estimate: null, now })[0].status).toBe("off");
  });
});

describe("runPlannerWatch", () => {
  function fakeDeps(settings: Record<string, unknown>) {
    const sent: string[] = [];
    const queued: [string, Record<string, unknown>][] = [];
    const digests: string[] = [];
    const deps: WatchDeps = {
      now,
      getSetting: async <T,>(k: string) => (settings[k] ?? null) as T | null,
      setSetting: async (k, v) => void (settings[k] = v),
      brainSignals: async () => ({ creditErrorAt: ago(4), lastOkAt: ago(90) }),
      brainSpendSince: async () => 0,
      urgent: async (t) => void sent.push(t),
      digest: async (l) => void digests.push(l),
      enqueue: async (type, payload) => void queued.push([type, payload]),
    };
    return { deps, sent, queued, digests };
  }
  const log = { info: vi.fn(async () => undefined), warn: vi.fn(async () => undefined), error: vi.fn(async () => undefined) };

  it("alerts once and pauses the ads through ads_pause; a second run does nothing", async () => {
    const settings: Record<string, unknown> = { "routify.stats": { generatedAt: ago(3).toISOString(), planner: out }, "roamgem.ads.setup": { status: "active" } };
    const f = fakeDeps(settings);
    await runPlannerWatch({ log, taskId: "t1" }, f.deps);
    await runPlannerWatch({ log, taskId: "t2" }, f.deps);
    expect(f.sent).toHaveLength(1);
    expect(f.queued).toEqual([["ads_pause", { reason: PAUSE_REASON }]]);
    expect((settings["planner.incident"] as Incident).status).toBe("down");
  });

  it("warns once when the estimated credit is under 3 days", async () => {
    const settings: Record<string, unknown> = { "anthropic.credit": { balanceEur: 2, setAt: ago(60 * 24).toISOString() } };
    const f = fakeDeps(settings);
    f.deps.brainSignals = async () => ({ creditErrorAt: null, lastOkAt: ago(1) });
    f.deps.brainSpendSince = async () => 150; // €1.50 spent: €0.50 left at ≥ €0.21/day
    await runPlannerWatch({ log, taskId: "t1" }, f.deps);
    await runPlannerWatch({ log, taskId: "t2" }, f.deps);
    expect(f.sent).toHaveLength(1);
    expect(f.sent[0]).toContain("bijna op");
  });
});
