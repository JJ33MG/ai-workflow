// Crash Explainer multi-case packages (Jarne, 15 Dec: "3 politierapporten, 3 filmpjes voor een goedkoper prijsje"):
// the three packages from the settings, one payment link each, the order form's package and cases checked on the
// server (never the client), credits accounting, and the page showing the packages as they are in the settings.
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { credits, crashPackages, crashSettings, packageCards, renderOfferPage, validateOrder } from "../src/lib/crashExplainer.js";

const base = { country: "US", firmName: "Smith Law", email: "intake@smithlaw.com", confirmAuthorised: "on", confirmMinimised: "on", confirmTerms: "on" };
const summary = (n: number) => `Case ${n}: left turn crash at Main and Oak, client northbound on a green light.`;
const link = (n: number) => `https://drive.google.com/file/d/case${n}`;

describe("packages in the settings", () => {
  it("defaults to single $390, 3 cases $990 ($330 each) and 5 cases $1,450 ($290 each)", () => {
    const p = crashSettings({}).packages;
    expect(p.map((x) => [x.id, x.cases, x.priceUsdCents])).toEqual([["single", 1, 39_000], ["pack3", 3, 99_000], ["pack5", 5, 145_000]]);
    expect(p.map((x) => x.priceUsdCents / x.cases)).toEqual([39_000, 33_000, 29_000]);
  });
  it("is editable within bounds: single stays 1 case, prices from dollars or cents, nonsense falls back", () => {
    const p = crashPackages([{ id: "single", cases: 4, priceUsd: "400" }, { id: "pack3", name: "Three <cases>", cases: "4", priceUsdCents: 120_000 }, { id: "pack5", cases: 999, priceUsd: -5 }, { id: "evil", cases: 1 }]);
    expect(p.map((x) => [x.id, x.cases, x.priceUsdCents])).toEqual([["single", 1, 40_000], ["pack3", 4, 120_000], ["pack5", 5, 145_000]]);
    expect(p[1].name).toBe("Three <cases>");
  });
  it("one payment link per package; the old single paymentLink is the single one", () => {
    const old = crashSettings({ paymentLink: "https://buy.stripe.com/old" });
    expect([old.paymentLinkSingle, old.paymentLink, old.paymentLinkPack3]).toEqual(["https://buy.stripe.com/old", "https://buy.stripe.com/old", ""]);
    const s = crashSettings({ paymentLinkSingle: "https://buy.stripe.com/1", paymentLinkPack3: "https://buy.stripe.com/3", paymentLinkPack5: "http://not-https/5" });
    expect([s.paymentLink, s.paymentLinkPack3, s.paymentLinkPack5]).toEqual(["https://buy.stripe.com/1", "https://buy.stripe.com/3", ""]);
  });
});

describe("validateOrder with packages (server-side, never trusts the form)", () => {
  it("a form without a package field is a single case (the form from before packages)", () => {
    const r = validateOrder({ ...base, caseSummary: summary(1), filesLink: link(1) });
    expect(r).toMatchObject({ ok: true, order: { package: "single", credits: 1, cases: [{ summary: summary(1), filesLink: link(1) }] } });
  });
  it("refuses an unknown package", () => {
    const r = validateOrder({ ...base, package: "pack99", caseSummary: summary(1), filesLink: link(1) });
    expect(r.ok ? "" : r.error).toMatch(/choose a package/i);
  });
  it("takes 1 to N cases for a pack of N, pairs the repeated fields, skips empty pairs", () => {
    const r = validateOrder({ ...base, package: "pack3", caseSummary: [summary(1), summary(2), ""], filesLink: [link(1), link(2), ""] });
    expect(r).toMatchObject({ ok: true, order: { package: "pack3", credits: 3 } });
    expect(r.ok && r.order.cases.map((c) => c.filesLink)).toEqual([link(1), link(2)]);
    expect(validateOrder({ ...base, package: "pack3", caseSummary: summary(1), filesLink: link(1) })).toMatchObject({ ok: true, order: { credits: 3 } });
  });
  it("never more cases than the package, never none, never half a case", () => {
    const four = validateOrder({ ...base, package: "pack3", caseSummary: [1, 2, 3, 4].map(summary), filesLink: [1, 2, 3, 4].map(link) });
    expect(four.ok ? "" : four.error).toMatch(/covers 3 cases/);
    const two = validateOrder({ ...base, caseSummary: [summary(1), summary(2)], filesLink: [link(1), link(2)] });
    expect(two.ok ? "" : two.error).toMatch(/one case/);
    expect(validateOrder({ ...base, package: "pack5" }).ok).toBe(false);
    const half = validateOrder({ ...base, package: "pack3", caseSummary: [summary(1), summary(2)], filesLink: [link(1), ""] });
    expect(half.ok ? "" : half.error).toMatch(/link to the case files for case 2/);
    const badLink = validateOrder({ ...base, package: "pack3", caseSummary: [summary(1), summary(2)], filesLink: [link(1), "javascript:alert(1)"] });
    expect(badLink.ok).toBe(false);
  });
  it("keeps the country gate and the three confirmations for every package", () => {
    const pack = { package: "pack5", caseSummary: summary(1), filesLink: link(1) };
    expect(validateOrder({ ...base, ...pack, country: "DE" })).toMatchObject({ ok: false, notServed: { code: "DE" } });
    for (const k of ["confirmAuthorised", "confirmMinimised", "confirmTerms"]) {
      const b: Record<string, unknown> = { ...base, ...pack };
      delete b[k];
      expect(validateOrder(b).ok, k).toBe(false);
    }
  });
  it("uses the package sizes from the settings", () => {
    const s = crashSettings({ packages: [{ id: "pack3", cases: 2 }] });
    const r = validateOrder({ ...base, package: "pack3", caseSummary: [1, 2, 3].map(summary), filesLink: [1, 2, 3].map(link) }, s);
    expect(r.ok ? "" : r.error).toMatch(/covers 2 cases/);
  });
});

describe("credits", () => {
  const now = new Date("2026-12-20T00:00:00Z");
  const order = { credits: 3, creditsExpireAt: new Date("2027-06-15T00:00:00Z") };
  it("a case uses a credit; a cancelled case does not", () => {
    expect(credits(order, [{ status: "new" }, { status: "delivered" }], now)).toMatchObject({ total: 3, used: 2, left: 1, expired: false });
    expect(credits(order, [{ status: "new" }, { status: "cancelled" }], now)).toMatchObject({ used: 1, left: 2 });
    expect(credits(order, [{ status: "new" }, { status: "new" }, { status: "new" }], now).left).toBe(0);
  });
  it("nothing is left after 6 months", () => {
    expect(credits(order, [{ status: "new" }], new Date("2027-06-15T00:00:01Z"))).toMatchObject({ left: 0, expired: true });
  });
});

describe("the page shows the packages from the settings", () => {
  const s = crashSettings({ paymentLinkPack3: "https://buy.stripe.com/pack3", packages: [{ id: "pack5", name: "Five pack", priceUsd: 1400 }] });
  it("three cards with price, per-case price and the right Order now target", () => {
    const html = packageCards(s);
    expect(html.match(/<article class="pack"/g)).toHaveLength(3);
    expect(html).toContain('<p class="pack-price">$990</p>');
    expect(html).toContain("$330 per case");
    expect(html).toContain('<h3 class="pack-name">Five pack</h3>');
    expect(html).toContain('<p class="pack-price">$1,400</p>');
    expect(html).toContain("$280 per case");
    expect(html).not.toContain("buy.stripe.com"); // every card goes to the form; the form leads to payment
    expect(html).toContain('href="?package=pack3#order" data-pick="pack3" data-form="1">Order now');
    expect(html).toContain('href="?package=single#order" data-pick="single" data-form="1">Order now');
    expect(html).toContain('href="?package=pack5#order" data-pick="pack5" data-form="1">Order now');
    expect(html).toMatch(/First draft within 72 hours of payment/);
    expect(html).toMatch(/Each draft within 72 hours of payment, or of a later case reaching us/);
    expect(html).not.toMatch(/scope approval/);
    expect(html).toMatch(/within 6 months/);
  });
  it("the real page: cards, the package choice (preselected from ?package=), the case fields and the FAQ line", async () => {
    const tpl = await readFile("src/crashExplainer/offer.html", "utf8");
    const html = renderOfferPage(tpl, s, { assets: "/a/1", package: "pack3" });
    expect(html).not.toMatch(/\{\{/);
    expect(html.match(/<article class="pack"/g)).toHaveLength(3);
    expect(html).toContain('value="pack3" data-cases="3" checked');
    expect(html).not.toContain('value="single" data-cases="1" checked');
    expect(renderOfferPage(tpl, s, { assets: "/a/1", package: "<x>" })).toContain('value="single" data-cases="1" checked');
    expect(html).toContain('name="caseSummary" required');
    expect(html).toContain('name="filesLink" required');
    expect(html).toContain("data-add-case");
    expect(html).toContain("<summary>Can I send the cases later?</summary>");
    expect(html).toContain("from $280 in a pack");
    expect(html).not.toMatch(/most popular|best seller|testimonial|★/i);
  });
});
