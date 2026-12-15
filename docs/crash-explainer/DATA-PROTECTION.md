# Crash Explainer: may we receive the firm's files, and how do we protect them? (15 Dec 2026)

Jarne's question: "We moeten ook wel zeker zijn, als ze ons dan een file doorsturen, dat dat ten eerste beschermd is en
dat we dat mogen krijgen."

**Short answer.** Yes, a US (or UK/CA/IE/AU) law firm may share case materials with an outside vendor like us, but the
*firm* must first make "reasonable efforts" that we keep them confidential and secure: in practice a written
confidentiality undertaking, reasonable security, and the client's consent where its state requires it. Because we
are in the EU, the GDPR applies to *us* as the firm's processor: we need an Article 28 contract, Article 32 security
and a breach notice duty. HIPAA normally does not apply (a plaintiff firm is not a covered entity, so we are not a
business associate), but we still ask firms not to send medical records. Everything below is built or written; the
three documents are drafts that a lawyer should glance at before the first order.

This is research, not legal advice. Sources at the bottom; where I could only reach secondary sources, it says so.

---

## 1. What the sending firm must do (US professional rules)

| Rule | What it says for us |
|---|---|
| **ABA Model Rule 1.6(c)** | A lawyer must make "reasonable efforts to prevent the inadvertent or unauthorized disclosure of, or unauthorized access to" client information. Comment [18] judges "reasonable" by factors such as the sensitivity of the information, the likelihood of disclosure without more safeguards, the cost and difficulty of more safeguards, and whether they would hurt the representation. Risk-based, not a fixed checklist. |
| **ABA Model Rule 5.3** (and Comment [3]) | A lawyer may use nonlawyers *outside* the firm (vendors), but must make reasonable efforts that the vendor's conduct is compatible with the lawyer's own duties, taking into account the vendor's experience, the nature of the service and the protections it gives confidential information. |
| **ABA Formal Op. 08-451** (2008, outsourcing) | Outsourcing legal and *nonlegal* support work is permitted. Written confidentiality agreements with the provider are strongly advisable. Some states go further: e.g. Ohio (Op. 2009-06) and North Carolina require the client's informed consent before outsourcing. |
| **ABA Formal Op. 477R** (2017, securing communications) | Reasonable security for client information, case by case; for highly sensitive information more (e.g. encryption), and understand how vendors handle it. |
| **ABA Formal Op. 498** (2021, virtual practice) | Vendor contracts should require confidentiality, and lawyers should know who can access the data. |
| **State data-security laws** | Some states make vendors a contract point. Massachusetts 201 CMR 17.03: a business holding a MA resident's personal information (name + SSN, licence or account number) must pick vendors able to protect it and *require it by contract*. Our terms contain that undertaking, and we ask firms to redact those numbers anyway. |

**So the firm needs from us:** a written confidentiality undertaking with stated security (our
*Confidentiality & Data Processing Terms*), and it must itself decide whether its state needs client consent. We
cannot check that for every state, so the form makes the firm **confirm it is authorised to share, with client
consent where required** (confirmation (a)).

## 2. What applies to us: the GDPR

* **Are we covered?** Yes. We are *established in the EU* (Jarne's business, Czechia or Belgium), so GDPR Art. 3(1)
  applies to our processing wherever the people are. The EDPB (Guidelines 3/2018) says an EU processor working for a
  non-EU controller has only the *processor* obligations; the US firm does not become subject to the GDPR just
  because it uses us.
* **Our role.** For the case materials the firm decides purpose and means: the **firm is controller, we are
  processor**. For our own data (firm contact details, invoices, outreach e-mails) we are controller.
* **What a processor must have** (directly applicable to us):
  * **Art. 28(3) contract**: process only on documented instructions; confidentiality of anyone who sees the data;
    Art. 32 security; subprocessors only with authorisation and the same terms; help with data subject requests and
    assessments; delete or return at the end; give information for audits. Our Confidentiality & Data Processing
    Terms cover each point.
  * **Art. 30(2) record** of processing activities (a short list; the small-business exemption in Art. 30(5) is
    uncertain because the processing is not occasional). The table in our terms plus this document is that record.
  * **Art. 32 security**: encryption, access control, ability to restore, regular testing. See section 5.
  * **Art. 33(2)**: tell the controller of a breach "without undue delay". We promise 48 hours.
* **International transfers.** Data comes *from* the US *to* us: that direction is not a GDPR transfer (Chapter V only
  governs data leaving the EU/EEA). Sending data *back* to the US firm, or using a US subprocessor (Railway), is an
  export by us. The EDPB (Guidelines 05/2021) treats processor-to-non-EU-controller as a transfer; the tool for it is
  the **2021 SCCs, Module 4 (processor to controller)**, which our terms incorporate by reference. Two practical
  points make this light: the delivered MP4 contains **no client names**, and we send back nothing the firm did not
  give us. For Railway: check whether it is EU-U.S. Data Privacy Framework certified or offers SCCs in its DPA
  (not verified here: the americanbar.org and other sites were not reachable from this session, and Firecrawl
  credits ran out).
* **Czech / Belgian angle.** The GDPR applies directly; Czechia adds Act No. 110/2019 Coll. (supervisory authority
  ÚOOÚ, uoou.gov.cz), Belgium the Act of 30 July 2018 (authority GBA/APD). Which one supervises us depends on where
  the business is registered; Jarne must settle that (the address on the pages).
* **UK firms.** The UK firm is controller under the **UK GDPR** and needs an Art. 28 UK GDPR contract with us: our
  terms serve for that. UK-to-EU transfers are allowed (the UK treats the EEA as adequate), and the EU renewed its
  adequacy decision for the UK on 19 Dec 2025, until 27 Dec 2031, so sending back to a UK firm is also fine.
* **Our outreach e-mails.** Firm role addresses from the firm's own site, legitimate interest (Art. 6(1)(f)), opt-out
  honoured: covered in the Privacy Notice (and CAN-SPAM in RESEARCH.md).

## 3. HIPAA: are we a business associate?

**Normally not.** HIPAA binds covered entities (health plans, clearinghouses, providers that bill electronically) and
their business associates. A personal-injury firm representing the *injured person* is not a covered entity: it gets
medical records from the client via a HIPAA authorization, on the client's behalf, not "on behalf of" a covered
entity, so plaintiff firms are generally not business associates, and neither is their vendor. Exception: a firm
*defending* a hospital or doctor can be a business associate of that provider; its vendor handling PHI would then be
a subcontractor business associate needing a BAA. We serve plaintiff firms and need no medical data, so the rule is
simple: **we do not accept medical records** (offer page, form, terms), and if any arrive we ask the firm to take them
back and delete our copy. Sources for this point are secondary (law-firm and bar materials); 45 CFR 160.103 is the
definition to check.

## 4. Data minimisation in the product (built)

* Offer page: a "Please do not send" card (medical records; client names, DOB, SSN, licence, plate and policy
  numbers; anything not needed), "Vehicle 1 / Driver A are enough".
* Order form: the summary hint says no names or injuries; the link hint says view-only, only what the animation needs.
* **Three separate confirmations** replace the single checkbox, each with its own error message:
  (a) authorised to share for this purpose, with client consent where required;
  (b) medical records and unneeded personal data removed;
  (c) Terms of Service and Confidentiality & Data Processing Terms accepted.
  The order stores each confirmation, `termsVersion` (now `2026-12-15`; Jarne chose no lawyer review) and `termsAcceptedAt`.
* The Telegram message about a new order carries only the firm name and e-mail, never the case facts (tested).

## 5. How files are protected (built)

* **Files stay in the firm's share link.** Jarne views them there. A copy is made only when needed.
* **Copy = encrypted.** The Brain downloads (Dropbox or Google Drive file links) or Jarne uploads into
  `storage/crash-explainer/orders/<order id>/files/`, each file encrypted with **AES-256-GCM**, key from env var
  **`CRASH_FILES_KEY`** (32 bytes), fresh IV per file, the order id and file name bound in as AAD (a file cannot be
  swapped between orders). Without a valid key nothing is downloaded or written, the refusal is logged and the
  dashboard says why. Folders 0700, files 0600, never served publicly (no static route), never in git (`storage/` is
  ignored).
* **Never sent to an AI model.** `src/lib/crashFiles.ts` imports nothing from the model client (a test checks this).
  Only the facts Jarne types into the animation job go to tools, and those contain no names.
* **Access log per order** (`CrashFileAccess`: who, when, what: stored, read, refused, purged), viewable via
  `/api/crash-explainer/orders/:id/access`.
* **Automatic purge.** Marking an order *delivered* or *cancelled* starts the clock (`closedAt`). The job
  `crash-explainer:purge_files` runs every night at 03:43 and deletes the order's whole folder (files and work folder)
  30 days later, wipes the case summary and link from the order, and logs it. It keeps running even if the business
  is paused (`keepRunning`). "🗑 Bestanden nu wissen" on the dashboard does the same at once.
* **Deliverable** contains no client names (a production rule; the facts list uses "Vehicle 1 / Driver A").
* **Caveat: volume backups.** If Railway volume backups are switched on, a purged file can live on in a backup until
  that backup expires. It stays encrypted (useless without the key), but the honest fix is to keep backups off for
  the volume or short-lived. Not checked from here.

## 6. What WE must have in place (minimal, concrete)

| # | What | Status |
|---|---|---|
| 1 | Confidentiality & Data Processing Terms (Art. 28 + confidentiality undertaking) linked from the form | Built, draft |
| 2 | Terms of Service with illustrative-only disclaimer, liability cap at the fee, refund | Built, draft |
| 3 | Privacy Notice for the site, orders and outreach e-mails | Built, draft |
| 4 | Three confirmations per order, terms version and time stored | Built |
| 5 | Encryption at rest with a key only on the server | Built; **Jarne sets `CRASH_FILES_KEY`** |
| 6 | Access log, 30-day purge, delete-now | Built |
| 7 | Business name and address on all pages | **Jarne fills in** (dashboard setting "Postadres") |
| 8 | Lawyer glance at the three documents | **Jarne decides** (see STEPS-JARNE.md) |
| 9 | Subprocessor check: Railway DPA/DPF and data region; e-mail provider once chosen | To do before first order |
| 10 | Strong admin token and 2FA on Railway/GitHub accounts | Jarne (existing practice) |

## Sources

* ABA Model Rule 5.3 comments: https://www.americanbar.org/groups/professional_responsibility/publications/model_rules_of_professional_conduct/rule_5_3_responsibilities_regarding_nonlawyer_assistant/comment_on_rule_5_3/ ; state versions quoting Comment [3]: https://www.courts.wa.gov/court_rules/pdf/RPC/GA_RPC_05_03_00.pdf , https://www.courtrules.net/illinois/illinois-professional-conduct/rule-5-3
* Rule 1.6 Comment [18] factors: https://www.courtrules.net/new_hampshire/new-hampshire-professional-conduct/rule-1-6 , https://www.michbar.org/file/opinions/ethics/safeguarding_data.pdf , https://www.shb.com/-/media/files/updateofthelaw/2018/tab6privacyupdate2018.pdf
* ABA Formal Op. 08-451 (summaries; the PDF was not reachable): https://abajournal.com/magazine/article/a_qualified_yes1 , https://www.ncbar.gov/for-lawyers/ethics/adopted-opinions/2011-formal-ethics-opinion-14/ , https://lprb.mncourts.gov/articles/Articles/ABA%20addresses%20foreign%20outsourcing%20of%20legal%20work.pdf
* ABA Formal Op. 477R: https://docs.tbpr.org/pub/aba%20formal%20opinion%20477.authcheckdam.pdf , https://www.abajournal.com/news/article/ethics_opinion_addresses_attorneys_obligations_secure_client_communications
* ABA Formal Op. 498: https://www.lawnext.com/wp-content/uploads/2021/03/aba-formal-opinion-498.pdf , https://hklaw.com/en/insights/publications/2021/03/aba-offers-general-guidance-for-virtual-law-practices
* Massachusetts 201 CMR 17.00: https://www.mass.gov/regulations/201-cmr-1700-standards-for-the-protection-of-personal-information-of-ma-residents , checklist https://www.mass.gov/info-details/201-cmr-1700-compliance-checklist
* EDPB Guidelines 3/2018 (territorial scope): https://edpb.europa.eu/sites/edpb/files/files/file1/edpb_guidelines_3_2018_territorial_scope_en.pdf
* EDPB Guidelines 05/2021 (Art. 3 and Chapter V): https://www.edpb.europa.eu/our-work-tools/our-documents/guidelines/guidelines-052021-interplay-between-application-article-3_en
* 2021 SCCs and Module 4: https://commission.europa.eu/law/law-topic/data-protection/international-dimension-data-protection/new-standard-contractual-clauses-questions-and-answers-overview_en , text https://commission.europa.eu/system/files/2021-06/1_en_annexe_acte_autonome_cp_part1_v5_0.pdf
* EU adequacy for the UK renewed to 27 Dec 2031: https://europa.eu/newsroom/ecpc-failover/pdf/ip-25-3059_en.pdf , https://www.lawsociety.ie/gazette/top-stories/2025/december/eu-renews-post-brexit-data-decision/
* Czech Act No. 110/2019 Coll.: https://uoou.gov.cz/media/act-no-110-2019-coll.pdf
* HIPAA and law firms (secondary): https://www.lexitaslegal.com/resources/understanding-hipaa-compliance-for-law-firms , https://www.paubox.com/blog/when-hipaa-applies-to-legal-services , https://www.hhs.gov/hipaa/for-professionals/covered-entities/sample-business-associate-agreement-provisions/
* Railway sealed variables and volumes: https://docs.railway.com/variables#sealed-variables , https://docs.railway.com/volumes/backups
