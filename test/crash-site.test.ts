// Crash Explainer site v2 (Jarne approved the 3D page, 15 Dec): the template keeps every dynamic part of the first
// page, its inline scripts are allowed by hash only, and the files under /crash-explainer/assets/ come with the right
// types, compression and a year of caching (only for the current version).
import { readFile } from "node:fs/promises";
import type { AddressInfo } from "node:net";
import express from "express";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { crashSettings, renderOfferPage } from "../src/lib/crashExplainer.js";
import { servedCountries, servedSentence } from "../src/lib/crashCountries.js";
import { assetsBase, assetVersion, inlineScriptHashes, siteAssets, siteCsp } from "../src/lib/crashSite.js";

const settings = crashSettings({
  paymentLink: "https://buy.stripe.com/test_abc", postalAddress: "1 Main St, Austin, TX 78701",
  demos: [{ title: "Left-turn failure to yield", url: "https://videos.example.test/left.mp4" }, { title: "Rear-end", url: "https://videos.example.test/rear.mp4" }],
});

describe("the v2 offer page template", () => {
  it("fills every placeholder: price, payment link, address, demos, served countries, the select and waitlist, assets", async () => {
    const html = renderOfferPage(await readFile("src/crashExplainer/offer.html", "utf8"), settings, { assets: "/crash-explainer/assets/abc123" });
    expect(html).not.toMatch(/\{\{/);
    expect(html).toContain('<p class="pack-price">$390</p>');
    expect(html).toContain('href="?package=single#order" data-pick="single" data-form="1">Order now</a>'); expect(html).not.toContain("buy.stripe.com");
    expect(html).toContain("1 Main St, Austin, TX 78701");
    expect(html).not.toContain("Business address to follow");
    expect(html).toContain('src="https://videos.example.test/left.mp4"');
    expect(html).toContain('src="https://videos.example.test/rear.mp4"');
    expect(html).not.toContain("../demos/");                              // the prototype's local files are gone
    expect(html.split(servedSentence()).length - 1).toBeGreaterThanOrEqual(3);   // near the top, at the form, in the notice
    expect(html).toContain('<select name="country" required>');
    for (const c of servedCountries()) expect(html).toContain(`value="${c.code}" data-served="1"`);
    expect(html).toContain('value="DE" data-served="0"');
    expect(html).toContain('name="notifyConsent"');
    expect(html).toContain('src="/crash-explainer/order.js"');
    for (const n of ["confirmAuthorised", "confirmMinimised", "confirmTerms"]) expect(html).toContain(`name="${n}" required`);
    for (const doc of ["terms", "confidentiality", "privacy"]) expect(html).toContain(`href="/crash-explainer/${doc}"`);
    expect(html).toContain('"three": "/crash-explainer/assets/abc123/vendor/three.min.js"');
    expect(html).toContain('src="/crash-explainer/assets/abc123/js/main.js"');
    expect(html).toContain('src="/crash-explainer/assets/abc123/media/poster-desktop.webp"');
    expect(html).toMatch(/Illustrative animation - not to scale/);
    expect(html).not.toMatch(/testimonial|★|what our clients say/i);
  });
  it("without a payment link the Order now button goes to the form", async () => {
    const html = renderOfferPage(await readFile("src/crashExplainer/offer.html", "utf8"), crashSettings({}), { assets: "/a/1" });
    for (const id of ["single", "pack3", "pack5"]) expect(html).toContain(`href="?package=${id}#order" data-pick="${id}" data-form="1">Order now</a>`);
    expect(html).toContain("Demo videos are being uploaded.");
  });
  it("the CSP allows exactly the two inline scripts (experience picker, import map) by hash", async () => {
    const html = renderOfferPage(await readFile("src/crashExplainer/offer.html", "utf8"), settings, { assets: "/x/1" });
    const hashes = inlineScriptHashes(html);
    expect(hashes).toHaveLength(2);
    const csp = siteCsp(html);
    for (const h of hashes) expect(csp).toContain(h);
    expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/);
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("form-action 'self'");
  });
});

describe("GET /crash-explainer/assets/<version>/...", () => {
  let base = "", server: ReturnType<ReturnType<typeof express>["listen"]>;
  beforeAll(async () => {
    const app = express();
    app.use("/crash-explainer/assets", siteAssets());
    server = app.listen(0);
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}${await assetsBase()}`;
  });
  afterAll(() => { server.close(); });

  const cases: [string, RegExp][] = [
    ["/js/main.js", /^text\/javascript/], ["/vendor/three.min.js", /^text\/javascript/], ["/vendor/gsap.min.js", /^text\/javascript/],
    ["/vendor/lenis.min.js", /^text\/javascript/], ["/css/site.css", /^text\/css/], ["/fonts/public-sans-latin-wght-normal.woff2", /^font\/woff2$/],
    ["/media/poster-desktop.webp", /^image\/webp$/], ["/media/loop-desktop.mp4", /^video\/mp4$/],
  ];
  for (const [p, type] of cases) {
    it(`${p}: right type, a year of caching, nosniff`, async () => {
      const r = await fetch(base + p);
      expect(r.status).toBe(200);
      expect(r.headers.get("content-type")).toMatch(type);
      expect(r.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
      expect(r.headers.get("x-content-type-options")).toBe("nosniff");
      expect((await r.arrayBuffer()).byteLength).toBeGreaterThan(100);
    });
  }
  it("scripts are compressed (three.js under 250 KB on the wire) and the raw file matches the source", async () => {
    const r = await fetch(base + "/vendor/three.min.js", { headers: { "accept-encoding": "gzip" } });
    expect(r.headers.get("content-encoding")).toBe("gzip");
    expect(Number(r.headers.get("content-length"))).toBeLessThan(250_000);
    expect(Buffer.from(await r.arrayBuffer()).equals(await readFile("productions/crash-explainer/site-v2/vendor/three.min.js"))).toBe(true);
    const etag = r.headers.get("etag")!;
    const again = await fetch(base + "/vendor/three.min.js", { headers: { "accept-encoding": "gzip", "if-none-match": etag } });
    expect(again.status).toBe(304);
  });
  it("the loops answer range requests (Safari)", async () => {
    const r = await fetch(base + "/media/loop-phone.mp4", { headers: { range: "bytes=0-99" } });
    expect(r.status).toBe(206);
    expect((await r.arrayBuffer()).byteLength).toBe(100);
  });
  it("an older version still works, briefly cached; tools, the prototype page and odd paths do not", async () => {
    const root = base.slice(0, base.lastIndexOf("/"));
    const old = await fetch(`${root}/000000000000/css/site.css`);
    expect(old.status).toBe(200);
    expect(old.headers.get("cache-control")).toBe("public, max-age=300");
    for (const p of ["/tools/capture.cjs", "/index.html", "/../index.html", "/js/../tools/capture.cjs", "/js/missing.js", "/media/.hidden.mp4"]) {
      expect((await fetch(base + p)).status, p).toBe(404);
    }
    expect((await fetch(`${root}/js/main.js`)).status).toBe(404);    // no version
  });
  it("the version is a stable hash of the files", async () => {
    expect(await assetVersion()).toMatch(/^[0-9a-f]{12}$/);
    expect(await assetVersion()).toBe(await assetVersion());
  });
});
