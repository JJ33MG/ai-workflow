// PlotFlight outreach against a real PostgreSQL (skipped without TEST_DATABASE_URL), with a fake SMTP transport, inbox,
// DNS and web: nothing leaves while one line of the gate is open; then one mail per tick, inside the warm-up and the
// recipient's hours, never twice; bounces, opt-outs, customers and unknown messages each end where they belong; and
// Crash Explainer's tables and settings are never touched.
import type { AddressInfo } from "node:net";
import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const TUE = new Date("2027-01-05T16:00:00Z");   // 10:00 Chicago, 11:00 New York, 08:00 Los Angeles
const min = (n: number, from = TUE) => new Date(from.getTime() + n * 60_000);
const ADDR = "PlotFlight, Vodickova 12, 110 00 Prague, Czech Republic";
const ENV = { PLOTFLIGHT_SMTP_HOST: "smtp.gmail.com", PLOTFLIGHT_SMTP_PORT: "465", PLOTFLIGHT_IMAP_HOST: "imap.gmail.com", PLOTFLIGHT_MB1_USER: "hello@plotflight.com", PLOTFLIGHT_MB1_PASS: "x" };
const BODY = `Hi there,

I saw your 15.2-acre tract in Blanco County. Buyers who live far away often cannot tell from photos where a tract ends or how the ground runs.

We make a short 3D flyover of a parcel from official map data, without a drone, with a one-page fact sheet that names the source of every fact. Should I make a free preview still of this tract?`;

describe.skipIf(!url)("PlotFlight outreach (DB)", async () => {
  const { db, getSetting, setSetting } = await import("../src/db.js");
  const ps = await import("../src/lib/plotSending.js");

  const wipe = async () => {
    await db.plotSendEvent.deleteMany(); await db.plotInbound.deleteMany(); await db.plotMail.deleteMany(); await db.plotProspect.deleteMany(); await db.plotSuppression.deleteMany();
    await db.crashSuppression.deleteMany({ where: { email: { endsWith: ".pf.com" } } });
    await db.setting.deleteMany({ where: { key: { in: [ps.OUTREACH_KEY, ps.STATE_KEY, "plotflight.orders"] } } });
    for (const k of Object.keys(ENV)) delete process.env[k];
    sent.length = 0; told.length = 0; digests.length = 0;
  };
  const sent: { to: string; from: string; text: string; headers: Record<string, string> }[] = [];
  const told: string[] = [], digests: string[] = [];
  const digest = async (t: string) => { digests.push(t); };
  const transport = async () => ({ sendMail: async (m: (typeof sent)[number]) => { sent.push(m); return { messageId: `<m${sent.length}@plotflight.com>` }; } });
  const mx = async () => [{ exchange: "mx.test", priority: 10 }];
  const page = async (u: string) => `<a href="mailto:info@${new URL(u).hostname}">mail</a><h1>15.2 acres of wooded land in Blanco County, Texas</h1>`;
  const tick = (now = TUE, o: object = {}) => ps.sendPlotTick({ now, dryRun: false, transport, notify: async (t) => { told.push(t); }, rand: () => 0, mx, page, ...o });
  const dns = { txt: async (n: string) => (n.startsWith("google.") ? ["v=DKIM1; k=rsa; p=x"] : n.startsWith("_dmarc.") ? ["v=DMARC1; p=none"] : ["v=spf1 include:_spf.google.com ~all"]) };
  const quiet = { read: async () => ({ mails: [], more: false }), markSeen: async () => undefined };

  async function open(now = TUE) {
    Object.assign(process.env, ENV);
    await ps.saveOutreach({ enabled: true, postalAddress: ADDR });
    await ps.mailboxRound({ now, digest, reader: quiet, verify: async () => true, dns });
  }
  async function prospect(n: string, o: Record<string, unknown> = {}) {
    const host = `${n}.pf.com`;
    const r = await ps.addProspect({ name: `Land Office ${n}`, kind: "land_broker", email: `info@${host}`, sourceUrl: `https://${host}/contact`, reason: "Lists rural tracts in the Hill Country", reasonUrl: `https://${host}/listings`, country: "US", region: "TX", ...o });
    if (!r.ok) throw new Error(r.error);
    return r.id;
  }
  async function draft(n: string, o: Record<string, unknown> = {}, p: Record<string, unknown> = {}) {
    const host = `${n}.pf.com`, prospectId = await prospect(n, p);
    const r = await ps.addMail({ prospectId, subject: "Your 15.2 acres in Blanco County", body: BODY, details: [{ inMail: "15.2-acre tract in Blanco County", quote: "15.2 acres of wooded land in Blanco County", sourceUrl: `https://${host}/listings` }], ...o });
    if (!r.ok) throw new Error(r.error);
    return r.id;
  }
  const approved = async (n: string, p: Record<string, unknown> = {}) => { const id = await draft(n, {}, p); const r = await ps.approveMail(id, true, { mx, page, now: TUE }); expect(r).toMatchObject({ ok: true, status: "approved", issues: [] }); return id; };
  const status = async (id: string) => (await db.plotMail.findUniqueOrThrow({ where: { id } })).status;
  const reader = (raws: string[], at = TUE) => { const seen: string[] = []; return { seen, read: async (known: Set<string>) => ({ mails: raws.map((raw, i) => ({ key: `1:${i + 1}`, raw, at })).filter((m) => !known.has(m.key)), more: false }), markSeen: async (k: string[]) => { seen.push(...k); } }; };

  beforeEach(wipe);
  afterEach(() => { for (const k of Object.keys(ENV)) delete process.env[k]; });
  afterAll(async () => { await wipe(); await db.$disconnect(); });

  it("is off out of the box and names everything the first mail waits for", async () => {
    const all = (await ps.plotGate(TUE, true)).join(" | ");
    for (const re of [/schakelaar staat uit/, /DRY_RUN/, /PLOTFLIGHT_SMTP_HOST.*PLOTFLIGHT_MB1_PASS.*PLOTFLIGHT_IMAP_HOST/, /postadres.*CAN-SPAM/]) expect(all).toMatch(re);
    Object.assign(process.env, ENV);
    const linked = (await ps.plotGate(TUE, false)).join(" | ");
    for (const re of [/inlogtest/, /DNS/, /inbox niet gelezen/]) expect(linked).toMatch(re);
    expect((await ps.outreachView(TUE)).status).toBe("off");
  });

  it("each blocker alone keeps the mail in; with all gone exactly one leaves, with our own link and address", async () => {
    await open();
    const id = await approved("a");
    await ps.saveOutreach({ postalAddress: "" });
    expect((await tick()).reasons.join()).toMatch(/postadres/);
    await ps.saveOutreach({ postalAddress: ADDR, enabled: false });
    expect((await tick()).reasons.join()).toMatch(/schakelaar/);
    await ps.saveOutreach({ enabled: true });
    expect((await tick(TUE, { dryRun: true })).reasons.join()).toMatch(/DRY_RUN/);
    expect((await tick(min(200))).reasons.join()).toMatch(/inbox niet gelezen/);
    expect(sent).toHaveLength(0);
    expect(await tick()).toEqual({ sent: 1, reasons: [] });
    expect(sent[0].from).toContain("hello@plotflight.com");
    expect(sent[0].text).toContain(ADDR);
    expect(sent[0].text).toMatch(/https:\/\/plotflight\.com\/u\/[\w-]{20,}/);
    const m = await db.plotMail.findUniqueOrThrow({ where: { id } });
    expect(m).toMatchObject({ status: "sent", sendDay: "2027-01-05", messageId: "<m1@plotflight.com>" });
    expect((await tick(min(30))).reasons.join()).toMatch(/geen goedgekeurde/);
    expect(sent).toHaveLength(1);
  });

  it("stores per mail whether it went with the still, and counts answers per half", async () => {
    await open();
    const ids = [await approved("v1"), await approved("v2")], all = await db.plotMail.findMany({ where: { id: { in: ids } } });
    expect(all.every((m) => m.variant === null)).toBe(true);
    for (const m of (await ps.outreachView(TUE)).mails) {
      expect(m.variant).toMatch(/^(still|plain)$/);
      expect(m.caption === null).toBe(m.variant === "plain");
    }
    // one of each, whatever the ids hash to
    const { plotVariant } = await import("../src/lib/plotStills.js");
    await tick();
    const first = await db.plotMail.findFirstOrThrow({ where: { status: "sent" } });
    expect(first.variant).toBe(plotVariant(first.prospectId));
    const m = sent[0] as unknown as { html: string; text: string; attachments?: unknown[] };
    expect(m.html).toContain("max-width:560px");
    expect(m.attachments?.length ?? 0).toBe(first.variant === "still" ? 1 : 0);
    expect(m.text.includes("Example of another property")).toBe(first.variant === "still");
    await db.plotSendEvent.create({ data: { kind: "reply", mailId: first.id, recipient: "x", detail: "", at: TUE } });
    const ab = (await ps.outreachView(TUE)).ab;
    expect(ab[first.variant as "still" | "plain"]).toEqual({ sent: 1, replies: 1 });
    expect(ab[first.variant === "still" ? "plain" : "still"]).toEqual({ sent: 0, replies: 0 });
  });

  it("a still of their own listing: words, picture and approval go together, and it is counted apart", async () => {
    await open();
    const sharp = (await import("sharp")).default, st = await import("../src/lib/plotStills.js");
    const jpegBase64 = (await sharp({ create: { width: 960, height: 540, channels: 3, background: "#567" } }).jpeg().toBuffer()).toString("base64");
    const still = { jpegBase64, place: "15.2 acres in Blanco County", listedAcres: 15.2, officialAcres: 15, parcelIds: ["22548"], proof: "tax_id" };
    const first = "Hi there,\n\nI saw your 15.2-acre tract in Blanco County. A buyer from away may wonder where it ends.";
    const id = await draft("own1", { body: `${first}\n\n${st.standardText("tract")}` });
    expect(await ps.approveMail(id, true, { mx, page, now: TUE })).toMatchObject({ status: "approved" });

    expect(await ps.setOwnStill(id, { ...still, officialAcres: 12 })).toMatchObject({ ok: false, status: 400 });
    expect(await status(id)).toBe("approved");
    const put = await ps.setOwnStill(id, still);
    expect(put).toMatchObject({ ok: true, issues: [], caption: "Your 15.2 acres in Blanco County, drawn from the public parcel map. Preview, not a survey.", body: `${first}\n\n${st.ownText("tract")}` });
    // unread again: nothing leaves before Claude looked at the picture
    expect(await status(id)).toBe("draft");
    expect((await tick()).sent).toBe(0);
    const line = (await ps.outreachView(TUE)).mails[0];
    expect(line).toMatchObject({ variant: "own", caption: (put as { caption: string }).caption, own: { place: still.place, parcelIds: ["22548"] } });
    expect(JSON.stringify(line)).not.toContain("jpeg");

    // taken off again: exactly the mail of before; then back on
    expect(await ps.setOwnStill(id, null)).toMatchObject({ ok: true, issues: [], caption: null, body: `${first}\n\n${st.standardText("tract")}` });
    expect(await ps.ownStillJpeg(id)).toBeNull();
    await ps.setOwnStill(id, still);
    // words that offer the still again are held
    await ps.editMail(id, { body: `${first}\n\n${st.standardText("tract")}` });
    expect(await ps.approveMail(id, true, { mx, page, now: TUE })).toMatchObject({ status: "held", issues: ["de tekst biedt nog een beeld aan dat er al bij zit"] });
    await ps.editMail(id, { body: `${first}\n\n${st.ownText("tract")}` });
    expect(await ps.approveMail(id, true, { mx, page, now: TUE })).toMatchObject({ status: "approved", issues: [] });

    expect((await tick()).sent).toBe(1);
    const m = sent[0] as unknown as { html: string; text: string; attachments: { filename: string; content: Buffer }[] };
    expect(m.attachments).toHaveLength(1);
    expect(m.attachments[0].filename).toBe("your-land-preview.jpg");
    expect(Buffer.from(m.attachments[0].content).toString("base64")).toBe(jpegBase64);
    expect(m.text).toContain("Your 15.2 acres in Blanco County, drawn from the public parcel map.");
    expect(m.text).not.toMatch(/Example of another|send you the still/);
    expect((await db.plotMail.findUniqueOrThrow({ where: { id } })).variant).toBe("own");
    expect((await ps.outreachView(TUE)).ab).toEqual({ still: { sent: 0, replies: 0 }, plain: { sent: 0, replies: 0 }, own: { sent: 1, replies: 0 } });
    // sent is sent
    expect(await ps.setOwnStill(id, null)).toMatchObject({ ok: false, status: 409 });
    expect(await ps.ownStillJpeg(id)).not.toBeNull();
    expect(await ps.setOwnStill("nope", still)).toMatchObject({ ok: false, status: 404 });
  });

  it("a login that fails or was made with another user does not count; missing DKIM blocks", async () => {
    Object.assign(process.env, ENV);
    await ps.testMailbox({ now: TUE, dns, verify: async () => { throw new Error("Invalid login: 535"); } });
    expect(await ps.mailboxProof()).toEqual({ live: false, error: "Invalid login: 535" });
    await ps.testMailbox({ now: TUE, verify: async () => true, dns: { txt: async (n) => { if (n.startsWith("google.")) throw Object.assign(new Error("x"), { code: "ENOTFOUND" }); return dns.txt(n); } } });
    expect(await ps.mailboxProof()).toEqual({ live: true, error: null });
    expect((await ps.plotGate(TUE, false)).join()).toMatch(/DKIM ontbreekt/);
    process.env.PLOTFLIGHT_MB1_USER = "other@plotflight.com";
    expect((await ps.mailboxProof()).live).toBe(false);
  });

  it("holds a draft until Claude read it, and every reason is stored; an edit needs a new reading", async () => {
    await open();
    const id = await draft("b");
    expect(await ps.approveMail(id, undefined)).toMatchObject({ ok: false, status: 400 });
    const lie = await ps.approveMail(id, true, { mx, now: TUE, page: async (u) => (u.endsWith("/listings") ? "<p>Another tract</p>" : page(u)) });
    expect(lie).toMatchObject({ ok: true, status: "held" });
    expect(JSON.stringify(lie)).toMatch(/staat niet op/);
    const nowhere = await ps.approveMail(id, true, { mx, now: TUE, page: async (u) => (u.endsWith("/contact") ? "<p>call us</p>" : page(u)) });
    expect(JSON.stringify(nowhere)).toMatch(/adres staat niet zichtbaar/);
    expect(JSON.stringify(await ps.approveMail(id, true, { mx: async () => [], page, now: TUE }))).toMatch(/MX/);
    expect(await ps.approveMail(id, true, { mx, page, now: TUE })).toMatchObject({ status: "approved" });
    expect(await ps.editMail(id, { body: `${BODY}\n\nWe guarantee it.` })).toMatchObject({ ok: true });
    expect(await status(id)).toBe("draft");
    expect((await tick()).sent).toBe(0);
  });

  it("a mail read before there was a postal address goes by itself once the address is set", async () => {
    Object.assign(process.env, ENV);
    const id = await draft("c");
    expect(await ps.approveMail(id, true, { mx, page, now: TUE })).toMatchObject({ status: "held" });
    await open();
    expect(await tick()).toEqual({ sent: 1, reasons: [] });
    expect(await status(id)).toBe("sent");
  });

  it("refuses Belgium, a guessed address, an unknown state, an earlier opt-out (also from Crash Explainer), a customer and a second mail", async () => {
    await open();
    const be = await draft("be", {}, { country: "BE", region: "", legalForm: "BV" });
    expect(JSON.stringify(await ps.approveMail(be, true, { mx, page, now: TUE }))).toMatch(/België: gesloten/);
    await expect(prospect("g", { sourceUrl: "https://elsewhere.com/list" })).rejects.toThrow(/eigen site/);
    await expect(prospect("s", { region: "" })).rejects.toThrow(/tijdzone/);
    await db.crashSuppression.create({ data: { email: "info@o.pf.com", reason: "test" } });
    await expect(prospect("o")).rejects.toThrow(/afgemeld/);
    await setSetting("plotflight.orders", [{ id: "pf_1", email: "Info@k.pf.com" }]);
    expect(JSON.stringify(await ps.approveMail(await draft("k"), true, { mx, page, now: TUE }))).toMatch(/al klant/);
    const p = await db.plotProspect.findUniqueOrThrow({ where: { email: "info@k.pf.com" } });
    expect(await ps.addMail({ prospectId: p.id, subject: "x", body: "y" })).toMatchObject({ ok: false, status: 409 });
  });

  it("keeps the gap, the day's budget of 5 and the recipient's hours; two ticks at once send one mail", async () => {
    await open();
    for (const n of ["d1", "d2", "d3", "d4", "d5", "d6"]) await approved(n);
    const both = await Promise.all([tick(), tick()]);
    expect(both[0].sent + both[1].sent).toBe(1);
    expect((await tick(min(3))).reasons.join()).toMatch(/tussenpoos/);
    for (let i = 1; i <= 8; i++) await tick(min(i * 7));
    expect(sent).toHaveLength(5);
    expect(new Set(sent.map((m) => m.to)).size).toBe(5);
    expect((await tick(min(70))).reasons.join()).toMatch(/dagplafond/);
    expect(await ps.budget(min(70))).toEqual({ day: 1, cap: 5, used: 5, left: 0 });
    const wed = new Date("2027-01-06T16:00:00Z");
    expect(await ps.budget(wed)).toEqual({ day: 2, cap: 5, used: 0, left: 5 });
    const early = new Date("2027-01-06T14:00:00Z"), sat = new Date("2027-01-09T16:00:00Z");   // 08:00 in Texas; a Saturday
    for (const t of [early, sat]) { await ps.mailboxRound({ now: t, digest, reader: quiet, verify: async () => true, dns }); expect((await tick(t)).reasons.join()).toMatch(/werkuren/); }
  });

  it("a refused mail goes back in the queue; one with an unknown result is never sent again and is shown", async () => {
    await open();
    const id = await approved("e");
    const fail = (e: object) => async () => ({ sendMail: async () => { throw Object.assign(new Error("boom"), e); } });
    await tick(TUE, { transport: fail({ code: "EAUTH" }) });
    expect(await status(id)).toBe("approved");
    expect((await ps.budget(TUE)).used).toBe(0);
    await tick(min(10), { transport: fail({ code: "ETIMEDOUT", command: "DATA" }) });
    expect(await status(id)).toBe("sending");
    expect((await tick(min(30))).sent).toBe(0);
    expect((await ps.outreachView(min(40))).unknownResult.map((x) => x.id)).toEqual([id]);
    // 29 Dec: everyone we already have is listed, also after the mail left, so nobody is looked up twice.
    const have = await db.plotProspect.findMany({ select: { email: true } });
    expect(have.length).toBeGreaterThan(0);
    expect((await ps.outreachView(min(40))).known.map((k) => k.email).sort()).toEqual(have.map((h) => h.email).sort());
    expect((await ps.budget(min(40))).used).toBe(1);
  });

  it("inbox: bounce, opt-out and answers find their mail; a customer and an unknown message stay unread and are shown with their text", async () => {
    await open();
    const ids: string[] = [];
    for (const n of ["f1", "f2", "f3"]) ids.push(await approved(n));
    for (let i = 0; i < 3; i++) await tick(min(i * 7));
    const waiting = await draft("f4");
    await setSetting("plotflight.orders", [{ id: "pf_9", email: "Buyer@home.org" }]);
    const token = (await db.plotMail.findUniqueOrThrow({ where: { id: ids[1] } })).unsubToken;
    const r = reader([
      `From: mailer-daemon@googlemail.com\r\nContent-Type: multipart/report; report-type=delivery-status\r\n\r\nFinal-Recipient: rfc822; info@f1.pf.com\r\nStatus: 5.1.1\r\nDiagnostic-Code: smtp; 550 5.1.1 user unknown\r\n\r\nX-PlotFlight-Mail-Id: ${ids[0]}`,
      `From: info@f2.pf.com\r\nSubject: unsubscribe ${token}\r\n\r\n`,
      `From: Ann <ann@f3.pf.com>\r\nSubject: Re: Your 15.2 acres\r\nIn-Reply-To: <m3@plotflight.com>\r\n\r\nYes please <script>alert(1)</script>\r\n\r\nOn Tue, Jan 5, 2027 PlotFlight wrote:\r\n> reply "unsubscribe"`,
      "From: buyer@home.org\r\nSubject: My video\r\n\r\nWhen does it arrive?",
      "From: someone@else.net\r\nSubject: Hello\r\n\r\nWho are you?",
      "From: MAILER-DAEMON@x.com\r\nContent-Type: multipart/report; report-type=delivery-status\r\n\r\nFinal-Recipient: rfc822; nobody@known.com\r\nStatus: 5.1.1",
    ]);
    const run = () => ps.processPlotInbox({ reader: r, now: min(30), dryRun: false, digest });
    expect(await run()).toEqual({ counts: { bounce: 1, unsubscribe: 1, reply: 1, customer: 1, unknown: 2 }, error: null });
    expect(r.seen).toEqual(["1:1", "1:2"]);
    expect(digests).toEqual(["PlotFlight-inbox: 1 van een klant, 1 van een aangeschreven bedrijf, 2 onbekend. Lezen: Proeven → PlotFlight → Mails."]);
    expect((await run()).counts).toEqual({});           // the same messages again change nothing
    expect(digests).toHaveLength(1);
    const st = Object.fromEntries((await db.plotProspect.findMany()).map((p) => [p.email.split(".")[0], p.status]));
    expect(st).toEqual({ "info@f1": "bounced", "info@f2": "unsubscribed", "info@f3": "replied", "info@f4": "new" });
    expect((await db.plotSuppression.findMany()).map((x) => x.email).sort()).toEqual(["info@f1.pf.com", "info@f2.pf.com"]);
    const v = await ps.outreachView(min(31));
    expect(v.waiting).toBe(4);
    expect(v.inbox.find((x) => x.kind === "reply")!.text).toBe("Yes please <script>alert(1)</script>");
    expect(v.inbox.find((x) => x.kind === "customer")).toMatchObject({ orderId: "pf_9", text: "When does it arrive?" });
    expect(v.totals).toMatchObject({ sent: 3, hardBounces: 1, unsubscribes: 1, replies: 1 });
    expect(await status(waiting)).toBe("draft");
    // under DRY_RUN nothing is marked in the real mailbox
    await db.plotInbound.deleteMany(); r.seen.length = 0;
    await ps.processPlotInbox({ reader: r, now: min(30), dryRun: true, digest });
    expect(r.seen).toEqual([]);
  });

  it("an inbox that cannot be read stops the sending instead of flying blind", async () => {
    await open();
    await approved("h");
    const r = await ps.processPlotInbox({ now: min(200), digest, reader: { read: async () => { throw new Error("AUTHENTICATIONFAILED"); }, markSeen: async () => undefined } });
    expect(r.error).toMatch(/AUTHENTICATIONFAILED/);
    expect((await tick(min(200))).reasons.join()).toMatch(/inbox niet gelezen.*AUTHENTICATIONFAILED/);
  });

  it("a complaint pauses with one message and stays paused; 3 dead addresses in a day pause too, and that lifts itself later", async () => {
    await open();
    await approved("i");
    await db.plotSendEvent.create({ data: { kind: "complaint", at: TUE } });
    expect((await tick()).reasons.join()).toMatch(/gepauzeerd: 1 spamklacht/);
    await tick(min(5));
    expect(told).toHaveLength(1);
    const later = new Date("2027-01-07T16:00:00Z");
    await ps.mailboxRound({ now: later, digest, reader: quiet, verify: async () => true, dns });
    expect((await tick(later)).reasons.join()).toMatch(/gepauzeerd/);
    await ps.setPaused(null, later, "Jarne");
    for (let i = 0; i < 3; i++) await db.plotSendEvent.create({ data: { kind: "hard_bounce", detail: "5.1.1 user unknown", at: later } });
    expect((await tick(later)).reasons.join()).toMatch(/harde bounces 3 in 24 uur/);
    const fri = new Date("2027-01-08T17:00:00Z");
    await db.plotSendEvent.createMany({ data: Array.from({ length: 40 }, () => ({ kind: "sent", at: later })) });
    await ps.mailboxRound({ now: fri, digest, reader: quiet, verify: async () => true, dns });
    expect((await tick(fri)).sent).toBe(1);
  });

  it("the unsubscribe page works on plotflight.com: a GET only shows the button, the one-click POST opts out", async () => {
    await open();
    await approved("j");
    await tick();
    const token = (await db.plotMail.findFirstOrThrow()).unsubToken!;
    const express = (await import("express")).default, http = await import("node:http");
    const { plotflightHost, plotflightRoutes } = await import("../src/plotflightHost.js");
    const { plotflightOutreachRoutes } = await import("../src/plotflightOutreachRoutes.js");
    const app = express(), admin = (_q: unknown, r: import("express").Response) => { r.status(401).end(); };
    app.use(plotflightHost(["plotflight.com"]));
    plotflightOutreachRoutes(app, admin); plotflightRoutes(app, admin);
    const srv = app.listen(0), port = (srv.address() as AddressInfo).port;
    const call = (method: string, path: string, body = "") => new Promise<{ status: number; text: string }>((ok, bad) => {
      const q = http.request({ host: "127.0.0.1", port, path, method, headers: { host: "plotflight.com", "content-type": "application/x-www-form-urlencoded", "content-length": Buffer.byteLength(body) } }, (r) => { let t = ""; r.on("data", (c) => (t += c)); r.on("end", () => ok({ status: r.statusCode!, text: t })); });
      q.on("error", bad); q.end(body);
    });
    try {
      const g = await call("GET", `/u/${token}`);
      expect(g.status).toBe(200);
      expect(g.text).toContain('<form method="post">');
      expect(await db.plotSuppression.count()).toBe(0);
      expect((await call("POST", `/u/${token}`, "List-Unsubscribe=One-Click")).status).toBe(200);
      expect((await call("POST", `/u/${token}`, "List-Unsubscribe=One-Click")).status).toBe(200);
      expect(await db.plotSuppression.count()).toBe(1);
      expect(await db.plotSendEvent.count({ where: { kind: "unsubscribe" } })).toBe(1);
      expect((await call("POST", "/u/aaaaaaaaaaaaaaaaaaaa")).status).toBe(404);
      expect((await call("GET", "/api/plotflight/outreach")).status).toBe(404);   // the admin API is not on this host
      expect((await call("POST", "/api/plotflight/outreach/settings")).status).toBe(404);
    } finally { srv.close(); srv.closeAllConnections(); }
  });

  it("never touches Crash Explainer's tables or settings", async () => {
    const count = async () => [await db.crashMailbox.count(), await db.crashLead.count(), await db.crashEmail.count(), await db.crashSendEvent.count(), await db.crashSuppression.count(), JSON.stringify(await getSetting("crashExplainer.sending"))];
    const before = await count();
    await open(); await approved("z"); await tick();
    expect(sent).toHaveLength(1);
    expect(await count()).toEqual(before);
  });
});
