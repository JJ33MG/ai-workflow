// Crash Explainer SEO proposals Jarne approved on 16 Dec (mkt-crash-explainer~71a3d9cb, ~74704c8f): the home page's
// short title, and the new page /demonstrative-evidence-accident-animation for US injury firms, in the sitemap and
// linked from the home page. Pure: templates and the host middleware, no database.
import { readFile } from "node:fs/promises";
import express from "express";
import { describe, expect, it } from "vitest";
import { crashHost } from "../src/crashHost.js";
import { crashSettings, GUIDE_PATH, guideFaq, renderGuidePage, renderOfferPage, usd } from "../src/lib/crashExplainer.js";
import { inlineScriptHashes } from "../src/lib/crashSite.js";
import { extractPage } from "../src/lib/siteAudit.js";

const settings = crashSettings({
  postalAddress: "1 Main St, Austin, TX 78701",
  demos: [{ title: "Demo 1 · Left-turn failure to yield (T-bone)", url: "https://videos.example.test/left.mp4" }, { title: "Demo 2 · Rear-end at a red light", url: "https://videos.example.test/rear.mp4" }],
});
const offer = () => readFile("src/crashExplainer/offer.html", "utf8");
const guide = () => readFile("src/crashExplainer/demonstrative.html", "utf8");
const ldOf = (html: string) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]) as Record<string, unknown>);
const typesOf = (html: string) => ldOf(html).flatMap((x) => ((x["@graph"] as Record<string, unknown>[] | undefined) ?? [x]).map((g) => g["@type"]));

describe("home page title (proposal mkt-crash-explainer~71a3d9cb)", () => {
  it("uses the approved title, at most 65 characters, also as og:title; the description stays 70-160", async () => {
    const html = renderOfferPage(await offer(), settings, { assets: "/a/1" });
    const f = extractPage(html, "https://crashexplainer.com/");
    expect(f.title).toBe("Illustrative Crash Animations for Injury Lawyers");
    expect(f.title!.length).toBeLessThanOrEqual(65);
    expect(html).toContain('<meta property="og:title" content="Illustrative Crash Animations for Injury Lawyers">');
    expect(f.description!.length).toBeGreaterThanOrEqual(70);
    expect(f.description!.length).toBeLessThanOrEqual(160);
  });

  it("links to the demonstrative evidence page, on the short domain and under /crash-explainer", async () => {
    const short = renderOfferPage(await offer(), settings, { assets: "/a/1" });
    expect(short).toContain(`href="${GUIDE_PATH}"`);
    const long = renderOfferPage(await offer(), settings, { assets: "/a/1", root: "/crash-explainer" });
    expect(long).toContain(`href="/crash-explainer${GUIDE_PATH}"`);
    expect(long).not.toMatch(/\{\{/);
  });
});

describe("the demonstrative evidence page (proposal mkt-crash-explainer~74704c8f)", () => {
  it("is filled in, with one h1, the label in the first screen, canonical, og and a title/description in range", async () => {
    const html = renderGuidePage(await guide(), settings, { assets: "/a/1" });
    expect(html).not.toMatch(/\{\{/);
    const f = extractPage(html, `https://crashexplainer.com${GUIDE_PATH}`);
    expect(f.h1Count).toBe(1);
    expect(f.h1).toBe("Demonstrative evidence: accident animations for trial");
    expect(f.title!.length).toBeLessThanOrEqual(65);
    expect(f.title).toMatch(/demonstrative evidence/i);
    expect(f.description!.length).toBeGreaterThanOrEqual(70);
    expect(f.description!.length).toBeLessThanOrEqual(160);
    expect(f.canonical).toBe(`https://crashexplainer.com${GUIDE_PATH}`);
    expect(f.lang).toBe("en");
    expect(f.viewport).toBe(true);
    expect(f.og).toBe(true);
    expect(f.words).toBeGreaterThan(900);
    const hero = html.slice(html.indexOf("<body"), html.indexOf("<section"));   // the first screen, before any section
    expect(hero).toContain("Illustrative animation");
  });

  it("shows exactly the prices of the offer page, the demos, and order links to the home page's form", async () => {
    const html = renderGuidePage(await guide(), settings, { assets: "/a/1" });
    for (const p of settings.packages) expect(html).toContain(`<p class="pack-price">${usd(p.priceUsdCents)}</p>`);
    expect(html).toContain('href="/?package=single#order"');
    expect(html).toContain('href="/?package=pack5#order"');
    expect(html).toContain('src="https://videos.example.test/left.mp4"');
    expect(html).toContain('src="https://videos.example.test/rear.mp4"');
    expect(html).toContain('src="/crash-explainer/order.js"');
    // under /crash-explainer (the Brain's own host) the links stay on that path
    const long = renderGuidePage(await guide(), settings, { assets: "/a/1", root: "/crash-explainer" });
    expect(long).toContain('href="/crash-explainer?package=single#order"');
    expect(long).not.toContain('href="/?package');
  });

  it("explains the rules in general terms with a clear disclaimer, and promises nothing", async () => {
    const html = renderGuidePage(await guide(), settings, { assets: "/a/1" });
    for (const rule of ["Rule 107", "Rule 401", "Rule 403", "Rule 611(a)", "Rule 1006"]) expect(html).toContain(rule);
    expect(html).toMatch(/not legal advice/i);
    expect(html).toMatch(/not a law firm/i);
    expect(html).toMatch(/states? (have|has) (its|their) own rules/i);
    expect(html).toContain("Illustrative animation - not to scale");
    // the strategist's hard lesson: never forensic, never promised admissible; no invented results or testimonials
    expect(html).not.toMatch(/forensic(ally)? accurate|exact reconstruction|expert (witness|testimony)|court[- ]certified|guaranteed? (to win|admissib\w*|settlement)/i);
    expect(html).not.toMatch(/testimonial|★|what our clients say|\d+% of (cases|juries|firms)|case results?/i);
  });

  it("has BreadcrumbList, Service with the offers, and FAQPage matching the visible questions", async () => {
    const html = renderGuidePage(await guide(), settings, { assets: "/a/1" });
    expect(typesOf(html).sort()).toEqual(["BreadcrumbList", "FAQPage", "Service"]);
    const graph = ldOf(html).flatMap((x) => (x["@graph"] as Record<string, unknown>[] | undefined) ?? [x]);
    const crumbs = graph.find((g) => g["@type"] === "BreadcrumbList") as { itemListElement: { position: number; item: string }[] };
    expect(crumbs.itemListElement.map((i) => i.item)).toEqual(["https://crashexplainer.com/", `https://crashexplainer.com${GUIDE_PATH}`]);
    const service = graph.find((g) => g["@type"] === "Service") as { offers: { price: string; priceCurrency: string }[] };
    expect(service.offers.map((o) => o.price)).toEqual(settings.packages.map((p) => (p.priceUsdCents / 100).toFixed(2)));
    const faq = graph.find((g) => g["@type"] === "FAQPage") as { mainEntity: { name: string }[] };
    const questions = guideFaq(settings).map((q) => q.q);
    expect(faq.mainEntity.map((q) => q.name)).toEqual(questions);
    for (const q of questions) expect(html).toContain(`<summary>${q.replace(/'/g, "&#39;").replace(/"/g, "&quot;")}</summary>`);
    expect(inlineScriptHashes(html)).toHaveLength(0);   // no inline script to allow: only JSON-LD and order.js
  });
});

describe("crashexplainer.com host: the new page", () => {
  const app = () => {
    const a = express();
    a.use(crashHost(["crashexplainer.com"]));
    a.get(`/crash-explainer${GUIDE_PATH}`, (_q, r) => { r.send("guide"); });
    return a;
  };
  const call = async (p: string) => {
    const server = app().listen(0);
    try {
      const res = await fetch(`http://127.0.0.1:${(server.address() as { port: number }).port}${p}`, { headers: { "x-forwarded-host": "crashexplainer.com" } });
      return { status: res.status, body: await res.text() };
    } finally { server.close(); }
  };
  it("serves it at its short path and lists it in the sitemap next to the home page", async () => {
    expect((await call(GUIDE_PATH)).body).toBe("guide");
    const map = (await call("/sitemap.xml")).body;
    expect(map).toContain("<loc>https://crashexplainer.com/</loc>");
    expect(map).toContain(`<loc>https://crashexplainer.com${GUIDE_PATH}</loc>`);
    expect(map).not.toMatch(/terms|privacy|confidentiality/);
  });
});
