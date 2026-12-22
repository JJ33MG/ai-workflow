// The first-e-mail A/B (Verbeterlijst crash:no-replies, 22 Dec) against a real PostgreSQL (skipped without
// TEST_DATABASE_URL): recorded once on the crash agent's learning loop, split per lead inside draftEmails with every
// existing check, the variant and arm stored on each mail, replies (with their tone) and orders counted per arm,
// closed by its own rule, and the winner given to every new lead afterwards.
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const okMx = async () => [{ exchange: "mx.test", priority: 10 }];
const NOW = new Date("2027-01-20T15:00:00Z");
const DAY = 86_400_000;

const A = { subject: "Houston truck cases", body: "Hi Doan team,\n\nWhen fault is disputed on a truck case in Houston, the adjuster usually gets the crash as text and a police sketch.\n\nWe turn the report, diagram and photos into a short top-down animation for the demand package: $390, first draft in 72 hours. It is labelled as an illustration, not an expert reconstruction.\n\nShould I send our lane-change demo?" };
const B = { subject: "Houston truck crash preview", body: "Hi Doan team,\n\nFor your first disputed-fault truck case in Houston, send us the police report and diagram, and within 24 hours we e-mail you a free still from an illustrative animation of it. You pay nothing unless you want the full video.\n\nThe full video is a top-down replay with a timeline: $390, first draft in 72 hours, labelled as an illustration, not an expert reconstruction.\n\nWant the link to send one case?" };

describe.skipIf(!url)("crash explainer first-e-mail A/B (DB)", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const ce = await import("../src/lib/crashExplainer.js");
  const cs = await import("../src/lib/crashSending.js");
  const ci = await import("../src/lib/crashIntake.js");
  const ab = await import("../src/lib/crashAbTest.js");
  const { SAMPLE_AB } = await import("../src/lib/crashAb.js");
  const { armOf } = await import("../src/lib/experiments.js");

  const wipe = async () => {
    await db.crashSendEvent.deleteMany(); await db.crashMailbox.deleteMany(); await db.crashEmail.deleteMany(); await db.crashLead.deleteMany(); await db.crashOrder.deleteMany(); await db.crashSuppression.deleteMany();
    await db.learnExperiment.deleteMany({ where: { agentId: "crash-explainer" } }); await db.learnLesson.deleteMany({ where: { agentId: "crash-explainer" } });
    await db.setting.deleteMany({ where: { key: { in: [ce.SETTINGS_KEY, cs.SENDING_KEY] } } });
  };
  beforeEach(async () => { await wipe(); await setSetting(ce.SETTINGS_KEY, { postalAddress: "1 Main St, Austin, TX 78701" }); });
  afterAll(async () => { await wipe(); await db.$disconnect(); });

  const lead = (i: number, extra: Record<string, unknown> = {}) => db.crashLead.create({ data: { firmName: `Firm ${i}`, email: `intake@firm${i}.test`, website: `https://firm${i}.test`, sourceUrl: `https://firm${i}.test/contact`, source: "test", city: "Houston", state: "TX", focus: "truck", ...extra } });
  /** The model: the B instructions get the B text, all others the A text; every system prompt is kept. */
  const systems: string[] = [];
  const ask = async (o: { system: string }) => { systems.push(o.system); return /FREE, NO-STRINGS PREVIEW/.test(o.system) ? B : A; };

  it("is recorded once, running, on the crash agent's learning loop", async () => {
    const e1 = await ab.ensureSampleAb(NOW);
    const e2 = await ab.ensureSampleAb(NOW);
    expect(e2.id).toBe(e1.id);
    expect(e1).toMatchObject({ agentId: "crash-explainer", status: "running", lever: "mail_copy", execution: "auto", autonomous: true, metric: "reply_pct_14d", lessonKey: SAMPLE_AB.lessonKey, measureAfter: null });
    expect(await db.learnExperiment.count({ where: { agentId: "crash-explainer" } })).toBe(1);
  });

  it("without the test the old v1/v2 split stays; while it runs each lead gets its arm (A = v2, B = v3), every check passes and the arm is stored", async () => {
    await lead(0);
    await ce.draftEmails({ mx: okMx, ask });
    expect(["v1", "v2"]).toContain((await db.crashEmail.findFirstOrThrow()).variant);
    expect((await db.crashEmail.findFirstOrThrow()).experimentArm).toBeNull();

    const e = await ab.ensureSampleAb(NOW);
    for (let i = 1; i <= 16; i++) await lead(i);
    systems.length = 0;
    expect(await ce.draftEmails({ mx: okMx, ask, max: 20 })).toMatchObject({ drafted: 16, autoApproved: 16, held: 0 });
    const mails = await db.crashEmail.findMany({ where: { lead: { email: { not: "intake@firm0.test" } } } });
    for (const m of mails) {
      const arm = armOf(e.id, m.leadId);
      expect(m.experimentArm).toBe(`${e.id}:${arm}`);
      expect(m.variant).toBe(arm === "test" ? "v3" : "v2");
      expect(m.subject).toBe(arm === "test" ? B.subject : A.subject);
      expect(m.body).toMatch(/Unsubscribe/);
      expect(m.status).toBe("approved");
    }
    expect(new Set(mails.map((m) => m.variant))).toEqual(new Set(["v2", "v3"]));
    expect(systems.some((s) => /FREE, NO-STRINGS PREVIEW/.test(s))).toBe(true);
    expect(systems.every((s) => !/50-80 words/.test(s))).toBe(true);   // v1 is no longer drafted
  });

  it("a B draft that promises a free video is rewritten once, then held, never sent", async () => {
    const e = await ab.ensureSampleAb(NOW);
    let i = 0, l;
    do { l = await lead(100 + i++); } while (armOf(e.id, l.id) !== "test");
    await db.crashLead.deleteMany({ where: { id: { not: l.id } } });
    const bad = { ...B, body: B.body.replace("a free still from an illustrative animation of it", "a free 20-second sample animation of it") };
    expect(await ce.draftEmails({ mx: okMx, ask: async () => bad })).toMatchObject({ drafted: 1, autoApproved: 0, held: 1 });
    expect((await db.crashEmail.findFirstOrThrow()).status).toBe("draft");
  });

  async function sentMail(i: number, arm: "test" | "control", expId: string, daysAgo: number) {
    const l = await lead(i, { status: "sent", timeZone: "America/Chicago" });
    return db.crashEmail.create({ data: { leadId: l.id, subject: arm === "test" ? B.subject : A.subject, body: "x\n--\nUnsubscribe: {{UNSUBSCRIBE_URL}}", status: "sent", sentAt: new Date(NOW.getTime() - daysAgo * DAY),
      mailbox: "jarne1@send1.test", messageId: `<m${i}@send1.test>`, variant: arm === "test" ? "v3" : "v2", experimentArm: `${expId}:${arm}` } });
  }

  it("replies are counted per arm, with their tone, also when they answer the follow-up; orders from the firm's domain count too", async () => {
    const e = await ab.ensureSampleAb(NOW);
    const b1 = await sentMail(1, "test", e.id, 6);
    const b2 = await sentMail(2, "test", e.id, 6);
    await sentMail(3, "control", e.id, 6);
    const a2 = await sentMail(4, "control", e.id, 6);
    await sentMail(5, "control", e.id, 1);   // too young for the rate
    const f = await db.crashEmail.create({ data: { leadId: b2.leadId, kind: "followup", followsId: b2.id, subject: B.subject, body: "f", status: "sent", sentAt: new Date(NOW.getTime() - 2 * DAY), messageId: "<f2@send1.test>" } });
    await cs.saveMailbox({ address: "jarne1@send1.test", displayName: "Jarne", smtpHostEnv: "CRASH_SMTP_HOST", smtpPortEnv: "CRASH_SMTP_PORT", smtpUserEnv: "CRASH_MB1_USER", smtpPassEnv: "CRASH_MB1_PASS", warmupStart: "2026-12-16" });
    const box = await db.crashMailbox.findFirstOrThrow();
    await ci.processInbound([
      `From: Intake <intake@firm1.test>\nIn-Reply-To: <m1@send1.test>\nSubject: Re: ${B.subject}\n\nYes, please send the link.\n\nOn Mon, Jan 11, Jarne wrote:\n> Want the link to send one case?`,
      `From: Intake <intake@firm2.test>\nIn-Reply-To: <f2@send1.test>\nSubject: Re: ${B.subject}\n\nNot interested, thanks.`,
      `From: Paralegal <pat@firm4.test>\nIn-Reply-To: <m4@send1.test>\nSubject: Re: ${A.subject}\n\nWho is this?`,
    ], box);
    const tones = await db.crashSendEvent.findMany({ where: { kind: "reply" }, orderBy: { recipient: "asc" } });
    expect(tones.map((t) => [t.emailId, t.detail])).toEqual([[b1.id, "tone:positive"], [f.id, "tone:negative"], [a2.id, "tone:neutral"]]);
    await db.crashOrder.create({ data: { firmName: "Firm 1", email: "pat@firm1.test", caseSummary: "s", filesLink: "l", createdAt: new Date(NOW.getTime() - DAY) } });

    const v = await ab.sampleAbView(NOW);
    expect(v.exists).toBe(true);
    expect(v.arms.B).toMatchObject({ sent: 2, matured: 2, replies: 2, positive: 1, orders: 1, per100: 100 });
    expect(v.arms.A).toMatchObject({ sent: 3, matured: 2, replies: 1, positive: 0, orders: 0, per100: 50 });
    expect(v.decision).toMatchObject({ done: false });
    expect((await ce.crashView()).ab?.arms.B.sent).toBe(2);   // the page gets the same numbers (its clock is today)
  });

  it("closes by its own rule once each arm has 60 mature mails; the winner goes to every new lead and the lesson learns", async () => {
    const e = await ab.ensureSampleAb(NOW);
    for (let i = 0; i < 60; i++) {
      const b = await sentMail(1000 + i, "test", e.id, 5);
      await sentMail(2000 + i, "control", e.id, 5);
      if (i < 3) await db.crashSendEvent.create({ data: { mailbox: "jarne1@send1.test", domain: "send1.test", emailId: b.id, recipient: "x", kind: "reply", detail: "tone:positive" } });
    }
    expect(await ab.concludeSampleAb(new Date(NOW.getTime() - 3 * DAY))).toMatchObject({ concluded: false });   // not mature yet
    expect(await ab.concludeSampleAb(NOW)).toMatchObject({ concluded: true, winner: "B" });
    const done = await db.learnExperiment.findUniqueOrThrow({ where: { id: e.id } });
    expect(done).toMatchObject({ status: "kept", baseline: 0, result: 5 });
    expect(done.verdict).toMatch(/B wint/);
    expect(await db.learnLesson.count({ where: { agentId: "crash-explainer", key: SAMPLE_AB.lessonKey } })).toBe(1);
    expect(await ab.concludeSampleAb(NOW)).toMatchObject({ concluded: false });   // re-runnable

    await lead(9999);
    await ce.draftEmails({ mx: okMx, ask });
    expect(await db.crashEmail.findFirstOrThrow({ where: { lead: { email: "intake@firm9999.test" } } })).toMatchObject({ variant: "v3", experimentArm: null });
  });

  it("a B lead's follow-up repeats the free preview", async () => {
    const e = await ab.ensureSampleAb(NOW);
    await cs.saveMailbox({ address: "jarne1@send1.test", displayName: "Jarne", smtpHostEnv: "CRASH_SMTP_HOST", smtpPortEnv: "CRASH_SMTP_PORT", smtpUserEnv: "CRASH_MB1_USER", smtpPassEnv: "CRASH_MB1_PASS", warmupStart: "2026-12-16" });
    const b = await sentMail(1, "test", e.id, 7);
    const a = await sentMail(2, "control", e.id, 7);
    expect(await cs.draftFollowUps({ now: NOW })).toMatchObject({ drafted: 2 });
    const fb = await db.crashEmail.findFirstOrThrow({ where: { followsId: b.id } });
    const fa = await db.crashEmail.findFirstOrThrow({ where: { followsId: a.id } });
    expect(fb.body).toMatch(/free still/);
    expect(fa.body).toMatch(/short demo/);
  });
});
