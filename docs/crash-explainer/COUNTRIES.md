# Crash Explainer: which countries we may e-mail (15 Dec 2026)

Jarne (15 Dec): "Amerikaanse bedrijven, Europese, gewoon een beetje van alles", about 150 e-mails a day. Agreed plan:
USA first; then UK, Ireland, Canada, Australia; Germany and Austria skipped; other EU countries only after a
per-country check.

The table lives in code: `src/lib/crashCountries.ts`. It decides three things at once, so they can never disagree:

1. which leads may be drafted and sent (`leadGate`: a lead from a "no" or "unchecked" country is never drafted or sent;
   a "with-conditions" lead without its evidence is skipped);
2. what each e-mail must carry (`footer`: postal address, opt-out wording, extra lines);
3. which countries can order on the offer page (`servedCountries()`: only "yes" and "with-conditions").

How this was researched: web search on 15 Dec 2026. Firecrawl had no credits and the regulators' own pages (ico.org.uk,
crtc.gc.ca, dataprotection.ie, acma.gov.au) could not be opened from this build session's network, so several points
rest on search snippets of those pages and on law-firm summaries. Each uncertain point is marked. **No lawyer reviewed
this** (Jarne's choice, 15 Dec).

## Summary

| Country | Status | Rule in one line | What the code requires per lead |
|---|---|---|---|
| United States | yes | CAN-SPAM: opt-out regime; honest headers and subject, marked as an ad, postal address, opt-out honoured within 10 business days | Page must not refuse unsolicited e-mail |
| United Kingdom | with conditions | PECR: corporate subscribers (companies, LLPs, Scottish partnerships) need no consent; sole traders and ordinary partnerships need consent | Legal form (LLP/Ltd/PLC) found on the firm's own site + evidence URL |
| Ireland | with conditions | S.I. 336/2011 reg. 13(4): e-mail to a non-natural person is allowed until it objects; natural persons need consent (reg. 13(1)) | Legal form (LLP/Ltd/DAC) + evidence URL |
| Canada | with conditions | CASL s. 10(9)(b): implied consent when the firm itself conspicuously published the address, with no "no unsolicited messages" statement, and the message is relevant to its business | Evidence URL on the firm's OWN site + date + no refusal statement |
| Australia | unchecked | Spam Act: inferred consent from conspicuous publication exists, but ss. 20-22 forbid using lists made with address-harvesting software | Never drafted until the s. 22 question is settled |
| Germany | no | UWG § 7(2) Nr. 2: prior express consent, also B2B | Never |
| Austria | no | TKG 2021 § 174: prior consent, also B2B | Never |
| NL, BE, FR, ES, IT, SE, DK, PL, PT | unchecked | Each member state implements ePrivacy art. 13 differently for legal persons | Never, until checked |
| New Zealand | unchecked | Unsolicited Electronic Messages Act 2007 (deemed consent for published addresses) | Never, until checked |

What every e-mail carries (all countries): the real sender name and address, an honest subject, Jarne's business name
and postal address, plain text only, no tracking pixels, the one-click unsubscribe link (also as `List-Unsubscribe` and
`List-Unsubscribe-Post` headers, RFC 8058) and "reply unsubscribe". US e-mails also say "This is a commercial message
(advertisement)"; Canadian ones say the link works for at least 60 days and is honoured within 10 business days;
Australian ones (when opened) within 5 working days. We honour every opt-out at once, in every country, and never
e-mail that address again.

## United States: yes

- **Law:** CAN-SPAM Act of 2003, 15 U.S.C. 7701-7713; FTC rule 16 CFR Part 316.
- **Rule:** no consent needed, also B2B (no B2B exception: the rules apply to all commercial e-mail). Requirements: no
  false or misleading header information, a subject that reflects the content, the message identified as an ad, a
  valid physical postal address (street, registered PO box or private mailbox), a clear opt-out that works for at least
  30 days after sending, honoured within 10 business days, no fee and no data beyond the e-mail address to opt out.
  Both the advertiser and the sender are liable. Penalty: up to $53,088 per e-mail (FTC figure; adjusted yearly).
- **Extra condition we apply:** taking addresses from a site that says it does not give out addresses / does not want
  unsolicited e-mail makes a violation "aggravated" (15 U.S.C. 7704(b)(1)); the lead finder skips such pages
  (`hasNoSolicitNotice`) in every country.
- **Sources:** FTC, *CAN-SPAM Act: A Compliance Guide for Business*:
  https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business
- **Uncertain:** the penalty figure's effective date (the FTC adjusts it each January).

## United Kingdom: with conditions

- **Law:** Privacy and Electronic Communications Regulations 2003 (PECR), regs. 22-23; amended by the Data (Use and
  Access) Act 2025 (Royal Assent 19 June 2025; the PECR changes are in force).
- **Rule:** consent (or the soft opt-in) is needed for e-mail to *individual* subscribers. *Corporate* subscribers can be
  e-mailed without consent: companies, limited liability partnerships, Scottish partnerships and some government bodies.
  Sole traders and partnerships in England, Wales and Northern Ireland count as individuals. Every message must identify
  the sender and give a valid contact address; the ICO advises keeping a do-not-contact list for corporate subscribers
  who object.
- **Condition in code:** the lead needs a legal form found on the firm's own site (`detectLegalForm`: "LLP", an OC
  number, "Limited/Ltd" together with "registered in / company number", "PLC"). Many UK firms are LLPs or companies and
  print this in their footer (SRA rules make firms show their regulatory status). Sole practitioners and ordinary
  partnerships are skipped.
- **Also:** UK GDPR applies to the role address too when it identifies a person; we use role addresses only, legitimate
  interest, opt-out honoured (Privacy Notice section 3).
- **Sources:** ICO, Business-to-business marketing:
  https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/business-to-business-marketing/ ;
  ICO, Electronic mail marketing:
  https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guide-to-pecr/electronic-and-telephone-marketing/electronic-mail-marketing/
- **Uncertain:** the ICO says its direct-marketing guidance is under review after the 2025 Act, and the Act raised PECR
  fines towards UK GDPR levels (one secondary source: up to GBP 17.5 million or 4% of turnover; not confirmed for PECR
  from a primary source here). Re-read the ICO page before the first UK send.

## Ireland: with conditions

- **Law:** S.I. No. 336/2011, European Communities (Electronic Communications Networks and Services) (Privacy and
  Electronic Communications) Regulations 2011, regulation 13.
- **Rule:** reg. 13(1): no unsolicited marketing e-mail to an individual without consent. Reg. 13(4): to a subscriber
  that is *not a natural person*, marketing e-mail is allowed unless it has told the sender it does not consent (an
  opt-out regime for companies). Each message sent in breach is a separate offence (reg. 13(13)); on indictment up to
  EUR 250,000 for a company (reg. 13(15)). The DPC prosecuted Viking Direct (Ireland) Ltd under reg. 13(4) for e-mailing
  a business address after it had asked three times to be removed.
- **Condition in code:** like the UK, a company or LLP only (LLP, Ltd/Limited with a registration line, DAC). Most Irish
  solicitor firms are partnerships of individuals or sole practitioners, which are natural persons: skipped. Every
  opt-out is checked before every send.
- **Sources:** Irish Statute Book, S.I. 336/2011: https://www.irishstatutebook.ie/eli/2011/si/336/ ; cross-referenced
  text of reg. 13: https://homepages.ucl.ac.uk/~ucqnmve/laws/ieepr.html ; A&L Goodbody, *Unsolicited marketing rules*:
  https://www.algoodbody.com/media/UnsolicitedMarketingRules1.pdf ; DPC case study (Viking Direct):
  https://www.dataprotection.ie/en/dpc-guidance/case-studies/electronic-direct-marketing/direct-marketing
- **Uncertain:** secondary sources disagree on reg. 13(2) (named work addresses of individuals) and the DPC's guidance
  page could not be opened here. Our rule (companies/LLPs, role addresses only) is the narrowest reading. Few Irish leads
  will pass it.

## Canada: with conditions

- **Law:** Canada's Anti-Spam Legislation (CASL), S.C. 2010, c. 23: s. 6 (consent, identification, unsubscribe) and
  s. 10(9)(b) (implied consent by conspicuous publication); PIPEDA s. 7.1 (address harvesting).
- **Rule:** CASL is opt-in. Consent is implied when the person conspicuously published the address (or caused it to be
  published), the publication is not accompanied by a statement that they do not wish to receive unsolicited commercial
  messages, and the message is relevant to their business, role or duties. A third party's directory does not count
  (CRTC, Blackstone 2016; the Federal Court of Appeal in CompuFinder 2020 rejected mining directories and sites with
  anti-spam notices). It is judged case by case and the sender must prove consent. Every message: sender identity, a
  mailing address and one more contact method (phone, e-mail or web) valid for 60 days, and an unsubscribe mechanism
  honoured within 10 business days.
- **Condition in code:** `evidenceUrl` (the firm's own page where the address appears) and `evidenceCheckedAt` (date
  seen) are stored on the lead; the page must not carry a refusal statement; only role addresses (info@, intake@): the
  offer (animations for personal-injury cases) is relevant to a PI firm's intake. A Canadian lead without evidence is
  skipped. Keep the lead rows: they are the proof of consent.
- **PIPEDA s. 7.1:** forbids collecting an *individual's* electronic address with a program designed to search for and
  collect addresses. We collect only firms' role addresses from the firm's own site, one per firm; still a grey area.
- **Sources:** CRTC, *Guidance on Implied Consent*: https://crtc.gc.ca/eng/com500/guide.htm ; CRTC FAQ:
  https://crtc.gc.ca/eng/com500/faq500.htm ; Bennett Jones on the Blackstone decision:
  https://www.bennettjones.com/Insights/Blogs/2016/11/CRTC-Assesses-Conspicuous-Publication-Basis-of-Implied-Consent-in-CASL-Enforcement-Decision ;
  OPC, *Guidance for businesses doing e-marketing* (address harvesting):
  https://www.priv.gc.ca/en/privacy-topics/privacy-laws-in-canada/the-personal-information-protection-and-electronic-documents-act-pipeda/legislation-related-to-pipeda/canadas-anti-spam-legislation/casl-compliance-help-for-businesses/casl_guide/
- **Uncertain:** the exact text of s. 10(9)(b) was read from summaries, not the statute; PIPEDA s. 7.1 has a new
  consolidation from 26 May 2026 that could not be read here. Penalties under CASL are high (up to CAD 10 million per
  violation for a business). Start Canada small and watch replies.

## Australia: unchecked (blocked for now)

- **Law:** Spam Act 2003 (Cth): s. 16 (no unsolicited commercial e-mail without consent), s. 17-18 (identify the sender,
  functional unsubscribe honoured within 5 working days), ss. 20-22 (address-harvesting software and harvested-address
  lists), Schedule 2 (consent; inferred consent from conspicuous publication).
- **Why blocked:** inferred consent from a conspicuously published business address is well documented (relevant to the
  recipient's business or role, no statement against receiving messages; ACMA and ALRC). But s. 22 forbids *using* a
  harvested-address list, defined by reference to software designed to collect addresses from the internet. Our lead
  finder collects one role address per firm website, automatically. Whether that makes our lead list a
  "harvested-address list" was not settled by this research. Until it is, Australia stays "unchecked" and no Australian
  lead is drafted. A safe route would be addresses copied by hand from each firm's own site, with the evidence URL.
- **Sources:** Spam Act 2003 (current compilation): https://www.legislation.gov.au/C2004A01214/latest/text ; ACMA, *Avoid
  sending spam*: https://www.acma.gov.au/avoid-sending-spam ; ALRC report 108, ch. 73 (Spam Act):
  https://www.alrc.gov.au/publication/for-your-information-australian-privacy-law-and-practice-alrc-report-108/73-other-telecommunications-privacy-issues/spam-act/

## Germany and Austria: no

- Germany: UWG § 7(2) Nr. 2 treats advertising by e-mail without prior express consent as an unacceptable nuisance,
  also between businesses: https://www.gesetze-im-internet.de/uwg_2004/__7.html
- Austria: TKG 2021 § 174 requires prior consent for direct-marketing e-mail, also to businesses:
  https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=Bundesnormen&Gesetzesnummer=20011678
- Both skipped by Jarne's plan; status "no".

## Other EU countries and New Zealand: unchecked

ePrivacy Directive art. 13 leaves the treatment of legal persons to each member state, so the B2B answer differs per
country. Status "unchecked" until a per-country check like the ones above; the code never drafts for them. To open a
country: research it, write its section here, then change its `allowed` in `src/lib/crashCountries.ts` (the dashboard,
the drafts, the sender and the offer page follow on their own).

## Lead sources and their terms

- **OpenStreetMap (Overpass API):** open data (ODbL); we read only the firm's name, website and city, then the firm's
  own site (home + contact page, robots.txt respected, 1.5 s between requests).
- **A list of firm websites (`gatherFromSites`, dashboard "Tweede bron"):** any lawful list Jarne has (a search he did,
  open data); the code fetches only the firms' own sites, never a directory page.
- **Not used:** Avvo, Justia, FindLaw, Martindale, Super Lawyers (their terms forbid scraping); state bar search pages
  (e.g. the State Bar of Texas site terms incorporate posted rules for its services and we found no licence for
  automated use: not used); the SRA's "Firm data web service" (UK) allows reuse for lawful purposes with attribution but
  forbids uses that may cause the SRA reputational damage, and a third-party tool claims its terms forbid unsolicited
  marketing; we could not read the current terms here, so it is not used. Directory addresses also never give implied
  consent in Canada.

## Address policy (17 Dec, Verbeterlijst #1)

- **Role addresses only, never a person's**, not even a named attorney's or case manager's address that the firm
  publishes on its own bio page. Source: Jarne's approved plan for this business ("leads uit openbare bronnen (alleen
  info@/intake@)", `src/businesses.ts`); enforced in `crashAddress.bestAddress` and `crashCountries.leadGate`; also what
  Canada (PIPEDA s. 7.1) and our narrow UK/IE reading need. US CAN-SPAM itself would allow a published professional
  address (opt-out regime), so widening this for the US only is possible, but it is Jarne's decision, not the Brain's.
- Within that rule (17 Dec): at most one address per firm, best-published first (score in `crashAddress.ts`); at an equal
  score intake-type names (intake@, newclients@, newcases@, caseevaluation@, consult@, referrals@ ...) before contact@,
  before info@ (all 4 of the first hard bounces were info@ aliases); the same names written with a dot, dash or
  underscore count (new.clients@); the firm's own contact/free-consultation links are followed (max 6 pages, robots.txt).
