// Crash Explainer: free pre-send address check (17 Dec). 2 of the first 5 cold e-mails hard-bounced, which paused the
// only mailbox (lib/crashSending.ts pauseReason) and risks crashexplainer.com's reputation. Every address must pass
// this before it is drafted, approved or sent:
//  - syntax (RFC 5321 lengths, no empty labels), no placeholder / no-reply / disposable address;
//  - published on the firm's own site: the page we found it on (sourceUrl or evidenceUrl) is on the address's domain,
//    so never a guessed info@ (lead search only keeps addresses it saw there; this keeps it that way for any source);
//  - DNS: the domain exists and has a usable MX record (no MX, a null MX, a parked or local mail host = permanent);
//  - no earlier hard bounce on the same domain.
// Never an SMTP RCPT probe (that itself looks like a dictionary attack and hurts the sending domain) and never a paid
// verification API. A DNS time-out is "temporary": the address is tried again later, not held against it.
import { promises as dns } from "node:dns";
import { db } from "../db.js";
import { bestAddress, mailHostOf } from "./crashAddress.js";

export type MxLookup = (domain: string) => Promise<{ exchange: string; priority: number }[]>;
export const realMxLookup: MxLookup = (domain) => dns.resolveMx(domain);

export type VerifyResult = { ok: true; mailHost?: string | null } | { ok: false; permanent: boolean; reason: string };
export interface AddressLead { email: string; sourceUrl: string; evidenceUrl?: string | null }

/** How long a passed check counts before it is done again (DNS changes; firms move mail). */
export const VERIFY_TTL_MS = 3 * 86_400_000;

const LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
const LOCAL = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/;
/** Example and website-builder domains that show up in page source but are nobody's inbox. */
const PLACEHOLDER_DOMAINS = ["example.com", "example.org", "example.net", "domain.com", "yourdomain.com", "yoursite.com", "website.com", "email.com", "test.com", "sentry.io", "wixpress.com", "sentry-next.wixpress.com", "godaddy.com", "squarespace.com"];
const PLACEHOLDER_LOCALS = new Set(["your", "yourname", "youremail", "name", "email", "user", "username", "example", "someone", "firstname.lastname", "john.doe", "johndoe"]);
const NO_REPLY = /^(no-?reply|do-?not-?reply|donotreply|mailer-daemon|postmaster|bounce[s]?)$/;
/** Common throw-away mail services (a firm's real address is never on one). */
const DISPOSABLE = new Set(["mailinator.com", "guerrillamail.com", "guerrillamail.net", "10minutemail.com", "yopmail.com", "tempmail.com", "temp-mail.org", "trashmail.com", "sharklasers.com", "getnada.com", "dispostable.com", "maildrop.cc", "throwawaymail.com", "fakeinbox.com", "mintemail.com", "emailondeck.com", "moakt.com", "tempail.com", "mohmal.com", "spamgourmet.com"]);
/** Mail hosts of domain-parking services: such a domain receives nothing a firm reads. */
const PARKED_MX = /(^|\.)(sedoparking\.com|parkingcrew\.net|above\.com|bodis\.com|dan\.com|afternic\.com|parklogic\.com|domaincontrol\.com\.parked|hugedomains\.com)$/;

const hostOf = (u: string | null | undefined) => { try { return u ? new URL(u).hostname.toLowerCase().replace(/^www\./, "") : ""; } catch { return ""; } };
const onDomain = (domain: string, host: string) => !!host && (domain === host || domain.endsWith(`.${host}`) || host.endsWith(`.${domain}`));
const isUnder = (domain: string, list: string[]) => list.some((d) => domain === d || domain.endsWith(`.${d}`));

/** The checks that need no network. Null = fine; else the reason (Dutch, for the dashboard). */
export function addressIssue(l: AddressLead): string | null {
  const email = l.email.trim().toLowerCase();
  if (email.length > 254 || (email.match(/@/g) ?? []).length !== 1) return "ongeldig adres (syntaxis)";
  const [local, domain] = email.split("@");
  const labels = domain.split(".");
  if (!local || local.length > 64 || !LOCAL.test(local)) return "ongeldig adres (syntaxis)";
  if (labels.length < 2 || labels.some((x) => !LABEL.test(x)) || !/^[a-z]{2,}$/.test(labels[labels.length - 1])) return "ongeldig adres (syntaxis)";
  if (isUnder(domain, PLACEHOLDER_DOMAINS) || PLACEHOLDER_LOCALS.has(local)) return "voorbeeldadres (placeholder), niemands inbox";
  if (NO_REPLY.test(local)) return "no-reply-adres";
  if (DISPOSABLE.has(domain)) return "wegwerpadres";
  if (!onDomain(domain, hostOf(l.sourceUrl)) && !onDomain(domain, hostOf(l.evidenceUrl))) return "adres niet op de eigen site van het kantoor gezien (geraden of van een andere site)";
  return null;
}

/** DNS MX check. Null = the domain takes mail; else whether the failure is permanent and why. */
export async function mxIssue(domain: string, lookup: MxLookup = realMxLookup): Promise<{ permanent: boolean; reason: string } | null> {
  const r = await mxCheck(domain, lookup);
  return "hosts" in r ? null : r;
}

/** mxIssue with the mail hosts when the domain takes mail. */
async function mxCheck(domain: string, lookup: MxLookup): Promise<{ permanent: boolean; reason: string } | { hosts: string[] }> {
  let rows: { exchange: string; priority: number }[];
  try {
    rows = await lookup(domain);
  } catch (err) {
    const code = (err as { code?: string }).code ?? "";
    if (code === "ENOTFOUND" || code === "NXDOMAIN") return { permanent: true, reason: "domein bestaat niet (DNS)" };
    if (code === "ENODATA") return { permanent: true, reason: "geen MX-record: het domein ontvangt geen mail" };
    return { permanent: false, reason: `DNS tijdelijk niet bereikbaar (${code || "fout"})` };
  }
  if (!rows.length) return { permanent: true, reason: "geen MX-record: het domein ontvangt geen mail" };
  const hosts = rows.map((r) => r.exchange.trim().toLowerCase().replace(/\.$/, ""));
  if (hosts.every((h) => h === "")) return { permanent: true, reason: "null MX: het domein weigert alle mail" };
  const usable = hosts.filter((h) => h && h !== "localhost" && !/^\d{1,3}(\.\d{1,3}){3}$/.test(h) && !h.startsWith("127."));
  if (!usable.length) return { permanent: true, reason: "MX wijst naar localhost of een IP-adres" };
  if (usable.every((h) => PARKED_MX.test(h))) return { permanent: true, reason: "geparkeerd domein (MX van een parkeerdienst)" };
  return { hosts: usable };
}

/** All checks, cheapest first: no DNS lookup for an address that already fails a pure rule. */
export async function verifyAddress(l: AddressLead, o: { mx?: MxLookup; bouncedDomains?: Set<string> } = {}): Promise<VerifyResult> {
  const pure = addressIssue(l);
  if (pure) return { ok: false, permanent: true, reason: pure };
  const domain = l.email.trim().toLowerCase().split("@")[1];
  if (o.bouncedDomains?.has(domain)) return { ok: false, permanent: true, reason: "eerder een harde bounce op dit domein" };
  const mx = await mxCheck(domain, o.mx ?? realMxLookup);
  if (!("hosts" in mx)) return { ok: false, ...mx };
  return { ok: true, mailHost: mailHostOf(mx.hosts) };
}

export const domainOfEmail = (email: string) => email.trim().toLowerCase().split("@")[1] ?? "";

// ------------------------------------------------------------------ on the stored leads (DB)
/** Domains that hard-bounced before: no other address on them is tried. */
export async function bouncedDomains(): Promise<Set<string>> {
  const rows = await db.crashSendEvent.findMany({ where: { kind: "hard_bounce", recipient: { not: null } }, select: { recipient: true } });
  return new Set(rows.map((r) => domainOfEmail(r.recipient ?? "")).filter(Boolean));
}

type LeadRow = { id: string; email: string; website: string; sourceUrl: string; evidenceUrl: string | null; verifiedAt: Date | null; verifyNote: string | null; addressScore: number | null };
/** Fetches a lead's own pages again (lead page first, then home and contact pages, robots.txt respected). */
export type LeadPages = (lead: { website: string; sourceUrl: string; evidenceUrl: string | null }) => Promise<{ url: string; text: string }[]>;

/**
 * Checks one stored lead and writes the outcome: "ok" (with the time), or for a permanent failure the lead becomes
 * "invalid_address" and its open e-mails (draft, in review, approved) "invalid", so they are never sent. A temporary
 * DNS failure writes nothing: it is tried again on the next pass. A pass younger than VERIFY_TTL_MS is reused.
 * 17 Dec (4 of 15 bounced): with `pages`, a lead stored before the address score existed (addressScore null) is judged
 * on its own site again (lib/crashAddress.ts): an address only in footer boilerplate, hidden source or a builder
 * template, or no longer on the site, fails for good; a site that does not answer only waits.
 */
export async function checkLead(lead: LeadRow, o: { mx?: MxLookup; bounced?: Set<string>; now?: Date; force?: boolean; pages?: LeadPages } = {}): Promise<VerifyResult> {
  const now = o.now ?? new Date();
  const scored = lead.addressScore != null || !o.pages;
  const fresh = lead.verifyNote === "ok" && !!lead.verifiedAt && now.getTime() - lead.verifiedAt.getTime() < VERIFY_TTL_MS;
  if (!o.force && scored && fresh && !o.bounced?.has(domainOfEmail(lead.email))) return { ok: true };
  let r: VerifyResult = await verifyAddress(lead, { mx: o.mx, bouncedDomains: o.bounced });
  let address: { addressScore: number; addressSource: string } | null = null;
  // 21 Dec (Jarne: "altijd alles controleren, zodat ze niet meer terugkomen"): not only a lead stored before the score,
  // but also a scored lead whose last check is older than VERIFY_TTL_MS is looked at on its own site again before it
  // leaves: a firm that rebranded or moved (its old domain redirecting to the new site) no longer publishes the old
  // address. (Lead search checks every new lead on the spot, so a scored lead always has a verifiedAt.)
  const stale = !!lead.verifiedAt && !fresh;
  if (r.ok && o.pages && (!scored || stale)) {
    const pages = await o.pages(lead).catch(() => []);
    if (!pages.length) return { ok: false, permanent: false, reason: "site nu niet bereikbaar (adres niet na te kijken)" };
    const pick = bestAddress(pages, lead.website, { only: lead.email });
    if (pick.ok) address = { addressScore: pick.score, addressSource: pick.source };
    else r = { ok: false, permanent: true, reason: `adres: ${pick.reason}` };
  }
  if (r.ok) {
    await db.crashLead.update({ where: { id: lead.id }, data: { verifiedAt: now, verifyNote: "ok", ...(r.mailHost ? { mailHost: r.mailHost } : {}), ...address } });
  } else if (r.permanent) {
    await db.crashLead.update({ where: { id: lead.id }, data: { verifiedAt: now, verifyNote: r.reason.slice(0, 200), status: "invalid_address" } });
    await db.crashEmail.updateMany({ where: { leadId: lead.id, status: { in: ["draft", "pf_draft", "in_review", "approved"] } }, data: { status: "invalid" } });
  }
  return r;
}

/** Every approved e-mail's address checked again now (before a resume, or from the dashboard). Domains only in the result. */
export async function recheckQueue(o: { mx?: MxLookup; now?: Date; pages?: LeadPages } = {}): Promise<{ checked: number; ok: number; invalid: { domain: string; reason: string }[]; unknown: number }> {
  const bounced = await bouncedDomains();
  const emails = await db.crashEmail.findMany({ where: { status: "approved" }, include: { lead: true }, orderBy: { createdAt: "asc" }, take: 500 });
  const out = { checked: 0, ok: 0, invalid: [] as { domain: string; reason: string }[], unknown: 0 };
  for (const e of emails) {
    out.checked++;
    const r = await checkLead(e.lead, { mx: o.mx, bounced, now: o.now, force: true, pages: o.pages });
    if (r.ok) out.ok++;
    else if (r.permanent) out.invalid.push({ domain: domainOfEmail(e.lead.email), reason: r.reason });
    else out.unknown++;
  }
  return out;
}
