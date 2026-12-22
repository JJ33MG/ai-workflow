// Product failure outreach every day (Jarne, 22 Dec: "vanaf nu elke dag mails sturen naar potentiële klanten, zowel voor
// Crash Explainer als voor de product failure exhibits"), against a real PostgreSQL (skipped without TEST_DATABASE_URL):
// PF drafts go through the same review flow as injury drafts but on their own card (first 10 as one approval, then good
// drafts approve themselves), the sender sends approved PF mails only within their share of the shared warm-up, and
// never a PF draft that was not approved.
import type { AddressInfo } from "node:net";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
const okMx = async () => [{ exchange: "mx.test", priority: 10 }];
if (url) process.env.DATABASE_URL = url;

const WED = new Date("2026-12-16T15:00:00Z");   // 10:00 New York, 09:00 Chicago

const GOOD = {
  subject: "Product failure exhibits",
  body: "Hi Example Defense team,\n\nWhen a failure analysis has to be followed by a mediator from text and photos, the point can get lost.\n\nWe make illustrative 3D exhibit boards and a short fly-through from your expert's files, $2,900 to $5,900 per set. It is not an engineering opinion.\n\nShould I send our sample for a fictional bracket?",
};

describe.skipIf(!url)("product failure outreach (DB)", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const ce = await import("../src/lib/crashExplainer.js");
  const cs = await import("../src/lib/crashSending.js");
  const pf = await import("../src/lib/productFailure.js");
  const po = await import("../src/lib/pfOutreach.js");

  const wipe = async () => {
    await db.crashSendEvent.deleteMany(); await db.crashMailbox.deleteMany();
    await db.crashEmail.deleteMany(); await db.crashLead.deleteMany(); await db.crashSuppression.deleteMany();
    await db.approval.deleteMany({ where: { kind: { in: [ce.REVIEW_KIND, pf.PF_REVIEW_KIND] } } });
    await db.setting.deleteMany({ where: { key: { in: [ce.SETTINGS_KEY, cs.SENDING_KEY, cs.INBOX_READ_KEY, pf.PF_SETTINGS_KEY] } } });
  };
  beforeEach(wipe);
  afterAll(async () => { await wipe(); await db.$disconnect(); });

  let n = 0;
  const pfLead = (status = "pf_new") => {
    n++;
    return db.crashLead.create({ data: { firmName: `Defense ${n} LLP`, email: `info@defense${n}.test`, website: `https://defense${n}.test`, sourceUrl: `https://defense${n}.test/contact`, source: pf.PF_SOURCE, status, state: "TX", addressScore: 3, focus: "product-liability-defense", verifiedAt: WED, verifyNote: "ok" } });
  };
  const injuryLead = (status = "approved") => {
    n++;
    return db.crashLead.create({ data: { firmName: `Injury ${n}`, email: `intake@injury${n}.test`, website: `https://injury${n}.test`, sourceUrl: `https://injury${n}.test/contact`, source: "test", status, state: "TX", addressScore: 3 } });
  };
  const mail = (leadId: string, status: string) => db.crashEmail.create({ data: { leadId, subject: "Hello", body: `Hello\n--\nUnsubscribe with one click: ${cs.UNSUB_PLACEHOLDER}`, status } });
  const cards: string[] = [];
  const asks: { kind: string; title: string; details: string; payload: Record<string, unknown> }[] = [];
  const ask = async (a: { kind: string; title: string; details: string; payload: Record<string, unknown> }) => {
    asks.push(a);
    const row = await db.approval.create({ data: { agentId: ce.AGENT_ID, kind: a.kind, title: a.title, details: a.details, payload: a.payload as object, status: "pending" } });
    return { id: row.id };
  };
  const card = async (c: { title: string }) => { cards.push(c.title); return `https://cards.test/${cards.length}.png`; };

  async function settingsOn(extra: Record<string, unknown> = {}) {
    await setSetting(ce.SETTINGS_KEY, { sending: true, postalAddress: "1 Main St, Austin, TX 78701" });
    await pf.savePfSettings({ page: true, outreach: true, ...extra });
  }

  it("PF drafts get the footer, wait for Jarne's first PF card, and only then approve themselves when they pass every check", async () => {
    await settingsOn();
    cards.length = 0; asks.length = 0;
    for (let i = 0; i < 3; i++) await pfLead();
    const r = await pf.draftPfEmails({ ask: async () => GOOD, mx: okMx });
    expect(r).toMatchObject({ drafted: 3, autoApproved: 0 });
    const drafts = await db.crashEmail.findMany({ where: { status: "pf_draft" } });
    expect(drafts).toHaveLength(3);
    expect(drafts[0].body).toMatch(/Unsubscribe/i);
    expect(drafts[0].body).toContain("1 Main St");

    // The injury review never takes them; the PF review sends them as ONE approval with its own title.
    await injuryLead("drafted").then((l) => mail(l.id, "draft"));
    expect((await ce.requestReview({ ask, card }))?.count).toBe(1);
    expect(asks[0].kind).toBe(ce.REVIEW_KIND);
    const review = await po.requestPfReview({ ask, card });
    expect(review?.count).toBe(3);
    expect(asks[1].kind).toBe(pf.PF_REVIEW_KIND);
    expect(asks[1].title).toBe("Product failure exhibits: 3 e-mails nakijken");
    expect(asks[1].details).toMatch(/productaansprakelijkheid|product-liability/i);
    expect(await db.crashEmail.count({ where: { status: "in_review", approvalId: review!.approvalId } })).toBe(3);
    expect(await po.requestPfReview({ ask, card })).toBeNull();

    // Jarne approves: the same executor as the injury card puts them in the queue.
    await ce.approveReviewed(asks[1].payload);
    await db.approval.update({ where: { id: review!.approvalId }, data: { status: "executed" } });
    expect(await db.crashEmail.count({ where: { status: "approved", lead: { source: pf.PF_SOURCE } } })).toBe(3);

    // From now on a good PF draft approves itself; a draft that breaks the brief still goes to Jarne.
    await pfLead(); await pfLead();
    let k = 0;
    const r2 = await pf.draftPfEmails({ mx: okMx, ask: async () => (k++ === 0 ? GOOD : { subject: "Exhibits", body: "Hi team, see www.example.com? and? court-ready" }) });
    expect(r2).toMatchObject({ drafted: 2, autoApproved: 1 });
    expect(await db.crashEmail.count({ where: { status: "pf_draft" } })).toBe(1);
  });

  it("a rejected PF card sends its leads back to the PF pipeline, never to the injury drafts", async () => {
    await settingsOn();
    const l = await pfLead("in_review");
    const a = await db.approval.create({ data: { agentId: ce.AGENT_ID, kind: pf.PF_REVIEW_KIND, title: "t", details: "d", payload: {}, status: "rejected" } });
    await db.crashEmail.create({ data: { leadId: l.id, subject: "s", body: "b", status: "in_review", approvalId: a.id } });
    expect(await ce.redraftRejected()).toMatchObject({ requeued: 1 });
    expect((await db.crashLead.findUniqueOrThrow({ where: { id: l.id } })).status).toBe("pf_new");
  });

  async function readyToSend(o: { start?: number } = {}) {
    await settingsOn({ dailyLimit: 3 });
    await cs.saveSendingConfig({ startPerMailbox: o.start ?? 10, capPerMailbox: 50, rampDays: 14, minGapMin: 2, maxGapMin: 2 });
    await db.approval.create({ data: { agentId: ce.AGENT_ID, kind: ce.REVIEW_KIND, title: "t", details: "d", payload: {}, status: "executed" } });
    const r = await cs.saveMailbox({ address: "jarne1@send1.test", displayName: "Jarne", smtpHostEnv: "CRASH_SMTP_HOST", smtpPortEnv: "CRASH_SMTP_PORT", smtpUserEnv: "CRASH_MB1_USER", smtpPassEnv: "CRASH_MB1_PASS", warmupStart: "2026-12-16" });
    expect(r.ok).toBe(true);
  }
  const sent: { to: string }[] = [];
  const transport = async () => ({ sendMail: async (m: { to: string }) => { sent.push(m); return { messageId: `<${sent.length}@test>` }; } });
  async function ticks(count: number) {
    for (let i = 0; i < count; i++) await cs.sendTick({ mx: okMx, now: new Date(WED.getTime() + i * 3 * 60_000), dryRun: false, transport, notify: async () => undefined, pages: async () => [] });
  }

  it("sends approved PF mails within their share of the warm-up; injury mails get the rest; a PF draft never leaves", async () => {
    await readyToSend();
    sent.length = 0;
    for (let i = 0; i < 6; i++) await pfLead("approved").then((l) => mail(l.id, "approved"));
    const unapproved = await pfLead("pf_drafted").then((l) => mail(l.id, "pf_draft"));
    for (let i = 0; i < 12; i++) await injuryLead().then((l) => mail(l.id, "approved"));
    await ticks(14);
    expect(sent).toHaveLength(10);   // the mailbox's warm-up cap for its first day
    expect(sent.filter((m) => m.to.includes("@defense")).length).toBe(3);
    expect(sent.filter((m) => m.to.includes("@injury")).length).toBe(7);
    expect((await db.crashEmail.findUniqueOrThrow({ where: { id: unapproved.id } })).status).toBe("pf_draft");

    const v = await po.pfOutreachView(new Date(WED.getTime() + 60 * 60_000));
    expect(v.split).toMatchObject({ total: 10, pf: 3, injury: 7, pfSent: 3, injurySent: 7 });
    expect(v.sentToday).toBe(3);
    expect(v.sent7d).toBe(3);
    expect(v.draftsWaiting).toBe(1);
    expect(v.approvedWaiting).toBe(3);
    expect(v.leads.byStatus).toMatchObject({ sent: 3, approved: 3, pf_drafted: 1 });
    expect(typeof v.updatedAt).toBe("string");
  });

  it("sends no PF mail while the PF gate is closed (outreach off or page hidden); injury mails take the whole day", async () => {
    await readyToSend();
    await pf.savePfSettings({ outreach: false });
    sent.length = 0;
    for (let i = 0; i < 4; i++) await pfLead("approved").then((l) => mail(l.id, "approved"));
    for (let i = 0; i < 12; i++) await injuryLead().then((l) => mail(l.id, "approved"));
    await ticks(12);
    expect(sent).toHaveLength(10);
    expect(sent.filter((m) => m.to.includes("@defense")).length).toBe(0);
  });

  it("never drafts a follow-up for a product failure mail (the follow-up text is about crash animations)", async () => {
    await settingsOn();
    await db.approval.create({ data: { agentId: ce.AGENT_ID, kind: ce.REVIEW_KIND, title: "t", details: "d", payload: {}, status: "executed" } });
    const l = await pfLead("sent");
    await db.crashEmail.create({ data: { leadId: l.id, subject: "s", body: "b", status: "sent", sentAt: new Date("2026-12-07T15:00:00Z") } });
    const r = await cs.draftFollowUps({ now: WED });
    expect(r.drafted).toBe(0);
  });

  it("POST /api/crash-explainer/product-failure/leads queues the firm sites, only while outreach is on", async () => {
    const express = (await import("express")).default;
    const { productFailureRoutes } = await import("../src/productFailureRoutes.js");
    const queued: Record<string, unknown>[] = [];
    const app = express();
    productFailureRoutes(app, (_q, _s, next) => next(), { notify: async () => undefined, enqueue: async (_a, _t, p) => { queued.push(p); } });
    const s = app.listen(0);
    const base = `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
    const post = (body: unknown) => fetch(`${base}/api/crash-explainer/product-failure/leads`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    try {
      expect((await post({ sites: ["defense1.test"] })).status).toBe(409);
      await settingsOn();
      expect((await post({ sites: [] })).status).toBe(400);
      const ok = await post({ sites: ["https://defense1.test", "defense2.test", "defense2.test"] });
      expect(ok.status).toBe(200);
      expect(queued).toEqual([{ sites: ["https://defense1.test", "defense2.test"], max: 50 }]);
      const view = await (await fetch(`${base}/api/crash-explainer/product-failure`)).json() as { outreach: { split: unknown } };
      expect(view.outreach.split).toBeDefined();
    } finally { s.close(); }
  });
});
