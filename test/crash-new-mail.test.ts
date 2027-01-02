// The new first mail of 29 Dec (lib/crashNewMail.ts): fixed text, one real demo still inside the mail, one link to the page
// where that demo plays. Pure; the pipeline is in
// crash-new-mail-db.test.ts.
import { describe, expect, it } from "vitest";
import { complianceIssues, crashSettings, finishEmail } from "../src/lib/crashExplainer.js";
import { draftStyleIssues, shortFirmName, wordCount } from "../src/lib/crashMail.js";
import { DEMO_LINK, NEW_MAIL_MAX_WORDS, PF_SAMPLE_LINK, STILLS, demoMissing, firstMail, followUpMail, isNewMail, newVariant, pfFirstMail } from "../src/lib/crashNewMail.js";
import { buildMessage } from "../src/lib/crashSending.js";
import { pfStyleIssues } from "../src/lib/productFailure.js";

const s = crashSettings({ postalAddress: "1 Main St, Austin, TX 78701", senderName: "Jarne · Crash Explainer", demos: [{ title: "Demo 1 · Left-turn failure to yield (T-bone)", url: "https://x.test/a.mp4" }] });
const lead = { firmName: "The Doan Law Firm", focus: "truck" };
const mailbox = { address: "jarne@crashexplainer.com", displayName: "Jarne · Crash Explainer" };
const send = (body: string, variant?: string | null) => buildMessage({ mailbox, to: "a@b.test", subject: "S", body, token: "tok_1234567890", emailId: "e1", variant });

describe("the new first mail (text)", () => {
  it("is short, names what the firm's own site lists, shows the demo as a demo and says where to ask for the free still", () => {
    for (const focus of ["truck", "motorcycle", "rideshare", "pedestrian", "bicycle", "car", null]) {
      const m = firstMail({ ...lead, focus }, s);
      expect(wordCount(m.body)).toBeLessThanOrEqual(NEW_MAIL_MAX_WORDS);
      expect(draftStyleIssues(m, "v4")).toEqual([]);
      expect(complianceIssues(finishEmail(m, s), s)).toEqual([]);
      expect(m.body).toContain("invented scenario");
      expect(m.body).toContain(DEMO_LINK);
      // 1 Jan: 0 replies on 45 mails, and the mail ended on a statement. It ends on one question a "yes" answers.
      expect(m.body.match(/\?/g)).toHaveLength(1);
      expect(m.body).toMatch(/\? A yes is enough\.$/);
    }
    expect(firstMail(lead, s).body).toMatch(/^Hi Doan team,\n\nYour website lists truck accident cases\. /);
    expect(firstMail({ ...lead, focus: null }, s).body).not.toContain("Your website");
  });
  it("shows a truck or motorcycle firm that demo: its page, its length and its still, and the left turn while it is missing", () => {
    const all = crashSettings({ postalAddress: "1 Main St, Austin, TX 78701", demos: [...s.demos, { title: "Demo 5 · Truck right turn, car alongside", url: "https://x.test/t.mp4" }, { title: "Demo 6 · Left turn across a motorcycle", url: "https://x.test/m.mp4" }] });
    for (const [focus, sec] of [["truck", 41], ["motorcycle", 38]] as const) {
      const m = firstMail({ ...lead, focus }, all), f = followUpMail({ ...lead, focus }, "S", all), link = `${DEMO_LINK}/${focus}`;
      for (const b of [m.body, f.body]) { expect(b).toContain(`${sec}-second demo (invented scenario)`); expect(b).toContain(link); expect(isNewMail(b)).toBe(true); }
      expect(draftStyleIssues(m, "v4")).toEqual([]);
      expect(complianceIssues(finishEmail(m, all), all)).toEqual([]);
      const mail = send(m.body, "v4");
      expect(mail.attachments![0].filename).toContain(focus); expect(mail.html).toContain(`href="${link}"`);
      expect(firstMail({ ...lead, focus }, s).body).toContain("43-second");
    }
    expect(firstMail({ ...lead, focus: "car" }, all).body).toMatch(/demo\n/);
    expect(send(firstMail({ ...lead, focus: "car" }, all).body, "v4").attachments![0].filename).toBe("demo-left-turn.jpg");
  });
  it("takes the price from the settings and uses American spelling", () => {
    const p = crashSettings({ packages: [{ id: "single", name: "Single case", cases: 1, priceUsdCents: 45_000 }] });
    expect(firstMail(lead, p).body).toContain(`$${p.packages[0].priceUsdCents / 100}`);
    for (const b of [firstMail(lead, s).body, followUpMail(lead, "S", s).body, pfFirstMail("Germer", { priceFromUsd: 2900, priceToUsd: 5900 }).body]) expect(b).not.toMatch(/labelled|visualis|colour|centre|signalis/);
  });
  it("the checks catch what must not leave", () => {
    const m = firstMail(lead, s);
    const bad = (body: string) => draftStyleIssues({ subject: m.subject, body }, "v4");
    expect(bad(m.body.replace(DEMO_LINK, "https://other.com/x")).join()).toMatch(/link/);
    expect(bad(`${m.body} ${DEMO_LINK}`).join()).toMatch(/link/);
    expect(bad(m.body.replace("invented scenario", "recent case")).join()).toMatch(/invented/);
    expect(bad(m.body.replace(/illustration/g, "video")).join()).toMatch(/illustration/);
    expect(bad(`${m.body}\n\nOur clients won. Admissible.`).join()).toMatch(/court use/);
    expect(bad(`${m.body} Really? Sure?`).join()).toMatch(/one question/);
    expect(bad(m.body.replace(DEMO_LINK, "https://crashexplainer.com/demonstrative-evidence-accident-animation")).join()).toMatch(/link/);
  });
  it("the follow-up and the product-liability mail pass their checks", () => {
    const f = followUpMail(lead, "First subject", s);
    expect(f.subject).toBe("First subject");
    expect(wordCount(f.body)).toBeLessThanOrEqual(75);
    expect(complianceIssues(finishEmail(f, s), s)).toEqual([]);
    const p = pfFirstMail("Larson • King, LLP", { priceFromUsd: 2900, priceToUsd: 5900 });
    expect(p.body).toContain("$2,900 to $5,900");
    expect(p.body).toMatch(/fictional/);
    expect(pfStyleIssues(p, true)).toEqual([]);
    expect(pfStyleIssues(p).join()).toMatch(/link/);
    expect(wordCount(p.body)).toBeLessThanOrEqual(NEW_MAIL_MAX_WORDS);
    expect(pfFirstMail(null, { priceFromUsd: 1, priceToUsd: 2 }).body).toMatch(/^Hi team,/);
  });
  it("knows its own mails, splits leads in two halves and needs the demo on the site", () => {
    expect([firstMail(lead, s), followUpMail(lead, "S", s), pfFirstMail("X", { priceFromUsd: 1, priceToUsd: 2 })].every((m) => isNewMail(finishEmail(m, s).body))).toBe(true);
    expect(isNewMail("Hi\n--\nUnsubscribe: https://crashexplainer.com/crash-explainer/u/x")).toBe(false);
    expect(isNewMail("Hi https://crashexplainer.com/demonstrative-evidence-accident-animation")).toBe(false);
    const half = Array.from({ length: 400 }, (_, i) => newVariant(`lead${i}`)).filter((v) => v === "v4").length;
    expect(half).toBeGreaterThan(150); expect(half).toBeLessThan(250);
    expect(demoMissing(s)).toBe(false);
    expect(demoMissing(crashSettings({}))).toBe(true);
  });
  it("greets without the company form", () => {
    expect(shortFirmName("Neil Dymott Hudson, APLC")).toBe("Neil Dymott Hudson");
    expect(shortFirmName("Larson • King, LLP")).toBe("Larson King");
    expect(shortFirmName("Kasdorf, Lewis & Swietlik S.C. - Skilled Advocacy")).toBe("Kasdorf, Lewis & Swietlik");
  });
});

describe("the message with a still", () => {
  const body = finishEmail(firstMail(lead, s), s).body;
  it("carries text and html with the same words and the still inside the mail, nothing remote", () => {
    const m = send(body, "v4");
    expect(m.text).toContain(DEMO_LINK);
    expect(m.attachments).toHaveLength(1);
    const a = m.attachments![0];
    expect(a.contentDisposition).toBe("inline");
    expect(a.content.subarray(0, 2).toString("hex")).toBe("ffd8");
    expect(a.content.length).toBeLessThan(80_000);
    expect([...m.html!.matchAll(/<img[^>]*src="([^"]+)"/g)].map((x) => x[1])).toEqual([`cid:${a.cid}`]);
    expect(m.html).toMatch(/alt="[^"]*invented scenario[^"]*"/);
    expect(m.html).not.toMatch(/https?:\/\/(?!crashexplainer\.com)/);
    expect(m.html).not.toContain("{{");
    const plain = m.html!.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, "\"").replace(/\s+/g, " ");
    for (const p of m.text.split("\n--\n")[0].split("\n\n")) expect(plain).toContain(p.replace(/https:\/\//g, "").replace(/\s+/g, " ").trim());
    expect(plain).toMatch(/commercial message \(advertisement\)/);
    expect(plain).toContain("1 Main St, Austin, TX 78701");
    expect(m.html).toContain("/crash-explainer/u/tok_1234567890");
  });
  it("escapes a firm name and leaves every other variant plain text", () => {
    expect(send(finishEmail(firstMail({ firmName: "A <b>x</b> & Co", focus: "car" }, s), s).body, "v4").html).not.toContain("<b>x</b>");
    for (const v of ["v4p", "v2", "v3", null, undefined]) { const m = send(body, v); expect(m).not.toHaveProperty("html"); expect(m).not.toHaveProperty("attachments"); }
  });
  it("the product-liability still is its own picture", () => {
    const m = send(finishEmail(pfFirstMail("Germer", { priceFromUsd: 2900, priceToUsd: 5900 }), s).body, "pf4");
    expect(m.html).toContain(`cid:${STILLS.pf4.cid}`);
    expect(m.html).toContain(PF_SAMPLE_LINK);
  });
  it("nodemailer makes a text + html message with the still as a related part", async () => {
    const nodemailer = (await import("nodemailer")).default;
    const r = await nodemailer.createTransport({ streamTransport: true, buffer: true }).sendMail(send(body, "v4"));
    const raw = String(r.message);
    expect(raw).toMatch(/multipart\/alternative/);
    expect(raw).toMatch(/multipart\/related/);
    expect(raw).toMatch(/Content-Disposition: inline/i);
    expect(raw.length).toBeLessThan(120_000);
  });
});

// 29 Dec: four good firms were held: long partner names pushed the fixed text over 80 words, and a firm known only by
// its web address got "Hi valegalservices.com team,".
describe("greeting and length of the new mail with real firm names", () => {
  const set = crashSettings({ postalAddress: "1 Main St, Austin, TX 78701", newMail: true, demos: [{ title: "Demo 1 · Left-turn failure to yield (T-bone)", url: "https://x.test/a.mp4" }] });
  const cases: [string, string][] = [
    ["Law Offices of Overbey, Hawkins, Wright, and Vance, PLLC", "Hi Overbey, Hawkins, Wright, and Vance team,"],
    ["Garrett Walker Aycoth & Olson", "Hi Garrett Walker Aycoth & Olson team,"],
    ["TED Law: Accident and Injury Firm", "Hi TED Law team,"],
    ["valegalservices.com", "Hi team,"],
    ["Facchetti Accident & Injury Lawyers of Burbank", "Hi Facchetti team,"],
    ["Roman Austin Personal Injury Lawyers", "Hi Roman Austin team,"],
    ["Mausner Group Injury Lawyers", "Hi Mausner Group team,"],
    ["Sodoro Daly Shomaker PC LLO", "Hi Sodoro Daly Shomaker team,"],
    ["Hutzler Law Personal Injury & Car Accident Lawyer Phoenix", "Hi Hutzler Law team,"],
    ["Aulsbrook Car & Truck Wreck Lawyers", "Hi Aulsbrook team,"],
    ["Irwin J. Prince, Attorney", "Hi Irwin J. Prince team,"],
    ["The Le Firm APC", "Hi Le Firm team,"],
    ["The Injury Law Firm", "Hi The Injury Law Firm team,"],
  ];
  it.each(cases)("%s", (firmName, greeting) => {
    const m = firstMail({ firmName, focus: "motorcycle" }, set);
    expect(m.body.split("\n")[0]).toBe(greeting);
    expect(draftStyleIssues(m, "v4")).toEqual([]);
    expect(complianceIssues(finishEmail(m, set, "US"), set, "US")).toEqual([]);
  });
});
