// Crash Explainer: which published address is really read (17 Dec). 4 of the first 15 cold e-mails hard-bounced, all
// to info@ addresses that passed the free check (crashVerify.ts): the domains take mail, the mailbox does not exist
// ("550 5.1.10 RecipientNotFound", "550 5.7.1 User email address is marked as invalid"). The old lead search took any
// role address anywhere in the raw page source, so a theme footer, a script, a comment or a builder template counted
// as much as a real "Email us" link. Here an address is scored by WHERE the firm publishes it, from the pages we already
// fetch: free, no SMTP probe, no paid API.
//  - mailto: link in the page body (Cloudflare-protected ones decoded: Cloudflare only hides addresses the site shows)
//    = 3, on a contact page 4;
//  - schema.org JSON-LD "email", a mailto: link in the footer, or the address as visible body text = 2 (body text on
//    a contact page 3);
//  - visible only in the footer = 1 (theme boilerplate, often never set up as a mailbox);
//  - only in scripts, attributes or comments = 0.
// An address needs ADDRESS_MIN_SCORE; on a generic web-builder site (Wix, Squarespace, GoDaddy, ...) only a mailto: link
// outside the footer counts, because their templates ship placeholder addresses on the firm's own domain. When a firm
// publishes several role addresses the best-scored one is taken; the role order (intake first) only breaks ties.

// Address policy (17 Dec, Verbeterlijst #1): ROLE addresses only, never a person's, not even a named attorney's or case
// manager's address the firm publishes on a bio page. Source: Jarne's approved plan for this business ("leads uit
// openbare bronnen (alleen info@/intake@)", src/businesses.ts), enforced twice (here and crashCountries.leadGate) and
// required for Canada (PIPEDA s. 7.1) and our narrow UK/IE reading. Changing it is Jarne's call, not the Brain's.
// Within that rule: intake-type names first (the inbox that handles new cases), then contact@, then info@ (all 4 of
// our first hard bounces were info@ aliases), and the same names written with a dot, dash or underscore.
/** Role addresses a firm publishes for new business; never a person's name. Earlier = preferred at an equal score. */
export const ROLES = [
  "intake", "newclients", "newclient", "newcases", "newcase", "cases", "clientintake", "caseintake", "intakes",
  "caseevaluation", "caseeval", "freeconsultation", "freeconsult", "consultation", "consultations", "consult",
  "referrals", "referral", "contact", "contactus", "info", "office", "hello", "inquiries", "inquiry", "help", "frontdesk",
  "reception", "admin", "mail", "law", "lawfirm", "attorneys", "lawyers",
];
const ROLE_RANK = new Map(ROLES.map((r, i) => [r, i]));
const roleKey = (local: string) => local.toLowerCase().replace(/[._-]/g, "");
/** A role name (also written "new.clients", "case-evaluation"); a person's name never is. */
export const isRoleLocal = (local: string) => ROLE_RANK.has(roleKey(local));
const roleRank = (email: string) => ROLE_RANK.get(roleKey(email.split("@")[0])) ?? ROLES.length;

export const ADDRESS_MIN_SCORE = 2;
/** On a generic web-builder site: only a mailto: link outside the footer. */
export const BUILDER_MIN_SCORE = 3;

export type Where = "mailto" | "text" | "jsonld" | "footer-mailto" | "footer-text" | "hidden";
const WEIGHT: Record<Where, number> = { mailto: 3, text: 2, jsonld: 2, "footer-mailto": 2, "footer-text": 1, hidden: 0 };
const ORDER: Where[] = ["mailto", "text", "jsonld", "footer-mailto", "footer-text", "hidden"];
const LABEL: Record<Where, string> = {
  mailto: "mailto-link", text: "zichtbare tekst", jsonld: "JSON-LD (schema.org)", "footer-mailto": "mailto-link in de voettekst",
  "footer-text": "voettekst-tekst", hidden: "verborgen broncode",
};

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
const hostOf = (u: string) => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ""); } catch { return ""; } };
const pathOf = (u: string) => { try { return new URL(u).pathname || "/"; } catch { return "/"; } };
const isContactPage = (u: string) => /contact/i.test(pathOf(u));

/** Cloudflare email protection: first byte is the key, every next byte XOR key. Null when it is not an address. */
export function decodeCfEmail(hex: string): string | null {
  if (!/^(?:[0-9a-f]{2}){2,}$/i.test(hex)) return null;
  const key = parseInt(hex.slice(0, 2), 16);
  let out = "";
  for (let i = 2; i < hex.length; i += 2) out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key);
  return /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(out) ? out.toLowerCase() : null;
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", commat: "@", period: "." };
function decodeEntities(s: string): string {
  return s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&(amp|lt|gt|quot|apos|nbsp|commat|period);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}

/** Cloudflare-protected links and spans become plain mailto links and text (only what the site itself publishes). */
export function unprotect(html: string): string {
  return html
    .replace(/<(\w+)\b[^>]*\bdata-cfemail\s*=\s*["']([0-9a-f]+)["'][^>]*>[\s\S]*?<\/\1>/gi, (m, _t, hex) => decodeCfEmail(hex) ?? m)
    .replace(/href\s*=\s*["'][^"']*\/cdn-cgi\/l\/email-protection#([0-9a-f]+)["']/gi, (m, hex) => { const e = decodeCfEmail(hex); return e ? `href="mailto:${e}"` : m; });
}

/** Same length, so positions in the result match the input. */
const blank = (s: string) => s.replace(/[^\n]/g, " ");

/** Where the footer starts: a <footer> element or an element (not html/body) whose id or class names a footer. */
function footerStart(html: string): number {
  const m = /<footer\b|<(?!body\b|html\b)[a-z][a-z0-9]*\b[^>]*\b(?:id|class)\s*=\s*["'][^"']*\bfooter\b[^"']*["']/i.exec(html);
  return m ? m.index : Infinity;
}

/**
 * Every role-capable address on the firm's own domain in one page, each with the best place it appears. Includes
 * non-role addresses too (callers filter), but only on the firm's domain and never an image file name.
 */
export function addressesOnPage(rawHtml: string, pageUrl: string): { email: string; where: Where }[] {
  const host = hostOf(pageUrl);
  if (!host) return [];
  const html = decodeEntities(unprotect(rawHtml));
  const foot = footerStart(html);
  const best = new Map<string, Where>();
  const add = (raw: string, where: Where) => {
    const e = raw.trim().toLowerCase().replace(/\.$/, "");
    if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(e) || /\.(png|jpe?g|gif|svg|webp|css|js)$/.test(e)) return;
    const domain = e.split("@")[1];
    if (domain !== host && !domain.endsWith(`.${host}`)) return;
    const cur = best.get(e);
    if (!cur || ORDER.indexOf(where) < ORDER.indexOf(cur)) best.set(e, where);
  };
  // mailto: links
  for (const m of html.matchAll(/href\s*=\s*["']?\s*mailto:([^"'?\s>]+)/gi)) {
    let v = m[1];
    try { v = decodeURIComponent(v); } catch { /* keep as is */ }
    add(v, (m.index ?? 0) >= foot ? "footer-mailto" : "mailto");
  }
  // schema.org JSON-LD
  for (const m of html.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi))
    for (const e of m[1].matchAll(/"email"\s*:\s*"(?:mailto:)?([^"]+)"/gi)) add(e[1], "jsonld");
  // visible text: scripts, styles, comments, templates and every tag (with its attributes) blanked out
  const visible = html
    .replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<template\b[\s\S]*?<\/template>|<!--[\s\S]*?-->|<head\b[\s\S]*?<\/head>/gi, blank)
    .replace(/<[^>]*>/g, blank);
  for (const m of visible.matchAll(EMAIL_RE)) add(m[0], (m.index ?? 0) >= foot ? "footer-text" : "text");
  // anything else in the source
  for (const m of html.matchAll(EMAIL_RE)) add(m[0], "hidden");
  return [...best].map(([email, where]) => ({ email, where }));
}

/** An address's score from all places it appears (best one counts). */
export function scoreAddress(seen: { where: Where; contactPage: boolean }[]): number {
  return Math.max(0, ...seen.map((s) => WEIGHT[s.where] + (s.contactPage && (s.where === "mailto" || s.where === "text") ? 1 : 0)));
}

const BUILDER_ASSETS: [RegExp, string][] = [
  [/wixstatic\.com|parastorage\.com/, "wix"], [/squarespace(?:-cdn)?\.com/, "squarespace"], [/wsimg\.com/, "godaddy"],
  [/weebly\.com|editmysite\.com/, "weebly"], [/cdn-website\.com|multiscreensite\.com/, "duda"], [/jimdo(?:cdn|static)?\.com/, "jimdo"],
];
const BUILDER_GENERATORS = /\b(wix|squarespace|godaddy|weebly|duda|jimdo|site123|webnode)\b/i;

/** A generic web-builder site (its templates ship placeholder addresses), from its own asset hosts or generator tag. */
export function siteBuilder(html: string): string | null {
  for (const m of html.matchAll(/\bsrc\s*=\s*["']([^"']+)["']/gi))
    for (const [re, name] of BUILDER_ASSETS) if (re.test(m[1].toLowerCase())) return name;
  const gen = /<meta\b[^>]*name\s*=\s*["']generator["'][^>]*>/i.exec(html)?.[0] ?? "";
  const g = BUILDER_GENERATORS.exec(/content\s*=\s*["']([^"']*)["']/i.exec(gen)?.[1] ?? "");
  return g ? g[1].toLowerCase() : null;
}

export type AddressPick =
  | { ok: true; email: string; score: number; where: Where; page: string; source: string }
  | { ok: false; reason: string };

interface Candidate { email: string; score: number; where: Where; page: string }

/**
 * The address to write to from a firm's fetched pages, or why none is good enough. With `only`, judges that one address
 * (a lead already in the queue) and names a better one when the site has it.
 */
export function bestAddress(pages: { url: string; text: string }[], origin: string, o: { only?: string } = {}): AddressPick {
  const builder = pages.map((p) => siteBuilder(p.text)).find(Boolean) ?? null;
  const min = builder ? BUILDER_MIN_SCORE : ADDRESS_MIN_SCORE;
  const byEmail = new Map<string, Candidate>();
  for (const p of pages) {
    const url = hostOf(p.url) ? p.url : `${origin.replace(/\/$/, "")}${p.url}`;
    for (const a of addressesOnPage(p.text, url)) {
      if (!isRoleLocal(a.email.split("@")[0])) continue;
      const score = scoreAddress([{ where: a.where, contactPage: isContactPage(url) }]);
      const cur = byEmail.get(a.email);
      if (!cur || score > cur.score) byEmail.set(a.email, { email: a.email, score, where: a.where, page: url });
    }
  }
  const list = [...byEmail.values()].sort((a, b) => b.score - a.score || roleRank(a.email) - roleRank(b.email));
  const passes = (c: Candidate) => c.score >= min;
  const weak = (c: Candidate) =>
    builder && c.score >= ADDRESS_MIN_SCORE ? `${c.email}: site van een websitebouwer (${builder}), daar telt alleen een mailto-link buiten de voettekst`
      : c.where === "footer-text" || c.where === "footer-mailto" ? `${c.email} staat alleen in de voettekst (sjabloon), niet als mailto-link of in de tekst`
      : c.where === "hidden" ? `${c.email} staat alleen in verborgen broncode (script, attribuut of commentaar)`
      : `${c.email} te zwak gepubliceerd (${LABEL[c.where]})`;
  const ok = (c: Candidate): AddressPick => ({ ok: true, ...c, source: `${LABEL[c.where]} op ${pathOf(c.page)}` });
  const better = list.find(passes);
  if (o.only) {
    const e = o.only.trim().toLowerCase();
    const c = byEmail.get(e);
    if (!c) return { ok: false, reason: `adres niet meer op de site gevonden${better ? `; beter: ${better.email}` : ""}` };
    if (passes(c)) return ok(c);
    return { ok: false, reason: `${weak(c)}${better && better.email !== e ? `; beter: ${better.email}` : ""}` };
  }
  if (better) return ok(better);
  if (!list.length) return { ok: false, reason: "geen algemeen adres" };
  return { ok: false, reason: weak(list[0]) };
}

/** Who runs a domain's mail, from its MX hosts (kept with the lead to learn which hosts bounce). */
export function mailHostOf(hosts: string[]): string | null {
  const hs = hosts.map((h) => h.trim().toLowerCase().replace(/\.$/, "")).filter(Boolean);
  if (!hs.length) return null;
  if (hs.some((h) => h.endsWith(".outlook.com") || h.endsWith(".office365.us"))) return "microsoft";
  if (hs.some((h) => h.endsWith("google.com") || h.endsWith("googlemail.com"))) return "google";
  // 22 Dec: iCloud custom domains (mx01.mail.icloud.com) refuse by policy ([HM07]); kept apart to learn from it.
  if (hs.some((h) => h.endsWith(".icloud.com") || h.endsWith(".me.com"))) return "apple";
  return hs[0].split(".").slice(-2).join(".");
}

const CONTACT_LINK = /contact|get-?in-?touch|reach-?us|get in touch|reach us/i;
const CONSULT_LINK = /free-?(case-?)?(consultation|evaluation|review)|case-?(evaluation|review)|schedule-?a-?consultation|free (case )?(consultation|evaluation|review)|case (evaluation|review)/i;

/**
 * The firm's own contact pages linked from a page (17 Dec: many firms use /contact-us/, /get-in-touch/ or a "free case
 * evaluation" page, not /contact): same site only, no files, query and fragment dropped; contact links first, then
 * consultation/evaluation pages, in page order, at most 3.
 */
export function contactLinks(html: string, pageUrl: string): string[] {
  const host = hostOf(pageUrl);
  if (!host) return [];
  const contact: string[] = [], consult: string[] = [];
  for (const m of html.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = m[1].trim();
    if (/^(mailto|tel|javascript):|^#/i.test(href)) continue;
    let u: URL;
    try { u = new URL(href, pageUrl); } catch { continue; }
    if (!/^https?:$/.test(u.protocol) || u.hostname.toLowerCase().replace(/^www\./, "") !== host) continue;
    if (/\.(pdf|jpe?g|png|gif|webp|svg|docx?|zip|mp4)$/i.test(u.pathname)) continue;
    const url = `${u.origin}${u.pathname}`;
    const text = m[2].replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    if (CONTACT_LINK.test(u.pathname) || CONTACT_LINK.test(text)) { if (!contact.includes(url)) contact.push(url); }
    else if (CONSULT_LINK.test(u.pathname) || CONSULT_LINK.test(text)) { if (!consult.includes(url)) consult.push(url); }
  }
  return [...contact, ...consult.filter((x) => !contact.includes(x))].slice(0, 3);
}

/** At most this many pages of one firm per look (home, its contact links, /contact, /contact-us). */
export const MAX_FIRM_PAGES = 6;

/**
 * A firm's pages for the address choice: the given ones first, then home, the contact links the home page itself
 * shows (contactLinks), /contact and /contact-us, only where robots.txt allows. Stops early once a mailto link outside
 * the footer is found on a contact page.
 */
export async function fetchFirmPages(
  origin: string,
  deps: { fetchText: (url: string) => Promise<{ ok: boolean; status: number; text: string }>; sleep: (ms: number) => Promise<void> },
  allowed: (path: string) => boolean,
  o: { first?: string[]; paths?: string[] } = {},
): Promise<{ url: string; text: string }[]> {
  const base = origin.replace(/\/$/, "");
  const urls = [...new Set([...(o.first ?? []), ...(o.paths ?? ["/", "/contact", "/contact-us"]).map((p) => `${base}${p}`)])];
  const pages: { url: string; text: string }[] = [];
  let tried = 0;
  for (let i = 0; i < urls.length && tried < MAX_FIRM_PAGES; i++) {
    const u = urls[i];
    if (hostOf(u) !== hostOf(base) || !allowed(pathOf(u))) continue;
    tried++;
    const page = await deps.fetchText(u).catch(() => ({ ok: false, status: 0, text: "" }));
    if (page.ok) {
      pages.push({ url: u, text: page.text });
      // The firm's own contact links go right after this page, before the guessed paths.
      const norm = (x: string) => x.replace(/\/$/, "");
      const fresh = contactLinks(page.text, u).filter((l) => !urls.some((x) => norm(x) === norm(l)));
      urls.splice(i + 1, 0, ...fresh);
    }
    await deps.sleep(1500);
    const pick = bestAddress(pages, base);
    if (pick.ok && pick.score >= 4) break;
  }
  return pages;
}
