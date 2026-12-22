// Product failure leads from OpenStreetMap (22 Dec, werklijst "Daarna"): with real PostgreSQL (skipped without
// TEST_DATABASE_URL), the web faked. A law office the injury search looks at that is not an injury firm but whose own
// site says it defends product-liability cases becomes a PF lead exactly like a hand-fed site; an injury firm never
// does, and a defense firm never becomes an injury lead. A weekday PF pass walks the same OpenStreetMap offices.
import { afterAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

const OVERPASS = "https://overpass-api.de/api/interpreter";
const overpass = JSON.stringify({ elements: [
  { tags: { name: "Smith Injury Law", website: "https://smithinjury.test", "addr:city": "Austin" } },
  { tags: { name: "Hart Defense", website: "https://hartdefense.test", "addr:city": "Dallas" } },
  { tags: { name: "Stone Trial Group", website: "https://stonetrial.test" } },
  { tags: { name: "Victim Product Lawyers", website: "https://victimproduct.test" } },
  { tags: { name: "Insurance Defense PLLC", website: "https://insdefense.test" } },
  { tags: { name: "Wills & Trusts PLLC", website: "https://wills.test" } },
] });
const PAGES: Record<string, string> = {
  [OVERPASS]: overpass,
  "https://smithinjury.test/": `<main><h1>Smith Injury Law</h1><p>Car accident and personal injury lawyers. <a href="mailto:intake@smithinjury.test">Email intake</a></p></main>`,
  // Defense said on the home page.
  "https://hartdefense.test/": `<html><head><meta property="og:site_name" content="Hart Defense LLP"></head><body><main><p>Our product liability defense team represents manufacturers in design-defect cases.</p><a href="/contact">Contact</a></main></body></html>`,
  "https://hartdefense.test/contact": `<main><h1>Contact</h1><a href="mailto:info@hartdefense.test">info@hartdefense.test</a></main>`,
  // Defense said only on a linked practice page (one extra fetch).
  "https://stonetrial.test/": `<html><head><title>Stone Trial Group LLP</title></head><body><main><p>Business litigation and trial counsel.</p><a href="/practices/products">Product Liability</a> <a href="mailto:contact@stonetrial.test">contact@stonetrial.test</a></main></body></html>`,
  "https://stonetrial.test/practices/products": `<main><h1>Products liability</h1><p>We defend manufacturers and distributors in product liability cases nationwide.</p></main>`,
  // Plaintiff product-liability firm: never a PF lead.
  "https://victimproduct.test/": `<main><p>Injured by a defective product? Our product liability lawyers fight for victims. Free case evaluation. <a href="/practice/product-liability">Product liability</a> <a href="mailto:info@victimproduct.test">info@victimproduct.test</a></p></main>`,
  "https://victimproduct.test/practice/product-liability": `<main><p>We represent manufacturers? No: product liability defense lawyers are on the other side.</p></main>`,
  // Insurance-defense firm that also says "personal injury defense": a defense firm, never an injury lead.
  "https://insdefense.test/": `<html><head><title>Insurance Defense PLLC</title></head><body><main><p>Personal injury defense, wrongful death defense and product liability defense for manufacturers and their insurers. <a href="mailto:info@insdefense.test">info@insdefense.test</a></p></main></body></html>`,
  "https://wills.test/": `<main><p>Estate planning. <a href="mailto:info@wills.test">info@wills.test</a></p></main>`,
};
const fetched: string[] = [];
const deps = {
  fetchText: async (u: string) => { fetched.push(u); return u in PAGES ? { ok: true, status: 200, text: PAGES[u] } : { ok: false, status: 404, text: "" }; },
  sleep: async () => undefined,
  mx: async () => [{ exchange: "mx.test", priority: 10 }],
};

describe.skipIf(!url)("product failure leads from OpenStreetMap (DB)", async () => {
  const { db } = await import("../src/db.js");
  const ce = await import("../src/lib/crashExplainer.js");
  const pf = await import("../src/lib/productFailure.js");
  const { pfOutreachView } = await import("../src/lib/pfOutreach.js");

  const clean = async () => {
    await db.crashEmail.deleteMany(); await db.crashLead.deleteMany(); await db.crashCheckedSite.deleteMany(); await db.crashSuppression.deleteMany();
    await db.setting.deleteMany({ where: { key: { in: [pf.PF_SETTINGS_KEY, ce.SETTINGS_KEY] } } });
  };
  beforeEach(async () => { await clean(); fetched.length = 0; });
  afterAll(async () => { await clean(); await db.$disconnect(); });

  it("PF on: the injury search keeps injury firms as injury leads and turns defense firms into PF leads", async () => {
    await pf.savePfSettings({ outreach: true, page: true });
    const r = await ce.gatherLeads({ states: ["TX"], deps });
    expect(r.added).toBe(1);
    expect(r.pfAdded).toBe(3);
    const injury = await db.crashLead.findMany({ where: { source: "openstreetmap" } });
    expect(injury.map((l) => l.email)).toEqual(["intake@smithinjury.test"]);
    expect(injury[0].status).toBe("new");

    const leads = await db.crashLead.findMany({ where: { source: pf.PF_SOURCE }, orderBy: { email: "asc" } });
    expect(leads.map((l) => l.email)).toEqual(["contact@stonetrial.test", "info@hartdefense.test", "info@insdefense.test"]);
    for (const l of leads) expect(l).toMatchObject({ status: "pf_new", focus: "product-liability-defense", foundVia: "openstreetmap", country: "US", state: "TX", verifyNote: "ok" });
    expect(leads[1]).toMatchObject({ firmName: "Hart Defense LLP", evidenceUrl: "https://hartdefense.test/", sourceUrl: "https://hartdefense.test/contact", city: "Dallas" });
    expect(leads[0]).toMatchObject({ firmName: "Stone Trial Group LLP", evidenceUrl: "https://stonetrial.test/practices/products" });
    // The plaintiff product-liability firm is neither; the estate firm neither.
    expect(await db.crashLead.count({ where: { website: { in: ["https://victimproduct.test", "https://wills.test"] } } })).toBe(0);
    // Only one extra page for the practice link, never for a firm that already said it.
    expect(fetched.filter((u) => u.includes("/practice"))).toEqual(["https://stonetrial.test/practices/products"]);
    const outcome = async (host: string) => (await db.crashCheckedSite.findUniqueOrThrow({ where: { host } })).outcome;
    expect(await outcome("hartdefense.test")).toBe("pf-lead");
    expect(await outcome("wills.test")).toBe("geen letselschade of pf-verdediging");
    expect(await outcome("victimproduct.test")).toBe("geen letselschade of pf-verdediging");

    // The dashboard sees where PF leads came from.
    await pf.gatherPfLeads({ sites: [], deps });
    const v = await pfOutreachView();
    expect(v.sources).toEqual({ openstreetmap: 3, handFed: 0 });
  });

  it("PF off: no PF lead, a defense firm is still never an injury lead, and the sites stay open for a later PF pass", async () => {
    const r = await ce.gatherLeads({ states: ["TX"], deps });
    expect(r).toMatchObject({ added: 1, pfAdded: 0 });
    expect(await db.crashLead.count({ where: { source: pf.PF_SOURCE } })).toBe(0);
    expect(await db.crashLead.count({ where: { email: "info@insdefense.test" } })).toBe(0);
    expect((await db.crashCheckedSite.findUniqueOrThrow({ where: { host: "insdefense.test" } })).outcome).toBe("verdediger (product liability)");
    expect((await db.crashCheckedSite.findUniqueOrThrow({ where: { host: "wills.test" } })).outcome).toBe("geen letselschade");
    expect(fetched.filter((u) => u.includes("/practice"))).toEqual([]);   // no extra fetch while PF is off

    // The weekday PF pass does nothing while off ...
    expect(await ce.gatherPfFromOsm({ states: ["TX"], deps })).toMatchObject({ off: true, pfAdded: 0 });
    // ... and once on, looks again at the sites the injury search set aside (not at the injury lead or the others).
    await pf.savePfSettings({ outreach: true, page: true });
    fetched.length = 0;
    const p = await ce.gatherPfFromOsm({ states: ["TX"], deps, max: 15 });
    expect(p.pfAdded).toBe(3);
    expect(p.checked).toBe(5);
    expect(fetched.some((u) => u.startsWith("https://smithinjury.test"))).toBe(false);
    expect(await db.crashLead.count({ where: { source: pf.PF_SOURCE, foundVia: "openstreetmap" } })).toBe(3);
    // A second pass finds nothing new and fetches no firm page again.
    fetched.length = 0;
    expect((await ce.gatherPfFromOsm({ states: ["TX"], deps })).checked).toBe(0);
    expect(fetched.filter((u) => u !== OVERPASS)).toEqual([]);
  });

  it("the PF pass stops at its maximum, and hand-fed sites are marked as such", async () => {
    await pf.savePfSettings({ outreach: true, page: true });
    expect((await ce.gatherPfFromOsm({ states: ["TX"], deps, max: 1 })).pfAdded).toBe(1);
    expect(await db.crashLead.count({ where: { source: pf.PF_SOURCE } })).toBe(1);

    const site = "https://handfed-defense.test";
    PAGES[`${site}/`] = `<main><p>Product liability defense for manufacturers. <a href="mailto:info@handfed-defense.test">info@handfed-defense.test</a></p></main>`;
    expect(await pf.gatherPfLeads({ sites: [site], deps })).toMatchObject({ added: 1 });
    expect(await db.crashLead.findFirstOrThrow({ where: { website: site } })).toMatchObject({ foundVia: "website-list", source: pf.PF_SOURCE });
    const v = await pfOutreachView();
    expect(v.sources).toEqual({ openstreetmap: 1, handFed: 1 });
  });

  it("the weekday tick runs the pass only when outreach is on and fewer than 10 PF leads wait", async () => {
    expect(await ce.pfGatherOsmTick({ deps, states: ["TX"] })).toMatchObject({ idle: expect.stringMatching(/uit/) });
    await pf.savePfSettings({ outreach: true, page: true });
    for (let i = 0; i < 10; i++) {
      await db.crashLead.create({ data: { firmName: `F${i}`, email: `info@wait${i}.test`, website: `https://wait${i}.test`, sourceUrl: `https://wait${i}.test/`, source: pf.PF_SOURCE, status: "pf_new" } });
    }
    fetched.length = 0;
    expect(await ce.pfGatherOsmTick({ deps, states: ["TX"] })).toMatchObject({ idle: expect.stringMatching(/10/) });
    expect(fetched).toEqual([]);
    await db.crashLead.deleteMany({ where: { email: { startsWith: "info@wait" } } });
    const r = await ce.pfGatherOsmTick({ deps, states: ["TX"] });
    expect(r).toMatchObject({ pfAdded: 3, waiting: 0 });
  });

  // crash:leads-low (22 Dec): 25 of 51 hand-fed defense firms showed no general address on home or contact; their own
  // offices/about pages are read (at most 2) before the firm is given up.
  it("a defense firm without an address on home or contact gets its offices page read before it is given up", async () => {
    await pf.savePfSettings({ outreach: true, page: true });
    const site = "https://bigdefense.test";
    PAGES[`${site}/`] = `<main><p>We represent leading national manufacturers in products liability litigation.</p><a href="/contact">Contact</a> <a href="/our-offices">Offices</a> <a href="/about">About</a> <a href="/people">People</a></main>`;
    PAGES[`${site}/contact`] = `<main><h1>Contact</h1><form>Send us a message</form></main>`;
    PAGES[`${site}/our-offices`] = `<main><h1>Offices</h1><p>Chicago office: <a href="mailto:info@bigdefense.test">info@bigdefense.test</a></p></main>`;
    expect(await pf.gatherPfLeads({ sites: [site], deps })).toMatchObject({ added: 1 });
    expect(await db.crashLead.findFirstOrThrow({ where: { website: site } })).toMatchObject({ email: "info@bigdefense.test", sourceUrl: `${site}/our-offices`, status: "pf_new" });
    expect(fetched.filter((u) => u === `${site}/about`)).toEqual([]);   // stops once an address is found
  });
});
