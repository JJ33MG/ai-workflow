// Crash Explainer against a real PostgreSQL (skipped without TEST_DATABASE_URL), with the web and the model faked:
// leads only from sites that allow it and publish a role address, one draft per lead, ten drafts as ONE visual approval
// whose Approve sends nothing, opt-outs honoured, the AI reply step off, orders stored and Jarne told once.
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
/** Every test domain "has" a mail server; the real DNS check is tested in crash-verify.test.ts and below. */
const okMx = async () => [{ exchange: "mx.test", priority: 10 }];
if (url) process.env.DATABASE_URL = url;

const overpass = JSON.stringify({ elements: [
  { tags: { name: "Smith Injury Law", website: "https://www.smithinjury.com", "addr:city": "Austin" } },
  { tags: { name: "Wills & Trusts PLLC", website: "https://willsandtrusts.com" } },
  { tags: { name: "Blocked Firm", website: "blockedfirm.com" } },
  { tags: { name: "Personal Lawyers", website: "https://jonesaccident.com" } },
  { tags: { name: "No Site" } },
] });
const pages: Record<string, string> = {
  "https://overpass-api.de/api/interpreter": overpass,
  "https://www.smithinjury.com/robots.txt": "User-agent: *\nDisallow: /wp-admin",
  "https://www.smithinjury.com/": "Car accident and personal injury lawyers. Email intake@smithinjury.com or john.smith@smithinjury.com",
  "https://willsandtrusts.com/": "Estate planning. info@willsandtrusts.com",
  "https://blockedfirm.com/robots.txt": "User-agent: *\nDisallow: /",
  "https://jonesaccident.com/": "Truck accident attorneys. Call us.",
  "https://jonesaccident.com/contact": "Write to info@jonesaccident.com",
};
const fetched: string[] = [];
const deps = {
  fetchText: async (u: string) => { fetched.push(u); return u in pages ? { ok: true, status: 200, text: pages[u] } : { ok: false, status: 404, text: "" }; },
  sleep: async () => undefined,
};

describe.skipIf(!url)("crash explainer (DB)", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const ce = await import("../src/lib/crashExplainer.js");

  beforeEach(async () => {
    await db.crashEmail.deleteMany(); await db.crashLead.deleteMany(); await db.crashCheckedSite.deleteMany(); await db.crashOrder.deleteMany(); await db.crashSuppression.deleteMany();
    await db.approval.deleteMany({ where: { kind: ce.REVIEW_KIND } });
    await db.setting.deleteMany({ where: { key: ce.SETTINGS_KEY } });
    fetched.length = 0;
  });
  afterAll(async () => {
    await db.crashEmail.deleteMany(); await db.crashLead.deleteMany(); await db.crashCheckedSite.deleteMany(); await db.crashOrder.deleteMany(); await db.crashSuppression.deleteMany();
    await db.approval.deleteMany({ where: { kind: ce.REVIEW_KIND } });
    await db.setting.deleteMany({ where: { key: ce.SETTINGS_KEY } });
    await db.$disconnect();
  });

  it("corrects the text of an approved, unsent e-mail and keeps its footer; never a sent one or one that breaks the rules", async () => {
    const lead = await db.crashLead.create({ data: { firmName: "x.com", email: "info@x.com", website: "https://x.com", sourceUrl: "https://x.com/", source: "test" } });
    const footer = "\n\n--\nJarne · Crash Explainer\nAddress line\n\nThis is a commercial message (advertisement).";
    const mail = await db.crashEmail.create({ data: { leadId: lead.id, subject: "Visuals", body: `Hi x.com team, One block. Would a sample help?${footer}`, status: "approved" } });
    const r = await ce.correctApprovedEmail(mail.id, { subject: "Visuals for experts", text: "Hi X Law team,\n\nFirst part, illustrative only.\n\nWould a sample help?" });
    expect(r).toMatchObject({ ok: true });
    const after = await db.crashEmail.findUniqueOrThrow({ where: { id: mail.id } });
    expect(after.subject).toBe("Visuals for experts");
    expect(after.body).toBe(`Hi X Law team,\n\nFirst part, illustrative only.\n\nWould a sample help?${footer}`);
    expect(after.status).toBe("approved");
    // 29 Dec: text sent back with its footer, on a mail that already had two, leaves one opt-out.
    await db.crashEmail.update({ where: { id: mail.id }, data: { body: `Hi.${footer}${footer}` } });
    expect(await ce.correctApprovedEmail(mail.id, { subject: "S", text: `Hi X.${footer}` })).toMatchObject({ ok: true });
    expect((await db.crashEmail.findUniqueOrThrow({ where: { id: mail.id } })).body).toBe(`Hi X.${footer}`);
    await db.crashEmail.update({ where: { id: mail.id }, data: { status: "sent", sentAt: new Date() } });
    expect(await ce.correctApprovedEmail(mail.id, { subject: "S", text: "Hi team,\n\nA.\n\nB?" })).toMatchObject({ ok: false });
  });

  // 28 Dec: 40 mails waited in the queue, the view gave 30, so ten could leave unread.
  it("shows every waiting e-mail, also when more than 30 wait", async () => {
    for (let i = 0; i < 45; i++) {
      const lead = await db.crashLead.create({ data: { firmName: `F${i}`, email: `info@f${i}.com`, website: `https://f${i}.com`, sourceUrl: `https://f${i}.com/`, source: "test" } });
      await db.crashEmail.create({ data: { leadId: lead.id, subject: "S", body: "Hi team,\n\nA.\n\nB?", status: "approved" } });
    }
    expect((await ce.crashView()).drafts).toHaveLength(45);
  });

  it("releases a held draft only when the corrected text passes every check (Claude's work block)", async () => {
    const lead = await db.crashLead.create({ data: { firmName: "Held Law", email: "info@heldlaw.com", website: "https://heldlaw.com", sourceUrl: "https://heldlaw.com/", source: "test", status: "drafted" } });
    const s = await ce.saveSettings({ postalAddress: "Crash Explainer, Street 1, 140 00 Praha 4, Czech Republic" });
    const long = `Hi Held Law team,\n\n${"When fault is disputed the adjuster gets text. ".repeat(12)}\n\nIt is an illustration, not an expert reconstruction.\n\nShould I send the demo?`;
    const held = ce.finishEmail({ subject: "Car crash cases", body: long }, s, "US");
    const mail = await db.crashEmail.create({ data: { leadId: lead.id, subject: held.subject, body: held.body, status: "draft", variant: "v2" } });
    // unchanged: still too long, so it stays held and the reasons come back
    const no = await ce.releaseHeldDraft(mail.id, {});
    expect(no.ok).toBe(false);
    expect(no.issues?.join(" ")).toMatch(/longer than/);
    expect((await db.crashEmail.findUniqueOrThrow({ where: { id: mail.id } })).status).toBe("draft");
    // a link is refused too
    expect((await ce.releaseHeldDraft(mail.id, { text: "Hi Held Law team,\n\nSee https://x.com, an illustration.\n\nShould I send the demo?" })).ok).toBe(false);
    const text = "Hi Held Law team,\n\nWhen fault is disputed, the adjuster gets the crash as text and a police sketch.\n\nWe turn your file into an animation for $390. It is an illustration, not an expert reconstruction.\n\nShould I send the demo?";
    const yes = await ce.releaseHeldDraft(mail.id, { text });
    expect(yes).toMatchObject({ ok: true });
    const after = await db.crashEmail.findUniqueOrThrow({ where: { id: mail.id } });
    expect(after.status).toBe("approved");
    expect(after.body.startsWith(text)).toBe(true);
    expect(after.body).toContain("commercial message");
    expect((await db.crashLead.findUniqueOrThrow({ where: { id: lead.id } })).status).toBe("approved");
    // an approved one is not a held draft any more
    expect((await ce.releaseHeldDraft(mail.id, {})).ok).toBe(false);
  });

  // 29 Dec (Jarne: always the maximum number of mails): of 14 firms found in a night most had to wait for their mail
  // provider, so the target counts only firms we may write to now, several sites at once, one bad site never stops it.
  it("goes on past firms whose mail provider has to wait until enough may be written to", async () => {
    const hist = [...Array(30)].map((_, i) => ({ h: "google", e: `info@g${i}.test`, bad: false })).concat([...Array(30)].map((_, i) => ({ h: "microsoft", e: `info@m${i}.test`, bad: i < 6 })));
    await db.crashLead.createMany({ data: hist.map((x) => ({ firmName: x.e, email: x.e, website: `https://${x.e.slice(5)}`, sourceUrl: "https://x.test", source: "test", status: "sent", mailHost: x.h })) });
    await db.crashSendEvent.deleteMany();
    await db.crashSendEvent.createMany({ data: hist.flatMap((x) => [{ kind: "sent", mailbox: "a@b.test", domain: "b.test", recipient: x.e }, ...(x.bad ? [{ kind: "hard_bounce", mailbox: "a@b.test", domain: "b.test", recipient: x.e, detail: "5.1.1 no such user" }] : [])]) });
    let open = 0, most = 0, bytes = 0;
    const names = [...Array(60)].map((_, i) => `${i % 3 === 0 ? "goog" : "micro"}firm${i}.com`);
    const d = {
      sleep: async () => undefined,
      mx: async (dom: string) => [{ exchange: dom.startsWith("goog") ? "aspmx.l.google.com" : "x.mail.protection.outlook.com", priority: 1 }],
      fetchText: async (u: string, init?: { maxBytes?: number }) => {
        if (u.includes("overpass")) { bytes = init?.maxBytes ?? 0; return { ok: true, status: 200, text: JSON.stringify({ elements: names.map((n, i) => ({ tags: { name: n, [i % 2 ? "website" : "contact:website"]: `https://${n}` } })) }) }; }
        if (u.includes("microfirm1.com")) throw new Error("socket hang up");
        most = Math.max(most, ++open); await new Promise((r) => setTimeout(r, 2)); open--;
        const n = new URL(u).hostname;
        return new URL(u).pathname === "/" ? { ok: true, status: 200, text: `Car accident and personal injury lawyers. <a href="mailto:info@${n}">info@${n}</a>` } : { ok: false, status: 404, text: "" };
      },
    };
    await ce.gatherLeads({ states: ["TX"], deps: d, max: 8, pf: false });
    const got = await db.crashLead.findMany({ where: { source: "openstreetmap" } });
    const google = got.filter((l) => l.mailHost === "google").length;
    expect(google).toBeGreaterThanOrEqual(8);
    expect(google).toBeLessThan(14);
    expect(got.length).toBeGreaterThan(google);   // the others are kept for later
    expect(most).toBeGreaterThan(1);
    expect(bytes).toBeGreaterThan(5_000_000);
    await db.crashSendEvent.deleteMany();
  });

  // 29 Dec: OpenStreetMap's law offices ran out; the open list of injury firms comes first, through the same checks.
  it("takes firms of the open list first, each with its own state, and only after the check of its own site", async () => {
    const r = await ce.gatherLeads({ states: ["GA", "TX"], deps, max: 1, pf: false, firms: [
      ["Wills & Trusts PLLC", "willsandtrusts.com", "Dallas", "TX"],
      ["Elsewhere Injury", "elsewhere.com", "Miami", "FL"],
      ["Smith Injury Law", "www.smithinjury.com", "Austin", "TX"],
    ] });
    expect(r.added).toBe(1);
    expect(await db.crashLead.findMany()).toMatchObject([{ email: "intake@smithinjury.com", state: "TX", city: "Austin", source: ce.FIRMS_SOURCE, firmName: "Smith Injury Law", timeZone: "America/Chicago" }]);
    expect(fetched.some((u) => u.includes("elsewhere.com") || u.includes("overpass"))).toBe(false);
  });
  it("has a list of thousands of US firms: own sites, a state each, no e-mail address or phone number", () => {
    const list = ce.usInjuryFirms();
    expect(list.length).toBeGreaterThan(3000);
    expect(new Set(list.map((f) => f[1].replace(/^www\./, ""))).size).toBe(list.length);
    for (const f of list) { expect(f).toHaveLength(4); expect(f[3]).toMatch(/^[A-Z]{2}$/); expect(f[1]).not.toMatch(/(^|\.)(facebook|justia|findlaw|yelp|avvo)\.|@/); }
    expect(new Set(list.slice(0, 300).map((f) => f[3])).size).toBeGreaterThan(20);
  });

  it("keeps only injury firms with a published role address, respects robots.txt, and is safe to re-run", async () => {
    const r = await ce.gatherLeads({ states: ["TX"], deps });
    expect(r.added).toBe(2);
    const leads = await db.crashLead.findMany({ orderBy: { email: "asc" } });
    expect(leads.map((l) => [l.email, l.sourceUrl])).toEqual([
      ["info@jonesaccident.com", "https://jonesaccident.com/contact"],
      ["intake@smithinjury.com", "https://www.smithinjury.com/"],
    ]);
    expect(leads[1]).toMatchObject({ firmName: "Smith Injury Law", city: "Austin", state: "TX", source: "openstreetmap" });
    expect(fetched).not.toContain("https://blockedfirm.com/");
    expect((await ce.gatherLeads({ states: ["TX"], deps })).added).toBe(0);
  });

  // 25 Dec: a chiropractor ("Dr. Dale Atlanta Pain Specialists", tagged office=lawyer on OpenStreetMap, its site full
  // of "personal injury" and "auto accident") was stored as an injury firm and got an approved cold e-mail.
  it("never keeps a medical practice as a law firm, from OpenStreetMap or from a site list; real firms still pass", async () => {
    const clinic = `<h1>Atlanta Pain Specialists</h1><p>Dr. Dale offers chiropractic care, spinal adjustments and pain relief for his patients.
      Auto accident and personal injury care. Chiropractic adjustments. Our chiropractors help you find a Personal Injury Attorney.</p>
      <a href="mailto:info@paindoc.test">email us</a>`;
    const web: Record<string, string> = {
      "https://overpass-api.de/api/interpreter": JSON.stringify({ elements: [
        { tags: { name: "Dr. Dale Atlanta Pain Specialists", website: "https://paindoc.test", "addr:city": "Atlanta" } },
        { tags: { name: "Georgia Injury Center - Hurt 911", website: "https://injurycenter.test" } },
        { tags: { name: "Law Offices of Matthew C. Hines, Injury Accident Lawyers", website: "https://hines.test" } },
        { tags: { name: "Wilshire Law Firm", website: "https://wilshire.test" } },
      ] }),
      "https://paindoc.test/": clinic,
      "https://injurycenter.test/": clinic.replace("info@paindoc.test", "info@injurycenter.test"),
      "https://hines.test/": `Car accident and personal injury lawyers. <a href="mailto:info@hines.test">info@hines.test</a>`,
      "https://wilshire.test/": `Personal injury attorneys. Free consultation. <a href="mailto:info@wilshire.test">info@wilshire.test</a>`,
      "https://listclinic.test/": clinic.replace("info@paindoc.test", "info@listclinic.test"),
    };
    const seen: string[] = [];
    const d = { fetchText: async (u: string) => { seen.push(u); return u in web ? { ok: true, status: 200, text: web[u] } : { ok: false, status: 404, text: "" }; }, sleep: async () => undefined };
    const r = await ce.gatherLeads({ states: ["GA"], deps: d, pf: false });
    expect((await db.crashLead.findMany({ orderBy: { email: "asc" } })).map((l) => l.email)).toEqual(["info@hines.test", "info@wilshire.test"]);
    expect(r.added).toBe(2);
    expect(seen).not.toContain("https://paindoc.test/");               // the name was enough: its site is not even fetched
    const outcome = async (host: string) => (await db.crashCheckedSite.findUniqueOrThrow({ where: { host } })).outcome;
    expect(await outcome("paindoc.test")).toBe(ce.OUTCOME_MEDICAL);
    expect(await outcome("injurycenter.test")).toBe(ce.OUTCOME_MEDICAL);
    // a site list has no names: the page decides. And never a product failure lead either.
    await setSetting("crashExplainer.productFailure", { outreach: true, page: true });
    const viaList = await ce.gatherFromSites({ sites: ["listclinic.test"], country: "US", deps: d });
    await db.setting.deleteMany({ where: { key: "crashExplainer.productFailure" } });
    expect(viaList).toMatchObject({ added: 0, pfAdded: 0 });
    expect(await outcome("listclinic.test")).toBe(ce.OUTCOME_MEDICAL);
    expect(await db.crashLead.count()).toBe(2);
    // a clinic stored before this guard is never drafted: no model call, its status says why
    await db.crashLead.deleteMany();
    const old = await db.crashLead.create({ data: { firmName: "Dr. Dale Atlanta Pain Specialists", email: "info@paindoc.test", website: "https://paindoc.test", sourceUrl: "https://paindoc.test/", source: "openstreetmap", country: "US" } });
    let asked = 0;
    const dr = await ce.draftEmails({ ask: async () => { asked++; return { subject: "s", body: "b" }; }, mx: okMx });
    expect(dr).toMatchObject({ drafted: 0, blocked: 1 });
    expect(asked).toBe(0);
    expect((await db.crashLead.findUniqueOrThrow({ where: { id: old.id } })).status).toBe(ce.STATUS_NOT_LAW_FIRM);
    expect(await db.crashEmail.count()).toBe(0);
  });

  // 17 Dec: each night re-checked the same first ~200 sites of the first state and found only a handful of new firms.
  it("remembers every site it checked, so the next night goes on with new firms (and checks an address's mail server)", async () => {
    let r = await ce.gatherLeads({ states: ["TX"], deps });
    expect(r.checked).toBe(4);
    const rows = await db.crashCheckedSite.findMany({ orderBy: { host: "asc" } });
    expect(rows.map((x) => [x.host, x.outcome])).toEqual([
      ["blockedfirm.com", "site niet bereikbaar"], ["jonesaccident.com", "lead"], ["smithinjury.com", "lead"], ["willsandtrusts.com", "geen letselschade"],
    ]);
    fetched.length = 0;
    r = await ce.gatherLeads({ states: ["TX"], deps });
    expect(r.checked).toBe(0);                                         // nothing fetched again
    expect(fetched.filter((u) => !u.includes("overpass"))).toEqual([]);
    // An unreachable site is tried again after 14 days, a rejected one only after 120.
    await db.crashCheckedSite.updateMany({ data: { checkedAt: new Date(Date.now() - 20 * 86_400_000) } });
    r = await ce.gatherLeads({ states: ["TX"], deps });
    expect(r.checked).toBe(1);
    // With a DNS lookup in the deps, a firm whose domain takes no mail is never stored.
    await db.crashLead.deleteMany(); await db.crashCheckedSite.deleteMany();
    const dnsErr = (code: string) => Object.assign(new Error(code), { code });
    r = await ce.gatherLeads({ states: ["TX"], deps: { ...deps, mx: async (d: string) => { if (d === "jonesaccident.com") throw dnsErr("ENODATA"); return [{ exchange: "mx.test", priority: 10 }]; } } });
    expect(r.added).toBe(1);
    expect(Object.keys(r.skipped).join(" ")).toMatch(/adres: geen MX/);
    expect(await db.crashLead.findFirstOrThrow()).toMatchObject({ email: "intake@smithinjury.com", verifyNote: "ok" });
  });

  // 17 Dec: 4 of 15 bounced; the address is now chosen by WHERE the firm publishes it (lib/crashAddress.ts).
  it("takes the best-published address (mailto on the contact page over footer text), refuses footer-only firms, stores why", async () => {
    const op = JSON.stringify({ elements: [
      { tags: { name: "Lee Injury", website: "https://leeinjury.test" } },
      { tags: { name: "Footer Injury", website: "https://footerinjury.test" } },
    ] });
    const site: Record<string, string> = {
      "https://overpass-api.de/api/interpreter": op,
      "https://leeinjury.test/": `<main>Car accident lawyers.</main><footer>info@leeinjury.test</footer>`,
      "https://leeinjury.test/contact": `<main><a href="mailto:intake@leeinjury.test">Email our intake team</a></main>`,
      "https://footerinjury.test/": `<main>Truck accident attorneys.</main><footer>Email: info@footerinjury.test</footer><script>var a="contact@footerinjury.test"</script>`,
    };
    const d = { fetchText: async (u: string) => (u in site ? { ok: true, status: 200, text: site[u] } : { ok: false, status: 404, text: "" }), sleep: async () => undefined, mx: async () => [{ exchange: "x.mail.protection.outlook.com", priority: 10 }] };
    const r = await ce.gatherLeads({ states: ["TX"], deps: d });
    expect(r.added).toBe(1);
    expect(r.skipped["adres alleen in voettekst/sjabloon"]).toBe(1);
    expect(await db.crashLead.findFirstOrThrow()).toMatchObject({ email: "intake@leeinjury.test", sourceUrl: "https://leeinjury.test/contact", addressScore: 4, addressSource: "mailto-link op /contact", mailHost: "microsoft" });
    expect((await db.crashCheckedSite.findUniqueOrThrow({ where: { host: "footerinjury.test" } })).outcome).toBe("adres alleen in voettekst/sjabloon");
  });

  it("never stores an address that opted out", async () => {
    await ce.suppress("Intake@SmithInjury.com", "test");
    await ce.gatherLeads({ states: ["TX"], deps });
    expect(await db.crashLead.count({ where: { email: "intake@smithinjury.com" } })).toBe(0);
  });

  it("drafts once per lead, CAN-SPAM complete, and sends the drafts to Jarne as ONE approval with a card each", async () => {
    await ce.gatherLeads({ states: ["TX"], deps });
    const prompts: string[] = [];
    const ask = async (o: { prompt: string }) => { prompts.push(o.prompt); return { subject: "Crash animations for your demand packages", body: "Hello team,\n\nA short note." }; };
    expect(await ce.draftEmails({ mx: okMx, ask })).toMatchObject({ drafted: 2, failed: 0 });
    expect(await ce.draftEmails({ mx: okMx, ask })).toMatchObject({ drafted: 0, failed: 0 });
    expect(prompts[0]).toMatch(/Firm: /);
    const d = await db.crashEmail.findFirstOrThrow();
    expect(d.body).toMatch(/unsubscribe/); expect(d.body).toContain(ce.ADDRESS_PLACEHOLDER);

    const asked: { kind: string; payload: Record<string, unknown> }[] = [];
    const ask2 = async (a: { kind: string; payload: Record<string, unknown> }) => { asked.push(a); return db.approval.create({ data: { agentId: "ceo", kind: a.kind, title: "t", details: "d", payload: a.payload as object } }); };
    const cards: string[] = [];
    const r = await ce.requestReview({ ask: ask2, card: async (c) => { cards.push(c.details); return `https://x.test/card${cards.length}.png`; } });
    expect(r?.count).toBe(2);
    expect(asked).toHaveLength(1);
    expect((asked[0].payload.photos as unknown[]).length).toBe(2);
    expect(cards[0]).toMatch(/postal address is still the placeholder/);
    expect(await ce.requestReview({ ask: ask2, card: async () => "x" })).toBeNull();   // nothing left to review

    const msg = await ce.approveReviewed(asked[0].payload);
    expect(msg).toMatch(/2 e-mails goedgekeurd; ze staan in de verzendrij/);
    expect(await db.crashEmail.count({ where: { status: "approved" } })).toBe(2);
    expect(await db.crashEmail.count({ where: { sentAt: { not: null } } })).toBe(0);
  });

  it("a rejected review card puts its drafts on rejected", async () => {
    await ce.gatherLeads({ states: ["TX"], deps });
    await ce.draftEmails({ mx: okMx, ask: async () => ({ subject: "s", body: "b" }) });
    const r = await ce.requestReview({ ask: async (a) => db.approval.create({ data: { agentId: "ceo", kind: a.kind, title: "t", details: "d", payload: a.payload as object } }), card: async () => "x" });
    await db.approval.update({ where: { id: r!.approvalId }, data: { status: "rejected" } });
    expect(await ce.syncRejected()).toBe(2);
  });

  it("redraft: rejected (never sent) drafts are removed and their leads drafted again; skipped addresses are dropped", async () => {
    await ce.gatherLeads({ states: ["TX"], deps });
    await ce.draftEmails({ mx: okMx, ask: async () => ({ subject: "s", body: "b" }) });
    const r = await ce.requestReview({ ask: async (a) => db.approval.create({ data: { agentId: "ceo", kind: a.kind, title: "t", details: "d", payload: a.payload as object } }), card: async () => "x" });
    await db.approval.update({ where: { id: r!.approvalId }, data: { status: "rejected" } });
    const out = await ce.redraftRejected({ skipEmails: ["info@jonesaccident.com"] });
    expect(out).toEqual({ requeued: 1, skipped: 1 });
    expect(await db.crashEmail.count({ where: { status: "rejected" } })).toBe(0);
    expect((await db.crashLead.findFirstOrThrow({ where: { email: "info@jonesaccident.com" } })).status).toBe("skipped");
    expect((await db.crashLead.findFirstOrThrow({ where: { email: "intake@smithinjury.com" } })).status).toBe("new");
    await ce.draftEmails({ mx: okMx, ask: async () => ({ subject: "s2", body: "b2" }) });
    expect(await db.crashEmail.count()).toBe(1);
  });

  it("sending refuses while off; sendApproved itself never sends (the warm-up pacer does)", async () => {
    expect((await ce.sendApproved()).sent).toBe(0);
    await setSetting(ce.SETTINGS_KEY, { sending: true, fromEmail: "a@b.com", postalAddress: "1 Main St" });
    const r = await ce.sendApproved();
    expect(r.sent).toBe(0);
    expect(r.reasons.join(" ")).toMatch(/DRY_RUN|mailbox|opwarm/);
  });

  it("replies: an unsubscribe is always honoured; the AI step stays off", async () => {
    await db.crashLead.create({ data: { firmName: "F", email: "info@f.com", website: "https://f.com", sourceUrl: "https://f.com/", source: "test" } });
    expect(await ce.handleReply("info@f.com", "Please take me off your list.")).toEqual({ label: "unsubscribe" });
    expect((await db.crashLead.findFirstOrThrow()).status).toBe("unsubscribed");
    let called = false;
    expect(await ce.handleReply("x@y.com", "How much for two cars?", { ask: async () => { called = true; return { label: "question", answer: "" }; } })).toEqual({ label: null, off: true });
    expect(called).toBe(false);
  });

  it("stores a valid order, tells Jarne once, and refuses an incomplete one", async () => {
    const told: string[] = [];
    const notify = async (t: string) => { told.push(t); };
    const bad = await ce.createOrder({ firmName: "X" }, notify);
    expect(bad.ok).toBe(false);
    const ok = await ce.createOrder({ country: "US", firmName: "Smith Law", email: "intake@smithlaw.com", caseSummary: "Rear-end at a red light on Elm St; client stopped, pickup hit at about 25 mph.", filesLink: "https://www.dropbox.com/s/abc", confirmAuthorised: "on", confirmMinimised: "on", confirmTerms: "on" }, notify);
    expect(ok.ok).toBe(true);
    expect(told).toHaveLength(1);
    const saved = await db.crashOrder.findFirstOrThrow();
    expect(saved).toMatchObject({ confirmAuthorised: true, confirmMinimised: true, confirmTerms: true, termsVersion: ce.TERMS_VERSION, filesStatus: "none" });
    expect(saved.termsAcceptedAt).toBeInstanceOf(Date);
    expect(told[0]).not.toContain("Rear-end");                     // the case facts never go to Telegram
    const v = await ce.crashView();
    expect(v.orders).toHaveLength(1);
    expect(v.leads.total).toBe(0);
    expect(v.todo.map((t) => t.title).join(" ")).toMatch(/Postadres/);
    expect(v.settings.canSend.ok).toBe(false);
  });
});
