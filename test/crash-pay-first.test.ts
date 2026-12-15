// Crash Explainer, pay first (Jarne, 16 Dec: "de kantoren moeten direct betalen"): the payment link carries the order
// id, the copy no longer promises "nothing is charged", the terms got a new version, a free preview is offered for a
// first order, and every demo film shows a poster (never a black box before play).
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { crashSettings, DEFAULT_POSTER, demoFigures, firmKey, packageCards, payOrigins, payUrl, renderLegalPage, renderOfferPage, TERMS_VERSION } from "../src/lib/crashExplainer.js";
import { siteCsp } from "../src/lib/crashSite.js";

const demos = [
  { title: "Demo 1 · Left-turn failure to yield", url: "https://v.example.test/1.mp4", poster: "demo-left-turn.webp" },
  { title: "Demo 2 · Rear-end at a red light", url: "https://v.example.test/2.mp4", poster: "demo-rear-end.webp" },
  { title: "Demo 3 · Highway lane-change sideswipe", url: "https://v.example.test/3.mp4", poster: "demo-sideswipe.webp" },
  { title: "Demo 4 · Rolling through a stop sign", url: "https://v.example.test/4.mp4" },     // no poster: found by title
];
const s = crashSettings({ paymentLinkSingle: "https://buy.stripe.com/single", paymentLinkPack3: "https://pay.example.test/p3", demos });
const pages = async () => ({
  offer: renderOfferPage(await readFile("src/crashExplainer/offer.html", "utf8"), s, { assets: "/crash-explainer/assets/v1" }),
  classic: renderOfferPage(await readFile("src/crashExplainer/classic.html", "utf8"), s, { assets: "/crash-explainer/assets/v1" }),
});

describe("the payment link of an order", () => {
  it("carries the order id as client_reference_id and the firm's address", () => {
    expect(payUrl("https://buy.stripe.com/abc", "cmorder123", "intake@smith.law")).toBe("https://buy.stripe.com/abc?client_reference_id=cmorder123&prefilled_email=intake%40smith.law");
    expect(payUrl("https://buy.stripe.com/abc?locale=en", "o1", "")).toBe("https://buy.stripe.com/abc?locale=en&client_reference_id=o1");
  });
  it("none without a link, or with a link that is not https", () => {
    expect(payUrl("", "o1", "a@b.c")).toBeNull();
    expect(payUrl("http://buy.stripe.com/abc", "o1", "a@b.c")).toBeNull();
  });
  it("the page's form may be redirected to the payment links' origins (form-action)", () => {
    expect(payOrigins(s)).toEqual(["https://buy.stripe.com", "https://pay.example.test"]);
    expect(siteCsp("<p></p>", payOrigins(s))).toContain("form-action 'self' https://buy.stripe.com https://pay.example.test");
    expect(siteCsp("<p></p>")).toContain("form-action 'self';");
  });
});

describe("the free preview is for a firm's first order", () => {
  it("a firm is its domain; at a free mail provider it is the whole address", () => {
    expect(firmKey("Intake@SmithLaw.com")).toEqual({ domain: "smithlaw.com" });
    expect(firmKey("jane.doe@gmail.com")).toEqual({ email: "jane.doe@gmail.com" });
  });
});

describe("the copy says: pay when you order", () => {
  it("cards go to the form, which leads to payment", () => {
    const html = packageCards(s);
    for (const id of ["single", "pack3", "pack5"]) expect(html).toContain(`href="?package=${id}#order" data-pick="${id}" data-form="1">Order now</a>`);
    expect(html).not.toContain("buy.stripe.com");
  });
  it("no page promises that nothing is charged or that payment waits for a scope approval", async () => {
    const { offer, classic } = await pages();
    const terms = renderLegalPage(await readFile("src/crashExplainer/terms.html", "utf8"), s);
    for (const [name, html] of Object.entries({ offer, classic, terms })) {
      expect(html, name).not.toMatch(/nothing is charged/i);
      expect(html, name).not.toMatch(/approve the scope|scope approval|pay only after/i);
      expect(html, name).not.toMatch(/\{\{/);
    }
    for (const html of [offer, classic]) {
      expect(html).toContain("you pay by card on a secure Stripe page");
      expect(html).toContain(">Continue to payment</button>");
      expect(html).toContain('name="wantPreview"');
      expect(html).toContain("Send me a free preview first (first order only)");
      expect(html).toContain("<summary>Can I see a preview from my own case first?</summary>");
      expect(html).toContain("or you cancel before we send the first draft, you get your money back in full");
      expect(html).toContain("Within 72 hours of payment you get a draft to check");
    }
  });
  it("the terms say it too, under a new version", async () => {
    expect(TERMS_VERSION).not.toBe("2026-12-15");
    expect(TERMS_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const terms = renderLegalPage(await readFile("src/crashExplainer/terms.html", "utf8"), s);
    expect(terms).toContain(`Version ${TERMS_VERSION}`);
    expect(terms).toContain("You pay by card when you order");
    expect(terms).toContain("cases not sent within those 6 months expire and are not refunded");
    expect(terms).toContain("If you cancel before we send the first draft, we refund the full amount");
    expect(terms).toContain("free preview still");
    expect(terms).toContain("within 72 hours of payment");
  });
});

describe("demo films have posters", () => {
  it("every demo video has a poster from the site assets, preload=metadata and a play mark", async () => {
    const { offer, classic } = await pages();
    for (const html of [offer, classic]) {
      const videos = [...html.matchAll(/<video\b[^>]*>/g)].map((m) => m[0]);
      expect(videos).toHaveLength(4);
      for (const v of videos) {
        expect(v).toMatch(/ poster="\/crash-explainer\/assets\/v1\/media\/demo-[a-z0-9-]+\.webp"/);
        expect(v).toContain('preload="metadata"');
      }
      expect(html.match(/<button class="demo-play" type="button" tabindex="-1" aria-hidden="true" aria-label="Play Demo \d/g)).toHaveLength(4);
      for (const v of videos) expect(v).toContain(" controls ");           // without the script the controls stay
      for (const f of ["left-turn", "rear-end", "sideswipe", "stop-sign"]) expect(html).toContain(`/media/demo-${f}.webp"`);
      expect(html).toContain("<h2>Demo animations</h2>");
    }
  });
  it("the posters exist in the site's media folder", async () => {
    for (const f of ["demo-left-turn", "demo-rear-end", "demo-sideswipe", "demo-stop-sign", "demo-poster"]) {
      const b = await readFile(`productions/crash-explainer/site-v2/media/${f}.webp`);
      expect(b.subarray(8, 12).toString(), f).toBe("WEBP");
    }
  });
  it("a poster setting is only a file name in the media folder", () => {
    const x = crashSettings({ demos: [{ title: "a", url: "https://v.test/a.mp4", poster: "../../etc/passwd" }, { title: "b", url: "https://v.test/b.mp4", poster: "demo-b.webp" }] });
    expect(x.demos.map((d) => d.poster)).toEqual([undefined, "demo-b.webp"]);
    expect(demoFigures(x, "/a")).toContain(`poster="/a/media/${DEFAULT_POSTER}"`);    // an unknown demo: the general poster
  });
});
