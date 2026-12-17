// Crash Explainer: which published address is really read (17 Dec: 4 of 15 cold e-mails hard-bounced, all to info@
// addresses the free check had passed: the domains take mail, the mailbox does not exist). The page source alone is
// not proof: an address in a theme footer, a script or a builder template is often nobody's inbox. Scored from WHERE
// the firm publishes it; free, from the pages we already fetch, never an SMTP probe.
import { describe, expect, it } from "vitest";
import { ADDRESS_MIN_SCORE, addressesOnPage, bestAddress, decodeCfEmail, mailHostOf, scoreAddress, siteBuilder } from "../src/lib/crashAddress.js";

const cf = (email: string, key = 0x5a) => key.toString(16).padStart(2, "0") + [...email].map((c) => (c.charCodeAt(0) ^ key).toString(16).padStart(2, "0")).join("");
const page = (url: string, text: string) => ({ url, text });

describe("decodeCfEmail (Cloudflare email protection)", () => {
  it("decodes what the site itself publishes behind Cloudflare", () => {
    expect(decodeCfEmail(cf("intake@smithlaw.com"))).toBe("intake@smithlaw.com");
    expect(decodeCfEmail("zz")).toBeNull();
    expect(decodeCfEmail("")).toBeNull();
  });
});

describe("addressesOnPage: where each address appears", () => {
  it("a mailto link, plain text, footer, JSON-LD and hidden source are told apart", () => {
    const html = `<html><head><meta name="x" content="hidden@smithlaw.com">
      <script type="application/ld+json">{"@type":"LegalService","email":"mailto:office@smithlaw.com"}</script>
      <script>var cfg={mail:"admin@smithlaw.com"}</script></head><body>
      <main><p>Write to <a href="mailto:intake@smithlaw.com?subject=Case">us</a> or contact@smithlaw.com</p></main>
      <!-- old: law@smithlaw.com -->
      <footer><p>info@smithlaw.com</p><a href="mailto:mail@smithlaw.com">mail</a></footer></body></html>`;
    const got = Object.fromEntries(addressesOnPage(html, "https://www.smithlaw.com/").map((o) => [o.email, o.where]));
    expect(got).toEqual({
      "intake@smithlaw.com": "mailto", "contact@smithlaw.com": "text", "office@smithlaw.com": "jsonld",
      "info@smithlaw.com": "footer-text", "mail@smithlaw.com": "footer-mailto", "admin@smithlaw.com": "hidden",
      "hidden@smithlaw.com": "hidden", "law@smithlaw.com": "hidden",
    });
  });
  it("a div with a footer class counts as footer; entity-encoded and Cloudflare-protected addresses are read", () => {
    const html = `<body><div class="content">Call us. <a href="/cdn-cgi/l/email-protection#${cf("intake@smithlaw.com")}"><span class="__cf_email__" data-cfemail="${cf("intake@smithlaw.com")}">[email&#160;protected]</span></a></div>
      <div id="site-footer" class="footer-widgets">&#105;nfo&#64;smithlaw.com</div></body>`;
    const got = Object.fromEntries(addressesOnPage(html, "https://smithlaw.com/").map((o) => [o.email, o.where]));
    expect(got).toEqual({ "intake@smithlaw.com": "mailto", "info@smithlaw.com": "footer-text" });
  });
  it("only addresses on the firm's own domain, never image names", () => {
    const html = `<p>info@gmail.com logo@2x.png <a href="mailto:info@agency.com">x</a> Info@SmithLaw.com</p>`;
    expect(addressesOnPage(html, "https://smithlaw.com/").map((o) => o.email)).toEqual(["info@smithlaw.com"]);
  });
});

describe("scoreAddress", () => {
  it("a mailto link outside the footer is best, more so on a contact page; footer text or hidden source alone is not enough", () => {
    expect(scoreAddress([{ where: "mailto", contactPage: true }])).toBe(4);
    expect(scoreAddress([{ where: "mailto", contactPage: false }])).toBe(3);
    expect(scoreAddress([{ where: "footer-mailto", contactPage: false }])).toBe(2);
    expect(scoreAddress([{ where: "jsonld", contactPage: false }])).toBe(2);
    expect(scoreAddress([{ where: "text", contactPage: false }])).toBe(2);
    expect(scoreAddress([{ where: "footer-text", contactPage: false }])).toBe(1);
    expect(scoreAddress([{ where: "footer-text", contactPage: true }])).toBe(1);
    expect(scoreAddress([{ where: "hidden", contactPage: true }])).toBe(0);
    expect(scoreAddress([{ where: "footer-text", contactPage: false }, { where: "mailto", contactPage: true }])).toBe(4);
    expect(ADDRESS_MIN_SCORE).toBe(2);
  });
});

describe("siteBuilder", () => {
  it("recognises generic web-builder sites from their own asset hosts or generator tag", () => {
    expect(siteBuilder(`<img src="https://static.wixstatic.com/media/a.png">`)).toBe("wix");
    expect(siteBuilder(`<meta name="generator" content="Squarespace">`)).toBe("squarespace");
    expect(siteBuilder(`<link href="x"><script src="//img1.wsimg.com/x.js"></script>`)).toBe("godaddy");
    expect(siteBuilder(`<a href="https://www.wix.com/">Made with Wix?</a> <script src="/wp-content/x.js"></script>`)).toBeNull();
  });
});

describe("bestAddress: the address to write to, with the reason stored on the lead", () => {
  const origin = "https://smithlaw.com";
  it("takes the best-scored address; a role ranks only between equal scores", () => {
    const pages = [
      page(`${origin}/`, `<main>Personal injury.</main><footer>intake@smithlaw.com</footer>`),
      page(`${origin}/contact`, `<main><a href="mailto:info@smithlaw.com">Email us</a></main>`),
    ];
    expect(bestAddress(pages, origin)).toMatchObject({ ok: true, email: "info@smithlaw.com", score: 4, page: `${origin}/contact`, source: "mailto-link op /contact" });
    const tie = [page(`${origin}/`, `<main>info@smithlaw.com and intake@smithlaw.com</main>`)];
    expect(bestAddress(tie, origin)).toMatchObject({ ok: true, email: "intake@smithlaw.com", score: 2, source: "zichtbare tekst op /" });
  });
  it("refuses a firm whose only address sits in footer boilerplate or hidden source, and says why", () => {
    const r = bestAddress([page(`${origin}/`, `<main>Car accidents.</main><footer>Email: info@smithlaw.com</footer><script>x="intake@smithlaw.com"</script>`)], origin);
    expect(r).toMatchObject({ ok: false, reason: expect.stringMatching(/info@smithlaw\.com.*alleen in de voettekst/) });
    expect(bestAddress([page(`${origin}/`, `<main>Car accidents.</main>`)], origin)).toMatchObject({ ok: false, reason: "geen algemeen adres" });
  });
  it("on a generic web-builder site only a real mailto link outside the footer counts", () => {
    const wix = `<script src="https://static.wixstatic.com/x.js"></script>`;
    expect(bestAddress([page(`${origin}/`, `${wix}<main>info@smithlaw.com</main>`)], origin)).toMatchObject({ ok: false, reason: expect.stringMatching(/wix/) });
    expect(bestAddress([page(`${origin}/contact`, `${wix}<main><a href="mailto:info@smithlaw.com">x</a></main>`)], origin)).toMatchObject({ ok: true, email: "info@smithlaw.com" });
  });
  it("never a personal address", () => {
    expect(bestAddress([page(`${origin}/`, `<a href="mailto:john.smith@smithlaw.com">John</a>`)], origin)).toMatchObject({ ok: false });
  });
  it("only: checks one given address (a queued lead) against the pages", () => {
    const pages = [page(`${origin}/`, `<main>x</main><footer>info@smithlaw.com</footer>`), page(`${origin}/contact`, `<a href="mailto:intake@smithlaw.com">x</a>`)];
    expect(bestAddress(pages, origin, { only: "info@smithlaw.com" })).toMatchObject({ ok: false, reason: expect.stringMatching(/voettekst.*beter: intake@smithlaw\.com/) });
    expect(bestAddress(pages, origin, { only: "intake@smithlaw.com" })).toMatchObject({ ok: true, score: 4 });
    expect(bestAddress(pages, origin, { only: "cases@smithlaw.com" })).toMatchObject({ ok: false, reason: expect.stringMatching(/niet meer op de site/) });
  });
});

describe("mailHostOf", () => {
  it("names who runs the domain's mail (Microsoft 365 and Google refuse unknown mailboxes)", () => {
    expect(mailHostOf(["smithlaw-com.mail.protection.outlook.com"])).toBe("microsoft");
    expect(mailHostOf(["aspmx.l.google.com", "alt1.aspmx.l.google.com"])).toBe("google");
    expect(mailHostOf(["mx1.mimecast.com"])).toBe("mimecast.com");
    expect(mailHostOf(["smtp.secureserver.net"])).toBe("secureserver.net");
    expect(mailHostOf([])).toBeNull();
  });
});

// 17 Dec (Verbeterlijst #1, 17 mails, 0 answers, 4 info@ bounces): better role addresses, still never a person's.
// Jarne's approved plan for this business says "alleen info@/intake@" (role addresses only; src/businesses.ts plan,
// crashCountries.leadGate, Canada's PIPEDA condition): a named attorney's address is never taken, even when the firm
// publishes it on a bio page. What changes: more intake-type role names (also written new.clients@ / new-cases@),
// intake/contact before info@ at an equal score, and the firm's own contact link followed when it is not /contact.
describe("role addresses: more intake names, never a person", async () => {
  const { isRoleLocal, contactLinks, fetchFirmPages } = await import("../src/lib/crashAddress.js");
  const origin = "https://smithlaw.com";
  it("knows intake-type role names with or without separators, and never a person's name", () => {
    for (const r of ["intake", "new.clients", "new-clients", "newcases", "new_case", "case.evaluation", "freeconsultation", "consult", "referrals", "contact.us", "info"]) expect(isRoleLocal(r)).toBe(true);
    for (const p of ["john.smith", "jsmith", "j.smith", "maria", "marketing", "careers", "noreply", "webmaster", "billing"]) expect(isRoleLocal(p)).toBe(false);
  });
  it("takes new.clients@ (a role written with a dot) and prefers intake/contact over info@ at an equal score", () => {
    expect(bestAddress([page(`${origin}/contact`, `<main><a href="mailto:new.clients@smithlaw.com">New clients</a></main>`)], origin)).toMatchObject({ ok: true, email: "new.clients@smithlaw.com" });
    const tie = [page(`${origin}/`, `<main>info@smithlaw.com or contact@smithlaw.com</main>`)];
    expect(bestAddress(tie, origin)).toMatchObject({ ok: true, email: "contact@smithlaw.com" });
    const tie2 = [page(`${origin}/`, `<main>contact@smithlaw.com, newcases@smithlaw.com, info@smithlaw.com</main>`)];
    expect(bestAddress(tie2, origin)).toMatchObject({ ok: true, email: "newcases@smithlaw.com" });
    // a better-published info@ still wins over a weakly published intake address (score first)
    const pages = [page(`${origin}/contact`, `<main><a href="mailto:info@smithlaw.com">Email us</a></main><footer>intake@smithlaw.com</footer>`)];
    expect(bestAddress(pages, origin)).toMatchObject({ ok: true, email: "info@smithlaw.com", score: 4 });
  });
  it("a named attorney's address on a bio page is never picked, even as a mailto link", () => {
    const bio = page(`${origin}/attorneys/jane-doe`, `<main><h1>Jane Doe</h1><a href="mailto:jdoe@smithlaw.com">Email Jane</a> <a href="mailto:jane.doe@smithlaw.com">x</a></main>`);
    expect(bestAddress([bio], origin)).toMatchObject({ ok: false, reason: "geen algemeen adres" });
  });
  it("contactLinks: the firm's own contact or free-consultation links, same site only, contact first, at most 3", () => {
    const html = `<nav><a href="/about">About</a><a href="https://smithlaw.com/free-case-evaluation/">Free Case Evaluation</a>
      <a href="/contact-us/?ref=nav#form">Contact Us</a><a href="/reach-us">Get in touch</a><a href="https://other.com/contact">x</a>
      <a href="mailto:info@smithlaw.com">mail</a><a href="tel:+15125551234">call</a><a href="/brochure-contact.pdf">pdf</a><a href="/schedule-a-consultation">Schedule</a></nav>`;
    expect(contactLinks(html, `${origin}/`)).toEqual([`${origin}/contact-us/`, `${origin}/reach-us`, `${origin}/free-case-evaluation/`]);
    expect(contactLinks(`<a href="/contact">Contact</a>`, `${origin}/`)).toEqual([`${origin}/contact`]);
  });
  it("fetchFirmPages follows the firm's own contact link (e.g. /contact-us/) when /contact is not its page, robots.txt respected", async () => {
    const site: Record<string, string> = {
      [`${origin}/`]: `<main>Truck accident lawyers. <a href="/get-in-touch/">Contact</a> <a href="/private-contact">Contact form</a></main>`,
      [`${origin}/get-in-touch/`]: `<main><a href="mailto:intake@smithlaw.com">Email our intake team</a></main>`,
    };
    const fetched: string[] = [];
    const deps = { fetchText: async (u: string) => { fetched.push(u); return site[u] ? { ok: true, status: 200, text: site[u] } : { ok: false, status: 404, text: "" }; }, sleep: async () => undefined };
    const pages = await fetchFirmPages(origin, deps, (p) => !p.startsWith("/private"));
    expect(fetched).not.toContain(`${origin}/private-contact`);
    expect(bestAddress(pages, origin)).toMatchObject({ ok: true, email: "intake@smithlaw.com", page: `${origin}/get-in-touch/` });
    expect(fetched.length).toBeLessThanOrEqual(6);
  });
});
