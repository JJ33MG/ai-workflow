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
import { z } from "zod";
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { askJson } from "./claude.js";
import { COUNTRIES, countryRule, detectLegalForm, hasNoSolicitNotice, isServed, leadGate, leadTimeZone, servedCountries, servedSentence } from "./crashCountries.js";
import { filesKeyStatus, listOrderFiles, purgeDueAt } from "./crashFiles.js";

export const SETTINGS_KEY = "crashExplainer.settings";
export const REVIEW_KIND = "crash_email_review";
export const PRICE_USD_CENTS = 39_000;
export const ADDRESS_PLACEHOLDER = "[BUSINESS POSTAL ADDRESS - Jarne fills this in]";
export const AGENT_ID = "crash-explainer";
export const BUSINESS_ID = "crash-explainer";
/** The version of /crash-explainer/terms, /confidentiality and /privacy; stored on each order with the time accepted. */
export const TERMS_VERSION = "2026-12-15";
export const SITE_ADDRESS_PLACEHOLDER = "[BUSINESS ADDRESS - to be filled in]";

export interface Demo { title: string; url: string }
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
  /** Stripe payment link, once Jarne approves Stripe; until then the page's button goes to the order form. */
  paymentLink: string;
  demos: Demo[];
  /** US states (two letters) to look for firms in. */
  states: string[];
  /** More OpenStreetMap areas outside the US (ISO 3166: "GB", "IE", "CA-ON" ...); only countries the table allows. */
  areas: string[];
  /** The AI reply step (classify replies, draft answers for Jarne). Off until the first replies were read by Jarne. */
  aiReplies: boolean;
}

const DEFAULTS: CrashSettings = {
  sending: false, dailyLimit: 20, senderName: "Jarne, Crash Explainer", fromEmail: "", postalAddress: "", paymentLink: "",
  demos: [], states: ["TX", "FL", "GA", "AZ", "CO"], areas: [], aiReplies: false,
};

const str = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const httpsUrl = (v: unknown) => {
  const s = str(v, 500);
  try { return new URL(s).protocol === "https:" ? s : ""; } catch { return ""; }
};

/** Settings with defaults and bounds (sending can be switched on, but canSend still decides). */
export function crashSettings(raw: Record<string, unknown> | null | undefined): CrashSettings {
  const r = raw ?? {};
  const limit = Number(r.dailyLimit);
  const demos = Array.isArray(r.demos) ? (r.demos as Record<string, unknown>[]).map((d) => ({ title: str(d?.title, 120), url: httpsUrl(d?.url) })).filter((d) => d.title && d.url).slice(0, 6) : DEFAULTS.demos;
  const states = Array.isArray(r.states) ? (r.states as unknown[]).map((s) => String(s).toUpperCase()).filter((s) => /^[A-Z]{2}$/.test(s)).slice(0, 50) : DEFAULTS.states;
  const areas = Array.isArray(r.areas) ? (r.areas as unknown[]).map((s) => String(s).toUpperCase()).filter((s) => /^[A-Z]{2}(-[A-Z0-9]{1,3})?$/.test(s) && !s.startsWith("US")).slice(0, 30) : DEFAULTS.areas;
  return {
    sending: r.sending === true,
    dailyLimit: Number.isFinite(limit) && limit > 0 ? Math.min(30, Math.round(limit)) : DEFAULTS.dailyLimit,
    senderName: str(r.senderName, 80) || DEFAULTS.senderName,
    fromEmail: EMAIL.test(str(r.fromEmail, 200)) ? str(r.fromEmail, 200).toLowerCase() : "",
    postalAddress: str(r.postalAddress, 200),
    paymentLink: httpsUrl(r.paymentLink),
    demos, states: states.length ? states : DEFAULTS.states, areas,
    aiReplies: r.aiReplies === true,
  };
}

export const loadSettings = async () => crashSettings(await getSetting<Record<string, unknown>>(SETTINGS_KEY));
export async function saveSettings(patch: Record<string, unknown>): Promise<CrashSettings> {
  const next = crashSettings({ ...(await loadSettings()), ...patch });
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
/** Role addresses a firm publishes for new business; never a person's name. Earlier = preferred. */
const ROLES = ["intake", "newclients", "newclient", "cases", "info", "contact", "office", "hello", "inquiries", "inquiry", "help", "frontdesk", "reception", "admin", "mail", "law", "lawfirm", "attorneys"];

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

/** Overpass (OpenStreetMap) query: law offices with a website in one US state. */
export function overpassQuery(state: string): string {
  if (!/^[A-Z]{2}$/.test(state)) throw new Error(`Geen staatcode: ${state}`);
  return `[out:json][timeout:60];area["ISO3166-2"="US-${state}"]->.a;nwr["office"="lawyer"]["website"](area.a);out tags center 400;`;
}

/** Overpass query for an area outside the US: a whole country ("GB", "IE") or a region ("CA-ON"). */
export function overpassAreaQuery(area: string): string {
  if (!/^[A-Z]{2}(-[A-Z0-9]{1,3})?$/.test(area)) throw new Error(`Geen ISO-gebied: ${area}`);
  const sel = area.includes("-") ? `area["ISO3166-2"="${area}"]` : `area["ISO3166-1"="${area}"][admin_level=2]`;
  return `[out:json][timeout:90];${sel}->.a;nwr["office"="lawyer"]["website"](area.a);out tags center 400;`;
}

export interface LeadDeps {
  fetchText: (url: string, init?: { method?: string; body?: string; headers?: Record<string, string> }) => Promise<{ ok: boolean; status: number; text: string }>;
  sleep: (ms: number) => Promise<void>;
}
const UA = "CrashExplainerBot/0.1 (+business contact lookup; respects robots.txt)";
export const realLeadDeps: LeadDeps = {
  fetchText: async (url, init) => {
    const r = await fetch(url, { ...init, headers: { "user-agent": UA, ...(init?.headers ?? {}) }, signal: AbortSignal.timeout(20_000), redirect: "follow" });
    return { ok: r.ok, status: r.status, text: r.ok ? (await r.text()).slice(0, 600_000) : "" };
  },
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
};

interface OsmElement { tags?: Record<string, string> }

interface SiteCtx {
  deps: LeadDeps; known: Set<string>; suppressed: Set<string>;
  skip: (why: string) => void;
}

/**
 * One firm website: only the home page and a contact page, only where robots.txt allows it. Keeps the firm when its
 * own site says it does injury/accident work and publishes a role address, and stores the evidence the country table
 * asks for (where and when the address was published, whether that page refuses unsolicited e-mail, the legal form).
 * A page that refuses unsolicited e-mail is never used, in any country.
 */
async function checkSite(site: string, o: { name?: string; city?: string | null; country: string; region?: string | null; source: string }, ctx: SiteCtx): Promise<boolean> {
  const host = hostOf(site);
  if (!host || ctx.known.has(host)) { ctx.skip("bekend of geen site"); return false; }
  ctx.known.add(host);
  const origin = `https://${new URL(site).hostname}`;
  const robots = await ctx.deps.fetchText(`${origin}/robots.txt`).catch(() => ({ ok: false, status: 0, text: "" }));
  const allowed = (p: string) => robotsAllows(robots.ok ? robots.text : "", p);
  const pages: { url: string; text: string }[] = [];
  for (const p of ["/", "/contact", "/contact-us"]) {
    if (!allowed(p)) { ctx.skip("robots.txt"); continue; }
    const page = await ctx.deps.fetchText(`${origin}${p}`).catch(() => ({ ok: false, status: 0, text: "" }));
    if (page.ok) pages.push({ url: `${origin}${p}`, text: page.text });
    await ctx.deps.sleep(1500);
    if (pages.some((x) => roleEmail(x.text, origin))) break;
  }
  if (!pages.length) { ctx.skip("site niet bereikbaar"); return false; }
  if (!pages.some((x) => looksLikePiFirm(x.text)) && !looksLikePiFirm(o.name ?? "")) { ctx.skip("geen letselschade"); return false; }
  const hit = pages.map((x) => ({ url: x.url, text: x.text, email: roleEmail(x.text, origin) })).find((x) => x.email);
  if (!hit?.email) { ctx.skip("geen algemeen adres"); return false; }
  if (hasNoSolicitNotice(hit.text)) { ctx.skip("pagina weigert ongevraagde mail"); return false; }
  if (ctx.suppressed.has(hit.email)) { ctx.skip("afgemeld"); return false; }
  if (await db.crashLead.findUnique({ where: { email: hit.email } })) { ctx.skip("bekend"); return false; }
  const lead = {
    country: o.country, email: hit.email, evidenceUrl: hit.url, evidenceCheckedAt: new Date(), noSolicitNotice: false,
    legalForm: detectLegalForm(pages.map((x) => x.text).join(" ")) ?? detectLegalForm(o.name ?? ""),
  };
  const gate = leadGate(lead);
  if (!gate.ok) { ctx.skip(`land: ${gate.reason}`); return false; }
  await db.crashLead.create({ data: {
    firmName: (o.name ?? host).slice(0, 200), website: origin, city: o.city ?? null, state: o.region ?? null,
    sourceUrl: hit.url, source: o.source, ...lead, timeZone: leadTimeZone(o.country, o.region),
  } });
  return true;
}

async function siteContext(deps: LeadDeps, skip: (why: string) => void): Promise<SiteCtx> {
  const known = new Set((await db.crashLead.findMany({ select: { website: true } })).map((l) => hostOf(l.website)));
  const suppressed = new Set((await db.crashSuppression.findMany({ select: { email: true } })).map((s) => s.email));
  return { deps, known, suppressed, skip };
}

/**
 * Finds up to `max` new leads: firms from OpenStreetMap with a website (US states, plus areas in other countries the
 * country table allows), checked on their own site (checkSite). Skips firms already stored and addresses that opted
 * out. Safe to re-run.
 */
export async function gatherLeads(o: { max?: number; states?: string[]; areas?: string[]; deps?: LeadDeps } = {}): Promise<{ added: number; checked: number; skipped: Record<string, number> }> {
  const deps = o.deps ?? realLeadDeps;
  const max = Math.max(1, Math.min(100, o.max ?? 25));
  const settings = o.states && !o.areas ? null : await loadSettings();
  const states = o.states ?? settings!.states;
  const areas = (o.areas ?? settings?.areas ?? []).filter((a) => isServed(a.split("-")[0]));
  const skipped: Record<string, number> = {};
  const skip = (why: string) => { skipped[why] = (skipped[why] ?? 0) + 1; };
  let added = 0, checked = 0;
  const ctx = await siteContext(deps, skip);
  const jobs = [
    ...states.map((st) => ({ query: overpassQuery(st), country: "US", region: st as string | null })),
    ...areas.map((a) => ({ query: overpassAreaQuery(a), country: a.split("-")[0], region: a.split("-")[1] ?? null })),
  ];
  for (const job of jobs) {
    if (added >= max) break;
    const r = await deps.fetchText("https://overpass-api.de/api/interpreter", { method: "POST", body: `data=${encodeURIComponent(job.query)}`, headers: { "content-type": "application/x-www-form-urlencoded" } });
    if (!r.ok) { skip(`overpass ${r.status}`); continue; }
    let elements: OsmElement[] = [];
    try { elements = (JSON.parse(r.text) as { elements?: OsmElement[] }).elements ?? []; } catch { skip("overpass json"); continue; }
    for (const el of elements) {
      if (added >= max || checked >= max * 8) break;
      const t = el.tags ?? {};
      const site = /^https?:\/\//i.test(t.website ?? "") ? t.website! : t.website ? `https://${t.website}` : "";
      if (!hostOf(site) || ctx.known.has(hostOf(site))) { skip("bekend of geen site"); continue; }
      checked++;
      const region = job.country === "US" ? job.region : (t["addr:province"] ?? t["addr:state"] ?? job.region);
      if (await checkSite(site, { name: t.name, city: t["addr:city"] ?? null, country: job.country, region, source: "openstreetmap" }, ctx)) added++;
    }
  }
  return { added, checked, skipped };
}

/**
 * Second lead source (Jarne, 15 Dec: more volume): a list of firm websites from any lawful list (e.g. a regulator's
 * open data, a search Jarne did, a firm's own referral page), checked one by one exactly like OpenStreetMap firms:
 * robots.txt, role address on the firm's own site only, the country's evidence. Directories that forbid automated use
 * (Avvo, Justia, FindLaw, Martindale, bar search pages without a licence) are never fetched by this code: only the
 * firms' own sites are.
 */
export async function gatherFromSites(o: { sites: string[]; country: string; region?: string | null; max?: number; deps?: LeadDeps }): Promise<{ added: number; checked: number; skipped: Record<string, number> }> {
  const deps = o.deps ?? realLeadDeps;
  const country = o.country.toUpperCase();
  const skipped: Record<string, number> = {};
  const skip = (why: string) => { skipped[why] = (skipped[why] ?? 0) + 1; };
  if (!isServed(country)) return { added: 0, checked: 0, skipped: { [`land ${country} niet toegestaan`]: o.sites.length } };
  const ctx = await siteContext(deps, skip);
  const max = Math.max(1, Math.min(200, o.max ?? 50));
  let added = 0, checked = 0;
  for (const raw of o.sites.slice(0, 500)) {
    if (added >= max) break;
    const site = /^https?:\/\//i.test(raw.trim()) ? raw.trim() : `https://${raw.trim()}`;
    if (!hostOf(site)) { skip("geen site"); continue; }
    checked++;
    if (await checkSite(site, { country, region: o.region ?? null, source: "website-list" }, ctx)) added++;
  }
  return { added, checked, skipped };
}

// ------------------------------------------------------------------ e-mails
const Draft = z.object({ subject: z.string(), body: z.string() });
export type AskDraft = (o: { prompt: string; system: string }) => Promise<{ subject: string; body: string }>;
export const realAskDraft: AskDraft = (o) =>
  askJson({ agentId: AGENT_ID, businessId: BUSINESS_ID, purpose: "crash_email_draft", model: config.models.cheap, effort: "low", maxTokens: 700, schema: Draft, ...o });

const SYSTEM = `You write short, plain-text B2B cold e-mails for "Crash Explainer", a small studio that makes illustrative 2D/3D
animations of traffic accidents for personal-injury law firms. Facts you may use, and nothing else:
- $${PRICE_USD_CENTS / 100} per animation, delivered within 72 hours of receiving the case facts.
- Built only from the facts the firm supplies (police report, diagram, photos, client statement); the firm checks the facts.
- Every video is labelled "Illustrative animation - not to scale"; it is not an expert reconstruction.
- Typical use: demand packages, mediation and settlement talks.
- Two demo animations are on our website.
Rules: under 110 words; no greeting with a person's name (we only have the firm's general address); mention the firm by name
once; one clear question at the end (would a demo link help / do they have a case where this could help); no claims about
results, settlements, verdicts, clients or reviews; no "guarantee"; no urgency tricks; no "Re:" or "Fwd:" in the subject;
subject under 60 characters and honest about the offer. Do NOT add a signature, address or unsubscribe line (added later).
Return JSON {subject, body}.`;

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
    "Crash Explainer",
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
  return out;
}

/** Jarne approved the first review card (Jarne, 15 Dec: "after his approval sending is automatic"). */
export const firstReviewApproved = async () => (await db.approval.count({ where: { kind: REVIEW_KIND, status: { in: ["approved", "executed"] } } })) > 0;

/**
 * Writes a draft for up to `max` leads without one (status new -> drafted). Re-runnable: a lead gets one draft. A lead
 * whose country is "no"/"unchecked" or lacks its evidence is never drafted (status country_blocked). Once Jarne
 * approved the first review, a draft that passes every check is approved at once (status approved, "auto"); one that
 * fails a check still goes to him.
 */
export async function draftEmails(o: { max?: number; ask?: AskDraft } = {}): Promise<{ drafted: number; failed: number; blocked: number; autoApproved: number }> {
  const ask = o.ask ?? realAskDraft;
  const s = await loadSettings();
  const auto = await firstReviewApproved();
  const leads = await db.crashLead.findMany({ where: { status: "new", emails: { none: {} } }, orderBy: { createdAt: "asc" }, take: Math.max(1, Math.min(50, o.max ?? 10)) });
  let drafted = 0, failed = 0, blocked = 0, autoApproved = 0;
  for (const lead of leads) {
    if (!leadGate(lead).ok) {
      await db.crashLead.update({ where: { id: lead.id }, data: { status: "country_blocked" } });
      blocked++;
      continue;
    }
    try {
      const rule = countryRule(lead.country) ?? COUNTRIES.US;
      const raw = await ask({ system: SYSTEM, prompt: `Firm: ${lead.firmName}${lead.city ? `, ${lead.city}` : ""}${lead.state ? `, ${lead.state}` : ""}, ${rule.name}. Website: ${lead.website}. Write the e-mail${lead.country === "US" ? "" : " (British spelling; speeds in the units used there)"}.` });
      const e = finishEmail(raw, s, lead.country);
      const ok = auto && complianceIssues(e, s, lead.country).length === 0;
      await db.crashEmail.create({ data: { leadId: lead.id, subject: e.subject, body: e.body, status: ok ? "approved" : "draft" } });
      await db.crashLead.update({ where: { id: lead.id }, data: { status: ok ? "approved" : "drafted" } });
      drafted++;
      if (ok) autoApproved++;
    } catch {
      failed++;
    }
  }
  return { drafted, failed, blocked, autoApproved };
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
    details: `${open.length} conceptmails aan letselschadekantoren (VS). Goedkeuren verstuurt NIETS: verzenden blijft uit tot er een apart verzenddomein, een postadres en jouw akkoord zijn. Afwijzen = ik herschrijf ze.`,
    payload: { emailIds: open.map((e) => e.id), photos },
  });
  await db.crashEmail.updateMany({ where: { id: { in: open.map((e) => e.id) } }, data: { status: "in_review", approvalId: a.id } });
  await db.crashLead.updateMany({ where: { id: { in: open.map((e) => e.leadId) } }, data: { status: "in_review" } });
  return { approvalId: a.id, count: open.length };
}

/** Jarne's Approve on the review card: the drafts are approved, still not sent. */
export async function approveReviewed(payload: Record<string, unknown>): Promise<string> {
  const ids = Array.isArray(payload.emailIds) ? payload.emailIds.map(String) : [];
  const r = await db.crashEmail.updateMany({ where: { id: { in: ids }, status: "in_review" }, data: { status: "approved" } });
  const emails = await db.crashEmail.findMany({ where: { id: { in: ids } }, select: { leadId: true } });
  await db.crashLead.updateMany({ where: { id: { in: emails.map((e) => e.leadId) } }, data: { status: "approved" } });
  return `${r.count} e-mails goedgekeurd; verzenden blijft uit tot er een verzenddomein is.`;
}

/** A rejected review card puts its drafts back as rejected (the next draft round rewrites nothing by itself). */
export async function syncRejected(): Promise<number> {
  const rejected = await db.approval.findMany({ where: { kind: REVIEW_KIND, status: "rejected" }, select: { id: true } });
  if (!rejected.length) return 0;
  const r = await db.crashEmail.updateMany({ where: { approvalId: { in: rejected.map((a) => a.id) }, status: "in_review" }, data: { status: "rejected" } });
  return r.count;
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
export interface OrderInput {
  firmName: string; email: string; caseSummary: string; filesLink: string; country: string;
  confirmAuthorised: true; confirmMinimised: true; confirmTerms: true; termsVersion: string;
}
const ticked = (v: unknown) => v === true || v === "on" || v === "true";
export type OrderCheck = { ok: true; order: OrderInput } | { ok: false; error: string; notServed?: { code: string; name: string } };
export function validateOrder(b: Record<string, unknown>): OrderCheck {
  if (str(b.website)) return { ok: false, error: "Please leave the last field empty." };          // honeypot
  // Country first, on the server (never trust the form): only countries the table serves (lib/crashCountries.ts).
  const country = str(b.country, 8).toUpperCase();
  if (!country) return { ok: false, error: "Please choose the country of your firm." };
  if (!isServed(country)) {
    const name = countryRule(country)?.name ?? "your country";
    return { ok: false, error: `We don't serve firms in ${name} yet. We currently work with firms in ${servedSentence()}.`, notServed: { code: country, name } };
  }
  const firmName = str(b.firmName, 200), email = str(b.email, 200).toLowerCase(), caseSummary = str(b.caseSummary, 5000), filesLink = httpsUrl(b.filesLink);
  if (firmName.length < 2) return { ok: false, error: "Please enter your firm's name." };
  if (!EMAIL.test(email)) return { ok: false, error: "Please enter a valid e-mail address." };
  if (caseSummary.length < 30) return { ok: false, error: "Please describe the crash in a few sentences (at least 30 characters)." };
  if (!filesLink) return { ok: false, error: "Please add a secure https link to the case files (Dropbox, Google Drive, OneDrive, ShareFile...)." };
  if (!ticked(b.confirmAuthorised)) return { ok: false, error: "Please confirm that your firm is authorised to share these materials with us for this purpose (with your client's consent where required)." };
  if (!ticked(b.confirmMinimised)) return { ok: false, error: "Please confirm that you removed medical records and personal data we do not need (client names, ID numbers, dates of birth)." };
  if (!ticked(b.confirmTerms)) return { ok: false, error: "Please accept our Terms of Service and our Confidentiality & Data Processing Terms." };
  return { ok: true, order: { firmName, email, caseSummary, filesLink, country, confirmAuthorised: true, confirmMinimised: true, confirmTerms: true, termsVersion: TERMS_VERSION } };
}

/** Stores an order and tells Jarne once (an order is time-critical: 72 hours). At most 10 messages a day from the form. */
export async function createOrder(b: Record<string, unknown>, notify: (text: string) => Promise<void>): Promise<{ ok: true; id: string } | { ok: false; error: string; notServed?: { code: string; name: string }; waitlisted?: boolean; removeToken?: string }> {
  const v = validateOrder(b);
  if (!v.ok) {
    if (!v.notServed) return v;
    const w = await joinWaitlist({ email: b.notifyEmail, consent: b.notifyConsent, country: v.notServed.code });
    return { ...v, waitlisted: w.ok, removeToken: w.ok ? w.token : undefined };
  }
  const since = new Date(Date.now() - 24 * 3600_000);
  if ((await db.crashOrder.count({ where: { createdAt: { gte: since } } })) >= 50) return { ok: false, error: "We cannot take more orders today. Please e-mail us instead." };
  const { country, ...order } = v.order;
  const o = await db.crashOrder.create({ data: { ...order, note: `Country: ${country}`, termsAcceptedAt: new Date() } });
  if ((await db.crashOrder.count({ where: { createdAt: { gte: since } } })) <= 10) {
    await notify(`🚗 Crash Explainer: nieuwe bestelling van ${v.order.firmName} (${v.order.email}). 72 uur loopt; zie het dashboard.`).catch(() => undefined);
  }
  return { ok: true, id: o.id };
}

// ------------------------------------------------------------------ waitlist ("notify me when you open in my country")
export const WAITLIST_CONSENT = "Yes, e-mail me once when Crash Explainer starts serving firms in my country. I can remove my address at any time.";

/** Stores an address only with the box ticked (explicit consent), one row per address and country; deletable by token. */
export async function joinWaitlist(b: { email: unknown; consent: unknown; country: string }): Promise<{ ok: true; token: string } | { ok: false }> {
  const email = str(b.email, 200).toLowerCase();
  if (!email || !EMAIL.test(email) || !ticked(b.consent)) return { ok: false };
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

/** Sets an order's status; delivered or cancelled starts the 30-day clock for its files (lib/crashFiles.ts). */
export async function setOrderStatus(id: string, status: string, now = new Date()): Promise<boolean> {
  const closing = status === "delivered" || status === "cancelled";
  const r = await db.crashOrder.updateMany({ where: { id }, data: { status, closedAt: closing ? now : null } });
  return r.count > 0;
}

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
export function renderOfferPage(template: string, s: CrashSettings, o: { assets?: string } = {}): string {
  const demos = s.demos.length
    ? s.demos.map((d) => `<figure class="demo"><video controls preload="metadata" playsinline src="${esc(d.url)}"></video><figcaption>${esc(d.title)}</figcaption></figure>`).join("\n")
    : `<p class="muted">Demo videos are being uploaded.</p>`;
  return template
    .replaceAll("{{PRICE}}", `$${PRICE_USD_CENTS / 100}`)
    .replaceAll("{{DEMOS}}", demos)
    .replaceAll("{{PAY}}", s.paymentLink ? esc(s.paymentLink) : "#order")
    .replaceAll("{{SERVED}}", esc(servedSentence()))
    .replaceAll("{{COUNTRY_OPTIONS}}", countryOptions())
    .replaceAll("{{WAITLIST_CONSENT}}", esc(WAITLIST_CONSENT))
    .replaceAll("{{ADDRESS}}", esc(s.postalAddress || "Business address to follow"))
    .replaceAll("{{ASSETS}}", esc(o.assets ?? ""));
}

/** The three documents (terms, confidentiality, privacy): business address and terms version filled in, escaped. */
export function renderLegalPage(template: string, s: CrashSettings): string {
  return template
    .replaceAll("{{ADDRESS}}", esc(s.postalAddress || SITE_ADDRESS_PLACEHOLDER))
    .replaceAll("{{VERSION}}", esc(TERMS_VERSION));
}

// ------------------------------------------------------------------ the dashboard
export async function crashView() {
  await syncRejected();
  const s = await loadSettings();
  const [byStatus, drafts, orders, suppressed] = await Promise.all([
    db.crashLead.groupBy({ by: ["status"], _count: { _all: true } }),
    db.crashEmail.findMany({ where: { status: { in: ["draft", "in_review", "approved", "rejected"] } }, include: { lead: { select: { firmName: true, email: true, sourceUrl: true, country: true } } }, orderBy: { createdAt: "asc" }, take: 30 }),
    db.crashOrder.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
    db.crashSuppression.count(),
  ]);
  const leads = Object.fromEntries(byStatus.map((r) => [r.status, r._count._all]));
  const gate = canSend(s, config.dryRun);
  const filesKey = filesKeyStatus();
  const withFiles = await Promise.all(orders.map(async (o) => ({
    ...o,
    files: { status: o.filesStatus, names: await listOrderFiles(o.id), storedAt: o.filesStoredAt, purgedAt: o.filesPurgedAt, purgeDueAt: o.filesStatus === "purged" ? null : purgeDueAt(o.closedAt) },
  })));
  const todo = [
    !s.postalAddress && "Postadres voor de voet van elke mail (CAN-SPAM) invullen",
    !(await db.crashMailbox.count()) && "2 verzenddomeinen + 3 mailboxen kopen en instellen (zie STEPS-JARNE.md), dan hier toevoegen",
    !s.paymentLink && "Stripe-betaallink van $390 maken en hier plakken",
    drafts.some((d) => d.status === "in_review") && "De eerste e-mails nakijken op Telegram of bij Beslissingen",
    !s.demos.length && "Demo's uploaden naar de videoserver (zie het rapport)",
    !filesKey.ok && "CRASH_FILES_KEY aanmaken en op Railway zetten (zonder sleutel bewaart de Brain geen dossierbestanden)",
  ].filter(Boolean) as string[];
  return {
    settings: { ...s, canSend: gate },
    pageUrl: `${config.publicUrl.replace(/\/$/, "")}/crash-explainer`,
    leads: { total: Object.values(leads).reduce((a, b) => a + b, 0), byStatus: leads, suppressed },
    drafts: drafts.map((d) => ({ id: d.id, status: d.status, firm: d.lead.firmName, to: d.lead.email, country: d.lead.country, source: d.lead.sourceUrl, subject: d.subject, body: d.body, issues: complianceIssues(d, s, d.lead.country) })),
    orders: withFiles,
    filesKey,
    termsVersion: TERMS_VERSION,
    todo,
  };
}
