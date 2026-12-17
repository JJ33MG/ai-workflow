// Crash Explainer pre-send address check (17 Dec: 2 of the first 5 e-mails hard-bounced and paused the only mailbox).
// Free checks only: syntax, placeholder and disposable domains, "seen on the firm's own site", and a DNS MX lookup.
// Never an SMTP probe (that itself hurts the sending domain) and never a paid verification API.
import { describe, expect, it } from "vitest";
import { addressIssue, mxIssue, verifyAddress, type MxLookup } from "../src/lib/crashVerify.js";

const dnsErr = (code: string) => Object.assign(new Error(code), { code });
const mxOf = (map: Record<string, { exchange: string; priority: number }[] | string>): MxLookup => async (d) => {
  const v = map[d];
  if (v === undefined) throw dnsErr("ENOTFOUND");
  if (typeof v === "string") throw dnsErr(v);
  return v;
};
const google = [{ exchange: "aspmx.l.google.com", priority: 1 }];
const lead = (email: string, o: Partial<{ sourceUrl: string; evidenceUrl: string | null; website: string }> = {}) => {
  const d = email.split("@")[1];
  return { email, website: o.website ?? `https://${d}`, sourceUrl: o.sourceUrl ?? `https://www.${d}/contact`, evidenceUrl: o.evidenceUrl ?? null };
};

describe("addressIssue (pure)", () => {
  it("passes a role address published on the firm's own site", () => {
    expect(addressIssue(lead("intake@smithinjury.com"))).toBeNull();
    expect(addressIssue(lead("info@mail.smithinjury.com", { sourceUrl: "https://smithinjury.com/" }))).toBeNull();
  });
  it("refuses bad syntax", () => {
    for (const e of ["info@@x.com", "info@x", ".info@x.com", "in..fo@x.com", "info.@x.com", "info@-x.com", "info@x..com", `${"a".repeat(65)}@x.com`, "info@x.c"])
      expect(addressIssue(lead(e, { sourceUrl: "https://x.com/" })), e).toMatch(/ongeldig/);
  });
  it("refuses placeholder, no-reply and disposable addresses", () => {
    expect(addressIssue(lead("info@example.com"))).toMatch(/voorbeeld|placeholder/);
    expect(addressIssue(lead("info@yourdomain.com"))).toMatch(/voorbeeld|placeholder/);
    expect(addressIssue(lead("noreply@smithinjury.com"))).toMatch(/no-reply/);
    expect(addressIssue(lead("your@smithinjury.com"))).toMatch(/voorbeeld|placeholder/);
    expect(addressIssue(lead("info@mailinator.com"))).toMatch(/wegwerp/);
    expect(addressIssue(lead("abc@sentry.wixpress.com"))).toMatch(/voorbeeld|placeholder/);
  });
  it("refuses an address never seen on the firm's own site (a guessed info@ for another domain)", () => {
    expect(addressIssue(lead("info@smithinjury.com", { sourceUrl: "https://www.avvo.com/attorneys/smith", website: "https://smithinjury.com" }))).toMatch(/eigen site/);
    expect(addressIssue(lead("info@smithinjury.com", { sourceUrl: "https://other-firm.com/contact" }))).toMatch(/eigen site/);
    // the evidence page counts too
    expect(addressIssue(lead("info@smithinjury.com", { sourceUrl: "https://x.test/", evidenceUrl: "https://smithinjury.com/contact" }))).toBeNull();
  });
});

describe("mxIssue (DNS, faked)", () => {
  it("ok with a real MX", async () => {
    expect(await mxIssue("smithinjury.com", mxOf({ "smithinjury.com": google }))).toBeNull();
  });
  it("permanent: no such domain, no MX record, null MX, parked or local mail host", async () => {
    expect(await mxIssue("gone.com", mxOf({}))).toMatchObject({ permanent: true, reason: expect.stringMatching(/bestaat niet/) });
    expect(await mxIssue("web.com", mxOf({ "web.com": "ENODATA" }))).toMatchObject({ permanent: true, reason: expect.stringMatching(/geen MX/) });
    expect(await mxIssue("e.com", mxOf({ "e.com": [] }))).toMatchObject({ permanent: true, reason: expect.stringMatching(/geen MX/) });
    expect(await mxIssue("n.com", mxOf({ "n.com": [{ exchange: "", priority: 0 }] }))).toMatchObject({ permanent: true, reason: expect.stringMatching(/null MX/) });
    expect(await mxIssue("p.com", mxOf({ "p.com": [{ exchange: "mx.sedoparking.com", priority: 10 }] }))).toMatchObject({ permanent: true, reason: expect.stringMatching(/geparkeerd/) });
    expect(await mxIssue("l.com", mxOf({ "l.com": [{ exchange: "localhost", priority: 10 }] }))).toMatchObject({ permanent: true });
  });
  it("temporary: a DNS time-out or server failure is not held against the address", async () => {
    expect(await mxIssue("slow.com", mxOf({ "slow.com": "ETIMEOUT" }))).toMatchObject({ permanent: false });
    expect(await mxIssue("sf.com", mxOf({ "sf.com": "ESERVFAIL" }))).toMatchObject({ permanent: false });
  });
});

describe("verifyAddress", () => {
  const mx = mxOf({ "smithinjury.com": google, "dead.com": "ENODATA" });
  it("passes only when every check passes", async () => {
    expect(await verifyAddress(lead("intake@smithinjury.com"), { mx })).toEqual({ ok: true, mailHost: "google" });
    expect(await verifyAddress(lead("intake@dead.com"), { mx })).toMatchObject({ ok: false, permanent: true });
  });
  it("a domain that hard-bounced before is refused for every address on it", async () => {
    expect(await verifyAddress(lead("intake@smithinjury.com"), { mx, bouncedDomains: new Set(["smithinjury.com"]) })).toMatchObject({ ok: false, permanent: true, reason: expect.stringMatching(/bounce/) });
  });
  it("pure checks come first: no DNS lookup for an address that already fails", async () => {
    let looked = 0;
    const r = await verifyAddress(lead("info@example.com"), { mx: async () => { looked++; return google; } });
    expect(r.ok).toBe(false);
    expect(looked).toBe(0);
  });
});
