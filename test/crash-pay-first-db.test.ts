// Crash Explainer, pay first, through the real routes and a real PostgreSQL (skipped without TEST_DATABASE_URL): a
// valid order goes straight to the package's Stripe link with the order id; without a link, or with a free preview
// asked on a first order, the thank-you page says what happens next; a repeat firm gets no preview; the dashboard's
// "Betaald" marks an order paid; the after-payment page exists.
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const url = process.env.TEST_DATABASE_URL;
if (url) process.env.DATABASE_URL = url;

describe.skipIf(!url)("crash explainer pay first (DB)", async () => {
  const { db, setSetting } = await import("../src/db.js");
  const ce = await import("../src/lib/crashExplainer.js");
  const express = (await import("express")).default;
  const { crashExplainerRoutes } = await import("../src/crashExplainerRoutes.js");

  const wipe = async () => { await db.crashCase.deleteMany(); await db.crashOrder.deleteMany(); await db.setting.deleteMany({ where: { key: ce.SETTINGS_KEY } }); };
  let base = "", server: { close: () => void } | null = null;
  beforeAll(async () => {
    const app = express();
    app.use(express.json());
    crashExplainerRoutes(app, (_q, _s, next) => next(), { ordersPerHour: 1000, addsPerHour: 1000 });
    const s = app.listen(0);
    server = s;
    base = `http://127.0.0.1:${(s.address() as AddressInfo).port}`;
  });
  beforeEach(async () => {
    await wipe();
    await setSetting(ce.SETTINGS_KEY, { paymentLinkSingle: "https://buy.stripe.com/one", paymentLinkPack3: "https://buy.stripe.com/three" });
  });
  afterAll(async () => { server?.close(); await wipe(); await db.$disconnect(); });

  const order = { country: "US", firmName: "Smith Injury Law", email: "intake@smithinjury.test", caseSummary: "Left turn crash at Main and Oak, client northbound on a green light.", filesLink: "https://drive.google.com/x", confirmAuthorised: "on", confirmMinimised: "on", confirmTerms: "on" };
  const post = (b: Record<string, string>) => fetch(`${base}/crash-explainer/order`, { method: "POST", redirect: "manual", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(b).toString() });

  it("a valid order is stored and goes straight to its package's Stripe link, with the order id and e-mail", async () => {
    const r = await post({ ...order, package: "pack3" });
    expect(r.status).toBe(303);
    const saved = await db.crashOrder.findFirstOrThrow();
    expect(saved).toMatchObject({ package: "pack3", previewRequested: false, paidAt: null, termsVersion: ce.TERMS_VERSION });
    const loc = new URL(r.headers.get("location")!);
    expect(loc.origin + loc.pathname).toBe("https://buy.stripe.com/three");
    expect(loc.searchParams.get("client_reference_id")).toBe(saved.id);
    expect(loc.searchParams.get("prefilled_email")).toBe("intake@smithinjury.test");
  });

  it("without a payment link for the package: the thank-you page promises the link by e-mail, nothing 'free'", async () => {
    const r = await post({ ...order, package: "pack5" });
    expect(r.status).toBe(200);
    const html = await r.text();
    expect(html).toContain("We will e-mail you a secure payment link within one business day");
    expect(html).toContain("within 72 hours of payment");
    expect(html).not.toMatch(/nothing is charged/i);
    expect(await db.crashOrder.count()).toBe(1);
  });

  it("a free preview on a firm's first order: no payment redirect, the flag stored, the 24-hour promise shown", async () => {
    const r = await post({ ...order, wantPreview: "on" });
    expect(r.status).toBe(200);
    expect(r.headers.get("location")).toBeNull();
    expect(await r.text()).toContain("Within 24 hours we e-mail you a preview still from your own case, together with a secure payment link");
    expect(await db.crashOrder.findFirstOrThrow()).toMatchObject({ previewRequested: true, paidAt: null });
  });

  it("/demo's short form: exactly its fields give a stored preview request, and the page itself is noindex", async () => {
    await setSetting(ce.SETTINGS_KEY, { demos: [{ title: "Demo 1 · Left-turn failure to yield (T-bone)", url: "https://x.test/files/videos/a.mp4" }] });
    const p = await fetch(`${base}/crash-explainer/demo`), html = await p.text();
    expect(p.status).toBe(200);
    expect(p.headers.get("x-robots-tag")).toBe("noindex");
    const names = new Set([...(/<form[\s\S]*<\/form>/.exec(html)![0]).matchAll(/name="(\w+)"/g)].map((m) => m[1]));
    const body = Object.fromEntries(Object.entries({ ...order, confirmPreview: "on", website: "" }).filter(([k]) => names.has(k)));
    expect(Object.keys(body)).toHaveLength(4);
    expect(await (await fetch(`${base}/crash-explainer/preview`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body).toString() })).text()).toContain("we'll send you a free still");
    expect(await db.crashOrder.findFirstOrThrow()).toMatchObject({ previewRequested: true, package: "single", paidAt: null });
    await setSetting(ce.SETTINGS_KEY, {});
    expect((await fetch(`${base}/crash-explainer/demo`, { redirect: "manual" })).headers.get("location")).toBe("/crash-explainer#demos");
  });

  it("a repeat firm (same domain, another address) gets no free preview and nothing is stored; without the box it pays", async () => {
    expect((await post(order)).status).toBe(303);
    const again = { ...order, email: "partner@smithinjury.test", wantPreview: "on" };
    const r = await post(again);
    expect(r.status).toBe(400);
    expect(await r.text()).toContain("The free preview is for a firm's first order");
    expect(await db.crashOrder.count()).toBe(1);
    const { wantPreview: _drop, ...paying } = again;
    expect((await post(paying)).status).toBe(303);
    // at a free mail provider the address is the firm: another gmail user is a first order
    expect((await post({ ...order, email: "a.lawyer@gmail.com", wantPreview: "on" })).status).toBe(200);
    expect((await post({ ...order, email: "a.lawyer@gmail.com", wantPreview: "on" })).status).toBe(400);
    expect((await post({ ...order, email: "b.lawyer@gmail.com", wantPreview: "on" })).status).toBe(200);
  });

  it("the dashboard's Betaald marks an order paid and can undo it", async () => {
    await post(order);
    const o = await db.crashOrder.findFirstOrThrow();
    const mark = (paid: boolean) => fetch(`${base}/api/crash-explainer/orders/${o.id}/paid`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ paid }) });
    expect((await mark(true)).status).toBe(200);
    expect((await db.crashOrder.findUniqueOrThrow({ where: { id: o.id } })).paidAt).toBeInstanceOf(Date);
    expect((await mark(false)).status).toBe(200);
    expect((await db.crashOrder.findUniqueOrThrow({ where: { id: o.id } })).paidAt).toBeNull();
    expect((await fetch(`${base}/api/crash-explainer/orders/nope/paid`, { method: "POST" })).status).toBe(404);
    const view = await (await fetch(`${base}/api/crash-explainer`)).json() as { orders: { id: string; previewRequested: boolean; paidAt: string | null }[] };
    expect(view.orders[0]).toMatchObject({ id: o.id, previewRequested: false, paidAt: null });
  });

  it("the page allows the redirect to the payment link (form-action) and the after-payment page exists", async () => {
    const page = await fetch(`${base}/crash-explainer`);
    expect(page.headers.get("content-security-policy")).toContain("form-action 'self' https://buy.stripe.com");
    const classic = await fetch(`${base}/crash-explainer/classic`);
    expect(classic.headers.get("content-security-policy")).toContain("form-action 'self' https://buy.stripe.com");
    const r = await fetch(`${base}/crash-explainer/thanks`);
    expect(r.status).toBe(200);
    expect(await r.text()).toContain("Thank you for your payment");
  });
});
