// The Verbeterlijst against a real PostgreSQL (skipped without TEST_DATABASE_URL); checks and the Crash gate faked, no
// network, no Claude. A scan turns the stores into ranked items; "zelf" items never reach Telegram; a transient failure is
// re-run once through the owning agent's existing job; a posting job, a stopped business or a paused agent is never
// started; Jarne's items get exactly one approval (with what he said before) over two scans; his tap moves the item;
// items close by themselves when the finding is gone; the work block's status, the API and the digest line; and every
// approval Jarne gets carries "Jarne zei eerder" when his words match.
import type { AddressInfo } from "node:net";
import express from "express";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const NOW = new Date("2032-01-10T04:43:00Z");
const H = 3_600_000;
const at = (h: number) => new Date(NOW.getTime() - h * H);

describe.skipIf(!url)("Verbeterlijst (DB)", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const S = await import("../src/agents/selfImprove.js");
  const { SITES, proposalsKey } = await import("../src/agents/siteMarketing.js");
  const { decide, requestApproval } = await import("../src/lib/approvals.js");
  const { resetJarneCorpus } = await import("../src/lib/jarneSaid.js");
  const { selfImproveRoutes } = await import("../src/selfImproveRoutes.js");
  const RG = SITES.find((s) => s.businessId === "roadgem")!;
  const CE = SITES.find((s) => s.businessId === "crash-explainer")!;
  const AGENTS = ["routify", "marketing", "etsy-pod", "ceo", S.IMPROVER];

  let checks = [{ id: "youtube", label: "YouTube", status: "error" as const, detail: "Token verlopen: opnieuw koppelen" }];
  const deps = () => ({ checks: async () => checks, crash: async () => ({ gateOk: true, reasons: [] as string[] }) });

  const reset = async () => {
    await db.improveItem.deleteMany({});
    await db.approval.deleteMany({ where: { OR: [{ agentId: { in: [S.IMPROVER, "zz-approve"] } }, { status: "pending" }] } });
    await db.task.deleteMany({ where: { OR: [{ createdAt: { gte: new Date("2031-12-01") } }, { agentId: { in: AGENTS }, status: { in: ["pending", "running"] } }] } });
    await db.learnDoc.deleteMany({ where: { agentId: { in: [RG.agentId, CE.agentId] }, kind: "seo" } });
    await db.learnMetric.deleteMany({ where: { agentId: S.IMPROVER } });
    await db.setting.deleteMany({ where: { OR: [{ key: proposalsKey(RG.agentId) }, { key: proposalsKey(CE.agentId) }, { key: "live.check" }, { key: { startsWith: "tg." } }] } });
    for (const id of [...AGENTS, "zz-approve"]) await db.agent.upsert({ where: { id }, create: { id, name: id, phase: 1 }, update: { enabled: true } });
    checks = [{ id: "youtube", label: "YouTube", status: "error", detail: "Token verlopen: opnieuw koppelen" }];
    resetJarneCorpus();
  };
  beforeEach(reset);
  afterAll(reset);

  async function seed() {
    await db.learnDoc.create({ data: { agentId: RG.agentId, kind: "seo", version: 1, reason: "test", body: { at: at(3).toISOString(), summary: { checked: 25, score: 61, topIssues: [{ code: "h1-missing", count: 25 }, { code: "thin-html", count: 25 }] } } } });
    await db.learnDoc.create({ data: { agentId: CE.agentId, kind: "seo", version: 1, reason: "test", body: { at: at(3).toISOString(), summary: { checked: 1, score: 92, topIssues: [{ code: "title-long", count: 1 }] } } } });
    await setSetting(proposalsKey(RG.agentId), [{ id: `${RG.agentId}~p1`, agentId: RG.agentId, businessId: "roadgem", kind: "h1", page: "https://roamgem.com/costs/a", current: null, proposed: "Amsterdam to Innsbruck by car",
      targetQuery: null, why: "w", metric: "seo_basics_ok_pct", size: "small", evidenceUrls: [], lessonKey: "taste-h1", lessonRule: "r", critic: "c", score: 7, autonomy: "after-check", status: "approved",
      createdAt: at(30).toISOString(), approvalId: null, approvedAt: at(30).toISOString(), approvedBy: "autonomie (na controle)", doneAt: null, doneNote: null, measuredAt: null, baseline: null, result: null, liftPct: null, verdict: null }]);
    const fail = (agentId: string, type: string, h: number, error: string) => db.task.create({ data: { agentId, type, status: "failed", attempts: 3, error, createdAt: at(h), updatedAt: at(h) } });
    await fail("routify", "sync_stats", 30, "fetch failed: ECONNRESET");
    await fail("routify", "sync_stats", 6, "Time-out na 15 min");
    await fail("marketing", "video_autopost", 20, "Time-out na 15 min"); // posts: never re-run by itself
    await fail("marketing", "video_autopost", 8, "Time-out na 15 min");
    await fail("etsy-pod", "sync_sales", 10, "Time-out na 15 min"); // Etsy stopped: never an item
    await fail("etsy-pod", "sync_sales", 9, "Time-out na 15 min");
    await setSetting("live.check", { at: at(80).toISOString(), mismatches: [] }); // stale -> the live check re-run
  }

  // 22 Dec (audit): the finders the list missed run in the scan, from data the Brain holds.
  it("finds drafts held after their rewrite and a learning job that failed on cut-off JSON", async () => {
    const lead = await db.crashLead.create({ data: { firmName: "Held", email: "intake@held-si.test", website: "https://held-si.test", sourceUrl: "https://held-si.test/", source: "test", status: "drafted" } });
    await db.crashEmail.create({ data: { leadId: lead.id, subject: "s", body: "b", status: "draft" } });
    await db.task.create({ data: { agentId: "marketing", type: "mkt_daily", payload: {}, status: "failed", attempts: 1, error: "Claude's answer was cut off at max_tokens twice (x)", createdAt: at(3) } });
    const { findings } = await S.gatherFindings(NOW, deps());
    const keys = findings.map((f) => f.key);
    expect(keys).toContain("crash:held-drafts");
    expect(keys).toContain("failure:cutoff:marketing:mkt_daily");
    await db.crashEmail.deleteMany({ where: { leadId: lead.id } }); await db.crashLead.delete({ where: { id: lead.id } });
  });

  // 22 Dec (Jarne parked copy-trade): an idle paper trader and the copytrader's "uitleg lukte niet" are no items any more.
  // (the idle trader itself: tested in self-improve-ops, its finding belongs to copy-trade and the scan drops it)
  it("leaves out the parked copy-trade's idle trader and its explanation warnings", async () => {
    for (const id of ["copytrade", "learner"]) await db.agent.upsert({ where: { id }, create: { id, name: id, phase: 1, enabled: false }, update: { enabled: false } });
    const logs = await Promise.all([3, 9].map((h) => db.log.create({ data: { agentId: "copytrade", level: "warn", message: "Patronen: AI-uitleg lukte niet (timeout); de cijfers staan er zonder uitleg", createdAt: at(h) } })));
    const keys = (await S.gatherFindings(NOW, deps())).findings.map((f) => f.key);
    expect(keys).not.toContain("trader:idle");
    expect(keys.filter((k) => k.startsWith("upload:warning:uitleg"))).toEqual([]);
    await db.log.deleteMany({ where: { id: { in: logs.map((l) => l.id) } } });
  });

  it("a scan: ranked items, 'zelf' started or left for the work block, never Telegram for them, Jarne asked exactly once", async () => {
    await seed();
    const r1 = await S.runSelfImprove({ now: NOW, deps: deps() });
    const items = await db.improveItem.findMany();
    const by = (k: string) => items.find((i) => i.key === k)!;
    expect(by(`seo:${RG.agentId}:h1-missing`)).toMatchObject({ autonomy: "zelf", impact: "high", status: "open" });
    expect(by(`proposal:${RG.agentId}~p1`)).toMatchObject({ autonomy: "zelf", status: "open" });
    expect(by(`seo:${CE.agentId}:title-long`)).toMatchObject({ autonomy: "zelf" }); // visible, but no longer Jarne's (22 Dec)
    expect(by("check:youtube")).toMatchObject({ autonomy: "jarne", impact: "high" });
    expect(items.some((i) => i.key.startsWith("failure:etsy-pod"))).toBe(false);
    // Auto-start: the transient RoamGem job and the stale live check, once; the posting job stays for the work block.
    expect(r1.started.sort()).toEqual(["ceo:live_check", "routify:sync_stats"]);
    expect(by("failure:routify:sync_stats")).toMatchObject({ status: "doing" });
    expect(by("failure:routify:sync_stats").autoStartedAt).not.toBeNull();
    expect(by("failure:marketing:video_autopost")).toMatchObject({ status: "open" });
    expect(by("failure:marketing:video_autopost").statusNote).toMatch(/^werkblok: .*nooit vanzelf/);
    expect(await db.task.count({ where: { agentId: "routify", type: "sync_stats", status: "pending" } })).toBe(1);
    expect(await db.task.count({ where: { agentId: "marketing", type: "video_autopost", status: "pending" } })).toBe(0);
    expect(await db.task.count({ where: { agentId: "etsy-pod", status: "pending" } })).toBe(0);
    // Telegram: only Jarne's item (his own login), as an approval; none for any "zelf" item.
    const approvals = await db.approval.findMany({ where: { agentId: S.IMPROVER } });
    expect(approvals.map((a) => (a.payload as { key: string }).key).sort()).toEqual(["check:youtube"]);
    expect(approvals.every((a) => a.details.includes("Waarom bij jou:"))).toBe(true);
    expect(r1.askedJarne).toBe(1);

    // Second scan: nothing new for Jarne, nothing started twice.
    const r2 = await S.runSelfImprove({ now: new Date(NOW.getTime() + H), deps: deps() });
    expect(r2.askedJarne).toBe(0);
    expect(r2.started).toEqual([]);
    expect(await db.approval.count({ where: { agentId: S.IMPROVER } })).toBe(1);
    expect(await db.task.count({ where: { agentId: "routify", type: "sync_stats", status: "pending" } })).toBe(1);
  });

  it("a paused agent is never started; Jarne's tap moves his item; gone findings close; reopen; the work block's status", async () => {
    await seed();
    await db.agent.update({ where: { id: "routify" }, data: { enabled: false } });
    const r = await S.runSelfImprove({ now: NOW, deps: deps() });
    expect(r.started).toEqual(["ceo:live_check"]);
    expect(await db.task.count({ where: { agentId: "routify", status: "pending" } })).toBe(0);

    const yt = await db.improveItem.findUniqueOrThrow({ where: { key: "check:youtube" } });
    await decide(yt.approvalId!, true);
    expect((await db.improveItem.findUniqueOrThrow({ where: { key: "check:youtube" } })).status).toBe("doing");
    // Jarne rejects an item: it is dropped and stays dropped.
    checks = [...checks, { id: "instagram", label: "Instagram", status: "error", detail: "Inlog verlopen: opnieuw verbinden" }];
    await S.runSelfImprove({ now: new Date(NOW.getTime() + H / 2), deps: deps() });
    const ig = await db.improveItem.findUniqueOrThrow({ where: { key: "check:instagram" } });
    await decide(ig.approvalId!, false);

    checks = checks.filter((c) => c.id !== "youtube"); // the key was renewed; Instagram still fails
    await S.runSelfImprove({ now: new Date(NOW.getTime() + H), deps: deps() });
    expect(await db.improveItem.findUniqueOrThrow({ where: { key: "check:youtube" } })).toMatchObject({ status: "done", closedBy: "auto" });
    expect(await db.improveItem.findUniqueOrThrow({ where: { key: "check:instagram" } })).toMatchObject({ status: "dropped", closedBy: "jarne" });

    checks = [{ id: "youtube", label: "YouTube", status: "error", detail: "Token verlopen: opnieuw koppelen" }]; // back again
    await S.runSelfImprove({ now: new Date(NOW.getTime() + 2 * H), deps: deps() });
    expect(await db.improveItem.findUniqueOrThrow({ where: { key: "check:youtube" } })).toMatchObject({ status: "open", statusNote: "kwam terug bij de controle" });

    const p = await db.improveItem.findUniqueOrThrow({ where: { key: `proposal:${RG.agentId}~p1` } });
    await expect(S.setItemStatus(p.id, "done", "")).rejects.toThrow(/notitie/);
    await expect(S.setItemStatus(p.id, "nope", "x")).rejects.toThrow(/status/);
    expect(await S.setItemStatus(p.id, "done", "h1 toegevoegd in roadgem", "claude", NOW)).toMatchObject({ status: "done", closedBy: "claude" });
  });

  it("ticking a manual test off starts its clock; dropping it closes the test (30 Dec)", async () => {
    const mk = async (t: string) => {
      const e = await db.learnExperiment.create({ data: { agentId: "mkt-si-test", title: t, hypothesis: "h", action: "a", metric: "views", better: "up", minLiftPct: 10, durationDays: 14, status: "running", autonomous: true, lever: "page_text", execution: "manual", startedAt: NOW } });
      const i = await db.improveItem.create({ data: { key: `lever:${e.id}`, source: "experiment", title: t, problem: "p", fix: "f", rule: "r", autonomy: "zelf", impact: "low", impactWhy: "w", effort: 1, status: "open", firstSeen: NOW, lastSeen: NOW } });
      return { e, i };
    };
    const a = await mk("Kop korter"), b = await mk("Kop langer");
    await S.setItemStatus(a.i.id, "done", "kop staat live", "claude", NOW);
    await S.setItemStatus(b.i.id, "dropped", "klopt niet met de feiten", "claude", NOW);
    const get = (id: string) => db.learnExperiment.findUniqueOrThrow({ where: { id } });
    expect((await get(a.e.id)).appliedAt).toEqual(NOW);
    expect(await get(b.e.id)).toMatchObject({ status: "dropped", verdict: "niet uitgevoerd: klopt niet met de feiten" });
    await db.learnExperiment.deleteMany({ where: { agentId: "mkt-si-test" } });
  });

  // Jarne, 21 Dec ("minstens 2-3 keer per dag"): the 12:43 pass refreshes the list but asks Jarne nothing (no approval,
  // so no Telegram); his questions go out at 05:43 or 20:43 as before.
  it("the midday pass refreshes the items without asking Jarne", async () => {
    await seed();
    const r = await S.runSelfImprove({ now: NOW, deps: deps(), askJarne: false });
    expect(r.found).toBeGreaterThan(0);
    expect(r.askedJarne).toBe(0);
    expect(await db.approval.count({ where: { agentId: S.IMPROVER } })).toBe(0);
    expect(await db.improveItem.count({ where: { key: "check:youtube", status: "open", approvalId: null } })).toBe(1);
    const later = await S.runSelfImprove({ now: new Date(NOW.getTime() + H), deps: deps() });
    expect(later.askedJarne).toBeGreaterThan(0);
  });

  it("the API, the scoreboard and the evening digest line", async () => {
    await seed();
    await S.runSelfImprove({ now: NOW, deps: deps(), digest: true });
    const metrics = await db.learnMetric.findMany({ where: { agentId: S.IMPROVER } });
    expect(Object.fromEntries(metrics.map((m) => [m.kpi, m.value]))).toMatchObject({ items_found_7d: expect.any(Number), open_items: expect.any(Number), auto_started_7d: 2 });
    const digest = await db.setting.findMany({ where: { key: { startsWith: "tg.dig." } } });
    expect(JSON.stringify(digest.map((d) => d.value))).toMatch(/Brain verbeterde zichzelf: \d+ opgelost, \d+ nieuw/);

    const app = express();
    app.use(express.json());
    selfImproveRoutes(app, (_q, _s, next) => next());
    const server = app.listen(0);
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    try {
      const v = await (await fetch(`${base}/api/self-improve`)).json() as { counts: { open: number; openZelf: number; openJarne: number }; open: { rank: number; impact: string; autonomy: string; precedent: unknown[]; id: string }[]; howTo: string };
      expect(v.counts.open).toBe(v.open.length);
      expect(v.open[0]).toMatchObject({ rank: 1, impact: "high" });
      expect(v.howTo).toMatch(/lees deze lijst eerst/);
      expect(v.open.find((i) => i.autonomy === "jarne")!.precedent).toEqual(expect.any(Array));
      const res = await fetch(`${base}/api/self-improve/${v.open[0].id}/status`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ status: "doing", note: "werkblok bezig" }) });
      expect((await res.json()).item.status).toBe("doing");
      const pq = await (await fetch(`${base}/api/self-improve/precedent?q=${encodeURIComponent("RoamGem SEO pages without approval")}`)).json() as { matches: { quote: string }[] };
      // CLAUDE.md grows every day: the RoamGem rule must be among the first matches, not always the very first.
      expect(pq.matches.slice(0, 3).some((m) => /RoamGem/.test(m.quote))).toBe(true);
    } finally {
      server.close();
    }
  });

  it("every approval Jarne gets carries what he said before as one line in the details, only on a strong match", async () => {
    const a = await requestApproval({ agentId: "zz-approve", kind: "zz_kind", title: "Nieuwe RoamGem SEO-pagina's en kleine tekstfixes", details: "small RoamGem text fixes and new RoamGem SEO pages" });
    expect(a.details).toMatch(/\n\nJarne zei eerder \(2026-12-\d\d, claude\.md\): .*RoamGem/);
    expect(a.payload).toEqual({});
    const quiet = await requestApproval({ agentId: "zz-approve", kind: "zz_kind", title: "Nieuwe RoamGem SEO-pagina's en kleine tekstfixes", details: "small RoamGem text fixes and new RoamGem SEO pages", quiet: true });
    expect(quiet.details).not.toMatch(/Jarne zei eerder/);
    const none = await requestApproval({ agentId: "zz-approve", kind: "zz_kind", title: "Geld terugstorten naar de wallet", details: "So1111 adres" });
    expect(none.details).toBe("So1111 adres");
  });
});
