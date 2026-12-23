// Werklijst "Failure Exhibit-leads" (22 Dec): of 51 defense firms fed by hand, 14 were rejected as "no product-liability
// defense" although their own pages say they defend manufacturers in other words. The detection reads real-world
// defense phrasings and still refuses every plaintiff firm.
import { describe, expect, it } from "vitest";
import { looksLikePfDefense, looksLikePlaintiff, pfAddressLinks, pfPracticeLink } from "../src/lib/pfLeads.js";

describe("looksLikePfDefense: defense firms in their own words", () => {
  const defense = [
    "We represent manufacturers in product liability litigation across the Southeast.",
    "Our trial lawyers represent leading national and international manufacturers in products liability cases.",
    "The group acts on behalf of product manufacturers facing design-defect and failure-to-warn claims.",
    "We appear on behalf of automotive manufacturers and suppliers in products liability matters.",
    "Products-liability: we have served as national coordinating counsel for manufacturers for 30 years.",
    "Product-Liability Defense",
    "The firm handles the defense of products liability claims involving consumer goods and industrial equipment.",
    "Products Liability & Mass Torts. We serve as counsel to manufacturers, distributors and retailers in product liability suits.",
    "Mass Tort Defense: pharmaceutical and medical device companies trust our team.",
    "Our attorneys defend product liability lawsuits brought against companies of every size.",
    "We are trial counsel for manufacturers and sellers in products liability actions.",
    "PRODUCT LIABILITY. Our lawyers have defended manufacturers of heavy equipment, vehicles and consumer products.",
    "We defend companies in product liability claims, from catastrophic injury to class actions.",
    // 23 Dec: dropped as "no product-liability defense" although their own pages say it.
    "Manufacturer Defense Attorneys. Product liability claims against your products are handled by our trial team.",
    "We Defend Manufacturers, Suppliers And Other Businesses in product liability lawsuits.",
    "Our product liability group is regional and national counsel for product manufacturers.",
  ];
  for (const t of defense) it(`passes: ${t.slice(0, 70)}`, () => expect(looksLikePfDefense(t)).toBe(true));

  it("still passes the phrasings that already passed", () => {
    expect(looksLikePfDefense("Our product liability defense team represents manufacturers in design-defect litigation.")).toBe(true);
    expect(looksLikePfDefense("We defend product manufacturers and distributors in product liability cases nationwide.")).toBe(true);
  });
});

describe("looksLikePfDefense: plaintiff firms and others stay out", () => {
  const not = [
    "Injured by a defective product? Our product liability lawyers fight for victims. No fee unless we win.",
    "Product liability lawyers. Free consultation. We hold manufacturers accountable.",
    "Were you hurt by a defective product? Call for a free consultation with our product liability attorneys.",
    "We fight for victims of dangerous products. Product liability claims against manufacturers.",
    "Our product liability attorneys defend your rights against negligent manufacturers.",
    "We represent people injured by products made by careless manufacturers. Product liability.",
    "Product liability: if you or a loved one was injured, you don't pay unless we win.",
    "Criminal defense and DUI attorneys.",
    "Insurance defense and workers' compensation defense for employers.",
    "We represent manufacturers in contract disputes and supply-chain matters.",   // no product liability
    "Product liability law explained: what to do after an accident.",
  ];
  for (const t of not) it(`refuses: ${t.slice(0, 70)}`, () => expect(looksLikePfDefense(t)).toBe(false));

  it("plaintiff wording is recognised in more forms", () => {
    expect(looksLikePlaintiff("Schedule a free consultation today.")).toBe(true);
    expect(looksLikePlaintiff("We hold manufacturers accountable.")).toBe(true);
    expect(looksLikePlaintiff("You don't pay unless we win.")).toBe(true);
    expect(looksLikePlaintiff("If you or a loved one was injured by a dangerous product...")).toBe(true);
    expect(looksLikePlaintiff("We defend manufacturers in product liability cases.")).toBe(false);
    expect(looksLikePlaintiff("Our clients include manufacturers and their insurers.")).toBe(false);
  });
});

describe("pfAddressLinks: where a big firm keeps its general address", () => {
  it("finds the firm's own offices, locations and about pages, never another site, a file or a person", () => {
    const html = `<a href="/our-offices/">Offices</a><a href="https://firm.test/locations">Locations</a><a href="/about-us">About the firm</a>
      <a href="/people/jane-doe">Jane Doe</a><a href="https://other.test/offices">Offices</a><a href="/files/offices.pdf">Offices</a><a href="mailto:x@firm.test">Mail</a>`;
    expect(pfAddressLinks(html, "https://www.firm.test/")).toEqual(["https://www.firm.test/our-offices/", "https://firm.test/locations", "https://www.firm.test/about-us"]);
  });
  it("gives at most three", () => {
    const html = ["/offices", "/locations", "/about", "/about-us", "/firm"].map((p) => `<a href="${p}">x</a>`).join("");
    expect(pfAddressLinks(html, "https://firm.test/")).toHaveLength(3);
  });
});

describe("a malformed link never stops the lead search (23 Dec: gather_leads failed 3x on URI malformed)", () => {
  it("pfPracticeLink and pfAddressLinks read past a link whose path has a broken %-sequence", () => {
    const html = '<a href="/100%-free-consult">Free</a><a href="/practice/product-liability-defense">Product Liability</a><a href="/about%E0%A4">About</a><a href="/offices">Offices</a>';
    expect(pfPracticeLink(html, "https://firm.example/")).toBe("https://firm.example/practice/product-liability-defense");
    expect(pfAddressLinks(html, "https://firm.example/")).toContain("https://firm.example/offices");
  });
});
