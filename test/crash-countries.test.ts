// Crash Explainer country rules (Jarne, 15 Dec): one table decides who is e-mailed and who can order. A "no" or
// "unchecked" country is never drafted or sent; Canada needs the evidence of the firm's own publication, the UK and
// Ireland a corporate firm; the offer page's served list and the order block come from the same table.
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  COUNTRIES, detectLegalForm, hasNoSolicitNotice, isServed, leadGate, leadTimeZone, servedCountries, servedSentence,
} from "../src/lib/crashCountries.js";
import { countryOptions, crashSettings, finishEmail, complianceIssues, renderOfferPage, validateOrder } from "../src/lib/crashExplainer.js";

const now = new Date("2026-12-16T15:00:00Z");

describe("the country table", () => {
  it("has a rule, a law, a footer and a status for every country; DE/AT are no, the rest of the EU unchecked", () => {
    for (const c of Object.values(COUNTRIES)) {
      expect(c.rule.length).toBeGreaterThan(10);
      expect(c.law.length).toBeGreaterThan(3);
      expect(c.footer.optOut).toContain("{{UNSUBSCRIBE_URL}}");
      expect(["yes", "with-conditions", "no", "unchecked"]).toContain(c.allowed);
    }
    expect(COUNTRIES.US.allowed).toBe("yes");
    expect(COUNTRIES.DE.allowed).toBe("no");
    expect(COUNTRIES.AT.allowed).toBe("no");
    expect(COUNTRIES.NL.allowed).toBe("unchecked");
  });
});

describe("served countries are derived from the table", () => {
  it("lists exactly the yes / with-conditions countries", () => {
    const codes = servedCountries().map((c) => c.code);
    expect(codes).toEqual(Object.values(COUNTRIES).filter((c) => c.allowed === "yes" || c.allowed === "with-conditions").map((c) => c.code));
    expect(codes).toContain("US");
    expect(codes).not.toContain("DE");
    expect(codes).not.toContain("AU");
  });
  it("follows a change in the table on its own (sentence, form options, server check)", () => {
    const before = COUNTRIES.NZ.allowed;
    try {
      expect(isServed("NZ")).toBe(false);
      COUNTRIES.NZ.allowed = "yes";
      expect(isServed("NZ")).toBe(true);
      expect(servedSentence()).toContain("New Zealand");
      expect(countryOptions()).toMatch(/value="NZ" data-served="1"/);
    } finally { COUNTRIES.NZ.allowed = before; }
    expect(countryOptions()).toMatch(/value="NZ" data-served="0"/);
  });
});

describe("leadGate: role addresses written with a separator (17 Dec)", () => {
  it("lets new.clients@ and case-evaluation@ through, still refuses a person's name", () => {
    expect(leadGate({ country: "US", email: "new.clients@smithlaw.com" }).ok).toBe(true);
    expect(leadGate({ country: "US", email: "case-evaluation@smithlaw.com" }).ok).toBe(true);
    expect(leadGate({ country: "US", email: "jane.doe@smithlaw.com" })).toMatchObject({ ok: false, reason: expect.stringMatching(/persoonlijk/) });
  });
});

describe("leadGate", () => {
  const ev = { evidenceUrl: "https://firm.ca/contact", evidenceCheckedAt: now };
  it("never lets a no or unchecked country through", () => {
    expect(leadGate({ country: "DE", email: "info@kanzlei.de" }).ok).toBe(false);
    expect(leadGate({ country: "AT", email: "office@kanzlei.at", ...ev }).ok).toBe(false);
    expect(leadGate({ country: "AU", email: "info@firm.com.au", ...ev }).ok).toBe(false);
    expect(leadGate({ country: "FR", email: "contact@cabinet.fr", ...ev }).ok).toBe(false);
    expect(leadGate({ country: "XX", email: "info@x.com" }).ok).toBe(false);
  });
  it("US: allowed unless the page refuses unsolicited e-mail", () => {
    expect(leadGate({ country: "US", email: "intake@smithlaw.com" })).toEqual({ ok: true });
    expect(leadGate({ country: "US", email: "intake@smithlaw.com", noSolicitNotice: true }).ok).toBe(false);
  });
  it("Canada: needs the evidence URL and date, and no 'no unsolicited' statement", () => {
    expect(leadGate({ country: "CA", email: "info@firm.ca" }).ok).toBe(false);
    expect(leadGate({ country: "CA", email: "info@firm.ca", evidenceUrl: "https://firm.ca/contact" }).ok).toBe(false);
    expect(leadGate({ country: "CA", email: "info@firm.ca", ...ev })).toEqual({ ok: true });
    expect(leadGate({ country: "CA", email: "info@firm.ca", ...ev, noSolicitNotice: true }).ok).toBe(false);
  });
  it("UK and Ireland: only corporate firms (LLP, Ltd ...)", () => {
    expect(leadGate({ country: "GB", email: "info@firm.co.uk", ...ev }).ok).toBe(false);
    expect(leadGate({ country: "GB", email: "info@firm.co.uk", ...ev, legalForm: "LLP" })).toEqual({ ok: true });
    expect(leadGate({ country: "IE", email: "info@firm.ie", ...ev }).ok).toBe(false);
    expect(leadGate({ country: "IE", email: "info@firm.ie", ...ev, legalForm: "LLP" })).toEqual({ ok: true });
  });
  it("refuses a personal-looking address in every country", () => {
    expect(leadGate({ country: "US", email: "john.smith@smithlaw.com" }).ok).toBe(false);
  });
});

describe("evidence helpers", () => {
  it("spots a 'no unsolicited e-mail' statement", () => {
    expect(hasNoSolicitNotice("Please note: we do not accept unsolicited emails.")).toBe(true);
    expect(hasNoSolicitNotice("No solicitations.")).toBe(true);
    expect(hasNoSolicitNotice("Unsolicited emails are not accepted")).toBe(true);
    expect(hasNoSolicitNotice("Call us today about your car accident. info@smithlaw.com")).toBe(false);
  });
  it("reads the legal form from the firm's own page", () => {
    expect(detectLegalForm("Smith & Co LLP is authorised and regulated by the SRA. Registered number OC123456.")).toBe("LLP");
    expect(detectLegalForm("Jones Solicitors Limited, registered in England and Wales, company number 01234567")).toBe("Ltd");
    expect(detectLegalForm("Murphy & Partners, Solicitors, Dublin")).toBeNull();
  });
  it("knows the recipient's time zone", () => {
    expect(leadTimeZone("US", "CA")).toBe("America/Los_Angeles");
    expect(leadTimeZone("US", "TX")).toBe("America/Chicago");
    expect(leadTimeZone("CA", "BC")).toBe("America/Vancouver");
    expect(leadTimeZone("GB", null)).toBe("Europe/London");
    expect(leadTimeZone("US", null)).toBe("America/New_York");
  });
});

describe("e-mail footer per country", () => {
  const s = crashSettings({ postalAddress: "1 Main St, Austin, TX 78701" });
  it("US: ad notice + one-click opt-out placeholder; Canada: its contact and 60-day line, no US ad wording needed", () => {
    const us = finishEmail({ subject: "Crash animations", body: "Hello" }, s, "US");
    expect(us.body).toMatch(/commercial message/);
    expect(us.body).toContain("{{UNSUBSCRIBE_URL}}");
    expect(complianceIssues(us, s, "US")).toEqual([]);
    const ca = finishEmail({ subject: "Crash animations", body: "Hello" }, s, "CA");
    expect(ca.body).toMatch(/60 days/);
    expect(complianceIssues(ca, s, "CA")).toEqual([]);
  });
});

describe("the order form: country first, checked on the server", () => {
  const base = { firmName: "Kanzlei Muster", email: "info@kanzlei.de", caseSummary: "Left turn crash at Main and Oak, client northbound on green.", filesLink: "https://drive.google.com/x", confirmAuthorised: "on", confirmMinimised: "on", confirmTerms: "on" };
  it("needs a country", () => {
    const r = validateOrder(base);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error).toMatch(/country/i);
  });
  it("blocks a country we do not serve, politely, even when everything else is filled in", () => {
    for (const country of ["DE", "AU", "NL", "ZZ"]) {
      const r = validateOrder({ ...base, country });
      expect(r.ok).toBe(false);
      if (!r.ok) {
        expect(r.notServed?.code).toBe(country);
        expect(r.error).toMatch(/We don't serve firms in .* yet/);
      }
    }
  });
  it("accepts a served country", () => {
    expect(validateOrder({ ...base, country: "us" })).toMatchObject({ ok: true, order: { country: "US" } });
    expect(validateOrder({ ...base, country: "GB" }).ok).toBe(true);
  });
  it("the real offer page names the served countries near the top and at the form, with the select", async () => {
    const html = renderOfferPage(await readFile("src/crashExplainer/offer.html", "utf8"), crashSettings({}));
    expect(html).not.toMatch(/\{\{/);
    expect(html.split(servedSentence()).length - 1).toBeGreaterThanOrEqual(3);
    expect(html).toContain('<select name="country" required>');
    for (const c of servedCountries()) expect(html).toContain(`value="${c.code}" data-served="1"`);
    expect(html).toContain('value="DE" data-served="0"');
    expect(html).toContain('name="notifyConsent"');
    expect(html).toContain('src="/crash-explainer/order.js"');
  });
});
