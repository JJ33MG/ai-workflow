// Crash Explainer (Jarne, 15 Dec): illustrative accident animations for US personal-injury firms, $390 each in 72 hours.
// Phase 1: nothing is sent and nothing is bought. This module holds the rules and the data work:
//  - leads: US personal-injury firms from OpenStreetMap (open data, ODbL) plus the firm's own website, only the role
//    address the firm publishes itself (info@, intake@ ...), robots.txt respected, never a person's address;
//  - drafts: a short plain-text e-mail per firm written by the cheap model (budget-tracked through lib/claude.ts), made
//    CAN-SPAM complete here (sender, postal address, "commercial message", opt-out) and checked;
//  - review: the first 10 drafts go to Jarne as one visual approval (a picture card per e-mail);
//  - sending: OFF behind the setting `sending`, a sending address and DRY_RUN; the send step is not built yet;
//  - replies: the AI reply step is a stub and OFF (classify + draft an answer for Jarne's approval);
//  - orders from the public offer page /crash-explainer, stored and shown on the dashboard, each with the firm's three
//    confirmations (authorised to share, medical records and needless personal data removed, our terms accepted with
//    their version); the case files themselves are handled in lib/crashFiles.ts (encrypted, logged, purged).
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { holdForHost } from "./crashBounces.js";
import { safeFetch } from "./safeFetch.js";
import { z } from "zod";
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { askJson } from "./claude.js";
import { COUNTRIES, countryRule, detectLegalForm, hasNoSolicitNotice, isServed, leadGate, leadTimeZone, servedCountries, servedSentence } from "./crashCountries.js";
import { filesKeyStatus, listCaseFiles, purgeDueAt } from "./crashFiles.js";
import { type LeadPages, type MxLookup, bouncedDomains, checkLead, realMxLookup, verifyAddress } from "./crashVerify.js";
import { ROLES, bestAddress, fetchFirmPages } from "./crashAddress.js";
import { SAMPLE_AB, sampleChoice } from "./crashAb.js";
import { DEMOS, demoMissing, firstMail, isNewMail, newVariant, withoutOwnLinks } from "./crashNewMail.js";
import { sampleAbRow, sampleAbView } from "./crashAbTest.js";
import { PF_FOUND_LIST, PF_FOUND_OSM, PF_NOT_DEFENSE, PF_SOURCE, loadPfSettings, looksLikePlaintiff, pfLeadFromPages, pfProof, pfSearchOn, type PfSettings } from "./pfLeads.js";
import { armOf, mailVariantLine } from "./experiments.js";
import { type DraftVariant, FIRST_MAX_WORDS, SUBJECT_MAX, V2_MAX_WORDS, V2_SUBJECT_MAX, crashFit, demoFor, draftPrompt, draftStyleIssues, practiceFocus } from "./crashMail.js";
import { priorityOf, rankTodos } from "../dashboard/js/todoPriority.js";

export const SETTINGS_KEY = "crashExplainer.settings";
export const REVIEW_KIND = "crash_email_review";
/** Product failure exhibits (lib/productFailure.ts): its leads' source and its own review card, in the same review flow. */
export { PF_SOURCE };
export const PF_REVIEW_KIND = "crash_pf_email_review";
export const PRICE_USD_CENTS = 39_000;
export const ADDRESS_PLACEHOLDER = "[BUSINESS POSTAL ADDRESS - Jarne fills this in]";
export const AGENT_ID = "crash-explainer";
export const BUSINESS_ID = "crash-explainer";
/** The version of /crash-explainer/terms, /confidentiality and /privacy; stored on each order with the time accepted. */
// 16 Dec: pay when you order (Jarne), free preview for a first order. 31 Dec: the privacy notice covers the short preview
// form and the terms name it; nothing else changed.
export const TERMS_VERSION = "2026-12-31";
export const SITE_ADDRESS_PLACEHOLDER = "[BUSINESS ADDRESS - to be filled in]";

/** A demo film: its title, the mp4 on the video server and its poster (a file in site-v2/media, e.g. demo-left-turn.webp). */
export interface Demo { title: string; url: string; poster?: string }
/** The poster used when a demo has none of its own (Jarne, 16 Dec: never a black box before play). */
export const DEFAULT_POSTER = "demo-poster.webp";
const POSTER_FILE = /^demo-[a-z0-9-]{1,60}\.webp$/;
/** The posters of the four demo films, found by title when a demo's setting has none (settings saved before posters). */
const KNOWN_POSTERS: [RegExp, string][] = [
  [/left.turn/i, "demo-left-turn.webp"], [/rear.end/i, "demo-rear-end.webp"],
  [/sideswipe|lane.change/i, "demo-sideswipe.webp"], [/stop.sign/i, "demo-stop-sign.webp"],
];
export const posterOf = (d: Demo) => d.poster ?? KNOWN_POSTERS.find(([re]) => re.test(d.title))?.[1] ?? DEFAULT_POSTER;
export type PackageId = "single" | "pack3" | "pack5";
export interface CrashPackage { id: PackageId; name: string; cases: number; priceUsdCents: number }
export const PACKAGE_IDS: PackageId[] = ["single", "pack3", "pack5"];
/** Jarne, 15 Dec: one case $390; 3 cases $990 ($330 each); 5 cases $1,450 ($290 each). */
export const DEFAULT_PACKAGES: CrashPackage[] = [
  { id: "single", name: "Single case", cases: 1, priceUsdCents: PRICE_USD_CENTS },
  { id: "pack3", name: "3-case pack", cases: 3, priceUsdCents: 99_000 },
  { id: "pack5", name: "5-case pack", cases: 5, priceUsdCents: 145_000 },
];
/** Cases of a pack can be sent within this many months of the order. */
export const CREDIT_MONTHS = 6;
/** Each case's draft is delivered this many hours after payment (or after a pack's later case comes in). */
export const DELIVERY_HOURS = 72;
const PAY_KEY: Record<PackageId, "paymentLinkSingle" | "paymentLinkPack3" | "paymentLinkPack5"> = { single: "paymentLinkSingle", pack3: "paymentLinkPack3", pack5: "paymentLinkPack5" };
export const paymentLinkOf = (s: CrashSettings, id: PackageId) => s[PAY_KEY[id]];
export interface CrashSettings {
  /** Master switch for sending; even when true nothing goes out while DRY_RUN is on or no sending address is set. */
  sending: boolean;
  /** At most this many cold e-mails a day (deliverability: 20-30 per new inbox after warm-up). */
  dailyLimit: number;
  senderName: string;
  /** The address on the separate sending domain, once Jarne has one. */
  fromEmail: string;
  /** CAN-SPAM: a valid physical postal address (street, registered PO box or private mailbox). */
  postalAddress: string;
  /** Stripe payment link of the single case (the first setting, kept): same value as paymentLinkSingle. */
  paymentLink: string;
  /** One Stripe payment link per package (Jarne, 15 Dec); an empty one sends that card's "Order now" to the form. */
  paymentLinkSingle: string;
  paymentLinkPack3: string;
  paymentLinkPack5: string;
  /** The packages on the page and in the form (editable on the dashboard). */
  packages: CrashPackage[];
  /** When Jarne confirmed the live payment link opens a working checkout (21 Dec); hides the Stripe to-do. */
  stripeCheckedAt: string;
  demos: Demo[];
  /** US states (two letters) to look for firms in. */
  states: string[];
  /** More OpenStreetMap areas outside the US (ISO 3166: "GB", "IE", "CA-ON" ...); only countries the table allows. */
  areas: string[];
  /** The AI reply step (classify replies, draft answers for Jarne). Off until the first replies were read by Jarne. */
  aiReplies: boolean;
  /** 29 Dec: the new first mail with the demo still (lib/crashNewMail.ts). Off until Jarne approved it. */
  newMail: boolean;
}

const DEFAULTS: CrashSettings = {
  sending: false, dailyLimit: 20, senderName: "Jarne, Crash Explainer", fromEmail: "", postalAddress: "", paymentLink: "",
  paymentLinkSingle: "", paymentLinkPack3: "", paymentLinkPack5: "", packages: DEFAULT_PACKAGES, stripeCheckedAt: "",
  demos: [], states: ["TX", "FL", "GA", "AZ", "CO"], areas: [], aiReplies: false, newMail: false,
};

const str = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const httpsUrl = (v: unknown) => {
  const s = str(v, 500);
  try { return new URL(s).protocol === "https:" ? s : ""; } catch { return ""; }
};

/** The three packages, always in the same order and ids; names, case counts and prices within bounds. Prices may be
 *  given in cents (priceUsdCents) or in dollars (priceUsd, from the dashboard). */
export function crashPackages(raw: unknown): CrashPackage[] {
  const list = Array.isArray(raw) ? (raw as Record<string, unknown>[]) : [];
  return DEFAULT_PACKAGES.map((d) => {
    const r = list.find((x) => x && x.id === d.id) ?? {};
    const cents = Number.isFinite(Number(r.priceUsdCents)) && r.priceUsdCents !== "" && r.priceUsdCents != null ? Math.round(Number(r.priceUsdCents))
      : Number.isFinite(Number(r.priceUsd)) && r.priceUsd !== "" && r.priceUsd != null ? Math.round(Number(r.priceUsd) * 100) : d.priceUsdCents;
    const cases = d.id === "single" ? 1 : Math.round(Number(r.cases));
    return {
      id: d.id,
      name: str(r.name, 40) || d.name,
      cases: d.id === "single" ? 1 : Number.isFinite(cases) && cases >= 2 && cases <= 20 ? cases : d.cases,
      priceUsdCents: cents >= 100 && cents <= 10_000_000 ? cents : d.priceUsdCents,
    };
  });
}
export const packageById = (s: CrashSettings, id: unknown) => s.packages.find((p) => p.id === id) ?? null;
export const usd = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

/** Settings with defaults and bounds (sending can be switched on, but canSend still decides). */
export function crashSettings(raw: Record<string, unknown> | null | undefined): CrashSettings {
  const r = raw ?? {};
  const limit = Number(r.dailyLimit);
  const demos = Array.isArray(r.demos) ? (r.demos as Record<string, unknown>[]).map((d) => {
    const poster = str(d?.poster, 80);
    return { title: str(d?.title, 120), url: httpsUrl(d?.url), ...(POSTER_FILE.test(poster) ? { poster } : {}) };
  }).filter((d) => d.title && d.url).slice(0, 6) : DEFAULTS.demos;
  const states = Array.isArray(r.states) ? (r.states as unknown[]).map((s) => String(s).toUpperCase()).filter((s) => /^[A-Z]{2}$/.test(s)).slice(0, 50) : DEFAULTS.states;
  const areas = Array.isArray(r.areas) ? (r.areas as unknown[]).map((s) => String(s).toUpperCase()).filter((s) => /^[A-Z]{2}(-[A-Z0-9]{1,3})?$/.test(s) && !s.startsWith("US")).slice(0, 30) : DEFAULTS.areas;
  return {
    sending: r.sending === true,
    dailyLimit: Number.isFinite(limit) && limit > 0 ? Math.min(30, Math.round(limit)) : DEFAULTS.dailyLimit,
    senderName: str(r.senderName, 80) || DEFAULTS.senderName,
    fromEmail: EMAIL.test(str(r.fromEmail, 200)) ? str(r.fromEmail, 200).toLowerCase() : "",
    postalAddress: str(r.postalAddress, 200),
    // The first single link setting (paymentLink) is kept and always equals paymentLinkSingle.
    paymentLink: httpsUrl(r.paymentLinkSingle) || httpsUrl(r.paymentLink),
    paymentLinkSingle: httpsUrl(r.paymentLinkSingle) || httpsUrl(r.paymentLink),
    paymentLinkPack3: httpsUrl(r.paymentLinkPack3),
    paymentLinkPack5: httpsUrl(r.paymentLinkPack5),
    packages: crashPackages(r.packages),
    stripeCheckedAt: typeof r.stripeCheckedAt === "string" && !Number.isNaN(Date.parse(r.stripeCheckedAt)) ? new Date(r.stripeCheckedAt).toISOString() : "",
    demos, states: states.length ? states : DEFAULTS.states, areas,
    aiReplies: r.aiReplies === true,
    newMail: r.newMail === true,
  };
}

export const loadSettings = async () => crashSettings(await getSetting<Record<string, unknown>>(SETTINGS_KEY));
export async function saveSettings(patch: Record<string, unknown>): Promise<CrashSettings> {
  // The two names of the single link move together, so clearing one never brings the other back.
  const p = { ...patch };
  if ("paymentLinkSingle" in p) p.paymentLink = p.paymentLinkSingle;
  else if ("paymentLink" in p) p.paymentLinkSingle = p.paymentLink;
  const next = crashSettings({ ...(await loadSettings()), ...p });
  await setSetting(SETTINGS_KEY, next);
  return next;
}

/**
 * Whether an e-mail may go out now, and why not (Dutch, for the dashboard). With `pool`, the mailbox pool
 * (lib/crashSending.ts) replaces the single sending address.
 */
export function canSend(s: CrashSettings, dryRun: boolean, pool?: { activeMailboxes: number }): { ok: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (!s.sending) reasons.push("verzenden staat uit (instelling)");
  if (pool) { if (pool.activeMailboxes < 1) reasons.push("nog geen gestarte, gezonde mailbox (domein + mailbox + opwarmdatum)"); }
  else if (!s.fromEmail) reasons.push("nog geen verzendadres op een apart domein");
  if (!s.postalAddress) reasons.push("nog geen postadres (CAN-SPAM)");
  if (dryRun) reasons.push("DRY_RUN staat aan");
  return { ok: reasons.length === 0, reasons };
}

// ------------------------------------------------------------------ finding firms
const EMAIL = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

const hostOf = (u: string) => { try { return new URL(u).hostname.toLowerCase().replace(/^www\./, ""); } catch { return ""; } };

/** The best role address on the firm's own domain found in a page, or null. */
export function roleEmail(html: string, siteUrl: string): string | null {
  const host = hostOf(siteUrl);
  if (!host) return null;
  const found = new Set<string>();
  for (const m of html.matchAll(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi)) {
    const e = m[0].toLowerCase().replace(/\.$/, "");
    if (/\.(png|jpe?g|gif|svg|webp|css|js)$/.test(e)) continue;
    const [local, domain] = e.split("@");
    if (domain !== host && !domain.endsWith(`.${host}`)) continue;
    if (ROLES.includes(local)) found.add(e);
  }
  const list = [...found].sort((a, b) => ROLES.indexOf(a.split("@")[0]) - ROLES.indexOf(b.split("@")[0]));
  return list[0] ?? null;
}

/** robots.txt: the rules of the `User-agent: *` group, longest matching rule wins (Allow wins a tie). */
export function robotsAllows(robots: string, path: string): boolean {
  const groups: { agents: string[]; rules: { allow: boolean; path: string }[] }[] = [];
  let cur: (typeof groups)[number] | null = null; let lastWasAgent = false;
  for (const raw of robots.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const m = /^([a-z-]+)\s*:\s*(.*)$/i.exec(line);
    if (!m) continue;
    const key = m[1].toLowerCase(), val = m[2].trim();
    if (key === "user-agent") {
      if (!cur || !lastWasAgent) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(val.toLowerCase()); lastWasAgent = true; continue;
    }
    lastWasAgent = false;
    if (cur && (key === "allow" || key === "disallow") && val) cur.rules.push({ allow: key === "allow", path: val });
  }
  const rules = groups.filter((g) => g.agents.includes("*")).flatMap((g) => g.rules);
  let best: { allow: boolean; path: string } | null = null;
  for (const r of rules) {
    const prefix = r.path.replace(/\*.*$/, "").replace(/\$$/, "");
    if (!path.startsWith(prefix)) continue;
    if (!best || prefix.length > best.path.length || (prefix.length === best.path.length && r.allow)) best = { allow: r.allow, path: prefix };
  }
  return best ? best.allow : true;
}

export function looksLikePiFirm(text: string): boolean {
  return /personal injury|car accident|auto accident|truck accident|motorcycle accident|wrongful death|injury (lawyer|attorney|solicitor|claim)s?|accident (lawyer|attorney|solicitor|claim)s?|road traffic accident|no win,? no fee/i.test(text);
}

// 25 Dec: "Dr. Dale Atlanta Pain Specialists" (a chiropractor, tagged office=lawyer on OpenStreetMap, whose own site has
// a "Personal Injury" menu, "Auto Accidents" and an "Attorneys" page) passed looksLikePiFirm and got a cold e-mail
// draft. A lead must be a law firm, not a practice that treats the injured.
/** A legal word in a firm's NAME: the firm calls itself a law firm. */
const LAW_NAME = /\b(law|lawyers?|attorneys?|legal|solicitors?|barristers?|counsel|esq|abogad[oa]s?|litigation)\b/i;
/** A health-practice word in a firm's NAME (only counts when the name has no legal word). */
const MEDICAL_NAME = /\b(dr|doctors?|m\.?d|chiropract\w*|pain|clinics?|medical|medicine|physio\w*|physical therapy|physicians?|therap(y|ies|ists?)|rehab\w*|wellness|spine|spinal|orthop\w*|healthcare|health care|hospital|urgent care|dental|dentists?|surgery|surgeons?|osteopath\w*|acupuncture|massage)\b/i;
/** Words only a practice that TREATS people uses about itself (a firm's page says "medical bills", "doctors", "treatment"). */
const MEDICAL_PAGE = /\bchiropract\w*|\b(our|his|her|new|for) patients\b|\bpatient (forms?|portal|care)\b|\bphysical therap\w*|\bphysiotherap\w*|\bpain (management|relief|specialists?|clinic)\b|\bspinal (adjustments?|decompression)\b|\b(schedule|book) (a|an|your) (visit|appointment)\b|\bmanual therapy\b/gi;
/** Words a law firm uses about itself. */
const LAW_PAGE = /\b(attorneys?|lawyers?|law firm|law offices?|law group|solicitors?|barristers?|litigation|verdicts?|settlements?|free (consultation|case (review|evaluation)))\b/gi;
const hits = (re: RegExp, text: string) => (text.match(re) ?? []).length;
/** OpenStreetMap tags that say the place is a health practice (the lead search asks for office=lawyer only). */
const osmMedical = (t: Record<string, string>) => !!t.healthcare || /^(clinic|doctors|hospital|dentist|pharmacy)$/.test(t.amenity ?? "") || /^(physician|therapist|healthcare)$/.test(t.office ?? "");

/**
 * Why this is a medical practice and not a law firm (Dutch, for the dashboard), or null. In order of reliability:
 * the name (a legal word in it wins and ends the question; a health word without one rejects), then OpenStreetMap's
 * own health tags, then the practice's own pages (at least 3 treating-practice phrases and more of them than law-firm
 * words). Never the other way round: this only rejects, it never makes a firm an injury firm.
 */
export function medicalPracticeWhy(o: { name?: string | null; tags?: Record<string, string>; pages?: string[] }): string | null {
  const name = (o.name ?? "").trim();
  if (name && LAW_NAME.test(name)) return null;
  const word = name ? MEDICAL_NAME.exec(name)?.[0] : null;
  if (word) return `naam zegt medische praktijk ("${word}"), geen advocatenwoord`;
  if (o.tags && osmMedical(o.tags)) return "OpenStreetMap: zorgpraktijk (healthcare/amenity)";
  const text = (o.pages ?? []).map((p) => p.replace(/<[^>]+>/g, " ")).join(" ");
  const medical = hits(MEDICAL_PAGE, text), law = hits(LAW_PAGE, text);
  if (medical >= 3 && medical > law) return `eigen site is een medische praktijk (${medical} praktijkwoorden, ${law} advocatenwoorden)`;
  return null;
}

/** Overpass (OpenStreetMap) query: law offices with a website in one US state. */
/** 29 Dec: was 400 per state, so most firms of the big states were never seen. */
export const OSM_MAX = 6000;
/** A big state is several MB; cut at the 600 kB of a normal page it is no JSON any more and the whole state is lost. */
export const OSM_MAX_BYTES = 20_000_000;
export function overpassQuery(state: string): string {
  if (!/^[A-Z]{2}$/.test(state)) throw new Error(`Geen staatcode: ${state}`);
  return `[out:json][timeout:60];area["ISO3166-2"="US-${state}"]->.a;(nwr["office"="lawyer"]["website"](area.a);nwr["office"="lawyer"]["contact:website"](area.a););out tags center ${OSM_MAX};`;
}

/** Overpass query for an area outside the US: a whole country ("GB", "IE") or a region ("CA-ON"). */
export function overpassAreaQuery(area: string): string {
  if (!/^[A-Z]{2}(-[A-Z0-9]{1,3})?$/.test(area)) throw new Error(`Geen ISO-gebied: ${area}`);
  const sel = area.includes("-") ? `area["ISO3166-2"="${area}"]` : `area["ISO3166-1"="${area}"][admin_level=2]`;
  return `[out:json][timeout:90];${sel}->.a;(nwr["office"="lawyer"]["website"](area.a);nwr["office"="lawyer"]["contact:website"](area.a););out tags center ${OSM_MAX};`;
}

export interface LeadDeps {
  fetchText: (url: string, init?: { method?: string; body?: string; headers?: Record<string, string>; timeoutMs?: number; maxBytes?: number }) => Promise<{ ok: boolean; status: number; text: string }>;
  sleep: (ms: number) => Promise<void>;
  /** DNS MX lookup for the address found (17 Dec). Left out (tests with a faked web), the check runs at drafting. */
  mx?: MxLookup;
}
const UA = "CrashExplainerBot/0.1 (+business contact lookup; respects robots.txt)";
export const realLeadDeps: LeadDeps = {
  fetchText: async (url, init) => {
    // Review (16 Dec): the firm's URL comes from outside, so https only, max 3 checked redirects, no internal address,
    // and at most 600 kB read (lib/safeFetch.ts). A caller that needs a whole answer (Overpass) names its own limit and
    // gets an error instead of a cut answer.
    const r = await safeFetch(url, { ...init, headers: { "user-agent": UA, ...(init?.headers ?? {}) }, maxBytes: init?.maxBytes ?? 600_000, truncate: !init?.maxBytes });
    return { ok: r.ok, status: r.status, text: r.ok ? r.body.toString("utf8") : "" };
  },
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
  mx: realMxLookup,
};

interface OsmElement { tags?: Record<string, string> }

interface SiteCtx {
  deps: LeadDeps; known: Set<string>; suppressed: Set<string>; bounced: Set<string>;
  skip: (why: string) => void;
  /** Product failure outreach on (22 Dec): a defense firm the search looks at becomes a PF lead (lib/pfLeads.ts). */
  pf: boolean;
  /** Told of every new lead stored, with the provider that takes its mail. */
  onLead?: (mailHost: string | null, addressSource: string | null) => void;
}

/** checkSite outcomes for a firm that is not an injury firm (crashCheckedSite.outcome). */
export const OUTCOME_NOT_INJURY = "geen letselschade";
export const OUTCOME_DEFENSE = "verdediger (product liability)";
export const OUTCOME_NEITHER = "geen letselschade of pf-verdediging";
/** 25 Dec: a medical practice (chiropractor, pain clinic, physiotherapist), never a lead of any kind. */
/** CrashLead.status of a stored lead that turned out to be a medical practice: never drafted or mailed. */
export const STATUS_NOT_LAW_FIRM = "not_law_firm";
/** 29 Dec: the firm's own site hardly names crash or injury work (crashFit); never drafted or mailed. */
export const STATUS_NO_CRASH_CASES = "no_crash_cases";
/** Sites read before this moment are read again, with crashFit, before the new mail goes to that firm. */
const CRASH_FIT_FROM = new Date("2026-12-29T19:00:00Z");
export const OUTCOME_MEDICAL = "medische praktijk, geen advocatenkantoor";
/** Looked at before PF outreach was on: the PF pass (gatherPfFromOsm) looks at these again. */
const PF_REVISIT = new Set([OUTCOME_NOT_INJURY, OUTCOME_DEFENSE]);

/**
 * One firm website: only the home page and a contact page, only where robots.txt allows it. Keeps the firm when its
 * own site says it does injury/accident work and publishes a role address, and stores the evidence the country table
 * asks for (where and when the address was published, whether that page refuses unsolicited e-mail, the legal form).
 * A page that refuses unsolicited e-mail is never used, in any country.
 */
async function checkSite(site: string, o: { name?: string; tags?: Record<string, string>; city?: string | null; country: string; region?: string | null; source: string }, ctx: SiteCtx): Promise<"lead" | "pf" | false> {
  const host = hostOf(site);
  if (!host || ctx.known.has(host)) { ctx.skip("bekend of geen site"); return false; }
  ctx.known.add(host);
  // 17 Dec: remember every site we looked at, so the next night goes on with new firms instead of the same ones.
  const done = (outcome: string) => db.crashCheckedSite.upsert({ where: { host }, create: { host, outcome }, update: { outcome, checkedAt: new Date() } }).catch(() => undefined);
  const out = async (why: string): Promise<false> => { ctx.skip(why); await done(why); return false; };
  // 25 Dec: a practice that treats the injured is no law firm. Its name or OpenStreetMap tags say so before any fetch.
  if (medicalPracticeWhy({ name: o.name, tags: o.tags })) return out(OUTCOME_MEDICAL);
  const origin = `https://${new URL(site).hostname}`;
  const allowed = await robotsFor(origin, ctx.deps);
  if (["/", "/contact", "/contact-us"].some((p) => !allowed(p))) ctx.skip("robots.txt");
  // 17 Dec (4 of 15 bounced): home AND contact pages, and the address scored by where the firm publishes it
  // (lib/crashAddress.ts): a mailto link beats footer boilerplate; hidden source or a builder template never counts.
  const pages = await fetchFirmPages(origin, ctx.deps, allowed);
  if (!pages.length) return out("site niet bereikbaar");
  if (medicalPracticeWhy({ name: o.name, pages: pages.map((x) => x.text) })) return out(OUTCOME_MEDICAL);   // its own pages say so
  // 22 Dec: a firm whose own site says it DEFENDS product-liability cases (and uses no plaintiff wording) is a defense
  // firm, never an injury lead, even when it also names "personal injury defense". With PF outreach on it becomes a PF
  // lead by the shared rules (lib/pfLeads.ts), and so may a non-injury firm whose linked practice page says so.
  const plain = (t: string) => t.replace(/<[^>]+>/g, " ");
  const defense = !!pfProof(pages) && !pages.some((x) => looksLikePlaintiff(plain(x.text)));
  const injury = pages.some((x) => looksLikePiFirm(x.text)) || looksLikePiFirm(o.name ?? "");
  if (defense || !injury) {
    if (!ctx.pf) return out(defense ? OUTCOME_DEFENSE : OUTCOME_NOT_INJURY);
    if (o.country !== "US") return out(defense ? OUTCOME_DEFENSE : OUTCOME_NOT_INJURY);   // the PF offer serves the US only
    const r = await pfLeadFromPages({ origin, host, pages, allowed, deps: ctx.deps, bounced: ctx.bounced,
      foundVia: o.source === "openstreetmap" ? PF_FOUND_OSM : PF_FOUND_LIST, country: o.country, city: o.city, region: o.region });
    if (!r.ok) return out(r.reason === PF_NOT_DEFENSE ? OUTCOME_NEITHER : `pf: ${r.reason}`);
    await done("pf-lead");
    return "pf";
  }
  const pick = bestAddress(pages, origin);
  if (!pick.ok) return out(pick.reason === "geen algemeen adres" ? pick.reason : "adres alleen in voettekst/sjabloon");
  const hit = { url: pick.page, text: pages.find((x) => x.url === pick.page)?.text ?? "", email: pick.email };
  if (hasNoSolicitNotice(hit.text)) return out("pagina weigert ongevraagde mail");
  if (ctx.suppressed.has(hit.email)) return out("afgemeld");
  if (await db.crashLead.findUnique({ where: { email: hit.email } })) return out("bekend");
  const lead = {
    country: o.country, email: hit.email, evidenceUrl: hit.url, evidenceCheckedAt: new Date(), noSolicitNotice: false,
    legalForm: detectLegalForm(pages.map((x) => x.text).join(" ")) ?? detectLegalForm(o.name ?? ""),
  };
  const gate = leadGate(lead);
  if (!gate.ok) return out(`land: ${gate.reason}`);
  // 17 Dec: the free address check (syntax, own site, DNS MX, no earlier bounce on the domain) before it is stored.
  let verified: { verifiedAt: Date; verifyNote: string; mailHost: string | null } | null = null;
  if (ctx.deps.mx) {
    const v = await verifyAddress({ email: hit.email, sourceUrl: hit.url }, { mx: ctx.deps.mx, bouncedDomains: ctx.bounced });
    if (!v.ok && v.permanent) return out(`adres: ${v.reason}`);
    if (v.ok) verified = { verifiedAt: new Date(), verifyNote: "ok", mailHost: v.mailHost ?? null };
  }
  await db.crashLead.create({ data: {
    firmName: (o.name ?? host).slice(0, 200), website: origin, city: o.city ?? null, state: o.region ?? null,
    sourceUrl: hit.url, source: o.source, ...lead, ...verified, timeZone: leadTimeZone(o.country, o.region),
    addressScore: pick.score, addressSource: pick.source.slice(0, 200),
    focus: practiceFocus(pages.map((x) => x.text).join(" "), o.name ?? ""),
  } });
  await done("lead");
  ctx.onLead?.(verified?.mailHost ?? null, pick.source);
  return "lead";
}

/** robots.txt of a firm's site: which paths we may fetch (no robots.txt = everything). */
async function robotsFor(origin: string, deps: LeadDeps): Promise<(path: string) => boolean> {
  const robots = await deps.fetchText(`${origin}/robots.txt`).catch(() => ({ ok: false, status: 0, text: "" }));
  return (p: string) => robotsAllows(robots.ok ? robots.text : "", p);
}

/**
 * A stored lead's own pages again (the page we found the address on, then home and contact pages; robots.txt
 * respected), for the address score of leads stored before it existed (crashVerify.checkLead).
 */
export function leadPages(deps: LeadDeps = realLeadDeps): LeadPages {
  return async (lead) => {
    const host = hostOf(lead.website) || hostOf(lead.sourceUrl);
    if (!host) return [];
    const origin = `https://${new URL(lead.website || lead.sourceUrl).hostname}`;
    const allowed = await robotsFor(origin, deps);
    return fetchFirmPages(origin, deps, allowed, { first: [lead.evidenceUrl ?? lead.sourceUrl].filter(Boolean) });
  };
}

/** A site checked before is looked at again only after this long (an unreachable one sooner). */
export const RECHECK_SITE_DAYS = 120;
export const RECHECK_UNREACHABLE_DAYS = 14;

async function siteContext(deps: LeadDeps, skip: (why: string) => void, o: { pf: boolean; revisitForPf?: boolean }, now = new Date()): Promise<SiteCtx> {
  const known = new Set((await db.crashLead.findMany({ select: { website: true } })).map((l) => hostOf(l.website)));
  const since = (days: number) => new Date(now.getTime() - days * 86_400_000);
  const checked = await db.crashCheckedSite.findMany({ where: { checkedAt: { gte: since(RECHECK_SITE_DAYS) } }, select: { host: true, outcome: true, checkedAt: true } });
  for (const c of checked) {
    if (o.revisitForPf && PF_REVISIT.has(c.outcome)) continue;
    if (c.outcome !== "site niet bereikbaar" || c.checkedAt >= since(RECHECK_UNREACHABLE_DAYS)) known.add(c.host);
  }
  const suppressed = new Set((await db.crashSuppression.findMany({ select: { email: true } })).map((s) => s.email));
  return { deps, known, suppressed, skip, bounced: await bouncedDomains(), pf: o.pf };
}

/** Is the PF lead search on (outreach and page)? Read once per run; a failed read counts as off. */
async function pfOn(): Promise<boolean> {
  try { return pfSearchOn(await loadPfSettings()); } catch { return false; }
}

/** Public Overpass servers, tried in order (15 Dec: overpass-api.de answered 502 for every state query). */
export const OVERPASS_SERVERS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter"];

/**
 * One Overpass query with fallback: tries each server (two passes), waits between tries, treats 429/5xx and an error
 * page (XML/HTML "remark", even with 200) as "try the next one". Returns the elements or the last reason.
 */
export async function overpassFetch(
  query: string,
  fetchText: LeadDeps["fetchText"],
  wait: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
): Promise<{ ok: true; elements: OsmElement[] } | { ok: false; reason: string }> {
  let reason = "geen antwoord";
  for (let pass = 0; pass < 2; pass++) {
    for (const url of OVERPASS_SERVERS) {
      let r: { ok: boolean; status: number; text: string };
      try {
        r = await fetchText(url, { method: "POST", body: `data=${encodeURIComponent(query)}`, headers: { "content-type": "application/x-www-form-urlencoded" }, timeoutMs: 120_000, maxBytes: OSM_MAX_BYTES });
      } catch (err) {
        reason = `netwerk: ${(err as Error).message.slice(0, 60)}`;
        continue;
      }
      if (!r.ok) {
        reason = `overpass ${r.status}`;
        await wait(r.status === 429 ? 15_000 : 3_000);
        continue;
      }
      try {
        const data = JSON.parse(r.text) as { elements?: OsmElement[]; remark?: string };
        if (data.remark && /error/i.test(data.remark)) { reason = data.remark.slice(0, 80); continue; }
        return { ok: true, elements: data.elements ?? [] };
      } catch {
        const remark = /<remark>([^<]*)<\/remark>/i.exec(r.text)?.[1]?.trim();
        reason = remark ? remark.slice(0, 80) : "overpass json";
        await wait(3_000);
      }
    }
  }
  return { ok: false, reason };
}

type OsmJob = { query: string; country: string; region: string | null; elements?: OsmElement[]; source?: string };
type GatherResult = { added: number; pfAdded: number; checked: number; skipped: Record<string, number> };

export const SITES_AT_ONCE = 6;
/** Runs `job` over the items, at most `limit` at once, until the list or `stop` ends it. */
export async function eachLimit<T>(items: T[], limit: number, stop: () => boolean, job: (x: T) => Promise<void>): Promise<void> {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length && !stop()) await job(items[i++]);
  }));
}

/** One firm of the open list: name, website, city, state. */
export type Firm = [name: string, website: string, city: string, state: string];
export const FIRMS_SOURCE = "overture";
/**
 * US injury firms with a website from Overture Maps Places (29 Dec; open data, CDLA-Permissive 2.0, release 2026-12-16):
 * OpenStreetMap's law offices were all looked at. A list of sites to look at, nothing more: every firm still passes
 * checkSite on its own pages before it becomes a lead. Made by src/scripts/crashFirmsBuild.py.
 */
export const usInjuryFirms = (): Firm[] => JSON.parse(gunzipSync(readFileSync(new URL("../data/usInjuryFirms.json.gz", import.meta.url))).toString("utf8")) as Firm[];

/** Walks OpenStreetMap law offices job by job (Overpass with fallback) and checks each new site (checkSite). */
async function walkOsm(jobs: OsmJob[], ctx: SiteCtx, done: (r: GatherResult) => boolean, maxChecked: number, r: GatherResult, atOnce = 1): Promise<GatherResult> {
  for (const job of jobs) {
    if (done(r)) break;
    const res = job.elements ? { ok: true as const, elements: job.elements } : await overpassFetch(job.query, ctx.deps.fetchText, ctx.deps.sleep);
    if (!res.ok) { ctx.skip(res.reason); continue; }
    // 29 Dec: several firms side by side (each its own site), so a night reaches enough of them for the full mail cap.
    await eachLimit(res.elements, atOnce, () => done(r) || r.checked >= maxChecked, async (el) => {
      const t = el.tags ?? {};
      const web = (t.website ?? t["contact:website"] ?? "").trim();
      const site = !web || /^https?:\/\//i.test(web) ? web : `https://${web}`;
      if (!hostOf(site) || ctx.known.has(hostOf(site))) { ctx.skip("bekend of geen site"); return; }
      r.checked++;
      const region = job.country === "US" ? job.region ?? t["addr:state"] ?? null : (t["addr:province"] ?? t["addr:state"] ?? job.region);
      const out = await checkSite(site, { name: t.name, tags: t, city: t["addr:city"] ?? null, country: job.country, region, source: job.source ?? "openstreetmap" }, ctx)
        .catch((): false => { ctx.skip("fout bij het nakijken"); return false; });
      if (out === "lead") r.added++;
      if (out === "pf") r.pfAdded++;
    });
  }
  return r;
}

/**
 * Finds up to `max` new leads: first `firms` (usInjuryFirms), then firms from OpenStreetMap with a website (US states, plus areas in other countries the
 * country table allows), checked on their own site (checkSite). Skips firms already stored and addresses that opted
 * out. Safe to re-run. With product failure outreach on (22 Dec), a defense firm among them becomes a PF lead
 * (`pfAdded`, not counted in `added`). `pf` overrides the setting (tests).
 */
export async function gatherLeads(o: { max?: number; states?: string[]; areas?: string[]; deps?: LeadDeps; pf?: boolean; firms?: Firm[] } = {}): Promise<GatherResult> {
  const deps = o.deps ?? realLeadDeps;
  const max = Math.max(1, Math.min(100, o.max ?? 25));
  const settings = o.states && !o.areas ? null : await loadSettings();
  const states = o.states ?? settings!.states;
  const areas = (o.areas ?? settings?.areas ?? []).filter((a) => isServed(a.split("-")[0]));
  const skipped: Record<string, number> = {};
  const skip = (why: string) => { skipped[why] = (skipped[why] ?? 0) + 1; };
  const ctx = await siteContext(deps, skip, { pf: o.pf ?? (await pfOn()) });
  const listed = (o.firms ?? []).filter((f) => states.includes(f[3])).map(([name, website, city, st]) => ({ tags: { name, website, "addr:city": city, "addr:state": st } }));
  const jobs: OsmJob[] = [
    ...(listed.length ? [{ query: "", country: "US", region: null, elements: listed, source: FIRMS_SOURCE }] : []),
    ...states.map((st) => ({ query: overpassQuery(st), country: "US", region: st as string | null })),
    ...areas.map((a) => ({ query: overpassAreaQuery(a), country: a.split("-")[0], region: a.split("-")[1] ?? null })),
  ];
  // 29 Dec (Jarne: always the maximum number of mails): `max` counts firms we may write to now; one whose mail provider
  // has to wait (holdForHost) is stored for later and does not fill the night's target.
  const buckets = await (await import("./crashSending.js")).bounceHistory();
  let ready = 0;
  ctx.onLead = (mailHost, source) => { if (!holdForHost(mailHost, buckets, source)) ready++; };
  return walkOsm(jobs, ctx, () => ready >= max, max * 25, { added: 0, pfAdded: 0, checked: 0, skipped }, SITES_AT_ONCE);
}

/**
 * The product failure pass over OpenStreetMap (22 Dec, werklijst "Daarna": a steady, free source of defense-firm
 * leads): the same US state offices and the same Overpass fetch as the injury search, up to `max` new PF leads. Looks
 * again at sites the injury search set aside before PF outreach was on ("geen letselschade", "verdediger"); an injury
 * firm met here is stored as an injury lead by the usual rules, never as a PF lead. Nothing while PF outreach is off.
 */
export async function gatherPfFromOsm(o: { max?: number; states?: string[]; deps?: LeadDeps; load?: () => Promise<PfSettings> } = {}): Promise<GatherResult & { off?: true }> {
  const skipped: Record<string, number> = {};
  if (!pfSearchOn(await (o.load ?? loadPfSettings)())) return { added: 0, pfAdded: 0, checked: 0, skipped, off: true };
  const deps = o.deps ?? realLeadDeps;
  const max = Math.max(1, Math.min(50, o.max ?? 15));
  const states = o.states ?? (await loadSettings()).states;
  const skip = (why: string) => { skipped[why] = (skipped[why] ?? 0) + 1; };
  const ctx = await siteContext(deps, skip, { pf: true, revisitForPf: true });
  const jobs: OsmJob[] = states.map((st) => ({ query: overpassQuery(st), country: "US", region: st }));
  return walkOsm(jobs, ctx, (r) => r.pfAdded >= max, max * 8, { added: 0, pfAdded: 0, checked: 0, skipped });
}

/** PF leads waiting to be drafted at or above this: the weekday PF pass does not search. */
export const PF_WAITING_ENOUGH = 10;

/** The weekday task pf_gather_osm: the PF pass when outreach is on and fewer than PF_WAITING_ENOUGH PF leads wait. */
export async function pfGatherOsmTick(o: { deps?: LeadDeps; states?: string[]; max?: number } = {}): Promise<(GatherResult & { waiting: number }) | { idle: string }> {
  if (!(await pfOn())) return { idle: "product failure: outreach of pagina staat uit" };
  const waiting = await db.crashLead.count({ where: { status: "pf_new", source: PF_SOURCE } });
  if (waiting >= PF_WAITING_ENOUGH) return { idle: `product failure: ${waiting} leads wachten al (genoeg vanaf ${PF_WAITING_ENOUGH})` };
  const r = await gatherPfFromOsm({ deps: o.deps, states: o.states, max: o.max ?? 15 });
  return { ...r, waiting };
}

/**
 * Second lead source (Jarne, 15 Dec: more volume): a list of firm websites from any lawful list (e.g. a regulator's
 * open data, a search Jarne did, a firm's own referral page), checked one by one exactly like OpenStreetMap firms:
 * robots.txt, role address on the firm's own site only, the country's evidence. Directories that forbid automated use
 * (Avvo, Justia, FindLaw, Martindale, bar search pages without a licence) are never fetched by this code: only the
 * firms' own sites are.
 */
export async function gatherFromSites(o: { sites: string[]; country: string; region?: string | null; max?: number; deps?: LeadDeps }): Promise<GatherResult> {
  const deps = o.deps ?? realLeadDeps;
  const country = o.country.toUpperCase();
  const skipped: Record<string, number> = {};
  const skip = (why: string) => { skipped[why] = (skipped[why] ?? 0) + 1; };
  if (!isServed(country)) return { added: 0, pfAdded: 0, checked: 0, skipped: { [`land ${country} niet toegestaan`]: o.sites.length } };
  const ctx = await siteContext(deps, skip, { pf: await pfOn() });
  const max = Math.max(1, Math.min(200, o.max ?? 50));
  let added = 0, checked = 0, pfAdded = 0;
  for (const raw of o.sites.slice(0, 500)) {
    if (added >= max) break;
    const site = /^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`;
    if (!hostOf(site)) { skip("geen site"); continue; }
    checked++;
    const out = await checkSite(site, { country, region: o.region ?? null, source: "website-list" }, ctx);
    if (out === "lead") added++;
    if (out === "pf") pfAdded++;
  }
  return { added, checked, skipped, pfAdded };
}

// ------------------------------------------------------------------ e-mails
const Draft = z.object({ subject: z.string(), body: z.string() });
export type AskDraft = (o: { prompt: string; system: string }) => Promise<{ subject: string; body: string }>;
export const realAskDraft: AskDraft = (o) =>
  askJson({ agentId: AGENT_ID, businessId: BUSINESS_ID, purpose: "crash_email_draft", model: config.models.cheap, effort: "low", maxTokens: 700, schema: Draft, ...o });

// 17 Dec (Verbeterlijst #1: 17 sent, 0 replies; evidence and sources in lib/crashMail.ts): shorter, about the firm
// first, no link in the first e-mail (the demo is offered instead), one easy question, a short specific subject.
const SYSTEM = `You write short, plain-text B2B cold e-mails for "Crash Explainer", a small studio that makes illustrative 2D/3D
animations of traffic accidents for personal-injury law firms. Facts you may use, and nothing else:
- $${PRICE_USD_CENTS / 100} per animation, first draft within 72 hours of payment.
- Built only from the facts the firm supplies (police report, diagram, photos, client statement); the firm checks the facts.
- Every video is labeled "Illustrative animation - not to scale"; it is not an expert reconstruction.
- Typical use: demand packages, mediation and settlement talks.
- Short demo animations exist; we send one when they ask.
How to write it:
- 50-80 words in the body (never more than ${FIRST_MAX_WORDS}), 2-3 short paragraphs, no bullet points.
- Greet "Hi <firm name> team," (we only have the firm's general address, never a person's name).
- First sentence is about THEM: the kind of case their own website says they handle and, if given, their city or state
  (e.g. "When a truck case in Houston turns on who changed lanes first, ..."). Do not claim you read their cases or know
  their clients; only what the facts given say.
- One or two sentences on what we make and the price, honestly.
- NO links, NO web addresses, no attachments: end with ONE easy yes/no question offering the demo, e.g. "Worth sending
  you a short demo?". Exactly one question mark in the whole e-mail.
- Subject: 2-6 words, under ${SUBJECT_MAX} characters, specific to their place or case type (e.g. "Houston truck crash
  cases"), honest about the topic; no "Re:" or "Fwd:", no "free", no urgency, no exclamation mark.
- No claims about results, settlements, verdicts, clients or reviews; no "guarantee"; no urgency tricks.
- Do NOT add a signature, address or unsubscribe line (added later).
Return JSON {subject, body}.`;

// 21 Dec (Jarne: "zo aantrekkelijk mogelijk voor de advocaten"): version 2, run against the one above on half the new
// leads (draftVariant). Every fact is on crashexplainer.com; the evidence and sources are in lib/crashMail.ts.
const SYSTEM_V2 = `You write the first cold e-mail from Jarne at "Crash Explainer", a small studio that makes illustrative 2D/3D
animations of traffic crashes for personal-injury law firms. It goes to the firm's general inbox, where intake staff, a
paralegal or a case manager decides in a few seconds whether to pass it on. Write for that person.
Facts you may use, and nothing else:
- $${PRICE_USD_CENTS / 100} per animation, first draft within 72 hours of payment, one round of fact corrections included.
- Built only from what the firm supplies: police report, crash diagram, photos, client statement. The firm checks the facts.
- What they get: a clean top-down view of the crash, a timeline of the key moments with speeds, and a 3D replay.
- Every video is labeled "Illustrative animation - not to scale". It is an illustration, not an expert reconstruction.
- Firms use it in demand packages and mediation, so the adjuster or mediator sees the sequence instead of reading it.
- Studio animations for law firms usually start in the thousands and take weeks. Say it only in those words, if at all.
- On a first order we can send a still from the firm's own crash within 24 hours, before they pay anything.
- Demo animations exist; the prompt names the one closest to their cases, and we send it when they reply.
How to write it:
- 45-75 words in the body (never more than ${V2_MAX_WORDS}), three or four very short paragraphs, plain words, short sentences.
- Start with exactly the greeting the prompt gives ("Greet them as").
- First sentence: THEIR moment, not us: when fault is disputed on the kind of case their website names (and their city
  if given), the adjuster gets the crash as text and a police sketch. Say it as a general situation; never claim you
  know their cases, clients or any specific accident.
- Second: what we make from their file, the price and the 72 hours, in one sentence.
- Third: honest limits in a few words: labeled as an illustration, not an expert reconstruction. You may add the
  studio comparison or the 24-hour still from their own crash, not both.
- End with ONE yes/no question that offers the named demo, e.g. "Should I send you a short demo of a lane-change crash?". Exactly one
  question mark in the whole e-mail.
- NO links, NO web addresses, no attachments, no phone number.
- Subject: 2-4 words, under ${V2_SUBJECT_MAX} characters, plain like a colleague would write, about their case type and
  place (e.g. "Houston truck cases"); not a question, no "Re:" or "Fwd:", no "free", no urgency, no exclamation mark.
- Never: results, settlement amounts, verdicts, percentages, "case value", "admissible", "court-ready", "AI", guarantees,
  reviews, urgency; nothing about injuries or their clients.
- Do NOT add a signature, address or unsubscribe line (added later).
Return JSON {subject, body}.`;

// 22 Dec (Verbeterlijst crash:no-replies, 53 sent, 0 replies; lib/crashAb.ts): version 3 = arm B of the measured A/B
// against v2. Same reader, same limits; it LEADS with the free preview that exists on crashexplainer.com (first order
// only: a still from their own crash within 24 hours, pay only to go ahead), never with a free video.
const SYSTEM_V3 = `You write the first cold e-mail from Jarne at "Crash Explainer", a small studio that makes illustrative 2D/3D
animations of traffic crashes for personal-injury law firms. It goes to the firm's general inbox, where intake staff, a
paralegal or a case manager decides in a few seconds whether to pass it on. Write for that person. This e-mail LEADS
WITH A FREE, NO-STRINGS PREVIEW from one of their own cases.
Facts you may use, and nothing else:
- The free preview: for a firm's first case, they send the police report and crash diagram through our order form, and
  within 24 hours we e-mail back a still image from an illustrative animation of that crash. No payment, no obligation;
  they pay only if they want the full video. It is a still, never a free video or a free animation.
- The full video: a clean top-down view of the crash, a timeline of the key moments with speeds, and a 3D replay;
  $${PRICE_USD_CENTS / 100}, first draft within 72 hours of payment, one round of fact corrections included.
- Built only from what the firm supplies; the firm checks the facts.
- Every video is labeled "Illustrative animation - not to scale". It is an illustration, not an expert reconstruction.
- Firms use it in demand packages and mediation, so the adjuster or mediator sees the sequence instead of reading it.
How to write it:
- 55-70 words in the body (the hard line is ${V2_MAX_WORDS}: longer drafts are never sent), three short paragraphs,
  plain words, short sentences. Count the words before you answer.
- Start with exactly the greeting the prompt gives ("Greet them as").
- First paragraph: the offer, about the kind of case their website names (and their city if given): for their first
  disputed-fault case of that kind, send the police report and diagram, and within 24 hours they get a free still from
  it; they pay nothing unless they want the full video. Say "first case" in those words. Never claim you know their
  cases, clients or any specific accident.
- Second paragraph, ONE short sentence of at most 20 words: the full video's price, the 72 hours, and that it is
  labeled as an illustration, not an expert reconstruction (e.g. "The full video is $390, first draft in 72 hours,
  labeled as an illustration, not an expert reconstruction."). Do not list what the video contains.
- End with ONE yes/no question asking whether to send the link, e.g. "Want the link to send one case?". Exactly one
  question mark in the whole e-mail.
- Never ask them to attach or e-mail files: files only go through the order form we send after they reply.
- NO links, NO web addresses, no attachments, no phone number.
- Subject: 2-4 words, under ${V2_SUBJECT_MAX} characters, plain, about their place, case type and the preview (e.g.
  "Houston truck crash preview"); not a question, no "Re:" or "Fwd:", never the word "free", no urgency, no exclamation mark.
- Never: a free video, free animation, free sample or free clip; results, settlement amounts, verdicts, percentages,
  "case value", "admissible", "court-ready", "AI", guarantees, reviews, urgency; nothing about injuries or their clients.
- Do NOT add a signature, address or unsubscribe line (added later).
Return JSON {subject, body}.`;

/** The drafting instructions for each version of the first e-mail (v1 is the 17 Dec text, unchanged). */
export const draftSystem = (v: DraftVariant) => (v === "v3" ? SYSTEM_V3 : v === "v2" ? SYSTEM_V2 : SYSTEM);

/**
 * The draft made complete for the recipient's country (lib/crashCountries.ts): sender, business name, postal address,
 * the country's extra lines (US: marked as an ad) and the opt-out with the one-click link filled in at send time.
 */
export function finishEmail(d: { subject: string; body: string }, s: CrashSettings, country = "US"): { subject: string; body: string } {
  const body = d.body.trim().replace(/\n{3,}/g, "\n\n");
  const rule = countryRule(country) ?? COUNTRIES.US;
  const footer = [
    "",
    "--",
    s.senderName,
    // the business name is in the sender name or the postal address line (15 Dec: no duplicate "Crash Explainer" line)
    ...(/crash explainer/i.test(`${s.senderName} ${s.postalAddress}`) ? [] : ["Crash Explainer"]),
    s.postalAddress || ADDRESS_PLACEHOLDER,
    "",
    ...rule.footer.extra,
    rule.footer.optOut,
  ].join("\n");
  return { subject: d.subject.trim().replace(/\s+/g, " ").slice(0, 90), body: `${body}\n${footer}` };
}

/** What is wrong with an e-mail before it may be reviewed or sent (English, for the review card). */
export function complianceIssues(e: { subject: string; body: string }, s: CrashSettings, country = "US"): string[] {
  const out: string[] = [];
  if (/^\s*(re|fwd?|fw)\s*:/i.test(e.subject)) out.push("subject pretends to be a reply or forward");
  if (/urgent|act now|final notice|\bfree\b/i.test(e.subject)) out.push("subject uses pressure or bait words");
  if (e.subject.length > 90 || !e.subject.trim()) out.push("subject missing or too long");
  if (/guarantee|won \$|settled for|verdict of|\breviews?\b|testimonial|\bclients (say|won)/i.test(e.body)) out.push("unsupported claim (results, reviews or guarantees)");
  if (!/unsubscribe/i.test(e.body)) out.push("no opt-out line");
  if (country.toUpperCase() === "US" && !/commercial message/i.test(e.body)) out.push("not marked as a commercial message");
  if (e.body.includes(ADDRESS_PLACEHOLDER) || !s.postalAddress) out.push("postal address is still the placeholder");
  if (e.body.split(/\s+/).length > 220) out.push("too long");
  // 15 Dec: a draft pointed to the firm's own site as "our demos"; only our own site may be linked
  const links = e.body.match(/\b(?:https?:\/\/|www\.)[^\s)>"]+|\b[a-z0-9-]+\.(?:com|net|org|law|legal)\b[^\s)>"]*/gi) ?? [];
  if (links.some((u) => !/(^|\/\/|\.)crashexplainer\.com/i.test(u) && !u.includes("{{UNSUBSCRIBE_URL}}"))) out.push("links to a site that is not crashexplainer.com");
  return out;
}

/**
 * Problems in a finished e-mail that a rewrite can fix (everything but the postal address, which is a setting). Used for
 * the one rewrite a draft gets before it is held (22 Dec, audit).
 */
export const fixableIssues = (issues: string[]) => issues.filter((i) => !/postal address/.test(i));

/**
 * Autonomy widened (Jarne, 22 Dec: mailing a new target group needs no approval; "Claude reads every draft" and every
 * check stay): a draft that passes every check is approved by itself, from the first one; no review card first.
 */
export const DRAFTS_APPROVE_THEMSELVES = true;

/** Jarne approved the first review card (Jarne, 15 Dec: "after his approval sending is automatic"). */
export const firstReviewApproved = async () => (await db.approval.count({ where: { kind: REVIEW_KIND, status: { in: ["approved", "executed"] } } })) > 0;

/**
 * Writes a draft for up to `max` leads without one (status new -> drafted). Re-runnable: a lead gets one draft. A lead
 * whose country is "no"/"unchecked" or lacks its evidence is never drafted (status country_blocked). Once Jarne
 * approved the first review, a draft that passes every check is approved at once (status approved, "auto"); one that
 * fails a check still goes to him.
 */
export async function draftEmails(o: { max?: number; ask?: AskDraft; mx?: MxLookup; deps?: LeadDeps } = {}): Promise<{ drafted: number; failed: number; blocked: number; autoApproved: number; held: number; invalid: number; unchecked: number; unfit: number }> {
  const ask = o.ask ?? realAskDraft;
  const s = await loadSettings();
  const auto = DRAFTS_APPROVE_THEMSELVES || (await firstReviewApproved());
  // Firms that do not fit or cannot be read give their place to the next one.
  const max = Math.max(1, Math.min(50, o.max ?? 10)), refit = s.newMail && !!o.deps;
  if (s.newMail) await requeueOldDrafts(refit);
  // 29 Dec: no draft for a firm whose mail provider sent too many of ours back (holdForHost); it stays "new" for later.
  const buckets = await (await import("./crashSending.js")).bounceHistory();
  const leads = (await db.crashLead.findMany({ where: { status: "new", emails: { none: {} } }, orderBy: { createdAt: "asc" } }))
    .filter((l) => !holdForHost(l.mailHost, buckets, l.addressSource)).slice(0, max * (refit ? 3 : 1));
  let drafted = 0, failed = 0, blocked = 0, autoApproved = 0, held = 0, invalid = 0, unchecked = 0, unfit = 0;
  const bounced = await bouncedDomains();
  // Experiment without asking (Jarne, 22 Dec): a running subject/copy test of the learning agent splits the new leads
  // (armOf: stable per lead, about half); the test arm gets one extra line in the prompt, every check below stays.
  // 22 Dec (Verbeterlijst crash:no-replies, lib/crashAb.ts): the measured A/B of the first e-mail (A = v2, B = v3 with the
  // free preview up front). While it runs no other mail test splits the leads (one variable at a time); once decided its
  // winner goes to every new lead. Without the test row the 21 Dec v1/v2 split stays (draftVariant).
  const sample = await sampleAbRow();
  const mailTest = sample?.status === "running" ? null : await db.learnExperiment.findFirst({ where: { agentId: "crash-explainer", status: "running", lever: { in: ["mail_subject", "mail_copy"] }, OR: [{ lessonKey: null }, { lessonKey: { not: SAMPLE_AB.lessonKey } }] }, orderBy: { startedAt: "desc" } });
  const mailVariant = mailTest ? String((mailTest.variants as string[] | null)?.[0] ?? "").trim() : "";
  for (const lead of leads) {
    if (drafted >= max) break;
    if (!leadGate(lead).ok) {
      await db.crashLead.update({ where: { id: lead.id }, data: { status: "country_blocked" } });
      blocked++;
      continue;
    }
    // 25 Dec: a lead stored before the medical-practice guard (a pain clinic by its name) is never drafted.
    if (medicalPracticeWhy({ name: lead.firmName })) {
      await db.crashLead.update({ where: { id: lead.id }, data: { status: STATUS_NOT_LAW_FIRM } });
      blocked++;
      continue;
    }
    // 17 Dec: only an address that passes the free check is drafted (and so can be approved); no model cost for the rest.
    const v = await checkLead(lead, { mx: o.mx ?? realMxLookup, bounced });
    if (!v.ok) { if (v.permanent) invalid++; else unchecked++; continue; }
    // 29 Dec: the new mail has fixed words (no model): only the firm's name and the crash type on its own site differ.
    if (s.newMail) {
      if (o.deps && !(lead.evidenceCheckedAt && lead.evidenceCheckedAt >= CRASH_FIT_FROM)) {
        const pages = await leadPages(o.deps)(lead).catch(() => []);
        if (!pages.length) { unchecked++; continue; }
        const { fit, focus } = crashFit(pages.map((x) => x.text), lead.firmName);
        await db.crashLead.update({ where: { id: lead.id }, data: { evidenceCheckedAt: new Date(), focus, ...(fit ? {} : { status: STATUS_NO_CRASH_CASES }) } });
        if (!fit) { unfit++; continue; }
        lead.focus = focus;
      }
      const variant = newVariant(lead.id), raw = firstMail(lead, s), e = finishEmail(raw, s, lead.country);
      const ok = auto && !demoMissing(s) && draftStyleIssues(raw, variant).length === 0 && complianceIssues(e, s, lead.country).length === 0;
      await db.crashEmail.create({ data: { leadId: lead.id, subject: e.subject, body: e.body, status: ok ? "approved" : "draft", variant } });
      await db.crashLead.update({ where: { id: lead.id }, data: { status: ok ? "approved" : "drafted" } });
      drafted++;
      if (ok) autoApproved++; else held++;
      continue;
    }
    try {
      const rule = countryRule(lead.country) ?? COUNTRIES.US;
      // 21 Dec: half the leads get version 2 of the first e-mail (A/B, lib/crashMail.ts); the variant is stored per mail.
      const choice = sampleChoice(lead.id, sample ? { id: sample.id, status: sample.status } : null);
      const variant = choice.variant;
      const system = draftSystem(variant);
      const arm = mailTest && mailVariant ? armOf(mailTest.id, lead.id) : null;
      const base = draftPrompt(lead, rule.name, variant, demoFor(lead.focus, s.demos));
      const prompt = arm === "test" ? `${base}\n${mailVariantLine(mailTest!.lever as "mail_subject" | "mail_copy", mailVariant)}` : base;
      let raw = await ask({ system, prompt });
      // 17 Dec: a draft off the shape (link, too long, not one closing question, long subject) is asked again once;
      // 22 Dec (audit): also one that breaks a compliance rule (a claim, pressure words). Still off after that one
      // rewrite, it is held in the queue for Claude's work block (a Verbeterlijst item), never sent, not shown to Jarne.
      let style = draftStyleIssues(raw, variant);
      let e = finishEmail(raw, s, lead.country);
      const fix = [...style, ...fixableIssues(complianceIssues(e, s, lead.country))];
      if (fix.length) {
        raw = await ask({ system, prompt: `${prompt}\n\nYour previous draft had these problems, fix them: ${fix.join("; ")}.${fix.some((f) => f.startsWith("longer than")) ? " Cut it well under the limit (about 65 words): one sentence for the problem, no list of documents." : ""}\nPrevious draft:\nSubject: ${raw.subject}\n${raw.body}` });
        style = draftStyleIssues(raw, variant);
        e = finishEmail(raw, s, lead.country);
      }
      const ok = auto && complianceIssues(e, s, lead.country).length === 0 && style.length === 0;
      await db.crashEmail.create({ data: { leadId: lead.id, subject: e.subject, body: e.body, status: ok ? "approved" : "draft", variant, experimentArm: choice.experimentArm ?? (arm ? `${mailTest!.id}:${arm}` : null) } });
      await db.crashLead.update({ where: { id: lead.id }, data: { status: ok ? "approved" : "drafted" } });
      drafted++;
      if (ok) autoApproved++; else held++;
    } catch {
      failed++;
    }
  }
  return { drafted, failed, blocked, autoApproved, held, invalid, unchecked, unfit };
}

/**
 * 29 Dec: with the new mail on, every draft with an older text that has not left is deleted and its lead goes back to its
 * own drafting round (a follow-up is simply drafted again). Sent or claimed mails, reviews and closed leads stay as they are.
 */
async function requeueOldDrafts(refit: boolean): Promise<void> {
  const open = await db.crashEmail.findMany({ where: { status: { in: ["approved", "draft", "pf_draft"] }, sentAt: null, claimedAt: null }, include: { lead: true } });
  for (const e of open) {
    const unread = refit && e.kind === "first" && e.lead.source !== PF_SOURCE && !(e.lead.evidenceCheckedAt && e.lead.evidenceCheckedAt >= CRASH_FIT_FROM);
    if (isNewMail(e.body) && !unread) continue;
    const gone = await db.crashEmail.deleteMany({ where: { id: e.id, status: e.status, sentAt: null, claimedAt: null } });
    if (gone.count && e.kind === "first" && ["approved", "drafted", "pf_drafted"].includes(e.lead.status)) {
      await db.crashLead.update({ where: { id: e.leadId }, data: { status: e.lead.source === PF_SOURCE ? "pf_new" : "new" } });
    }
  }
}

type Ask = (a: { agentId: string; kind: string; title: string; details: string; payload: Record<string, unknown> }) => Promise<{ id: string }>;
type Card = (c: { title: string; details: string }) => Promise<string>;

/**
 * Sends the open drafts (at most 10, one Telegram album) to Jarne as ONE approval, a picture card per e-mail with the
 * firm, subject and the full text. Nothing is sent on Approve: the drafts become "approved" and wait for sending.
 */
export async function requestReview(o: { ask: Ask; card: Card; max?: number }): Promise<{ approvalId: string; count: number } | null> {
  const open = await db.crashEmail.findMany({ where: { status: "draft" }, include: { lead: true }, orderBy: { createdAt: "asc" }, take: Math.min(10, o.max ?? 10) });
  if (!open.length) return null;
  const s = await loadSettings();
  const photos: { url: string; caption: string }[] = [];
  for (const e of open) {
    const issues = complianceIssues(e, s, e.lead.country);
    photos.push({
      url: await o.card({ title: `${e.lead.firmName} · ${e.lead.email}`, details: `Onderwerp: ${e.subject}\n\n${e.body}${issues.length ? `\n\nLet op: ${issues.join("; ")}` : ""}` }),
      caption: `${e.lead.firmName}: ${e.subject}`.slice(0, 200),
    });
  }
  const a = await o.ask({
    agentId: AGENT_ID, kind: REVIEW_KIND,
    title: `Crash Explainer: ${open.length} e-mails nakijken`,
    details: `${open.length} conceptmails aan letselschadekantoren (VS). Goedkeuren = ze gaan in de verzendrij (alleen na de adrescontrole; bij te veel bounces pauzeert alles vanzelf). Afwijzen = ik herschrijf ze.`,
    payload: { emailIds: open.map((e) => e.id), photos },
  });
  await db.crashEmail.updateMany({ where: { id: { in: open.map((e) => e.id) } }, data: { status: "in_review", approvalId: a.id } });
  await db.crashLead.updateMany({ where: { id: { in: open.map((e) => e.leadId) } }, data: { status: "in_review" } });
  return { approvalId: a.id, count: open.length };
}

/** Jarne's Approve on the review card: the drafts are approved and join the send queue (sendTick re-checks each address). */
export async function approveReviewed(payload: Record<string, unknown>): Promise<string> {
  const ids = Array.isArray(payload.emailIds) ? payload.emailIds.map(String) : [];
  const r = await db.crashEmail.updateMany({ where: { id: { in: ids }, status: "in_review" }, data: { status: "approved" } });
  const emails = await db.crashEmail.findMany({ where: { id: { in: ids } }, select: { leadId: true } });
  await db.crashLead.updateMany({ where: { id: { in: emails.map((e) => e.leadId) } }, data: { status: "approved" } });
  return `${r.count} e-mails goedgekeurd; ze staan in de verzendrij.`;
}

/** A rejected review card puts its drafts back as rejected (the next draft round rewrites nothing by itself). */
export async function syncRejected(): Promise<number> {
  const rejected = await db.approval.findMany({ where: { kind: { in: [REVIEW_KIND, PF_REVIEW_KIND] }, status: "rejected" }, select: { id: true } });
  if (!rejected.length) return 0;
  const r = await db.crashEmail.updateMany({ where: { approvalId: { in: rejected.map((a) => a.id) }, status: "in_review" }, data: { status: "rejected" } });
  return r.count;
}

/**
 * Rewrite rejected drafts (15 Dec: the first ten had a wrong link and the old two-demo text): every rejected draft
 * that was never sent is deleted and its lead goes back to "new" so the next draft round writes it again with the
 * current prompt. Addresses in `skipEmails` are not redrafted (status "skipped", e.g. a traffic-ticket firm).
 */
export async function redraftRejected(o: { skipEmails?: string[] } = {}): Promise<{ requeued: number; skipped: number }> {
  await syncRejected();
  const skip = new Set((o.skipEmails ?? []).map((e) => e.trim().toLowerCase()));
  const rejected = await db.crashEmail.findMany({ where: { status: "rejected", sentAt: null }, include: { lead: true } });
  let requeued = 0, skipped = 0;
  for (const e of rejected) {
    await db.crashEmail.delete({ where: { id: e.id } });
    const drop = skip.has(e.lead.email.toLowerCase());
    if (["unsubscribed", "bounced", "suppressed"].includes(e.lead.status)) continue;
    // 22 Dec: a product failure lead goes back to its own pipeline ("pf_new"), never to the injury drafts.
    await db.crashLead.update({ where: { id: e.leadId }, data: { status: drop ? "skipped" : e.lead.source === PF_SOURCE ? "pf_new" : "new" } });
    if (drop) skipped++; else requeued++;
  }
  return { requeued, skipped };
}

/**
 * Sending happens in small steps through the warm-up pacer (lib/crashSending.ts sendTick, every 5 minutes); this only
 * reports whether that pacer may send now, and why not.
 */
export async function sendApproved(): Promise<{ sent: number; reasons: string[] }> {
  const { sendGate } = await import("./crashSending.js");
  const gate = await sendGate(config.dryRun);
  return { sent: 0, reasons: gate.ok ? ["verzenden loopt via de opwarm-planner (elke 5 minuten), niet in één keer"] : gate.reasons };
}

/** Never e-mail this address again (CAN-SPAM: honour within 10 business days; we do it at once). */
export async function suppress(email: string, reason: string): Promise<void> {
  const e = email.trim().toLowerCase();
  if (!EMAIL.test(e)) return;
  await db.crashSuppression.upsert({ where: { email: e }, create: { email: e, reason: reason.slice(0, 200) }, update: {} });
  await db.crashLead.updateMany({ where: { email: e }, data: { status: "unsubscribed" } });
  // 27 Dec: its unsent mails leave the queue too (sending skipped them already, but the dashboard still listed them).
  await db.crashEmail.updateMany({ where: { lead: { email: e }, status: { in: ["draft", "pf_draft", "in_review", "approved"] }, sentAt: null, claimedAt: null }, data: { status: "cancelled" } });
}

// ------------------------------------------------------------------ replies (stub, off)
export type ReplyLabel = "interested" | "question" | "not_interested" | "unsubscribe";
export function quickReplyLabel(text: string): ReplyLabel | null {
  return /\b(unsubscribe|remove me|take me off|stop (e-?mailing|contacting)|do not (e-?mail|contact)|opt[ -]?out)\b/i.test(text) ? "unsubscribe" : null;
}

const Reply = z.object({ label: z.enum(["interested", "question", "not_interested", "unsubscribe"]), answer: z.string() });
/**
 * Future step (off): label a reply and draft an answer for Jarne's approval. An unsubscribe is always caught without the
 * model and suppressed. With `aiReplies` off it does nothing else.
 */
export async function handleReply(from: string, text: string, o: { ask?: (p: string) => Promise<z.infer<typeof Reply>> } = {}): Promise<{ label: ReplyLabel | null; answer?: string; off?: boolean }> {
  if (quickReplyLabel(text) === "unsubscribe") { await suppress(from, "replied unsubscribe"); return { label: "unsubscribe" }; }
  const s = await loadSettings();
  if (!s.aiReplies) return { label: null, off: true };
  const ask = o.ask ?? ((prompt: string) => askJson({ agentId: AGENT_ID, businessId: BUSINESS_ID, purpose: "crash_reply", model: config.models.cheap, effort: "low", maxTokens: 600, schema: Reply,
    system: `${SYSTEM}\nNow label the firm's reply and draft a short, honest answer for Jarne to approve. Never promise anything not listed above.`, prompt }));
  const r = await ask(`Reply from ${from}:\n${text.slice(0, 4000)}`);
  if (r.label === "unsubscribe") await suppress(from, "replied unsubscribe (model)");
  return { label: r.label, answer: r.answer };
}

// ------------------------------------------------------------------ orders
// Packages (Jarne, 15 Dec: "3 politierapporten, 3 filmpjes voor een goedkoper prijsje"): an order buys 1, 3 or 5 cases
// (credits). At least one case comes with the order; a pack's other cases can follow within 6 months through the
// order's private "add a case" link. Every rule is checked here on the server; the form's script only helps.
export interface CaseInput { summary: string; filesLink: string }
export interface OrderInput {
  firmName: string; email: string; country: string; package: PackageId; credits: number; cases: CaseInput[];
  /** The first case again, as the order had it before packages (kept for older readers). */
  caseSummary: string; filesLink: string;
  confirmAuthorised: true; confirmMinimised: true; confirmTerms: true; termsVersion: string;
  /** "Send me a free preview first (first order only)": checked against earlier orders in createOrder. */
  wantPreview: boolean;
}
const ticked = (v: unknown) => v === true || v === "on" || v === "true";
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : v == null ? [] : [v]);
type Fail = { ok: false; error: string; notServed?: { code: string; name: string } };
export type OrderCheck = { ok: true; order: OrderInput } | Fail;

/** The cases in a form: the repeated caseSummary / filesLink fields, paired in order; an empty pair is skipped. */
export function readCases(b: Record<string, unknown>, max: number): { ok: true; cases: CaseInput[] } | { ok: false; error: string } {
  const sums = list(b.caseSummary), links = list(b.filesLink);
  if (sums.length > 20 || links.length > 20) return { ok: false, error: "Too many cases in one form." };
  const cases: CaseInput[] = [];
  for (let i = 0; i < Math.max(sums.length, links.length); i++) {
    const summary = str(sums[i], 5000), rawLink = str(links[i], 500), filesLink = httpsUrl(links[i]);
    if (!summary && !rawLink) continue;
    const which = Math.max(sums.length, links.length) > 1 ? ` for case ${cases.length + 1}` : "";
    if (summary.length < 30) return { ok: false, error: `Please describe the crash in a few sentences${which} (at least 30 characters).` };
    if (!filesLink) return { ok: false, error: `Please add a secure https link to the case files${which} (Dropbox, Google Drive, OneDrive, ShareFile...).` };
    cases.push({ summary, filesLink });
  }
  if (!cases.length) return { ok: false, error: "Please describe the crash in a few sentences (at least 30 characters) and add a secure https link to the case files." };
  if (cases.length > max) return { ok: false, error: max === 1 ? "This package covers one case. Choose a pack to send more cases." : `This package covers ${max} cases; you sent ${cases.length}.` };
  return { ok: true, cases };
}

/** The three separate confirmations, each with its own message (Jarne, 15 Dec: protected and allowed). */
function confirmations(b: Record<string, unknown>): string | null {
  if (!ticked(b.confirmAuthorised)) return "Please confirm that your firm is authorized to share these materials with us for this purpose (with your client's consent where required).";
  if (!ticked(b.confirmMinimised)) return "Please confirm that you removed medical records and personal data we do not need (client names, ID numbers, dates of birth).";
  if (!ticked(b.confirmTerms)) return "Please accept our Terms of Service and our Confidentiality & Data Processing Terms.";
  return null;
}

/** The country gate: only countries the table serves (lib/crashCountries.ts). */
function countryGate(code: string): Fail | null {
  if (!code) return { ok: false, error: "Please choose the country of your firm." };
  if (isServed(code)) return null;
  const name = countryRule(code)?.name ?? "your country";
  return { ok: false, error: `We don't serve firms in ${name} yet. We currently work with firms in ${servedSentence()}.`, notServed: { code, name } };
}

export function validateOrder(b: Record<string, unknown>, s: CrashSettings = crashSettings({})): OrderCheck {
  if (str(b.website)) return { ok: false, error: "Please leave the last field empty." };          // honeypot
  // Country first, on the server (never trust the form).
  const country = str(b.country, 8).toUpperCase();
  const gate = countryGate(country);
  if (gate) return gate;
  // No package field = the form from before packages: a single case.
  const pkg = b.package == null || b.package === "" ? packageById(s, "single") : packageById(s, b.package);
  if (!pkg) return { ok: false, error: "Please choose a package: a single case, a 3-case pack or a 5-case pack." };
  const firmName = str(b.firmName, 200), email = str(b.email, 200).toLowerCase();
  if (firmName.length < 2) return { ok: false, error: "Please enter your firm's name." };
  if (!EMAIL.test(email)) return { ok: false, error: "Please enter a valid e-mail address." };
  const c = readCases(b, pkg.cases);
  if (!c.ok) return c;
  const missing = confirmations(b);
  if (missing) return { ok: false, error: missing };
  return { ok: true, order: {
    firmName, email, country, package: pkg.id, credits: pkg.cases, cases: c.cases, caseSummary: c.cases[0].summary, filesLink: c.cases[0].filesLink,
    confirmAuthorised: true, confirmMinimised: true, confirmTerms: true, termsVersion: TERMS_VERSION, wantPreview: ticked(b.wantPreview),
  } };
}

/** Credits of an order: a case uses one unless it was cancelled; a pack's credits can be used until creditsExpireAt. */
export function credits(o: { credits: number; creditsExpireAt: Date | null }, cases: { status: string }[], now = new Date()) {
  const used = cases.filter((c) => c.status !== "cancelled").length;
  const expired = !!o.creditsExpireAt && o.creditsExpireAt.getTime() <= now.getTime();
  return { total: o.credits, used, left: expired ? 0 : Math.max(0, o.credits - used), expiresAt: o.creditsExpireAt, expired };
}

/** The public site of Crash Explainer (crashexplainer.com since 15 Dec); CRASH_SITE_URL overrides it. */
export const crashSiteUrl = () => (process.env.CRASH_SITE_URL ?? "https://crashexplainer.com").replace(/\/$/, "");
export const addCaseUrl = (token: string) => `${crashSiteUrl()}/crash-explainer/add/${encodeURIComponent(token)}`;
const addMonths = (d: Date, n: number) => { const x = new Date(d); x.setUTCMonth(x.getUTCMonth() + n); return x; };
async function formNotify(notify: (text: string) => Promise<void>, text: string) {
  const since = new Date(Date.now() - 24 * 3600_000);
  if ((await db.crashOrder.count({ where: { createdAt: { gte: since } } })) + (await db.crashCase.count({ where: { createdAt: { gte: since }, n: { gt: 1 } } })) <= 10) {
    await notify(text).catch(() => undefined);
  }
}

/** Free mail providers: there the whole address is the firm, elsewhere the domain is (first-order check for a preview). */
const FREE_MAIL = new Set(["gmail.com", "googlemail.com", "outlook.com", "hotmail.com", "live.com", "msn.com", "yahoo.com", "aol.com", "icloud.com", "me.com", "mac.com", "proton.me", "protonmail.com", "gmx.com", "mail.com", "zoho.com"]);
export function firmKey(email: string): { domain: string } | { email: string } {
  const e = email.trim().toLowerCase(), domain = e.split("@")[1] ?? "";
  return FREE_MAIL.has(domain) ? { email: e } : { domain };
}
/** Has this firm (same domain, or the same address at a free mail provider) ordered before? */
export async function isRepeatFirm(email: string): Promise<boolean> {
  const k = firmKey(email);
  const where = "domain" in k ? { email: { endsWith: `@${k.domain}` } } : { email: k.email };
  return (await db.crashOrder.count({ where })) > 0;
}

/** The package's Stripe payment link for this order: client_reference_id ties the payment to the order, and the
 *  firm's address is filled in (Stripe payment links take both as URL parameters). Null without a link. */
export function payUrl(link: string, orderId: string, email: string): string | null {
  if (!link) return null;
  try {
    const u = new URL(link);
    if (u.protocol !== "https:") return null;
    u.searchParams.set("client_reference_id", orderId);
    if (email) u.searchParams.set("prefilled_email", email);
    return u.toString();
  } catch { return null; }
}

/** The origins of the packages' payment links (for the page's form-action: the form redirects there). */
export function payOrigins(s: CrashSettings): string[] {
  const out = new Set<string>();
  for (const id of PACKAGE_IDS) { const l = paymentLinkOf(s, id); if (l) try { out.add(new URL(l).origin); } catch { /* skip */ } }
  return [...out];
}

// ------------------------------------------------------------------ the short free-preview request (31 Dec)
// A buyer walk found that the free still asked everything a paid order asks (files link, three confirmations). This
// request takes a work e-mail and a few lines. It is no order: no files, no terms accepted, nothing to pay. Who wants
// the animation afterwards orders with the normal form. Same table, message, mail and visitor limit as an order.
/** Preview requests a day, inside the 50 orders a day, so a bot on the easy form cannot shut out a paying firm. */
export const PREVIEWS_PER_DAY = 20;
export const PREVIEW_ONLY_REPEAT = "The free preview is for a firm's first case, and we already have a request or an order from your firm. Reply to our e-mail, or order an animation on our home page.";
/** A request from the short form: no terms were accepted, so it can never be worked on as an order. */
export const isPreviewOnly = (o: { previewRequested: boolean; confirmTerms?: boolean }) => o.previewRequested && o.confirmTerms === false;

export function validatePreview(b: Record<string, unknown>): { ok: true; email: string; summary: string } | { ok: false; error: string } {
  if (str(b.website)) return { ok: false, error: "Please leave the last field empty." };          // honeypot
  const email = str(b.email, 200).toLowerCase(), summary = str(b.caseSummary, 2000);
  if (!EMAIL.test(email)) return { ok: false, error: "Please enter a valid e-mail address." };
  if (summary.length < 30) return { ok: false, error: "Please describe the crash in a few lines (at least 30 characters)." };
  if (!ticked(b.confirmPreview)) return { ok: false, error: `Please confirm that you work for a law firm in ${servedSentence("or")}, and that you left out names, medical details and other personal data.` };
  return { ok: true, email, summary };
}

/** Stores a short preview request next to the orders (one case, no files link) and tells Jarne like an order does. */
export async function createPreviewRequest(b: Record<string, unknown>, notify: (text: string) => Promise<void>, now = new Date()): Promise<{ ok: true; id: string; firmName: string; email: string } | { ok: false; error: string }> {
  const v = validatePreview(b);
  if (!v.ok) return v;
  const today = { createdAt: { gte: new Date(now.getTime() - 24 * 3600_000) } };
  if ((await db.crashOrder.count({ where: today })) >= 50 || (await db.crashOrder.count({ where: { ...today, previewRequested: true, confirmTerms: false } })) >= PREVIEWS_PER_DAY) {
    return { ok: false, error: "Today's free previews are taken. Please try again tomorrow." };
  }
  if (await isRepeatFirm(v.email)) return { ok: false, error: PREVIEW_ONLY_REPEAT };
  // The form does not ask the firm's name: its own domain says it; at a free mail provider only the address is known.
  const k = firmKey(v.email), firmName = "domain" in k ? k.domain : v.email;
  const o = await db.crashOrder.create({ data: {
    // The lines live in the case only, which the purge job wipes 30 days after the still went out (lib/crashFiles.ts).
    firmName, email: v.email, caseSummary: "", filesLink: "", note: `Preview form: confirmed a law firm in ${servedSentence("or")}`,
    package: "single", credits: 1, previewRequested: true, confirmMinimised: true,
    cases: { create: [{ n: 1, summary: v.summary, filesLink: "" }] },
  } });
  await formNotify(notify, `🎁 Crash Explainer: gratis beeld gevraagd door ${firmName} (${v.email}). Nog geen bestelling, geen bestanden: binnen 24 uur een still mailen; zie het dashboard.`);
  return { ok: true, id: o.id, firmName, email: v.email };
}

/** The short form, one text for the home page and /demo. */
export function previewForm(): string {
  return `<form class="order" method="post" action="/crash-explainer/preview" data-preview-form>
      <label>Work e-mail <input type="email" name="email" required maxlength="200" autocomplete="email"></label>
      <label>What happened? <span class="hint">A few lines: vehicles, directions, signals, speeds. Please do not send names or case files yet, and nothing about injuries; "Vehicle 1" and "Driver A" are enough.</span>
        <textarea name="caseSummary" required minlength="30" maxlength="2000" style="min-height:110px"></textarea></label>
      <div class="hp" aria-hidden="true"><label>Leave this empty <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
      <label class="check"><input type="checkbox" name="confirmPreview" required> <span>I work for a law firm in ${esc(servedSentence("or"))}, and I left out names, medical details and other personal data.</span></label>
      <button class="btn" type="submit">Send me a free still</button>
      <p class="hint">Free, for your firm's first case. The still is an illustration of the facts you give us, not an expert reconstruction. How we handle your details: <a href="/crash-explainer/privacy#preview" target="_blank" rel="noopener">Privacy Notice</a>.</p>
    </form>`;
}

// ------------------------------------------------------------------ what the terms say about time and refund (31 Dec)
// The pages said "within 72 hours" and "full refund before the first draft"; the terms also say that the time is a target
// and that half may be kept later. One text in the terms' own meaning, on every page that sells ({{TIME_REFUND}}).
export const TIME_IS_TARGET = `The ${DELIVERY_HOURS} hours are our target, not a fixed deadline. If we are going to be late we tell you, and you may cancel for a full refund.`;
export const REFUND_RULE = "If you cancel before we send the first draft, you get the full amount back; after the first draft we may keep half for the work done.";

export const PREVIEW_REPEAT_ERROR = "The free preview is for a firm's first order, and your firm has ordered before. You can order on our home page: leave \"Send me a free preview first\" unticked to continue to payment.";

type OrderResult =
  | { ok: true; id: string; package: PackageId; credits: number; casesSent: number; addUrl: string | null; payUrl: string | null; preview: boolean }
  | { ok: false; error: string; notServed?: { code: string; name: string }; waitlisted?: boolean; removeToken?: string };

/** Stores an order with its cases and tells Jarne once (an order is time-critical: 72 hours). At most 10 messages a day from the form. */
export async function createOrder(b: Record<string, unknown>, notify: (text: string) => Promise<void>, now = new Date()): Promise<OrderResult> {
  const s = await loadSettings();
  const v = validateOrder(b, s);
  if (!v.ok) {
    if (!v.notServed) return v;
    const w = await joinWaitlist({ email: b.notifyEmail, consent: b.notifyConsent, country: v.notServed.code, trap: b.fax, now });
    return { ...v, waitlisted: w.ok, removeToken: w.ok ? w.token : undefined };
  }
  const since = new Date(now.getTime() - 24 * 3600_000);
  if ((await db.crashOrder.count({ where: { createdAt: { gte: since } } })) >= 50) return { ok: false, error: "We cannot take more orders today. Please e-mail us instead." };
  const o = v.order;
  // The free preview only for a firm's first order (Jarne, 16 Dec), on the server.
  if (o.wantPreview && (await isRepeatFirm(o.email))) return { ok: false, error: PREVIEW_REPEAT_ERROR };
  const { randomBytes } = await import("node:crypto");
  const addToken = o.credits > 1 ? randomBytes(24).toString("base64url") : null;
  const created = await db.crashOrder.create({ data: {
    firmName: o.firmName, email: o.email, caseSummary: o.caseSummary, filesLink: o.filesLink, note: `Country: ${o.country}`, country: o.country,
    package: o.package, credits: o.credits, addToken, creditsExpireAt: addMonths(now, CREDIT_MONTHS),
    confirmAuthorised: true, confirmMinimised: true, confirmTerms: true, termsVersion: o.termsVersion, termsAcceptedAt: now,
    previewRequested: o.wantPreview,
    cases: { create: o.cases.map((c, i) => ({ n: i + 1, summary: c.summary, filesLink: c.filesLink })) },
  } });
  const pkg = packageById(s, o.package)!;
  const pay = o.wantPreview ? null : payUrl(paymentLinkOf(s, o.package), created.id, o.email);
  const next = o.wantPreview ? "Vraagt een gratis preview (eerste bestelling): stuur binnen 24 uur een still met de betaallink."
    : pay ? "Doorgestuurd naar de Stripe-betaallink; zet de bestelling op Betaald zodra de betaling in Stripe staat."
    : `Nog geen betaallink voor ${pkg.name}: stuur er zelf een binnen 1 werkdag.`;
  await formNotify(notify, `🚗 Crash Explainer: nieuwe bestelling van ${o.firmName} (${o.email}), ${pkg.name}, ${o.cases.length} van ${o.credits} zaak/zaken nu. ${next} 72 uur na betaling; zie het dashboard.`);
  return { ok: true, id: created.id, package: o.package, credits: o.credits, casesSent: o.cases.length, addUrl: addToken ? addCaseUrl(addToken) : null, payUrl: pay, preview: o.wantPreview };
}

/** The order behind an "add a case" link, with its credits; null for an unknown token. */
export async function orderByToken(token: string, now = new Date()) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const o = await db.crashOrder.findUnique({ where: { addToken: token }, include: { cases: { orderBy: { n: "asc" }, select: { n: true, status: true, createdAt: true } } } });
  return o ? { order: o, credits: credits(o, o.cases, now) } : null;
}

/** Adds cases to a pack through its private link: same case rules, the three confirmations again, the country gate
 *  again (a country can close), never more than the credits left, never after 6 months or on a cancelled order. */
export async function addCases(token: string, b: Record<string, unknown>, notify: (text: string) => Promise<void>, now = new Date()): Promise<{ ok: true; added: number; left: number } | { ok: false; error: string; status?: number }> {
  const found = await orderByToken(token, now);
  if (!found) return { ok: false, error: "This link is not valid.", status: 404 };
  const { order, credits: cr } = found;
  if (str(b.website)) return { ok: false, error: "Please leave the last field empty." };
  if (order.status === "cancelled") return { ok: false, error: "This order was cancelled; no cases can be added." };
  if (cr.expired) return { ok: false, error: `The cases of this pack could be sent until ${order.creditsExpireAt?.toISOString().slice(0, 10)}. Please place a new order.` };
  if (cr.left < 1) return { ok: false, error: "All cases of this pack have been sent." };
  const gate = countryGate(String(order.country ?? "").toUpperCase());
  if (gate) return { ok: false, error: gate.error };
  const c = readCases(b, cr.left);
  if (!c.ok) return c;
  const missing = confirmations(b);
  if (missing) return { ok: false, error: missing };
  // Numbered after the highest case so far; a race on the same number fails on the unique index instead of overbooking.
  const added = await db.$transaction(async (tx) => {
    const fresh = await tx.crashCase.findMany({ where: { orderId: order.id }, select: { n: true, status: true } });
    const left = credits(order, fresh, now).left;
    if (c.cases.length > left) return -1;
    let n = Math.max(0, ...fresh.map((x) => x.n));
    for (const x of c.cases) await tx.crashCase.create({ data: { orderId: order.id, n: ++n, summary: x.summary, filesLink: x.filesLink } });
    await tx.crashOrder.update({ where: { id: order.id }, data: { termsVersion: TERMS_VERSION, termsAcceptedAt: now } });
    return c.cases.length;
  });
  if (added < 0) return { ok: false, error: "All cases of this pack have been sent." };
  await formNotify(notify, `🚗 Crash Explainer: ${order.firmName} stuurde ${added} nieuwe zaak/zaken uit hun (betaalde) pakket. Klik Aanvaard: 72 uur vanaf dan; zie het dashboard.`);
  return { ok: true, added, left: cr.left - added };
}

// ------------------------------------------------------------------ waitlist ("notify me when you open in my country")
export const WAITLIST_CONSENT = "Yes, e-mail me once when Crash Explainer starts serving firms in my country. I can remove my address at any time.";

/** (22 Dec, audit: bot sign-ups) At most this many new waitlist addresses an hour, from everyone together. */
export const WAITLIST_PER_HOUR = 3;
const levenshtein = (a: string, b: string) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
};
/** An address at our own domain or one that looks like it (crashexpiainer.com, crash-explainer.co, search-crashexplainer.com): bots, never a firm. */
export function lookAlikeOfOurs(email: string): boolean {
  const host = email.split("@")[1] ?? "";
  return host.split(".").some((label) => { const l = label.replace(/[-_]/g, ""); return l.includes("crashexplainer") || levenshtein(l, "crashexplainer") <= 2; });
}

/**
 * Stores an address only with the box ticked (explicit consent), one row per address and country; deletable by token.
 * 22 Dec (audit): never with the waitlist honeypot filled (`trap`), never an address at a look-alike of our own domain,
 * and at most WAITLIST_PER_HOUR new addresses an hour.
 */
export async function joinWaitlist(b: { email: unknown; consent: unknown; country: string; trap?: unknown; now?: Date }): Promise<{ ok: true; token: string } | { ok: false }> {
  const email = str(b.email, 200).toLowerCase();
  if (!email || !EMAIL.test(email) || !ticked(b.consent)) return { ok: false };
  if (str(b.trap) || lookAlikeOfOurs(email)) return { ok: false };
  const now = b.now ?? new Date();
  if ((await db.crashWaitlist.count({ where: { createdAt: { gte: new Date(now.getTime() - 3600_000) } } })) >= WAITLIST_PER_HOUR) return { ok: false };
  const country = b.country.toUpperCase().slice(0, 8);
  const { randomBytes } = await import("node:crypto");
  const row = await db.crashWaitlist.upsert({
    where: { email_country: { email, country } },
    create: { email, country, consentText: WAITLIST_CONSENT, token: randomBytes(18).toString("base64url") },
    update: {},
  });
  return { ok: true, token: row.token };
}

export async function leaveWaitlist(o: { token?: string; id?: string }): Promise<boolean> {
  if (o.token) return (await db.crashWaitlist.deleteMany({ where: { token: o.token } })).count > 0;
  if (o.id) return (await db.crashWaitlist.deleteMany({ where: { id: o.id } })).count > 0;
  return false;
}

/** Sets an order's status. Delivered or cancelled also closes its open cases, which starts their 30-day file clock
 *  (lib/crashFiles.ts); accepted on a single order accepts its case. */
export async function setOrderStatus(id: string, status: string, now = new Date()): Promise<boolean> {
  const closing = status === "delivered" || status === "cancelled";
  const r = await db.crashOrder.updateMany({ where: { id }, data: { status, closedAt: closing ? now : null } });
  if (!r.count) return false;
  const order = await db.crashOrder.findUniqueOrThrow({ where: { id }, select: { credits: true } });
  const open = await db.crashCase.findMany({ where: { orderId: id, closedAt: null }, select: { id: true } });
  if (closing || (status === "accepted" && order.credits === 1)) for (const c of open) await setCaseStatus(c.id, status, now);
  return true;
}

/** Marks an order paid or not (the dashboard's "Betaald", by hand until a Stripe webhook exists). */
export async function setOrderPaid(id: string, paid: boolean, now = new Date()): Promise<boolean> {
  return (await db.crashOrder.updateMany({ where: { id }, data: { paidAt: paid ? now : null } })).count > 0;
}

export const CASE_STATUSES = ["new", "accepted", "delivered", "cancelled"] as const;
/** One case: accepted = paid and work started (its 72 hours start), delivered/cancelled close it (files purged 30 days on). */
export async function setCaseStatus(id: string, status: string, now = new Date()): Promise<boolean> {
  if (!(CASE_STATUSES as readonly string[]).includes(status)) return false;
  const c = await db.crashCase.findUnique({ where: { id } });
  if (!c) return false;
  const closing = status === "delivered" || status === "cancelled";
  await db.crashCase.update({ where: { id }, data: {
    status,
    acceptedAt: status === "new" ? null : status === "accepted" ? now : c.acceptedAt,
    deliveredAt: status === "delivered" ? now : null,
    closedAt: closing ? (c.closedAt ?? now) : null,
  } });
  return true;
}
export const caseDueAt = (c: { acceptedAt: Date | null }) => (c.acceptedAt ? new Date(c.acceptedAt.getTime() + DELIVERY_HOURS * 3600_000) : null);

// ------------------------------------------------------------------ the offer page
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** The form's country list: served countries first, then the ones we do not serve yet (all from the table). */
export function countryOptions(): string {
  const served = servedCountries();
  const others = Object.values(COUNTRIES).filter((c) => !served.some((x) => x.code === c.code)).sort((a, b) => a.name.localeCompare(b.name));
  const opt = (c: { code: string; name: string }, servedFlag: boolean) => `<option value="${esc(c.code)}" data-served="${servedFlag ? "1" : "0"}">${esc(c.name)}</option>`;
  return [
    `<option value="" selected disabled>Choose a country</option>`,
    `<optgroup label="We serve">${served.map((c) => opt(c, true)).join("")}</optgroup>`,
    `<optgroup label="Not yet">${others.map((c) => opt(c, false)).join("")}<option value="ZZ" data-served="0">Another country</option></optgroup>`,
  ].join("");
}

/** Fills the offer page. `assets` is the versioned base of the site v2 files (lib/crashSite.ts), for {{ASSETS}}. */
/** The three pricing cards (Jarne, 15 Dec), from the settings. "Order now" always goes to the form with that package
 *  chosen (?package= works without the page's script); the form then leads to payment (Jarne, 16 Dec: pay first). */
const REFUND_POINT = "Full refund until we send the first draft; after it we may keep half";
export function packageCards(s: CrashSettings, base = ""): string {
  const single = s.packages[0];
  return s.packages.map((p) => {
    const per = Math.round(p.priceUsdCents / p.cases);
    const save = single.priceUsdCents * p.cases - p.priceUsdCents;
    // The firm needs the form (case facts, files link, the three confirmations) before it pays, so every card goes there.
    const href = `${base}?package=${p.id}#order`;
    const points = p.cases === 1
      ? ["One animation of one crash", `First draft within ${DELIVERY_HOURS} hours of payment`, "One round of fact corrections", REFUND_POINT]
      : [`${p.cases} animations, one per crash`, `Send the cases together or one by one within ${CREDIT_MONTHS} months`, `Each draft within ${DELIVERY_HOURS} hours of payment, or of a later case reaching us`, "One round of fact corrections per case", `${REFUND_POINT}, per case`];
    return `<article class="pack" data-package="${p.id}">
        <h3 class="pack-name">${esc(p.name)}</h3>
        <p class="pack-price">${esc(usd(p.priceUsdCents))}</p>
        <p class="pack-per">${p.cases === 1 ? "for one animation" : `${esc(usd(per))} per case`}</p>
        ${save > 0 ? `<p class="pack-save">${esc(usd(save))} less than ${p.cases} single cases</p>` : ""}
        <ul>${points.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
        <a class="btn${p.cases === 1 ? " btn-line" : ""}" href="${esc(href)}" data-pick="${p.id}" data-form="1">Order now</a>
      </article>`;
  }).join("\n      ");
}

/** The form's package choice; `chosen` comes from ?package= (unknown = the single case). */
export function packageOptions(s: CrashSettings, chosen?: unknown): string {
  const pick = packageById(s, chosen)?.id ?? "single";
  return s.packages.map((p) => `<label class="pick"><input type="radio" name="package" value="${p.id}" data-cases="${p.cases}"${p.id === pick ? " checked" : ""}> <span><strong>${esc(p.name)}</strong> ${esc(usd(p.priceUsdCents))}</span></label>`).join("");
}

/** The demo films: each with its poster (a crisp frame with a title band, made by productions/crash-explainer/posters.py)
 *  and a play button over it, so nothing shows a black box before play (Jarne, 16 Dec). */
export function demoFigures(s: CrashSettings, assets = ""): string {
  if (!s.demos.length) return `<p class="muted">Demo videos are being uploaded.</p>`;
  return s.demos.map((d) => `<figure class="demo"><div class="demo-media"><video controls preload="metadata" playsinline poster="${esc(`${assets}/media/${posterOf(d)}`)}" src="${esc(d.url)}" aria-label="${esc(d.title)}"></video><button class="demo-play" type="button" tabindex="-1" aria-hidden="true" aria-label="${esc(`Play ${d.title}`)}"></button></div><figcaption>${esc(d.title)}</figcaption></figure>`).join("\n");
}

/** The home page's title (proposal mkt-crash-explainer~71a3d9cb, Jarne approved 16 Dec): 48 characters, so Google
 *  does not cut it off (the old one was 67). offer.html carries the same text in its <title>. */
export const HOME_TITLE = "Illustrative Crash Animations for Injury Lawyers";

/** Canonical address, share tags and structured data for the sales page (15 Dec SEO check). */
export function seoHead(s: CrashSettings): string {
  const url = `${crashSiteUrl()}/`;
  const ld = {
    "@context": "https://schema.org",
    "@type": "ProfessionalService",
    name: "Crash Explainer",
    url,
    description: "Illustrative 2D/3D animations of traffic crashes for personal-injury law firms, built only from the firm's case facts.",
    areaServed: ["US", "GB", "IE", "CA"],
    ...(s.postalAddress ? { address: s.postalAddress } : {}),
    makesOffer: s.packages.map((p) => ({ "@type": "Offer", name: p.name, price: (p.priceUsdCents / 100).toFixed(2), priceCurrency: "USD", url: `${url}#order` })),
  };
  // "<" is escaped so no text can close the script tag.
  const json = JSON.stringify(ld).replace(/</g, "\\u003c");
  return [
    `<link rel="canonical" href="${esc(url)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:title" content="${esc(HOME_TITLE)}">`,
    `<meta property="og:description" content="Clear 2D/3D crash animations for personal-injury firms, built only from your case facts.">`,
    `<script type="application/ld+json">${json}</script>`,
  ].join("\n");
}

/** `root`: "" on crashexplainer.com (the page is at /), "/crash-explainer" when served under that path on another host,
 *  so the page's own links (to the guide page) stay on the host it was opened on. */
export function renderOfferPage(template: string, s: CrashSettings, o: { assets?: string; package?: unknown; root?: string; productFailure?: boolean } = {}): string {
  const demos = demoFigures(s, o.assets ?? "");
  // Product failure exhibits (Jarne, 22 Dec: live): a footer link only while that page is switched on.
  const pfLink = o.productFailure ? ` · <a href="${esc(`${o.root ?? ""}/product-failure-exhibits`)}">Product failure exhibits</a>` : "";
  return template
    .replaceAll("{{PF_LINK}}", pfLink)
    .replaceAll("{{PREVIEW_FORM}}", previewForm())
    .replaceAll("{{GUIDE_URL}}", esc(`${o.root ?? ""}${GUIDE_PATH}`))
    .replaceAll("{{PROCESS_URL}}", esc(`${o.root ?? ""}${PROCESS_PATH}`))
    .replaceAll("{{TRUCK_URL}}", esc(`${o.root ?? ""}${TRUCK_PATH}`))
    .replaceAll("{{MOTO_LINK}}", motoLink(s, o.root))
    .replaceAll("{{PRICE}}", esc(usd(s.packages[0].priceUsdCents)))
    .replaceAll("{{PACK_FROM}}", esc(usd(Math.min(...s.packages.map((p) => Math.round(p.priceUsdCents / p.cases))))))
    .replaceAll("{{PACKAGES}}", packageCards(s))
    .replaceAll("{{PACKAGE_OPTIONS}}", packageOptions(s, o.package))
    .replaceAll("{{CREDIT_MONTHS}}", String(CREDIT_MONTHS))
    .replaceAll("{{DEMOS}}", demos)
    .replaceAll("{{TIME_REFUND}}", esc(`${TIME_IS_TARGET} ${REFUND_RULE}`))
    .replaceAll("{{TIME_IS_TARGET}}", esc(TIME_IS_TARGET))
    .replaceAll("{{DELIVERY_HOURS}}", String(DELIVERY_HOURS))
    .replaceAll("{{PAY}}", s.paymentLinkSingle ? esc(s.paymentLinkSingle) : "#order")
    .replaceAll("{{SERVED}}", esc(servedSentence()))
    .replaceAll("{{COUNTRY_OPTIONS}}", countryOptions())
    .replaceAll("{{WAITLIST_CONSENT}}", esc(WAITLIST_CONSENT))
    .replaceAll("{{ADDRESS}}", esc(s.postalAddress || "Business address to follow"))
    .replaceAll("{{SEO_HEAD}}", seoHead(s))
    .replaceAll("{{ASSETS}}", esc(o.assets ?? ""));
}

// ------------------------------------------------------------------ the demo page (29 Dec)
/** Where the first mail lands: the left-turn demo playing at once, price and term, and a preview request. */
export const DEMO_PATH = "/demo";
/** The film's title card fills its first 3 seconds; the page starts where the cars move ("Play with sound" shows it all). */
const DEMO_START = 3;
/** Fills the demo page (`kind`: the truck or motorcycle one); null when that demo is not in the settings. The form is the short preview
 *  request (previewForm): a work e-mail and a few lines. */
export function renderDemoPage(template: string, s: CrashSettings, o: { assets?: string; root?: string; kind?: "truck" | "motorcycle" } = {}): string | null {
  const k = DEMOS[o.kind ?? "base"], d = s.demos.find((x) => k.title.test(x.title));
  if (!d) return null;
  // Our own storage is served on this host too: no second host for the visitor's browser.
  const film = d.url.replace(/^https:\/\/[^/]+(?=\/files\/videos\/)/, "");
  return template
    .replaceAll("{{SECONDS}}", String(k.seconds))
    .replaceAll("{{WHAT}}", esc(k.what))
    .replaceAll("{{PREVIEW_FORM}}", previewForm())
    .replaceAll("{{HOME}}", esc(o.root || "/"))
    .replaceAll("{{FILM}}", esc(`${film}#t=${DEMO_START}`))
    .replaceAll("{{POSTER}}", esc(`${o.assets ?? ""}/media/${posterOf(d)}`))
    .replaceAll("{{PRICE}}", esc(usd(s.packages[0].priceUsdCents)))
    .replaceAll("{{TIME_REFUND}}", esc(`${TIME_IS_TARGET} ${REFUND_RULE}`))
    .replaceAll("{{TIME_IS_TARGET}}", esc(TIME_IS_TARGET))
    .replaceAll("{{DELIVERY_HOURS}}", String(DELIVERY_HOURS))
    .replaceAll("{{ADDRESS}}", esc(s.postalAddress || "Business address to follow"))
    .replaceAll("{{ASSETS}}", esc(o.assets ?? ""));
}

// ------------------------------------------------------------------ the demonstrative evidence page
// Proposal mkt-crash-explainer~74704c8f (Jarne approved 16 Dec): a real guide for US injury firms on using an
// illustrative crash animation at trial, then our offer. General information only (no legal advice), the rules as they
// read (FRE 107, effective 1 Dec 2024, checked against the rule text), the prices and demos of the offer page, no
// invented results. Template: src/crashExplainer/demonstrative.html.
export const GUIDE_PATH = "/demonstrative-evidence-accident-animation";
export const GUIDE_TITLE = "Car Accident Animation as Demonstrative Evidence";
const GUIDE_NAME = "Demonstrative evidence: accident animations for trial";

/** The page's questions: the visible FAQ and its FAQPage data come from this one list. */
export function guideFaq(s: CrashSettings): { q: string; a: string }[] {
  const single = usd(s.packages[0].priceUsdCents);
  const packs = s.packages.slice(1).map((p) => `${usd(p.priceUsdCents)} for ${p.cases}`).join(" and ");
  return [
    { q: "Is an accident animation demonstrative evidence or an illustrative aid?",
      a: "It depends on how it is offered. Under Federal Rule of Evidence 107 (in force since December 1, 2024), an animation used only to help the jury understand a witness's testimony or a party's argument is an illustrative aid and is not itself evidence. An animation offered to prove how the crash happened is substantive evidence and must meet the ordinary rules of evidence. State courts have their own rules, so check the rules where your case is pending." },
    { q: "Will the court allow my animation?",
      a: "That is for the judge, and nobody can promise it. What helps is an animation that fairly shows the facts a witness or your expert will testify to, clearly labeled as an illustration, with nothing added. That is how we make ours; the foundation in court is laid by your witness or expert, not by us." },
    { q: "Can you calculate the speeds or decide who was at fault?",
      a: "No. We show the speeds, positions and signal states you give us, for example from the police report, the vehicle's event data recorder or your reconstruction expert. If a number is missing, we ask you; we never invent one." },
    { q: "Do you testify about the animation?",
      a: "No. We are a visual production service, not an accident reconstruction firm. The person whose account the animation shows, or your own expert, explains it in court." },
    { q: "Can I use it before trial?",
      a: "Yes. Firms use illustrative animations in demand packages, settlement talks and mediation, and to explain a crash to their own client. The same video can later be offered at trial if the court allows it." },
    { q: "What does it cost and how fast is it?",
      a: `${single} for one animation of one crash${packs ? `, or a pack (${packs} cases)` : ""}. You get the first draft within ${DELIVERY_HOURS} hours of payment, with one round of fact corrections included. ${TIME_IS_TARGET}` },
  ];
}

/** Canonical address, share tags and structured data of the guide page: breadcrumbs, the service with the offer
 *  page's own prices, and the FAQ that is visible on the page. */
export function guideSeoHead(s: CrashSettings): string {
  const home = `${crashSiteUrl()}/`;
  const url = `${crashSiteUrl()}${GUIDE_PATH}`;
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Crash Explainer", item: home },
        { "@type": "ListItem", position: 2, name: "Demonstrative evidence", item: url },
      ] },
      { "@type": "Service", name: "Illustrative accident animation for personal-injury firms", serviceType: "Illustrative crash animation", url,
        description: "Illustrative 2D/3D animations of traffic crashes for personal-injury law firms, built only from the firm's case facts and labeled as illustrations.",
        provider: { "@type": "Organization", name: "Crash Explainer", url: home }, areaServed: ["US", "GB", "IE", "CA"],
        offers: s.packages.map((p) => ({ "@type": "Offer", name: p.name, price: (p.priceUsdCents / 100).toFixed(2), priceCurrency: "USD", url: `${home}?package=${p.id}#order` })) },
      { "@type": "FAQPage", mainEntity: guideFaq(s).map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    ],
  };
  const json = JSON.stringify(ld).replace(/</g, "\\u003c");
  return [
    `<link rel="canonical" href="${esc(url)}">`,
    `<meta property="og:type" content="article">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:title" content="${esc(GUIDE_NAME)}">`,
    `<meta property="og:description" content="How injury firms use an illustrative crash animation at trial, and how Crash Explainer makes one from your file.">`,
    `<script type="application/ld+json">${json}</script>`,
  ].join("\n");
}

/** Fills the guide page. `root` as for renderOfferPage: the order links go to that host's home page form. */
export function renderGuidePage(template: string, s: CrashSettings, o: { assets?: string; root?: string } = {}): string {
  const home = o.root || "/";
  const faq = guideFaq(s).map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n      ");
  return template
    .replaceAll("{{TITLE}}", esc(GUIDE_TITLE))
    .replaceAll("{{H1}}", esc(GUIDE_NAME))
    .replaceAll("{{HOME}}", esc(home))
    .replaceAll("{{PROCESS_URL}}", esc(`${o.root ?? ""}${PROCESS_PATH}`))
    .replaceAll("{{TRUCK_URL}}", esc(`${o.root ?? ""}${TRUCK_PATH}`))
    .replaceAll("{{MOTO_LINK}}", motoLink(s, o.root))
    .replaceAll("{{PRICE}}", esc(usd(s.packages[0].priceUsdCents)))
    .replaceAll("{{PACK_FROM}}", esc(usd(Math.min(...s.packages.map((p) => Math.round(p.priceUsdCents / p.cases))))))
    .replaceAll("{{PACKAGES}}", packageCards(s, home))
    .replaceAll("{{CREDIT_MONTHS}}", String(CREDIT_MONTHS))
    .replaceAll("{{DEMOS}}", demoFigures(s, o.assets ?? ""))
    .replaceAll("{{TIME_REFUND}}", esc(`${TIME_IS_TARGET} ${REFUND_RULE}`))
    .replaceAll("{{TIME_IS_TARGET}}", esc(TIME_IS_TARGET))
    .replaceAll("{{DELIVERY_HOURS}}", String(DELIVERY_HOURS))
    .replaceAll("{{SERVED}}", esc(servedSentence()))
    .replaceAll("{{ADDRESS}}", esc(s.postalAddress || "Business address to follow"))
    .replaceAll("{{FAQ}}", faq)
    .replaceAll("{{SEO_HEAD}}", guideSeoHead(s))
    .replaceAll("{{ASSETS}}", esc(o.assets ?? ""));
}

// ------------------------------------------------------------------ the how-it-works page
// Proposal mkt-crash-explainer~cf17b8cf (Jarne approved 21 Dec): the process on its own page, for the search "accident
// recreation video for attorneys". It says only what the offer page and the terms already say (what the firm sends,
// what we build, what the video shows and does not, 72 hours, the prices from the settings); no statistics, results or
// promises about court. Template: src/crashExplainer/how-it-works.html.
export const PROCESS_PATH = "/how-it-works";
export const PROCESS_TITLE = "Accident Recreation Video for Attorneys: How It Works";
const PROCESS_NAME = "How an illustrative crash animation is made";

/** The page's questions: the visible FAQ and its FAQPage data come from this one list (none repeats the guide's). */
export function processFaq(s: CrashSettings): { q: string; a: string }[] {
  const single = usd(s.packages[0].priceUsdCents);
  const packs = s.packages.slice(1).map((p) => `${usd(p.priceUsdCents)} for ${p.cases}`).join(" and ");
  return [
    { q: "Is an accident recreation video the same as an accident reconstruction?",
      a: "No. A reconstruction is an expert's analysis of the physical evidence, with calculated speeds and an opinion the expert can give in court. Our video is an illustration of the facts your firm supplies, labeled \"Illustrative animation - not to scale\". We do not calculate speeds, decide who was at fault or testify." },
    { q: "What do you need from my firm to start?",
      a: "A short summary of what happened and a secure share link with only what the animation needs: the police report, the crash diagram if there is one, photos, and the speeds, positions and signal states you want shown. Please leave out medical records and client names." },
    { q: "How long does it take?",
      a: `We aim to send the first draft within ${DELIVERY_HOURS} hours of payment. If we have to ask you about a fact, the time runs from your answer. If we are going to be late we tell you, and you may cancel for a full refund.` },
    { q: "What if something in the draft is wrong?",
      a: "Tell us what to correct. One round of fact corrections is included; later changes are quoted before we make them." },
    { q: "Can I see something from my own case before I pay?",
      a: "Yes, for your firm's first case. Send your work e-mail and a few lines about the crash through the free preview form on our home page: within 24 hours we e-mail you a still made from them. No case files needed, and nothing to pay." },
    { q: "What happens to the files we share?",
      a: "They stay in your own share link. If we must copy them to work on them, they are stored encrypted, seen only by the person making your animation, never sent to an AI model or used for training, and deleted 30 days after delivery, or sooner if you ask." },
    { q: "How much does one animation cost?",
      a: `${single} for one animation of one crash with up to three vehicles${packs ? `, or a pack (${packs} cases)` : ""}. You pay by card when you order.` },
  ];
}

/** Canonical address, share tags and structured data of the process page, in the guide page's shape: breadcrumbs, the
 *  service with the offer page's own prices, and the FAQ that is visible on the page. */
export function processSeoHead(s: CrashSettings): string {
  const home = `${crashSiteUrl()}/`;
  const url = `${crashSiteUrl()}${PROCESS_PATH}`;
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Crash Explainer", item: home },
        { "@type": "ListItem", position: 2, name: "How it works", item: url },
      ] },
      { "@type": "Service", name: "Illustrative accident animation for personal-injury firms", serviceType: "Illustrative crash animation", url,
        description: "How Crash Explainer makes an illustrative 2D/3D animation of a traffic crash for a personal-injury law firm, built only from the firm's case facts and labeled as an illustration.",
        provider: { "@type": "Organization", name: "Crash Explainer", url: home }, areaServed: ["US", "GB", "IE", "CA"],
        offers: s.packages.map((p) => ({ "@type": "Offer", name: p.name, price: (p.priceUsdCents / 100).toFixed(2), priceCurrency: "USD", url: `${home}?package=${p.id}#order` })) },
      { "@type": "FAQPage", mainEntity: processFaq(s).map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    ],
  };
  const json = JSON.stringify(ld).replace(/</g, "\\u003c");
  return [
    `<link rel="canonical" href="${esc(url)}">`,
    `<meta property="og:type" content="article">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:title" content="${esc(PROCESS_NAME)}">`,
    `<meta property="og:description" content="What your firm sends, what we build, what the video shows and what it does not, and when you get it.">`,
    `<script type="application/ld+json">${json}</script>`,
  ].join("\n");
}

/** Fills the process page. `root` as for renderOfferPage: the order links go to that host's home page form. */
export function renderProcessPage(template: string, s: CrashSettings, o: { assets?: string; root?: string } = {}): string {
  const home = o.root || "/";
  const faq = processFaq(s).map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n      ");
  return template
    .replaceAll("{{TITLE}}", esc(PROCESS_TITLE))
    .replaceAll("{{H1}}", esc(PROCESS_NAME))
    .replaceAll("{{HOME}}", esc(home))
    .replaceAll("{{TRUCK_URL}}", esc(`${o.root ?? ""}${TRUCK_PATH}`))
    .replaceAll("{{MOTO_LINK}}", motoLink(s, o.root))
    .replaceAll("{{GUIDE_URL}}", esc(`${o.root ?? ""}${GUIDE_PATH}`))
    .replaceAll("{{PRICE}}", esc(usd(s.packages[0].priceUsdCents)))
    .replaceAll("{{PACK_FROM}}", esc(usd(Math.min(...s.packages.map((p) => Math.round(p.priceUsdCents / p.cases))))))
    .replaceAll("{{PACKAGES}}", packageCards(s, home))
    .replaceAll("{{CREDIT_MONTHS}}", String(CREDIT_MONTHS))
    .replaceAll("{{DEMOS}}", demoFigures(s, o.assets ?? ""))
    .replaceAll("{{TIME_REFUND}}", esc(`${TIME_IS_TARGET} ${REFUND_RULE}`))
    .replaceAll("{{TIME_IS_TARGET}}", esc(TIME_IS_TARGET))
    .replaceAll("{{DELIVERY_HOURS}}", String(DELIVERY_HOURS))
    .replaceAll("{{SERVED}}", esc(servedSentence()))
    .replaceAll("{{ADDRESS}}", esc(s.postalAddress || "Business address to follow"))
    .replaceAll("{{FAQ}}", faq)
    .replaceAll("{{SEO_HEAD}}", processSeoHead(s))
    .replaceAll("{{ASSETS}}", esc(o.assets ?? ""));
}

// ------------------------------------------------------------------ the truck page
// Proposal mkt-crash-explainer~68d1cebe (30 Dec): the search "truck accident animation". It went up together with the
// first truck demo (productions/crash-explainer, truck_turn): we never offer what we cannot show. No statistics, no
// rules about trucking, no promises about court. Template: src/crashExplainer/truck-accident-animation.html.
export const TRUCK_PATH = "/truck-accident-animation";
export const TRUCK_TITLE = "Truck Accident Animation for Injury Lawyers · Crash Explainer";
const TRUCK_NAME = "Truck accident animation for personal injury lawyers";

/** The page's own questions (none repeats the guide's or the process page's). */
export function truckFaq(s: CrashSettings): { q: string; a: string }[] {
  return [
    { q: "Can you show how the trailer moved, not only the tractor?",
      a: "Yes. The trailer is drawn as its own part, joined to the tractor, so it follows on its own path through a turn. We use the trailer length and the positions you give us. It stays an illustration and is not to scale." },
    { q: "Is a truck animation more expensive than a car crash?",
      a: `No. One crash with up to three vehicles costs ${usd(s.packages[0].priceUsdCents)}, whatever the vehicles are.` },
    { q: "We have data from the truck. Can you use it?",
      a: "Yes, if you give us the numbers you want shown, for example speed and braking in the last seconds. We do not read out, check or interpret a truck's data; that is work for your reconstruction expert." },
    { q: "What if we do not know the truck's speed yet?",
      a: "Tell us. We ask before we show a number, and never invent one. The animation can also show the sequence and the positions without a speed." },
  ];
}

// The motorcycle page (proposal mkt-crash-explainer~97eec1e9, 2 Jan), up together with the first motorcycle demo. It never
// says or shows what happens to a rider.
export const MOTO_PATH = "/motorcycle-accident-animation";
export const MOTO_TITLE = "Motorcycle Accident Animation for Lawyers · Crash Explainer";

export function motoFaq(s: CrashSettings): { q: string; a: string }[] {
  return [
    { q: "Do you show what happens to the rider?",
      a: "No. The sequence can stop at the moment of contact, as in our demo, or show where the vehicles came to rest. We do not draw injuries or the rider's movement after the contact." },
    { q: "Can the animation show that another vehicle was in the way?",
      a: "Yes. A parked car, a waiting van or a building can be placed where your photos or diagram show it. We show where everything stood; what a driver could or could not see is for your witnesses and experts." },
    { q: "Does a motorcycle case cost more than a car crash?",
      a: `No. One crash with up to three vehicles costs ${usd(s.packages[0].priceUsdCents)}, whatever the vehicles are.` },
    { q: "The two sides disagree about the motorcycle's speed. What do you show?",
      a: "The speed you give us, or none. We never invent or calculate one. If the speed is disputed, the animation can show the order of events and the positions without a number." },
  ];
}

interface CaseType { path: string; title: string; name: string; crumb: string; service: string; about: string; share: string; demo: RegExp; faq: (s: CrashSettings) => { q: string; a: string }[] }
const TRUCK_CASE: CaseType = { path: TRUCK_PATH, title: TRUCK_TITLE, name: TRUCK_NAME, crumb: "Truck accident animation", service: "Illustrative truck accident animation for personal-injury firms",
  about: "truck crashes", share: "What a truck crash animation can show, what we need from your file, and a demo with a tractor-trailer.", demo: /truck/i, faq: truckFaq };
const MOTO_CASE: CaseType = { path: MOTO_PATH, title: MOTO_TITLE, name: "Motorcycle accident animation for personal injury lawyers", crumb: "Motorcycle accident animation", service: "Illustrative motorcycle accident animation for personal-injury firms",
  about: "motorcycle crashes", share: "What a motorcycle crash animation can show, what we need from your file, and a demo of a left turn across a motorcycle.", demo: /motorcycle/i, faq: motoFaq };

/** Canonical address, share tags and structured data, in the shape of the other two pages. */
function caseSeoHead(s: CrashSettings, c: CaseType): string {
  const home = `${crashSiteUrl()}/`, url = `${crashSiteUrl()}${c.path}`;
  const ld = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Crash Explainer", item: home },
        { "@type": "ListItem", position: 2, name: c.crumb, item: url },
      ] },
      { "@type": "Service", name: c.service, serviceType: "Illustrative crash animation", url,
        description: `Illustrative 2D/3D animations of ${c.about} for personal-injury law firms, built only from the firm's case facts and labeled as illustrations.`,
        provider: { "@type": "Organization", name: "Crash Explainer", url: home }, areaServed: ["US", "GB", "IE", "CA"],
        offers: s.packages.map((p) => ({ "@type": "Offer", name: p.name, price: (p.priceUsdCents / 100).toFixed(2), priceCurrency: "USD", url: `${home}?package=${p.id}#order` })) },
      { "@type": "FAQPage", mainEntity: c.faq(s).map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    ],
  };
  return [
    `<link rel="canonical" href="${esc(url)}">`,
    `<meta property="og:type" content="article">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:title" content="${esc(c.name)}">`,
    `<meta property="og:description" content="${esc(c.share)}">`,
    `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`,
  ].join("\n");
}

/** Fills the page of one kind of case; null while there is no demo of it to show. `root` as for renderOfferPage. */
function renderCasePage(template: string, s: CrashSettings, c: CaseType, o: { assets?: string; root?: string }): string | null {
  const demos = s.demos.filter((d) => c.demo.test(d.title));
  if (!demos.length) return null;
  const home = o.root || "/";
  return template
    .replaceAll("{{TITLE}}", esc(c.title))
    .replaceAll("{{H1}}", esc(c.name))
    .replaceAll("{{HOME}}", esc(home))
    .replaceAll("{{PROCESS_URL}}", esc(`${o.root ?? ""}${PROCESS_PATH}`))
    .replaceAll("{{GUIDE_URL}}", esc(`${o.root ?? ""}${GUIDE_PATH}`))
    .replaceAll("{{TRUCK_URL}}", esc(`${o.root ?? ""}${TRUCK_PATH}`))
    .replaceAll("{{MOTO_LINK}}", motoLink(s, o.root))
    .replaceAll("{{PRICE}}", esc(usd(s.packages[0].priceUsdCents)))
    .replaceAll("{{PACK_FROM}}", esc(usd(Math.min(...s.packages.map((p) => Math.round(p.priceUsdCents / p.cases))))))
    .replaceAll("{{PACKAGES}}", packageCards(s, home))
    .replaceAll("{{CREDIT_MONTHS}}", String(CREDIT_MONTHS))
    .replaceAll("{{DEMOS}}", demoFigures({ ...s, demos }, o.assets ?? ""))
    .replaceAll("{{TIME_REFUND}}", esc(`${TIME_IS_TARGET} ${REFUND_RULE}`))
    .replaceAll("{{TIME_IS_TARGET}}", esc(TIME_IS_TARGET))
    .replaceAll("{{DELIVERY_HOURS}}", String(DELIVERY_HOURS))
    .replaceAll("{{SERVED}}", esc(servedSentence()))
    .replaceAll("{{ADDRESS}}", esc(s.postalAddress || "Business address to follow"))
    .replaceAll("{{FAQ}}", c.faq(s).map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join("\n      "))
    .replaceAll("{{SEO_HEAD}}", caseSeoHead(s, c))
    .replaceAll("{{ASSETS}}", esc(o.assets ?? ""));
}
export const renderTruckPage = (template: string, s: CrashSettings, o: { assets?: string; root?: string } = {}) => renderCasePage(template, s, TRUCK_CASE, o);
export const renderMotoPage = (template: string, s: CrashSettings, o: { assets?: string; root?: string } = {}) => renderCasePage(template, s, MOTO_CASE, o);
/** The footer link to the motorcycle page; nothing while there is no motorcycle demo (the page then leads home). */
function motoLink(s: CrashSettings, root = ""): string {
  return s.demos.some((d) => MOTO_CASE.demo.test(d.title)) ? ` · <a href="${esc(`${root}${MOTO_PATH}`)}">Motorcycle accident animation</a>` : "";
}

/** The three documents (terms, confidentiality, privacy): business address and terms version filled in, escaped. */
export function renderLegalPage(template: string, s: CrashSettings): string {
  return template
    .replaceAll("{{ADDRESS}}", esc(s.postalAddress || SITE_ADDRESS_PLACEHOLDER))
    .replaceAll("{{VERSION}}", esc(TERMS_VERSION));
}

// ------------------------------------------------------------------ Jarne's to-do (also on "Mijn to-do")
export interface TodoItem { id: string; title: string; detail?: string; section?: string; doc?: string; link?: string; priority?: "dringend" | "deze-week" | "later"; impact?: number }

/** What only Jarne can do for Crash Explainer, derived from the real state: an item disappears once it is done. */
export async function jarneTodo(): Promise<TodoItem[]> {
  const s = await loadSettings();
  const [mailboxes, inReview, paid] = await Promise.all([db.crashMailbox.count(), db.crashEmail.count({ where: { status: "in_review" } }), db.crashOrder.count({ where: { paidAt: { not: null } } })]);
  const at = { section: "crash", doc: "crash-steps" };
  const items: (TodoItem | false)[] = [
    // Until a first order is paid, nothing proves the Stripe account can take and pay out money (the Brain holds no Stripe
    // key, so it cannot read charges_enabled). First in the list (Jarne, 21 Dec): the mails go out now, a firm that wants
    // to order must be able to pay. Steps with sources: docs/jarne-todo-21dec.md.
    !paid && !s.stripeCheckedAt && { id: "crash-stripe-active", title: "Stripe activeren voor Crash Explainer, zodat een kantoor kan betalen (bedrijfsgegevens, bankrekening, ID; 20 min)", detail: "De 3 betaallinks staan al op de site (live-links, $390 / $990 / $1.450), maar ze nemen pas geld aan als het Stripe-account waarin ze staan geactiveerd is. Eerst nakijken in welk account ze staan: Stripe wil voor elk zelfstandig bedrijf een eigen account, en RoamGem's account verkoopt via Managed Payments (alleen digitale producten). Alle stappen staan in 'Stappen lezen'. Deze regel verdwijnt na de eerste betaalde bestelling.", link: "https://dashboard.stripe.com/account/onboarding", section: "crash", doc: "jarne-week", priority: "dringend" as const, impact: 3 },
    !s.postalAddress && { id: "crash-address", title: "Postadres voor de voet van elke mail (CAN-SPAM) invullen", detail: "Dashboard, Crash Explainer, Instellingen.", priority: "dringend" as const, impact: 3, ...at },
    !mailboxes && { id: "crash-mailboxes", title: "2 verzenddomeinen + 3 mailboxen kopen en instellen (zie STEPS-JARNE.md), dan hier toevoegen", priority: "dringend" as const, impact: 3, ...at },
    ...s.packages.map((p) => !paymentLinkOf(s, p.id) && { id: `crash-pay-${p.id}`, title: `Stripe-betaallink voor ${p.name} (${usd(p.priceUsdCents)}) maken en plakken`, detail: `Het formulier stuurt het kantoor na het bestellen meteen naar deze link (betalen eerst). Zet bij de link "Na betaling" de doorverwijzing naar ${crashSiteUrl()}/crash-explainer/thanks (STEPS-JARNE.md stap 4).`, priority: "dringend" as const, impact: 3, ...at }),
    inReview > 0 && { id: "crash-review", title: `De eerste e-mails nakijken op Telegram of bij Beslissingen (${inReview} wachten)`, priority: "deze-week" as const, impact: 1, ...at },
    !s.demos.length && { id: "crash-demos", title: "Demo's uploaden naar de videoserver (zie het rapport)", priority: "deze-week" as const, impact: 1, ...at },
    !filesKeyStatus().ok && { id: "crash-files-key", title: "CRASH_FILES_KEY aanmaken en op Railway zetten (zonder sleutel bewaart de Brain geen dossierbestanden)", priority: "deze-week" as const, impact: 1, ...at },
  ];
  return items.filter((x): x is TodoItem => !!x);
}

// ------------------------------------------------------------------ the dashboard
export async function crashView() {
  await syncRejected();
  const s = await loadSettings();
  const [byStatus, drafts, orders, suppressed] = await Promise.all([
    db.crashLead.groupBy({ by: ["status"], _count: { _all: true } }),
    db.crashEmail.findMany({ where: { status: { in: ["draft", "pf_draft", "in_review", "approved", "rejected"] } }, include: { lead: { select: { firmName: true, email: true, sourceUrl: true, country: true, source: true } } }, orderBy: { createdAt: "asc" }, take: 200 }),
    db.crashOrder.findMany({ orderBy: { createdAt: "desc" }, take: 50, include: { cases: { orderBy: { n: "asc" } } } }),
    db.crashSuppression.count(),
  ]);
  const leads = Object.fromEntries(byStatus.map((r) => [r.status, r._count._all]));
  const gate = canSend(s, config.dryRun);
  const filesKey = filesKeyStatus();
  const now = new Date();
  const withFiles = await Promise.all(orders.map(async (o) => ({
    ...o,
    addToken: undefined,
    addUrl: o.addToken ? addCaseUrl(o.addToken) : null,
    packageName: packageById(s, o.package)?.name ?? o.package,
    creditsInfo: credits(o, o.cases, now),
    cases: await Promise.all(o.cases.map(async (c) => ({
      ...c,
      dueAt: c.closedAt ? null : caseDueAt(c),
      files: { status: c.filesStatus, names: await listCaseFiles(c.id), storedAt: c.filesStoredAt, purgedAt: c.filesPurgedAt, purgeDueAt: c.filesStatus === "purged" ? null : purgeDueAt(c.closedAt) },
    }))),
  })));
  // To-do priority (Jarne, 22 Dec): the page shows level, title and link, highest first.
  const todo = rankTodos(await jarneTodo()).map((t) => ({ id: t.id, title: t.title, priority: priorityOf(t), link: t.link ?? null, detail: t.detail ?? null }));
  return {
    settings: { ...s, canSend: gate },
    pageUrl: crashSiteUrl(),
    leads: { total: Object.values(leads).reduce((a, b) => a + b, 0), byStatus: leads, suppressed },
    drafts: drafts.map((d) => ({ id: d.id, status: d.status, kind: d.kind, variant: d.variant, productFailure: d.lead.source === PF_SOURCE, firm: d.lead.firmName, to: d.lead.email, country: d.lead.country, source: d.lead.sourceUrl, subject: d.subject, body: d.body, issues: complianceIssues(d, s, d.lead.country) })),
    orders: withFiles,
    filesKey,
    termsVersion: TERMS_VERSION,
    todo,
    // 22 Dec: the first-e-mail A/B per arm (sent, replies, positive replies, orders, the rule's state).
    ab: await sampleAbView(now).catch(() => null),
  };
}

/**
 * 22 Dec: corrects the text above the footer of an approved e-mail that has not left yet (the first product failure mails
 * greeted "Hi eckertseamans.com team"). The footer stays as it was; a sent, sending or unapproved e-mail is never touched.
 */
export async function correctApprovedEmail(id: string, o: { subject: string; text: string }): Promise<{ ok: boolean; error?: string }> {
  const mail = await db.crashEmail.findUnique({ where: { id } });
  if (!mail) return { ok: false, error: "e-mail niet gevonden" };
  if (mail.status !== "approved" || mail.sentAt || mail.claimedAt) return { ok: false, error: `status ${mail.status}: alleen een goedgekeurde, nog niet verstuurde e-mail` };
  // 29 Dec: a text sent back with its footer, or a mail that already had two, once left two opt-outs: keep exactly one.
  const text = o.text.split("\n--\n")[0].trim().replace(/\n{3,}/g, "\n\n");
  const subject = o.subject.trim();
  if (!text || !subject || subject.length > 200) return { ok: false, error: "onderwerp en tekst zijn nodig" };
  if (/https?:\/\/|\bwww\./i.test(isNewMail(mail.body) ? withoutOwnLinks(text) : text)) return { ok: false, error: "geen links in de tekst" };
  const cut = mail.body.lastIndexOf("\n--\n");
  const footer = cut >= 0 ? mail.body.slice(cut).replace(/^\n+/, "\n\n") : "";
  await db.crashEmail.update({ where: { id }, data: { subject, body: `${text}${footer}` } });
  return { ok: true };
}

/**
 * 25 Dec: a draft that failed a check even after its rewrite is held (status "draft") for Claude's work block. Claude reads
 * it, may correct the text (the footer stays), and it leaves the hold ONLY when the same checks the nightly drafting uses
 * all pass (shape, compliance); no check is loosened. Never a product-failure mail (its own checks) or anything sent.
 */
export async function releaseHeldDraft(id: string, o: { subject?: string; text?: string }): Promise<{ ok: boolean; error?: string; issues?: string[] }> {
  const mail = await db.crashEmail.findUnique({ where: { id }, include: { lead: true } });
  if (!mail) return { ok: false, error: "e-mail niet gevonden" };
  if (mail.status !== "draft" || mail.sentAt || mail.claimedAt) return { ok: false, error: `status ${mail.status}: alleen een vastgehouden concept` };
  if (mail.kind !== "first" || mail.lead.source === PF_SOURCE) return { ok: false, error: "alleen een eerste mail van Crash Explainer" };
  const cut = mail.body.indexOf("\n--\n");
  const footer = cut >= 0 ? mail.body.slice(cut).replace(/^\n+/, "\n\n") : "";
  const text = (o.text ?? (cut >= 0 ? mail.body.slice(0, cut) : mail.body)).trim().replace(/\n{3,}/g, "\n\n");
  const subject = (o.subject ?? mail.subject).trim();
  const body = `${text}${footer}`;
  const s = await loadSettings();
  const variant = (["v2", "v3", "v4", "v4p"].includes(mail.variant ?? "") ? mail.variant : "v1") as DraftVariant;
  const issues = [...draftStyleIssues({ subject, body: text }, variant), ...complianceIssues({ subject, body }, s, mail.lead.country)];
  if (issues.length) return { ok: false, issues };
  await db.crashEmail.update({ where: { id }, data: { subject, body, status: "approved" } });
  await db.crashLead.update({ where: { id: mail.leadId }, data: { status: "approved" } });
  return { ok: true };
}
