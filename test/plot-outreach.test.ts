// PlotFlight outreach, the pure rules (25 Dec): its own warm-up, the country gate, what a draft must pass, the message
// with its own unsubscribe link, and what an incoming mail is.
import { describe, expect, it } from "vitest";
import * as po from "../src/lib/plotOutreach.js";

const ADDR = "PlotFlight, Vodickova 12, 110 00 Prague, Czech Republic";
const S = po.outreachSettings({ postalAddress: ADDR });
const DETAIL = { inMail: "15.2-acre tract in Blanco County", quote: "15.2 acres of wooded land in Blanco County, Texas", sourceUrl: "https://hillcountryland.com/listings/1" };
const BODY = `Hi Hill Country Land team,

I saw your 15.2-acre tract in Blanco County. Buyers who live far away often cannot tell from photos where a tract ends or how the ground runs.

We make a short 3D flyover of a parcel from official map data, without a drone: the boundary drawn in, the terrain, and a one-page fact sheet with the source of every fact. A land parcel is $99, and it arrives within 24 hours of payment.

Should I make a free preview still of this tract so you can judge it first?`;
const mail = (o: Partial<{ subject: string; body: string; details: unknown }> = {}) => ({ subject: "Your 15.2 acres in Blanco County", body: BODY, details: [DETAIL], ...o });
const issues = (o: Parameters<typeof mail>[0] = {}, s = S) => po.mailIssues(mail(o) as po.DraftMail, { name: "Hill Country Land", country: "US", language: "en" }, s);

describe("warm-up", () => {
  it("5,5,8,8,10,12,14,16,18,20, then 5 a week more, never above 50", () => {
    expect(Array.from({ length: 10 }, (_, i) => po.warmupCap(i + 1))).toEqual([5, 5, 8, 8, 10, 12, 14, 16, 18, 20]);
    expect([11, 15, 16, 20, 21, 36, 40, 41, 200].map(po.warmupCap)).toEqual([25, 25, 30, 30, 35, 50, 50, 50, 50]);
    expect(po.warmupCap(0)).toBe(0);
  });
  it("moves up only after a day that really used at least half its cap: waiting on drafts never earns volume", () => {
    expect(po.warmupDay([])).toBe(1);
    expect(po.warmupDay([5, 5])).toBe(3);
    expect(po.warmupDay([5, 1, 2])).toBe(2);
    expect(po.warmupDay([5, 3, 4])).toBe(4);
  });
  it("counts the day in New York, so a Pacific afternoon is still the same sending day", () => {
    expect(po.sendingDay(new Date("2027-01-05T00:30:00Z"))).toBe("2027-01-04");
  });
});

describe("postal address (CAN-SPAM)", () => {
  it("refuses empty, placeholders and an address without street, number or postcode", () => {
    for (const a of ["", "Prague, Czech Republic", "[address]", "Business address to follow 1, x 123", "Vodickova 12"]) expect(po.postalAddressIssue(a), a).toMatch(/postadres/);
    expect(po.postalAddressIssue(ADDR)).toBeNull();
  });
});

describe("country gate", () => {
  const p = { email: "info@notariaat-gent.be", country: "BE", legalForm: "BV" };
  it("US is open, everything else is closed until a rule is set, with the law in the reason", () => {
    expect(po.countryGate({ email: "jane@x.com", country: "US", legalForm: null }, S)).toEqual({ ok: true });
    const be = po.countryGate(p, S);
    expect(be.ok).toBe(false);
    if (!be.ok) expect(be.reason).toMatch(/België.*KB van 4 april 2003/);
    for (const c of ["NL", "FR", "CZ", "GB", "CA", "XX"]) expect(po.countryGate({ ...p, country: c }, S).ok, c).toBe(false);
  });
  it("with a rule: only a company, only an impersonal address; Germany and Austria stay closed whatever the setting says", () => {
    const s = po.outreachSettings({ countryRules: { BE: { basis: "KB 4 april 2003 art. 1, 2°: info@ van een rechtspersoon" }, DE: { basis: "zomaar iets van twintig tekens" } } });
    expect(po.countryGate(p, s)).toEqual({ ok: true });
    expect(po.countryGate({ ...p, legalForm: null }, s).ok).toBe(false);
    expect(po.countryGate({ ...p, email: "jan.peeters@notariaat-gent.be" }, s).ok).toBe(false);
    expect(po.countryGate({ ...p, country: "DE" }, s).ok).toBe(false);
  });
});

describe("time zones", () => {
  it("US from the state (needed), Europe from the country, an own zone wins, nonsense is refused", () => {
    expect(po.prospectZone("US", "TX", null)).toBe("America/Chicago");
    expect(po.prospectZone("US", "TX", "America/Denver")).toBe("America/Denver");
    expect(po.prospectZone("US", "", null)).toBeNull();
    expect(po.prospectZone("US", "ZZ", null)).toBeNull();
    expect(po.prospectZone("BE", null, null)).toBe("Europe/Brussels");
    expect(po.prospectZone("BR", null, null)).toBeNull();
    expect(po.prospectZone("US", "TX", "Mars/Base")).toBeNull();
  });
});

describe("draft checks", () => {
  it("passes an honest, specific, plain draft", () => expect(issues()).toEqual([]));
  it("needs at least one specific detail that is in the mail and has words of the source", () => {
    expect(issues({ details: [] }).join()).toMatch(/detail/);
    expect(issues({ details: "x" }).join()).toMatch(/detail/);
    expect(issues({ details: [{ ...DETAIL, inMail: "your ranch in Llano" }] }).join()).toMatch(/staat niet in de mail/);
    expect(issues({ details: [{ ...DETAIL, quote: "Beautiful property with great potential" }] }).join()).toMatch(/dekt/);
    expect(issues({ details: [{ ...DETAIL, sourceUrl: "ftp://x" }] }).join()).toMatch(/bron/);
  });
  it.each([
    ["guaranteed to sell", "We guarantee it.", /bewijzen/],
    ["results", "Listings like this sell faster.", /bewijzen/],
    ["percentages", "Buyers click 40% more.", /bewijzen/],
    ["reviews", "Our clients love it.", /bewijzen/],
    ["superlatives", "We are the leading studio.", /bewijzen/],
    ["a drone we do not fly", "You get drone footage of the land.", /drone/],
    ["survey accuracy", "The boundary is survey-accurate.", /bewijzen/],
    ["a free video", "The video is free.", /gratis/],
    ["an invented price", "It costs $75.", /\$75/],
    ["a number nobody sourced", "It has 1,200 feet of road frontage.", /1,200/],
    ["html", "<b>Hello</b>", /platte tekst/],
    ["markdown links", "[site](https://plotflight.com)", /platte tekst/],
    ["another site", "See https://example.org/x", /link/],
    ["two links", "https://plotflight.com/pricing and https://plotflight.com/order", /link/],
  ])("refuses %s", (_n, extra, re) => expect(issues({ body: `${BODY}\n\n${extra}` }).join(" | ")).toMatch(re));
  it("lets a mail say honestly that it is not drone footage, and still refuses the claim that we fly", () => {
    const about = (line: string) => issues({ body: `${BODY}\n\n${line}` }).filter((x: string) => /drone/.test(x));
    for (const ok of ["It is not drone footage.", "The picture is not from a drone.", "It was not made with a drone."]) expect(about(ok), ok).toEqual([]);
    for (const bad of ["Our drone films your land.", "You get drone footage."]) expect(about(bad), bad).toHaveLength(1);
  });
  it("24 hours only counted from payment", () => {
    expect(issues({ body: BODY.replace("within 24 hours of payment", "within 24 hours") }).join()).toMatch(/24 uur/);
  });
  it("length and subject", () => {
    expect(issues({ body: "Hi, 15.2-acre tract in Blanco County." }).join()).toMatch(/kort/);
    expect(issues({ body: `${BODY} ${"word ".repeat(80)}` }).join()).toMatch(/lang/);
    for (const subject of ["Re: your land", "FREE VIDEO NOW", "Hi", "x".repeat(80), "Act now!"]) expect(issues({ subject }).join(), subject).toMatch(/onderwerp/);
  });
  it("without a postal address the draft cannot be approved, and says so in Dutch", () => {
    expect(issues({}, po.outreachSettings({})).join()).toMatch(/postadres.*CAN-SPAM/);
  });
});

describe("the message", () => {
  const m = po.buildPlotMessage({ to: "info@x.com", subject: "A\r\nBcc: evil@x.com", body: BODY, token: "tok_1234567890", mailId: "m1", from: "hello@plotflight.com", s: S, language: "en" });
  it("carries our own sender, footer, address and one-click headers on plotflight.com, nothing of Crash Explainer", () => {
    expect(m.from).toBe('"Jarne, PlotFlight" <hello@plotflight.com>');
    expect(m.subject).not.toMatch(/[\r\n]/);
    expect(m.text).toContain(ADDR);
    expect(m.text).toContain("This is a commercial message (advertisement).");
    expect(m.text).toContain("Who we are and how to check us: https://plotflight.com/about");   // (Jarne, 29 Dec: it must not look like a scam)
    expect(m.text).toContain("https://plotflight.com/u/tok_1234567890");
    expect(m.text).not.toContain("{{");
    expect(m.headers["List-Unsubscribe"]).toBe("<mailto:hello@plotflight.com?subject=unsubscribe%20tok_1234567890>, <https://plotflight.com/u/tok_1234567890>");
    expect(m.headers["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
    expect(m.headers["X-PlotFlight-Mail-Id"]).toBe("m1");
    expect(JSON.stringify(m)).not.toMatch(/crash/i);
  });
});

describe("the source of a detail", () => {
  it("finds the quote in the page's visible text, whatever the markup and spacing, never in a script", () => {
    const html = "<h1>15.2&nbsp;acres of <b>wooded</b>\n land in Blanco County, Texas</h1><script>var x='secret 99 acres'</script>";
    expect(po.quoteOnPage(DETAIL.quote, html)).toBe(true);
    expect(po.quoteOnPage("secret 99 acres", html)).toBe(false);
    expect(po.quoteOnPage("", html)).toBe(false);
  });
});

describe("incoming mail", () => {
  const raw = (h: string, b: string) => `${h}\r\n\r\n${b}`;
  it("a reply that quotes our footer is a reply, not an unsubscribe", () => {
    const m = po.readInbound(raw("From: Jane <jane@land.com>\r\nSubject: Re: Your 15.2 acres\r\nIn-Reply-To: <a@b>", "Sounds good, send it.\r\n\r\nOn Mon, Jan 4, 2027 PlotFlight wrote:\r\n> reply \"unsubscribe\"; we will not e-mail you again."));
    expect(m).toMatchObject({ kind: "reply", from: "jane@land.com", refs: ["<a@b>"] });
    expect(m.text).toBe("Sounds good, send it.");
  });
  it("keeps an answer written under the quote, and drops an unmarked quote", () => {
    expect(po.ownWords("> our mail\n> unsubscribe\n\nPlease unsubscribe me")).toBe("Please unsubscribe me");
    expect(po.ownWords("Yes\nOn Mon, Jan 4, 2027 at 9:00\nJarne <a@b> wrote:\n\nreply unsubscribe")).toBe("Yes");
    expect(po.ownWords("On Monday I can call you.")).toBe("On Monday I can call you.");
  });
  it("reads an unsubscribe in the words or in the subject token", () => {
    expect(po.readInbound(raw("From: a@b.com\r\nSubject: Re: x", "Please remove me from your list")).kind).toBe("unsubscribe");
    expect(po.readInbound(raw("From: a@b.com\r\nSubject: unsubscribe tok_1234567890", ""))).toMatchObject({ kind: "unsubscribe", token: "tok_1234567890" });
  });
  it("a bounce, a complaint, an out-of-office and a DMARC report are told apart", () => {
    const dsn = raw("From: mailer-daemon@googlemail.com\r\nSubject: Delivery Status Notification\r\nContent-Type: multipart/report; report-type=delivery-status", "Final-Recipient: rfc822; info@x.com\r\nStatus: 5.1.1\r\nDiagnostic-Code: smtp; 550 5.1.1 user unknown\r\n\r\nX-PlotFlight-Mail-Id: m1");
    expect(po.readInbound(dsn)).toMatchObject({ kind: "hard_bounce", recipient: "info@x.com", mailId: "m1", detail: "5.1.1 smtp; 550 5.1.1 user unknown" });
    expect(po.readInbound(raw("From: fbl@isp.com\r\nContent-Type: multipart/report; report-type=feedback-report", "Feedback-Type: abuse\r\nOriginal-Rcpt-To: info@x.com")).kind).toBe("complaint");
    expect(po.readInbound(raw("From: a@b.com\r\nAuto-Submitted: auto-replied\r\nSubject: Out of office", "I am away; to unsubscribe...")).kind).toBe("auto_reply");
    expect(po.readInbound(raw("From: noreply-dmarc-support@google.com\r\nSubject: Report domain: plotflight.com Submitter: google.com", "x")).kind).toBe("report");
  });
  it("decodes base64, quoted-printable, multipart and encoded subjects into readable text", () => {
    const b64 = Buffer.from("Grüße, bitte senden", "utf8").toString("base64");
    const m = po.readInbound(raw('From: a@b.com\r\nSubject: =?UTF-8?B?R3LDvMOfZQ==?=\r\nContent-Type: multipart/alternative; boundary="B1"', `--B1\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n${b64}\r\n--B1\r\nContent-Type: text/html\r\n\r\n<p>x</p>\r\n--B1--`));
    expect(m.subject).toBe("Grüße");
    expect(m.text).toBe("Grüße, bitte senden");
    expect(po.readInbound(raw("From: a@b.com\r\nSubject: =?iso-8859-1?Q?Caf=E9_x?=\r\nContent-Type: text/plain; charset=iso-8859-1\r\nContent-Transfer-Encoding: quoted-printable", "Caf=E9 long =\r\nline")).text).toBe("Café long line");
    expect(po.readInbound(raw("From: a@b.com\r\nSubject: x\r\nContent-Type: text/html", "<style>p{}</style><p>Yes &amp; thanks</p>")).text).toBe("Yes & thanks");
  });
  it("an unsubscribe hidden in base64 is still an unsubscribe", () => {
    expect(po.readInbound(raw("From: a@b.com\r\nSubject: Re: x\r\nContent-Type: text/plain\r\nContent-Transfer-Encoding: base64", Buffer.from("take me off your list").toString("base64"))).kind).toBe("unsubscribe");
  });
});
