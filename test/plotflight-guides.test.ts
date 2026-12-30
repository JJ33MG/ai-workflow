// The search pages of 30 Dec (Jarne: "onze SEO moet echt nog goed verbeterd worden … ook moeten er mensen van Europa dit
// vinden"): English guides, Europe in English, two Dutch guides. Links, prices, one h1 and unique titles of every page are
// checked in plotflight.test.ts and plotflight-nl.test.ts; here what only these pages must keep. Reads the BUILT site.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const SITE = "productions/plotflight_site/site", BASE = "https://plotflight.com";
const GUIDES = ["/guides/how-to-sell-land-by-owner", "/guides/how-to-market-vacant-land", "/guides/drone-photography-for-land", "/guides/show-property-lines-on-land-video"];
const EUROPE = ["/land-video/europe", "/land-video/netherlands", "/land-video/belgium"];
const NL = ["/nl/gids/bouwgrond-verkopen", "/nl/gids/landbouwgrond-verkopen"];
const ALL = ["/guides", ...GUIDES, ...EUROPE, ...NL];
const read = (p: string) => readFileSync(`${SITE}${p === "/" ? "" : p}/index.html`, "utf8");
const pages = Object.fromEntries(ALL.map((p) => [p, read(p)]));
const text = (h: string) => h.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const ld = (h: string) => [...h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]) as Record<string, any>);
const main = (h: string) => h.slice(h.indexOf("<main"), h.indexOf("</main>"));

describe("the guides and the Europe pages", () => {
  it("are in the sitemap, with a title of at most 60 characters, one h1 and their own canonical", () => {
    const sm = readFileSync(`${SITE}/sitemap.xml`, "utf8");
    for (const [p, h] of Object.entries(pages)) {
      expect(sm, p).toContain(`<loc>${BASE}${p}</loc><lastmod>2026-12-30</lastmod>`);
      expect(/<title>([^<]+)<\/title>/.exec(h)![1].length, p).toBeLessThanOrEqual(60);
      expect(h.match(/<h1/g), p).toHaveLength(1);
      expect(h, p).toContain(`<link rel="canonical" href="${BASE}${p}">`);
    }
  });
  it("carry a breadcrumb that ends at the page itself, over pages that exist, and an article or service with questions", () => {
    for (const [p, h] of Object.entries(pages)) {
      const all = ld(h), crumbs = all.find((x) => x["@type"] === "BreadcrumbList")!.itemListElement as { position: number; item: string }[];
      expect(crumbs.map((c) => c.position), p).toEqual(crumbs.map((_, i) => i + 1));
      expect(crumbs.at(-1)!.item, p).toBe(BASE + p);
      for (const c of crumbs) expect(() => read(c.item.slice(BASE.length) || "/"), c.item).not.toThrow();
      const types = all.map((x) => x["@type"]);
      if (p === "/guides") { expect(types).toContain("CollectionPage"); continue; }
      expect(types, p).toContain("FAQPage"); expect(types, p).toContain(EUROPE.includes(p) ? "Service" : "Article");
      for (const q of all.find((x) => x["@type"] === "FAQPage")!.mainEntity) expect(text(h), `${p}: ${q.name}`).toContain(q.name);
    }
  });
  it("are long enough to help, differ from each other, and lead to the free still and the order form", () => {
    const sentences = new Map<string, string>();
    for (const [p, h] of Object.entries(pages)) {
      const nl = NL.includes(p), prose = /<div class="prose">([\s\S]*?)<aside/.exec(h)![1];
      if (p !== "/guides") expect(text(prose).split(" ").length, p).toBeGreaterThan(700);
      expect(main(h), p).toContain(nl ? 'href="/nl/bestellen?package=preview"' : 'href="/free-preview"'); expect(main(h), p).toContain(nl ? 'href="/nl/bestellen?package=land"' : 'href="/order?package=land"');
      for (const s of text(prose.split(/<h2>(?:Sources|Bronnen)/)[0]).split(/(?<=[.?!]) /).filter((x) => x.length > 70)) { expect(sentences.get(s), `${p}: ${s}`).toBeUndefined(); sentences.set(s, p); }
    }
  });
  it("list every outside source they link in the text, and say it is no legal advice", () => {
    for (const p of [...GUIDES, ...EUROPE, ...NL]) {
      const [body, foot] = /<div class="prose">([\s\S]*?)<aside/.exec(pages[p])![1].split(/<h2>(?:Sources|Bronnen)<\/h2>/);
      const links = (h: string) => new Set([...h.matchAll(/href="(https:[^"]+)"/g)].map((m) => m[1]));
      for (const l of links(foot)) expect(links(body).has(l), `${p}: ${l} is listed but not used`).toBe(true);
      expect(foot, p).toMatch(/not legal, tax or survey advice|geen juridisch of fiscaal advies/);
    }
  });
  it("claim no country we have not made: only Flanders and the Netherlands today", () => {
    expect(text(pages["/land-video/belgium"])).toMatch(/In Wallonia and Brussels we have not made a parcel yet/);
    expect(text(pages["/land-video/europe"])).toMatch(/We have not made a film there yet/);
    for (const p of EUROPE) {
      const areas = ld(pages[p]).find((x) => x["@type"] === "Service")!.areaServed as { name: string }[];
      for (const a of areas) expect(["Flanders", "Netherlands"], p).toContain(a.name);
    }
  });
  it("every page reaches them: the footer columns, /nl, and the related pages", () => {
    const foot = read("/pricing").split("<footer")[1];
    for (const p of ["/guides", ...GUIDES, ...EUROPE]) expect(foot, p).toContain(`href="${p}"`);
    for (const p of NL) { expect(main(read("/nl"))).toContain(`href="${p}"`); expect(read("/nl").split("<footer")[1]).toContain(`href="${p}"`); }
    for (const [from, to] of [["/drone-video-alternative", GUIDES[2]], ["/vacant-land-marketing-video", GUIDES[1]], ["/land-video/texas", GUIDES[0]], ["/faq", EUROPE[0]], ["/nl/bouwgrond-video", NL[0]], ["/nl/landbouwgrond-video", NL[1]]]) expect(main(read(from)), from).toContain(`href="${to}"`);
  });
});
