// Product failure exhibits with real PostgreSQL (skipped without TEST_DATABASE_URL): the page as the real routes serve it
// on crashexplainer.com once switched on scores on the strategist's own audit, and the prepared outreach to defense
// firms stays apart from the injury pipeline (its leads are never drafted, approved or sent by it).
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("product failure exhibits (DB)", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const ce = await import("../src/lib/crashExplainer.js");
  const pf = await import("../src/lib/productFailure.js");
  const express = (await import("express")).default;
  const { crashHost } = await import("../src/crashHost.js");
  const { crashExplainerRoutes } = await import("../src/crashExplainerRoutes.js");
  const { productFailureRoutes } = await import("../src/productFailureRoutes.js");
  const { auditPage, extractPage } = await import("../src/lib/siteAudit.js");

  const SITE = "https://crashexplainer.com";
  const FIRM = "defense-example.test";
  let base = "", server: { close: () => void } | null = null;
  const get = (p: string) => fetch(base + p, { headers: { "x-forwarded-host": "crashexplainer.com" } });
  const cleanLeads = async () => {
    const leads = await db.crashLead.findMany({ where: { website: { contains: FIRM } }, select: { id: true } });
    await db.crashEmail.deleteMany({ where: { leadId: { in: leads.map((l) => l.id) } } });
    await db.crashLead.deleteMany({ where: { id: { in: leads.map((l) => l.id) } } });
    await db.crashCheckedSite.deleteMany({ where: { host: { contains: FIRM } } });
  };

  beforeAll(async () => {
    await db.setting.deleteMany({ where: { key: { in: [pf.PF_SETTINGS_KEY, pf.PF_QUOTES_KEY, ce.SETTINGS_KEY] } } });
    await setSetting(ce.SETTINGS_KEY, { postalAddress: "500 Congress Ave, Austin, TX 78701" });
    await cleanLeads();
    const app = express();
    app.use(pf.productFailureHost(["crashexplainer.com"]));
    app.use(crashHost(["crashexplainer.com"]));
    crashExplainerRoutes(app, (_q, _s, next) => next(), { ordersPerHour: 1000, addsPerHour: 1000 });
    productFailureRoutes(app, (_q, _s, next) => next(), { notify: async () => undefined, quotesPerHour: 1000 });
    const s = app.listen(0);
    server = s;
    base = `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
  });
  afterAll(async () => {
    server?.close();
    await cleanLeads();
    await db.setting.deleteMany({ where: { key: { in: [pf.PF_SETTINGS_KEY, pf.PF_QUOTES_KEY, ce.SETTINGS_KEY] } } });
    await db.$disconnect();
  });

  it("is hidden until the setting is switched on through the admin API, then scores at least 98 and is in the sitemap", async () => {
    expect((await get(pf.PF_PATH)).status).toBe(404);
    expect(await (await get("/sitemap.xml")).text()).not.toContain(pf.PF_PATH);
    const preview = await fetch(`${base}/api/crash-explainer/product-failure/preview`);
    expect(preview.status).toBe(200);
    expect(await preview.text()).toContain("<h1>");

    const on = await fetch(`${base}/api/crash-explainer/product-failure`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ page: true, sending: true }) });
    expect((await on.json() as { settings: { page: boolean; outreach: boolean } }).settings).toMatchObject({ page: true, outreach: false });

    const r = await get(pf.PF_PATH);
    expect(r.status).toBe(200);
    const html = await r.text();
    const page = auditPage(extractPage(html, `${SITE}${pf.PF_PATH}`), { status: 200, bytes: Buffer.byteLength(html), moneyPaths: ["#quote"], multilingual: false });
    expect(page.issues).toEqual([]);
    expect(page.score).toBeGreaterThanOrEqual(98);
    expect(await (await get("/sitemap.xml")).text()).toContain(`<loc>${SITE}${pf.PF_PATH}</loc>`);
    for (const link of extractPage(html, `${SITE}${pf.PF_PATH}`).internalLinks) {
      const u = new URL(link);
      expect((await get(u.pathname + u.search)).status, link).toBe(200);
    }
  });

  it("stores a quote request in the setting list", async () => {
    const r = await fetch(`${base}/crash-explainer${pf.PF_PATH}/quote`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ firmName: "Example Defense LLP", email: "intake@defense-example.test", matter: "Hinge failure on a step ladder; expert report done." }).toString() });
    expect(r.status).toBe(200);
    const quotes = await pf.listQuotes();
    expect(quotes[0]).toMatchObject({ firmName: "Example Defense LLP", email: "intake@defense-example.test" });
  });

  it("reads the practice page it was given, not only the homepage, to see that a firm defends manufacturers", async () => {
    const host = "practice-page-defense.test";
    const site = `https://${host}`;
    const pages: Record<string, string> = {
      [`${site}/robots.txt`]: "User-agent: *\nAllow: /\n",
      [`${site}/`]: `<html><body><h1>Practice Defense LLP</h1><p>Litigation and trial counsel.</p><a href="/contact">Contact</a></body></html>`,
      [`${site}/practices/product-liability`]: `<html><head><title>Products Liability | Practice Defense LLP</title></head><body><h1>Products liability</h1><p>Our product liability defense lawyers represent manufacturers nationwide.</p></body></html>`,
      [`${site}/contact`]: `<html><body><main><h1>Contact us</h1><p>Write to <a href="mailto:info@${host}">info@${host}</a>.</p></main></body></html>`,
    };
    const deps = { fetchText: async (u: string) => (pages[u] ? { ok: true, status: 200, text: pages[u] } : { ok: false, status: 404, text: "" }), sleep: async () => undefined };
    await pf.savePfSettings({ outreach: true });
    expect(await pf.gatherPfLeads({ sites: [`${site}/practices/product-liability`], deps })).toMatchObject({ added: 1 });
    expect(await db.crashLead.findFirstOrThrow({ where: { website: site } })).toMatchObject({ email: `info@${host}`, evidenceUrl: `${site}/practices/product-liability`, firmName: "Practice Defense LLP" });
    await db.crashLead.deleteMany({ where: { website: site } });
    await pf.savePfSettings({ outreach: false });
  });

  it("outreach: leads and drafts only when switched on, kept apart from the injury pipeline", async () => {
    const site = `https://${FIRM}`;
    const pages: Record<string, string> = {
      [`${site}/robots.txt`]: "User-agent: *\nAllow: /\n",
      [`${site}/`]: `<html><body><h1>Example Defense LLP</h1><p>Our product liability defense team represents manufacturers in design-defect and warning cases.</p><a href="/contact">Contact</a></body></html>`,
      [`${site}/contact`]: `<html><body><main><h1>Contact us</h1><p>Write to <a href="mailto:info@${FIRM}">info@${FIRM}</a>.</p></main></body></html>`,
    };
    const deps = { fetchText: async (u: string) => (pages[u] ? { ok: true, status: 200, text: pages[u] } : { ok: false, status: 404, text: "" }), sleep: async () => undefined };
    expect(await pf.gatherPfLeads({ sites: [site], deps })).toMatchObject({ added: 0, off: true });

    await pf.savePfSettings({ outreach: true });
    expect(await pf.gatherPfLeads({ sites: [site], deps })).toMatchObject({ added: 1 });
    const lead = await db.crashLead.findFirstOrThrow({ where: { website: site } });
    expect(lead).toMatchObject({ status: "pf_new", source: "pf-defense-site", email: `info@${FIRM}` });

    // The injury pipeline never drafts it.
    await ce.draftEmails({ max: 50, mx: async () => [{ exchange: "mx.example.test", priority: 10 }], ask: async () => ({ subject: "Truck cases", body: "Hi team" }) });
    expect(await db.crashEmail.count({ where: { leadId: lead.id } })).toBe(0);
    expect((await db.crashLead.findUniqueOrThrow({ where: { id: lead.id } })).status).toBe("pf_new");

    expect(await pf.draftPfEmails({ mx: async () => [{ exchange: "mx.example.test", priority: 10 }], ask: async () => ({ subject: "Failure exhibits", body: "Hi Example team, ..." }) })).toMatchObject({ drafted: 1 });
    const mail = await db.crashEmail.findFirstOrThrow({ where: { leadId: lead.id } });
    expect(mail.status).toBe("pf_draft");
    expect(await db.crashEmail.count({ where: { leadId: lead.id, status: { in: ["draft", "approved", "in_review"] } } })).toBe(0);
  });
});
