// Product failure leads (22 Dec, werklijst "Daarna": a steady, free source of defense-firm leads). The rules for turning
// a firm's own pages into a product-failure (PF) lead live here ONCE, used by:
//  - gatherPfLeads (lib/productFailure.ts): firm websites Claude found and fed by hand (POST .../product-failure/leads);
//  - the injury lead search over OpenStreetMap (lib/crashExplainer.ts checkSite): a law office that is not an injury
//    firm but whose own site says it DEFENDS product-liability cases becomes a PF lead from the pages already fetched
//    (plus at most one linked "product liability" practice page), while PF outreach is on;
//  - the PF pass over OpenStreetMap (crashExplainer.gatherPfFromOsm, task pf_gather_osm, weekdays 02:32).
// Kept free of lib/crashExplainer.ts and lib/productFailure.ts so both can import it (no import cycle).
import { db, getSetting, setSetting } from "../db.js";
import { bestAddress } from "./crashAddress.js";
import { hasNoSolicitNotice } from "./crashCountries.js";
import { type MxLookup, verifyAddress } from "./crashVerify.js";

/** Every PF lead carries this source, so the injury pipeline (status "new") never drafts it. */
export const PF_SOURCE = "pf-defense-site";
/** Where a PF lead came from (CrashLead.foundVia): OpenStreetMap or a list of sites fed by hand. */
export const PF_FOUND_OSM = "openstreetmap";
export const PF_FOUND_LIST = "website-list";

// ------------------------------------------------------------------ the switches (setting crashExplainer.productFailure)
export const PF_SETTINGS_KEY = "crashExplainer.productFailure";
export interface PfSettings {
  /** The public page. Off: 404 on every host and not in the sitemap. */
  page: boolean;
  /** Lead search, drafts and sending to defense firms. Off: nothing is fetched, drafted or sent. */
  outreach: boolean;
  /** The price range of one exhibit set, in whole dollars. */
  priceFromUsd: number;
  priceToUsd: number;
  /** At most this many first e-mails a day to defense firms once switched on, taken from the same mailbox warm-up. */
  dailyLimit: number;
}
export const PF_DEFAULTS: PfSettings = { page: false, outreach: false, priceFromUsd: 2900, priceToUsd: 5900, dailyLimit: 5 };

export function pfSettings(raw: Record<string, unknown> | null | undefined): PfSettings {
  const r = raw ?? {};
  const num = (v: unknown) => (typeof v === "number" || (typeof v === "string" && v.trim() !== "") ? Number(v) : NaN);
  const from = num(r.priceFromUsd), to = num(r.priceToUsd), limit = num(r.dailyLimit);
  const priceFromUsd = Number.isFinite(from) && from >= 500 && from <= 100_000 ? Math.round(from) : PF_DEFAULTS.priceFromUsd;
  const priceToUsd = Number.isFinite(to) && to >= priceFromUsd && to <= 200_000 ? Math.round(to) : Math.max(PF_DEFAULTS.priceToUsd, priceFromUsd);
  return {
    page: r.page === true,
    outreach: r.outreach === true,
    priceFromUsd, priceToUsd,
    dailyLimit: Number.isFinite(limit) && limit >= 0 ? Math.min(10, Math.round(limit)) : PF_DEFAULTS.dailyLimit,
  };
}
export const loadPfSettings = async () => pfSettings(await getSetting<Record<string, unknown>>(PF_SETTINGS_KEY));
export async function savePfSettings(patch: Record<string, unknown>): Promise<PfSettings> {
  const next = pfSettings({ ...(await loadPfSettings()), ...patch });
  await setSetting(PF_SETTINGS_KEY, next);
  return next;
}
/** PF lead search runs only while both the outreach and the public page are on. */
export const pfSearchOn = (s: PfSettings) => s.outreach && s.page;

// ------------------------------------------------------------------ what a firm's own pages say
const stripTags = (html: string) => html.replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>/gi, " ").replace(/<[^>]+>/g, " ");

// 22 Dec (werklijst "Failure Exhibit-leads": 14 of 51 fed defense firms were refused although they defend manufacturers in
// other words): plaintiff wording in more of its usual forms, and the defense wording big firms really use ("represent
// leading manufacturers", "on behalf of automotive manufacturers", "counsel to manufacturers, distributors and retailers",
// "defense of products liability claims", "products-liability", "mass tort defense"). Text is compared with hyphens as
// spaces and "&" as "and".
const PLAINTIFF = new RegExp([
  "no fee unless", "(don'?t|do not|never) pay (anything )?unless", "injured by an? (defective|dangerous)", "hurt by an? (defective|dangerous)",
  "fight(s|ing)? for (the )?(victims|the injured|injured)", "free (case )?(evaluation|review|consultation)", "we represent (victims|the injured|injured)",
  "if you or (a|your) loved one", "hold(s|ing)? (\\w+ ){0,3}(manufacturers|companies|corporations) (accountable|responsible)", "compensation you deserve",
  "(were|have) you (been )?(injured|hurt)",
].join("|"), "i");
const norm = (text: string) => text.replace(/[-‐‑–]/g, " ").replace(/&amp;|&/g, " and ").replace(/\s+/g, " ");
/** Plaintiff wording: a firm that says this is never a PF (defense) lead. */
export const looksLikePlaintiff = (text: string) => PLAINTIFF.test(norm(text));

// Up to a few words between a verb and "manufacturers", never words that turn it around ("against", "injured by").
const GAP = "(?:(?!against\\b|from\\b|by\\b|injured\\b|hurt\\b|victims?\\b|famil(?:y|ies)\\b|consumers?\\b|people\\b|individuals?\\b|your\\b)[a-z,]+ ){0,5}";
const MAKERS = "(manufacturers|distributors|retailers|sellers|suppliers|product makers|companies|corporations|businesses)";
const PL = /\bproducts? liability\b|\bmass torts?\b|\bdesign defects?\b|\bfailure to warn\b|\bproduct defects?\b/i;
const DEFENSE = new RegExp([
  "products? liability (and [a-z]+ (torts? )?)?defen[cs]e",
  // 23 Dec: "Manufacturer Defense Attorneys" (with product-liability wording elsewhere on the page).
  "(product )?manufacturers?'? defen[cs]e",
  "defen[cs]e of (\\w+ ){0,3}products? liability", "mass torts? defen[cs]e", "defen[cs]e of mass torts?",
  `defend(s|ed|ing)? ${GAP}${MAKERS}`,
  "defend(s|ed|ing)? (\\w+ ){0,3}products? liability (claims|cases|lawsuits|suits|actions|litigation|matters)",
  `represent(s|ed|ing)? ${GAP}manufacturers`,
  `on behalf of ${GAP}manufacturers`,
  `counsel (to|for) ${GAP}${MAKERS}`,
].join("|"), "i");

/** The firm's own site says it DEFENDS product-liability (or mass tort) cases for manufacturers, and is not a plaintiff firm. */
export function looksLikePfDefense(text: string): boolean {
  const t = norm(text);
  return PL.test(t) && DEFENSE.test(t) && !looksLikePlaintiff(t);
}

/** The page among a firm's fetched pages that proves it defends product-liability cases (tags stripped), or null. */
export const pfProof = (pages: { url: string; text: string }[]) => pages.find((p) => looksLikePfDefense(stripTags(p.text))) ?? null;

/**
 * The firm's own practice page about product liability linked from one of its pages (link text or URL mentions both
 * "product" and "liability"): same site, no files, fragment and query dropped. Null when there is none.
 */
/** decodeURIComponent that never throws: a broken %-sequence on one firm's site must not stop the whole lead search
 * (23 Dec: gather_leads failed 3x on "URI malformed"). */
const safeDecode = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };

export function pfPracticeLink(html: string, pageUrl: string): string | null {
  let host: string;
  try { host = new URL(pageUrl).hostname.toLowerCase().replace(/^www\./, ""); } catch { return null; }
  for (const m of html.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = m[1].trim();
    if (/^(mailto|tel|javascript):|^#/i.test(href)) continue;
    let u: URL;
    try { u = new URL(href, pageUrl); } catch { continue; }
    if (!/^https?:$/.test(u.protocol) || u.hostname.toLowerCase().replace(/^www\./, "") !== host) continue;
    if (/\.(pdf|jpe?g|png|gif|webp|svg|docx?|zip|mp4)$/i.test(u.pathname)) continue;
    const words = `${safeDecode(u.pathname).replace(/[-_/]+/g, " ")} ${m[2].replace(/<[^>]*>/g, " ")}`;
    if (/product/i.test(words) && /liabilit/i.test(words)) return `${u.origin}${u.pathname}`;
  }
  return null;
}

/**
 * The firm's own pages where large defense firms keep their general address when home and contact show none (offices,
 * locations, about): same site, no files, fragment and query dropped, at most three, in page order. Used once per firm
 * by pfLeadFromPages before it gives up with "no general address" (crash:leads-low, 22 Dec: 25 of 51 had none).
 */
export function pfAddressLinks(html: string, pageUrl: string): string[] {
  let host: string;
  try { host = new URL(pageUrl).hostname.toLowerCase().replace(/^www\./, ""); } catch { return []; }
  const out: string[] = [];
  for (const m of html.matchAll(/<a\b[^>]*\bhref\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = m[1].trim();
    if (/^(mailto|tel|javascript):|^#/i.test(href)) continue;
    let u: URL;
    try { u = new URL(href, pageUrl); } catch { continue; }
    if (!/^https?:$/.test(u.protocol) || u.hostname.toLowerCase().replace(/^www\./, "") !== host) continue;
    if (/\.(pdf|jpe?g|png|gif|webp|svg|docx?|zip|mp4)$/i.test(u.pathname)) continue;
    const path = safeDecode(u.pathname).toLowerCase();
    const text = m[2].replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
    const hit = /(^|\/)(our-)?(offices?|locations?|about(-us)?|about-the-firm)(\/|$)/.test(path) || /^(our )?(offices|locations|about( us| the firm)?)$/.test(text);
    const url = `${u.origin}${u.pathname}`;
    if (hit && !out.includes(url)) out.push(url);
    if (out.length >= 3) break;
  }
  return out;
}

const decodeHtml = (t: string) => t.replace(/&amp;/g, "&").replace(/&#0?39;|&#8217;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&#8211;|&ndash;/g, "–").replace(/\s+/g, " ").trim();
const FIRMISH = /\b(LLP|LLC|PLLC|L\.?L\.?P\.?|P\.?C\.?|P\.?A\.?|Law|Lawyers|Attorneys|Legal)\b|&/;
const NAME_TYPES = new Set(["Organization", "LegalService", "LocalBusiness", "Attorney", "LawFirm", "ProfessionalService"]);

/** The firm's own name on its page (22 Dec: drafts greeted "Hi eckertseamans.com team"); null when the page does not say. */
export function firmNameFromHtml(html: string, host: string): string | null {
  const ok = (n: string | undefined | null) => {
    const v = n ? decodeHtml(n) : "";
    return v.length >= 3 && v.length <= 80 && !v.toLowerCase().includes(host.toLowerCase()) && !/^https?:/i.test(v) ? v : null;
  };
  const og = /<meta[^>]+property=["']og:site_name["'][^>]*content=["']([^"']+)["']/i.exec(html) ?? /<meta[^>]+content=["']([^"']+)["'][^>]*property=["']og:site_name["']/i.exec(html);
  if (ok(og?.[1])) return ok(og![1]);
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data: unknown;
    try { data = JSON.parse(m[1]); } catch { continue; }
    const stack: unknown[] = [data];
    while (stack.length) {
      const x = stack.pop();
      if (Array.isArray(x)) { stack.push(...x); continue; }
      if (!x || typeof x !== "object") continue;
      const o = x as Record<string, unknown>;
      const types = ([] as unknown[]).concat(o["@type"] ?? []).map(String);
      if (types.some((t) => NAME_TYPES.has(t)) && typeof o.name === "string" && ok(o.name)) return ok(o.name);
      if (o["@graph"]) stack.push(o["@graph"]);
    }
  }
  const title = /<title[^>]*>([^<]+)<\/title>/i.exec(html)?.[1];
  if (title) {
    const parts = decodeHtml(title).split(/\s+[|–—-]\s+|:\s+/).map((x) => x.trim()).filter(Boolean);
    const firm = parts.reverse().find((x) => FIRMISH.test(x) && !/^products? liability/i.test(x));
    if (ok(firm)) return ok(firm);
  }
  return null;
}

// ------------------------------------------------------------------ one firm's pages -> a PF lead
/** Why a site did not become a PF lead because it is not a defense firm (the other reasons are about the address). */
export const PF_NOT_DEFENSE = "no product-liability defense";

export interface PfSite {
  origin: string;
  host: string;
  /** The firm's pages already fetched (fetchFirmPages). One linked practice page may be added to it. */
  pages: { url: string; text: string }[];
  /** robots.txt of the firm's site. */
  allowed: (path: string) => boolean;
  deps: { fetchText: (url: string) => Promise<{ ok: boolean; status: number; text: string }>; sleep: (ms: number) => Promise<void>; mx?: MxLookup };
  bounced: Set<string>;
  foundVia: string;
  country?: string;
  city?: string | null;
  region?: string | null;
}

/**
 * Turns one firm's own pages into a PF lead (status "pf_new", source PF_SOURCE, focus "product-liability-defense"), or
 * says why not. The rules, the same for every source: a page of the firm's own site says it defends product-liability
 * cases and no page uses plaintiff wording; when none of the fetched pages says so, at most ONE extra page is read: the
 * firm's own linked practice page whose link names "product" and "liability" (robots.txt respected). Then only the
 * firm's own general address (bestAddress), never a page that refuses unsolicited e-mail, never a known or unsubscribed
 * address, and the free address check (crashVerify) when an MX lookup is given. firmName from the firm's own HTML.
 */
export async function pfLeadFromPages(c: PfSite): Promise<{ ok: true; email: string } | { ok: false; reason: string }> {
  const { pages } = c;
  if (pages.some((p) => looksLikePlaintiff(stripTags(p.text)))) return { ok: false, reason: PF_NOT_DEFENSE };
  let proof = pfProof(pages);
  if (!proof) {
    const fetched = new Set(pages.map((p) => p.url.replace(/\/$/, "")));
    const link = pages.map((p) => pfPracticeLink(p.text, p.url)).find((l) => l && !fetched.has(l.replace(/\/$/, "")));
    if (link && c.allowed(new URL(link).pathname)) {
      const page = await c.deps.fetchText(link).catch(() => ({ ok: false, status: 0, text: "" }));
      await c.deps.sleep(1500);
      if (page.ok) {
        if (looksLikePlaintiff(stripTags(page.text))) return { ok: false, reason: PF_NOT_DEFENSE };
        pages.push({ url: link, text: page.text });
        proof = pfProof([pages[pages.length - 1]]);
      }
    }
  }
  if (!proof) return { ok: false, reason: PF_NOT_DEFENSE };
  let pick = bestAddress(pages, c.origin);
  if (!pick.ok) {
    // crash:leads-low (22 Dec): before giving up, the firm's own offices/locations/about pages (at most 2, robots.txt).
    const fetched = new Set(pages.map((p) => p.url.replace(/\/$/, "")));
    const extra = [...new Set(pages.flatMap((p) => pfAddressLinks(p.text, p.url)))].filter((l) => !fetched.has(l.replace(/\/$/, "")) && c.allowed(new URL(l).pathname)).slice(0, 2);
    for (const link of extra) {
      const page = await c.deps.fetchText(link).catch(() => ({ ok: false, status: 0, text: "" }));
      await c.deps.sleep(1500);
      if (!page.ok) continue;
      if (looksLikePlaintiff(stripTags(page.text))) return { ok: false, reason: PF_NOT_DEFENSE };
      pages.push({ url: link, text: page.text });
      pick = bestAddress(pages, c.origin);
      if (pick.ok) break;
    }
  }
  if (!pick.ok) return { ok: false, reason: "no general address" };
  const page = pages.find((x) => x.url === pick.page);
  if (hasNoSolicitNotice(page?.text ?? "")) return { ok: false, reason: "page refuses unsolicited e-mail" };
  if (await db.crashLead.findUnique({ where: { email: pick.email } })) return { ok: false, reason: "known address" };
  if (await db.crashSuppression.findUnique({ where: { email: pick.email } }).catch(() => null)) return { ok: false, reason: "unsubscribed" };
  let verified: { verifiedAt: Date; verifyNote: string; mailHost: string | null } | null = null;
  if (c.deps.mx) {
    const v = await verifyAddress({ email: pick.email, sourceUrl: pick.page }, { mx: c.deps.mx, bouncedDomains: c.bounced });
    if (!v.ok) return { ok: false, reason: `address: ${v.reason}` };
    verified = { verifiedAt: new Date(), verifyNote: "ok", mailHost: v.mailHost ?? null };
  }
  await db.crashLead.create({ data: {
    firmName: (firmNameFromHtml(proof.text, c.host) ?? pages.map((x) => firmNameFromHtml(x.text, c.host)).find(Boolean) ?? c.host).slice(0, 200),
    website: c.origin, email: pick.email, sourceUrl: pick.page, source: PF_SOURCE, status: "pf_new", foundVia: c.foundVia,
    country: c.country ?? "US", city: c.city ?? null, state: c.region ?? null,
    evidenceUrl: proof.url, evidenceCheckedAt: new Date(), addressScore: pick.score,
    addressSource: pick.source.slice(0, 200), focus: "product-liability-defense", ...verified,
  } });
  return { ok: true, email: pick.email };
}
