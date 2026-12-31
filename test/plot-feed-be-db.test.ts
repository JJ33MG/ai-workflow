// The Flemish run of PlotFlight's finder against a real PostgreSQL (skipped without TEST_DATABASE_URL), with a faked web.
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { PAGE_BE, type Site, fakeWeb } from "./plotFeedWeb.js";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;
const RULE = { countryRules: { BE: { basis: "KB 4 april 2003, art. 1, 2°: onpersoonlijk adres van een rechtspersoon" } } };
const ADDR = "PlotFlight, Vodickova 12, 110 00 Prague, Czech Republic";
describe.skipIf(!url)("the run for Flanders (DB)", async () => {
  const { db, getSetting } = await import("../src/db.js");
  const ps = await import("../src/lib/plotSending.js"), pf = await import("../src/lib/plotFeed.js");
  const { DROP } = await import("../src/lib/plotListing.js"), { countryGate, outreachSettings } = await import("../src/lib/plotOutreach.js");   // after DATABASE_URL is set
  const wipe = async () => { await db.plotMail.deleteMany(); await db.plotProspect.deleteMany(); await db.plotSuppression.deleteMany(); await db.setting.deleteMany({ where: { key: { in: [ps.OUTREACH_KEY, ps.STATE_KEY, ps.FEED_KEY] } } }); };
  beforeEach(async () => { await wipe(); await ps.saveOutreach({ enabled: true, postalAddress: ADDR }); });
  afterAll(async () => { await wipe(); await db.$disconnect(); });
  const site: Site = { "/": '<h1>Immo Voorbeeld</h1><a href="/te-koop">Te koop</a><a href="/contact">Contact</a>', "/te-koop": '<a href="/te-koop/bouwgrond-zwalm-812">Bouwgrond Zwalm</a>', "/te-koop/bouwgrond-zwalm-812": PAGE_BE(), "/contact": '<p>Immo Voorbeeld BV, BE 0123.456.789</p><a href="mailto:info@SITE">info@SITE</a>' };
  const firms: [string, string, string, string][] = [["Immo Voorbeeld", "immovoorbeeld.test", "Gent", "BE"]];
  const run = (s: Site) => { const web = fakeWeb({ "immovoorbeeld.test": s }, "down"); return pf.findProspects({ country: "BE", firms, max: 5, deps: { fetchText: web.fetchText, sleep: async () => undefined, mx: async () => [{ exchange: "mx.test", priority: 10 }], ask: async () => { throw new Error("no model here"); } } }); };

  it("stores an open Dutch draft without a model call, and the country rule still has to be set before it may go", async () => {
    expect(await run(site)).toMatchObject({ added: 1, calls: 0, drops: {}, stopped: null });
    const m = await db.plotMail.findFirstOrThrow({ include: { prospect: true } });
    expect(m).toMatchObject({ status: "draft", issues: [], subject: "Bouwgrond in Zwalm, 812 m²" });
    expect(m.prospect).toMatchObject({ email: "info@immovoorbeeld.test", country: "BE", language: "nl", legalForm: "BV", timeZone: "Europe/Brussels" });
    expect(countryGate(m.prospect, outreachSettings({})).ok).toBe(false);
    expect(countryGate(m.prospect, outreachSettings(RULE)).ok).toBe(true);
    expect((await run(site)).added).toBe(0);
    expect((await getSetting<{ list?: number }>(ps.FEED_KEY))?.list).toBeUndefined();   // the American list keeps its own memory
  });
  it("no company form shown: no mail", async () => {
    expect(await run({ ...site, "/te-koop/bouwgrond-zwalm-812": PAGE_BE().replace("Immo Voorbeeld BV, BE 0123.456.789", ""), "/contact": '<a href="mailto:info@SITE">info@SITE</a>' })).toMatchObject({ added: 0, drops: { [DROP.form]: 1 } });
  });
  it("the list: Flemish offices, own sites", () => { const l = pf.beEstateFirms(); expect(l.length).toBeGreaterThan(1500); for (const f of l) { expect(f[3]).toBe("BE"); expect(f.join(" ")).not.toMatch(/\S@\S+\.\S/); } });
});
