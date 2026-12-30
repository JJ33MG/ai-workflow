// The marketing & SEO strategist's free evidence (Jarne, 15 Dec: "altijd de SEO blijven upgraden"), pure parts: sitemap
// parsing, the same-host guard and redirects, technical SEO per page from HTML fixtures, the store-listing check, the
// site summary and its KPIs, and the guarded fetch (byte cap, timeout, redirects only to the same host) with a fake fetch.
import { describe, expect, it } from "vitest";
import {
  auditFingerprint, auditListing, auditMetrics, auditPage, extractPage, parseRobots, parseSitemap, resolveSameSite, needsHreflang, samplePages, sameSite, siteSummary,
} from "../src/lib/siteAudit.js";
import { crawlSite, guardedFetch } from "../src/lib/siteFetch.js";

const GOOD = `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>Road trip costs: tolls, vignettes and fuel | RoamGem</title>
<meta name="description" content="What a road trip in Europe really costs: tolls, vignettes, fuel and low-emission zones per country, by car, EV and campervan.">
<link rel="canonical" href="https://roamgem.com/costs">
<link rel="alternate" hreflang="en" href="https://roamgem.com/costs?lang=en"><link rel="alternate" hreflang="nl" href="https://roamgem.com/costs?lang=nl">
<meta property="og:title" content="Road trip costs">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"Costs"}</script>
</head><body><h1>What does the drive cost?</h1>
<p>${"Tolls vignettes fuel and zones explained for every country on your route. ".repeat(20)}</p>
<a href="/plan">Plan your trip</a> <a href="https://roamgem.com/costs/france">France</a> <a href="https://other.example/x">Other</a> <a href="mailto:a@b.c">mail</a>
<img src="/a.png" alt="Map"><img src="/b.png" alt="">
</body></html>`;

const SPA = `<!doctype html><html><head><title>RoamGem</title><script type="application/ld+json">{bad json</script></head><body><div id="root"></div></body></html>`;

describe("sitemap and robots", () => {
  it("reads <url> and nested <sitemap> locations, decoded, without duplicates", () => {
    const xml = `<?xml version="1.0"?><urlset><url><loc>https://roamgem.com/</loc></url><url><loc> https://roamgem.com/costs?a=1&amp;b=2 </loc></url>
      <url><loc>https://roamgem.com/</loc></url></urlset>`;
    expect(parseSitemap(xml)).toEqual({ urls: ["https://roamgem.com/", "https://roamgem.com/costs?a=1&b=2"], sitemaps: [] });
    const idx = `<sitemapindex><sitemap><loc>https://roamgem.com/sitemap-1.xml</loc></sitemap></sitemapindex>`;
    expect(parseSitemap(idx)).toEqual({ urls: [], sitemaps: ["https://roamgem.com/sitemap-1.xml"] });
    expect(parseSitemap("not xml at all")).toEqual({ urls: [], sitemaps: [] });
  });

  it("reads Sitemap lines and a site-wide Disallow from robots.txt", () => {
    expect(parseRobots("User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: https://roamgem.com/sitemap.xml")).toEqual({ sitemaps: ["https://roamgem.com/sitemap.xml"], blocksAll: false });
    expect(parseRobots("User-agent: *\nDisallow: /")).toEqual({ sitemaps: [], blocksAll: true });
  });
});

describe("same-host guard", () => {
  it("allows only the business's own host (www or not), http(s) only", () => {
    expect(sameSite("https://roamgem.com/a", "roamgem.com")).toBe(true);
    expect(sameSite("https://www.roamgem.com/a", "roamgem.com")).toBe(true);
    expect(sameSite("http://roamgem.com/a", "www.roamgem.com")).toBe(true);
    expect(sameSite("https://roamgem.com.evil.io/a", "roamgem.com")).toBe(false);
    expect(sameSite("https://evil.io/?u=roamgem.com", "roamgem.com")).toBe(false);
    expect(sameSite("ftp://roamgem.com/a", "roamgem.com")).toBe(false);
    expect(sameSite("javascript:alert(1)", "roamgem.com")).toBe(false);
    expect(sameSite("not a url", "roamgem.com")).toBe(false);
  });

  it("follows a redirect only to the same host, relative locations resolved", () => {
    expect(resolveSameSite("https://roamgem.com/a", "/b?x=1", "roamgem.com")).toBe("https://roamgem.com/b?x=1");
    expect(resolveSameSite("https://roamgem.com/a", "https://www.roamgem.com/c", "roamgem.com")).toBe("https://www.roamgem.com/c");
    expect(resolveSameSite("https://roamgem.com/a", "https://evil.io/c", "roamgem.com")).toBeNull();
    expect(resolveSameSite("https://roamgem.com/a", "//evil.io/c", "roamgem.com")).toBeNull();
    expect(resolveSameSite("https://roamgem.com/a", "", "roamgem.com")).toBeNull();
  });
});

describe("technical SEO per page", () => {
  it("reads the facts of a good page", () => {
    const f = extractPage(GOOD, "https://roamgem.com/costs");
    expect(f.title).toBe("Road trip costs: tolls, vignettes and fuel | RoamGem");
    expect(f.description).toMatch(/^What a road trip/);
    expect(f.h1Count).toBe(1);
    expect(f.h1).toBe("What does the drive cost?");
    expect(f.canonical).toBe("https://roamgem.com/costs");
    expect(f.lang).toBe("en");
    expect(f.hreflang).toEqual(["en", "nl"]);
    expect(f.jsonLd).toEqual({ count: 1, valid: 1 });
    expect(f.internalLinks).toEqual(["https://roamgem.com/plan", "https://roamgem.com/costs/france"]);
    expect(f.externalLinks).toBe(1);
    expect(f.images).toBe(2);
    expect(f.imagesNoAlt).toBe(0);
    expect(f.words).toBeGreaterThan(200);
    expect(f.viewport).toBe(true);
    expect(f.og).toBe(true);
    expect(f.noindex).toBe(false);
  });

  it("scores a good page high with all basics ok and a link into a money page", () => {
    const a = auditPage(extractPage(GOOD, "https://roamgem.com/costs"), { status: 200, bytes: GOOD.length, moneyPaths: ["/plan", "/pricing"], multilingual: true });
    expect(a.issues.map((i) => i.code)).toEqual([]);
    expect(a.basicsOk).toBe(true);
    expect(a.moneyLink).toBe(true);
    expect(a.score).toBe(100);
  });

  it("finds what an empty single-page-app shell misses", () => {
    const a = auditPage(extractPage(SPA, "https://roamgem.com/x"), { status: 200, bytes: SPA.length, moneyPaths: ["/plan"], multilingual: true });
    const codes = a.issues.map((i) => i.code);
    for (const c of ["title-short", "description-missing", "h1-missing", "canonical-missing", "lang-missing", "hreflang-missing", "jsonld-invalid", "thin-html", "no-money-link", "viewport-missing"]) expect(codes, c).toContain(c);
    expect(a.basicsOk).toBe(false);
    expect(a.score).toBeLessThan(50);
    expect(a.score).toBeGreaterThanOrEqual(0);
  });

  it("flags two h1s, too long title and description, images without alt, heavy pages; a money page needs no money link", () => {
    const html = `<html lang="en"><head><title>${"x".repeat(80)}</title><meta name="description" content="${"y".repeat(200)}">
      <link rel="canonical" href="https://elsewhere.com/p"></head><body><h1>A</h1><h1>B</h1><img src="a.png"><img src="b.png"></body></html>`;
    const a = auditPage(extractPage(html, "https://roamgem.com/plan"), { status: 200, bytes: 600_000, moneyPaths: ["/plan"], multilingual: false });
    const codes = a.issues.map((i) => i.code);
    for (const c of ["h1-multiple", "title-long", "description-long", "canonical-other-host", "img-alt-missing", "heavy"]) expect(codes, c).toContain(c);
    expect(codes).not.toContain("no-money-link");
    expect(codes).not.toContain("hreflang-missing");
    expect(a.issues.find((i) => i.code === "img-alt-missing")?.detail).toMatch(/2/);
  });

  it("a noindex page has only that issue (the rest does not matter for search)", () => {
    const html = `<html><head><meta name="robots" content="noindex, follow"></head><body></body></html>`;
    const a = auditPage(extractPage(html, "https://crashexplainer.com/terms"), { status: 200, bytes: 100, moneyPaths: ["#order"], multilingual: false });
    expect(a.issues.map((i) => i.code)).toEqual(["noindex"]);
    expect(a.basicsOk).toBe(false);
  });

  it("treats a fragment money path (#order) as a link on the same page", () => {
    const html = `<html lang="en"><head><title>Crash Explainer · Illustrative accident animations</title></head><body><h1>x</h1><a href="?package=pack3#order">Order</a></body></html>`;
    const a = auditPage(extractPage(html, "https://crashexplainer.com/"), { status: 200, bytes: html.length, moneyPaths: ["#order"], multilingual: false });
    expect(a.moneyLink).toBe(true);
  });

  it("counts the product failure page's own quote form (#quote) as Crash Explainer's money path (SEO audit 22 Dec)", async () => {
    const { businessById } = await import("../src/businesses.js");
    const { readFile } = await import("node:fs/promises");
    const moneyPaths = businessById("crash-explainer")?.site?.moneyPaths ?? [];
    const html = await readFile(new URL("../src/crashExplainer/product-failure-exhibits.html", import.meta.url), "utf8");
    const a = auditPage(extractPage(html, "https://crashexplainer.com/product-failure-exhibits"), { status: 200, bytes: html.length, moneyPaths, multilingual: false });
    expect(a.moneyLink).toBe(true);
    expect(a.issues.map((i) => i.code)).not.toContain("no-money-link");
  });

  it("an error status is the first issue", () => {
    const a = auditPage(extractPage("", "https://roamgem.com/gone"), { status: 404, bytes: 0, moneyPaths: [], multilingual: false });
    expect(a.issues[0].code).toBe("http-error");
    expect(a.score).toBe(0);
  });
});

describe("store listing", () => {
  it("checks title, description length, README keywords, example output and pricing", () => {
    const readme = "## What it does\nRanks sights.\n## Use cases\nTravel apps.\n## Output example\n```json\n{\"name\":\"x\"}\n```\n## Pricing\n$2 per 1,000 sights.\nWorks with AI agents (MCP).";
    const a = auditListing({ url: "https://apify.com/waypoint-data/top-sights-ranked", title: "Top Sights Near Any Place, Ranked by Wikipedia Interest", description: "Give a city and get its sights ranked by real interest (Wikipedia pageviews), with coordinates, image and summary. For travel apps.", readme, priced: true }, ["sights", "attractions", "travel", "tourist"]);
    expect(a.basicsOk).toBe(true);
    expect(a.keywordPct).toBe(50);
    expect(a.issues.map((i) => i.code)).toEqual(["readme-keywords"]);
    const bad = auditListing({ url: "https://apify.com/x/y", title: "y", description: "short", readme: null, priced: false }, ["sights"]);
    for (const c of ["title-short", "description-short", "readme-missing", "pricing-missing"]) expect(bad.issues.map((i) => i.code)).toContain(c);
    expect(bad.basicsOk).toBe(false);
  });
});

describe("site summary and KPIs", () => {
  it("sums pages into a score, basics-ok share, broken links and the top issues", () => {
    const good = auditPage(extractPage(GOOD, "https://roamgem.com/costs"), { status: 200, bytes: 2000, moneyPaths: ["/plan"], multilingual: true });
    const bad = auditPage(extractPage(SPA, "https://roamgem.com/x"), { status: 200, bytes: 3000, moneyPaths: ["/plan"], multilingual: true });
    const s = siteSummary([good, bad, bad], { sitemapPages: 1784, broken: [{ url: "https://roamgem.com/dead", status: 404, from: "https://roamgem.com/" }], siteIssues: [] });
    expect(s.checked).toBe(3);
    expect(s.basicsOkPct).toBe(33.3);
    expect(s.brokenLinks).toBe(1);
    expect(s.sitemapPages).toBe(1784);
    expect(s.moneyLinkPct).toBe(33.3);
    expect(s.topIssues[0]).toMatchObject({ count: 2 });
    expect(s.score).toBe(Math.round((good.score + 2 * bad.score) / 3));
    const m = auditMetrics(s);
    expect(m).toMatchObject({ seo_score: s.score, seo_basics_ok_pct: 33.3, seo_broken_links: 1, seo_sitemap_pages: 1784, seo_money_link_pct: 33.3 });
    expect(siteSummary([], { sitemapPages: null, broken: [], siteIssues: [] }).score).toBeNull();
    expect(auditFingerprint(s, [good, bad])).toBe(auditFingerprint(s, [good, bad]));
    expect(auditFingerprint(s, [good])).not.toBe(auditFingerprint(s, [good, bad]));
  });

  it("samples the home page, the money pages and an even spread of the rest, stable from night to night", () => {
    const urls = [...Array(100)].map((_, i) => `https://roamgem.com/p${i}`);
    const pick = samplePages(["https://roamgem.com/plan", ...urls], { home: "https://roamgem.com/", moneyPaths: ["/plan"], max: 10 });
    expect(pick).toHaveLength(10);
    expect(pick.slice(0, 2)).toEqual(["https://roamgem.com/", "https://roamgem.com/plan"]);
    expect(pick).toContain("https://roamgem.com/p0");
    expect(pick).toContain("https://roamgem.com/p87");
    expect(samplePages(["https://roamgem.com/plan", ...urls], { home: "https://roamgem.com/", moneyPaths: ["/plan"], max: 10 })).toEqual(pick);
    // ?lang= copies of the same page are left out of the sample
    expect(samplePages(["https://roamgem.com/a", "https://roamgem.com/a?lang=nl"], { home: "https://roamgem.com/", moneyPaths: [], max: 10 })).toEqual(["https://roamgem.com/", "https://roamgem.com/a"]);
  });
});

// ---------- the guarded fetch, with a fake network ----------

type Route = { status: number; body?: string; headers?: Record<string, string> };
function fakeFetch(routes: Record<string, Route>, seen: string[] = []) {
  return (async (input: string | URL, init?: RequestInit) => {
    const u = String(input);
    seen.push(`${init?.method ?? "GET"} ${u}`);
    expect(init?.redirect).toBe("manual");
    const r = routes[u];
    if (!r) return new Response("nope", { status: 404 });
    return new Response(r.body ?? "", { status: r.status, headers: r.headers });
  }) as unknown as typeof fetch;
}

describe("guarded fetch", () => {
  it("never leaves the host: refuses another host up front and stops at a redirect away", async () => {
    const seen: string[] = [];
    const f = fakeFetch({ "https://roamgem.com/a": { status: 301, headers: { location: "https://evil.io/x" } } }, seen);
    expect(await guardedFetch("https://evil.io/", { host: "roamgem.com", fetchFn: f })).toMatchObject({ ok: false, error: "andere host" });
    const r = await guardedFetch("https://roamgem.com/a", { host: "roamgem.com", fetchFn: f });
    expect(r).toMatchObject({ ok: false, status: 301, offHost: "https://evil.io/x" });
    expect(seen).toEqual(["GET https://roamgem.com/a"]);
  });

  it("follows same-host redirects (max 3) and caps the bytes", async () => {
    const f = fakeFetch({
      "https://roamgem.com/a": { status: 301, headers: { location: "/b" } },
      "https://roamgem.com/b": { status: 200, body: "x".repeat(5000) },
      "https://roamgem.com/l1": { status: 302, headers: { location: "/l2" } }, "https://roamgem.com/l2": { status: 302, headers: { location: "/l3" } },
      "https://roamgem.com/l3": { status: 302, headers: { location: "/l4" } }, "https://roamgem.com/l4": { status: 302, headers: { location: "/l5" } },
    });
    const r = await guardedFetch("https://roamgem.com/a", { host: "roamgem.com", fetchFn: f, maxBytes: 1000 });
    expect(r).toMatchObject({ ok: true, status: 200, finalUrl: "https://roamgem.com/b", redirects: 1, truncated: true });
    expect(r.body.length).toBe(1000);
    expect(await guardedFetch("https://roamgem.com/l1", { host: "roamgem.com", fetchFn: f })).toMatchObject({ ok: false, error: "te veel doorverwijzingen" });
  });

  it("turns a timeout or network error into a result, never a throw", async () => {
    const slow = (async (_u: string, init?: RequestInit) => new Promise((_res, rej) => init?.signal?.addEventListener("abort", () => rej(new Error("aborted"))))) as unknown as typeof fetch;
    expect(await guardedFetch("https://roamgem.com/", { host: "roamgem.com", fetchFn: slow, timeoutMs: 20 })).toMatchObject({ ok: false, status: 0 });
  });
});

describe("crawl", () => {
  it("reads robots and the sitemap, audits a capped sample and checks internal links for broken ones, all on one host", async () => {
    const page = (links: string) => GOOD.replace('<a href="/plan">Plan your trip</a>', links);
    const seen: string[] = [];
    const f = fakeFetch({
      "https://roamgem.com/robots.txt": { status: 200, body: "User-agent: *\nSitemap: https://roamgem.com/sitemap.xml" },
      "https://roamgem.com/sitemap.xml": { status: 200, body: `<urlset>${["/", "/plan", "/costs", "/costs/a", "/costs/b"].map((p) => `<url><loc>https://roamgem.com${p}</loc></url>`).join("")}<url><loc>https://evil.io/x</loc></url></urlset>` },
      "https://roamgem.com/": { status: 200, body: page('<a href="/plan">Plan</a><a href="/dead">dead</a><a href="https://evil.io/y">x</a>') },
      "https://roamgem.com/plan": { status: 200, body: GOOD },
      "https://roamgem.com/costs": { status: 200, body: GOOD },
      "https://roamgem.com/costs/a": { status: 200, body: SPA },
      "https://roamgem.com/costs/b": { status: 200, body: GOOD },
      "https://roamgem.com/costs/france": { status: 200, body: GOOD },
    }, seen);
    const r = await crawlSite({ kind: "website", url: "https://roamgem.com", moneyPaths: ["/plan"] }, { fetchFn: f, maxPages: 4, maxLinkChecks: 10 });
    expect(r.sitemapPages).toBe(5);
    expect(r.pages.map((p) => p.url)).toEqual(["https://roamgem.com/", "https://roamgem.com/plan", "https://roamgem.com/costs", "https://roamgem.com/costs/a"]);
    expect(r.broken).toEqual([{ url: "https://roamgem.com/dead", status: 404, from: "https://roamgem.com/" }]);
    expect(seen.every((s) => s.includes("https://roamgem.com/"))).toBe(true);
    expect(r.siteIssues).toEqual([]);
  });

  it("without a sitemap it follows internal links from the home page (query variants and noindex pages left out) and says the sitemap is missing", async () => {
    const f = fakeFetch({
      "https://crashexplainer.com/": { status: 200, body: `<html lang="en"><head><title>Crash Explainer · Illustrative accident animations</title></head><body><h1>x</h1><a href="/terms">t</a><a href="#order">o</a><a href="/?package=pack3#order">p</a><a href="/privacy">p</a></body></html>` },
      "https://crashexplainer.com/terms": { status: 200, body: GOOD },
      "https://crashexplainer.com/privacy": { status: 200, body: `<html><head><meta name="robots" content="noindex"></head><body></body></html>` },
    });
    const r = await crawlSite({ kind: "website", url: "https://crashexplainer.com", moneyPaths: ["#order"] }, { fetchFn: f, maxPages: 5 });
    expect(r.pages.map((p) => p.url)).toEqual(["https://crashexplainer.com/", "https://crashexplainer.com/terms"]);
    expect(r.siteIssues.map((i) => i.code)).toEqual(["robots-missing", "sitemap-missing"]);
    expect(r.sitemapPages).toBeNull();
  });
});

// 30 Dec: a page that exists in one language (plotflight.com/pricing) was reported as "no hreflang" on every audit.
describe("which pages need hreflang", () => {
  const S = "https://plotflight.com";
  it("a page per language: only the pages named as a translation, and the home page", () => {
    const need = needsHreflang([{ url: `${S}/`, alternates: [`${S}/`, `${S}/nl`] }, { url: `${S}/nl`, alternates: [] }, { url: `${S}/pricing`, alternates: [] }], `${S}/`);
    expect(need(`${S}/nl/`)).toBe(true);
    expect(need(`${S}/`)).toBe(true);
    expect(need(`${S}/pricing`)).toBe(false);
  });
  it("languages on one address (?lang=): every page; a site in one language: none", () => {
    const need = needsHreflang([{ url: "https://roamgem.com/costs", alternates: ["https://roamgem.com/costs?lang=en", "https://roamgem.com/costs?lang=nl"] }], "https://roamgem.com/");
    expect(need("https://roamgem.com/pricing")).toBe(true);
    expect(needsHreflang([{ url: `${S}/`, alternates: [] }], `${S}/`)(`${S}/`)).toBe(false);
  });
});
