// PlotFlight's finder for Flanders (31 Dec): only facts that stand on the page, only an impersonal address of a company.
import { describe, expect, it } from "vitest";
import { DROP } from "../src/lib/plotListing.js";
import { isIndexBe, judgeListingBe, legalFormBe, listingLinksBe, mailBe, refusesBe, roleAddressBe } from "../src/lib/plotListingBe.js";
import { countryGate, mailIssues, outreachSettings, quoteOnPage } from "../src/lib/plotOutreach.js";
import { PAGE_BE } from "./plotFeedWeb.js";

const URL1 = "https://immovoorbeeld.test/te-koop/bouwgrond-zwalm-812";
const why = (html: string, url = URL1) => { const j = judgeListingBe(html, url); return j.ok ? "ok" : j.why; };
const S = outreachSettings({ enabled: true, postalAddress: "PlotFlight, Vodickova 12, 110 00 Prague, Czech Republic", countryRules: { BE: { basis: "KB 4 april 2003, art. 1, 2°: onpersoonlijk adres van een rechtspersoon" } } });

describe("a Flemish listing", () => {
  it("gives the kind, the size and the town, each with words from the page", () => {
    const j = judgeListingBe(PAGE_BE(), URL1);
    expect(j).toMatchObject({ ok: true, listing: { kind: "bouwgrond", size: "812 m²", m2: 812, place: "Zwalm" } });
    if (!j.ok) return;
    const m = mailBe(j.listing);
    expect(m.subject).toBe("Bouwgrond in Zwalm, 812 m²");
    expect(m.body).toContain("Op uw website staat bouwgrond van 812 m² in Zwalm te koop.");
    for (const d of m.details) { expect(quoteOnPage(d.quote, PAGE_BE())).toBe(true); expect(m.body).toContain(d.inMail); }
    expect(mailIssues(m, { name: "Immo Voorbeeld", country: "BE", language: "nl" }, S)).toEqual([]);
  });
  it("reads hectares, thousands, m2 and a town in capitals", () => {
    const of = (h: string, u = URL1) => { const j = judgeListingBe(h, u); return j.ok ? [j.listing.kind, j.listing.size, j.listing.place] : j.why; };
    expect(of(PAGE_BE({ h1: "Landbouwgrond te koop Zwalm", body: "<p>Oppervlakte: 2,73 ha</p>" }))).toEqual(["landbouwgrond", "2,73 ha", "Zwalm"]);
    expect(of(PAGE_BE({ body: "<p>Perceeloppervlakte 1.250 m2</p>" }).replace("9630 Zwalm", "9630 ZWALM"))).toEqual(["bouwgrond", "1.250 m²", "Zwalm"]);
  });
  it("refuses what is sold, a house, for rent, too small, unclear, with a film or without a proven town", () => {
    expect(why(PAGE_BE({ extra: "<span>Onder optie</span>" }))).toBe(DROP.sold);
    expect(why(PAGE_BE({ h1: "Verkocht: bouwgrond in Zwalm" }))).toBe(DROP.sold);
    expect(why(PAGE_BE({ body: "<p>Grondoppervlakte: 812 m²</p><p>3 slaapkamers</p>" }))).toBe(DROP.home);
    expect(why(PAGE_BE({ h1: "Villa te koop in Zwalm", head: "Villa" }), "https://immovoorbeeld.test/te-koop/villa-1")).toBe(DROP.home);
    expect(why(PAGE_BE({ h1: "Bouwgrond te huur in Zwalm", head: "Zwalm" }), "https://immovoorbeeld.test/grond/1")).toBe(DROP.lease);
    expect(why(PAGE_BE({ body: "<p>Grondoppervlakte: 210 m²</p>" }))).toBe(DROP.acres);
    expect(why(PAGE_BE({ body: "<p>Bebouwbaar 300 m², tuin 500 m²</p>" }))).toBe(DROP.acres);
    expect(why(PAGE_BE({ extra: '<iframe src="https://www.youtube.com/embed/abc"></iframe>' }))).toBe(DROP.video);
    expect(why(PAGE_BE().replace("9630 Zwalm", "9000 Gent"))).toBe(DROP.parcel);        // the office's town, not the land's
    expect(why(PAGE_BE().replace("9630 Zwalm", "5000 Zwalm"))).toBe(DROP.parcel);       // not a Flemish postcode
  });
  // 31 Dec, the first real round: 2 of 10 pages had an address like /huis-te-koop-in-3680-..., with only the plot's size.
  it("a house whose page also gives the size of its plot is no land; land meant for a house is", () => {
    const at = (path: string) => `https://immovoorbeeld.test/nl/aanbod/${path}`;
    expect(why(PAGE_BE({ h1: "Grond 816 m² in Zwalm", head: "Zwalm" }), at("4481642/huis-te-koop-in-9630-zwalm"))).toBe(DROP.home);
    expect(why(PAGE_BE({ h1: "Woning op ruim perceel in Zwalm", head: "Zwalm" }), at("1"))).toBe(DROP.home);
    expect(why(PAGE_BE({ body: "<p>Oppervlakte van het perceel 784 m²</p><p>Bewoonbare oppervlakte: ja</p><p>Badkamer</p>" }))).toBe(DROP.home);
    expect(why(PAGE_BE({ h1: "Bouwgrond voor een vrijstaande woning in Zwalm" }), at("2"))).toBe("ok");
  });
  it("writes the size with a space, also when the page does not", () => {
    const h = PAGE_BE({ body: "<p>Prachtig gelegen stuk bouwgrond van 730m² in het groen</p>" }), j = judgeListingBe(h, URL1);
    expect(j).toMatchObject({ ok: true, listing: { size: "730 m²" } });
    if (j.ok) expect(mailIssues(mailBe(j.listing), { name: "Immo Voorbeeld", country: "BE", language: "nl" }, S)).toEqual([]);
  });
  it("finds the links to land and the pages that list it, never the sold ones or an article", () => {
    const html = `<a href="/te-koop">Te koop</a><a href="/te-koop/gronden">Gronden</a><a href="/te-koop/bouwgrond-zwalm-812">Zwalm</a><a href="/pand/4411">Bouwgrond Zwalm 812 m²</a>
      <a href="/pand/4412">Bouwgrond Brakel <b>Verkocht</b></a><a href="/pand/4413">Villa Gent</a><a href="/nieuws/bouwgrond-kopen-2026">Bouwgrond kopen</a><a href="https://www.immoweb.be/grond/1">x</a>`;
    expect(listingLinksBe(html, "https://immovoorbeeld.test/")).toEqual({
      details: ["https://immovoorbeeld.test/te-koop/bouwgrond-zwalm-812", "https://immovoorbeeld.test/pand/4411"],
      indexes: ["https://immovoorbeeld.test/te-koop/gronden", "https://immovoorbeeld.test/te-koop"],
    });
    expect(isIndexBe("https://a.test/verkocht")).toBe(false);
  });
});

describe("whom the law lets us write to", () => {
  it("a company with its form and number on its own site; 'bv.' as in 'bijvoorbeeld' is no proof", () => {
    expect(legalFormBe([PAGE_BE()])).toBe("BV");
    expect(legalFormBe(["<p>Vastgoed Peeters N.V. - ondernemingsnummer 0412 345 678</p>"])).toBe("NV");
    expect(legalFormBe(["<p>Immo Peeters BV</p>"])).toBeNull();
    expect(legalFormBe(["<p>Een tuin (bv. voor kinderen). BE 0123.456.789</p>"])).toBeNull();
  });
  it("only an impersonal address, never a person's", () => {
    const at = (h: string) => roleAddressBe([{ url: "https://immovoorbeeld.test/contact", text: h }]);
    expect(at('<a href="mailto:jan.peeters@immovoorbeeld.test">Jan</a>')).toBeNull();
    expect(at('<a href="mailto:jan.peeters@immovoorbeeld.test">Jan</a><a href="mailto:info@immovoorbeeld.test">info</a>')).toMatchObject({ email: "info@immovoorbeeld.test" });
    expect(refusesBe("<p>Wij wensen geen ongevraagde reclame te ontvangen.</p>")).toBe(true);
    expect(refusesBe("<p>Geen verplichtingen, vraag een gratis schatting.</p>")).toBe(false);
  });
});
