// Crash Explainer SEO proposals Jarne approved on 16 Dec (mkt-crash-explainer~71a3d9cb, ~74704c8f): the home page's
// short title, and the new page /demonstrative-evidence-accident-animation for US injury firms, in the sitemap and
// linked from the home page. Pure: templates and the host middleware, no database.
import { readFile } from "node:fs/promises";
import express from "express";
import { describe, expect, it } from "vitest";
import { crashHost, crashSitemap, PAGE_CHANGED, SITEMAP_PATHS } from "../src/crashHost.js";
import { crashSettings, DELIVERY_HOURS, GUIDE_PATH, guideFaq, PROCESS_PATH, processFaq, renderGuidePage, renderOfferPage, renderProcessPage, renderTruckPage, TRUCK_PATH, MOTO_PATH, motoFaq, renderMotoPage, truckFaq, usd } from "../src/lib/crashExplainer.js";
import { inlineScriptHashes } from "../src/lib/crashSite.js";
import { extractPage } from "../src/lib/siteAudit.js";

const settings = crashSettings({
  postalAddress: "1 Main St, Austin, TX 78701",
  demos: [{ title: "Demo 1 · Left-turn failure to yield (T-bone)", url: "https://videos.example.test/left.mp4" }, { title: "Demo 2 · Rear-end at a red light", url: "https://videos.example.test/rear.mp4" }],
});
const offer = () => readFile("src/crashExplainer/offer.html", "utf8");
const guide = () => readFile("src/crashExplainer/demonstrative.html", "utf8");
const process_ = () => readFile("src/crashExplainer/how-it-works.html", "utf8");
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

// Proposal mkt-crash-explainer~cf17b8cf (Jarne approved 21 Dec): the process page /how-it-works, for the search
// "accident recreation video for attorneys". Only what the offer page and the terms already say; no statistics.
describe("the how-it-works page (proposal mkt-crash-explainer~cf17b8cf)", () => {
  const page = async (root?: string) => renderProcessPage(await process_(), settings, { assets: "/a/1", root });

  it("is filled in, with the approved h1, a title for the search query, canonical, og and lengths in range", async () => {
    const html = await page();
    expect(html).not.toMatch(/\{\{/);
    const f = extractPage(html, `https://crashexplainer.com${PROCESS_PATH}`);
    expect(PROCESS_PATH).toBe("/how-it-works");
    expect(f.h1Count).toBe(1);
    expect(f.h1).toBe("How an illustrative crash animation is made");
    expect(f.title).toMatch(/accident recreation video for attorneys/i);
    expect(f.title!.length).toBeGreaterThanOrEqual(20);
    expect(f.title!.length).toBeLessThanOrEqual(65);
    expect(f.description!.length).toBeGreaterThanOrEqual(70);
    expect(f.description!.length).toBeLessThanOrEqual(160);
    expect(f.canonical).toBe(`https://crashexplainer.com${PROCESS_PATH}`);
    expect(f.lang).toBe("en");
    expect(f.viewport).toBe(true);
    expect(f.og).toBe(true);
    expect(f.words).toBeGreaterThan(600);
    const hero = html.slice(html.indexOf("<body"), html.indexOf("<section"));
    expect(hero).toContain("Illustrative animation");
  });

  it("follows the approved outline: what the firm sends, what we build, what it shows and does not, delivery, order", async () => {
    const html = await page();
    const h2 = [...html.matchAll(/<h2>([^<]+)<\/h2>/g)].map((m) => m[1]);
    const at = (re: RegExp) => h2.findIndex((h) => re.test(h));
    const order = [at(/your firm sends/i), at(/what we build/i), at(/shows.*does not/i), at(/delivery/i), at(/order/i)];
    expect(order.every((i) => i >= 0), h2.join(" | ")).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(html).toContain("Illustrative animation - not to scale");
    expect(html).toMatch(/not an expert reconstruction/i);
    expect(html).toMatch(/police report/i);
    expect(html).toContain('href="/#order"');
    expect(html).toContain('href="#demos"');
    expect(html).toContain('src="https://videos.example.test/left.mp4"');
  });

  it("states delivery, price, preview and deletion exactly as the offer page and the terms do", async () => {
    const html = await page();
    for (const p of settings.packages) expect(html).toContain(`<p class="pack-price">${usd(p.priceUsdCents)}</p>`);
    expect(html).toContain('href="/?package=single#order"');
    expect(html).toContain(`within ${DELIVERY_HOURS} hours of payment`);
    expect(html).toMatch(/free preview/i);
    expect(html).toMatch(/within 24 hours/);
    expect(html).toMatch(/first order/i);
    expect(html).toMatch(/deleted 30 days after delivery/);
    expect(html).toMatch(/One round of fact corrections/i);
    const offerHtml = renderOfferPage(await offer(), settings, { assets: "/a/1" });
    for (const same of ["deleted 30 days after delivery", "never sent to an AI model", "within 24 hours", "up to three vehicles"]) {
      expect(offerHtml, same).toContain(same);
      expect(html, same).toContain(same);
    }
    // under /crash-explainer (the Brain's own host) the links stay on that path
    const long = await page("/crash-explainer");
    expect(long).toContain('href="/crash-explainer?package=single#order"');
    expect(long).toContain(`href="/crash-explainer${GUIDE_PATH}"`);
    expect(long).not.toContain('href="/?package');
  });

  it("makes no unproven claim: no statistics, results, testimonials or promises about court", async () => {
    const html = await page();
    const text = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ");
    expect(text).not.toMatch(/\d+\s?(%|percent)/i);          // the dropped "66 percent" and anything like it
    expect(html).not.toMatch(/forensic(ally)? accurate|exact reconstruction|expert (witness|testimony)|court[- ]certified|guaranteed? (to win|admissib\w*|settlement)/i);
    expect(html).not.toMatch(/testimonial|★|what our clients say|case results?|win(s|ning)? (more|your)|higher settlements?/i);
    expect(html).toMatch(/not a law firm/i);
  });

  it("has BreadcrumbList, Service with the offers, and FAQPage matching the visible questions; no inline script", async () => {
    const html = await page();
    expect(typesOf(html).sort()).toEqual(["BreadcrumbList", "FAQPage", "Service"]);
    const graph = ldOf(html).flatMap((x) => (x["@graph"] as Record<string, unknown>[] | undefined) ?? [x]);
    const crumbs = graph.find((g) => g["@type"] === "BreadcrumbList") as { itemListElement: { item: string }[] };
    expect(crumbs.itemListElement.map((i) => i.item)).toEqual(["https://crashexplainer.com/", `https://crashexplainer.com${PROCESS_PATH}`]);
    const service = graph.find((g) => g["@type"] === "Service") as { offers: { price: string }[] };
    expect(service.offers.map((o) => o.price)).toEqual(settings.packages.map((p) => (p.priceUsdCents / 100).toFixed(2)));
    const faq = graph.find((g) => g["@type"] === "FAQPage") as { mainEntity: { name: string }[] };
    const questions = processFaq(settings).map((q) => q.q);
    expect(faq.mainEntity.map((q) => q.name)).toEqual(questions);
    for (const q of questions) expect(html).toContain(`<summary>${q.replace(/'/g, "&#39;").replace(/"/g, "&quot;")}</summary>`);
    // its own questions, not a copy of the guide's
    expect(questions.filter((q) => guideFaq(settings).some((g) => g.q === q))).toEqual([]);
    expect(inlineScriptHashes(html)).toHaveLength(0);
  });

  it("is linked from the home page and the guide, and links back to both", async () => {
    const html = await page();
    expect(html).toContain(`href="${GUIDE_PATH}"`);
    expect(html).toContain('href="/"');
    expect(renderOfferPage(await offer(), settings, { assets: "/a/1" })).toContain(`href="${PROCESS_PATH}"`);
    expect(renderGuidePage(await guide(), settings, { assets: "/a/1" })).toContain(`href="${PROCESS_PATH}"`);
    const longHome = renderOfferPage(await offer(), settings, { assets: "/a/1", root: "/crash-explainer" });
    expect(longHome).toContain(`href="/crash-explainer${PROCESS_PATH}"`);
    expect(renderGuidePage(await guide(), settings, { assets: "/a/1", root: "/crash-explainer" })).toContain(`href="/crash-explainer${PROCESS_PATH}"`);
  });

  it("is served at /how-it-works on crashexplainer.com and listed in the sitemap", async () => {
    const a = express();
    a.use(crashHost(["crashexplainer.com"]));
    a.get(`/crash-explainer${PROCESS_PATH}`, (_q, r) => { r.send("process"); });
    const server = a.listen(0);
    try {
      const get = async (p: string) => (await fetch(`http://127.0.0.1:${(server.address() as { port: number }).port}${p}`, { headers: { "x-forwarded-host": "crashexplainer.com" } })).text();
      expect(await get(PROCESS_PATH)).toBe("process");
      expect(await get(`${PROCESS_PATH}/`)).toBe("process");
      const map = await get("/sitemap.xml");
      expect(map).toContain(`<loc>https://crashexplainer.com${PROCESS_PATH}</loc>`);
      expect(map).toContain(`<loc>https://crashexplainer.com${GUIDE_PATH}</loc>`);
    } finally { server.close(); }
  });
});

describe("what the home page promises, and the sitemap's dates (proposals ~48d789f3, ~xlm407x2b2e, ~d1d19cf5)", () => {
  it("promises a draft within the terms' hours of payment, never a finished video in 72 hours", async () => {
    const html = renderOfferPage(await offer(), settings, { assets: "/a/1" });
    expect(html).toContain(`<li>You send the facts, then check a draft within ${DELIVERY_HOURS} hours of payment</li>`);
    expect(extractPage(html, "https://crashexplainer.com/").description).toContain(`first draft within ${DELIVERY_HOURS} hours of payment`);
    expect(html).not.toMatch(/delivered in \d+ hours/i);
    expect(await readFile("src/crashExplainer/terms.html", "utf8")).toContain(`draft within ${DELIVERY_HOURS} hours of payment`);
  });
  it("says who answers and how to ask something before ordering", async () => {
    const html = renderOfferPage(await offer(), settings, { assets: "/a/1" });
    expect(html).toContain("Who will I be dealing with?");
    expect(html.match(/mailto:jarne@crashexplainer\.com/g)?.length).toBe(2); // the question and the foot of the page
    // 1 Jan: Cloudflare turned each address into a link to /cdn-cgi/l/email-protection, a 404 without its script.
    expect(html.match(/<!--email_off--><a href="mailto:jarne@crashexplainer\.com">[^<]*<\/a><!--\/email_off-->/g)?.length).toBe(2);
  });
  it("gives every page in the sitemap the day its text changed, never a day in the future", () => {
    const pages = [...SITEMAP_PATHS, "/product-failure-exhibits"];
    const xml = crashSitemap("crashexplainer.com", pages);
    for (const p of pages) {
      expect(PAGE_CHANGED[p], p).toMatch(/^2026-\d\d-\d\d$|^20(2[7-9]|3\d)-\d\d-\d\d$/);
      expect(PAGE_CHANGED[p] <= new Date().toISOString().slice(0, 10), p).toBe(true);
      expect(xml).toContain(`<loc>https://crashexplainer.com${p}</loc><lastmod>${PAGE_CHANGED[p]}</lastmod>`);
    }
  });
});

// Proposal mkt-crash-explainer~68d1cebe (30 Dec): the page for truck cases, up together with the first truck demo.
describe("the truck page", () => {
  const tpl = () => readFile("src/crashExplainer/truck-accident-animation.html", "utf8");
  const truck = { title: "Demo 5 · Truck right turn, car alongside", url: "https://videos.example.test/truck.mp4", poster: "demo-truck-turn.webp" };
  const withTruck = { ...settings, demos: [...settings.demos, truck] };
  it("shows only the truck demo, and does not exist without one", async () => {
    expect(renderTruckPage(await tpl(), settings)).toBeNull();
    const html = renderTruckPage(await tpl(), withTruck, { assets: "/a/1" })!;
    expect(html).toContain(truck.url);
    expect(html).not.toContain("left.mp4");
    expect(html).not.toMatch(/\{\{/);
  });
  it("has a title, description and canonical in range, honest text, and links to order, guide and process", async () => {
    const html = renderTruckPage(await tpl(), withTruck, { assets: "/a/1" })!;
    const f = extractPage(html, `https://crashexplainer.com${TRUCK_PATH}`);
    expect(f.title!.length).toBeLessThanOrEqual(65);
    expect(f.description!.length).toBeLessThanOrEqual(160);
    expect(f.canonical).toBe(`https://crashexplainer.com${TRUCK_PATH}`);
    expect(f.words).toBeGreaterThan(400);
    const text = html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ");
    expect(text).not.toMatch(/\d+\s?(%|percent)|forensic(ally)? accurate|guarantee|testimonial/i);
    for (const h of ["/#order", GUIDE_PATH, PROCESS_PATH]) expect(html).toContain(`href="${h}"`);
    expect(inlineScriptHashes(html)).toHaveLength(0);
    expect(typesOf(html).sort()).toEqual(["BreadcrumbList", "FAQPage", "Service"]);
    expect(truckFaq(settings).filter((q) => [...guideFaq(settings), ...processFaq(settings)].some((g) => g.q === q.q))).toEqual([]);
  });
  it("is in the sitemap and linked from the other pages, also under /crash-explainer", async () => {
    expect(SITEMAP_PATHS).toContain(TRUCK_PATH);
    for (const h of [renderOfferPage(await offer(), settings), renderGuidePage(await guide(), settings), renderProcessPage(await process_(), settings)]) expect(h).toContain(`href="${TRUCK_PATH}"`);
    expect(renderOfferPage(await offer(), settings, { root: "/crash-explainer" })).toContain(`href="/crash-explainer${TRUCK_PATH}"`);
  });
});

// Proposal mkt-crash-explainer~97eec1e9 (2 Jan): the same for motorcycle cases.
describe("the motorcycle page", () => {
  const tpl = () => readFile("src/crashExplainer/motorcycle-accident-animation.html", "utf8");
  const moto = { title: "Demo 6 · Left turn across a motorcycle", url: "https://videos.example.test/moto.mp4", poster: "demo-motorcycle.webp" };
  const withMoto = { ...settings, demos: [...settings.demos, moto] };
  it("shows only the motorcycle demo, does not exist without one, and never shows a rider hurt", async () => {
    expect(renderMotoPage(await tpl(), settings)).toBeNull();
    const html = renderMotoPage(await tpl(), withMoto, { assets: "/a/1" })!;
    expect(html).toContain(moto.url); expect(html).not.toContain("left.mp4"); expect(html).not.toMatch(/\{\{/);
    expect(html).toContain("what happens to the rider is never shown");
  });
  it("has a title, description and canonical in range, honest text and its own questions", async () => {
    const html = renderMotoPage(await tpl(), withMoto, { assets: "/a/1" })!, f = extractPage(html, `https://crashexplainer.com${MOTO_PATH}`);
    expect(f.title!.length).toBeLessThanOrEqual(65); expect(f.description!.length).toBeLessThanOrEqual(160);
    expect(f.canonical).toBe(`https://crashexplainer.com${MOTO_PATH}`); expect(f.words).toBeGreaterThan(400);
    expect(html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ")).not.toMatch(/\d+\s?(%|percent)|forensic(ally)? accurate|guarantee|testimonial/i);
    for (const h of ["/#order", GUIDE_PATH, PROCESS_PATH, TRUCK_PATH]) expect(html).toContain(`href="${h}"`);
    expect(inlineScriptHashes(html)).toHaveLength(0); expect(typesOf(html).sort()).toEqual(["BreadcrumbList", "FAQPage", "Service"]);
    expect(motoFaq(settings).filter((q) => [...guideFaq(settings), ...processFaq(settings), ...truckFaq(settings)].some((g) => g.q === q.q))).toEqual([]);
  });
  it("is in the sitemap, and linked from the other pages once its demo is there", async () => {
    expect(SITEMAP_PATHS).toContain(MOTO_PATH);
    for (const [render, t] of [[renderOfferPage, await offer()], [renderGuidePage, await guide()], [renderProcessPage, await process_()]] as const) {
      expect(render(t, withMoto)).toContain(`href="${MOTO_PATH}"`); expect(render(t, settings)).not.toContain(MOTO_PATH); expect(render(t, settings)).not.toContain("{{");
    }
  });
});
