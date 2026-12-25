import { describe, expect, it } from "vitest";
import { validateOrder, sitePathFor } from "../src/lib/plotflight.js";

// PlotFlight (Jarne, 24 Dec: "begin maar te bouwen aan de website"): the order form and the host's clean URLs.
describe("PlotFlight order form", () => {
  const ok = { name: "Ann Lee", email: "ann@example.com", role: "investor", country: "US", address: "APN 22548, Blanco County, TX", package: "land", consent: true };
  it("accepts a complete order and trims it", () => {
    const r = validateOrder({ ...ok, name: "  Ann Lee ", notes: "x".repeat(5000) });
    expect(r.ok).toBe(true);
    if (r.ok) { expect(r.order.name).toBe("Ann Lee"); expect(r.order.notes!.length).toBeLessThanOrEqual(2000); }
  });
  it("refuses a missing email, address, unknown package or no consent", () => {
    expect(validateOrder({ ...ok, email: "nope" }).ok).toBe(false);
    expect(validateOrder({ ...ok, address: " " }).ok).toBe(false);
    expect(validateOrder({ ...ok, package: "gold" }).ok).toBe(false);
    expect(validateOrder({ ...ok, consent: false }).ok).toBe(false);
  });
  it("drops a filled honeypot (bots) silently", () => {
    const r = validateOrder({ ...ok, website: "http://spam" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.spam).toBe(true);
  });
});

describe("PlotFlight clean URLs", () => {
  it("maps paths to static files and refuses escapes", () => {
    expect(sitePathFor("/")).toBe("index.html");
    expect(sitePathFor("/pricing")).toBe("pricing/index.html");
    expect(sitePathFor("/land-video/texas/")).toBe("land-video/texas/index.html");
    expect(sitePathFor("/img/a.jpg")).toBe("img/a.jpg");
    expect(sitePathFor("/sitemap.xml")).toBe("sitemap.xml");
    expect(sitePathFor("/../.env")).toBeNull();
    expect(sitePathFor("/%2e%2e/secret")).toBeNull();
  });
});

describe("plotflight.com host", () => {
  it("serves the site, keeps the dashboard and admin API off the host, redirects www", async () => {
    const express = (await import("express")).default;
    const { plotflightHost } = await import("../src/plotflightHost.js");
    const app = express();
    app.use(plotflightHost(["plotflight.com"]));
    app.get("/dashboard/", (_q, r) => { r.send("DASH"); });
    app.get("/api/dashboard", (_q, r) => { r.send("ADMIN"); });
    app.post("/api/plotflight/orders", (_q, r) => { r.json({ ok: true }); });
    const srv = app.listen(0);
    const port = (srv.address() as { port: number }).port;
    const http = await import("node:http");
    // fetch cannot set the Host header, so a plain http request
    const get = (p: string, host: string, method = "GET") => new Promise<{ status: number; headers: { get: (k: string) => string | null }; text: () => Promise<string> }>((ok, bad) => {
      const rq = http.request({ host: "127.0.0.1", port, path: p, method, headers: { host } }, (rs) => {
        let body = ""; rs.on("data", (c) => (body += c)); rs.on("end", () => ok({ status: rs.statusCode ?? 0, headers: { get: (k) => (rs.headers[k] as string) ?? null }, text: async () => body }));
      });
      rq.on("error", bad); rq.end();
    });
    try {
      expect((await get("/dashboard/", "plotflight.com")).status).toBe(404);
      expect((await get("/api/dashboard", "plotflight.com")).status).toBe(404);
      expect((await get("/api/plotflight/orders", "plotflight.com", "POST")).status).toBe(200);
      const w = await get("/pricing", "www.plotflight.com");
      expect(w.status).toBe(301);
      expect(w.headers.get("location")).toBe("https://plotflight.com/pricing");
      expect(await (await get("/dashboard/", "brain.example")).text()).toBe("DASH");
    } finally { srv.close(); }
  });
});

describe("PlotFlight emails (Jarne, 24 Dec: 'ze vullen hun gegevens in en we sturen naar die mail de uitslag')", () => {
  const order = { id: "pf_1", at: "2026-12-24T21:00:00Z", status: "new" as const, name: "Ann Lee", email: "ann@example.com", role: "investor", country: "US", address: "APN 22548, Blanco County, TX", package: "land" as const };
  it("confirms the order: what happens next, no payment before the check", async () => {
    const { orderReceivedEmail } = await import("../src/lib/plotflight.js");
    const m = orderReceivedEmail(order);
    expect(m.subject).toMatch(/PlotFlight/);
    expect(m.text).toMatch(/Ann/);
    expect(m.text).toMatch(/APN 22548/);
    expect(m.text).toMatch(/only pay once we confirm/i);
    expect(m.text).toMatch(/24 hours/);
  });
  it("delivers the files as download links with the order address", async () => {
    const { deliveryEmail } = await import("../src/lib/plotflight.js");
    const m = deliveryEmail(order, [{ label: "Video 16:9", url: "https://x/a.mp4" }, { label: "Fact sheet (PDF)", url: "https://x/s.pdf" }]);
    expect(m.text).toContain("https://x/a.mp4");
    expect(m.text).toContain("Fact sheet (PDF)");
    expect(m.html).toContain('href="https://x/s.pdf"');
    expect(m.html).not.toMatch(/<script/i);
  });
  it("escapes customer text in the HTML", async () => {
    const { deliveryEmail } = await import("../src/lib/plotflight.js");
    const m = deliveryEmail({ ...order, name: "<b>x</b>", address: "<img src=x>" }, [{ label: "V", url: "https://x/a.mp4" }]);
    expect(m.html).not.toContain("<img src=x>");
    expect(m.html).toContain("&lt;img");
  });
});

describe("PlotFlight customer mail via Resend", () => {
  it("sends only with a key and outside DRY_RUN, never cold mail", async () => {
    const { sendCustomerMail } = await import("../src/plotflightHost.js");
    const { config } = await import("../src/config.js");
    const m = { subject: "s", text: "t", html: "<p>t</p>" };
    const calls: unknown[] = [];
    const fake = (async (url: string, init: { body: string }) => { calls.push([url, JSON.parse(init.body)]); return { ok: true, status: 200 }; }) as unknown as typeof fetch;
    delete process.env.PLOTFLIGHT_RESEND_KEY;
    expect(await sendCustomerMail("a@b.com", m, fake)).toMatchObject({ sent: false });
    process.env.PLOTFLIGHT_RESEND_KEY = "test";
    const was = config.dryRun;
    try {
      config.dryRun = true;
      expect(await sendCustomerMail("a@b.com", m, fake)).toEqual({ sent: false, reason: "DRY_RUN" });
      config.dryRun = false;
      expect(await sendCustomerMail("a@b.com", m, fake)).toEqual({ sent: true });
      expect(calls[0]).toMatchObject(["https://api.resend.com/emails", { to: ["a@b.com"], subject: "s", reply_to: "hello@plotflight.com" }]);
    } finally { config.dryRun = was; delete process.env.PLOTFLIGHT_RESEND_KEY; }
  });
});

describe("PlotFlight: the 'we can make it, pay here' mail", () => {
  it("carries the price, the pay link with the order id, and the 24 h promise", async () => {
    const { confirmEmail, payLinkFor } = await import("../src/lib/plotflight.js");
    const order = { id: "pf_9", name: "Ann Lee", email: "ann@example.com", role: "private", country: "US", address: "12 Oak Rd, Austin TX", package: "home" as const };
    const url = payLinkFor({ home: "https://buy.stripe.com/abc" }, order);
    expect(url).toBe("https://buy.stripe.com/abc?client_reference_id=pf_9&prefilled_email=ann%40example.com");
    expect(payLinkFor({}, order)).toBeNull();
    const m = confirmEmail(order, url!, "$49");
    expect(m.text).toContain(url!);
    expect(m.text).toMatch(/\$49/);
    expect(m.text).toMatch(/24 hours/);
  });
});

describe("PlotFlight preview on the Brain host", () => {
  it("prefixes srcset and poster too", async () => {
    const { previewHtml } = await import("../src/plotflightHost.js");
    expect(previewHtml('<img srcset="/img/a-960.jpg 960w, /img/a.jpg 1920w" poster="/img/p.jpg">')).toBe('<img srcset="/plotflight/img/a-960.jpg 960w, /plotflight/img/a.jpg 1920w" poster="/plotflight/img/p.jpg">');
  });
  it("prefixes root links, never the API or the videos", async () => {
    const { previewHtml } = await import("../src/plotflightHost.js");
    expect(previewHtml('<a href="/pricing">x</a><link href="/css/site.css"><img src="/img/a.jpg"><a href="/api/plotflight/orders"></a><video src="/files/videos/a.mp4"></video><a href="//cdn">c</a>'))
      .toBe('<a href="/plotflight/pricing">x</a><link href="/plotflight/css/site.css"><img src="/plotflight/img/a.jpg"><a href="/api/plotflight/orders"></a><video src="/files/videos/a.mp4"></video><a href="//cdn">c</a>');
  });
});

// Review 24 Dec: the site's form sent package "agency10"/"agency25", role "private_seller" and "listingUrl", which the
// server refused or dropped: every bundle order would have failed. The form on the site and the server must agree.
describe("the order form on the site matches the server", () => {
  it("every package and role option of site/order is accepted, the listing link is kept", async () => {
    const { readFileSync } = await import("node:fs");
    const html = readFileSync("productions/plotflight_site/site/order/index.html", "utf8");
    const options = (id: string) => [...(html.match(new RegExp(`<select[^>]*id="${id}"[\\s\\S]*?</select>`))?.[0] ?? "").matchAll(/<option value="([^"]+)"/g)].map((m) => m[1]);
    const base = { name: "A", email: "a@b.co", country: "US", address: "APN 1", consent: true };
    const packages = options("f-package"), roles = options("f-role");
    expect(packages.length).toBeGreaterThanOrEqual(5);
    expect(roles.length).toBeGreaterThanOrEqual(3);
    for (const p of packages) expect(validateOrder({ ...base, role: "agent", package: p }).ok, p).toBe(true);
    for (const r of roles) { const v = validateOrder({ ...base, role: r, package: "land" }); expect(v.ok && v.order.role !== "other" || r === "other", r).toBe(true); }
    const v = validateOrder({ ...base, role: "agent", package: "agency10", listingUrl: "https://www.landwatch.com/x" });
    expect(v.ok && v.order.package).toBe("bundle10");
    expect(v.ok && v.order.listing).toBe("https://www.landwatch.com/x");
  });
});

// Jarne, 24 Dec: "doe maar de listing kit en ook alle dingen die Fable zegt dat verbeterd kunnen worden".
describe("listing kit, agency plan and free preview", () => {
  const base = { name: "Ann Lee", email: "ann@x.co", role: "investor", country: "US", address: "APN 1, Blanco County TX", consent: true };
  it("keeps the kit on single orders only", () => {
    const a = validateOrder({ ...base, package: "land", kit: true });
    expect(a.ok && a.order.kit).toBe(true);
    const b = validateOrder({ ...base, package: "bundle10", kit: "on" });
    expect(b.ok && b.order.kit).toBeUndefined();
    const c = validateOrder({ ...base, package: "home" });
    expect(c.ok && c.order.kit).toBeUndefined();
  });
  it("accepts the monthly agency plan and the free preview", () => {
    expect(validateOrder({ ...base, package: "plan5" }).ok).toBe(true);
    expect(validateOrder({ ...base, package: "preview" }).ok).toBe(true);
  });
  it("prices and pay links follow the kit; the free preview has neither", async () => {
    const { priceOf, payLinkFor } = await import("../src/lib/plotflight.js");
    const o = (p: string, kit?: boolean) => ({ id: "pf_1", ...base, package: p, ...(kit ? { kit: true } : {}) }) as never;
    expect(priceOf(o("land"))).toBe("$99");
    expect(priceOf(o("land", true))).toBe("$128");
    expect(priceOf(o("home", true))).toBe("$78");
    expect(priceOf(o("plan5"))).toBe("$149 per month");
    expect(priceOf(o("preview"))).toBe("free");
    const links = { land: "https://buy.stripe.com/a", land_kit: "https://buy.stripe.com/b", plan5: "https://buy.stripe.com/c" };
    expect(payLinkFor(links, o("land"))).toMatch(/^https:\/\/buy\.stripe\.com\/a\?/);
    expect(payLinkFor(links, o("land", true))).toMatch(/^https:\/\/buy\.stripe\.com\/b\?/);
    expect(payLinkFor(links, o("home", true))).toBeNull();   // no link for that combination: never the cheaper one
    expect(payLinkFor(links, o("plan5"))).toMatch(/^https:\/\/buy\.stripe\.com\/c\?/);
    expect(payLinkFor(links, o("preview"))).toBeNull();
  });
  it("the mails say what was ordered: kit, plan, or a free still without payment", async () => {
    const { orderReceivedEmail, confirmEmail } = await import("../src/lib/plotflight.js");
    const o = (p: string, kit?: boolean) => ({ id: "pf_1", ...base, package: p, ...(kit ? { kit: true } : {}) }) as never;
    expect(orderReceivedEmail(o("land", true)).text).toMatch(/listing kit/i);
    const pv = orderReceivedEmail(o("preview")).text;
    expect(pv).toMatch(/free preview still/i);
    expect(pv).not.toMatch(/payment link/i);
    expect(confirmEmail(o("land", true), "https://buy.stripe.com/b?x", "$128").text).toMatch(/listing kit/i);
    expect(confirmEmail(o("plan5"), "https://buy.stripe.com/c?x", "$149 per month").text).toMatch(/5 videos (each|a|per) month/i);
  });
});

describe("the free preview is delivered as a preview, with the way to order the video", () => {
  it("says preview, links the still and the order page, and never asks for money", async () => {
    const { deliveryEmail } = await import("../src/lib/plotflight.js");
    const o = { id: "pf_7", name: "Ann Lee", email: "ann@x.co", role: "private", country: "US", address: "APN 1, Blanco County TX", package: "preview" as const };
    const m = deliveryEmail(o, [{ label: "Preview still", url: "https://x/still.jpg" }]);
    expect(m.subject).toMatch(/preview/i);
    expect(m.text).toContain("https://x/still.jpg");
    expect(m.text).toContain("https://plotflight.com/order?package=land");
    expect(m.text).toMatch(/within 24 hours/);
    expect(m.text).not.toMatch(/refund/i);
  });
});

// Examples gallery (25 Dec): four real parcels on /examples. The page is generated; this reads what was built, so a
// missing image, a dead PDF link or a preview path that breaks under /plotflight/ fails here and not on the live site.
describe("the examples gallery on the built site", () => {
  const SITE = "productions/plotflight_site/site";
  const BRAIN = "https://ai-workflow-production-4c95.up.railway.app/files/videos/";
  it("/examples has four videos and every media or PDF path resolves, also in the preview", async () => {
    const { readFileSync, existsSync, statSync } = await import("node:fs");
    const { previewHtml } = await import("../src/plotflightHost.js");
    const file = `${SITE}/examples/index.html`;
    expect(existsSync(file), "site/examples/index.html (run node productions/plotflight_site/build/build.mjs)").toBe(true);
    const html = readFileSync(file, "utf8");
    const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
    const videos = main.match(/<video\b[^>]*>/g) ?? [];
    expect(videos.length).toBe(4);
    for (const v of videos) { expect(v).toMatch(/\bcontrols\b/); expect(v).toMatch(/preload="none"/); expect(v).toMatch(/\bplaysinline\b/); expect(v).toMatch(/poster="\/img\//); }
    const refs = (h: string) => [...h.matchAll(/\b(?:src|poster|href)="([^"]+)"/g)].map((m) => m[1]).filter((u) => /\.(mp4|jpe?g|png|webp|pdf)(\?|$)/.test(u));
    const media = refs(main);
    expect(media.filter((u) => u.endsWith(".mp4")).length).toBeGreaterThanOrEqual(8);   // wide + tall per parcel
    expect(new Set(media.filter((u) => u.endsWith(".pdf"))).size).toBe(4);
    for (const u of media) {
      if (u.startsWith("https://")) { expect(u.startsWith(BRAIN), u).toBe(true); continue; }
      expect(u.startsWith("/"), u).toBe(true);
      const rel = sitePathFor(u);
      expect(rel && existsSync(`${SITE}/${rel}`), u).toBe(true);
      if (/\.jpe?g$/.test(u) && u.startsWith("/img/examples/")) expect(statSync(`${SITE}/${rel}`).size, u).toBeLessThan(260_000);
    }
    // The same page under /plotflight/: local paths get the prefix and still map to the same files; videos stay put.
    const pv = refs(previewHtml(main));
    expect(pv.length).toBe(media.length);
    pv.forEach((u, i) => {
      if (media[i].startsWith("https://")) { expect(u).toBe(media[i]); return; }
      expect(u).toBe(`/plotflight${media[i]}`);
      const rel = sitePathFor(u.replace(/^\/plotflight/, ""));
      expect(rel && existsSync(`${SITE}/${rel}`), u).toBe(true);
    });
  });
  it("is honest and reachable: the limit line, the order button, no owner name, in the menu, sitemap and home page", async () => {
    const { readFileSync } = await import("node:fs");
    const html = readFileSync(`${SITE}/examples/index.html`, "utf8");
    expect(html).toMatch(/public data/i);
    expect(html).toMatch(/without a (site )?visit/i);
    expect(html).toMatch(/appraisal[- ]district/i);
    expect(html).toMatch(/not a survey/i);
    expect(html).toContain("no road frontage found in open data");
    expect(html).toMatch(/no FEMA map/i);
    expect(html).toContain('href="/order?package=land"');
    expect(html).not.toMatch(/m\/h located|owner name:|testimonial|★/i);
    const home = readFileSync(`${SITE}/index.html`, "utf8");
    expect(home).toMatch(/<a[^>]*href="\/examples"[^>]*>See more examples/);
    expect(home).toMatch(/<a class="nl" href="\/examples"/);
    expect(home.slice(home.indexOf("<footer"))).toContain('href="/examples"');
    expect(readFileSync(`${SITE}/sitemap.xml`, "utf8")).toContain("<loc>https://plotflight.com/examples</loc>");
  });
});
