// PlotFlight ads test (Jarne, 28 Dec: Google Search, €8 a day): which ad an order came from, without cookies or any
// storage in the browser. The label travels in the page address and goes along with the form.
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { orderSource, validateOrder } from "../src/lib/plotflight.js";
// @ts-expect-error plain JS module without types
import { sourceText } from "../src/dashboard/js/plotflightSource.js";

const SITE = "productions/plotflight_site/site";
const ok = { name: "Ann Lee", email: "ann@example.com", role: "investor", country: "US", address: "APN 1", package: "land", consent: true };
const utm = { utm_source: "google", utm_medium: "cpc", utm_campaign: "pf-land-us-jan", utm_content: "land-video", utm_term: "land listing video" };

describe("PlotFlight order source (server)", () => {
  it("keeps the five labels on an order and on a free preview", () => {
    for (const pkg of ["land", "preview"]) {
      const r = validateOrder({ ...ok, package: pkg, source: utm });
      expect(r.ok && r.order.source).toEqual(utm);
    }
  });
  it("drops every other key, non-strings and odd characters, and caps the length", () => {
    const s = orderSource({ ...utm, utm_source: { $gt: 1 }, utm_medium: 7, utm_campaign: "a".repeat(500), utm_content: "<b>x</b>\n@y=1", gclid: "abc", email: "a@b.co" })!;
    expect(Object.keys(s).sort()).toEqual(["utm_campaign", "utm_content", "utm_term"]);
    expect(s.utm_campaign).toHaveLength(100);
    expect(s.utm_content).toMatch(/^[A-Za-z0-9 ._+-]+$/);
  });
  it("is never a reason to refuse an order, and leaves no empty source", () => {
    for (const source of [undefined, null, "x", 5, [], ["google"], {}, { utm_source: "" }, { utm_source: "<>" }, { __proto__: { utm_source: "x" } }]) {
      const r = validateOrder({ ...ok, source });
      expect(r.ok).toBe(true);
      expect(r.ok && "source" in r.order).toBe(false);
    }
  });
});

describe("PlotFlight source label on the site", () => {
  const js = (f: string) => readFileSync(`${SITE}/js/${f}`, "utf8");
  /** Runs source.js on a page with these links; gives the links as they are after it. */
  const run = (search: string, hrefs: string[]) => {
    const links = hrefs.map((href) => { let v = href; return { getAttribute: () => v, setAttribute: (_k: string, x: string) => { v = x; } }; });
    const href = `https://plotflight.com/vacant-land-marketing-video${search}`;
    const location = Object.assign(new URL(href), {});
    new Function("document", "location", "window", js("source.js"))({ querySelectorAll: () => links }, location, { location });
    return links.map((l) => l.getAttribute());
  };
  const Q = "?utm_source=google&utm_medium=cpc&utm_campaign=pf&utm_content=land-video&utm_term=land%20video&gclid=SECRET";
  it("carries the labels along on links to our own pages, keeping their query and anchor, never the click id", () => {
    const [order, ex, home] = run(Q, ["/order?package=preview", "/examples#blanco", "/"]).map((h) => new URL(h, "https://plotflight.com"));
    expect(order.pathname).toBe("/order"); expect(order.searchParams.get("package")).toBe("preview");
    expect(order.searchParams.get("utm_term")).toBe("land video"); expect(order.search).not.toContain("SECRET");
    expect(ex.hash).toBe("#blanco"); expect(ex.searchParams.get("utm_campaign")).toBe("pf");
    expect(home.searchParams.get("utm_source")).toBe("google");
  });
  it("leaves external links, files, anchors and mail alone, and every link when the page has no label", () => {
    const other = ["https://example.com/x", "//example.com/x", "/sample-fact-sheet.pdf", "https://ai-workflow-production-4c95.up.railway.app/files/videos/a.mp4", "#main", "mailto:hello@plotflight.com"];
    expect(run(Q, other)).toEqual(other);
    expect(run("", ["/order", "/"])).toEqual(["/order", "/"]);
    expect(run("?gclid=1&package=land", ["/order"])).toEqual(["/order"]);
  });
  it("is on every page, and no script of the site stores anything or comes from elsewhere", () => {
    let n = 0;
    const walk = (d: string) => { for (const f of readdirSync(d, { withFileTypes: true })) {
      if (f.isDirectory()) walk(`${d}/${f.name}`);
      else if (f.name.endsWith(".html")) {
        n++; const html = readFileSync(`${d}/${f.name}`, "utf8");
        expect(html, `${d}/${f.name}`).toContain('<script src="/js/source.js" defer></script>');
        for (const m of html.matchAll(/<script[^>]*src="([^"]+)"/g)) expect(m[1]).toMatch(/^\/js\//);
      }
    } };
    walk(SITE);
    expect(n).toBeGreaterThanOrEqual(20);
    for (const f of readdirSync(`${SITE}/js`)) expect(js(f), f).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie/);
  });
  it("the form sends the labels, and the privacy page says so", () => {
    expect(js("order.js")).toMatch(/source: source/);
    const p = readFileSync(`${SITE}/privacy/index.html`, "utf8");
    expect(p).toMatch(/one of our ads/); expect(p).toContain("sets no cookies"); expect(p).not.toContain("Only what you type");
  });
  it("the ads' landing page orders the $99 land video and names the four states of the ads", () => {
    const html = readFileSync(`${SITE}/vacant-land-marketing-video/index.html`, "utf8");
    const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
    expect(main).toContain("made examples in Texas, Florida, North Carolina and Montana");
    expect(main).toContain('href="/order?package=land"'); expect(main).not.toContain("package=agency10");
    expect(main).toContain("$99");
  });
});

describe("PlotFlight order source on the dashboard", () => {
  it("reads as one plain line; no label is said plainly", () => {
    expect(sourceText(utm)).toBe("google / cpc · pf-land-us-jan · land-video · zoekwoord: land listing video");
    expect(sourceText({ utm_source: "google" })).toBe("google");
    expect(sourceText(undefined)).toBe("onbekend");
  });
});
