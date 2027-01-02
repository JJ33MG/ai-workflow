// Crash Explainer mails (17 Dec, Verbeterlijst #1: 17 cold e-mails, 0 replies). The first e-mails were 110-125 words,
// carried a link, two questions and the full price list. Current evidence on cold B2B e-mail (sources in
// src/lib/crashMail.ts): under ~80 words, no link in the first touch (links halved replies from Microsoft-hosted
// inboxes in one A/B), one easy question, a short specific subject, and one follow-up (follow-ups bring ~42% of replies).
// Every claim stays honest: illustrative, not an expert reconstruction; only facts the studio really offers.
import { describe, expect, it } from "vitest";
import { complianceIssues, crashSettings, finishEmail } from "../src/lib/crashExplainer.js";
import {
  DRAFT_VARIANTS, FIRST_MAX_WORDS, FOLLOW_UP_BUSINESS_DAYS, SUBJECT_MAX, V2_MAX_WORDS, V2_SUBJECT_MAX, demoFor, draftPrompt,
  draftStyleIssues, draftVariant, focusPhrase, followUpDue, followUpDueDate, followUpEmail, practiceFocus, shortFirmName, wordCount,
} from "../src/lib/crashMail.js";
import { draftSystem } from "../src/lib/crashExplainer.js";

const s = crashSettings({ postalAddress: "Crash Explainer, 1 Main St, Austin, TX 78701", senderName: "Jarne · Crash Explainer" });

describe("practiceFocus: what the firm's own site says it handles", () => {
  it("picks the crash type the site names most; the firm's name weighs more", () => {
    expect(practiceFocus("<p>Truck accident lawyers. 18-wheeler accidents. Car accidents too.</p>")).toBe("truck");
    expect(practiceFocus("<p>Car accident? Auto accident attorneys. Motorcycle accident.</p>")).toBe("car");
    expect(practiceFocus("<p>Car accidents. Car accidents.</p>", "Smith Motorcycle Accident Lawyers")).toBe("motorcycle");
    expect(practiceFocus("<script>var a='truck accident truck accident'</script><p>Wills and estates</p>")).toBeNull();
    expect(focusPhrase("truck")).toBe("truck crash cases");
    expect(focusPhrase(null)).toBe("crash cases");
  });
});

describe("draftPrompt: the facts the model may personalise with", () => {
  it("gives firm, city, state and focus, and never the firm's website", () => {
    const p = draftPrompt({ firmName: "Hill & Ray", city: "Tampa", state: "FL", country: "US", focus: "motorcycle", website: "https://hillray.test" }, "United States");
    expect(p).toMatch(/Hill & Ray/);
    expect(p).toMatch(/Tampa, FL/);
    expect(p).toMatch(/motorcycle crash cases/);
    expect(p).not.toMatch(/hillray\.test/);
  });
  it("British spelling outside the US", () => {
    expect(draftPrompt({ firmName: "X LLP", city: null, state: null, country: "GB", focus: null }, "United Kingdom")).toMatch(/British spelling/);
  });
});

describe("draftStyleIssues: the first e-mail's shape before it may be approved by itself", () => {
  const good = {
    subject: "Tampa motorcycle crash cases",
    body: "Hi Hill & Ray team,\n\nWhen a motorcycle case turns on who moved first, a short illustrative animation can show it in seconds. We build them only from the facts you send (police report, photos), label each one \"Illustrative animation - not to scale\", and charge $390 with a first draft in 72 hours.\n\nWould a short demo be useful?",
  };
  it("a short, link-free e-mail with one closing question passes", () => {
    expect(wordCount(good.body)).toBeLessThanOrEqual(FIRST_MAX_WORDS);
    expect(draftStyleIssues(good)).toEqual([]);
  });
  it("flags a link, a long body, two questions or none, and a long subject", () => {
    expect(draftStyleIssues({ ...good, body: good.body.replace("Would", "Demos: https://crashexplainer.com. Would") })).toContain("has a link (none in the first e-mail)");
    expect(draftStyleIssues({ ...good, body: `${good.body.replace(/\n\nWould.*$/, "")} ${"word ".repeat(80)}\n\nWould a short demo be useful?` })).toContain(`longer than ${FIRST_MAX_WORDS} words`);
    expect(draftStyleIssues({ ...good, body: `${good.body} Or do you have a case?` })).toContain("must end with exactly one question");
    expect(draftStyleIssues({ ...good, body: good.body.replace("?", ".") })).toContain("must end with exactly one question");
    expect(draftStyleIssues({ ...good, subject: "x".repeat(SUBJECT_MAX + 1) })).toContain(`subject over ${SUBJECT_MAX} characters`);
  });
});

describe("follow-up after 4 business days (in the recipient's time zone)", () => {
  it("counts weekdays only, skips the days around Christmas and New Year", () => {
    expect(FOLLOW_UP_BUSINESS_DAYS).toBe(4);
    // Mon 14 Dec 2026, 10:00 New York -> Fri 18 Dec
    expect(followUpDueDate(new Date("2026-12-14T15:00:00Z"), "America/New_York")).toBe("2026-12-18");
    // Thu 17 Dec -> Fri 18, Mon 21, Tue 22, Wed 23
    expect(followUpDueDate(new Date("2026-12-17T15:00:00Z"), "America/New_York")).toBe("2026-12-23");
    // Mon 21 Dec -> Tue 22, Wed 23, (24/25 off) Mon 28, Tue 29
    expect(followUpDueDate(new Date("2026-12-21T15:00:00Z"), "America/Los_Angeles")).toBe("2026-12-29");
    // 23:30 Friday in Los Angeles is already Saturday in UTC: the local date counts
    expect(followUpDueDate(new Date("2026-12-12T07:30:00Z"), "America/Los_Angeles")).toBe("2026-12-17");
  });
  it("is due from that local date on, never earlier", () => {
    const sent = new Date("2026-12-14T15:00:00Z");
    expect(followUpDue(sent, new Date("2026-12-17T20:00:00Z"), "America/New_York")).toBe(false);
    expect(followUpDue(sent, new Date("2026-12-18T14:00:00Z"), "America/New_York")).toBe(true);
  });
  it("the follow-up is short, honest, link-free, keeps the subject (no fake Re:) and passes the compliance check", () => {
    const f = followUpEmail({ subject: "Tampa motorcycle crash cases", sentAt: new Date("2026-12-14T15:00:00Z") }, { firmName: "Hill & Ray", focus: "motorcycle", country: "US" }, "America/New_York");
    expect(f.subject).toBe("Tampa motorcycle crash cases");
    expect(f.body).toMatch(/^Hi Hill & Ray team,/);
    // 29 Dec: no weekday: a paused mailbox sends it days later
    expect(f.body).not.toMatch(/(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day/);
    expect(f.body).toMatch(/illustrat/i);
    expect(wordCount(f.body)).toBeLessThanOrEqual(70);
    expect(draftStyleIssues(f)).toEqual([]);
    expect(f.body).not.toMatch(/guarantee|settle(d|ment) for|win|expert reconstruction (shows|proves)/i);
    const done = finishEmail(f, s, "US");
    expect(complianceIssues(done, s, "US")).toEqual([]);
    expect(done.body).toMatch(/commercial message/);
    expect(done.body).toMatch(/Unsubscribe/);
  });
});

// 21 Dec (Jarne: "de e-mail zo aantrekkelijk mogelijk maken voor de advocaten"): a second version of the first e-mail,
// tested against the current one (v1) on our own replies instead of replacing it. Sources in src/lib/crashMail.ts.
describe("A/B: which version of the first e-mail a lead gets", () => {
  it("is stable per lead and splits leads about half and half", () => {
    expect(DRAFT_VARIANTS).toEqual(["v1", "v2"]);
    expect(draftVariant("clx123")).toBe(draftVariant("clx123"));
    const ids = Array.from({ length: 1000 }, (_, i) => `cm${i.toString(36)}lead${i * 7919}`);
    const v2 = ids.filter((id) => draftVariant(id) === "v2").length;
    expect(v2).toBeGreaterThan(420);
    expect(v2).toBeLessThan(580);
  });
});

describe("shortFirmName: the name a person would use in a greeting", () => {
  it("drops a phone number and a legal form glued on, and never leaves just a state or a plain word (30 Dec)", () => {
    expect(shortFirmName("The Friedman Law Firm, P.A. (561) 394-8235")).toBe("Friedman");
    expect(shortFirmName("Ibezim Law Offices,p.c.")).toBe("Ibezim");
    expect(shortFirmName("James J Reddan, Esq Pc")).toBe("James J Reddan");
    expect(shortFirmName("Alabama Truck Crash Lawyers, P.C.")).toBe("Alabama Truck Crash Lawyers");
    expect(shortFirmName("Beach Injury Lawyers, LLC")).toBe("Beach Injury Lawyers");
    expect(shortFirmName("Facchetti Accident & Injury Lawyers of Burbank")).toBe("Facchetti");
    expect(shortFirmName("Sloat, Nicholson & Hoover, P.C.- Personal Injury Attorneys")).toBe("Sloat, Nicholson & Hoover");   // 31 Dec
    expect(shortFirmName("Larson & King")).toBe("Larson & King");
    expect(shortFirmName("The Auto Accident Attorneys Group")).toBe("Auto Accident Attorneys Group");
    expect(shortFirmName("Attorney Patrick J. Mcgrath")).toBe("Patrick J. Mcgrath");
  });
  it("drops legal forms, 'The', 'Law Offices of' and tails after a dash", () => {
    expect(shortFirmName("Law Offices of James G. Graver, P.A.")).toBe("James G. Graver");
    expect(shortFirmName("The Law Offices of Scott Sobol")).toBe("Scott Sobol");
    expect(shortFirmName("Sawko & Burroughs PC")).toBe("Sawko & Burroughs");
    expect(shortFirmName("Mullen & Mullen Law Firm")).toBe("Mullen & Mullen");
    expect(shortFirmName("Jones, Skelton & Hochuli, P.L.C.")).toBe("Jones, Skelton & Hochuli");
    expect(shortFirmName("Doe & Roe P.L.L.C.")).toBe("Doe & Roe");
    expect(shortFirmName("Doe & Roe, L.L.C.")).toBe("Doe & Roe");
    expect(shortFirmName("The Doan Law Firm")).toBe("Doan");
    expect(shortFirmName("Best Law Center")).toBe("Best Law Center");
    expect(shortFirmName("Rod Ponton Attorney At Law - Big Bend Law")).toBe("Rod Ponton");
    expect(shortFirmName("Wooten, Kimbrough, Damaso & Dennis")).toBe("Wooten, Kimbrough, Damaso & Dennis");
    expect(shortFirmName("Hill & Ray, LLP")).toBe("Hill & Ray");
    expect(shortFirmName("The Law Firm")).toBe("The Law Firm");   // never left empty
  });
});

describe("demoFor: the demo closest to the cases the firm's site names", () => {
  const demos = [
    { title: "Demo 1 · Left-turn failure to yield (T-bone)", url: "a" },
    { title: "Demo 2 · Rear-end at a red light", url: "b" },
    { title: "Demo 3 · Highway lane-change sideswipe", url: "c" },
    { title: "Demo 4 · Rolling through a stop sign", url: "d" },
  ];
  it("picks by crash type and gives a plain title", () => {
    expect(demoFor("truck", demos)).toBe("highway lane-change sideswipe");
    expect(demoFor("motorcycle", demos)).toBe("left-turn crash");
    expect(demoFor("motorcycle", [...demos, { title: "Demo 6 · Left turn across a motorcycle" }])).toBe("left turn across a motorcycle");
    expect(demoFor("car", demos)).toBe("left-turn crash");
    expect(demoFor("rideshare", demos)).toBe("rear-end at a red light");
    expect(demoFor(null, demos)).toBe("left-turn crash");
    expect(demoFor("truck", [])).toBeNull();
  });
});

describe("draftPrompt v2: adds the greeting name and the demo; v1 stays as it was", () => {
  const lead = { firmName: "The Doan Law Firm", city: "Houston", state: "TX", country: "US", focus: "truck" };
  it("v1 is unchanged", () => {
    expect(draftPrompt(lead, "United States")).toBe(draftPrompt(lead, "United States", "v1"));
    expect(draftPrompt(lead, "United States")).not.toMatch(/Greet them as|Demo to offer/);
  });
  it("v2 names the greeting and the demo", () => {
    const p = draftPrompt(lead, "United States", "v2", "highway lane-change sideswipe");
    expect(p).toMatch(/Greet them as: Hi Doan team,/);
    expect(p).toMatch(/Demo to offer: highway lane-change sideswipe/);
    expect(p).toMatch(/truck crash cases/);
  });
});

describe("draftStyleIssues v2: tighter shape, says it is an illustration, no court claims", () => {
  const v2 = {
    subject: "Houston truck cases",
    body: "Hi Doan Law Firm team,\n\nWhen fault is disputed on a truck case in Houston, the adjuster usually gets the crash as text and a police sketch.\n\nWe turn the report, diagram and photos into a short top-down animation for the demand package: $390, first draft in 72 hours. It is labeled as an illustration, not an expert reconstruction.\n\nShould I send our lane-change demo?",
  };
  it("a good v2 passes", () => {
    expect(wordCount(v2.body)).toBeLessThanOrEqual(V2_MAX_WORDS);
    expect(draftStyleIssues(v2, "v2")).toEqual([]);
  });
  it("flags a long subject, a long body, no illustration label and court claims", () => {
    expect(draftStyleIssues({ ...v2, subject: "Houston disputed-fault truck crash case files" }, "v2")).toContain(`subject over ${V2_SUBJECT_MAX} characters`);
    expect(draftStyleIssues({ ...v2, body: v2.body.replace("Should", `${"word ".repeat(30)}Should`) }, "v2")).toContain(`longer than ${V2_MAX_WORDS} words`);
    expect(draftStyleIssues({ ...v2, body: v2.body.replace("as an illustration", "clearly") }, "v2")).toContain("does not say it is an illustration");
    expect(draftStyleIssues({ ...v2, body: v2.body.replace("It is labeled", "Court-ready and labeled") }, "v2")).toContain("claims court use (admissible, court-ready)");
    expect(draftStyleIssues({ ...v2, body: v2.body.replace("It is labeled", "Admissible and labeled") })).toContain("claims court use (admissible, court-ready)");
  });
});

describe("draftSystem: the instructions per version", () => {
  it("v2 keeps the honest limits and the no-link rule and uses only facts from the site", () => {
    const t = draftSystem("v2");
    expect(t).toMatch(/\$390/);
    expect(t).toMatch(/72 hours/);
    expect(t).toMatch(/not an expert reconstruction/);
    expect(t).toMatch(/NO links/);
    expect(t).toMatch(/still from .* own crash within 24 hours/);
    expect(draftSystem("v1")).toMatch(/50-80 words/);
    expect(draftSystem("v1")).not.toBe(t);
  });
});

describe("follow-up wording (24 Dec, Claude's mail read)", () => {
  it("greets with the short firm name and says 'how the crash happened' without a focus", () => {
    const f = followUpEmail({ subject: "s", sentAt: new Date("2026-12-17T15:00:00Z") }, { firmName: "The Allen Firm, PLLC", country: "US" }, "America/Chicago");
    expect(f.body).toMatch(/^Hi Allen Firm team,/);
    expect(f.body).toContain("how the crash happened");
    expect(f.body).not.toContain("crash case happened");
  });
});
