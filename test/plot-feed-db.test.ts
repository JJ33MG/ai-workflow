// PlotFlight's nightly finder against a real PostgreSQL (skipped without TEST_DATABASE_URL) with a faked web and a faked
// model: it fills the next sending day, every draft waits for Claude, and running it again never doubles anything.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { Intro } from "../src/lib/plotListing.js";
import { CONTACT, GOOD, GOOD_ANSWER, HOME, LISTING, type Osm, type Site, fakeWeb, siteWith } from "./plotFeedWeb.js";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const NOW = new Date("2027-01-05T00:23:00Z");   // 01:23 Prague, the evening before in New York
const ADDR = "PlotFlight, Vodickova 12, 110 00 Prague, Czech Republic";

describe.skipIf(!url)("PlotFlight finder (DB)", async () => {
  const { db, getSetting, setSetting } = await import("../src/db.js");
  const ps = await import("../src/lib/plotSending.js");
  const pf = await import("../src/lib/plotFeed.js");
  const { DROP } = await import("../src/lib/plotListing.js");   // after DATABASE_URL is set: it loads the database client
  const mx = async () => [{ exchange: "mx.test", priority: 10 }];

  const wipe = async () => {
    await db.plotSendEvent.deleteMany(); await db.plotMail.deleteMany(); await db.plotProspect.deleteMany(); await db.plotSuppression.deleteMany();
    await db.cost.deleteMany({ where: { note: pf.FEED_PURPOSE } });
    await db.setting.deleteMany({ where: { key: { in: [ps.OUTREACH_KEY, ps.STATE_KEY, ps.FEED_KEY] } } });
  };
  beforeEach(async () => { await wipe(); await ps.saveOutreach({ enabled: true, postalAddress: ADDR }); });
  afterAll(async () => { await wipe(); await db.$disconnect(); });

  type Ask = (q: { prompt: string }) => Promise<Intro>;
  const run = (web: ReturnType<typeof fakeWeb>, o: { max?: number; ask?: Ask; states?: string[]; now?: Date; firms?: [string, string, string, string][]; signal?: AbortSignal; sleep?: (ms: number) => Promise<void> } = {}) =>
    pf.findProspects({ firms: o.firms, max: o.max, states: o.states ?? ["TX"], now: o.now ?? NOW, signal: o.signal, deps: { fetchText: web.fetchText, sleep: o.sleep ?? (async () => undefined), mx, ask: o.ask ?? (async () => GOOD_ANSWER) } });
  const one = (site: Site, name = "Pinebrook Land") => fakeWeb({ "pinebrookland.test": site }, { TX: [{ name, website: "http://www.pinebrookland.test/", city: "Tyler" }] });
  const many = (n: number) => {
    const osm: Osm[] = Array.from({ length: n }, (_, i) => ({ name: `Firm ${i} Land`, website: `https://f${i}.test` }));
    return fakeWeb(Object.fromEntries(osm.map((_, i) => [`f${i}.test`, GOOD])), { TX: osm });
  };

  it("stores a proven prospect as an open draft: never read, never approved, and it passes the approval checks later", async () => {
    const web = one(GOOD), r = await run(web, { max: 5 });
    expect(r).toMatchObject({ target: 5, added: 1, checked: 1, drops: {} });
    const m = await db.plotMail.findFirstOrThrow({ include: { prospect: true } });
    expect(m).toMatchObject({ status: "draft", readAt: null, checkedAt: null, issues: [], subject: GOOD_ANSWER.subject });
    expect(m.body).toMatch(/^Hello Carwin,\n\n/);
    expect(m.prospect).toMatchObject({ name: "Pinebrook Land", contact: "Carwin Owens", kind: "land_broker", email: "carwin@pinebrookland.test", region: "TX", city: "Tyler", country: "US", status: "new" });
    expect(await db.plotMail.count({ where: { status: "approved" } })).toBe(0);
    const page = async (u: string) => (await web.fetchText(u)).text;
    expect(await ps.approveMail(m.id, true, { mx, page, now: NOW })).toMatchObject({ ok: true, status: "approved", issues: [] });
  });

  // 31 Dec: 58 of 500 sites gave their robots.txt but no home page; the page itself sent us on, or answered the second time.
  it("follows a home page that moved to another domain, and uses one that answers only the second time", async () => {
    const web = fakeWeb({ "oldname.test": GOOD, "newname.test": GOOD }, { TX: [{ name: "Old Name Land", website: "https://oldname.test" }] });
    const moved: typeof web.fetchText = async (u, i) => { if (u === "https://oldname.test/") throw new pf.MovedError("https://www.newname.test/"); return web.fetchText(u, i); };
    expect(await run({ ...web, fetchText: moved }, { max: 5 })).toMatchObject({ added: 1, drops: {} });
    expect(await db.plotProspect.findMany()).toMatchObject([{ website: "https://www.newname.test" }]);
    await wipe(); await ps.saveOutreach({ enabled: true, postalAddress: ADDR });
    let first = true;
    const again = one(GOOD), flaky: typeof again.fetchText = async (u, i) => { if (first && new URL(u).pathname === "/") { first = false; throw new Error("reset"); } return again.fetchText(u, i); };
    expect(await run({ ...again, fetchText: flaky }, { max: 5 })).toMatchObject({ added: 1, drops: {} });
  });

  // 29 Dec: OpenStreetMap knows few land offices, so the open list of land brokers is read as well.
  it("reads the open list too, only the asked state, and still when OpenStreetMap is silent", async () => {
    const web = fakeWeb({ "pinebrookland.test": GOOD, "other.test": GOOD }, {});
    const r = await run(web, { max: 5, firms: [["Pinebrook Land", "www.pinebrookland.test", "Tyler", "TX"], ["Other Land", "other.test", "Miami", "FL"]] });
    expect(r).toMatchObject({ added: 1, checked: 1 });
    expect(await db.plotProspect.findMany()).toMatchObject([{ name: "Pinebrook Land", region: "TX", city: "Tyler" }]);
  });
  // 31 Dec: land offices by name ran out; a broker in a country town sells land too without the word in its name.
  it("a firm on our own list needs no land word in its name; one from OpenStreetMap does", async () => {
    const web = fakeWeb({ "mainstreet.test": GOOD, "other.test": GOOD }, { TX: [{ name: "Oak Street Realty", website: "https://other.test" }] });
    expect(await run(web, { max: 5, firms: [["Main Street Realty", "mainstreet.test", "Hico", "TX"]] })).toMatchObject({ added: 1, checked: 1, drops: { [DROP.name]: 1 } });
  });
  // 31 Dec: every state was done, so a new and wider list would have waited 30 days.
  it("a state that was done is looked at again when the list has changed", async () => {
    const web = fakeWeb({ "pinebrookland.test": GOOD, "newland.test": GOOD }, {});
    const one: [string, string, string, string] = ["Pinebrook Land", "pinebrookland.test", "Tyler", "TX"], two: typeof one = ["New Country Land", "newland.test", "Waco", "TX"];
    expect(await run(web, { max: 5, firms: [one] })).toMatchObject({ checked: 1 });
    expect(await run(web, { max: 5, firms: [one] })).toMatchObject({ checked: 0 });
    expect(await run(web, { max: 5, now: new Date(NOW.getTime() + 3_600_000), firms: [one, two] })).toMatchObject({ checked: 1 });
    expect(await run(web, { max: 5, now: new Date(NOW.getTime() + 3_600_000), firms: [one, two] })).toMatchObject({ checked: 0 });
  });
  it("the list holds over a thousand US land brokers: own sites, a state each, no e-mail address", () => {
    const list = pf.usLandFirms();
    expect(list.length).toBeGreaterThan(1000);
    for (const f of list) { expect(f).toHaveLength(4); expect(f[3]).toMatch(/^[A-Z]{2}$/); expect(f.join(" ")).not.toMatch(/\S@\S/); }
  });

  it("an office that sells homes too counts, once it has a land listing of its own", async () => {
    expect(await run(one({ ...GOOD, "/": '<a href="/listings/">Listings</a><h1>Homes and condos</h1><p>houses, luxury homes, 3 bedrooms, land</p>' }), { max: 5 })).toMatchObject({ added: 1 });
  });
  it("follows a firm to its new domain, from that site's own robots.txt on, and tries the name with and without www", async () => {
    const web = fakeWeb({ "newname.test": GOOD }, { TX: [{ name: "Pinebrook Land", website: "https://oldname.test" }] });
    const fetchText: typeof web.fetchText = async (u, i) => { if (u.startsWith("https://oldname.test")) throw new pf.MovedError("https://www.newname.test/"); return web.fetchText(u, i); };
    expect(await run({ ...web, fetchText }, { max: 5 })).toMatchObject({ added: 1 });
    expect(web.requests[0]).toBe("https://www.newname.test/robots.txt");
    await wipe(); await ps.saveOutreach({ enabled: true, postalAddress: ADDR });
    const w2 = fakeWeb({ "pinebrookland.test": GOOD }, { TX: [{ name: "Pinebrook Land", website: "https://pinebrookland.test" }] });
    const only: typeof web.fetchText = async (u, i) => { if (u.startsWith("https://pinebrookland.test")) throw new Error("certificate"); return w2.fetchText(u, i); };
    expect(await run({ ...w2, fetchText: only }, { max: 5 })).toMatchObject({ added: 1 });
  });
  it("adds up what the calls cost before rounding: a hundred small calls are not free", async () => {
    await db.cost.createMany({ data: Array.from({ length: 100 }, () => ({ agentId: "plotflight", category: "claude_api", amountCents: 0.3, currency: "USD", note: pf.FEED_PURPOSE, occurredAt: NOW })) });
    expect(await pf.spentToday(NOW)).toBeGreaterThan(20);
    expect((await run(one(GOOD), { max: 5 })).stopped).toMatch(/dagbudget/);
  });

  it("each drop reason is counted, remembered, and costs no model call", async () => {
    const cases: [string, Site, string?][] = [
      [DROP.name, GOOD, "Cleveland Homes"], [DROP.down, {}], [DROP.robots, { ...GOOD, "/robots.txt": "User-agent: *\nDisallow: /" }], [DROP.down, { ...GOOD, "/robots.txt": 503 }],
      [DROP.houses, { ...GOOD, "/": "<h1>Homes and condos</h1><p>houses, luxury homes, 3 bedrooms, land</p>", "/listings/": 404 }], [DROP.blocked, { "/": 403, "/robots.txt": "" }],
      [DROP.refuses, { ...GOOD, "/contact/": `${CONTACT}<p>We do not accept unsolicited emails.</p>` }],
      [DROP.address, siteWith(LISTING({ agent: "<p>Call us</p>" }), { "/contact/": "<p>Call us</p>" })],
      [DROP.noListing, { "/": HOME, "/contact/": CONTACT }],
      [DROP.sold, siteWith(LISTING({ status: "SOLD" }))], [DROP.video, siteWith(LISTING({ extra: "<p>Watch the drone video</p>" }))],
    ];
    for (const [why, site, name] of cases) {
      await wipe(); await ps.saveOutreach({ enabled: true, postalAddress: ADDR });
      let calls = 0;
      const r = await run(one(site, name), { max: 5, ask: async () => { calls++; return GOOD_ANSWER; } });
      expect(r.drops, why).toEqual({ [why]: 1 });
      expect(Object.values(r.down).reduce((x, n) => x + n, 0), why).toBe(why === DROP.down ? 1 : 0);
      if (site["/robots.txt"] === 503) expect(r.down).toEqual({ "http 503": 1 });
      expect([r.added, calls], why).toEqual([0, 0]);
      const again = one(site, name);
      expect((await run(again, { max: 5, now: new Date(NOW.getTime() + 86_400_000) })).checked, why).toBe(0);
      expect(again.requests, why).toEqual([]);
    }
  });

  it("an unproven paragraph is written once more with the reasons, then dropped", async () => {
    const bad = { ...GOOD_ANSWER, paragraph: GOOD_ANSWER.paragraph.replace("835", "935") };
    const prompts: string[] = [];
    const r = await run(one(GOOD), { max: 5, ask: async (q) => { prompts.push(q.prompt); return bad; } });
    expect(r).toMatchObject({ added: 0, calls: 2, drops: { [DROP.proof]: 1 } });
    expect(prompts[1]).toMatch(/935/);
    expect(prompts[0]).not.toMatch(/88 acres/);
    expect(await db.plotProspect.count()).toBe(0);
    await wipe(); await ps.saveOutreach({ enabled: true, postalAddress: ADDR });
    let n = 0;
    expect(await run(one(GOOD), { max: 5, ask: async () => (n++ ? GOOD_ANSWER : bad) })).toMatchObject({ added: 1, calls: 2 });
  });

  it("a second run goes on with new firms and never doubles one; a prospect left without a mail gets it", async () => {
    const web = many(5);
    expect(await run(web, { max: 2 })).toMatchObject({ added: 2 });
    expect(await run(web, { max: 2 })).toMatchObject({ added: 2 });
    expect(await run(web, { max: 9 })).toMatchObject({ added: 1 });
    expect(await run(web, { max: 9 })).toMatchObject({ added: 0, checked: 0 });
    expect([await db.plotProspect.count(), await db.plotMail.count()]).toEqual([5, 5]);
    const p = await db.plotProspect.findFirstOrThrow();
    await db.plotMail.deleteMany({ where: { prospectId: p.id } });
    await setSetting(ps.FEED_KEY, {});
    expect(await run(web, { max: 9 })).toMatchObject({ added: 1 });
    expect([await db.plotProspect.count(), await db.plotMail.count()]).toEqual([5, 5]);
  });

  it("one request at a time per site, several sites side by side, and a site's own crawl delay", async () => {
    const web = many(8);
    await run(web, { max: 8 });
    expect(web.seen.maxPerSite).toBe(1);
    expect(web.seen.maxSites).toBeGreaterThan(1);
    const waits: number[] = [];
    await wipe(); await ps.saveOutreach({ enabled: true, postalAddress: ADDR });
    await run(one({ ...GOOD, "/robots.txt": "User-agent: *\nCrawl-delay: 5" }), { max: 1, sleep: async (ms) => { waits.push(ms); } });
    expect(Math.min(...waits)).toBeGreaterThanOrEqual(5000);
  });

  it("the target: the next sending day's cap times 1.5, less what waits", async () => {
    expect([pf.feedTarget(8, 0), pf.feedTarget(8, 5), pf.feedTarget(8, 12), pf.feedTarget(50, 0)]).toEqual([12, 7, 0, 75]);
    const p = await ps.addProspect({ name: "X Land", kind: "land_broker", email: "info@x.test", sourceUrl: "https://x.test/c", reason: "sells rural land", reasonUrl: "https://x.test/l", country: "US", region: "TX" });
    if (!p.ok) throw new Error(p.error);
    // two full days of 5 behind it: day 3, cap 8
    for (const [day, n] of [["2026-12-31", 5], ["2027-01-04", 5]] as const) for (let i = 0; i < n; i++) {
      const q = await db.plotProspect.create({ data: { name: "s", kind: "other", email: `s${day}${i}@s.test`, website: "https://s.test", sourceUrl: "https://s.test", reason: "r", reasonUrl: "https://s.test", country: "US", timeZone: "America/Chicago" } });
      await db.plotMail.create({ data: { prospectId: q.id, subject: "s", body: "b", details: [], status: "sent", sentAt: NOW, sendDay: day } });
    }
    await db.plotMail.create({ data: { prospectId: p.id, subject: "s", body: "b", details: [], status: "draft" } });
    expect(await ps.sendingStock(NOW)).toEqual({ cap: 8, approved: 0, drafts: 1 });
    expect((await run(many(1))).target).toBe(11);
  });

  it("does nothing at night while the outreach is off, enough waits, or the footer has no address", async () => {
    const web = one(GOOD);
    await ps.saveOutreach({ enabled: false });
    expect(await run(web)).toMatchObject({ added: 0, stopped: expect.stringMatching(/uit/) });
    await ps.saveOutreach({ enabled: true, postalAddress: "" });
    expect(await run(web, { max: 3 })).toMatchObject({ added: 0, stopped: expect.stringMatching(/postadres/) });
    expect(web.queries).toEqual([]);
  });

  it("stops at the day's cost cap, at an abort and when OpenStreetMap is down, and forgets no site for it", async () => {
    await db.agent.upsert({ where: { id: "plotflight" }, update: {}, create: { id: "plotflight", name: "PlotFlight", phase: 5 } });
    await db.cost.create({ data: { agentId: "plotflight", category: "claude_api", amountCents: 1000, currency: "USD", note: pf.FEED_PURPOSE, occurredAt: NOW } });
    expect(await run(one(GOOD), { max: 3 })).toMatchObject({ added: 0, calls: 0, stopped: expect.stringMatching(/dagbudget/) });
    await db.cost.deleteMany({ where: { note: pf.FEED_PURPOSE } });
    expect(await run(one(GOOD), { max: 3, signal: AbortSignal.abort() })).toMatchObject({ added: 0, checked: 0 });
    expect(await run(fakeWeb({}, "down"), { max: 3, states: ["TX", "NC", "FL", "MT"] })).toMatchObject({ stopped: expect.stringMatching(/OpenStreetMap/) });
    expect(await run(one(GOOD), { max: 3, ask: async () => { throw new Error("credit balance is too low"); } })).toMatchObject({ added: 0, stopped: expect.stringMatching(/credit balance/) });
    let n = 0;
    expect(await run(many(3), { max: 3, ask: async () => { if (!n++) throw new Error("geen geldige JSON"); return GOOD_ANSWER; } })).toMatchObject({ added: 2, stopped: null });
    expect(await run(one(GOOD), { max: 3 })).toMatchObject({ added: 1 });
  });

  it("shows the last run in the Mails block's data and never sends or approves", async () => {
    await run(many(2), { max: 2 });
    expect((await ps.outreachView(NOW)).feed).toMatchObject({ target: 2, added: 2, checked: 2, drops: {} });
    expect(await getSetting(ps.STATE_KEY)).toBeNull();
    expect(await db.plotSendEvent.count()).toBe(0);
  });
});
