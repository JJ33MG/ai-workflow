// The new first mail of 29 Dec in the real pipeline (skipped without TEST_DATABASE_URL): off by default; once on, old
// drafts that have not left are written again, only new mails leave, and no model is asked.
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("the new mail in the pipeline (DB)", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const ce = await import("../src/lib/crashExplainer.js");
  const pf = await import("../src/lib/productFailure.js");
  const cs = await import("../src/lib/crashSending.js");
  const { firstMail, isNewMail, newVariant } = await import("../src/lib/crashNewMail.js");
  const { crashSettings, finishEmail } = ce;
  const s = crashSettings({ postalAddress: "1 Main St, Austin, TX 78701", demos: [{ title: "Demo 1 · Left-turn failure to yield (T-bone)", url: "https://x.test/a.mp4" }] });
  const mx = async () => [{ exchange: "mx.test", priority: 10 }];
  const wipe = async () => {
    await db.crashSendEvent.deleteMany(); await db.crashMailbox.deleteMany(); await db.crashEmail.deleteMany(); await db.crashLead.deleteMany(); await db.crashSuppression.deleteMany();
    await db.setting.deleteMany({ where: { key: { in: [ce.SETTINGS_KEY, cs.SENDING_KEY, cs.INBOX_READ_KEY] } } });
  };
  beforeEach(wipe);
  afterAll(async () => { await wipe(); await db.$disconnect(); });
  const settings = (newMail: boolean) => setSetting(ce.SETTINGS_KEY, { sending: true, postalAddress: "1 Main St, Austin, TX 78701", demos: s.demos, newMail });
  const add = (n: string, extra: Record<string, unknown> = {}) => db.crashLead.create({ data: { firmName: `${n} Law`, email: `info@${n}.test`, website: `https://${n}.test`, sourceUrl: `https://${n}.test/contact`, source: "test", state: "TX", focus: "car", addressScore: 3, addressSource: "mailto", mailHost: "google", ...extra } as never });
  const ask = async () => { throw new Error("the new mail never asks a model"); };

  it("is off by default", async () => {
    expect(crashSettings({}).newMail).toBe(false);
    expect(crashSettings({ newMail: "yes" }).newMail).toBe(false);
    await settings(false); await add("old");
    const r = await ce.draftEmails({ mx, ask: async () => ({ subject: "Texas crash cases", body: "Hi Old team,\n\nIllustrative.\n\nShall I?" }) });
    expect(r.drafted).toBe(1);
    expect(isNewMail((await db.crashEmail.findFirstOrThrow()).body)).toBe(false);
  });
  it("replaces every old draft that has not left, without a model, and leaves sent mails alone", async () => {
    await settings(true);
    const waiting = await add("waiting", { status: "approved" });
    await db.crashEmail.create({ data: { leadId: waiting.id, subject: "Old", body: "old", status: "approved", variant: "v2" } });
    const gone = await add("gone", { status: "sent" });
    const first = await db.crashEmail.create({ data: { leadId: gone.id, subject: "Sent", body: "old", status: "sent", sentAt: new Date(), variant: "v2" } });
    await db.crashEmail.create({ data: { leadId: gone.id, kind: "followup", followsId: first.id, subject: "Sent", body: "old", status: "approved" } });
    const optedOut = await add("optout", { status: "unsubscribed" });
    await db.crashEmail.create({ data: { leadId: optedOut.id, subject: "Old", body: "old", status: "approved", variant: "v2" } });
    const pfLead = await add("defense", { status: "approved", source: ce.PF_SOURCE });
    await db.crashEmail.create({ data: { leadId: pfLead.id, subject: "Old", body: "old", status: "approved" } });
    await ce.draftEmails({ mx, ask });
    const mails = await db.crashEmail.findMany({ include: { lead: true } });
    expect(mails.map((m) => m.lead.firmName).sort()).toEqual(["gone Law", "waiting Law"]);
    const w = mails.find((m) => m.leadId === waiting.id)!;
    expect(isNewMail(w.body)).toBe(true);
    expect(w).toMatchObject({ status: "approved", variant: newVariant(waiting.id) });
    expect((await db.crashLead.findUniqueOrThrow({ where: { id: optedOut.id } })).status).toBe("unsubscribed");
    expect((await db.crashLead.findUniqueOrThrow({ where: { id: pfLead.id } })).status).toBe("pf_new");
    const pd = await pf.draftPfEmails({ mx, ask, load: async () => ({ page: true, outreach: true, priceFromUsd: 2900, priceToUsd: 5900, dailyLimit: 5 }) as never });
    expect(pd).toMatchObject({ drafted: 1, autoApproved: 1 });
    expect(await db.crashEmail.findFirstOrThrow({ where: { leadId: pfLead.id } })).toMatchObject({ variant: "pf4", status: "approved" });
  });
  it("holds the mail when the demo is not on the site", async () => {
    await setSetting(ce.SETTINGS_KEY, { postalAddress: "1 Main St, Austin, TX 78701", newMail: true });
    await add("nodemo");
    expect(await ce.draftEmails({ mx, ask })).toMatchObject({ drafted: 1, held: 1, autoApproved: 0 });
  });
  it("29 Dec: reads the firm's own site again before the mail: a criminal defense firm drops out, and a claim needs the site", async () => {
    await settings(true);
    const page = (title: string, body: string) => `<html><head><title>${title}</title></head><body>${body}</body></html>`;
    const sites: Record<string, string> = {
      "https://crash.test": page("Injury Lawyers", "<a>Car Accidents</a><a>Truck Accidents</a><p>car accident lawyer</p>"),
      "https://criminal.test": page("Criminal Defense Lawyers in Santa Barbara", "DUI. Theft. car accident car accident car accident"),
      "https://once.test": page("A Law Firm", "Contracts and wills. We once wrote about a car accident."),
      "https://injury.test": page("Injury firm", "personal injury ".repeat(6) + "one truck accident"),
    };
    const fetchText = async (u: string) => {
      const o = new URL(u);
      if (o.pathname === "/robots.txt") return { ok: false, status: 404, text: "" };
      const t = o.pathname === "/" ? sites[o.origin] : undefined;
      return t ? { ok: true, status: 200, text: t } : { ok: false, status: 404, text: "" };
    };
    const old = new Date("2026-12-20T00:00:00Z");
    for (const n of ["crash", "criminal", "once", "injury", "down"]) await add(n, { evidenceCheckedAt: old });
    // A new mail written before this check is written again too; one on its way out is left alone.
    await ce.draftEmails({ mx, ask });
    expect(await db.crashEmail.count()).toBe(5);
    const r = await ce.draftEmails({ mx, ask, deps: { fetchText, sleep: async () => undefined } });
    expect(r).toMatchObject({ drafted: 2, unfit: 2, unchecked: 1 });
    const mails = await db.crashEmail.findMany({ include: { lead: true } });
    const body = (n: string) => mails.find((m) => m.lead.firmName === `${n} Law`)?.body ?? "";
    expect(mails.map((m) => m.lead.firmName).sort()).toEqual(["crash Law", "injury Law"]);
    expect(body("crash")).toContain("Your website lists car accident cases.");
    expect(body("injury")).not.toContain("Your website lists");
    const lead = async (n: string) => db.crashLead.findFirstOrThrow({ where: { firmName: `${n} Law` } });
    expect((await lead("criminal")).status).toBe(ce.STATUS_NO_CRASH_CASES);
    expect((await lead("once")).status).toBe(ce.STATUS_NO_CRASH_CASES);
    expect((await lead("down")).status).toBe("new");
    expect(await ce.draftEmails({ mx, ask, deps: { fetchText, sleep: async () => undefined } })).toMatchObject({ drafted: 0 });
    expect(await db.crashEmail.count()).toBe(2);
  });
  it("sends only new mails while it is on: the old one stays, the new one carries its still", async () => {
    await settings(true); await cs.markInboxRead(new Date("2026-12-16T14:59:00Z"));
    const box = await cs.saveMailbox({ address: "jarne@send.test", displayName: "Jarne", smtpHostEnv: "CRASH_SMTP_HOST", smtpPortEnv: "CRASH_SMTP_PORT", smtpUserEnv: "CRASH_MB1_USER", smtpPassEnv: "CRASH_MB1_PASS", warmupStart: "2026-12-01" });
    expect(box.ok).toBe(true);
    const a = await add("aold", { status: "approved" }), b = await add("bnew", { status: "approved" });
    const old = await db.crashEmail.create({ data: { leadId: a.id, subject: "Old", body: `old\n--\n${cs.UNSUB_PLACEHOLDER}`, status: "approved", variant: "v2" } });
    const m = finishEmail(firstMail({ firmName: "B", focus: "car" }, s), s);
    await db.crashEmail.create({ data: { leadId: b.id, subject: m.subject, body: m.body, status: "approved", variant: "v4" } });
    const out: { to: string; html?: string }[] = [];
    const o = { mx, dryRun: false, notify: async () => undefined, pages: async () => [], transport: async () => ({ sendMail: async (x: { to: string; html?: string }) => { out.push(x); return { messageId: "<1@t>" }; } }) };
    const first = await cs.sendTick({ ...o, now: new Date("2026-12-16T15:00:00Z") } as never);
    expect(first).toMatchObject({ sent: 1, skipped: { "oude tekst, wordt herschreven": 1 } });
    await cs.sendTick({ ...o, now: new Date("2026-12-16T16:00:00Z") } as never);
    expect(out.map((x) => x.to)).toEqual(["info@bnew.test"]);
    expect(out[0].html).toContain("cid:");
    expect((await db.crashEmail.findUniqueOrThrow({ where: { id: old.id } })).status).toBe("approved");
  });
  it("no approved old draft ever leaves once the new mail is on: first, follow-up, defense or approved again later", async () => {
    await settings(true);
    await setSetting("crashExplainer.productFailure", { page: true, outreach: true });
    try {
      await cs.saveMailbox({ address: "jarne@send.test", displayName: "Jarne", smtpHostEnv: "CRASH_SMTP_HOST", smtpPortEnv: "CRASH_SMTP_PORT", smtpUserEnv: "CRASH_MB1_USER", smtpPassEnv: "CRASH_MB1_PASS", warmupStart: "2026-12-01" });
      const old = (leadId: string, extra: Record<string, unknown> = {}) => db.crashEmail.create({ data: { leadId, subject: "Old", body: `Hi\n--\n${cs.UNSUB_PLACEHOLDER}`, status: "approved", ...extra } as never });
      await old((await add("one", { status: "approved" })).id, { variant: "v2" });
      await old((await add("two", { status: "approved" })).id, { variant: "v3" });
      await old((await add("def", { status: "approved", source: ce.PF_SOURCE })).id);
      const l = await add("sentbefore", { status: "sent" });
      const f = await db.crashEmail.create({ data: { leadId: l.id, subject: "S", body: "old", status: "sent", sentAt: new Date("2026-12-07T15:00:00Z"), variant: "v2" } });
      await old(l.id, { kind: "followup", followsId: f.id });
      const review = await old((await add("review", { status: "in_review" })).id, { status: "in_review", variant: "v2" });
      const out: string[] = [];
      const o = { mx, dryRun: false, notify: async () => undefined, pages: async () => [], transport: async () => ({ sendMail: async (x: { to: string }) => { out.push(x.to); return { messageId: "<1@t>" }; } }) };
      const tick = async (at: string) => { await cs.markInboxRead(new Date(at)); return cs.sendTick({ ...o, now: new Date(at) } as never); };
      expect((await tick("2026-12-16T15:00:00Z")).skipped).toMatchObject({ "oude tekst, wordt herschreven": 4 });
      await ce.approveReviewed({ emailIds: [review.id] });
      expect((await tick("2026-12-16T16:00:00Z")).skipped).toMatchObject({ "oude tekst, wordt herschreven": 5 });
      await tick("2026-12-16T17:00:00Z");
      expect(out).toEqual([]);
      // The same queue does leave with the setting off, so the check above proves the rule and not a closed gate.
      await settings(false);
      expect((await tick("2026-12-16T18:00:00Z")).sent).toBe(1);
      expect(out).toHaveLength(1);
    } finally { await db.setting.deleteMany({ where: { key: "crashExplainer.productFailure" } }); }
  });
  it("a corrected new mail may keep its own link, no other", async () => {
    await settings(true);
    const l = await add("fix", { status: "approved" });
    const m = finishEmail(firstMail({ firmName: "Doan Law", focus: "truck" }, s), s);
    const e = await db.crashEmail.create({ data: { leadId: l.id, subject: m.subject, body: m.body, status: "approved", variant: "v4" } });
    expect(await ce.correctApprovedEmail(e.id, { subject: m.subject, text: m.body })).toMatchObject({ ok: true });
    expect(await ce.correctApprovedEmail(e.id, { subject: m.subject, text: `${m.body.split("\n--\n")[0]} https://evil.test` })).toMatchObject({ ok: false });
  });
});
