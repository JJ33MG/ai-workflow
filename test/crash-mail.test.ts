// Crash Explainer mails (17 Dec, Verbeterlijst #1: 17 cold e-mails, 0 replies). The first e-mails were 110-125 words,
// carried a link, two questions and the full price list. Current evidence on cold B2B e-mail (sources in
// src/lib/crashMail.ts): under ~80 words, no link in the first touch (links halved replies from Microsoft-hosted
// inboxes in one A/B), one easy question, a short specific subject, and one follow-up (follow-ups bring ~42% of replies).
// Every claim stays honest: illustrative, not an expert reconstruction; only facts the studio really offers.
import { describe, expect, it } from "vitest";
import { complianceIssues, crashSettings, finishEmail } from "../src/lib/crashExplainer.js";
import {
  FIRST_MAX_WORDS, FOLLOW_UP_BUSINESS_DAYS, SUBJECT_MAX, draftPrompt, draftStyleIssues, focusPhrase, followUpDue,
  followUpDueDate, followUpEmail, practiceFocus, wordCount,
} from "../src/lib/crashMail.js";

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
    expect(f.body).toMatch(/Monday/);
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
