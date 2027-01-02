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
    const fake = (async (url: string, init: { body: string }) => { calls.push([url, JSON.parse(init.body)]); return { ok: true, status: 200, json: async () => ({ id: "re_1" }) }; }) as unknown as typeof fetch;
    delete process.env.PLOTFLIGHT_RESEND_KEY;
    expect(await sendCustomerMail("a@b.com", m, fake)).toMatchObject({ sent: false });
    process.env.PLOTFLIGHT_RESEND_KEY = "test";
    const was = config.dryRun;
    try {
      config.dryRun = true;
      expect(await sendCustomerMail("a@b.com", m, fake)).toEqual({ sent: false, reason: "DRY_RUN" });
      config.dryRun = false;
      expect(await sendCustomerMail("a@b.com", m, fake)).toEqual({ sent: true, id: "re_1" });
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
    // 31 Dec: two people opened the form, nobody began it; what we do not need is not required.
    expect(html).not.toMatch(/<select[^>]*id="f-role"[^>]*required/);
    expect(readFileSync("productions/plotflight_site/site/js/order.js", "utf8")).not.toMatch(/\['name', 'email', 'role'/);
    expect(validateOrder({ ...base, role: "", package: "land" }).ok).toBe(true);
    for (const p of packages) expect(validateOrder({ ...base, role: "agent", package: p, ...(p === "home_inside" ? { photoRights: true } : {}) }).ok, p).toBe(true);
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
    expect(pv).toMatch(/6-second preview clip and one still/i);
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

// Examples gallery (25 Dec; seven properties since 26 Dec: six parcels and one home, in Texas and North Carolina) on /examples. The page is generated; this reads what was built, so a
// missing image, a dead PDF link or a preview path that breaks under /plotflight/ fails here and not on the live site.
describe("the examples gallery on the built site", () => {
  const SITE = "productions/plotflight_site/site";
  const BRAIN = "https://ai-workflow-production-4c95.up.railway.app/files/videos/";
  it("/examples has a video per example and every media or PDF path resolves, also in the preview", async () => {
    const { readFileSync, existsSync } = await import("node:fs");
    const { previewHtml } = await import("../src/plotflightHost.js");
    const file = `${SITE}/examples/index.html`;
    expect(existsSync(file), "site/examples/index.html (run node productions/plotflight_site/build/build.mjs)").toBe(true);
    const html = readFileSync(file, "utf8");
    const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
    const videos = main.match(/<video\b[^>]*>/g) ?? [];
    expect(videos.length).toBe((main.match(/<section class="ex\b/g) ?? []).length);
    expect(videos.length).toBe(12); // eleven flyovers and the house film
    for (const v of videos) { expect(v).toMatch(/\bcontrols\b/); expect(v).toMatch(/preload="none"/); expect(v).toMatch(/\bplaysinline\b/); expect(v).toMatch(/poster="\/img\//); }
    const refs = (h: string) => [...h.matchAll(/\b(?:src|poster|href)="([^"]+)"/g)].map((m) => m[1]).filter((u) => /\.(mp4|jpe?g|png|webp|pdf)(\?|$)/.test(u));
    const media = refs(main);
    expect(new Set(media.filter((u) => u.endsWith(".mp4") && !u.startsWith("/film/"))).size).toBe(11 * 2 + 1); // wide + tall per flyover, each its own file; the house film's tall one is on its own page
    expect(new Set(media.filter((u) => u.endsWith(".pdf"))).size).toBe(11 - 2); // one sheet per parcel; the two homes have none (their address)
    for (const u of media) {
      if (u.startsWith("https://")) { expect(u.startsWith(BRAIN), u).toBe(true); continue; }
      expect(u.startsWith("/"), u).toBe(true);
      const rel = sitePathFor(u);
      expect(rel && existsSync(`${SITE}/${rel}`), u).toBe(true);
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
    expect(html).toContain("No mapped road touches the boundary");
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

// Jarne, 25 Dec, on the live site: "er moeten meer verschillende soorten land en huizen aan bod komen; nu zijn het
// eigenlijk alleen maar foto's over één en hetzelfde landschap; de beginfoto is niet scherp"; "check alles nog eens, of
// alles werkt en logisch op zijn plek valt; zorg dat je geen fouten maakt". Found in that walk-through: a hero image shown
// at 3.3x its pixels, the Blanco hillside in every block of every page, two FAQ headings printed as "${KIT.name}", an
// order number cut short on the thank-you screen. These read the BUILT site, so the same mistakes fail here first.
describe("the whole built site: variety, sharp images, links, prices (Jarne, 25 Dec)", async () => {
  const { readFileSync, existsSync, statSync, readdirSync } = await import("node:fs");
  const { resolve } = await import("node:path");
  const { pathToFileURL } = await import("node:url");
  const SITE = "productions/plotflight_site/site";
  interface Example { slug: string; live: boolean; kind: string; where: string; region: string; acres: number; size?: string; type: string; title: string; terrain: string; seconds: number; sheet: string | null; wide: string; tall: string; facts: string[][] }
  const cfg = (await import(/* @vite-ignore */ pathToFileURL(resolve("productions/plotflight_site/build/config.mjs")).href)) as {
    EXAMPLES: Example[]; ALL_EXAMPLES: Example[]; HERO: string; HERO_NL: string; FEATURED: string;
    PRICING: { private: { id: string; price: number }[]; kit: { price: number; for: string[] }; plan: { id: string; price: number; count: number }; bundles: { id: string; price: number; count: number }[]; preview: { perDay: number } };
  };
  const pages: Record<string, string> = {};
  const walk = (dir: string) => { for (const f of readdirSync(dir, { withFileTypes: true })) { if (f.isDirectory()) walk(`${dir}/${f.name}`); else if (f.name.endsWith(".html")) pages[`${dir}/${f.name}`.slice(SITE.length).replace(/\/index\.html$/, "") || "/"] = readFileSync(`${dir}/${f.name}`, "utf8"); } };
  walk(SITE);
  const sizeOf = (e: Example) => e.size ?? `${Number.isInteger(e.acres) ? e.acres.toFixed(1) : e.acres} acres`;
  const placeOf = (e: Example) => `${e.where}, ${e.region}`;
  const mainOf = (h: string) => h.slice(h.indexOf("<main"), h.indexOf("</main>"));
  const fileOf = (u: string) => { const rel = sitePathFor(u.split("#")[0]); return rel ? `${SITE}/${rel}` : null; };

  // Where a house-film customer adds photos: reached from the order or the mail only, never from a search engine.
  const SEND = ["/send-photos", "/nl/fotos-sturen"];
  it("is the 19 pages of the sitemap plus the 404", () => {
    const sm = [...readFileSync(`${SITE}/sitemap.xml`, "utf8").matchAll(/<loc>https:\/\/plotflight\.com([^<]*)<\/loc>/g)].map((m) => (m[1] === "/" ? "/" : m[1]));
    expect(sm.length).toBeGreaterThanOrEqual(19);
    // 29 Dec: previews made ahead for one office (/for/...) are reachable by link only (plotflight-previews.test.ts)
    expect(Object.keys(pages).filter((p) => p !== "/404.html" && !p.startsWith("/for/") && !SEND.includes(p)).sort()).toEqual([...sm].sort());
    expect(readFileSync(`${SITE}/robots.txt`, "utf8")).toContain("Sitemap: https://plotflight.com/sitemap.xml");
  });

  // The strategist's audit of 26 Dec: 16 descriptions over 160, 8 titles over 65 and 1 under 20, 3 pages without JSON-LD.
  it("every page passes the audit's basics: title 20-65, description 70-160, both unique, valid JSON-LD; the 404 stays noindex", async () => {
    const { extractPage } = await import("../src/lib/siteAudit.js");
    const titles = new Set<string>(), descs = new Set<string>();
    for (const [path, html] of Object.entries(pages)) {
      if (path === "/404.html" || path.startsWith("/for/") || SEND.includes(path)) { expect(html).toContain('content="noindex"'); continue; }
      const f = extractPage(html, `https://plotflight.com${path}`);
      expect(f.title!.length, `${path}: ${f.title}`).toBeGreaterThanOrEqual(20);
      expect(f.title!.length, `${path}: ${f.title}`).toBeLessThanOrEqual(65);
      expect(f.description!.length, `${path}: ${f.description}`).toBeGreaterThanOrEqual(70);
      expect(f.description!.length, `${path}: ${f.description}`).toBeLessThanOrEqual(160);
      expect(f.jsonLd.count, path).toBeGreaterThan(0);
      expect(f.jsonLd.valid, path).toBe(f.jsonLd.count);
      titles.add(f.title!); descs.add(f.description!);
    }
    expect(titles.size).toBe(Object.keys(pages).filter((p) => p !== "/404.html" && !p.startsWith("/for/") && !SEND.includes(p)).length);
    expect(descs.size).toBe(titles.size);
  });
  it("the examples title says US and Europe only while both are on the page", () => {
    expect(pages["/examples"]).toContain("<title>Land flyover video examples, US and Europe — PlotFlight</title>");
    expect(cfg.EXAMPLES.some((e) => /Belgium|Netherlands/.test(e.region))).toBe(true);
    expect(cfg.EXAMPLES.some((e) => /Texas|North Carolina/.test(e.region))).toBe(true);
  });
  it("/free-preview promises what a preview order gives: a 6-second clip and a still, free, no facts, the server's daily limit", async () => {
    const { PREVIEWS_PER_DAY } = await import("../src/plotflightHost.js");
    const main = mainOf(pages["/free-preview"]);
    expect(main).toContain('<form id="still-form"');                         // the form itself, no detour over the order form (31 Dec)
    expect(main.match(/href="\/free-preview#ask"/g)!.length).toBeGreaterThanOrEqual(2);
    expect(main).toContain(`up to ${PREVIEWS_PER_DAY} free clips a day`);
    expect(main).toContain("The clip has no facts on it and comes without a fact sheet");
    expect(main).toContain("not a survey");
    expect(pages["/"]).toContain('href="/free-preview"');
  });

  it("every image, poster, srcset entry, stylesheet, script and PDF a page names is a file; images carry their size and an alt", () => {
    for (const [path, html] of Object.entries(pages)) {
      const refs = [...html.matchAll(/\b(?:src|poster|href)="(\/[^"#?]+\.(?:jpe?g|png|webp|svg|css|js|pdf))"/g)].map((m) => m[1]);
      for (const set of html.matchAll(/srcset="([^"]+)"/g)) for (const part of set[1].split(",")) refs.push(part.trim().split(/\s+/)[0]);
      expect(refs.length, path).toBeGreaterThan(3);
      for (const u of refs) { const f = fileOf(u); expect(f && existsSync(f), `${path}: ${u}`).toBe(true); }
      for (const img of html.match(/<img\b[^>]*>/g) ?? []) { expect(img, path).toMatch(/\bwidth="\d+"/); expect(img, path).toMatch(/\bheight="\d+"/); expect(img, path).toMatch(/\balt="/); }
    }
  });

  it("no image is upscaled in its srcset, none is heavier than 350 KB (the 2560 size: 600 KB, the hero's 3200: 900 KB), every example is offered at 2560 px and the hero at 3200", async () => {
    const sharp = (await import("sharp")).default;
    const dir = `${SITE}/img/ex`;
    for (const f of readdirSync(dir)) expect(statSync(`${dir}/${f}`).size, f).toBeLessThanOrEqual(/-3200\.jpg$/.test(f) ? 900_000 : /-2560\.jpg$/.test(f) ? 600_000 : 350_000);
    expect(readdirSync(dir).filter((f) => /-3200\.jpg$/.test(f))).toEqual([cfg.HERO, cfg.HERO_NL].sort().map((s) => `${s}-3200.jpg`));   // the first pictures of / and of /nl
    for (const e of cfg.EXAMPLES) expect((await sharp(`${dir}/${e.slug}-2560.jpg`).metadata()).width, e.slug).toBe(2560);
    const home = pages["/"];
    const hero = home.slice(home.indexOf('<div class="hero">'), home.indexOf('<div class="tag">'));
    const sets = [...hero.matchAll(/srcset="([^"]+)"/g)].map((m) => m[1].split(",").map((x) => x.trim().split(/\s+/)));
    expect(sets.length).toBe(2);                                             // phone crop + landscape
    for (const set of sets) for (const [u, w] of set) expect((await sharp(fileOf(u)!).metadata()).width, u).toBe(Number(w.replace("w", "")));
    expect(Math.max(...sets[1].map(([, w]) => Number(w.replace("w", ""))))).toBe(3200);   // a 1440x900 laptop at 2x shows the hero 3200 px wide (900 px high, 16:9)
    expect(Math.max(...sets[0].map(([, w]) => Number(w.replace("w", ""))))).toBe(1170);   // a 390 px phone at 3x
    expect(hero).toContain('fetchpriority="high"');
    expect(hero).not.toContain('loading="lazy"');
    // the old defect: the hero was enlarged in CSS
    expect(readFileSync(`${SITE}/css/site.css`, "utf8")).not.toMatch(/\.(hero|final)[^{}]*img\{[^}]*scale\(/);
  });

  // A page is a row of blocks (hero, stills strip, sections, closing picture). Every landscape carries data-ex="<slug>".
  const blocksOf = (html: string) => mainOf(html).split(/\n(?=<(?:section\b|div class="(?:hero|phead|final|kinds)"))/)
    .map((b) => [...b.matchAll(/data-ex="([a-z0-9_-]+)"/g)].map((m) => m[1])).filter((b) => b.length);
  it("no page shows the same example in two blocks in a row, or twice in a row inside a mixed block", () => {
    const slugs = cfg.EXAMPLES.map((e) => e.slug);
    for (const [path, html] of Object.entries(pages)) {
      const blocks = blocksOf(html);
      expect(blocks.length, path).toBeGreaterThanOrEqual(1);
      for (const b of blocks) for (const s of b) expect(slugs, `${path}: ${s}`).toContain(s);
      if (path === "/example") continue;                                     // the page about that one parcel
      blocks.forEach((b, i) => {
        const one = new Set(b).size === 1;                                   // a block about one example (its film in two formats, its card)
        if (!one) b.forEach((s, j) => { if (j) expect(s, `${path}: twice in a row inside a block`).not.toBe(b[j - 1]); });
        if (i) expect(b[0], `${path}: block ${i} starts with the example the block before ended with`).not.toBe(blocks[i - 1][blocks[i - 1].length - 1]);
      });
    }
  });
  it("the home page shows at least three kinds of property in its first two blocks, each with its true caption", () => {
    const [hero, strip] = blocksOf(pages["/"]);
    expect(hero).toEqual([cfg.HERO]);
    expect(new Set([...hero, ...strip]).size).toBeGreaterThanOrEqual(3);
    expect(strip.length).toBe(cfg.EXAMPLES.length);
    const home = pages["/"];
    for (const e of cfg.EXAMPLES) {
      const tile = home.match(new RegExp(`<a href="/examples#${e.slug}">.*?</a>`))?.[0] ?? "";
      expect(tile, e.slug).toContain(`data-ex="${e.slug}"`);                 // the picture is that parcel's own
      expect(tile, e.slug).toContain(`<b>${e.kind}</b>${sizeOf(e)} · ${placeOf(e)}`);
      expect(e.facts[0][1], `${e.slug}: the caption's acres are the Size fact`).toBe(sizeOf(e));
      expect(pages["/examples"]).toContain(`id="${e.slug}"`);
    }
    const he = cfg.EXAMPLES.find((e) => e.slug === cfg.HERO)!;
    expect(home).toContain(`<b>Example flyover</b>${placeOf(he)}<br>${sizeOf(he)}`);
    expect(strip[0], "the first picture under the hero is another property").not.toBe(cfg.HERO);
  });
  it("counts in words match what is shown", () => {
    expect(cfg.EXAMPLES.length).toBe(11);
    const n = cfg.EXAMPLES.length, word = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"][n];
    const ex = pages["/examples"];
    expect((ex.match(/<section class="ex\b/g) ?? []).length).toBe(n + 1); // and the house film
    expect(ex.toLowerCase()).toContain(`${word} ${cfg.EXAMPLES.some((e) => e.type === "home") ? "properties" : "parcels"},`);
    expect(ex).toContain(`example ${n} of ${n}`);
    expect(pages["/"]).toContain(`See all ${word} examples`);
    for (const html of Object.values(pages)) for (const m of html.matchAll(/See all (\w+) examples/g)) expect(m[1]).toBe(word);
    // any other count of examples in the copy is the real one ("four parcels, four kinds of land" must not come back)
    for (const [path, html] of Object.entries(pages)) {
      const text = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ");
      for (const m of text.matchAll(/\b(two|three|four|five|six|seven|eight|nine|ten|\d+)\s+(?:real (?:Texas )?(?:properties|parcels|homes)|examples\b|example flyovers|kinds of (?:land|place|property))/gi)) expect(m[1].toLowerCase(), `${path}: "${m[0]}"`).toMatch(new RegExp(`^(${word}|${n})$`));
    }
    expect(ex.toLowerCase()).toContain(`${word} kinds of place`);
    expect(ex).toMatch(/in Texas, (?:the cadastral plan in )?Flanders/);
    for (const [path, html] of Object.entries(pages)) expect(html, path).not.toMatch(/real Texas (?:properties|parcels|land)|outlined in gold|\b(?:five|six) (?:real|examples|properties|parcels|kinds)/i);
    // the two parcels without a road or a FEMA map are counted, not guessed
    const none = cfg.EXAMPLES.filter((e) => e.facts.some((f) => f[1] === "None found")).length;
    expect(none).toBe(2);
    expect(ex).toContain("two parcels here have no road in open data");
  });

  // The home is somebody's address (Jarne's task, 25 Dec): town and county only. No street name, house number,
  // property id, legal description, coordinates, sheet or market value anywhere on the site.
  it("the home example is shown where homes are sold, and never with its street, property id, sheet or value", () => {
    const homes = cfg.EXAMPLES.filter((e) => e.type === "home");
    expect(homes.map((e) => e.slug)).toEqual(["gregg", "tieltwinge"]);
    for (const e of homes) expect(e.sheet, e.slug).toBeNull();
    const h = homes[0];
    expect(h.title.replace(/<[^>]+>/g, "")).toBe("A home in Longview, Gregg County");
    const PRIVATE = /lone\s*oak|1572532|4163000001|LT 15\b|BLK 1\b|32\.565|94\.792|430,?290|376,?790|53,?500|spring hill|grace creek|sample-sheet-gregg|property_sheet|haldertstraat|24044B|houwaart|grote motte|50\.937|4\.866/i;
    for (const [path, html] of Object.entries(pages)) expect(html, path).not.toMatch(PRIVATE);
    for (const f of readdirSync(SITE)) expect(f, "no sheet of a home in site/").not.toMatch(/gregg|tieltwinge/i);
    expect(readFileSync(`${SITE}/js/order.js`, "utf8")).not.toMatch(PRIVATE);
    // 25 Dec: the first upload of the home's film itself showed "on Lone Oak Lane" and "Market value $430,290" on its cards.
    // The site plays the --public-sample render (productions/land_flyover); those two files are never linked again.
    const OLD_FILMS = /ffa5d4dfc400c564|7a41c0ab6c6561ab|991d1cd366f52d69|038b2699e633a026/;
    expect(h.wide).not.toMatch(OLD_FILMS); expect(h.tall).not.toMatch(OLD_FILMS);
    for (const [path, html] of Object.entries(pages)) expect(html, path).not.toMatch(OLD_FILMS);
    // where homes are sold
    const re = pages["/real-estate-flyover-video"];
    const block = re.slice(re.indexOf('id="home-example"'), re.indexOf("</section>", re.indexOf('id="home-example"')));
    expect(block).toContain("A home in <i>Longview, Gregg County</i>");
    expect(block).toContain(h.wide); expect(block).toContain(h.tall);
    expect(block).not.toMatch(/\.pdf/);
    expect(block).toContain('href="/order?package=home"');
    for (const p of ["/", "/pricing"]) {
      const card = pages[p].slice(pages[p].indexOf('<div class="pc dense">'), pages[p].indexOf("Agencies &amp; investors"));
      expect(card, p).toContain(`data-ex="${h.slug}"`);                       // the private card's picture is the home
      expect(card, p).toMatch(/Home neighborhood video<small>[^<]*<a href="\/real-estate-flyover-video#home-example">see a home example<\/a>/);
    }
    const [, strip] = blocksOf(pages["/"]);
    expect(strip.slice(0, 6), "the home is in the strip's first row").toContain(h.slug);
    const card = pages["/examples"].slice(pages["/examples"].indexOf(`<section class="ex`, pages["/examples"].indexOf(`id="${h.slug}"`) - 40));
    const own = card.slice(0, card.indexOf("</section>"));
    expect(own).not.toMatch(/\.pdf/); expect(own).toMatch(/on request/);
  });

  // 26 Dec: the first films and pages gave overstated road frontages (Blanco 830 ft for 730, Llano 110 ft for 15). The
  // figures come from build/facts/<slug>.json, copied from each order's facts.json by build/facts.mjs.
  const FACTS = "productions/plotflight_site/build/facts", ORDERS = "productions/land_flyover/out";
  type F = { acres: number; deeded_acres: number | null; area_m2: number | null; frontage_m: number; access_roads?: string[]; frontage_end?: string[]; elev_ft: string[]; slope: { acres_lt15: number }; flood: { status: string; zones: Record<string, number> | null }; year_built: string | null };
  const factsOf = (slug: string) => JSON.parse(readFileSync(`${FACTS}/${slug}.json`, "utf8")) as F;
  /** As the film and the sheet round it (us_frontage.feet): 10 ft, under 200 ft to 5 ft; metres to 5. */
  const saidFrontage = (e: Example, m: number) => {
    if (m < 2) return "None found";
    if (/Netherlands|Belgium/.test(e.region)) return `≈ ${Math.round(m / 5) * 5} m`;
    const ft = m * 3.28084;
    return `≈ ${(ft < 200 ? Math.round(ft / 5) * 5 : Math.round(ft / 10) * 10).toLocaleString("en-US")} ft`;
  };
  it("no page states a road frontage that differs from the example's facts.json", () => {
    const allowed = new Set<string>();
    for (const e of cfg.ALL_EXAMPLES) {
      const f = factsOf(e.slug), row = e.facts.find((x) => /frontage/i.test(x[0]))!;
      expect(row[1], e.slug).toBe(saidFrontage(e, f.frontage_m));
      if (e.type !== "home") for (const road of f.access_roads ?? []) expect(row[2], `${e.slug}: names its road`).toContain(road);
      if (f.frontage_end?.length) expect(row[2], e.slug).toMatch(/^At the end of/);
      if (e.live && f.frontage_m >= 2) allowed.add(row[1].replace("≈ ", ""));
    }
    expect([...allowed].sort()).toEqual(["1,290 ft", "15 ft", "2,470 ft", "235 m", "25 m", "315 m", "55 ft", "730 ft", "970 ft"]);
    let seen = 0;
    for (const [path, html] of Object.entries(pages)) {
      const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
      for (const m of text.matchAll(/frontage\s+≈ ([\d,]+ (?:ft|m))\b|([\d,]+ (?:ft|m)) of (?:road |street )?frontage/gi)) { seen++; expect(allowed.has(m[1] ?? m[2]), `${path}: "${m[0]}"`).toBe(true); }
      expect(text.replace(/Shoreline ≈ 830 ft|830 ft of shoreline/g, ""), path).not.toMatch(/\b(?:820|830|1,130|1,420|110|100) ft\b/);              // the old figures
    }
    expect(seen).toBeGreaterThanOrEqual(8);
    expect(pages["/land-video/north-carolina"], "Jarne, 30 Dec: skip North Carolina").toBeUndefined();
    for (const p of ["/", "/example"]) expect(pages[p], p).toMatch(/Road frontage<\/div><div class="v">≈ 730 ft/);
  });
  it("the other figures of every example match its facts too, and the copies match the orders where those are here", async () => {
    const { ALL_EXAMPLES } = cfg as unknown as { ALL_EXAMPLES: (Example & { order: string })[] };
    const { siteFacts } = (await import(/* @vite-ignore */ pathToFileURL(resolve("productions/plotflight_site/build/facts.mjs")).href)) as { siteFacts: (f: unknown, type: string) => F };
    for (const e of ALL_EXAMPLES) {
      const f = factsOf(e.slug);
      if (!e.size) expect(Number(sizeOf(e).split(" ")[0]), e.slug).toBe(Number(f.acres.toFixed(e.acres < 1 ? 2 : 1)));
      else expect(e.size, e.slug).toBe(f.area_m2! < 10_000 ? `${Math.round(f.area_m2!).toLocaleString("en-US")} m²` : `${(f.area_m2! / 10_000).toFixed(2)} ha`);
      if (f.deeded_acres && e.region === "Texas") expect(e.facts[0][2], e.slug).toContain(`${f.deeded_acres.toFixed(2)} acres deeded`);
      const g = e.facts.find((x) => x[0] === "Gentle ground"); if (g) expect(g[1], e.slug).toBe(`≈ ${f.slope.acres_lt15.toFixed(1)} acres`);
      const z = e.facts.find((x) => x[0] === "Flood zone");
      const highRisk = Object.entries(f.flood.zones ?? {}).find(([zone]) => /^A/.test(zone));   // AE, A
      if (z) expect(z[1], e.slug).toMatch(f.flood.status === "unmapped" ? /^No FEMA map/ : highRisk ? new RegExp(`^${Math.round(highRisk[1] * 100)}% in Zone ${highRisk[0]}$`) : f.flood.zones?.D === 1 ? /^Zone D$/ : /^Zone X$/);
      const order = `${ORDERS}/${e.order}/facts.json`;
      if (existsSync(order)) expect(f, `${e.slug}: run node build/facts.mjs`).toEqual(JSON.parse(JSON.stringify(siteFacts(JSON.parse(readFileSync(order, "utf8")), e.type))));
    }
  });
  // 26 Dec: the photo of the Gillespie hill shows a red roof inside the outline (buildings_on_lot 1) while the tax roll has no improvements.
  it("the Gillespie hill is never called vacant or without a building, and does not illustrate the vacant land page", () => {
    const e = cfg.EXAMPLES.find((x) => x.slug === "gillespie")!, NONE = /vacant|empty|undeveloped|raw land|unimproved|no (?:buildings?|house|structures?|improvements?)/i;
    expect([e.kind, e.title, e.terrain, ...e.facts.flat()].join(" ")).not.toMatch(NONE);
    const ex = pages["/examples"], at = ex.indexOf('id="gillespie"');
    expect(ex.slice(at, ex.indexOf("</section>", at))).not.toMatch(NONE);
    const page = mainOf(pages["/vacant-land-marketing-video"]);
    expect(page.slice(0, page.indexOf("</h1>"))).not.toContain('data-ex="gillespie"');
  });
  it("the flat farmland shows its new film, sheet and frontage, and no page links a replaced film", () => {
    const e = cfg.EXAMPLES.find((x) => x.slug === "hale")!, ex = pages["/examples"], at = ex.indexOf('id="hale"');
    const card = ex.slice(at, ex.indexOf("</section>", at));
    expect(card).toContain(e.wide); expect(card).toContain(e.tall); expect(card).toContain("/sample-sheet-hale.pdf");
    expect(card).toContain("≈ 1,290 ft"); expect(card).toContain("Along County Road 60");
    for (const [path, html] of Object.entries(pages)) expect(html, path).not.toMatch(/f3430df9804047e5|99341c2af06dbd98|81e0de197a393d29|b2478d84e2bf9d0a/);
  });
  it("an example that is off is named nowhere on the site, and its films cannot be deleted as unused", () => {
    const off = cfg.ALL_EXAMPLES.filter((e) => !e.live);
    expect(off.map((e) => e.slug)).toEqual(["watauga"]);  // North Carolina (Jarne, 30 Dec)  // Europe is on since 26 Dec (the owner's yes); an example switched off later is still checked below
    const keep = readFileSync("src/lib/uploadedVideos.ts", "utf8");
    const site = Object.values(pages).join("\n") + readFileSync(`${SITE}/sitemap.xml`, "utf8");
    const files = readdirSync(SITE, { recursive: true }).map(String).join("\n");
    for (const e of off) {
      for (const word of [e.slug, e.kind, e.wide, e.tall, e.terrain.slice(0, 40)]) expect(site.includes(word), `${e.slug}: "${word}" on the site`).toBe(false);
      expect(files, e.slug).not.toContain(e.slug);
      for (const film of [e.wide, e.tall]) expect(keep, `${e.slug}: ${film}`).toContain(film.split("/").pop());
    }
    for (const slug of ["beemster", "zwalm", "tieltwinge"]) expect(cfg.EXAMPLES.map((e) => e.slug)).toContain(slug);
  });
  it("with every example on, counts, regions and headings follow by themselves", async () => {
    const { execFileSync } = await import("node:child_process");
    const { mkdtempSync, writeFileSync, rmSync, mkdirSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const dir = mkdtempSync(`${tmpdir()}/pf_all_`), out = `${dir}/site`;
    try {
      mkdirSync(out);
      const images = JSON.parse(readFileSync("productions/plotflight_site/build/images.json", "utf8"));   // sizes only: the pictures themselves are not needed here
      for (const e of cfg.ALL_EXAMPLES) images[e.slug] ??= { ...images.llano, og: `/img/ex/${e.slug}-og.jpg`, poster: [`/img/ex/${e.slug}-poster.jpg`, 1920, 1080] };
      writeFileSync(`${dir}/images.json`, JSON.stringify(images));
      execFileSync(process.execPath, ["productions/plotflight_site/build/build.mjs"], { env: { ...process.env, PF_ALL_EXAMPLES: "1", PF_SITE: out } });
      const read = (p: string) => readFileSync(`${out}${p}/index.html`, "utf8");
      const home = read(""), ex = read("/examples");
      expect(home).toContain("twelve real properties in Texas, Flanders, Florida, North Carolina, the Netherlands and Montana, each filmed");
      expect(home).toContain("See all twelve examples"); expect(home).toContain('style="--cols:6"');
      expect(ex.toLowerCase()).toContain("twelve properties,"); expect(ex).toContain("example 12 of 12"); expect(ex).toContain("two parcels here have no road");
      expect(ex).toContain("the county's in North Carolina, the Kadaster's in the Netherlands and the state cadastral map's in Montana"); expect(ex).toContain("Purmerend, Noord-Holland, Netherlands");
      expect(ex).not.toMatch(/10\.5 acres|undefined|Netherlands County/);
      for (const p of Object.keys(pages).filter((x) => x !== "/404.html" && x !== "/example" && !x.startsWith("/for/"))) {
        const b = blocksOf(read(p === "/" ? "" : p));
        b.forEach((x, i) => { if (i) expect(x[0], `${p}: block ${i}`).not.toBe(b[i - 1][b[i - 1].length - 1]); });
      }
      expect(existsSync(`${out}/sample-sheet-beemster.pdf`)).toBe(true);
      expect(readdirSync(out).join(" ")).not.toMatch(/tieltwinge|gregg/);
      expect(home + ex).not.toMatch(/haldertstraat|houwaart|grote motte|24044B/i);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
  it("Florida and Montana each show their own example, with film and sheet, and say how many we made", () => {
    for (const [path, region] of [["florida", "Florida"], ["montana", "Montana"]]) {
      const html = pages[`/land-video/${path}`];
      const e = cfg.EXAMPLES.find((x) => x.region === region)!;
      const block = html.slice(html.indexOf('id="state-example"'), html.indexOf("</section>", html.indexOf('id="state-example"')));
      expect(block).toContain(e.wide); expect(block).toContain(e.tall); expect(block).toContain(e.sheet!); expect(block).toContain('href="/order?package=land"');
      expect(html).not.toMatch(/today we produce Texas parcels/);
      expect(html).toContain(`we have made one ${region} parcel so far`);
    }
    // Our Florida sheet lists wetlands as still to check, so the page may not promise them.
    expect(pages["/land-video/florida"]).not.toMatch(/National Wetlands Inventory|any mapped wetlands/);
  });

  it("every internal link and anchor leads somewhere; outside links are https", () => {
    for (const [path, html] of Object.entries(pages)) {
      for (const m of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
        const u = m[1];
        if (u.startsWith("mailto:")) continue;
        if (/^[a-z]+:/i.test(u)) { expect(u, path).toMatch(/^https:\/\//); continue; }
        if (u.startsWith("#")) { expect(html, `${path} ${u}`).toContain(`id="${u.slice(1)}"`); continue; }
        const [p, hash] = u.split("?")[0].split("#");
        const f = fileOf(p);
        expect(f && existsSync(f), `${path} -> ${u}`).toBe(true);
        if (hash) expect(readFileSync(f!, "utf8"), `${path} -> ${u}`).toContain(`id="${hash}"`);
        const pkg = /[?&]package=([a-z0-9]+)/.exec(u)?.[1];
        if (pkg) expect(pages[path.startsWith("/nl") ? "/nl/bestellen" : "/order"], `${path} -> ${u}`).toContain(`<option value="${pkg}"`);
      }
    }
  });
  it("header, menu and footer are the same on every English page (the Dutch ones: plotflight-nl.test.ts)", () => {
    const part = (h: string, tag: string) => h.slice(h.indexOf(`<${tag}`), h.indexOf(`</${tag}>`)).replace(/ aria-current="page"/g, "");
    const head = part(pages["/"], "header"), foot = part(pages["/"], "footer");
    for (const p of ["/how-it-works", "/examples", "/pricing", "/faq", "/order"]) { expect(head).toContain(`href="${p}"`); expect(foot).toContain(`href="${p}"`); }
    expect(foot).toContain('href="/terms"'); expect(foot).toContain('href="/privacy"');
    for (const [path, html] of Object.entries(pages).filter(([p]) => !/^\/nl(\/|$)/.test(p))) { expect(part(html, "header"), path).toBe(head); expect(part(html, "footer"), path).toBe(foot); }
  });
  it("every page has its own title and description, one h1, a canonical on plotflight.com and valid JSON-LD", () => {
    const titles = new Set<string>(), descs = new Set<string>();
    for (const [path, html] of Object.entries(pages)) {
      const title = /<title>([^<]+)<\/title>/.exec(html)?.[1] ?? "", desc = /<meta name="description" content="([^"]+)"/.exec(html)?.[1] ?? "";
      expect(title.length, path).toBeGreaterThan(15); expect(title.length, `${path}: ${title}`).toBeLessThanOrEqual(75);
      expect(titles.has(title), `${path}: title used twice`).toBe(false); titles.add(title);
      expect(descs.has(desc), `${path}: description used twice`).toBe(false); descs.add(desc);
      expect((html.match(/<h1\b/g) ?? []).length, path).toBe(1);
      if (path !== "/404.html" && !path.startsWith("/for/") && !SEND.includes(path)) { expect(html, path).toContain(`<link rel="canonical" href="https://plotflight.com${path === "/" ? "/" : path}">`); expect(desc.length, path).toBeGreaterThan(50); }
      const og = /<meta property="og:image" content="https:\/\/plotflight\.com([^"]+)"/.exec(html)?.[1];
      expect(og && existsSync(fileOf(og)!), `${path}: og:image`).toBe(true);
      for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) expect(() => JSON.parse(m[1]), path).not.toThrow();
      expect(html, `${path}: a template that was never filled in`).not.toMatch(/\$\{|undefined|NaN|\[object /);
    }
  });
  it("every video has controls, a poster that exists, no preload, plays inline, and lives on the Brain", () => {
    let n = 0;
    for (const [path, html] of Object.entries(pages)) for (const v of html.match(/<video\b[^>]*>[\s\S]*?<\/video>/g) ?? []) {
      n++;
      expect(v, path).toMatch(/\bcontrols\b/); expect(v, path).toMatch(/preload="none"/); expect(v, path).toMatch(/\bplaysinline\b/);
      const poster = /poster="([^"]+)"/.exec(v)?.[1];
      expect(poster && existsSync(fileOf(poster)!), `${path}: poster ${poster}`).toBe(true);
      expect(v, path).toMatch(/<source src="(https:\/\/ai-workflow-production-4c95\.up\.railway\.app\/files\/videos\/[a-f0-9]+|\/film\/(free-preview|gratis-beeld))\.mp4" type="video\/mp4">/);
    }
    expect(n).toBeGreaterThanOrEqual(cfg.EXAMPLES.length + 4);
  });

  it("prices on the site are the config's, and the server's: form, pricing page, JSON-LD", async () => {
    const { BASE_PRICE, KIT_PRICE, KIT_PACKAGES } = await import("../src/lib/plotflight.js");
    const { PREVIEWS_PER_DAY } = await import("../src/plotflightHost.js");
    const P = cfg.PRICING, order = pages["/order"];
    const serverName = (id: string) => ({ agency10: "bundle10", agency25: "bundle25" } as Record<string, string>)[id] ?? id;
    for (const p of [...P.private, P.plan, ...P.bundles]) {
      expect(BASE_PRICE[serverName(p.id)], p.id).toBe(p.price);                // what the mail and the pay link will say
      expect(order, p.id).toContain(`<option value="${p.id}" data-price="${p.price}"`);
      expect(pages["/pricing"], p.id).toContain(`<b>$${p.price}`);
      expect(pages["/"], p.id).toContain(`<b>$${p.price}`);
    }
    expect(KIT_PRICE).toBe(P.kit.price);
    expect([...KIT_PACKAGES].sort()).toEqual([...P.kit.for].sort());
    expect(order).toContain(`data-price="${P.kit.price}" data-for="${P.kit.for.join(" ")}"`);
    expect(PREVIEWS_PER_DAY).toBe(P.preview.perDay);
    expect([P.private.find((p) => p.id === "land")!.price, P.private.find((p) => p.id === "home")!.price, P.kit.price, P.bundles.map((b) => b.price), P.plan.price, P.plan.count]).toEqual([99, 49, 29, [390, 790], 149, 5]);
    const ld = [...pages["/pricing"].matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const offers = (ld.find((x) => x.hasOfferCatalog)?.hasOfferCatalog.itemListElement ?? []) as { price: number }[];
    expect(offers.map((o) => o.price).sort((a, b) => a - b)).toEqual([P.kit.price, ...P.private.map((p) => p.price), P.plan.price, ...P.bundles.map((b) => b.price)].sort((a, b) => a - b));
    // every dollar amount printed on a page is one we can account for (prices, per-video prices, kit sums, the example's value and tax)
    // Prices of others, only on the page that names and links where they come from (Air Pixels, DroneXL; read 30 Dec).
    const OUTSIDE: Record<string, string[]> = { "/guides/drone-photography-for-land": ["150", "375", "250", "550", "230"] };
    const known = new Set<string>([...P.private, P.plan, ...P.bundles].map((p) => String(p.price)).concat([String(P.kit.price), ...P.bundles.map((b) => String(Math.round((b.price / b.count) * 100) / 100).replace(/\.(\d)$/, ".$10")), "0", "465,650", "5,350", "5,760"]));
    for (const [path, html] of Object.entries(pages)) for (const m of html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/^[\s\S]*$/, (h) => (/^\/nl(\/|$)/.test(path) ? h.replace(/(\$\d+),(\d\d)\b/g, "$1.$2") : h)).matchAll(/\$(\d{1,3}(?:,\d{3})+|\d+(?:\.\d\d)?)/g)) expect(known.has(m[1]) || (OUTSIDE[path] ?? []).includes(m[1]), `${path}: $${m[1]}`).toBe(true);
  });
  it("the form's limits fit the server's, and every country it offers is accepted", () => {
    const order = pages["/order"];
    const max = (name: string) => Number(new RegExp(`name="${name}"[^>]*maxlength="(\\d+)"`).exec(order)?.[1] ?? NaN);
    expect(max("name")).toBeLessThanOrEqual(120); expect(max("email")).toBeLessThanOrEqual(200); expect(max("address")).toBeLessThanOrEqual(500);
    expect(max("county")).toBeLessThanOrEqual(120); expect(max("listingUrl")).toBeLessThanOrEqual(500); expect(max("notes")).toBeLessThanOrEqual(2000);
    const countries = [...(order.match(/<select id="f-country"[\s\S]*?<\/select>/)?.[0] ?? "").matchAll(/<option>([^<]+)<\/option>/g)].map((m) => m[1]);
    expect(countries.length).toBeGreaterThanOrEqual(7);
    for (const c of countries) { const v = validateOrder({ name: "A", email: "a@b.co", role: "agent", package: "land", address: "APN 1", consent: true, country: c }); expect(v.ok && v.order.country, c).toBe(c); }
    const js = readFileSync(`${SITE}/js/order.js`, "utf8");
    for (const f of ["name", "email", "role", "country", "address", "county", "listingUrl", "package", "kit", "notes", "consent"]) expect(js, f).toMatch(new RegExp(`\\b${f}:`));
    expect(js).not.toMatch(/\.slice\(0, 12\)/);                               // the order number is shown whole: it is the one in the mail
    expect(js).toMatch(/confirmation to/); expect(js).toMatch(/payment link/); expect(js).toMatch(/Within 24 hours of your payment/);
  });
  it("promises stay honest: no reviews, no guarantee, never sold as drone footage or a survey, the 24 hours counted from payment", () => {
    for (const [path, html] of Object.entries(pages)) {
      const text = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ");
      expect(text, path).not.toMatch(/guarantee|★|\breviews?\b|rated \d|customers say|often sooner/i);
      for (const m of text.matchAll(/[^.]*testimonial[^.]*\./gi)) expect(m[0], path).toMatch(/instead of testimonials/);
      expect(text, path).not.toMatch(/within 24 hours of (confirmation|confirming your order(?! and receiving payment))/i);
    }
    expect(pages["/terms"]).toMatch(/within 24 hours of confirming your order and receiving payment/);
    expect(pages["/faq"]).toMatch(/Within 24 hours of payment/);
    expect(pages["/faq"]).toMatch(/We never sell it as drone footage/);
    expect(pages["/order"]).toMatch(/Texas, Flanders and the Netherlands today/); expect(pages["/order"]).toMatch(/We check every parcel first and you only pay if we can make it/);
    for (const [path, html] of Object.entries(pages)) expect(html, path).not.toMatch(/Texas today|today we produce Texas/);
  });
  // 25 Dec (docs/plotflight-regios-dec-2026.md): the Tennessee Comptroller offers no automated downloads of its parcel
  // data and Arizona has no statewide layer, while the pages said we use the state's map.
  it("Tennessee and Arizona: we check the county's own parcel data first, and never claim a state parcel map", () => {
    for (const state of ["tennessee", "arizona"]) {
      const html = pages[`/land-video/${state}`];
      const text = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
      expect(text, state).toMatch(/check first whether .{0,60}own data is public and allows this use/);
      expect(text, state).toMatch(/you pay nothing/);
      expect(text, state).toMatch(/Parcel boundary and (ID|APN) The county's own parcel data, once we have checked/);
      expect(html, state).not.toMatch(/TN Property Viewer|state and county parcel maps|county assessor parcel maps|parcel maps are published by each/);
    }
    expect(pages["/land-video/tennessee"]).toContain("does not offer automated downloads");
  });
});
