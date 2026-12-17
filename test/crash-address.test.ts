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
