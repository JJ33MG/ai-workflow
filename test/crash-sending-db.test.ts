// Crash Explainer sending against a real PostgreSQL (skipped without TEST_DATABASE_URL), with a fake SMTP transport:
// nothing leaves under DRY_RUN or a closed gate; with the gate open it paces one e-mail per mailbox per tick inside the
// warm-up cap, only to allowed countries in the recipient's working hours; bad numbers pause (one urgent line);
// one-click opt-out and bounces are recorded; the offer page blocks orders from countries we do not serve.
import { HOLD_NL } from "../src/lib/crashBounces.js";
import type { AddressInfo } from "node:net";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
/** Every test domain "has" a mail server; the real DNS check is tested in crash-verify.test.ts and below. */
const okMx = async () => [{ exchange: "mx.test", priority: 10 }];
if (url) process.env.DATABASE_URL = url;

const WED = new Date("2026-12-16T15:00:00Z");   // 10:00 New York, 09:00 Chicago, 15:00 London
const SAT = new Date("2026-12-19T15:00:00Z");

describe.skipIf(!url)("crash explainer sending (DB)", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const ce = await import("../src/lib/crashExplainer.js");
  const cs = await import("../src/lib/crashSending.js");
  const ci = await import("../src/lib/crashIntake.js");

  const wipe = async () => {
    await db.crashSendEvent.deleteMany(); await db.crashMailbox.deleteMany(); await db.crashWaitlist.deleteMany();
    await db.crashEmail.deleteMany(); await db.crashLead.deleteMany(); await db.crashCheckedSite.deleteMany(); await db.crashOrder.deleteMany(); await db.crashSuppression.deleteMany();
    await db.approval.deleteMany({ where: { kind: ce.REVIEW_KIND } });
    await db.setting.deleteMany({ where: { key: { in: [ce.SETTINGS_KEY, cs.SENDING_KEY, cs.INBOX_READ_KEY] } } });
  };
  beforeEach(wipe);
  afterAll(async () => { await wipe(); await db.$disconnect(); });

  const sent: { to: string; headers: Record<string, string>; text: string }[] = [];
  let transportsMade = 0;
  const transport = async () => { transportsMade++; return { sendMail: async (m: { to: string; headers: Record<string, string>; text: string }) => { sent.push(m); return { messageId: `<${sent.length}@test>` }; } }; };
  const told: string[] = [];
  const notify = async (t: string) => { told.push(t); };

  async function ready(o: { boxes?: number; review?: boolean; sending?: boolean } = {}) {
    sent.length = 0; transportsMade = 0; told.length = 0;
    await setSetting(ce.SETTINGS_KEY, { sending: o.sending ?? true, postalAddress: "1 Main St, Austin, TX 78701" });
    if (o.review ?? true) await db.approval.create({ data: { agentId: ce.AGENT_ID, kind: ce.REVIEW_KIND, title: "t", details: "d", payload: {}, status: "executed" } });
    for (let i = 1; i <= (o.boxes ?? 2); i++) {
      const r = await cs.saveMailbox({ address: `jarne${i}@send${i <= 2 ? 1 : 2}.test`, displayName: "Jarne", smtpHostEnv: "CRASH_SMTP_HOST", smtpPortEnv: "CRASH_SMTP_PORT", smtpUserEnv: `CRASH_MB${i}_USER`, smtpPassEnv: `CRASH_MB${i}_PASS`, warmupStart: "2026-12-16" });
      expect(r.ok).toBe(true);
    }
  }
  async function approvedLead(email: string, extra: Record<string, unknown> = {}) {
    const lead = await db.crashLead.create({ data: { firmName: email.split("@")[1], email, website: `https://${email.split("@")[1]}`, sourceUrl: `https://${email.split("@")[1]}/contact`, source: "test", status: "approved", state: "TX", addressScore: 3, ...extra } });
    return db.crashEmail.create({ data: { leadId: lead.id, subject: "Crash animations for your demand packages", body: `Hello\n--\nUnsubscribe with one click: ${cs.UNSUB_PLACEHOLDER}`, status: "approved" } });
  }

  it("mailboxes keep only env var NAMES, never a password", async () => {
    const bad = await cs.saveMailbox({ address: "a@b.test", smtpHostEnv: "CRASH_SMTP_HOST", smtpPortEnv: "CRASH_SMTP_PORT", smtpUserEnv: "CRASH_U", smtpPassEnv: "hunter2 secret!" });
    expect(bad.ok).toBe(false);
    await ready({ boxes: 1 });
    const row = await db.crashMailbox.findFirstOrThrow();
    expect(JSON.stringify(row)).not.toMatch(/hunter2/);
    expect(cs.envStatus(row, {}).smtp).toBe(false);
    expect(cs.envStatus(row, { CRASH_SMTP_HOST: "h", CRASH_SMTP_PORT: "465", CRASH_MB1_USER: "u", CRASH_MB1_PASS: "p" }).smtp).toBe(true);
  });

  it("sends nothing while DRY_RUN is on, even with everything else ready", async () => {
    await ready(); await approvedLead("intake@a-law.test");
    const r = await cs.sendTick({ mx: okMx, now: WED, dryRun: true, transport, notify });
    expect(r.sent).toBe(0);
    expect(r.reasons).toContain("DRY_RUN staat aan");
    expect(transportsMade).toBe(0);
    expect(await db.crashEmail.count({ where: { status: "approved" } })).toBe(1);
  });

  it("sends nothing while the gate is closed: setting off, no started mailbox, global pause (no first review needed since 22 Dec)", async () => {
    await ready({ sending: false }); await approvedLead("intake@a-law.test");
    expect((await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport, notify })).reasons.join(" ")).toMatch(/instelling/);
    // Autonomy widened (22 Dec): no first review by Jarne is needed any more.
    await wipe(); await ready({ review: false }); await approvedLead("intake@a-law.test");
    expect((await cs.sendTick({ mx: okMx, now: WED, dryRun: true, transport, notify })).reasons.join(" ")).not.toMatch(/eerste 10 concepten/);
    await wipe(); await ready({ boxes: 0 }); await approvedLead("intake@a-law.test");
    expect((await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport, notify })).reasons.join(" ")).toMatch(/mailbox/);
    await wipe(); await ready(); await approvedLead("intake@a-law.test"); await cs.saveSendingConfig({ globalPause: true, globalPauseReason: "test" });
    expect((await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport, notify })).reasons.join(" ")).toMatch(/gepauzeerd/);
    expect(transportsMade).toBe(0);
    expect(sent).toHaveLength(0);
  });

  it("with the gate open: one per mailbox per tick, with List-Unsubscribe, inside the day-1 cap, never twice", async () => {
    await ready();
    for (let i = 0; i < 25; i++) await approvedLead(`intake@firm${i}.test`);
    let r = await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport, notify, rand: () => 0 });
    expect(r.sent).toBe(2);
    expect(sent[0].headers["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
    expect(sent[0].headers["List-Unsubscribe"]).toMatch(/^<mailto:jarne1@send1\.test\?subject=unsubscribe%20/);
    expect(sent[0].text).toMatch(/\/crash-explainer\/u\/[A-Za-z0-9_-]+/);
    // The gap: a second tick at once sends nothing.
    expect((await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport, notify })).sent).toBe(0);
    // Ticks through the day: day 1 cap is 10 per mailbox = 20, never more.
    let t = WED.getTime();
    for (let i = 0; i < 40; i++) { t += 5 * 60_000; r = await cs.sendTick({ mx: okMx, now: new Date(t), dryRun: false, transport, notify, rand: () => 0 }); }
    expect(sent).toHaveLength(20);
    expect(new Set(sent.map((m) => m.to)).size).toBe(20);
    expect(await db.crashSendEvent.count({ where: { kind: "sent" } })).toBe(20);
    expect(await db.crashEmail.count({ where: { status: "sent", unsubToken: { not: null } } })).toBe(20);
  });

  // 15 Dec review: a failure in the bookkeeping after SMTP accepted the mail must never send it a second time.
  it("does not send the same e-mail again when the bookkeeping fails after delivery, and its opt-out link still works", async () => {
    await ready({ boxes: 1 }); const mail = await approvedLead("intake@a-law.test");
    const boom = () => { throw new Error("database blip"); };
    await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport, notify, rand: boom });
    expect(sent).toHaveLength(1);
    const row = await db.crashEmail.findUniqueOrThrow({ where: { id: mail.id } });
    expect(row.status).toBe("sent");
    expect(sent[0].text).toContain(row.unsubToken!);
    await cs.sendTick({ mx: okMx, now: new Date(WED.getTime() + 3600_000), dryRun: false, transport, notify });
    expect(sent).toHaveLength(1);
    expect(await db.crashSendEvent.count({ where: { kind: "sent" } })).toBe(1); // still counts toward the warm-up cap
  });

  it("an SMTP failure puts the e-mail back in the queue", async () => {
    await ready({ boxes: 1 }); const mail = await approvedLead("intake@a-law.test");
    const broken = async () => ({ sendMail: async () => { throw new Error("smtp down"); } });
    const r = await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport: broken, notify });
    expect(r.sent).toBe(0);
    expect((await db.crashEmail.findUniqueOrThrow({ where: { id: mail.id } })).status).toBe("approved");
  });

  // 15 Dec review: the auto-pause only works if bounces and complaints are actually read.
  it("stops sending when mail went out more than 3 hours ago and the inbox was not read since", async () => {
    await ready({ boxes: 1 }); await approvedLead("intake@a-law.test"); await approvedLead("info@b-law.test");
    expect((await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport, notify })).sent).toBe(1);
    const later = new Date(WED.getTime() + 4 * 3600_000);
    const blocked = await cs.sendTick({ mx: okMx, now: later, dryRun: false, transport, notify });
    expect(blocked.sent).toBe(0);
    expect(blocked.reasons.join(" ")).toMatch(/inbox/i);
    await cs.markInboxRead(new Date(later.getTime() - 20 * 60_000));
    expect((await cs.sendTick({ mx: okMx, now: later, dryRun: false, transport, notify })).sent).toBe(1);
  });

  it("reading the inboxes records when it happened, only if a mailbox was really read", async () => {
    await ready({ boxes: 1 });
    await ci.processInboxes({ reader: { read: async () => [] }, now: WED });
    expect(await cs.inboxReadAt()).toBeNull(); // no IMAP variables: nothing was read
    const box = await db.crashMailbox.findFirstOrThrow();
    await db.crashMailbox.update({ where: { address: box.address }, data: { imapHostEnv: "T_IMAP_HOST", imapUserEnv: "T_IMAP_USER", imapPassEnv: "T_IMAP_PASS" } });
    Object.assign(process.env, { T_IMAP_HOST: "h", T_IMAP_USER: "u", T_IMAP_PASS: "p" });
    await ci.processInboxes({ reader: { read: async () => { throw new Error("login failed"); } }, now: WED });
    expect(await cs.inboxReadAt()).toBeNull();
    await ci.processInboxes({ reader: { read: async () => [] }, now: WED });
    expect((await cs.inboxReadAt())?.toISOString()).toBe(WED.toISOString());
  });

  it("never at weekends, never outside the recipient's hours, never to a blocked country or a suppressed address", async () => {
    await ready({ boxes: 1 });
    await approvedLead("intake@west.test", { state: "CA" });                       // 07:00 in Los Angeles
    await approvedLead("info@kanzlei.test", { country: "DE", state: null });
    await approvedLead("info@canada.test", { country: "CA", state: "ON" });       // no evidence
    await approvedLead("info@gone.test");
    await ce.suppress("info@gone.test", "test");
    // 27 Dec: a blocked address leaves the queue on the dashboard too; the other firms stay in it
    const gone = await db.crashEmail.findMany({ include: { lead: true } });
    expect(gone.filter((e) => e.status === "cancelled").map((e) => e.lead.email)).toEqual(["info@gone.test"]);
    expect((await cs.sendTick({ mx: okMx, now: SAT, dryRun: false, transport, notify })).sent).toBe(0);
    expect((await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport, notify })).sent).toBe(0);
    expect(sent).toHaveLength(0);
    await approvedLead("info@canada-ok.test", { country: "CA", state: "ON", evidenceUrl: "https://canada-ok.test/contact", evidenceCheckedAt: WED });
    expect((await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport, notify })).sent).toBe(1);
    expect(sent[0].to).toBe("info@canada-ok.test");
  });

  it("auto-pause: a spam complaint pauses that mailbox with ONE urgent line; total bounces > 5% pause everything", async () => {
    await ready();
    const [a] = await db.crashMailbox.findMany({ orderBy: { address: "asc" } });
    await db.crashSendEvent.create({ data: { mailbox: a.address, domain: a.domain, kind: "complaint", at: WED } });
    await cs.applyHealth({ now: WED, notify });
    const boxes = await db.crashMailbox.findMany({ orderBy: { address: "asc" } });
    expect(boxes.map((b) => b.paused)).toEqual([true, true]);   // same domain: the domain's numbers pause its other mailbox too
    expect(boxes[0].pausedReason).toMatch(/spamklacht/);
    expect(told).toHaveLength(1);
    await cs.applyHealth({ now: WED, notify });
    expect(told).toHaveLength(1);                                 // no repeat while nothing changes

    await wipe(); await ready({ boxes: 3 });
    const all = await db.crashMailbox.findMany();
    for (const b of all) for (let i = 0; i < 30; i++) await db.crashSendEvent.create({ data: { mailbox: b.address, domain: b.domain, kind: "sent", at: WED } });
    for (const b of all) for (let i = 0; i < 2; i++) await db.crashSendEvent.create({ data: { mailbox: b.address, domain: b.domain, kind: "soft_bounce", at: WED } });
    await db.crashSendEvent.create({ data: { mailbox: all[0].address, domain: all[0].domain, kind: "soft_bounce", at: WED } });
    const r = await cs.applyHealth({ now: WED, notify });         // 7/90 = 7.8% bounces in total, no hard bounces
    expect(r.paused).toEqual([]);
    expect(r.global).toMatch(/5%/);
    expect((await cs.loadSendingConfig()).globalPause).toBe(true);
    expect(told).toHaveLength(1);
  });

  it("one-click opt-out records the address for good; an unknown token does nothing", async () => {
    await ready({ boxes: 1 }); await approvedLead("intake@a-law.test");
    await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport, notify });
    const e = await db.crashEmail.findFirstOrThrow({ where: { status: "sent" } });
    expect(await cs.unsubscribeByToken("not-a-real-token-x")).toEqual({ ok: false });
    expect(await cs.unsubscribeByToken(e.unsubToken!)).toEqual({ ok: true });
    expect(await cs.unsubscribeByToken(e.unsubToken!)).toEqual({ ok: true });
    expect(await db.crashSuppression.findUnique({ where: { email: "intake@a-law.test" } })).not.toBeNull();
    expect(await db.crashSendEvent.count({ where: { kind: "unsubscribe" } })).toBe(1);
  });

  it("bounces, complaints and replies are recorded; hard bounces suppressed; without IMAP nothing is read", async () => {
    await ready({ boxes: 1 }); await approvedLead("intake@a-law.test"); await approvedLead("info@b-law.test");
    await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport, notify });
    await cs.sendTick({ mx: okMx, now: new Date(WED.getTime() + 3600_000), dryRun: false, transport, notify });
    const box = await db.crashMailbox.findFirstOrThrow();
    const dsn = (to: string, status: string) => `From: Mail Delivery Subsystem <mailer-daemon@googlemail.com>\nContent-Type: multipart/report; report-type=delivery-status; boundary=x\nSubject: Delivery Status Notification\n\n--x\nContent-Type: message/delivery-status\n\nFinal-Recipient: rfc822; ${to}\nAction: failed\nStatus: ${status}\n`;
    expect(ci.classifyInbound(dsn("intake@a-law.test", "5.1.1"))).toMatchObject({ kind: "hard_bounce", recipient: "intake@a-law.test" });
    expect(ci.classifyInbound(dsn("intake@a-law.test", "4.2.2")).kind).toBe("soft_bounce");
    expect(ci.classifyInbound("From: x@y.test\nContent-Type: multipart/report; report-type=feedback-report\n\nFeedback-Type: abuse\nOriginal-Rcpt-To: info@b-law.test\n").kind).toBe("complaint");
    const counts = await ci.processInbound([dsn("intake@a-law.test", "5.1.1"), dsn("intake@a-law.test", "5.1.1"), "From: Info <info@b-law.test>\nSubject: Re: Crash animations\n\nHow much for two cars?"], box);
    expect(counts.hard_bounce).toBe(1);                            // the same bounce twice counts once
    expect(counts.reply).toBe(1);
    expect(await db.crashSuppression.findUnique({ where: { email: "intake@a-law.test" } })).not.toBeNull();
    expect((await db.crashLead.findFirstOrThrow({ where: { email: "info@b-law.test" } })).status).toBe("replied");
    let reads = 0;
    const r = await ci.processInboxes({ reader: { read: async () => { reads++; return []; } } });
    expect(reads).toBe(0);
    expect(r.skipped.join(" ")).toMatch(/geen IMAP/);
  });

  it("a reply from a firm is handed on at once with the firm, the subject and the first lines (review, 16 Dec)", async () => {
    await ready({ boxes: 1 }); await approvedLead("info@b-law.test");
    await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport, notify });
    const box = await db.crashMailbox.findFirstOrThrow();
    const got: { firm: string; email: string; subject: string; text: string }[] = [];
    const raw = "From: Info <info@b-law.test>\nSubject: Re: Crash animations\n\nHow much for two cars?\nWe have a trial in March.";
    await ci.processInbound([raw], box, async (r) => { got.push(r); });
    await ci.processInbound([raw], box, async (r) => { got.push(r); });     // the same reply again: not twice
    expect(got).toEqual([expect.objectContaining({ firm: "b-law.test", email: "info@b-law.test", subject: "Re: Crash animations", text: expect.stringContaining("How much for two cars?") })]);
  });

  it("an out-of-office is no answer: not counted, and one filed as such before gets its follow-up back (30 Dec)", async () => {
    await ready({ boxes: 1 }); await approvedLead("info@b-law.test");
    await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport, notify });
    const box = await db.crashMailbox.findFirstOrThrow(), got: unknown[] = [];
    const away = "From: Info <info@b-law.test>\nSubject: Automatic reply: Crash animation\nAuto-Submitted: auto-generated\n\nWe are closed until January 4.";
    expect(await ci.processInbound([away], box, async (r) => { got.push(r); })).toMatchObject({ reply: 0, other: 1 });
    expect(got).toEqual([]);
    const lead = () => db.crashLead.findFirstOrThrow({ where: { email: "info@b-law.test" } });
    expect((await lead()).status).toBe("sent");
    // The state of 30 Dec: counted as an answer by the old reader.
    await db.crashLead.updateMany({ where: { email: "info@b-law.test" }, data: { status: "replied" } });
    await db.crashSendEvent.create({ data: { mailbox: box.address, domain: box.domain, recipient: "info@b-law.test", kind: "reply", detail: "" } });
    const item = (kind: string) => ({ key: kind, at: WED.toISOString(), folder: "inbox", from: "kelly@b-law.test", subject: "", text: "", kind });
    await setSetting("crash.post", { items: [item("auto_reply"), item("person")] });
    expect(await ci.undoAutoReplies()).toBe(0);          // a person wrote too: that answer stands
    await setSetting("crash.post", { items: [item("auto_reply")] });
    expect(await ci.undoAutoReplies()).toBe(1);
    expect((await lead()).status).toBe("sent");
    expect(await db.crashSendEvent.count({ where: { recipient: "info@b-law.test", kind: "reply" } })).toBe(0);
    expect(await ci.undoAutoReplies()).toBe(0);
    await db.setting.deleteMany({ where: { key: "crash.post" } });
  });

  it("an e-mail stuck in sending for more than 15 minutes is found (and never put back in the queue)", async () => {
    await ready({ boxes: 1 });
    const e = await approvedLead("intake@a-law.test");
    await db.crashEmail.update({ where: { id: e.id }, data: { status: "sending", claimedAt: new Date(WED.getTime() - 16 * 60_000) } });
    const fresh = await approvedLead("info@b-law.test");
    await db.crashEmail.update({ where: { id: fresh.id }, data: { status: "sending", claimedAt: new Date(WED.getTime() - 5 * 60_000) } });
    expect((await cs.stuckSending(WED)).map((x) => x.id)).toEqual([e.id]);
    expect((await db.crashEmail.findUniqueOrThrow({ where: { id: e.id } })).status).toBe("sending");
  });

  it("the claim records when sending started", async () => {
    await ready({ boxes: 1 }); const e = await approvedLead("intake@a-law.test");
    await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport, notify });
    expect((await db.crashEmail.findUniqueOrThrow({ where: { id: e.id } }))).toMatchObject({ status: "sent", claimedAt: WED });
  });

  // Autonomy widened (Jarne, 22 Dec: mailing a new target group needs no approval): a draft that passes every check is
  // approved by itself from the first one; no review card to Jarne first.
  it("drafting follows the country table, and good drafts are approved by themselves, without a first review", async () => {
    await setSetting(ce.SETTINGS_KEY, { postalAddress: "1 Main St, Austin, TX 78701" });
    await db.crashLead.create({ data: { firmName: "Kanzlei", email: "info@kanzlei.test", website: "https://kanzlei.test", sourceUrl: "https://kanzlei.test/", source: "test", country: "DE" } });
    await db.crashLead.create({ data: { firmName: "Smith", email: "intake@smith.test", website: "https://smith.test", sourceUrl: "https://smith.test/", source: "test" } });
    let asked = 0;
    const ask = async () => { asked++; return { subject: "Austin crash cases", body: "Hello team,\n\nA short note: each animation is an illustration, not an expert reconstruction. Would a short demo help?" }; };
    expect(await ce.draftEmails({ mx: okMx, ask })).toMatchObject({ drafted: 1, blocked: 1, autoApproved: 1 });
    expect(asked).toBe(1);
    expect((await db.crashLead.findFirstOrThrow({ where: { country: "DE" } })).status).toBe("country_blocked");
    expect(await db.approval.count({ where: { kind: ce.REVIEW_KIND } })).toBe(0);
    await db.crashLead.create({ data: { firmName: "Jones", email: "intake@jones.test", website: "https://jones.test", sourceUrl: "https://jones.test/", source: "test" } });
    expect(await ce.draftEmails({ mx: okMx, ask })).toMatchObject({ drafted: 1, autoApproved: 1 });
    expect((await db.crashEmail.findFirstOrThrow({ where: { lead: { email: "intake@jones.test" } } })).status).toBe("approved");
  });

  it("second lead source: a list of firm sites, checked on their own site with the country's evidence", async () => {
    const pages: Record<string, string> = {
      "https://smithllp.test/": "Road traffic accident solicitors. Smith LLP, registered number OC123456. info@smithllp.test",
      "https://jonessolicitors.test/": "Personal injury solicitors, no win no fee. info@jonessolicitors.test",
      "https://nospam.test/": "Personal injury solicitors. Brown LLP. We do not accept unsolicited emails. info@nospam.test",
    };
    const deps = { fetchText: async (u: string) => (u in pages ? { ok: true, status: 200, text: pages[u] } : { ok: false, status: 404, text: "" }), sleep: async () => undefined };
    const r = await ce.gatherFromSites({ sites: ["smithllp.test", "https://jonessolicitors.test", "nospam.test"], country: "GB", deps });
    expect(r.added).toBe(1);
    const lead = await db.crashLead.findFirstOrThrow();
    expect(lead).toMatchObject({ email: "info@smithllp.test", country: "GB", legalForm: "LLP", evidenceUrl: "https://smithllp.test/", timeZone: "Europe/London", source: "website-list" });
    expect(lead.evidenceCheckedAt).toBeInstanceOf(Date);
    expect(r.skipped["pagina weigert ongevraagde mail"]).toBe(1);
    expect(Object.keys(r.skipped).join(" ")).toMatch(/vennootschap/);
    expect((await ce.gatherFromSites({ sites: ["kanzlei.test"], country: "DE", deps })).added).toBe(0);
  });

  it("the routes: the order form blocks unserved countries on the server; waitlist only with consent; GET never unsubscribes", async () => {
    const express = (await import("express")).default;
    const { crashExplainerRoutes } = await import("../src/crashExplainerRoutes.js");
    const app = express();
    crashExplainerRoutes(app, (_q, _s, next) => next());
    const server = app.listen(0);
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    try {
      const form = (b: Record<string, string>) => fetch(`${base}/crash-explainer/order`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(b).toString() });
      const order = { firmName: "Kanzlei Muster", email: "info@kanzlei.test", caseSummary: "Left turn crash at Main and Oak, client northbound on green.", filesLink: "https://drive.google.com/x", confirmAuthorised: "on", confirmMinimised: "on", confirmTerms: "on" };
      let r = await form({ ...order, country: "DE", notifyEmail: "info@kanzlei.test" });           // no consent box
      expect(r.status).toBe(400);
      expect(await r.text()).toMatch(/We don&#39;t serve firms in Germany yet|We don't serve firms in Germany yet/);
      expect(await db.crashOrder.count()).toBe(0);
      expect(await db.crashWaitlist.count()).toBe(0);
      r = await form({ country: "AU", notifyEmail: "info@aussie.test", notifyConsent: "on" });
      expect(r.status).toBe(400);
      const w = await db.crashWaitlist.findFirstOrThrow();
      expect(w).toMatchObject({ email: "info@aussie.test", country: "AU" });
      expect(await r.text()).toContain(`/crash-explainer/waitlist/remove/${w.token}`);
      await fetch(`${base}/crash-explainer/waitlist/remove/${w.token}`, { method: "POST" });
      expect(await db.crashWaitlist.count()).toBe(0);
      expect(await db.crashOrder.count()).toBe(0);

      await ready({ boxes: 1 }); await approvedLead("intake@a-law.test");
      await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport, notify });
      const e = await db.crashEmail.findFirstOrThrow({ where: { status: "sent" } });
      const g = await fetch(`${base}/crash-explainer/u/${e.unsubToken}`);
      expect(g.status).toBe(200);
      expect(await db.crashSuppression.count()).toBe(0);
      const p = await fetch(`${base}/crash-explainer/u/${e.unsubToken}`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: "List-Unsubscribe=One-Click" });
      expect(p.status).toBe(200);
      expect(await db.crashSuppression.findUnique({ where: { email: "intake@a-law.test" } })).not.toBeNull();
    } finally {
      server.close();
    }
  });

  // 22 Dec (audit): bot sign-ups from a look-alike domain reached the waitlist. A filled honeypot, a look-alike of our own
  // domain, or too many sign-ups in an hour are refused (nothing stored); a real firm still gets on.
  it("waitlist: a filled honeypot, a look-alike of our domain and a burst of sign-ups are refused", async () => {
    await db.crashWaitlist.deleteMany();
    const now = new Date("2026-12-22T12:00:00Z");
    expect(await ce.joinWaitlist({ email: "info@aussie.test", consent: "on", country: "AU", trap: "http://x", now })).toEqual({ ok: false });
    expect(await ce.joinWaitlist({ email: "info@crashexpIainer.com", consent: "on", country: "AU", now })).toEqual({ ok: false });
    expect(await ce.joinWaitlist({ email: "x@crash-explainer.co", consent: "on", country: "AU", now })).toEqual({ ok: false });
    // 1 Jan: six of the ten on the live list came from a domain with our whole name inside it.
    expect(await ce.joinWaitlist({ email: "contact@search-crashexplainer.com", consent: "on", country: "FR", now })).toEqual({ ok: false });
    expect(await ce.joinWaitlist({ email: "info@aussie.test", consent: "on", country: "AU", now })).toMatchObject({ ok: true });
    for (let i = 0; i < 4; i++) await ce.joinWaitlist({ email: `a${i}@firm${i}.test`, consent: "on", country: "NZ", now });
    expect(await db.crashWaitlist.count()).toBe(ce.WAITLIST_PER_HOUR);
    await db.crashWaitlist.deleteMany();
  });

  // ---------------------------------------------------------------- 17 Dec: pre-send check, logged resume, why it stopped
  const dnsErr = (code: string) => Object.assign(new Error(code), { code });
  const mxWithout = (...dead: string[]) => async (d: string) => { if (dead.includes(d)) throw dnsErr("ENODATA"); return [{ exchange: "mx.test", priority: 10 }]; };

  it("pre-send check: an address whose domain takes no mail leaves the queue (invalid) and is never sent; the next one goes", async () => {
    await ready({ boxes: 1 });
    const dead = await approvedLead("info@nomx-law.test");
    const good = await approvedLead("intake@a-law.test");
    const r = await cs.sendTick({ mx: mxWithout("nomx-law.test"), now: WED, dryRun: false, transport, notify });
    expect(r.sent).toBe(1);
    expect(sent.map((m) => m.to)).toEqual(["intake@a-law.test"]);
    expect((await db.crashEmail.findUniqueOrThrow({ where: { id: dead.id } })).status).toBe("invalid");
    expect(await db.crashLead.findFirstOrThrow({ where: { email: "info@nomx-law.test" } })).toMatchObject({ status: "invalid_address", verifyNote: expect.stringMatching(/MX/) });
    expect((await db.crashEmail.findUniqueOrThrow({ where: { id: good.id } })).status).toBe("sent");
    expect((await db.crashLead.findFirstOrThrow({ where: { email: "intake@a-law.test" } })).verifyNote).toBe("ok");
  });

  it("pre-send check: an address not published on the firm's own site is refused; a DNS time-out only waits", async () => {
    await ready({ boxes: 1 });
    const guessed = await approvedLead("info@guess-law.test", { sourceUrl: "https://directory.test/firm/guess" });
    const slow = await approvedLead("intake@slow-law.test");
    const mx = async (d: string) => { if (d === "slow-law.test") throw dnsErr("ETIMEOUT"); return [{ exchange: "mx.test", priority: 10 }]; };
    const r = await cs.sendTick({ mx, now: WED, dryRun: false, transport, notify });
    expect(r.sent).toBe(0);
    expect((await db.crashEmail.findUniqueOrThrow({ where: { id: guessed.id } })).status).toBe("invalid");
    expect((await db.crashEmail.findUniqueOrThrow({ where: { id: slow.id } })).status).toBe("approved");   // tried again later
    expect(r.skipped["adres nu niet te controleren (DNS)"]).toBe(1);
  });

  // 17 Dec: 4 of 15 bounced, all info@ addresses that only sat somewhere in the page source. A lead stored before the
  // address score is judged on its own site before it leaves.
  it("pre-send check: an older lead is scored on its own site first; footer-only or gone = invalid, site down = waits", async () => {
    await ready({ boxes: 1 });
    const footer = await approvedLead("info@footer-law.test", { addressScore: null });
    const gone = await approvedLead("info@gone-law.test", { addressScore: null });
    const down = await approvedLead("info@down-law.test", { addressScore: null });
    const good = await approvedLead("info@good-law.test", { addressScore: null });
    const sites: Record<string, { url: string; text: string }[]> = {
      "footer-law.test": [{ url: "https://footer-law.test/", text: `<main>Car accidents</main><footer>info@footer-law.test</footer><a href="/contact">x</a>` }, { url: "https://footer-law.test/contact", text: `<a href="mailto:intake@footer-law.test">Email</a>` }],
      "gone-law.test": [{ url: "https://gone-law.test/", text: `<main>Call us</main>` }],
      "down-law.test": [],
      "good-law.test": [{ url: "https://good-law.test/contact", text: `<main><a href="mailto:info@good-law.test">Email us</a></main>` }],
    };
    const asked: string[] = [];
    const pages = async (l: { website: string }) => { const d = new URL(l.website).hostname; asked.push(d); return sites[d] ?? []; };
    const r = await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport, notify, pages });
    expect(sent.map((m) => m.to)).toEqual(["info@good-law.test"]);
    expect(r.skipped["adres afgekeurd (controle)"]).toBe(2);
    expect(r.skipped["adres nu niet te controleren (DNS)"]).toBe(1);
    expect((await db.crashEmail.findUniqueOrThrow({ where: { id: footer.id } })).status).toBe("invalid");
    expect(await db.crashLead.findFirstOrThrow({ where: { email: "info@footer-law.test" } })).toMatchObject({ status: "invalid_address", verifyNote: expect.stringMatching(/voettekst.*beter: intake@footer-law\.test/) });
    expect(await db.crashLead.findFirstOrThrow({ where: { email: "info@gone-law.test" } })).toMatchObject({ status: "invalid_address", verifyNote: expect.stringMatching(/niet meer op de site/) });
    expect((await db.crashEmail.findUniqueOrThrow({ where: { id: gone.id } })).status).toBe("invalid");
    expect((await db.crashEmail.findUniqueOrThrow({ where: { id: down.id } })).status).toBe("approved");
    expect((await db.crashEmail.findUniqueOrThrow({ where: { id: good.id } })).status).toBe("sent");
    expect(await db.crashLead.findFirstOrThrow({ where: { email: "info@good-law.test" } })).toMatchObject({ addressScore: 4, addressSource: "mailto-link op /contact", mailHost: "mx.test" });
    // A scored lead whose site check passed within VERIFY_TTL_MS is not fetched again.
    asked.length = 0;
    await approvedLead("intake@scored-law.test", { verifiedAt: new Date(WED.getTime() - 86_400_000), verifyNote: "ok" });
    await cs.sendTick({ mx: okMx, now: new Date(WED.getTime() + 3600_000), dryRun: false, transport, notify, pages });
    expect(asked).not.toContain("scored-law.test");
  });

  // 21 Dec (Jarne: "altijd alles controleren, zodat ze niet meer terugkomen"): a scored lead is looked at on its own
  // site again once its last check is older than VERIFY_TTL_MS: firms change sites, rebrand
  // and move to a new domain (the old one then redirects, and the old address is no longer published).
  it("pre-send check: a scored lead checked long ago is judged on its own site again; an address no longer there = invalid", async () => {
    await ready({ boxes: 1 });
    const old = new Date(WED.getTime() - 10 * 86_400_000);
    const moved = await approvedLead("info@moved-law.test", { verifiedAt: old, verifyNote: "ok" });
    const still = await approvedLead("intake@still-law.test", { verifiedAt: old, verifyNote: "ok" });
    const sites: Record<string, { url: string; text: string }[]> = {
      // the old domain now redirects to the firm's new site, which publishes another address on another domain
      "moved-law.test": [{ url: "https://moved-law.test/", text: `<main><a href="mailto:intake@newname-law.test">Email us</a></main>` }],
      "still-law.test": [{ url: "https://still-law.test/contact", text: `<main><a href="mailto:intake@still-law.test">Email us</a></main>` }],
    };
    const asked: string[] = [];
    const pages = async (l: { website: string }) => { const d = new URL(l.website).hostname; asked.push(d); return sites[d] ?? []; };
    const r = await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport, notify, pages });
    expect(asked).toEqual(expect.arrayContaining(["moved-law.test", "still-law.test"]));
    expect(sent.map((m) => m.to)).toEqual(["intake@still-law.test"]);
    expect(r.skipped["adres afgekeurd (controle)"]).toBe(1);
    expect((await db.crashEmail.findUniqueOrThrow({ where: { id: moved.id } })).status).toBe("invalid");
    expect(await db.crashLead.findFirstOrThrow({ where: { email: "info@moved-law.test" } })).toMatchObject({ status: "invalid_address", verifyNote: expect.stringMatching(/niet meer op de site/) });
    expect((await db.crashEmail.findUniqueOrThrow({ where: { id: still.id } })).status).toBe("sent");
    expect(await db.crashLead.findFirstOrThrow({ where: { email: "intake@still-law.test" } })).toMatchObject({ verifiedAt: WED, addressScore: 4 });
  });

  it("after a hard bounce on a domain, no other address on that domain is tried", async () => {
    await ready({ boxes: 1 });
    const box = await db.crashMailbox.findFirstOrThrow();
    await db.crashSendEvent.create({ data: { mailbox: box.address, domain: box.domain, recipient: "intake@bounced-law.test", kind: "hard_bounce", at: new Date(WED.getTime() - 30 * 86_400_000) } });
    const other = await approvedLead("info@bounced-law.test");
    expect((await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport, notify })).sent).toBe(0);
    expect((await db.crashEmail.findUniqueOrThrow({ where: { id: other.id } })).status).toBe("invalid");
  });

  it("plans nothing on a day without mail (31 Dec 2026: the page promised 45)", async () => {
    await ready({ boxes: 1 });
    const v = await cs.sendingView(new Date("2026-12-31T15:00:00Z"));
    expect(v.plannedToday).toBe(0);
    expect(v.chart.find((d) => d.day === "2027-01-01")!.planned).toBe(0);
    expect(v.chart.find((d) => d.day === "2027-01-04")!.planned).toBeGreaterThan(0);
  });
  it("the gate says WHY a mailbox stopped, and the dashboard view shows the bounces with the provider's reason (domain only)", async () => {
    await ready({ boxes: 1 });
    const box = await db.crashMailbox.findFirstOrThrow();
    await cs.setMailboxPaused(box.address, true, "harde bounces 2/5 in 7 dagen (max 3%)");
    const gate = await cs.sendGate(false);
    expect(gate.reasons.join(" | ")).toMatch(new RegExp(`${box.address} gepauzeerd sinds .*harde bounces 2/5`));
    const dsn = `From: Mail Delivery Subsystem <mailer-daemon@googlemail.com>\nContent-Type: multipart/report; report-type=delivery-status; boundary=x\nSubject: Delivery Status Notification\n\n--x\nContent-Type: message/delivery-status\n\nFinal-Recipient: rfc822; info@gone-law.test\nAction: failed\nStatus: 5.1.1\nDiagnostic-Code: smtp; 550 5.1.1 The email account that you tried to reach\n does not exist.\n`;
    expect(ci.bounceDetail(dsn)).toBe("5.1.1 smtp; 550 5.1.1 The email account that you tried to reach does not exist.");
    await ci.processInbound([dsn], box);
    const view = await cs.sendingView(WED);
    expect(view.events[0]).toMatchObject({ kind: "hard_bounce", domain: "gone-law.test", detail: expect.stringMatching(/does not exist/) });
    expect(JSON.stringify(view.events)).not.toMatch(/info@gone-law/);
  });

  it("resume: the queue is checked first, the resume is recorded, and the numbers restart; new bounces still pause it again", async () => {
    await ready({ boxes: 1 });
    await cs.markInboxRead(WED);
    const box = await db.crashMailbox.findFirstOrThrow();
    const before = new Date(WED.getTime() - 2 * 3600_000);
    for (let i = 0; i < 5; i++) await db.crashSendEvent.create({ data: { mailbox: box.address, domain: box.domain, kind: "sent", at: before } });
    for (const r of ["x@old1.test", "x@old2.test", "x@old3.test"]) await db.crashSendEvent.create({ data: { mailbox: box.address, domain: box.domain, recipient: r, kind: "hard_bounce", at: before } });
    await cs.applyHealth({ now: before, notify });
    expect((await db.crashMailbox.findFirstOrThrow()).paused).toBe(true);
    const dead = await approvedLead("info@nomx-law.test");
    await approvedLead("intake@a-law.test");

    expect(await cs.resumeMailbox("nobody@x.test")).toMatchObject({ ok: false, status: 404 });
    const r = await cs.resumeMailbox(box.address, { note: "adrescontrole aan", mx: mxWithout("nomx-law.test"), now: WED });
    expect(r).toMatchObject({ ok: true, previousReason: expect.stringMatching(/harde bounces 3 in 24 uur/), recheck: { checked: 2, ok: 1, invalid: [{ domain: "nomx-law.test" }], unknown: 0 } });
    expect((await db.crashEmail.findUniqueOrThrow({ where: { id: dead.id } })).status).toBe("invalid");
    expect(await cs.resumeMailbox(box.address)).toMatchObject({ ok: false, status: 409 });   // not paused any more
    const ev = await db.crashSendEvent.findFirstOrThrow({ where: { kind: "resume" } });
    expect(ev.detail).toMatch(/hervat door .* na: harde bounces 3 in 24 uur.*adrescontrole aan.*1\/2 ok, 1 afgekeurd/);

    // The old bounces do not pause it again: it sends.
    const t = await cs.sendTick({ mx: okMx, now: new Date(WED.getTime() + 60_000), dryRun: false, transport, notify });
    expect(t.sent).toBe(1);
    expect((await db.crashMailbox.findFirstOrThrow()).paused).toBe(false);
    // 22 Dec rule: two new bounces are noise now; a third within 24 hours is a burst and pauses it again.
    const at = new Date(WED.getTime() + 120_000);
    for (const r2 of ["y@new1.test", "y@new2.test"]) await db.crashSendEvent.create({ data: { mailbox: box.address, domain: box.domain, recipient: r2, kind: "hard_bounce", detail: "5.1.1 user unknown", at } });
    await cs.applyHealth({ now: new Date(WED.getTime() + 180_000), notify });
    expect((await db.crashMailbox.findFirstOrThrow()).paused).toBe(false);
    await db.crashSendEvent.create({ data: { mailbox: box.address, domain: box.domain, recipient: "y@new3.test", kind: "hard_bounce", detail: "5.1.1 user unknown", at } });
    await cs.applyHealth({ now: new Date(WED.getTime() + 180_000), notify });
    expect(await db.crashMailbox.findFirstOrThrow()).toMatchObject({ paused: true, pausedReason: expect.stringMatching(/harde bounces 3 in 24 uur/) });
  });

  it("22 Dec: an old-rule pause (2/17) lifts itself once the inbox was read and the bounced addresses are blocked; one digest line, no urgent", async () => {
    await ready({ boxes: 1 });
    const box = await db.crashMailbox.findFirstOrThrow();
    const before = new Date(WED.getTime() - 20 * 3600_000);   // Tuesday: not in today's warm-up cap
    for (let i = 0; i < 17; i++) await db.crashSendEvent.create({ data: { mailbox: box.address, domain: box.domain, kind: "sent", at: before } });
    await db.crashSendEvent.create({ data: { mailbox: box.address, domain: box.domain, recipient: "info@parisi.test", kind: "hard_bounce", detail: "5.4.1 smtp; 550 5.4.1 Recipient address rejected: Access denied", at: before } });
    await db.crashSendEvent.create({ data: { mailbox: box.address, domain: box.domain, recipient: "info@cheves.test", kind: "hard_bounce", detail: "5.7.1 [HM07] Message rejected due to local policy", at: before } });
    await db.crashMailbox.update({ where: { address: box.address }, data: { paused: true, pausedReason: "harde bounces 2/17 in 7 dagen (max 3%)", pausedAt: new Date(WED.getTime() - 3600_000) } });
    await approvedLead("intake@a-law.test");
    await approvedLead("info@parisi-other.test");
    const digest: string[] = [];

    // Inbox not read since the pause: it waits (the rest of the batch's bounces may still come in).
    await cs.markInboxRead(new Date(WED.getTime() - 2 * 3600_000));
    expect(await cs.autoResume({ now: WED, mx: okMx, digest: async (t) => { digest.push(t); } })).toEqual([]);

    await cs.markInboxRead(WED);
    const t = await cs.sendTick({ mx: okMx, now: new Date(WED.getTime() + 60_000), dryRun: false, transport, notify, digest: async (x) => { digest.push(x); } });
    expect(t, JSON.stringify(t)).toMatchObject({ sent: 1 });
    const m = await db.crashMailbox.findFirstOrThrow();
    expect(m).toMatchObject({ paused: false, healthFrom: null });                    // numbers keep counting
    expect(digest).toHaveLength(1);
    expect(digest[0]).toMatch(/vanzelf hervat \(was: harde bounces 2\/17/);
    expect(told).toHaveLength(0);                                                    // no Telegram for this
    expect(await db.crashSuppression.count({ where: { email: { in: ["info@parisi.test", "info@cheves.test"] } } })).toBe(2);
    const ev = await db.crashSendEvent.findFirstOrThrow({ where: { kind: "resume" } });
    expect(ev.detail).toMatch(/hervat door de Brain \(automatisch\)/);
    const view = await cs.sendingView(WED);
    expect(view.events.find((e) => e.kind === "resume")).toMatchObject({ auto: true });
    expect(view.events.filter((e) => e.kind === "hard_bounce").map((e) => e.bounceClass).sort()).toEqual(["address", "policy"]);
  });

  it("22 Dec: three policy rejections in 48 hours pause with ONE short urgent line, and that pause never lifts itself", async () => {
    await ready({ boxes: 1 });
    await cs.markInboxRead(WED);
    const box = await db.crashMailbox.findFirstOrThrow();
    for (let i = 0; i < 30; i++) await db.crashSendEvent.create({ data: { mailbox: box.address, domain: box.domain, kind: "sent", at: WED } });
    for (let i = 0; i < 3; i++) await db.crashSendEvent.create({ data: { mailbox: box.address, domain: box.domain, recipient: `a@icloud${i}.test`, kind: "hard_bounce", detail: "5.7.1 [HM07] Message rejected due to local policy", at: WED } });
    await cs.applyHealth({ now: WED, notify });
    expect(await db.crashMailbox.findFirstOrThrow()).toMatchObject({ paused: true, pausedReason: expect.stringMatching(/reputatie/) });
    expect(told).toHaveLength(1);
    expect(told[0].split("\n")).toHaveLength(1);
    expect(told[0]).not.toMatch(/Hervat vanzelf/);
    expect(await db.crashSendEvent.count({ where: { kind: "pause" } })).toBe(1);
    expect(await cs.autoResume({ now: new Date(WED.getTime() + 60_000), mx: okMx })).toEqual([]);
  });

  it("22 Dec: a single hard bounce never reaches Telegram", async () => {
    await ready({ boxes: 1 });
    const box = await db.crashMailbox.findFirstOrThrow();
    for (let i = 0; i < 3; i++) await db.crashSendEvent.create({ data: { mailbox: box.address, domain: box.domain, kind: "sent", at: WED } });
    await db.crashSendEvent.create({ data: { mailbox: box.address, domain: box.domain, recipient: "x@gone.test", kind: "hard_bounce", detail: "5.1.1", at: WED } });
    await cs.applyHealth({ now: WED, notify });
    expect(told).toHaveLength(0);
    expect((await db.crashMailbox.findFirstOrThrow()).paused).toBe(false);
  });

  it("22 Dec prevention: a linked address goes before a Microsoft 365 info@ seen only in JSON-LD, which waits until warmed", async () => {
    await ready({ boxes: 1 });
    await cs.markInboxRead(WED);
    await approvedLead("info@risky-law.test", { mailHost: "microsoft", addressSource: "JSON-LD (schema.org) op /" });
    await approvedLead("info@safe-law.test", { mailHost: "microsoft", addressSource: "mailto-link op /contact" });
    const r = await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport, notify });
    expect(r.sent).toBe(1);
    expect(sent[0].to).toBe("info@safe-law.test");
    const box = await db.crashMailbox.findFirstOrThrow();
    await db.crashMailbox.update({ where: { address: box.address }, data: { nextSendAt: null } });
    const r2 = await cs.sendTick({ mx: okMx, now: new Date(WED.getTime() + 60_000), dryRun: false, transport, notify });
    expect(r2.sent).toBe(0);
    expect(Object.keys(r2.skipped).join(" ")).toMatch(/hoog bounce-risico/);
    // Fully warmed: it may go.
    await db.crashMailbox.update({ where: { address: box.address }, data: { warmupStart: new Date("2026-10-01T00:00:00Z"), nextSendAt: null } });
    const r3 = await cs.sendTick({ mx: okMx, now: new Date(WED.getTime() + 120_000), dryRun: false, transport, notify });
    expect(r3.sent).toBe(1);
    expect(sent[1].to).toBe("info@risky-law.test");
  });

  it("29 Dec: while too many mails come back, a Microsoft firm waits (queue, night target, drafts) and a Google firm gets its mail", async () => {
    await ready({ boxes: 1 });
    await cs.markInboxRead(WED);
    const box = await db.crashMailbox.findFirstOrThrow();
    const old = new Date(WED.getTime() - 20 * 86_400_000);
    for (let i = 0; i < 55; i++) {
      const ms = i >= 25, email = `info@old${i}-law.test`;
      await db.crashLead.create({ data: { firmName: `Old ${i}`, email, website: `https://old${i}-law.test`, sourceUrl: `https://old${i}-law.test/`, source: "test", status: "sent", mailHost: ms ? "microsoft" : "google", addressSource: "mailto-link op /contact" } });
      await db.crashSendEvent.create({ data: { mailbox: box.address, domain: box.domain, recipient: email, kind: "sent", at: old } });
      if (i >= 50) await db.crashSendEvent.create({ data: { mailbox: box.address, domain: box.domain, recipient: email, kind: "hard_bounce", detail: "5.1.1 does not exist", at: old } });
    }
    await approvedLead("info@ms-law.test", { mailHost: "microsoft", addressSource: "mailto-link op /contact" });
    expect((await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport, notify }))).toMatchObject({ sent: 0, skipped: { [HOLD_NL]: 1 } });
    expect((await cs.sendingView(WED)).queue[0].blocked).toBe(HOLD_NL);
    const before = (await cs.nightlyTargets(WED)).draft;
    await approvedLead("info@go-law.test", { mailHost: "google", addressSource: "mailto-link op /contact" });
    expect((await cs.nightlyTargets(WED)).draft).toBeLessThanOrEqual(before);
    // 30 Dec: one Google address nobody links came back; a linked one may still go, and the list shows it first.
    await db.crashLead.create({ data: { firmName: "LD", email: "info@ld-law.test", website: "https://ld-law.test", sourceUrl: "https://ld-law.test/", source: "test", status: "bounced", mailHost: "google", addressSource: "JSON-LD (schema.org) op /" } });
    for (const kind of ["sent", "hard_bounce"]) await db.crashSendEvent.create({ data: { mailbox: box.address, domain: box.domain, recipient: "info@ld-law.test", kind, detail: kind === "sent" ? "" : "5.1.1 does not exist", at: old } });
    const v = await cs.sendingView(WED);
    expect([v.queueTotal, v.queueFree, v.queue[0].to, v.queue[0].blocked]).toEqual([2, 1, "info@go-law.test", null]);
    const r = await cs.sendTick({ mx: okMx, now: WED, dryRun: false, transport, notify });
    expect(r.sent).toBe(1);
    expect(sent.at(-1)!.to).toBe("info@go-law.test");
    // No draft is written for a firm that has to wait.
    await db.crashLead.create({ data: { firmName: "MS new", email: "info@msnew-law.test", website: "https://msnew-law.test", sourceUrl: "https://msnew-law.test/contact", source: "test", status: "new", state: "TX", mailHost: "microsoft" } });
    let asked = 0;
    await ce.draftEmails({ mx: okMx, ask: (async () => { asked++; throw new Error("no"); }) as never });
    expect(asked).toBe(0);
    expect((await db.crashLead.findFirstOrThrow({ where: { email: "info@msnew-law.test" } })).status).toBe("new");
  });

  it("the night does what tomorrow's warm-up needs: more leads and drafts as the curve rises", async () => {
    await ready({ boxes: 1 });
    const t1 = await cs.nightlyTargets(WED);                // Thu = warm-up day 2
    expect(t1.need).toBe(cs.warmupCap(2, cs.SENDING_DEFAULTS));
    expect(t1.draft).toBeGreaterThanOrEqual(t1.need);
    expect(t1.gather).toBeGreaterThan(t1.need);
    const later = await cs.nightlyTargets(new Date("2027-01-12T15:00:00Z"));
    expect(later.need).toBeGreaterThan(t1.need);
    expect(later.gather).toBeGreaterThan(t1.gather);
    for (let i = 0; i < 30; i++) await approvedLead(`intake@q${i}-law.test`);
    expect((await cs.nightlyTargets(WED)).draft).toBe(10);   // a full queue: the minimum
  });

  it("drafting checks the address first: no model call for one that takes no mail", async () => {
    await setSetting(ce.SETTINGS_KEY, { postalAddress: "1 Main St, Austin, TX 78701" });
    await db.crashLead.create({ data: { firmName: "Dead", email: "info@nomx-law.test", website: "https://nomx-law.test", sourceUrl: "https://nomx-law.test/", source: "test" } });
    await db.crashLead.create({ data: { firmName: "Smith", email: "intake@smith.test", website: "https://smith.test", sourceUrl: "https://smith.test/", source: "test" } });
    let asked = 0;
    const r = await ce.draftEmails({ mx: mxWithout("nomx-law.test"), ask: async () => { asked++; return { subject: "Austin crash cases", body: "Hello team,\n\nA short note: each animation is an illustration, not an expert reconstruction. Would a short demo help?" }; } });
    expect(r).toMatchObject({ drafted: 1, invalid: 1 });
    expect(asked).toBe(1);
    expect((await db.crashLead.findFirstOrThrow({ where: { email: "info@nomx-law.test" } })).status).toBe("invalid_address");
  });

  // 17 Dec (Verbeterlijst #1): drafts are shorter and link-free; a draft off that shape is asked again once, then waits
  // for Jarne instead of going out by itself.
  it("drafting: the model gets the firm's focus and place; a draft with a link or too long is asked again, then held for Jarne", async () => {
    await setSetting(ce.SETTINGS_KEY, { postalAddress: "1 Main St, Austin, TX 78701" });
    await db.approval.create({ data: { agentId: ce.AGENT_ID, kind: ce.REVIEW_KIND, title: "t", details: "d", payload: {}, status: "executed" } });
    await db.crashLead.create({ data: { firmName: "Hill", email: "intake@hill.test", website: "https://hill.test", sourceUrl: "https://hill.test/", source: "test", city: "Tampa", state: "FL", focus: "motorcycle" } });
    const prompts: string[] = [];
    const bad = { subject: "Crash animations", body: "Hi team,\n\nSee https://crashexplainer.com. Would a demo help?" };
    const good = { subject: "Tampa motorcycle crash cases", body: "Hi Hill team,\n\nA short illustrative animation built from your case facts, $390.\n\nWould a short demo help?" };
    let n = 0;
    const r = await ce.draftEmails({ mx: okMx, ask: async (o) => { prompts.push(o.prompt); return n++ === 0 ? bad : good; } });
    expect(r).toMatchObject({ drafted: 1, autoApproved: 1 });
    expect(prompts[0]).toMatch(/Tampa, FL/);
    expect(prompts[0]).toMatch(/motorcycle crash cases/);
    expect(prompts[1]).toMatch(/has a link/);
    expect((await db.crashEmail.findFirstOrThrow()).subject).toBe("Tampa motorcycle crash cases");
    await db.crashLead.create({ data: { firmName: "Ray", email: "intake@ray.test", website: "https://ray.test", sourceUrl: "https://ray.test/", source: "test" } });
    expect(await ce.draftEmails({ mx: okMx, ask: async () => bad })).toMatchObject({ drafted: 1, autoApproved: 0 });
    expect((await db.crashEmail.findFirstOrThrow({ where: { lead: { email: "intake@ray.test" } } })).status).toBe("draft");
  });

  // 22 Dec (audit): a draft that fails a check is rewritten once with the problems named; still failing, it stays in the
  // queue for Claude's work block (held, a Verbeterlijst item), never sent and never a card to Jarne.
  it("a draft that breaks a rule is rewritten once with the problems; still failing it is held, never sent to Jarne", async () => {
    await setSetting(ce.SETTINGS_KEY, { postalAddress: "1 Main St, Austin, TX 78701" });
    await db.crashLead.create({ data: { firmName: "Oak", email: "intake@oak.test", website: "https://oak.test", sourceUrl: "https://oak.test/", source: "test" } });
    const claim = { subject: "Tampa crash cases", body: "Hi Oak team,\n\nWe guarantee a better settlement with an animation.\n\nWould a short demo help?" };
    const good = { subject: "Tampa crash cases", body: "Hi Oak team,\n\nA short illustrative animation built from your case facts, $390.\n\nWould a short demo help?" };
    const prompts: string[] = [];
    let n = 0;
    expect(await ce.draftEmails({ mx: okMx, ask: async (o) => { prompts.push(o.prompt); return n++ === 0 ? claim : good; } })).toMatchObject({ drafted: 1, autoApproved: 1 });
    expect(prompts[1]).toMatch(/unsupported claim/);
    await db.crashLead.create({ data: { firmName: "Elm", email: "intake@elm.test", website: "https://elm.test", sourceUrl: "https://elm.test/", source: "test" } });
    prompts.length = 0;
    expect(await ce.draftEmails({ mx: okMx, ask: async (o) => { prompts.push(o.prompt); return claim; } })).toMatchObject({ drafted: 1, autoApproved: 0, held: 1 });
    expect(prompts).toHaveLength(2);  // rewritten once, not more
    expect((await db.crashEmail.findFirstOrThrow({ where: { lead: { email: "intake@elm.test" } } })).status).toBe("draft");
    expect(await db.approval.count({ where: { kind: ce.REVIEW_KIND } })).toBe(0);
  });

  // One polite follow-up after 4 business days, only to firms that did not answer, never to a bounced, unsubscribed or
  // complaining address; counted in the same warm-up caps; threaded under the first e-mail.
  async function sentFirst(email: string, sentAt: Date, extra: Record<string, unknown> = {}) {
    const lead = await db.crashLead.create({ data: { firmName: email.split("@")[1], email, website: `https://${email.split("@")[1]}`, sourceUrl: `https://${email.split("@")[1]}/contact`, source: "test", status: "sent", state: "NY", timeZone: "America/New_York", addressScore: 3, ...extra } });
    return db.crashEmail.create({ data: { leadId: lead.id, subject: "Buffalo crash cases", body: "Hi\n--\nUnsubscribe with one click: {{UNSUBSCRIBE_URL}}", status: "sent", sentAt, mailbox: "jarne1@send1.test", messageId: `<first-${lead.id}@send1.test>`, unsubToken: `tok_${lead.id}` } });
  }
  const MON = new Date("2026-12-14T15:00:00Z");
  const FRI = new Date("2026-12-18T15:00:00Z");

  it("follow-up: drafted once after 4 business days, only for firms that did not answer, bounce, unsubscribe or complain", async () => {
    await ready({ boxes: 1 });
    const quiet = await sentFirst("intake@quiet-law.test", MON);
    const replied = await sentFirst("intake@replied-law.test", MON); await db.crashLead.update({ where: { id: replied.leadId }, data: { status: "replied" } });
    const bounced = await sentFirst("info@bounce-law.test", MON);
    await db.crashSendEvent.create({ data: { mailbox: "jarne1@send1.test", domain: "send1.test", emailId: bounced.id, recipient: "info@bounce-law.test", kind: "soft_bounce", at: MON } });
    await sentFirst("contact@unsub-law.test", MON); await ce.suppress("contact@unsub-law.test", "one-click");
    await sentFirst("intake@recent-law.test", new Date("2026-12-16T15:00:00Z"));
    expect(await cs.draftFollowUps({ now: new Date("2026-12-17T20:00:00Z") })).toMatchObject({ drafted: 0 });
    const r = await cs.draftFollowUps({ now: FRI });
    expect(r).toMatchObject({ drafted: 1, approved: 1 });
    const f = await db.crashEmail.findFirstOrThrow({ where: { kind: "followup" }, include: { lead: true } });
    expect(f).toMatchObject({ followsId: quiet.id, status: "approved", subject: "Buffalo crash cases" });
    expect(f.lead.email).toBe("intake@quiet-law.test");
    expect(f.body).toMatch(/my earlier note/);   // 29 Dec: no weekday, a paused mailbox sends it later
    expect(f.body).toMatch(/Unsubscribe/);
    expect(f.body).not.toMatch(/https?:\/\/(?!.*UNSUBSCRIBE)/);
    expect(await cs.draftFollowUps({ now: FRI })).toMatchObject({ drafted: 0 });   // never a second one
  });

  it("follow-up: sent threaded under the first, inside the same daily cap; a reply that came meanwhile cancels it", async () => {
    await ready({ boxes: 1 });
    await sentFirst("intake@quiet-law.test", MON);
    await sentFirst("intake@late-law.test", MON);
    await cs.draftFollowUps({ now: FRI });
    expect(await db.crashEmail.count({ where: { kind: "followup", status: "approved" } })).toBe(2);
    // a reply arrives from a person at the firm (not the role address), quoting our first e-mail
    const late = await db.crashEmail.findFirstOrThrow({ where: { kind: "first", lead: { email: "intake@late-law.test" } } });
    const box = await db.crashMailbox.findFirstOrThrow();
    const counts = await ci.processInbound([`From: Dana Cole <dcole@late-law.test>\nSubject: Re: Buffalo crash cases\nIn-Reply-To: ${late.messageId}\n\nWe might, call me.`], box);
    expect(counts.reply).toBe(1);
    expect((await db.crashLead.findFirstOrThrow({ where: { email: "intake@late-law.test" } })).status).toBe("replied");
    for (let i = 0; i < 4; i++) await cs.sendTick({ mx: okMx, now: new Date(FRI.getTime() + i * 30 * 60_000), dryRun: false, transport, notify, rand: () => 0 });
    expect(sent.map((m) => m.to)).toEqual(["intake@quiet-law.test"]);
    expect(sent[0].headers["In-Reply-To"]).toMatch(/^<first-.+@send1\.test>$/);
    expect(await db.crashSendEvent.count({ where: { kind: "sent" } })).toBe(1);    // counted like every e-mail (warm-up cap)
    expect((await db.crashEmail.findFirstOrThrow({ where: { kind: "followup", lead: { email: "intake@late-law.test" } } })).status).toBe("cancelled");
  });

  it("a reply from a colleague's own address at the firm's domain counts as the firm's reply", async () => {
    await ready({ boxes: 1 });
    await sentFirst("intake@colleague-law.test", MON);
    const box = await db.crashMailbox.findFirstOrThrow();
    expect((await ci.processInbound(["From: Sam <sam@colleague-law.test>\nSubject: Re: Buffalo crash cases\n\nHow much for two?"], box)).reply).toBe(1);
    expect((await db.crashLead.findFirstOrThrow({ where: { email: "intake@colleague-law.test" } })).status).toBe("replied");
    // a stranger on a free-mail domain is not matched to a firm
    expect((await ci.processInbound(["From: X <someone@gmail.com>\nSubject: hi\n\nhello"], box)).other).toBe(1);
  });
});
