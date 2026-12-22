// Product failure exhibits (Jarne, 21 Dec: idea "Failure Exhibit Boards" built inside Crash Explainer, on the same
// site, for product-liability DEFENSE counsel). The page /product-failure-exhibits stays hidden (404, out of the
// sitemap) until the setting `page` is on; the outreach to defense firms is prepared but off.
import { readFile } from "node:fs/promises";
import { existsSync, statSync } from "node:fs";
import type { AddressInfo } from "node:net";
import express from "express";
import { describe, expect, it, vi } from "vitest";
import { crashHost } from "../src/crashHost.js";
import { inlineScriptHashes, SITE_DIR } from "../src/lib/crashSite.js";
import { extractPage } from "../src/lib/siteAudit.js";
import {
  draftPfEmails, gatherPfLeads, looksLikePfDefense, PF_DRAFT_SYSTEM, PF_PATH, PF_SAMPLE, pfFaq, pfOutreachGate, pfSettings,
  productFailureHost, renderPfPage,
} from "../src/lib/productFailure.js";
import { productFailureRoutes } from "../src/productFailureRoutes.js";

const template = () => readFile("src/crashExplainer/product-failure-exhibits.html", "utf8");
const on = pfSettings({ page: true });
const ldOf = (html: string) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]) as Record<string, unknown>);
const graphOf = (html: string) => ldOf(html).flatMap((x) => (x["@graph"] as Record<string, unknown>[] | undefined) ?? [x]);
const textOf = (html: string) => html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("product failure settings", () => {
  it("are off by default, with a price range in bounds", () => {
    const s = pfSettings(null);
    expect(s.page).toBe(false);
    expect(s.outreach).toBe(false);
    expect(s.priceFromUsd).toBe(2900);
    expect(s.priceToUsd).toBe(5900);
    expect(pfSettings({ page: "yes", outreach: 1 }).page).toBe(false);
    expect(pfSettings({ priceFromUsd: 50, priceToUsd: 10 }).priceFromUsd).toBe(2900);   // nonsense falls back
    expect(pfSettings({ priceFromUsd: 4000, priceToUsd: 3000 }).priceToUsd).toBe(5900); // "to" never below "from"
    expect(pfSettings({ dailyLimit: 500 }).dailyLimit).toBe(10);
  });
});

describe("the product failure exhibits page", () => {
  const page = async (root?: string) => renderPfPage(await template(), on, { assets: "/a/1", root });

  it("is filled in, with a title for the buyer's search, canonical, og and lengths in range", async () => {
    const html = await page();
    expect(html).not.toMatch(/\{\{/);
    const f = extractPage(html, `https://crashexplainer.com${PF_PATH}`);
    expect(PF_PATH).toBe("/product-failure-exhibits");
    expect(f.h1Count).toBe(1);
    expect(f.h1).toMatch(/product failure exhibits/i);
    expect(f.title).toMatch(/product liability/i);
    expect(f.title!.length).toBeGreaterThanOrEqual(20);
    expect(f.title!.length).toBeLessThanOrEqual(65);
    expect(f.description!.length).toBeGreaterThanOrEqual(70);
    expect(f.description!.length).toBeLessThanOrEqual(160);
    expect(f.canonical).toBe(`https://crashexplainer.com${PF_PATH}`);
    expect(f.lang).toBe("en");
    expect(f.viewport).toBe(true);
    expect(f.og).toBe(true);
    expect(f.words).toBeGreaterThan(700);
  });

  it("is written for defense counsel at manufacturers, and says what it is and is not", async () => {
    const t = textOf(await page());
    expect(t).toMatch(/product-liability defense/i);
    expect(t).toMatch(/manufacturer/i);
    expect(t).toMatch(/not an (expert )?engineering opinion/i);
    expect(t).toMatch(/not a failure analysis/i);
    expect(t).toMatch(/your expert/i);
    expect(t).toMatch(/only (from )?the (engineering )?files/i);
    expect(t).toMatch(/Illustrative/);
    expect(t).toMatch(/deleted 30 days after delivery/);
    expect(t).toMatch(/never sent to an AI model/);
    expect(t).toMatch(/protective order/i);
    expect(t).toMatch(/not a law firm/i);
  });

  it("shows the price as a range from the settings, with the published prices it is set against", async () => {
    const html = await page();
    expect(html).toContain("$2,900");
    expect(html).toContain("$5,900");
    expect(html).toContain('href="https://forensic-media.com/"');
    expect(html).toContain('href="https://framesixty.com/how-much-does-3d-animation-cost/"');
    expect(textOf(html)).toMatch(/\$50.{1,3}\$100 per second/);
    const other = renderPfPage(await template(), pfSettings({ page: true, priceFromUsd: 3500, priceToUsd: 7500 }), { assets: "/a/1" });
    expect(other).toContain("$3,500");
    expect(other).toContain("$7,500");
    expect(other).not.toContain("$2,900");
  });

  it("shows the sample board and fly-through, each marked as a fictional product", async () => {
    const html = await page();
    expect(html).toContain(`src="/a/1/media/${PF_SAMPLE.board}"`);
    expect(html).toContain(`src="/a/1/media/${PF_SAMPLE.video}"`);
    expect(html).toContain(`poster="/a/1/media/${PF_SAMPLE.poster}"`);
    expect(textOf(html)).toMatch(/Sample\s*[—-]\s*fictional product/i);
    for (const f of Object.values(PF_SAMPLE)) {
      const file = `${SITE_DIR}/media/${f}`;
      expect(existsSync(file), f).toBe(true);
      expect(statSync(file).size, f).toBeGreaterThan(5_000);
      expect(statSync(file).size, f).toBeLessThan(2_500_000);
    }
  });

  it("makes no unproven claim: no clients, results, testimonials, statistics or promises about court", async () => {
    const html = await page();
    const t = textOf(html);
    expect(t).not.toMatch(/\d+\s?(%|percent)/i);
    expect(html).not.toMatch(/testimonial|★|what our clients say|case results?|trusted by|our clients include|verdicts? won|win(s|ning)? (more|your)/i);
    expect(html).not.toMatch(/forensic(ally)? accurate|court[- ]certified|guaranteed? (to win|admissib\w*)|expert witness services|we testify/i);
    expect(html).not.toMatch(/years of experience|hundreds of|thousands of (cases|clients|firms)/i);
  });

  it("has BreadcrumbList, Service with the price range, and FAQPage matching the visible questions; no inline script", async () => {
    const html = await page();
    const graph = graphOf(html);
    expect(graph.map((g) => g["@type"]).sort()).toEqual(["BreadcrumbList", "FAQPage", "Service"]);
    const crumbs = graph.find((g) => g["@type"] === "BreadcrumbList") as { itemListElement: { item: string }[] };
    expect(crumbs.itemListElement.map((i) => i.item)).toEqual(["https://crashexplainer.com/", `https://crashexplainer.com${PF_PATH}`]);
    const service = graph.find((g) => g["@type"] === "Service") as { offers: { "@type": string; lowPrice: string; highPrice: string; priceCurrency: string } };
    expect(service.offers).toMatchObject({ "@type": "AggregateOffer", lowPrice: "2900.00", highPrice: "5900.00", priceCurrency: "USD" });
    const faq = graph.find((g) => g["@type"] === "FAQPage") as { mainEntity: { name: string }[] };
    expect(faq.mainEntity.map((q) => q.name)).toEqual(pfFaq(on).map((q) => q.q));
    for (const q of pfFaq(on)) expect(html).toContain(`<summary>${q.q.replace(/'/g, "&#39;").replace(/"/g, "&quot;")}</summary>`);
    expect(inlineScriptHashes(html)).toHaveLength(0);
  });

  it("posts its quote form to its own path, on the host it was opened on", async () => {
    expect(await page()).toContain(`action="${PF_PATH}/quote"`);
    const long = await page("/crash-explainer");
    expect(long).toContain(`action="/crash-explainer${PF_PATH}/quote"`);
    expect(long).toContain('href="/crash-explainer"');
  });
});

describe("hidden behind the setting", () => {
  async function serve(page: boolean, notify = vi.fn(async () => undefined), save = vi.fn(async () => undefined)) {
    const s = pfSettings({ page });
    const app = express();
    const load = async () => s;
    app.use(productFailureHost(["crashexplainer.com"], load));
    app.use(crashHost(["crashexplainer.com"]));
    productFailureRoutes(app, (_q, res) => { res.status(401).end(); }, { load, notify, saveQuote: save, quotesPerHour: 100 });
    app.get("/crash-explainer", (_q, r) => { r.send("home"); });
    const server = app.listen(0);
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const get = (p: string, host = "crashexplainer.com") => fetch(base + p, { headers: { "x-forwarded-host": host } });
    const post = (p: string, body: Record<string, string>) => fetch(base + p, { method: "POST", headers: { "x-forwarded-host": "crashexplainer.com", "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(body).toString(), redirect: "manual" });
    return { server, get, post, notify, save };
  }

  it("serves 404 and leaves the sitemap alone while off, on the domain and on the Brain's own host", async () => {
    const { server, get, post, notify } = await serve(false);
    try {
      expect((await get(PF_PATH)).status).toBe(404);
      expect((await get(`/crash-explainer${PF_PATH}`, "brain.example.test")).status).toBe(404);
      expect((await post(`${PF_PATH}/quote`, { firmName: "Firm", email: "a@firm.test", matter: "A product case with a failed bracket, please quote." })).status).toBe(404);
      expect(notify).not.toHaveBeenCalled();
      const map = await (await get("/sitemap.xml")).text();
      expect(map).not.toContain(PF_PATH);
      expect(map).toContain("<loc>https://crashexplainer.com/</loc>");
    } finally { server.close(); }
  });

  it("serves the page and lists it in the sitemap once on", async () => {
    const { server, get } = await serve(true);
    try {
      const r = await get(PF_PATH);
      expect(r.status).toBe(200);
      expect(r.headers.get("content-security-policy")).toContain("default-src 'self'");
      const html = await r.text();
      expect(html).toContain("<h1>");
      expect((await get(`${PF_PATH}/`)).status).toBe(200);
      const map = await (await get("/sitemap.xml")).text();
      expect(map).toContain(`<loc>https://crashexplainer.com${PF_PATH}</loc>`);
      expect(map).toContain("<loc>https://crashexplainer.com/</loc>");
    } finally { server.close(); }
  });

  it("takes a quote request once on: checked, saved, one message to Jarne; a bot's honeypot is ignored", async () => {
    const { server, post, notify, save } = await serve(true);
    try {
      const bad = await post(`${PF_PATH}/quote`, { firmName: "", email: "nope", matter: "x" });
      expect(bad.status).toBe(400);
      const ok = await post(`${PF_PATH}/quote`, { firmName: "Example Defense LLP", email: "Intake@Example-Defense.test", matter: "Fatigue failure of a ladder hinge; our expert's report is done, mediation in March.", deadline: "2027-03-01" });
      expect(ok.status).toBe(200);
      expect(await ok.text()).toMatch(/Thank you/);
      expect(save).toHaveBeenCalledTimes(1);
      expect((save.mock.calls[0] as unknown as [Record<string, string>])[0]).toMatchObject({ firmName: "Example Defense LLP", email: "intake@example-defense.test" });
      expect(notify).toHaveBeenCalledTimes(1);
      const bot = await post(`${PF_PATH}/quote`, { firmName: "Bot", email: "bot@bot.test", matter: "Lots of words here to pass the length check.", website: "spam" });
      expect(bot.status).toBe(200);
      expect(save).toHaveBeenCalledTimes(1);
    } finally { server.close(); }
  });
});

describe("outreach to product-liability defense firms (prepared, off)", () => {
  it("is off by default and stays within the mailbox warm-up", () => {
    expect(pfOutreachGate(pfSettings(null), { dryRun: false, crashSending: true }).ok).toBe(false);
    expect(pfOutreachGate(pfSettings(null), { dryRun: false, crashSending: true }).reasons).toContain("outreach is off");
    expect(pfOutreachGate(pfSettings({ outreach: true }), { dryRun: false, crashSending: true }).reasons).toContain("the page is not public");
    expect(pfOutreachGate(pfSettings({ outreach: true, page: true }), { dryRun: true, crashSending: true }).reasons).toContain("DRY_RUN");
    expect(pfOutreachGate(pfSettings({ outreach: true, page: true }), { dryRun: false, crashSending: false }).reasons).toContain("Crash Explainer sending is off");
    expect(pfOutreachGate(pfSettings({ outreach: true, page: true }), { dryRun: false, crashSending: true }).ok).toBe(true);
  });

  it("recognises defense firms, not plaintiff firms", () => {
    expect(looksLikePfDefense("Our product liability defense team represents manufacturers in design-defect litigation.")).toBe(true);
    expect(looksLikePfDefense("We defend product manufacturers and distributors in product liability cases nationwide.")).toBe(true);
    expect(looksLikePfDefense("Injured by a defective product? Our product liability lawyers fight for victims. No fee unless we win.")).toBe(false);
    expect(looksLikePfDefense("Criminal defense and DUI attorneys.")).toBe(false);
  });

  it("drafts only from facts on the page, with no claims and no links", () => {
    for (const rule of [/fictional/i, /not an engineering opinion/i, /NO links/, /exactly one question mark/i, /Never: results/i]) expect(PF_DRAFT_SYSTEM).toMatch(rule);
    expect(PF_DRAFT_SYSTEM).toContain("$2,900");
  });

  it("does nothing while off: no fetch, no model call", async () => {
    const fetchText = vi.fn();
    const ask = vi.fn();
    expect(await gatherPfLeads({ sites: ["https://example-defense.test"], deps: { fetchText, sleep: async () => undefined }, load: async () => pfSettings(null) })).toMatchObject({ added: 0, off: true });
    expect(await draftPfEmails({ ask, load: async () => pfSettings(null) })).toMatchObject({ drafted: 0, off: true });
    expect(fetchText).not.toHaveBeenCalled();
    expect(ask).not.toHaveBeenCalled();
  });
});

// Jarne, 22 Dec: "vanaf nu elke dag mails sturen naar potentiële klanten, zowel voor Crash Explainer als voor de product
// failure exhibits; ik weet niet hoe je het verdeelt". Product failure takes at most its dailyLimit INSIDE the shared
// warm-up total, never more than half of it; injury mails get the rest, and all of it while PF has nothing approved.
describe("product failure: split of the shared daily budget", async () => {
  const { splitDailyBudget } = await import("../src/lib/productFailure.js");
  it("gives product failure at most its daily limit, counted inside the total", () => {
    expect(splitDailyBudget({ total: 40, dailyLimit: 5, pfOn: true, pfSentToday: 0, pfReady: 12 })).toEqual({ pf: 5, injury: 35 });
  });
  it("gives injury mails the whole budget while product failure has nothing approved", () => {
    expect(splitDailyBudget({ total: 40, dailyLimit: 5, pfOn: true, pfSentToday: 0, pfReady: 0 })).toEqual({ pf: 0, injury: 40 });
    expect(splitDailyBudget({ total: 40, dailyLimit: 5, pfOn: true, pfSentToday: 0, pfReady: 2 })).toEqual({ pf: 2, injury: 38 });
  });
  it("counts what already left today, also after outreach was switched off", () => {
    expect(splitDailyBudget({ total: 40, dailyLimit: 5, pfOn: true, pfSentToday: 4, pfReady: 3 })).toEqual({ pf: 5, injury: 35 });
    expect(splitDailyBudget({ total: 40, dailyLimit: 5, pfOn: false, pfSentToday: 2, pfReady: 9 })).toEqual({ pf: 2, injury: 38 });
    expect(splitDailyBudget({ total: 40, dailyLimit: 0, pfOn: true, pfSentToday: 0, pfReady: 9 })).toEqual({ pf: 0, injury: 40 });
  });
  it("never takes more than half of a small total, and nothing on a day without budget", () => {
    expect(splitDailyBudget({ total: 6, dailyLimit: 5, pfOn: true, pfSentToday: 0, pfReady: 10 })).toEqual({ pf: 3, injury: 3 });
    expect(splitDailyBudget({ total: 0, dailyLimit: 5, pfOn: true, pfSentToday: 0, pfReady: 10 })).toEqual({ pf: 0, injury: 0 });
  });
});

describe("product failure: draft style check", async () => {
  const { pfStyleIssues } = await import("../src/lib/productFailure.js");
  const good = {
    subject: "Product failure exhibits",
    body: "Hi Example Defense team,\n\nWhen a failure analysis has to be followed by a mediator from text and photos, the point can get lost.\n\nWe make illustrative 3D exhibit boards and a short fly-through from your expert's files, $2,900 to $5,900 per set. It is not an engineering opinion.\n\nShould I send our sample for a fictional bracket?",
  };
  it("passes a draft that keeps to the brief", () => {
    expect(pfStyleIssues(good)).toEqual([]);
  });
  it("flags links, a second question, banned words, a long subject and a missing honest limit", () => {
    expect(pfStyleIssues({ ...good, body: `${good.body}\nSee www.crashexplainer.com` })).toContain("contains a link");
    expect(pfStyleIssues({ ...good, body: good.body.replace("lost.", "lost?") })).toContain("not exactly one question");
    expect(pfStyleIssues({ ...good, body: good.body.replace("3D", "court-ready 3D") })).toContain("forbidden word");
    expect(pfStyleIssues({ ...good, subject: "Exhibits for your next big product liability trial" })).toContain("subject too long");
    expect(pfStyleIssues({ ...good, body: good.body.replace("illustrative ", "").replace(" It is not an engineering opinion.", "") })).toContain("does not say it is illustrative");
  });
  it("flags one block of text and a web address as the firm name (22 Dec: 'Hi burtonkelley.com team, When ...')", () => {
    expect(pfStyleIssues({ ...good, body: good.body.replace(/\n\n/g, " ") })).toContain("no paragraphs");
    expect(pfStyleIssues({ ...good, body: good.body.replace("Example Defense", "eckertseamans.com") })).toContain("greets a web address");
  });
});

describe("firm names for product failure leads", async () => {
  const { firmNameFromHtml } = await import("../src/lib/productFailure.js");
  it("takes the site's own name: og:site_name, then the JSON-LD organisation, then the title's firm part", () => {
    expect(firmNameFromHtml(`<meta property="og:site_name" content="Lynberg &amp; Watkins"><title>Contact - Lynberg &amp; Watkins</title>`, "lynberg.com")).toBe("Lynberg & Watkins");
    expect(firmNameFromHtml(`<script type="application/ld+json">{"@type":"LegalService","name":"MehaffyWeber PC"}</script>`, "mehaffyweber.com")).toBe("MehaffyWeber PC");
    expect(firmNameFromHtml(`<title>Product Liability Defense | Burton Kelley, PLLC</title>`, "burtonkelley.com")).toBe("Burton Kelley, PLLC");
    expect(firmNameFromHtml(`<title>Products Liability</title>`, "eckertseamans.com")).toBeNull();
  });
});

// 22 Dec: PF leads from OpenStreetMap read at most one extra page, the firm's own product-liability practice page.
describe("the linked product liability practice page", async () => {
  const { pfPracticeLink, looksLikePlaintiff } = await import("../src/lib/productFailure.js");
  it("finds the firm's own practice link by its text or URL, never another site, a file or a mailto", () => {
    expect(pfPracticeLink(`<a href="/practices/products">Product Liability</a>`, "https://www.firm.test/")).toBe("https://www.firm.test/practices/products");
    expect(pfPracticeLink(`<a href="https://firm.test/product-liability-defense/?x=1#top">Our work</a>`, "https://firm.test/")).toBe("https://firm.test/product-liability-defense/");
    expect(pfPracticeLink(`<a href="https://other.test/product-liability">Product liability</a>`, "https://firm.test/")).toBeNull();
    expect(pfPracticeLink(`<a href="/files/product-liability.pdf">Product liability</a><a href="mailto:product-liability@firm.test">x</a>`, "https://firm.test/")).toBeNull();
    expect(pfPracticeLink(`<a href="/products">Products</a><a href="/liability">General liability</a>`, "https://firm.test/")).toBeNull();
  });
  it("knows plaintiff wording", () => {
    expect(looksLikePlaintiff("Injured by a defective product? Free case evaluation.")).toBe(true);
    expect(looksLikePlaintiff("We defend manufacturers in product liability cases.")).toBe(false);
  });
});
