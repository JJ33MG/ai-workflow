// Crash Explainer site v2 through the real routes and a real PostgreSQL (skipped without TEST_DATABASE_URL): the 3D
// page at /crash-explainer filled from the settings, the classic page still at /crash-explainer/classic, the assets
// behind it, and the order route still refusing unserved countries and missing confirmations.
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("crash explainer site v2 routes (DB)", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const ce = await import("../src/lib/crashExplainer.js");
  const { servedCountries, servedSentence } = await import("../src/lib/crashCountries.js");
  const express = (await import("express")).default;
  const { crashExplainerRoutes } = await import("../src/crashExplainerRoutes.js");

  const wipe = async () => {
    await db.crashWaitlist.deleteMany(); await db.crashOrder.deleteMany();
    await db.setting.deleteMany({ where: { key: ce.SETTINGS_KEY } });
  };
  let base = "", server: { close: () => void } | null = null;
  beforeAll(async () => {
    await wipe();
    await setSetting(ce.SETTINGS_KEY, {
      paymentLink: "https://buy.stripe.com/test_live", postalAddress: "500 Congress Ave, Austin, TX 78701",
      demos: [{ title: "Left-turn failure to yield", url: "https://video.example.test/left.mp4" }],
    });
    const app = express();
    crashExplainerRoutes(app, (_q, _s, next) => next(), { ordersPerHour: 1000, addsPerHour: 1000 });
    const s = app.listen(0);
    server = s;
    base = `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
  });
  afterAll(async () => { server?.close(); await wipe(); await db.$disconnect(); });

  it("GET /crash-explainer serves the 3D page with the settings filled in, the served countries and a hash-only CSP", async () => {
    const r = await fetch(`${base}/crash-explainer`);
    expect(r.status).toBe(200);
    const html = await r.text();
    expect(html).toContain('<section class="story" id="scene"');                 // the v2 page, not the classic one
    expect(html).not.toMatch(/\{\{/);
    expect(html).not.toContain("buy.stripe.com"); // cards go to the form; the form leads to the Stripe link
    expect(html).toContain("500 Congress Ave, Austin, TX 78701");
    expect(html).toContain('src="https://video.example.test/left.mp4"');
    expect(html).toContain(`We currently work with law firms in ${servedSentence().replace(/'/g, "&#39;")}.`);
    const options = [...html.matchAll(/<option value="([A-Z]+)" data-served="1">/g)].map((m) => m[1]);
    expect(options).toEqual(servedCountries().map((c) => c.code));
    const csp = r.headers.get("content-security-policy")!;
    expect(csp).toMatch(/script-src 'self' 'sha256-[^']+' 'sha256-[^']+'/);
    expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/);
    // every asset the page references is served
    const assets = [...new Set([...html.matchAll(/\/crash-explainer\/assets\/[0-9a-f]+\/[a-z]+\/[A-Za-z0-9._-]+/g)].map((m) => m[0]))];
    expect(assets.length).toBeGreaterThanOrEqual(8);
    for (const a of assets) expect((await fetch(base + a)).status, a).toBe(200);
  });

  it("GET /crash-explainer/classic still serves the first page, filled in and not indexed", async () => {
    const r = await fetch(`${base}/crash-explainer/classic`);
    expect(r.status).toBe(200);
    expect(r.headers.get("x-robots-tag")).toBe("noindex");
    const html = await r.text();
    expect(html).toContain("CRASH <span>EXPLAINER</span>");
    expect(html).not.toMatch(/\{\{/);
    expect(html).toContain("500 Congress Ave, Austin, TX 78701");
    expect(html).toContain('<select name="country" required>');
  });

  it("the three documents are still there", async () => {
    for (const doc of ["terms", "confidentiality", "privacy"]) expect((await fetch(`${base}/crash-explainer/${doc}`)).status, doc).toBe(200);
  });

  it("POST /crash-explainer/order still blocks unserved countries and missing confirmations, and takes a complete order", async () => {
    const form = (b: Record<string, string>) => fetch(`${base}/crash-explainer/order`, { method: "POST", redirect: "manual", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(b).toString() });
    const order = { firmName: "Smith Injury Law", email: "intake@smithinjury.test", caseSummary: "Left turn crash at Main and Oak, client northbound on a green light.", filesLink: "https://drive.google.com/x", confirmAuthorised: "on", confirmMinimised: "on", confirmTerms: "on" };
    let r = await form({ ...order, country: "DE" });
    expect(r.status).toBe(400);
    expect(await r.text()).toMatch(/serve firms in Germany yet/);
    for (const missing of ["confirmAuthorised", "confirmMinimised", "confirmTerms"]) {
      const b: Record<string, string> = { ...order, country: "US" };
      delete b[missing];
      r = await form(b);
      expect(r.status, missing).toBe(400);
    }
    expect(await db.crashOrder.count()).toBe(0);
    r = await form({ ...order, country: "US" });
    expect(r.status).toBe(303);                                   // pay first: on to the payment link (16 Dec)
    const saved = await db.crashOrder.findFirstOrThrow();
    expect(r.headers.get("location")).toBe(`https://buy.stripe.com/test_live?client_reference_id=${saved.id}&prefilled_email=intake%40smithinjury.test`);
    expect(saved).toMatchObject({ firmName: "Smith Injury Law", termsVersion: ce.TERMS_VERSION, confirmAuthorised: true, confirmMinimised: true, confirmTerms: true });
  });
});
