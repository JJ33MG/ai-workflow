# Crash Explainer: which mailbox to send from (15 Dec 2026)

Question (Jarne, 15 Dec): is there something cheaper than Google Workspace Business Starter for the outreach mailbox?
Use: personalised one-to-one B2B e-mails from crashexplainer.com to law firms (US/UK/IE/CA), starting at 10 a day,
at most 30-50 a day per mailbox, sent by the Brain with nodemailer (SMTP) and read with imapflow (IMAP, for replies and
bounces). DNS is at Cloudflare.

**How this was checked.** Most provider sites are blocked from this session (zoho.com, google.com, migadu.com,
fastmail.com, proton.me, purelymail.com, mxroute.com, ionos.com, hostinger.com, namecheap.com, aws.amazon.com,
resend.com, brevo.com, mailgun.com, postmarkapp.com, cloudflare.com) and Firecrawl was out of credits. Read directly:
Microsoft's Product Terms (microsoft.com) and the Open Terms Archive copies (GitHub, snapshot of 15 Dec 2026) of the
AWS Acceptable Use Policy, the Proton Terms of Service and the Microsoft Services Agreement. Everything else comes from
web-search extracts of the providers' own pages; quotes marked "(search extract)" were not read on the page itself.
Prices exclude VAT and are list prices; introductory discounts are ignored.

## The one thing that decides it

Almost every provider forbids "unsolicited" e-mail. The difference is whether the ban is on **unsolicited bulk** mail
(Google, Microsoft, Proton) or on **any unsolicited / not-opted-in** mail or **any automation** (everyone else). A few
dozen individually written e-mails a day to firms' published business addresses, each with an opt-out, is defensible
under a "bulk" ban; it is a plain breach of an "opted-in only" or "no automation" rule. No provider explicitly *allows*
cold outreach, so the rule of the Brain stays: low volume, personal, honest, opt-out honoured, stop at the first
complaint signal.

## Comparison

| Provider / plan | Price (per mailbox) | SMTP + IMAP for the Brain | Policy on cold / automated mail (quote, link) | Verdict | Risk / notes |
|---|---|---|---|---|---|
| **Microsoft Exchange Online (Plan 1)** | €3.50/month on annual commitment (Microsoft IE page) = €42/yr; US $4.00. Month-to-month term costs more (Microsoft's NCE rule is +20%; not re-checked) | Yes, but **OAuth 2.0 needed in practice**: Basic auth (plain password) for SMTP AUTH becomes off by default from end of Dec 2026 and will be removed (date to be announced H2 2027). IMAP is OAuth-only already. nodemailer (`type: "OAuth2"`) and imapflow (`accessToken`) both support it; needs an Entra app registration | Product Terms AUP: "Neither Customer, nor those that access an Online Service through Customer, may use an Online Service: ... to spam or distribute malware" ([Product Terms](https://www.microsoft.com/licensing/terms/product/ForOnlineServices/all)). Spam is defined in the Microsoft Services Agreement as "unwanted or unsolicited bulk email ..." ([MSA 3.a.iii](https://www.microsoft.com/en-us/servicesagreement/)). Microsoft also says Exchange Online "isn't designed for bulk mailing" | **Allowed at this volume** (ban is on bulk) | Outbound spam filter can block a mailbox that sends to many unknown external recipients: keep to the warm-up. Many law firms run on Microsoft 365, so M365-to-M365 delivery is good |
| **Microsoft 365 Business Basic** | US $7/month annual from 1 Jul 2026 (was $6); about €7 | Same as Exchange Online Plan 1 | Same terms as above | Allowed at this volume | Only worth it for Teams/Office web; for mail alone Plan 1 is half the price |
| **Google Workspace Business Starter** | €6.80/month annual (€81.60/yr) or €8.10/month flexible (€97.20/yr); US $7 / $8.40 | Yes; **app password** after 2-step verification works with the Brain's current user/password code (OAuth optional) | "use the Services to generate or facilitate unsolicited bulk commercial emails" is prohibited ([Workspace AUP](https://workspace.google.com/terms/use_policy.html), search extract of the 2023 versions; current page not readable here) | **Allowed at this volume** (ban is on bulk) | Best known reputation; Gmail's bulk-sender rules start at 5,000/day, far above us. Simplest set-up |
| Proton Mail Essentials | $6.99/month annual, $7.99 monthly | SMTP via SMTP tokens; **IMAP only through Proton Bridge** (a local app), awkward on Railway | ToS: "Engaging in spam activities, which are defined as the practice of sending irrelevant or unsolicited messages ... typically to a large number of recipients"; "Sending junk mail, bulk emails, or mailing list emails that contain persons that have not specifically agreed to be included" ([Proton ToS](https://proton.me/legal/terms), read via Open Terms Archive) | Grey: allowed only if not "bulk" | Not cheaper than Google, harder IMAP. Skip |
| Zoho Mail Lite (re-checked) | $1/month annual (5 GB) | Yes | Limits page: "Bulk/burst sending: Not permitted under business usage policy"; usage policy lists promotional, bulk, marketing, newsletter, **automated** and transactional mail as not allowed ([rates and limits](https://www.zoho.com/mail/help/adminconsole/rates-and-limits.html), [usage policy](https://www.zoho.com/mail/help/usage-policy.html), search extracts) | **Not allowed** (automated sending) | Still ruled out |
| Migadu Micro | $19/yr (annual only) | Yes | "a personal email service, intended to be used by humans for non-automated personal or business correspondence" and "does not permit bulk mailing, newsletters, automation of any kind ..." ([Intended Purpose](https://migadu.com/use/), search extract) | **Not allowed** (automation) | Micro allows only 20 outgoing a day for the whole account |
| Purelymail | about $10/yr | Yes | "You can't send spam or unsolicited email with Purelymail"; "You can't send marketing or advertising email" ([purelymail.com](https://purelymail.com/), search extract) | **Not allowed** | |
| MXroute | not checked (yearly plans) | Yes | "MXroute does not allow marketing emails" (firm, no exceptions); the limits page quotes "It's not marketing, it's cold outreach!" as an excuse it rejects; short version: "zero tolerance for marketing emails, unsolicited outreach, or spam" ([marketing](https://docs.mxroute.com/docs/presales/marketing.html), [limits](https://docs.mxroute.com/docs/presales/limits.html), search extracts) | **Not allowed** | |
| Fastmail Individual | $5/month annual, $6 monthly | Yes (app passwords) | Prohibited: "junk email, spamming, or any duplicative or unsolicited messages (commercial or otherwise)" ([Fastmail ToS](https://www.fastmail.com/terms-of-service/), search extract) | **Not allowed** | |
| Namecheap Private Email Starter | $14.88/yr | Yes (500/hour cap) | AUP: must not send "unsolicited commercial or bulk email"; "Emails sent to recipients who have not opted in will be considered unsolicited"; third-party warm-up tools "strictly prohibited" ([Hosting AUP](https://www.namecheap.com/legal/hosting/aup/), [Private Email ToS](https://www.namecheap.com/legal/hosting/netos/), search extracts) | **Not allowed** (opt-in required) | |
| Hostinger Business Email | about $0.59-0.99/month on long prepaid terms, higher on renewal | Yes (1,000/day) | Support: "Sending emails to people who did not opt in" is not allowed; mass mailing "as well as unsolicited emails is considered spam ... not allowed according to our Terms of Service" ([can I send mass mail](https://support.hostinger.com/en/articles/1583510-can-i-send-mass-mail), search extract) | **Not allowed** | |
| IONOS Mail Basic | about €1-1.50/month (promo terms, regional) | Yes | Contract clause not found. Abuse page: services may be blocked "as soon as a IONOS user can prove that the sending of unsolicited emails has not been stopped" ([IONOS abuse help](https://www.ionos.com/help/index.php?id=12333), search extract); German provider, German law (UWG s. 7) bans e-mail ads without consent | **Unclear, treat as not allowed** | One complaint can close the mailbox |
| Amazon SES (send) + Cloudflare Email Routing (receive) | SES $0.10 per 1,000 mails; Routing free | SMTP yes; no inbox (replies forwarded to an existing mailbox); bounces via SNS notifications, not IMAP | AWS AUP: not "to distribute, publish, send, or facilitate the sending of unsolicited mass email or other messages, promotions, advertising, or solicitations (or 'spam')" ([AWS AUP](https://aws.amazon.com/aup/), read via Open Terms Archive); SES: mail without "a clear connection" to a sign-up is not allowed ([SES blog](https://aws.amazon.com/blogs/messaging-and-targeting/do-your-recipients-know-who-you-are/)) | **Not allowed** (SES expects opt-in) | Production access needs a review that asks how recipients opted in |
| Resend | free 3,000/month, then paid | SMTP yes; bounces by webhook | Spamming includes "unsolicited messages of any kind, including cold outreach, purchased lists, or scraped contact data" ([Resend AUP](https://resend.com/legal/acceptable-use), search extract) | **Not allowed** (names cold outreach) | |
| Brevo | free 300/day | SMTP yes; bounces by webhook | "emails ... must be expected by recipients" ([anti-spam policy](https://www.brevo.com/legal/antispampolicy/), search extract) | **Not allowed** | |
| Mailgun (Sinch) | free tier ~100/day, then paid | SMTP yes; bounces by webhook | "contact lists that are bought, rented or scraped from third-parties are prohibited"; you must show "the basis of the consent" for every address ([Mailgun AUP](https://www.mailgun.com/legal/aup/), search extract) | **Not allowed** | |
| Postmark | from $15/month | SMTP yes; bounces by webhook | Own policy text not reachable; consistently reported to forbid cold outreach and require opt-in | **Not allowed** (unverified) | |
| Cloudflare Email Service (send) | outbound needs Workers Paid ($5/month), 3,000 included | API/Workers; no IMAP | Policy not read | Unknown | Receiving with Email Routing alone is free but cannot send |

## Recommendation

**Cheapest option that does not break its provider's policy: Microsoft Exchange Online (Plan 1), €3.50 per mailbox per
month on a yearly commitment (about €42 a year, US $4).** Microsoft's terms forbid "spam", which it defines as
"unwanted or unsolicited **bulk** email"; 10-50 personal e-mails a day with an opt-out is not bulk. It saves about
€3.30 a month (€40 a year) per mailbox against Google. Cost of the saving: the Brain must log in with OAuth 2.0
instead of a password (an Entra app registration plus a small change in `src/lib/crashSending.ts` and
`src/lib/crashIntake.ts`, which today pass `user`/`pass`), because Microsoft is switching password SMTP off by default
from the end of December 2026 and IMAP is OAuth-only already. It also needs a yearly commitment.

**Runner-up: Google Workspace Business Starter, €6.80 a month on the annual plan (€8.10 flexible).** Same kind of rule
("unsolicited bulk commercial emails"), the best inbox reputation, and it works with the Brain's code as it is today
through an app password. Choose this one if the OAuth work or a yearly lock-in is not wanted; the difference is
about €40 a year per mailbox.

Everything cheaper (Zoho, Migadu, Purelymail, MXroute, Namecheap, Hostinger, IONOS) or the send-only services (SES,
Resend, Brevo, Mailgun, Postmark) forbids either e-mail to people who have not opted in or automated sending, so using
them for this risks a closed account and a burned domain.

## Deliverability and warm-up (all options)

- Keep the Brain's ramp (start 10 a day, step up to 30-50 over several weeks), sending only in the recipient's office
  hours with random gaps. Pause on any complaint and when hard bounces pass 3%.
- SPF, DKIM and DMARC on crashexplainer.com in Cloudflare (both Google and Microsoft give the records), plus the
  `List-Unsubscribe` and one-click headers already planned.
- Do **not** use third-party "warm-up networks" (automatic fake opens and replies); Namecheap bans them outright and
  they look like abuse to every provider.
- Consider sending from a second domain (for example getcrashexplainer.com) so a reputation problem never touches the
  main domain; that doubles the mailbox and domain cost and was not costed here.

## Not verified here

- The live text of the Google Workspace AUP (only the 2021/2023 archived versions came back in search), Zoho's usage
  policy page, Migadu's terms, Purelymail, MXroute, Fastmail, Namecheap, Hostinger, IONOS, Resend, Brevo, Mailgun and
  Postmark: all from search extracts, not read on the page.
- Exchange Online Plan 1 euro price after Microsoft's July/August 2026 price changes (the Irish page still showed
  €3.50; a German reseller lists €3.68), and the exact surcharge for a monthly term.
- Whether Microsoft re-enabling Basic auth for SMTP stays possible for existing tenants after December 2026 (one
  non-Microsoft source says admins can switch it back on until final removal).
- MXroute, Postmark and Cloudflare Email Service prices and Cloudflare's sending policy.
