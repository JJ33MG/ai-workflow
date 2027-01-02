// Crash Explainer country rules (Jarne, 15 Dec: "Amerikaanse bedrijven, Europese, gewoon een beetje van alles").
// One table decides, per country, whether we may cold-e-mail law firms there, what each e-mail must carry, and which
// evidence a lead needs. The same table decides which countries the public offer page serves, so the page, the drafts
// and the sending step can never disagree. Research with sources: docs/crash-explainer/COUNTRIES.md.
//
// A lead from a country that is "no" or "unchecked" is never drafted or sent. "with-conditions" countries need the
// evidence the conditions name (leadGate), or the lead is skipped.

import { isRoleLocal } from "./crashAddress.js";

export type Allowed = "yes" | "with-conditions" | "no" | "unchecked";

export interface CountryRule {
  code: string;
  name: string;
  allowed: Allowed;
  /** The rule in one line (English, also shown on the dashboard). */
  rule: string;
  law: string;
  /** What every e-mail to this country must carry besides the honest subject and sender. */
  footer: { postalAddress: boolean; optOut: string; extra: string[] };
  /** Conditions in words (dashboard + COUNTRIES.md). */
  conditions: string[];
  /** Evidence the code checks on each lead before drafting or sending. */
  needs: { evidenceUrl?: boolean; noSolicitCheck?: boolean; corporateForm?: boolean };
  /** Default time zone for working hours when the lead has none of its own. */
  timeZone: string;
  sources: string[];
  /** What is not certain (honest, shown on the dashboard). */
  uncertain?: string;
}

const OPT_OUT_LINE = "Unsubscribe with one click: {{UNSUBSCRIBE_URL}} or reply \"unsubscribe\"; we will not e-mail you again.";

export const COUNTRIES: Record<string, CountryRule> = {
  US: {
    code: "US", name: "United States", allowed: "yes",
    rule: "Cold B2B e-mail is allowed (opt-out regime) if the e-mail is honest, marked as an ad, carries a postal address and a working opt-out honoured within 10 business days.",
    law: "CAN-SPAM Act of 2003 (15 U.S.C. 7701-7713; 16 CFR Part 316)",
    footer: { postalAddress: true, optOut: OPT_OUT_LINE, extra: ["This is a commercial message (advertisement)."] },
    conditions: [
      "No e-mail address taken from a page that says it does not want unsolicited e-mail (aggravated violation, 15 U.S.C. 7704(b)(1)).",
      "Opt-out works for at least 30 days after sending; honoured at once (law: 10 business days).",
    ],
    needs: { noSolicitCheck: true },
    timeZone: "America/New_York",
    sources: [
      "https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business",
    ],
  },
  GB: {
    code: "GB", name: "United Kingdom", allowed: "with-conditions",
    rule: "Cold e-mail to corporate subscribers (companies, LLPs, Scottish partnerships) needs no consent; sole practitioners and ordinary English partnerships count as individuals and need consent.",
    law: "Privacy and Electronic Communications Regulations 2003 (PECR) reg. 22-23, as amended by the Data (Use and Access) Act 2025",
    footer: { postalAddress: true, optOut: OPT_OUT_LINE, extra: [] },
    conditions: [
      "The firm must be a corporate body: LLP, Ltd/Limited, PLC or Scottish partnership, shown on its own site (e.g. 'Registered in England and Wales, OC123456').",
      "Sender identity and a valid contact address in every e-mail; opt-out honoured and kept on a do-not-contact list.",
    ],
    needs: { evidenceUrl: true, corporateForm: true, noSolicitCheck: true },
    timeZone: "Europe/London",
    sources: [
      "https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/business-to-business-marketing/",
      "https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guide-to-pecr/electronic-and-telephone-marketing/electronic-mail-marketing/",
    ],
    uncertain: "The ICO says its marketing guidance is under review after the Data (Use and Access) Act 2025; PECR fines were raised towards UK GDPR levels. Re-check the ICO page before the first UK send.",
  },
  IE: {
    code: "IE", name: "Ireland", allowed: "with-conditions",
    rule: "E-mail marketing to a subscriber that is not a natural person (a company or LLP) is allowed until it objects (reg. 13(4)); to natural persons, including sole practitioners and partnerships of individuals, only with consent (reg. 13(1)).",
    law: "S.I. No. 336/2011 (ePrivacy Regulations 2011), regulation 13",
    footer: { postalAddress: true, optOut: OPT_OUT_LINE, extra: [] },
    conditions: [
      "The firm must be a company or LLP (e.g. 'LLP', 'Limited', 'DAC' or a CRO number on its own site); most Irish solicitor firms are partnerships or sole practitioners and are skipped.",
      "Every e-mail after an objection is a separate criminal offence (reg. 13(13)): suppression is checked before every send.",
    ],
    needs: { evidenceUrl: true, corporateForm: true, noSolicitCheck: true },
    timeZone: "Europe/Dublin",
    sources: [
      "https://www.irishstatutebook.ie/eli/2011/si/336/",
      "https://homepages.ucl.ac.uk/~ucqnmve/laws/ieepr.html",
      "https://www.algoodbody.com/media/UnsolicitedMarketingRules1.pdf",
    ],
    uncertain: "Secondary sources disagree on how far reg. 13(2) (named work addresses) reaches, and the DPC's guidance page could not be read from here. We only use role addresses of incorporated firms, which is the narrowest reading.",
  },
  CA: {
    code: "CA", name: "Canada", allowed: "with-conditions",
    rule: "CASL is opt-in, but consent is implied when the firm conspicuously published the address itself, without a statement that it does not want unsolicited messages, and the message is relevant to its business (s. 10(9)(b)).",
    law: "Canada's Anti-Spam Legislation (S.C. 2010, c. 23), s. 6 and 10(9)(b); PIPEDA s. 7.1 (address harvesting)",
    footer: {
      postalAddress: true, optOut: OPT_OUT_LINE,
      extra: ["Contact us by replying to this e-mail. The unsubscribe link works for at least 60 days and is honoured within 10 business days."],
    },
    conditions: [
      "The address must be published on the firm's OWN website (not a directory), stored as evidence URL with the date we saw it.",
      "That page must not say the firm does not want unsolicited e-mail.",
      "Only the firm's role address (info@, intake@), never a person's address (PIPEDA s. 7.1 forbids collecting individuals' addresses with harvesting software).",
    ],
    needs: { evidenceUrl: true, noSolicitCheck: true },
    timeZone: "America/Toronto",
    sources: [
      "https://crtc.gc.ca/eng/com500/guide.htm",
      "https://crtc.gc.ca/eng/com500/faq500.htm",
      "https://www.bennettjones.com/Insights/Blogs/2016/11/CRTC-Assesses-Conspicuous-Publication-Basis-of-Implied-Consent-in-CASL-Enforcement-Decision",
      "https://www.priv.gc.ca/en/privacy-topics/privacy-laws-in-canada/the-personal-information-protection-and-electronic-documents-act-pipeda/legislation-related-to-pipeda/canadas-anti-spam-legislation/casl-compliance-help-for-businesses/casl_guide/",
    ],
    uncertain: "Implied consent by publication is judged case by case (Blackstone 2016; CompuFinder FCA 2020) and the sender carries the burden of proof. PIPEDA s. 7.1 was consolidated with a new version from 26 May 2026 that could not be read here.",
  },
  AU: {
    code: "AU", name: "Australia", allowed: "unchecked",
    rule: "The Spam Act needs consent; it may be inferred from a conspicuously published business address when the message relates to the recipient's business (Sch. 2 cl. 4). BUT ss. 20-22 forbid using lists made with address-harvesting software.",
    law: "Spam Act 2003 (Cth), s. 16, s. 20-22 and Schedule 2",
    footer: {
      postalAddress: true, optOut: OPT_OUT_LINE,
      extra: ["Sent by Crash Explainer; reply to this e-mail to contact us. Unsubscribe requests are honoured within 5 working days."],
    },
    conditions: [
      "Evidence URL and no 'no unsolicited e-mail' statement, as in Canada.",
      "Open question first: is our lead finder (which collects one role address per firm website) 'address-harvesting software' under s. 4 / s. 22? Until that is settled, Australia stays unchecked.",
    ],
    needs: { evidenceUrl: true, noSolicitCheck: true },
    timeZone: "Australia/Sydney",
    sources: [
      "https://www.legislation.gov.au/C2004A01214/latest/text",
      "https://www.acma.gov.au/avoid-sending-spam",
      "https://www.alrc.gov.au/publication/for-your-information-australian-privacy-law-and-practice-alrc-report-108/73-other-telecommunications-privacy-issues/spam-act/",
    ],
    uncertain: "The harvested-address-list ban (s. 22) is the blocker; the inferred-consent route itself is well documented.",
  },
  DE: {
    code: "DE", name: "Germany", allowed: "no",
    rule: "Advertising e-mail needs prior express consent, also between businesses.",
    law: "UWG § 7(2) Nr. 2 (Gesetz gegen den unlauteren Wettbewerb)",
    footer: { postalAddress: true, optOut: OPT_OUT_LINE, extra: [] },
    conditions: ["Skipped by Jarne's plan (15 Dec)."], needs: {}, timeZone: "Europe/Berlin",
    sources: ["https://www.gesetze-im-internet.de/uwg_2004/__7.html"],
  },
  AT: {
    code: "AT", name: "Austria", allowed: "no",
    rule: "Direct-marketing e-mail needs prior consent, also to businesses.",
    law: "Telekommunikationsgesetz 2021 § 174",
    footer: { postalAddress: true, optOut: OPT_OUT_LINE, extra: [] },
    conditions: ["Skipped by Jarne's plan (15 Dec)."], needs: {}, timeZone: "Europe/Vienna",
    sources: ["https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=Bundesnormen&Gesetzesnummer=20011678"],
  },
  NZ: {
    code: "NZ", name: "New Zealand", allowed: "unchecked",
    rule: "Unsolicited Electronic Messages Act 2007: deemed consent for conspicuously published addresses; not yet checked for our case.",
    law: "Unsolicited Electronic Messages Act 2007",
    footer: { postalAddress: true, optOut: OPT_OUT_LINE, extra: [] },
    conditions: ["Per-country legal check first."], needs: { evidenceUrl: true, noSolicitCheck: true }, timeZone: "Pacific/Auckland",
    sources: ["https://www.legislation.govt.nz/act/public/2007/7/en/latest/"],
  },
};

/** EU countries other than DE/AT: unchecked until a per-country legal check (Jarne's plan, 15 Dec). */
for (const [code, name, tz] of [
  ["NL", "Netherlands", "Europe/Amsterdam"], ["BE", "Belgium", "Europe/Brussels"], ["FR", "France", "Europe/Paris"],
  ["ES", "Spain", "Europe/Madrid"], ["IT", "Italy", "Europe/Rome"], ["SE", "Sweden", "Europe/Stockholm"],
  ["DK", "Denmark", "Europe/Copenhagen"], ["PL", "Poland", "Europe/Warsaw"], ["PT", "Portugal", "Europe/Lisbon"],
] as const) {
  COUNTRIES[code] = {
    code, name, allowed: "unchecked",
    rule: "EU ePrivacy rules differ per member state for B2B e-mail; not checked yet.",
    law: "National implementation of Directive 2002/58/EC art. 13",
    footer: { postalAddress: true, optOut: OPT_OUT_LINE, extra: [] },
    conditions: ["Per-country legal check before any lead is drafted (Jarne's plan, 15 Dec)."], needs: {}, timeZone: tz, sources: [],
  };
}

export const countryRule = (code: string | null | undefined): CountryRule | null => COUNTRIES[String(code ?? "").toUpperCase()] ?? null;

/** Countries whose firms we e-mail and serve: derived from the table, never written by hand (Brain always current). */
export function servedCountries(): { code: string; name: string }[] {
  return Object.values(COUNTRIES).filter((c) => c.allowed === "yes" || c.allowed === "with-conditions").map((c) => ({ code: c.code, name: c.name }));
}
export const isServed = (code: string | null | undefined) => servedCountries().some((c) => c.code === String(code ?? "").toUpperCase());

/** "the United States, the United Kingdom, Ireland and Canada": for the offer page; "or" where one firm is meant. */
export function servedSentence(last: "and" | "or" = "and"): string {
  const the = (n: string) => (/^(United|Netherlands)/.test(n) ? `the ${n}` : n);
  const names = servedCountries().map((c) => the(c.name));
  return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} ${last} ${names[names.length - 1]}`;
}

// ------------------------------------------------------------------ lead evidence
export interface LeadEvidence {
  country?: string | null;
  email?: string | null;
  evidenceUrl?: string | null;
  evidenceCheckedAt?: Date | string | null;
  noSolicitNotice?: boolean | null;
  legalForm?: string | null;
}

const PERSONAL = /^[a-z]+[._-][a-z]+@/i; // jane.doe@, j-smith@: never used anyway; refused here as a second line
// ...unless the name is a role written with a separator (new.clients@, case-evaluation@: crashAddress.ROLES, 17 Dec)

/** May this lead be drafted and sent to? The reason is Dutch (dashboard). */
export function leadGate(l: LeadEvidence): { ok: true } | { ok: false; reason: string } {
  const rule = countryRule(l.country ?? "US");
  if (!rule) return { ok: false, reason: `land ${l.country} staat niet in de landentabel` };
  if (rule.allowed === "no") return { ok: false, reason: `${rule.name}: niet toegestaan (${rule.law})` };
  if (rule.allowed === "unchecked") return { ok: false, reason: `${rule.name}: nog niet juridisch nagekeken` };
  if (l.email && PERSONAL.test(l.email) && !isRoleLocal(l.email.split("@")[0])) return { ok: false, reason: "persoonlijk adres, alleen algemene adressen" };
  if (rule.needs.noSolicitCheck && l.noSolicitNotice) return { ok: false, reason: "de pagina zegt: geen ongevraagde mails" };
  if (rule.needs.evidenceUrl && (!l.evidenceUrl || !/^https?:\/\//.test(l.evidenceUrl) || !l.evidenceCheckedAt)) return { ok: false, reason: `${rule.name}: bewijs-URL (eigen site, datum) ontbreekt` };
  if (rule.needs.corporateForm && !l.legalForm) return { ok: false, reason: `${rule.name}: geen bewijs dat het kantoor een vennootschap/LLP is` };
  return { ok: true };
}

/** "Please do not send unsolicited e-mail" and the like, on the page where the address was found. */
export function hasNoSolicitNotice(text: string): boolean {
  return /\b(no|do not send( us)?|we do not (accept|want|consent to)( receiving)?|not consent to( receive| receiving)?)\s+(any\s+)?(unsolicited|commercial|marketing|promotional)\s+(e-?mails?|messages?|communications?|solicitations?)|\bno (cold )?(e-?mail )?solicitations?\b|\bunsolicited (e-?mails?|messages?|solicitations?) (are|is) not (accepted|permitted|welcome)/i.test(text);
}

/** The firm's legal form from its own page (UK/IE): LLP, Ltd, PLC, DAC or a registered company/LLP number. */
export function detectLegalForm(text: string): string | null {
  const t = text.replace(/\s+/g, " ");
  if (/\blimited liability partnership\b|\bLLP\b|\bOC\d{6}\b/.test(t)) return "LLP";
  if (/\bPLC\b|\bplc\b/.test(t)) return "PLC";
  if (/\bDAC\b|designated activity company/i.test(t)) return "DAC";
  if (/\b(Ltd\.?|Limited)\b/.test(t) && /\b(registered (in|number|no\.?)|company (number|no\.?|registration)|CRO)\b/i.test(t)) return "Ltd";
  if (/scottish partnership/i.test(t)) return "Scottish partnership";
  return null;
}

// ------------------------------------------------------------------ time zones (recipient's working hours)
const US_TZ: Record<string, string> = {
  AL: "America/Chicago", AK: "America/Anchorage", AZ: "America/Phoenix", AR: "America/Chicago", CA: "America/Los_Angeles",
  CO: "America/Denver", CT: "America/New_York", DE: "America/New_York", DC: "America/New_York", FL: "America/New_York",
  GA: "America/New_York", HI: "Pacific/Honolulu", ID: "America/Boise", IL: "America/Chicago", IN: "America/Indiana/Indianapolis",
  IA: "America/Chicago", KS: "America/Chicago", KY: "America/New_York", LA: "America/Chicago", ME: "America/New_York",
  MD: "America/New_York", MA: "America/New_York", MI: "America/Detroit", MN: "America/Chicago", MS: "America/Chicago",
  MO: "America/Chicago", MT: "America/Denver", NE: "America/Chicago", NV: "America/Los_Angeles", NH: "America/New_York",
  NJ: "America/New_York", NM: "America/Denver", NY: "America/New_York", NC: "America/New_York", ND: "America/Chicago",
  OH: "America/New_York", OK: "America/Chicago", OR: "America/Los_Angeles", PA: "America/New_York", RI: "America/New_York",
  SC: "America/New_York", SD: "America/Chicago", TN: "America/Chicago", TX: "America/Chicago", UT: "America/Denver",
  VT: "America/New_York", VA: "America/New_York", WA: "America/Los_Angeles", WV: "America/New_York", WI: "America/Chicago",
  WY: "America/Denver",
};
const CA_TZ: Record<string, string> = {
  BC: "America/Vancouver", AB: "America/Edmonton", SK: "America/Regina", MB: "America/Winnipeg", ON: "America/Toronto",
  QC: "America/Toronto", NB: "America/Halifax", NS: "America/Halifax", PE: "America/Halifax", NL: "America/St_Johns",
  YT: "America/Whitehorse", NT: "America/Yellowknife", NU: "America/Iqaluit",
};
const AU_TZ: Record<string, string> = {
  NSW: "Australia/Sydney", ACT: "Australia/Sydney", VIC: "Australia/Melbourne", QLD: "Australia/Brisbane", SA: "Australia/Adelaide",
  WA: "Australia/Perth", TAS: "Australia/Hobart", NT: "Australia/Darwin",
};

/** The recipient's time zone: from its country and region (US state, Canadian province, Australian state). */
export function leadTimeZone(country: string | null | undefined, region: string | null | undefined): string {
  const c = String(country ?? "US").toUpperCase(), r = String(region ?? "").toUpperCase();
  if (c === "US" && US_TZ[r]) return US_TZ[r];
  if (c === "CA" && CA_TZ[r]) return CA_TZ[r];
  if (c === "AU" && AU_TZ[r]) return AU_TZ[r];
  return countryRule(c)?.timeZone ?? "America/New_York";
}
