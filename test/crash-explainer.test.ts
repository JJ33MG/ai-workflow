// Crash Explainer (Jarne, 15 Dec): the pure rules. Only a firm's published role address (info@/intake@ on its own site),
// robots.txt respected, every e-mail CAN-SPAM complete (address, opt-out, honest subject, marked as an ad), sending off
// until Jarne has a sending domain and DRY_RUN is off, and orders from the public page validated and escaped.
import { describe, expect, it } from "vitest";
import {
  canSend, complianceIssues, crashSettings, finishEmail, looksLikePiFirm, medicalPracticeWhy, overpassAreaQuery, overpassQuery, quickReplyLabel, renderOfferPage,
  renderLegalPage, robotsAllows, roleEmail, TERMS_VERSION, validateOrder,
} from "../src/lib/crashExplainer.js";

describe("roleEmail", () => {
  it("takes a role address on the firm's own domain, preferring intake/info", () => {
    const html = `<a href="mailto:john.smith@smithlaw.com">John</a> <p>Write to info@smithlaw.com or intake@smithlaw.com</p>`;
    expect(roleEmail(html, "https://www.smithlaw.com/")).toBe("intake@smithlaw.com");
  });
  it("never returns a personal address or one on another domain", () => {
    expect(roleEmail(`mailto:jane.doe@smithlaw.com`, "https://smithlaw.com")).toBeNull();
    expect(roleEmail(`info@gmail.com contact@leadgen-agency.com`, "https://smithlaw.com")).toBeNull();
  });
  it("ignores image file names that look like addresses and lowercases", () => {
    expect(roleEmail(`logo@2x.png Contact@SmithLaw.com`, "https://smithlaw.com")).toBe("contact@smithlaw.com");
  });
});

describe("robotsAllows", () => {
  const robots = "User-agent: Googlebot\nDisallow: /\n\nUser-agent: *\nDisallow: /private\nAllow: /private/contact\n";
  it("follows the * group", () => {
    expect(robotsAllows(robots, "/")).toBe(true);
    expect(robotsAllows(robots, "/private/x")).toBe(false);
    expect(robotsAllows(robots, "/private/contact")).toBe(true);
  });
  it("Disallow: / for everyone blocks all; an empty file allows", () => {
    expect(robotsAllows("User-agent: *\nDisallow: /", "/contact")).toBe(false);
    expect(robotsAllows("", "/contact")).toBe(true);
  });
});

describe("looksLikePiFirm", () => {
  it("needs injury or accident work on the page", () => {
    expect(looksLikePiFirm("Car accident and personal injury attorneys in Dallas")).toBe(true);
    expect(looksLikePiFirm("Estate planning, wills and trusts")).toBe(false);
  });
});

// 25 Dec: "Dr. Dale Atlanta Pain Specialists" (a chiropractor whose site has a "Personal Injury" menu and an
// "Attorneys" page) was stored as an injury law firm and got an approved cold e-mail.
describe("medicalPracticeWhy: a clinic is never a law-firm lead", () => {
  const clinicPage = `<nav><a href="/chiropractic">Chiropractic</a> <a href="/your-rights">Personal Injury</a> <a href="/attorneys">Attorneys</a></nav>
    <h1>Dr. Dale</h1><h1>Atlanta Pain Specialists</h1> <a>Schedule a visit</a>
    <p>Dr. Dale offers comprehensive chiropractic care, specializing in spinal adjustments and pain relief.</p>
    <p>Legal Support: finding the right Personal Injury Attorney tailored to your needs.</p>
    <p>Auto Accidents: specialized care for auto injury recovery. Manual therapy for his patients.</p>
    <p>I've seen other chiropractors in the past. Thanks to Dr. Dale my family stays healthy through Chiropractic care.</p>`;
  const firmPage = `<h1>Injury Accident Lawyers</h1><p>Our personal injury attorneys have recovered millions in verdicts and settlements.
    Free consultation. Practice areas: car accident, truck accident, wrongful death. We work with your doctors and your
    chiropractor so your medical bills are documented. Past results do not guarantee a similar outcome.</p>`;

  it("rejects the Dr. Dale case by its name alone, and by its own page when no name is known", () => {
    expect(medicalPracticeWhy({ name: "Dr. Dale Atlanta Pain Specialists" })).toMatch(/naam/);
    expect(medicalPracticeWhy({ name: "Dr. Dale Atlanta Pain Specialists", pages: [clinicPage] })).toBeTruthy();
    expect(medicalPracticeWhy({ pages: [clinicPage] })).toMatch(/site/);
    expect(looksLikePiFirm(clinicPage)).toBe(true);                    // which is why the injury check alone let it through
  });
  it("rejects other practice names: chiropractic, physiotherapy, clinic, medical centre", () => {
    for (const name of ["Peachtree Chiropractic & Injury Center", "Accident Injury Clinic of Dallas", "North Side Physical Therapy", "Lakeview Physiotherapy", "Smith Medical Group PLLC", "Arrowhead Spine and Rehab, P.C.", "Jane Roe, MD"])
      expect(medicalPracticeWhy({ name }), name).toBeTruthy();
  });
  it("keeps real firms: a legal word in the name wins", () => {
    for (const name of ["Law Offices of Matthew C. Hines, Injury Accident Lawyers", "Wilshire Law Firm", "Smith Injury Law", "Personal Lawyers", "The Pain Law Firm", "Health Law Group LLP", "Medical Malpractice Attorneys of Ohio", "Doctor & Associates, Attorneys at Law"])
      expect(medicalPracticeWhy({ name, pages: [firmPage] }), name).toBeNull();
    expect(medicalPracticeWhy({ name: "Wilshire Law Firm" })).toBeNull();
    expect(medicalPracticeWhy({ name: "Law Offices of Matthew C. Hines, Injury Accident Lawyers", pages: [clinicPage] })).toBeNull();
  });
  it("a neutral name ('Georgia Injury Center - Hurt 911') is decided by its own page", () => {
    expect(medicalPracticeWhy({ name: "Georgia Injury Center - Hurt 911", pages: [firmPage] })).toBeNull();
    expect(medicalPracticeWhy({ name: "Georgia Injury Center - Hurt 911", pages: [clinicPage] })).toMatch(/site/);
    expect(medicalPracticeWhy({ name: "Morgan & Morgan" })).toBeNull();
    expect(medicalPracticeWhy({ pages: ["Truck accident attorneys. Call us.", "Write to info@jonesaccident.com"] })).toBeNull();
    expect(medicalPracticeWhy({})).toBeNull();
  });
  it("a firm page that names doctors, treatment and a chiropractor in passing stays a firm", () => {
    expect(medicalPracticeWhy({ pages: [firmPage] })).toBeNull();
    expect(medicalPracticeWhy({ pages: ["Medical malpractice and personal injury lawyers. We help patients hurt by a doctor, a clinic or a hospital. Our attorneys take pain and suffering claims to trial."] })).toBeNull();
  });
  it("OpenStreetMap tags of a health practice reject too, unless the name says law", () => {
    expect(medicalPracticeWhy({ name: "Hurt 911", tags: { office: "lawyer", healthcare: "chiropractor" } })).toMatch(/OpenStreetMap/);
    expect(medicalPracticeWhy({ name: "Injury Center", tags: { office: "lawyer", amenity: "clinic" } })).toMatch(/OpenStreetMap/);
    expect(medicalPracticeWhy({ name: "Smith Injury Law", tags: { office: "lawyer", amenity: "clinic" } })).toBeNull();
    expect(medicalPracticeWhy({ name: "Injury Center", tags: { office: "lawyer" } })).toBeNull();
  });
});

describe("overpassQuery", () => {
  it("asks OpenStreetMap for law offices with a website in one US state", () => {
    const q = overpassQuery("TX");
    expect(q).toContain('"ISO3166-2"="US-TX"');
    expect(q).toContain('"office"="lawyer"');
    expect(q).toContain('"website"');
  });
  // 29 Dec: 400 per state hid most firms of California, Texas and Florida; some firms only carry contact:website.
  it("asks for every law office of a big state, also those with only contact:website", () => {
    for (const q of [overpassQuery("CA"), overpassAreaQuery("GB")]) {
      expect(q).toContain('"contact:website"');
      expect(Number(/out tags center (\d+)/.exec(q)?.[1])).toBeGreaterThanOrEqual(5000);
    }
  });
  it("rejects anything but a two-letter state code", () => {
    expect(() => overpassQuery('TX"];out;')).toThrow();
  });
});

describe("finishEmail and complianceIssues", () => {
  const s = crashSettings({});
  it("adds sender, the address line (placeholder until Jarne fills it), the ad notice and the opt-out", () => {
    const e = finishEmail({ subject: "Crash animation for your demand packages", body: "Hi team at Smith Law,\n\nShort note." }, s);
    expect(e.body).toContain("[BUSINESS POSTAL ADDRESS - Jarne fills this in]");
    expect(e.body).toMatch(/unsubscribe/i);
    expect(e.body).toMatch(/commercial message/i);
    expect(complianceIssues(e, s)).toEqual(["postal address is still the placeholder"]);
    const filled = finishEmail({ subject: "Crash animation for your demand packages", body: "Hi" }, crashSettings({ postalAddress: "1 Main St, Suite 2, Austin, TX 78701" }));
    expect(complianceIssues(filled, crashSettings({ postalAddress: "1 Main St, Suite 2, Austin, TX 78701" }))).toEqual([]);
  });
  it("flags deceptive subjects and invented claims", () => {
    const issues = complianceIssues({ subject: "Re: your case", body: "We guarantee a bigger settlement. Our clients won $2M." }, crashSettings({ postalAddress: "x" }));
    expect(issues.join(" ")).toMatch(/subject/);
    expect(issues.join(" ")).toMatch(/claim/);
    expect(issues.join(" ")).toMatch(/opt-out/);
  });
});

describe("canSend", () => {
  it("stays off by default, and while DRY_RUN, and without a sending domain or address", () => {
    expect(canSend(crashSettings({}), false).ok).toBe(false);
    const ready = crashSettings({ sending: true, fromEmail: "jarne@getcrashexplainer.com", postalAddress: "1 Main St, Austin, TX" });
    expect(canSend(ready, true)).toEqual({ ok: false, reasons: ["DRY_RUN staat aan"] });
    expect(canSend(ready, false)).toEqual({ ok: true, reasons: [] });
    expect(canSend({ ...ready, fromEmail: "" }, false).ok).toBe(false);
  });
  it("keeps the daily limit low and the AI replies off unless set", () => {
    expect(crashSettings({ dailyLimit: 500 }).dailyLimit).toBe(30);
    expect(crashSettings({}).aiReplies).toBe(false);
  });
});

describe("quickReplyLabel", () => {
  it("catches an unsubscribe in any common wording", () => {
    expect(quickReplyLabel("Please remove me from your list")).toBe("unsubscribe");
    expect(quickReplyLabel("UNSUBSCRIBE")).toBe("unsubscribe");
    expect(quickReplyLabel("What does it cost for two vehicles?")).toBeNull();
  });
});

describe("validateOrder", () => {
  const ok = { country: "US", firmName: "Smith Law", email: "intake@smithlaw.com", caseSummary: "Left turn crash at Main and Oak, client northbound on green, police report attached.", filesLink: "https://drive.google.com/x", confirmAuthorised: "on", confirmMinimised: "on", confirmTerms: "on" };
  it("accepts a complete order", () => {
    expect(validateOrder(ok)).toMatchObject({ ok: true });
  });
  it("needs consent, a real e-mail, an https link and a real summary; the honeypot must stay empty", () => {
    expect(validateOrder({ ...ok, confirmAuthorised: "" }).ok).toBe(false);
    expect(validateOrder({ ...ok, email: "nope" }).ok).toBe(false);
    expect(validateOrder({ ...ok, filesLink: "javascript:alert(1)" }).ok).toBe(false);
    expect(validateOrder({ ...ok, caseSummary: "crash" }).ok).toBe(false);
    expect(validateOrder({ ...ok, website: "http://spam" }).ok).toBe(false);
  });
});

describe("validateOrder: the three confirmations (Jarne, 15 Dec: protected and allowed)", () => {
  const base = { country: "US", firmName: "Smith Law", email: "intake@smithlaw.com", caseSummary: "Left turn crash at Main and Oak, client northbound on green, police report attached.", filesLink: "https://drive.google.com/x" };
  const all = { confirmAuthorised: "on", confirmMinimised: "on", confirmTerms: "on" };
  it("needs each confirmation on its own, with its own message", () => {
    const a = validateOrder({ ...base, ...all, confirmAuthorised: undefined });
    const b = validateOrder({ ...base, ...all, confirmMinimised: undefined });
    const c = validateOrder({ ...base, ...all, confirmTerms: undefined });
    expect([a.ok, b.ok, c.ok]).toEqual([false, false, false]);
    const msgs = [a, b, c].map((r) => (r.ok ? "" : r.error));
    expect(new Set(msgs).size).toBe(3);
    expect(msgs[0]).toMatch(/authori[sz]ed/i);
    expect(msgs[1]).toMatch(/medical records/i);
    expect(msgs[2]).toMatch(/Confidentiality/);
  });
  it("the old single consent box is no longer enough", () => {
    expect(validateOrder({ ...base, consent: "on" }).ok).toBe(false);
  });
  it("records which version of the terms was accepted", () => {
    const r = validateOrder({ ...base, ...all });
    expect(r).toMatchObject({ ok: true, order: { confirmAuthorised: true, confirmMinimised: true, confirmTerms: true, termsVersion: TERMS_VERSION } });
    expect(TERMS_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}/);
  });
});

describe("renderLegalPage", () => {
  it("fills the address placeholder and the terms version, escaped", () => {
    const html = renderLegalPage("<p>{{ADDRESS}}</p><p>{{VERSION}}</p>", crashSettings({ postalAddress: "1 <Main> St" }));
    expect(html).toContain("1 &lt;Main&gt; St");
    expect(html).toContain(TERMS_VERSION);
    expect(renderLegalPage("{{ADDRESS}}", crashSettings({}))).toContain("BUSINESS ADDRESS");
  });
});

describe("renderOfferPage", () => {
  it("links the product failure exhibits page from the footer only while that page is switched on", async () => {
    const tpl = await (await import("node:fs/promises")).readFile("src/crashExplainer/offer.html", "utf8");
    const off = renderOfferPage(tpl, crashSettings({}));
    expect(off).not.toContain("product-failure-exhibits");
    expect(off).not.toContain("{{PF_LINK}}");
    expect(renderOfferPage(tpl, crashSettings({}), { productFailure: true })).toContain('<a href="/product-failure-exhibits">Product failure exhibits</a>');
    expect(renderOfferPage(tpl, crashSettings({}), { productFailure: true, root: "/crash-explainer" })).toContain('href="/crash-explainer/product-failure-exhibits"');
  });

  // 15 Dec SEO check: no canonical (the same page answers at / and /crash-explainer) and no structured data.
  it("tells search engines the one address of the page and what the business sells", async () => {
    const html = renderOfferPage(await (await import("node:fs/promises")).readFile("src/crashExplainer/offer.html", "utf8"), crashSettings({}));
    expect(html).toContain('<link rel="canonical" href="https://crashexplainer.com/">');
    expect(html).toContain('<meta property="og:url" content="https://crashexplainer.com/">');
    const ld = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)![1]);
    expect(ld["@type"]).toBe("ProfessionalService");
    expect(ld.url).toBe("https://crashexplainer.com/");
    expect(ld.makesOffer.map((o: { price: string }) => o.price)).toEqual(["390.00", "990.00", "1450.00"]);
    expect(ld.makesOffer[0].priceCurrency).toBe("USD");
    expect(html).not.toContain("{{SEO_HEAD}}");
    const classic = renderOfferPage(await (await import("node:fs/promises")).readFile("src/crashExplainer/classic.html", "utf8"), crashSettings({}));
    expect(classic).toContain('<link rel="canonical" href="https://crashexplainer.com/">');
  });

  it("fills price, demos and payment link, escaped", () => {
    const tpl = "<p>{{PRICE}}</p>{{DEMOS}}<a href=\"{{PAY}}\">pay</a>";
    const html = renderOfferPage(tpl, crashSettings({ demos: [{ title: "Left <turn>", url: "https://x.test/a.mp4\"onerror=1" }] }));
    expect(html).toContain("$390");
    expect(html).toContain("Left &lt;turn&gt;");
    expect(html).not.toContain("\"onerror=1");
    expect(html).toContain("href=\"#order\"");   // no payment link yet: the button goes to the order form
  });
});

describe("the real offer page", () => {
  it("has every placeholder filled, the label, the price and the order form", async () => {
    const { readFile } = await import("node:fs/promises");
    const html = renderOfferPage(await readFile("src/crashExplainer/offer.html", "utf8"), crashSettings({ demos: [{ title: "Demo 1", url: "https://x.test/1.mp4" }] }));
    expect(html).not.toMatch(/\{\{/);
    expect(html).toContain("$390");
    expect(html).toMatch(/Illustrative animation - not to scale/);
    expect(html).toContain('action="/crash-explainer/order"');
    expect(html).toContain('name="website"');   // honeypot
    expect(html).not.toMatch(/testimonial|★/i);
  });
});

describe("overpassFetch: falls back to other servers", () => {
  it("tries the next server after a 502/429 and returns the first good answer", async () => {
    const { overpassFetch } = await import("../src/lib/crashExplainer.js");
    const calls: string[] = [];
    const fetchText = async (url: string) => {
      calls.push(url);
      if (url.includes("overpass-api.de")) return { ok: false, status: 502, text: "<html>busy</html>" };
      return { ok: true, status: 200, text: JSON.stringify({ elements: [{ type: "node", id: 1, tags: {} }] }) };
    };
    const r = await overpassFetch("q", fetchText as never, async () => {});
    expect(r.ok && r.elements).toHaveLength(1);
    expect(calls[0]).toContain("overpass-api.de");
    expect(calls.length).toBeGreaterThanOrEqual(2);
  });
  it("rejects an Overpass error page served with 200 and reports the last status", async () => {
    const { overpassFetch } = await import("../src/lib/crashExplainer.js");
    const fetchText = async () => ({ ok: true, status: 200, text: "<?xml version='1.0'?><osm><remark>runtime error: Query timed out</remark></osm>" });
    const r = await overpassFetch("q", fetchText as never, async () => {});
    expect(r.ok).toBe(false);
    expect(!r.ok && r.reason).toMatch(/timed out|json/);
  });
});

describe("draft quality (15 Dec review of the first 10)", () => {
  it("flags any link that is not our own site", async () => {
    const { complianceIssues, crashSettings } = await import("../src/lib/crashExplainer.js");
    const s = crashSettings({ postalAddress: "1 Main St" });
    const base = "Hello.\n\nThis is a commercial message (advertisement). Unsubscribe: x";
    expect(complianceIssues({ subject: "Animations", body: `Demos at https://bhwlawfirm.com.\n${base}` }, s)).toContain("links to a site that is not crashexplainer.com");
    expect(complianceIssues({ subject: "Animations", body: `Demos at https://crashexplainer.com.\n${base}` }, s)).not.toContain("links to a site that is not crashexplainer.com");
  });
  it("signature has the business name once", async () => {
    const { finishEmail, crashSettings } = await import("../src/lib/crashExplainer.js");
    const s = crashSettings({ postalAddress: "Crash Explainer, Na Bitevni plani 40, Praha", senderName: "Jarne · Crash Explainer" });
    const e = finishEmail({ subject: "x", body: "Hi" }, s);
    expect(e.body.split("\n").filter((l) => l.trim() === "Crash Explainer")).toHaveLength(0);
  });
  it("a traffic-ticket-only firm is not a personal-injury firm", async () => {
    const { looksLikePiFirm } = await import("../src/lib/crashExplainer.js");
    expect(looksLikePiFirm("El Paso traffic ticket lawyer. Speeding tickets, DWI.")).toBe(false);
  });
});
