// PlotFlight outreach at work (25 Dec): prospects, drafts, sending from hello@plotflight.com and its inbox. Rules and the
// reason for a separate stream: lib/plotOutreach.ts. Off until every line of `plotGate` is gone. Order of one mail:
// draft (POST) -> approveMail after Claude read it (every check, with the source pages fetched) -> claimed under a row
// lock on the state setting (so two ticks can never pass the day's budget or send the same mail) -> sent.
import { randomBytes } from "node:crypto";
import { promises as dnsp } from "node:dns";
import { config } from "../config.js";
import { db, getSetting, updateSetting } from "../db.js";
import { type Stats, autoResumable, classifyBounce, globalAutoResumable, globalPauseReason, pauseReason } from "./crashBounces.js";
import { ADDRESS_MIN_SCORE, addressesOnPage, scoreAddress } from "./crashAddress.js";
import { hasNoSolicitNotice } from "./crashCountries.js";
import { firmKey, robotsAllows } from "./crashExplainer.js";
import { type MailboxRow, type Transport, deliver, envStatus, inWorkingHours, localClock, nextGapMs, smtpTransport } from "./crashSending.js";
import { type MxLookup, VERIFY_TTL_MS, addressIssue, domainOfEmail, verifyAddress } from "./crashVerify.js";
import {
  type DraftMail, GAP, HOURS, KINDS, type OutreachSettings, buildPlotMessage, cleanDetails, countryGate, mailIssues, outreachSettings,
  postalAddressIssue, prospectZone, quoteOnPage, readInbound, sendingDay, visibleText, warmupCap, warmupDay,
} from "./plotOutreach.js";
import { CLOSED_STATES } from "./plotListing.js";
import { NOUNS, caption, checkOwnStill, ownCaption, plotVariant, standardText, stillFor, swapStandard } from "./plotStills.js";
import { safeFetch } from "./safeFetch.js";

export const OUTREACH_KEY = "plotflight.outreach";
export const STATE_KEY = "plotflight.outreachState";
/** What the nightly finder (lib/plotFeed.ts) did last and which sites it has seen. */
export const FEED_KEY = "plotflight.feed";
const ORDERS_KEY = "plotflight.orders";
const DAY = 86_400_000;
export const INBOX_MAX_AGE_MS = 3 * 3_600_000;
const LOGIN_MAX_AGE_MS = 24 * 3_600_000;

/** The one mailbox, in the shape the shared SMTP helper reads: env var NAMES only, the values live in Railway. */
const BOX: MailboxRow = {
  address: "hello@plotflight.com", domain: "plotflight.com", displayName: "PlotFlight",
  smtpHostEnv: "PLOTFLIGHT_SMTP_HOST", smtpPortEnv: "PLOTFLIGHT_SMTP_PORT", smtpUserEnv: "PLOTFLIGHT_MB1_USER", smtpPassEnv: "PLOTFLIGHT_MB1_PASS",
  imapHostEnv: "PLOTFLIGHT_IMAP_HOST", imapUserEnv: "PLOTFLIGHT_MB1_USER", imapPassEnv: "PLOTFLIGHT_MB1_PASS",
  warmupStart: null, enabled: true, paused: false, pausedReason: null, pausedAt: null, nextSendAt: null, createdAt: new Date(0), healthFrom: null,
};
export const mailboxEnv = (env: NodeJS.ProcessEnv = process.env) => {
  const s = envStatus(BOX, env);
  const missing = [...new Set([...s.missing, ...(s.imap ? [] : [BOX.imapHostEnv!].filter((n) => !env[n]))])];
  return { smtp: s.smtp, imap: s.imap, missing, user: (env.PLOTFLIGHT_MB1_USER ?? "").trim().toLowerCase() };
};

export interface OutreachState {
  login?: { ok: boolean; at: string; user: string; error: string | null };
  /** SPF, DKIM and DMARC of plotflight.com: without them the first cold mails land in spam. */
  dns?: { ok: boolean; at: string; missing: string[] };
  inboxReadAt?: string | null;
  inboxError?: string | null;
  paused?: { reason: string; at: string } | null;
  /** Health numbers count from here after a resume by hand. */
  healthFrom?: string | null;
  nextSendAt?: string | null;
}
export const loadOutreach = async () => outreachSettings(await getSetting(OUTREACH_KEY));
export const loadState = async () => (await getSetting<OutreachState>(STATE_KEY)) ?? {};
const patchState = (p: Partial<OutreachState>) => updateSetting<OutreachState>(STATE_KEY, (cur) => ({ ...(cur ?? {}), ...p }));

export async function saveOutreach(patch: Record<string, unknown>): Promise<OutreachSettings> {
  const next = await updateSetting<OutreachSettings>(OUTREACH_KEY, (cur) => outreachSettings({ ...outreachSettings(cur), ...patch }));
  // What was held only for the address or the country is looked at again at the next tick.
  await db.plotMail.updateMany({ where: { status: "held" }, data: { checkedAt: null } });
  return next;
}

// ------------------------------------------------------------------ the mailbox itself
export interface DnsLookup { txt: (name: string) => Promise<string[]> }
const realDns: DnsLookup = { txt: async (n) => (await dnsp.resolveTxt(n)).map((r) => r.join("")) };

/** What is missing in DNS, or null when DNS could not answer (the last known state then stays). */
export async function dnsMissing(domain: string, google: boolean, look: DnsLookup = realDns): Promise<string[] | null> {
  const get = async (n: string) => { try { return await look.txt(n); } catch (e) { if (["ENOTFOUND", "ENODATA", "NXDOMAIN"].includes((e as { code?: string }).code ?? "")) return []; throw e; } };
  try {
    const [root, dkim, dmarc] = [await get(domain), google ? await get(`google._domainkey.${domain}`) : ["v=DKIM1"], await get(`_dmarc.${domain}`)];
    return [
      ...(root.filter((t) => /^v=spf1\b/i.test(t)).length === 1 && (!google || root.some((t) => /_spf\.google\.com/i.test(t))) ? [] : ["SPF"]),
      ...(dkim.some((t) => /v=DKIM1/i.test(t)) ? [] : ["DKIM"]),
      ...(dmarc.some((t) => /^v=DMARC1/i.test(t)) ? [] : ["DMARC"]),
    ];
  } catch { return null; }
}

const realVerify = async () => {
  const nodemailer = (await import("nodemailer")).default;
  const port = Number(process.env[BOX.smtpPortEnv]);
  const t = nodemailer.createTransport({
    host: process.env[BOX.smtpHostEnv], port, secure: port === 465, requireTLS: port !== 465, connectionTimeout: 20_000, greetingTimeout: 20_000, socketTimeout: 30_000,
    auth: { user: process.env[BOX.smtpUserEnv], pass: process.env[BOX.smtpPassEnv] },
  });
  try { await t.verify(); } finally { t.close(); }
};

/** Logs in on SMTP (sends nothing) and looks at SPF, DKIM and DMARC. The live proof of Jarne's to-do pf-mailbox. */
export async function testMailbox(o: { verify?: () => Promise<unknown>; dns?: DnsLookup; now?: Date } = {}): Promise<OutreachState> {
  const env = mailboxEnv(), at = (o.now ?? new Date()).toISOString();
  if (!env.smtp) return patchState({ login: { ok: false, at, user: env.user, error: `ontbreekt in Railway: ${env.missing.join(", ")}` } });
  let error: string | null = null;
  try { await (o.verify ?? realVerify)(); } catch (e) { error = String((e as Error).message).replace(/\s+/g, " ").slice(0, 200) || "fout"; }
  const missing = await dnsMissing(BOX.domain, /(gmail|google)\.com$/i.test(process.env[BOX.smtpHostEnv] ?? ""), o.dns);
  return patchState({ login: { ok: !error, at, user: env.user, error }, ...(missing ? { dns: { ok: !missing.length, at, missing } } : {}) });
}
const loginOk = (s: OutreachState, env = mailboxEnv()) => env.smtp && s.login?.ok === true && s.login.user === env.user;
/** For the to-do list: the variables exist and the login worked. */
export async function mailboxProof(): Promise<{ live: boolean; error: string | null }> {
  const s = await loadState(), env = mailboxEnv();
  return { live: loginOk(s, env), error: env.smtp && s.login && !s.login.ok ? s.login.error : null };
}

// ------------------------------------------------------------------ the gate
/** Every reason nothing may leave now (Dutch). Empty = the sender may work. */
export async function plotGate(now = new Date(), dryRun = config.dryRun): Promise<string[]> {
  const [s, st, env] = [await loadOutreach(), await loadState(), mailboxEnv()];
  const out: string[] = [];
  if (!s.enabled) out.push("de schakelaar staat uit");
  if (dryRun) out.push("DRY_RUN staat aan");
  if (env.missing.length) out.push(`mailbox nog niet gekoppeld, ontbreekt in Railway: ${env.missing.join(", ")}`);
  else {
    if (env.user !== BOX.address) out.push(`PLOTFLIGHT_MB1_USER moet ${BOX.address} zijn`);
    if (!loginOk(st, env)) out.push(st.login?.error ? `inloggen op de mailbox mislukt: ${st.login.error}` : "inlogtest van de mailbox nog niet gelukt");
    if (!st.dns?.ok) out.push(`DNS van ${BOX.domain} nog niet in orde${st.dns?.missing.length ? `: ${st.dns.missing.join(", ")} ontbreekt` : " (nog niet nagekeken)"}`);
    const read = st.inboxReadAt ? Date.parse(st.inboxReadAt) : 0;
    if (now.getTime() - read > INBOX_MAX_AGE_MS) out.push(`inbox niet gelezen in de laatste 3 uur${st.inboxError ? ` (${st.inboxError})` : ""}: eerst bounces en afmeldingen verwerken`);
  }
  const a = postalAddressIssue(s.postalAddress);
  if (a) out.push(a);
  if (st.paused) out.push(`gepauzeerd: ${st.paused.reason}`);
  return out;
}

// ------------------------------------------------------------------ health
async function stats(now: Date, from: string | null | undefined): Promise<Stats> {
  const since = Math.max(now.getTime() - 7 * DAY, from ? Date.parse(from) : 0);
  const rows = await db.plotSendEvent.findMany({ where: { at: { gte: new Date(since) } }, select: { kind: true, detail: true, at: true } });
  const n = (kind: string, days = 7, bounce?: "address" | "policy") =>
    rows.filter((r) => r.kind === kind && r.at.getTime() >= now.getTime() - days * DAY && (!bounce || classifyBounce(r.detail) === bounce)).length;
  return {
    sent7d: n("sent"), hard7d: n("hard_bounce", 7, "address"), soft7d: n("soft_bounce"), complaints24h: n("complaint", 1), errors24h: n("error", 1),
    hard24h: n("hard_bounce", 1, "address"), policy48h: n("hard_bounce", 2, "policy"), policy7d: n("hard_bounce", 7, "policy"),
  };
}
const badHealth = (s: Stats) => pauseReason(s) ?? globalPauseReason(s);
const event = (kind: string, d: { mailId?: string | null; recipient?: string | null; detail?: string; at: Date }) =>
  db.plotSendEvent.create({ data: { kind, mailId: d.mailId ?? null, recipient: d.recipient ?? null, detail: (d.detail ?? "").slice(0, 500), at: d.at } });

export async function setPaused(reason: string | null, now = new Date(), by = "de Brain"): Promise<void> {
  const st = await loadState();
  await patchState(reason ? { paused: { reason, at: now.toISOString() } } : { paused: null, ...(by === "de Brain" ? {} : { healthFrom: now.toISOString() }) });
  await event(reason ? "pause" : "resume", { detail: reason ?? `hervat door ${by} na: ${st.paused?.reason ?? "pauze"}`, at: now });
}

/** Pauses on bad numbers; lifts only an address-bounce pause by itself, once the inbox was read and the numbers are fine. */
async function applyHealth(now: Date, notify: (t: string) => Promise<void>): Promise<void> {
  const st = await loadState(), bad = badHealth(await stats(now, st.healthFrom));
  if (!st.paused) {
    if (!bad) return;
    await setPaused(bad, now);
    await notify(`⛔ PlotFlight-mails gepauzeerd: ${bad}.`).catch(() => undefined);
  } else if (!bad && (autoResumable(st.paused.reason) || globalAutoResumable(st.paused.reason)) && st.inboxReadAt && st.inboxReadAt > st.paused.at) await setPaused(null, now);
}

// ------------------------------------------------------------------ prospects and drafts
export type Result<T> = ({ ok: true } & T) | { ok: false; status: number; error: string };
const no = (status: number, error: string) => ({ ok: false as const, status, error });
const text = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

export async function addProspect(b: Record<string, unknown>): Promise<Result<{ id: string }>> {
  const p = {
    name: text(b.name, 160), contact: text(b.contact, 120) || null, kind: text(b.kind, 40), email: text(b.email, 254).toLowerCase(), website: text(b.website, 300), sourceUrl: text(b.sourceUrl, 500),
    reason: text(b.reason, 400), reasonUrl: text(b.reasonUrl, 500), country: text(b.country, 2).toUpperCase(), region: text(b.region, 40).toUpperCase() || null, city: text(b.city, 80) || null,
    language: (text(b.language, 2) || "en").toLowerCase(), legalForm: text(b.legalForm, 60) || null,
  };
  if (!p.name) return no(400, "name ontbreekt");
  if (!(KINDS as readonly string[]).includes(p.kind)) return no(400, `kind: ${KINDS.join(" | ")}`);
  if (!/^https:\/\//i.test(p.sourceUrl)) return no(400, "sourceUrl: de https-pagina van hun eigen site waar het adres staat");
  if (!/^https:\/\//i.test(p.reasonUrl) || p.reason.length < 10) return no(400, "reason (minstens 10 tekens) en reasonUrl (https) zijn nodig: waarom dit bedrijf");
  const bad = addressIssue(p);
  if (bad) return no(400, bad);
  if (p.country === "US" && CLOSED_STATES.includes(p.region ?? "")) return no(400, "North Carolina slaan we over (Jarne, 30 dec)");
  const timeZone = prospectZone(p.country, p.region, text(b.timeZone, 60) || null);
  if (!timeZone) return no(400, "tijdzone onbekend: geef region (2 letters, VS) of timeZone (bv. America/Chicago)");
  if (await isSuppressed(p.email)) return no(409, "dit adres heeft zich afgemeld of is geblokkeerd");
  const exists = await db.plotProspect.findUnique({ where: { email: p.email }, select: { id: true } });
  if (exists) return no(409, `dit adres bestaat al (${exists.id})`);
  const row = await db.plotProspect.create({ data: { ...p, website: p.website || new URL(p.sourceUrl).origin, timeZone } });
  return { ok: true, id: row.id };
}

export const isSuppressed = async (email: string) =>
  // Read-only look at Crash Explainer's list too: someone who asked us to stop means us, whatever the business.
  Boolean((await db.plotSuppression.findUnique({ where: { email } })) ?? (await db.crashSuppression.findUnique({ where: { email } })));
const customerOrder = async (email: string) =>
  ((await getSetting<{ id: string; email: string; package?: string }[]>(ORDERS_KEY)) ?? []).filter((o) => o.email?.trim().toLowerCase() === email).at(-1) ?? null;

const cleanDraft = (b: Record<string, unknown>): DraftMail => ({ subject: text(b.subject, 200), body: String(b.body ?? "").replace(/\r/g, "").trim().slice(0, 4000), details: cleanDetails(b.details) });
type WithProspect = NonNullable<Awaited<ReturnType<typeof findMail>>>;
/** The own still of a mail without the picture itself, which only the sender and the dashboard's image need. */
const OWN = { select: { place: true, placed: true, height: true, listedAcres: true, officialAcres: true, parcelIds: true, proof: true } } as const;
const findMail = (id: string) => db.plotMail.findUnique({ where: { id }, include: { prospect: true, own: OWN } });
/** Statuses whose text may still change. */
const OPEN = ["draft", "held", "approved"];

export async function addMail(b: Record<string, unknown>): Promise<Result<{ id: string; issues: string[] }>> {
  const p = await db.plotProspect.findUnique({ where: { id: String(b.prospectId ?? "") }, include: { mails: { select: { id: true } } } });
  if (!p) return no(404, "onbekende prospect (prospectId)");
  if (p.mails.length) return no(409, `deze prospect heeft al een mail (${p.mails[0].id}): pas die aan`);
  const d = cleanDraft(b), issues = mailIssues(d, p, await loadOutreach());
  const m = await db.plotMail.create({ data: { prospectId: p.id, subject: d.subject, body: d.body, details: d.details as object[], issues } });
  return { ok: true, id: m.id, issues };
}

/** A new text is unread again: it needs a new approval. */
export async function editMail(id: string, b: Record<string, unknown>): Promise<Result<{ issues: string[] }>> {
  const m = await findMail(id);
  if (!m) return no(404, "onbekende mail");
  const d = cleanDraft({ subject: m.subject, body: m.body, details: m.details, ...b }), issues = mailIssues(d, m.prospect, await loadOutreach(), m.own);
  const r = await db.plotMail.updateMany({ where: { id, status: { in: [...OPEN, "dropped"] } }, data: { ...d, details: d.details as object[], issues, status: "draft", readAt: null, checkedAt: null } });
  return r.count ? { ok: true, issues } : no(409, `deze mail staat op ${m.status} en kan niet meer veranderen`);
}
/**
 * Their own listing as the picture of this mail, or null to take it off again. Our standard paragraphs change with it, and
 * the mail is unread again: Claude looks at the picture and reads the words before it may go.
 */
export async function setOwnStill(id: string, b: Record<string, unknown> | null): Promise<Result<{ issues: string[]; caption: string | null; body: string }>> {
  const m = await findMail(id);
  if (!m) return no(404, "onbekende mail");
  if (m.prospect.language !== "en") return no(400, "een eigen beeld kan alleen bij een Engelse mail");
  const jpeg = Buffer.from(typeof b?.jpegBase64 === "string" ? b.jpegBase64 : "", "base64");
  const c = b ? await checkOwnStill(b, jpeg) : null;
  if (c && !c.ok) return no(400, c.error);
  const own = c && { place: c.place, placed: c.placed, height: c.height, listedAcres: c.listedAcres, officialAcres: c.officialAcres, parcelIds: c.parcelIds, proof: c.proof };
  const body = swapStandard(m.body, !!own), issues = mailIssues({ ...m, body }, m.prospect, await loadOutreach(), own);
  const done = await db.$transaction(async (tx) => {
    // The mail first: once the sender has claimed it, its words and picture stay what they were.
    const r = await tx.plotMail.updateMany({ where: { id, status: { in: OPEN }, body: m.body }, data: { body, issues, status: "draft", readAt: null, checkedAt: null } });
    if (!r.count) return false;
    if (own) await tx.plotMailStill.upsert({ where: { mailId: id }, create: { mailId: id, jpeg, ...own }, update: { jpeg, ...own, createdAt: new Date() } });
    else await tx.plotMailStill.deleteMany({ where: { mailId: id } });
    return true;
  });
  return done ? { ok: true, issues, caption: own ? ownCaption(own.place, own.placed) : null, body } : no(409, `deze mail staat op ${m.status} of veranderde net: kijk opnieuw`);
}
export const ownStillJpeg = async (id: string): Promise<Buffer | null> => (await db.plotMailStill.findUnique({ where: { mailId: id }, select: { jpeg: true } }))?.jpeg ?? null;

export async function dropMail(id: string): Promise<Result<object>> {
  const r = await db.plotMail.updateMany({ where: { id, status: { in: OPEN } }, data: { status: "dropped" } });
  return r.count ? { ok: true } : no(409, "deze mail bestaat niet of is al weg");
}

// ---- the checks with a network
export type PageFetch = (url: string) => Promise<string | null>;
export const UA = "PlotFlightBot/0.1 (+https://plotflight.com; respects robots.txt)";
/** One public page, only where robots.txt allows it; null when it cannot be read. */
export const realPage: PageFetch = async (url) => {
  const get = async (u: string, maxBytes: number) => { const r = await safeFetch(u, { headers: { "user-agent": UA }, maxBytes, truncate: true }); return { ok: r.ok, status: r.status, body: r.body.toString("utf8") }; };
  try {
    const u = new URL(url), robots = await get(`${u.origin}/robots.txt`, 100_000).catch(() => null);
    if (robots?.ok && !robotsAllows(robots.body, u.pathname + u.search)) return null;
    const r = await get(url, 1_500_000);
    return r.ok ? r.body : null;
  } catch { return null; }
};
export interface CheckDeps { mx?: MxLookup; page?: PageFetch }

/** Domains that hard-bounced a mail of ours: never tried again. */
export const plotBouncedDomains = async () =>
  new Set((await db.plotSendEvent.findMany({ where: { kind: "hard_bounce", recipient: { not: null } }, select: { recipient: true } })).map((r) => domainOfEmail(r.recipient!)));
/** Is this address really shown (not hidden) on this page of their own site, and may we use it? Null = yes. */
export function publishedIssue(html: string, url: string, email: string): string | null {
  const seen = addressesOnPage(html, url).find((a) => a.email === email);
  if (!seen || scoreAddress([{ where: seen.where, contactPage: /contact/i.test(url) }]) < ADDRESS_MIN_SCORE) return "het adres staat niet zichtbaar op de opgegeven pagina van hun eigen site";
  return hasNoSolicitNotice(visibleText(html)) ? "hun pagina vraagt om geen ongevraagde mails te sturen" : null;
}

/** The address: syntax, MX, no bounced domain, and really published (not hidden) on their own page. Null = fine. */
async function addressCheck(p: WithProspect["prospect"], o: CheckDeps, now: Date): Promise<string | null> {
  const v = await verifyAddress(p, { mx: o.mx, bouncedDomains: await plotBouncedDomains() });
  let why = v.ok ? null : v.reason;
  if (v.ok) {
    const html = await (o.page ?? realPage)(p.sourceUrl);
    if (html === null) return "de pagina met het adres is nu niet te lezen (site of robots.txt)";
    why = publishedIssue(html, p.sourceUrl, p.email);
  } else if (!v.permanent) return v.reason;
  await db.plotProspect.update({ where: { id: p.id }, data: { verifiedAt: now, verifyNote: why ?? "ok", ...(v.ok && v.mailHost ? { mailHost: v.mailHost } : {}) } });
  return why;
}

/** Why this prospect must not get a mail at all (no network), or null. */
async function prospectBlock(p: WithProspect["prospect"], s: OutreachSettings): Promise<string | null> {
  const g = countryGate(p, s);
  if (!g.ok) return g.reason;
  if (p.status !== "new") return `prospect staat op ${p.status}`;
  if (await isSuppressed(p.email)) return "afgemeld of geblokkeerd";
  if (await customerOrder(p.email)) return "is al klant: geen koude mail";
  return null;
}

/** Every check on one mail; the details' quotes are looked up on their source pages. Empty = it may go. */
export async function fullCheck(m: WithProspect, o: CheckDeps = {}, now = new Date()): Promise<string[]> {
  const s = await loadOutreach(), out = mailIssues(m, m.prospect, s, m.own);
  const block = await prospectBlock(m.prospect, s);
  if (block) out.push(block);
  if (out.length) return out;   // no page is fetched for a draft that fails anyway
  const addr = await addressCheck(m.prospect, o, now);
  if (addr) out.push(addr);
  for (const d of cleanDetails(m.details)) {
    const html = await (o.page ?? realPage)(d.sourceUrl);
    if (html === null) out.push(`bron nu niet te lezen: ${d.sourceUrl}`);
    else if (!quoteOnPage(d.quote, html)) out.push(`het citaat "${d.quote.slice(0, 60)}" staat niet op ${d.sourceUrl}`);
  }
  return out;
}

async function judge(m: WithProspect, o: CheckDeps, now: Date): Promise<string[]> {
  const issues = await fullCheck(m, o, now);
  // Only the very text that was checked: an edit in between leaves it a draft.
  await db.plotMail.updateMany({ where: { id: m.id, status: { in: OPEN }, subject: m.subject, body: m.body, readAt: m.readAt }, data: { status: issues.length ? "held" : "approved", issues, checkedAt: now } });
  return issues;
}

/** Claude read this text ({ read: true }): the checks decide. Fails = held, with every reason. */
export async function approveMail(id: string, read: unknown, o: CheckDeps & { now?: Date } = {}): Promise<Result<{ status: string; issues: string[] }>> {
  if (read !== true) return no(400, "lees de mail eerst helemaal en stuur { \"read\": true }");
  const now = o.now ?? new Date();
  const r = await db.plotMail.updateMany({ where: { id, status: { in: ["draft", "held"] } }, data: { readAt: now } });
  const m = r.count ? await findMail(id) : null;
  if (!m) return no(409, "deze mail bestaat niet of wacht niet op nalezen");
  const issues = await judge(m, o, now);
  return { ok: true, status: issues.length ? "held" : "approved", issues };
}

// ------------------------------------------------------------------ suppression
/** Never again to this address; every open mail to it is cancelled. */
export async function suppressPlot(email: string, reason: string, status?: "unsubscribed" | "bounced" | "complained"): Promise<void> {
  const e = email.trim().toLowerCase();
  if (!e) return;
  await db.plotSuppression.upsert({ where: { email: e }, create: { email: e, reason }, update: {} });
  const p = await db.plotProspect.findUnique({ where: { email: e }, select: { id: true } });
  if (!p) return;
  if (status) await db.plotProspect.update({ where: { id: p.id }, data: { status } });
  await db.plotMail.updateMany({ where: { prospectId: p.id, status: { in: OPEN } }, data: { status: "cancelled" } });
}
const eventOnce = async (kind: string, mailId: string | null, recipient: string, at: Date, detail = "") => {
  if (mailId && (await db.plotSendEvent.findFirst({ where: { mailId, kind } }))) return;
  await event(kind, { mailId, recipient, detail, at });
};
/** The one-click link (RFC 8058) or its button. */
export async function unsubscribeToken(token: string, now = new Date()): Promise<boolean> {
  if (!/^[A-Za-z0-9_-]{10,64}$/.test(token)) return false;
  const m = await db.plotMail.findUnique({ where: { unsubToken: token }, include: { prospect: true } });
  if (!m) return false;
  await suppressPlot(m.prospect.email, "afmeldlink", "unsubscribed");
  await eventOnce("unsubscribe", m.id, m.prospect.email, now);
  return true;
}

// ------------------------------------------------------------------ sending
/** Today's place in the warm-up. A claimed mail counts at once, also when its result is unknown. */
export async function budget(now = new Date()): Promise<{ day: number; cap: number; used: number; left: number }> {
  const today = sendingDay(now);
  const [past, used] = await Promise.all([
    db.plotMail.groupBy({ by: ["sendDay"], where: { sentAt: { not: null }, sendDay: { lt: today } }, _count: { _all: true }, orderBy: { sendDay: "asc" } }),
    db.plotMail.count({ where: { sendDay: today } }),
  ]);
  const day = warmupDay(past.map((r) => r._count._all)), cap = warmupCap(day);
  return { day, cap, used, left: Math.max(0, cap - used) };
}

/** What the finder works for: the cap of the next sending day (today when nothing left yet), and the mails that wait for it. */
export async function sendingStock(now = new Date()): Promise<{ cap: number; approved: number; drafts: number }> {
  const [days, approved, drafts] = await Promise.all([
    db.plotMail.groupBy({ by: ["sendDay"], where: { sentAt: { not: null }, sendDay: { lte: sendingDay(now) } }, _count: { _all: true }, orderBy: { sendDay: "asc" } }),
    db.plotMail.count({ where: { status: "approved" } }), db.plotMail.count({ where: { status: "draft" } }),
  ]);
  return { cap: warmupCap(warmupDay(days.map((r) => r._count._all))), approved, drafts };
}

/** Did the mail certainly not leave? Only then may it go back in the queue; a connection lost mid-message may have sent it. */
export function certainlyNotSent(e: unknown): boolean {
  const x = e as { code?: string; command?: string; responseCode?: number };
  return ["EAUTH", "EDNS", "ETLS", "EENVELOPE", "EMESSAGE", "ECONFIG"].includes(x.code ?? "") || x.command === "CONN" || (x.responseCode ?? 0) >= 400;
}

/** With or without the still: half each, stable per prospect, stored with the claim. Only English has a caption, so only English mails are in the test. */
const variantOf = (m: WithProspect) => (m.own ? "own" : m.prospect.language === "en" ? plotVariant(m.prospectId) : null);

export interface TickDeps extends CheckDeps { now?: Date; dryRun?: boolean; transport?: () => Promise<Transport>; notify: (t: string) => Promise<void>; rand?: () => number }
/** One pass (every 5 minutes): at most one mail. */
export async function sendPlotTick(o: TickDeps): Promise<{ sent: number; reasons: string[] }> {
  const now = o.now ?? new Date(), dryRun = o.dryRun ?? config.dryRun;
  const s = await loadOutreach();
  if (s.enabled && !dryRun) await applyHealth(now, o.notify);
  const reasons = await plotGate(now, dryRun);
  if (reasons.length) return { sent: 0, reasons };
  const stop = (why: string) => ({ sent: 0, reasons: [why] });
  // Mails read earlier but held (no address yet, a page that did not answer) get another look, a few at a time.
  const again = await db.plotMail.findMany({ where: { status: "held", readAt: { not: null }, OR: [{ checkedAt: null }, { checkedAt: { lt: new Date(now.getTime() - 6 * 3_600_000) } }] }, include: { prospect: true, own: OWN }, orderBy: { createdAt: "asc" }, take: 2 });
  for (const m of again) await judge(m, o, now);

  const st = await loadState();
  if (st.nextSendAt && Date.parse(st.nextSendAt) > now.getTime()) return stop("wacht op de tussenpoos");
  if ((await budget(now)).left <= 0) return stop("dagplafond bereikt");
  const queue = await db.plotMail.findMany({ where: { status: "approved" }, include: { prospect: true, own: OWN }, orderBy: { createdAt: "asc" }, take: 200 });
  let pick: WithProspect | null = null, checked = 0;
  for (const m of queue) {
    if (!inWorkingHours(now, m.prospect.timeZone, HOURS)) continue;
    // The rules again, on the text and the person as they are now.
    const block = [...mailIssues(m, m.prospect, s, m.own), await prospectBlock(m.prospect, s)].filter((x): x is string => !!x);
    const fresh = m.prospect.verifyNote === "ok" && !!m.prospect.verifiedAt && now.getTime() - m.prospect.verifiedAt.getTime() < VERIFY_TTL_MS;
    if (!block.length && !fresh) {
      if (checked++ >= 3) break;
      const why = await addressCheck(m.prospect, o, now);
      if (why) block.push(why);
    }
    if (block.length) { await db.plotMail.updateMany({ where: { id: m.id, status: "approved" }, data: { status: "held", issues: block, checkedAt: now } }); continue; }
    pick = m;
    break;
  }
  if (!pick) return stop(queue.length ? "niemand in werkuren (9 tot 17 uur bij de ontvanger, werkdagen)" : "geen goedgekeurde mails in de wachtrij");

  const m = pick, variant = variantOf(m), token = m.unsubToken ?? randomBytes(18).toString("base64url");
  let claimed = false;
  await updateSetting<OutreachState>(STATE_KEY, async (cur) => {
    const c = cur ?? {};
    // Everything that may have changed since the gate, under the lock: the pause, the switch, the gap and the budget.
    if (c.paused || (c.nextSendAt && Date.parse(c.nextSendAt) > now.getTime()) || !(await loadOutreach()).enabled || (await budget(now)).left <= 0) return c;
    claimed = (await db.plotMail.updateMany({ where: { id: m.id, status: "approved", subject: m.subject, body: m.body }, data: { status: "sending", claimedAt: now, sendDay: sendingDay(now), unsubToken: token, variant } })).count === 1;
    return claimed ? { ...c, nextSendAt: new Date(now.getTime() + nextGapMs(GAP, o.rand)).toISOString() } : c;
  });
  if (!claimed) return stop("een andere ronde was eerder");
  const back = async (why: string) => {
    await db.plotMail.update({ where: { id: m.id }, data: { status: "approved", sendDay: null, claimedAt: null } });
    await event("error", { mailId: m.id, recipient: m.prospect.email, detail: why, at: now });
    return stop(`fout bij verzenden: ${why.slice(0, 160)}`);
  };
  let t: Transport;
  try { t = await (o.transport ?? (() => smtpTransport(BOX)))(); } catch (e) { return back(String((e as Error).message)); }
  let messageId: string | null;
  try {
    const jpeg = m.own ? await ownStillJpeg(m.id) : null;
    messageId = (await deliver(t, buildPlotMessage({ to: m.prospect.email, from: BOX.address, subject: m.subject, body: m.body, token, mailId: m.id, language: m.prospect.language, region: m.prospect.region, variant, own: m.own && jpeg ? { ...m.own, jpeg } : null, s }), dryRun)).messageId ?? null;
  } catch (e) {
    const why = String((e as Error).message);
    if (certainlyNotSent(e)) return back(why);
    // Unknown whether it left: it stays "sending", is shown on the dashboard and is never sent again.
    await event("error", { mailId: m.id, recipient: m.prospect.email, detail: `onbekend of ze vertrokken is: ${why}`, at: now });
    return stop(`onbekend of de mail vertrokken is (${why.slice(0, 120)}); niet opnieuw verstuurd`);
  }
  await db.plotMail.update({ where: { id: m.id }, data: { status: "sent", sentAt: now, messageId } });
  await event("sent", { mailId: m.id, recipient: m.prospect.email, at: now });
  // Not over an opt-out that came in while the mail was leaving.
  await db.plotProspect.updateMany({ where: { id: m.prospectId, status: "new" }, data: { status: "mailed" } });
  return { sent: 1, reasons: [] };
}

// ------------------------------------------------------------------ the inbox
export interface RawMail { key: string; raw: string; at: Date }
export interface PlotReader {
  /** Messages of the last 14 days that are not in `known`, read without marking them. `more` = the rest comes next round. */
  read: (known: Set<string>) => Promise<{ mails: RawMail[]; more: boolean }>;
  markSeen: (keys: string[]) => Promise<void>;
}
const PER_ROUND = 100;
async function withInbox<T>(fn: (c: import("imapflow").ImapFlow, validity: string) => Promise<T>): Promise<T> {
  const { ImapFlow } = await import("imapflow");
  const e = process.env;
  const c = new ImapFlow({ host: e[BOX.imapHostEnv!]!, port: 993, secure: true, auth: { user: e[BOX.imapUserEnv!]!, pass: e[BOX.imapPassEnv!]! }, logger: false });
  c.on("error", () => undefined);   // a dropped connection rejects the running call; it must not take the process down
  await c.connect();
  try {
    const lock = await c.getMailboxLock("INBOX");
    try { return await fn(c, String(c.mailbox ? c.mailbox.uidValidity : "0")); } finally { lock.release(); }
  } finally { await c.logout().catch(() => undefined); }
}
export const realReader: PlotReader = {
  // Not "unseen only": a bounce or opt-out that somebody opened in Gmail before us still counts.
  read: (known) => withInbox(async (c, v) => {
    const found = (await c.search({ since: new Date(Date.now() - 14 * DAY) }, { uid: true })) || [];
    const fresh = found.filter((u) => !known.has(`${v}:${u}`));
    const mails: RawMail[] = [];
    if (fresh.length) for await (const m of c.fetch(fresh.slice(0, PER_ROUND).join(","), { source: { maxLength: 300_000 }, uid: true, internalDate: true }, { uid: true }))
      if (m.source) mails.push({ key: `${v}:${m.uid}`, raw: m.source.toString("utf8"), at: new Date(m.internalDate ?? Date.now()) });
    return { mails, more: fresh.length > PER_ROUND };
  }),
  markSeen: (keys) => withInbox(async (c, v) => {
    const uids = keys.filter((k) => k.startsWith(`${v}:`)).map((k) => k.slice(v.length + 1));
    if (uids.length) await c.messageFlagsAdd(uids.join(","), ["\\Seen"], { uid: true });
  }),
};

/** Which of our sent mails a message is about: its id, the opt-out token, the Message-ID it answers, the address, the firm's domain. */
async function target(m: ReturnType<typeof readInbound>) {
  const include = { prospect: true } as const, sent = { sentAt: { not: null } } as const, orderBy = { sentAt: "desc" } as const;
  const byId = m.mailId ? await db.plotMail.findUnique({ where: { id: m.mailId }, include }) : m.token ? await db.plotMail.findUnique({ where: { unsubToken: m.token }, include }) : null;
  if (byId) return byId;
  const byRef = m.refs.length ? await db.plotMail.findFirst({ where: { messageId: { in: m.refs } }, include }) : null;
  if (byRef) return byRef;
  const email = (m.recipient ?? m.from).toLowerCase();
  const exact = email ? await db.plotMail.findFirst({ where: { ...sent, prospect: { email } }, include, orderBy }) : null;
  if (exact || m.recipient || !m.from) return exact;
  const k = firmKey(m.from);
  return "domain" in k && k.domain ? db.plotMail.findFirst({ where: { ...sent, prospect: { email: { endsWith: `@${k.domain}` } } }, include, orderBy }) : null;
}

/** One message: what it changes, and what it is called on the dashboard. Safe to run twice. */
async function handleInbound(r: RawMail): Promise<string> {
  const m = readInbound(r.raw), mail = await target(m), to = mail?.prospect.email ?? null;
  const order = m.from ? await customerOrder(m.from) : null;
  let kind = "unknown";
  if (m.kind === "hard_bounce" || m.kind === "soft_bounce") {
    if (mail && to) {
      kind = "bounce";
      await eventOnce(m.kind, mail.id, to, r.at, m.detail);
      if (m.kind === "hard_bounce") await suppressPlot(to, "harde bounce", "bounced");
    }
  } else if (m.kind === "complaint") {
    if (mail && to) { kind = "complaint"; await eventOnce("complaint", mail.id, to, r.at); await suppressPlot(to, "spamklacht", "complained"); }
  } else if (m.kind === "unsubscribe") {
    if (m.from) await suppressPlot(m.from, "vroeg om te stoppen", "unsubscribed");
    if (mail && to) { await suppressPlot(to, "vroeg om te stoppen", "unsubscribed"); await eventOnce("unsubscribe", mail.id, to, r.at); }
    kind = order ? "customer" : mail ? "unsubscribe" : "unknown";
  } else if (m.kind === "reply") {
    if (mail && to) { await eventOnce("reply", mail.id, to, r.at); await db.plotProspect.updateMany({ where: { id: mail.prospectId, status: { in: ["new", "mailed"] } }, data: { status: "replied" } }); }
    kind = order ? "customer" : mail ? "reply" : "unknown";
  } else if (m.kind === "auto_reply") kind = mail ? "auto_reply" : "unknown";
  else if (m.kind === "report") kind = "report";
  const row = { kind, from: m.from.slice(0, 254), subject: m.subject.replace(/\u0000/g, "").slice(0, 300), text: (m.text || m.detail).replace(/\u0000/g, ""), prospectId: mail?.prospectId ?? null, mailId: mail?.id ?? null, orderId: order?.id ?? null, receivedAt: r.at };
  await db.plotInbound.upsert({ where: { key: r.key }, create: { key: r.key, ...row }, update: {} });
  return kind;
}

/** Kinds that are done once processed and are marked read; an answer, a customer and anything unknown stay unread in Gmail. */
const DONE = new Set(["bounce", "unsubscribe", "complaint"]);
export async function processPlotInbox(o: { reader?: PlotReader; now?: Date; dryRun?: boolean; digest: (t: string) => Promise<void> }): Promise<{ counts: Record<string, number>; error: string | null }> {
  const now = o.now ?? new Date(), reader = o.reader ?? realReader, counts: Record<string, number> = {}, done: string[] = [];
  let error: string | null = null, more = false;
  try {
    const known = new Set((await db.plotInbound.findMany({ where: { receivedAt: { gte: new Date(now.getTime() - 30 * DAY) } }, select: { key: true } })).map((x) => x.key));
    const r = await reader.read(known);
    more = r.more;
    for (const raw of r.mails) {
      try {
        const kind = await handleInbound(raw);
        counts[kind] = (counts[kind] ?? 0) + 1;
        if (DONE.has(kind)) done.push(raw.key);
      } catch (e) { error = `bericht niet verwerkt: ${String((e as Error).message).slice(0, 150)}`; }   // not stored, so tried again next round
    }
  } catch (e) { error = String((e as Error).message).slice(0, 200); }
  if (done.length && !(o.dryRun ?? config.dryRun)) await reader.markSeen(done).catch(() => undefined);   // cosmetic: they are stored already
  await patchState({ inboxError: error, ...(!error && !more ? { inboxReadAt: now.toISOString() } : {}) });
  const parts = ([["customer", "van een klant"], ["reply", "van een aangeschreven bedrijf"], ["unknown", "onbekend"]] as const).filter(([k]) => counts[k]).map(([k, l]) => `${counts[k]} ${l}`);
  if (parts.length) await o.digest(`PlotFlight-inbox: ${parts.join(", ")}. Lezen: Proeven → PlotFlight → Mails.`).catch(() => undefined);
  return { counts, error };
}
export async function markHandled(id: string, now = new Date()): Promise<boolean> {
  return (await db.plotInbound.updateMany({ where: { id }, data: { handledAt: now } })).count > 0;
}

/** The task every 20 minutes: the login proof when it is missing or a day old, then the inbox. Nothing without variables. */
export async function mailboxRound(o: { now?: Date; digest: (t: string) => Promise<void>; reader?: PlotReader; verify?: () => Promise<unknown>; dns?: DnsLookup }): Promise<{ skipped?: string; counts?: Record<string, number>; error?: string | null }> {
  const env = mailboxEnv(), now = o.now ?? new Date();
  if (!env.smtp) return { skipped: `mailbox nog niet gekoppeld: ${env.missing.join(", ")}` };
  const st = await loadState();
  if (!loginOk(st, env) || !st.dns?.ok || now.getTime() - Date.parse(st.login!.at) > LOGIN_MAX_AGE_MS) await testMailbox({ verify: o.verify, dns: o.dns, now });
  // Mails of strangers are not kept for ever (the site promises 12 months for requests too).
  await db.plotInbound.deleteMany({ where: { receivedAt: { lt: new Date(now.getTime() - 365 * DAY) } } });
  return env.imap ? processPlotInbox({ reader: o.reader, now, digest: o.digest }) : { skipped: `geen IMAP: ${env.missing.join(", ")}` };
}

// ------------------------------------------------------------------ dashboard
export async function outreachView(now = new Date()) {
  const [settings, st, reasons, today, queue, open, stuck, inbox, waiting, suppressed, events, prospects, known, tested, answers, feed] = await Promise.all([
    loadOutreach(), loadState(), plotGate(now), budget(now),
    db.plotMail.count({ where: { status: "approved" } }),
    db.plotMail.findMany({ where: { status: { in: OPEN } }, include: { prospect: true, own: OWN }, orderBy: { createdAt: "asc" }, take: 60 }),
    db.plotMail.findMany({ where: { status: "sending", claimedAt: { lt: new Date(now.getTime() - 15 * 60_000) } }, include: { prospect: true, own: OWN } }),
    db.plotInbound.findMany({ where: { kind: { in: ["customer", "reply", "unknown", "auto_reply"] } }, orderBy: { receivedAt: "desc" }, take: 40 }),
    db.plotInbound.count({ where: { kind: { in: ["customer", "reply", "unknown"] }, handledAt: null } }),
    db.plotSuppression.count(),
    db.plotSendEvent.groupBy({ by: ["kind"], _count: { _all: true } }),
    db.plotProspect.groupBy({ by: ["status"], _count: { _all: true } }),
    db.plotProspect.findMany({ select: { name: true, email: true, website: true, status: true }, orderBy: { createdAt: "asc" } }),
    db.plotMail.findMany({ where: { sentAt: { not: null }, variant: { not: null } }, select: { id: true, variant: true } }),
    db.plotSendEvent.findMany({ where: { kind: "reply", mailId: { not: null } }, select: { mailId: true } }),
    getSetting<{ last?: object }>(FEED_KEY),
  ]);
  const answered = new Set(answers.map((e) => e.mailId));
  const half = (v: string) => { const x = tested.filter((m) => m.variant === v); return { sent: x.length, replies: x.filter((m) => answered.has(m.id)).length }; };
  const n = (k: string) => events.find((e) => e.kind === k)?._count._all ?? 0;
  const line = (m: (typeof open)[number]) => ({
    id: m.id, status: m.status, to: m.prospect.email, name: m.prospect.name, country: m.prospect.country, local: localClock(now, m.prospect.timeZone).label, workingNow: inWorkingHours(now, m.prospect.timeZone, HOURS),
    subject: m.subject, body: m.body, details: cleanDetails(m.details), issues: m.issues as string[], read: !!m.readAt,
    // What the recipient gets besides these words: Claude reads the caption with the draft.
    variant: m.variant ?? variantOf(m), caption: m.own ? ownCaption(m.own.place, m.own.placed) : (m.variant ?? variantOf(m)) === "still" ? caption(stillFor(m.prospect.region, `${m.subject}\n${m.body}`)) : null,
    own: m.own,
  });
  return {
    status: !settings.enabled ? "off" : reasons.length ? "waiting" : "on",
    reasons: reasons.filter((r) => settings.enabled || r !== "de schakelaar staat uit"),
    settings, mailbox: { address: BOX.address, login: st.login ?? null, dns: st.dns ?? null, inboxReadAt: st.inboxReadAt ?? null, inboxError: st.inboxError ?? null }, paused: st.paused ?? null,
    today, totals: { sent: n("sent"), hardBounces: n("hard_bounce"), softBounces: n("soft_bounce"), complaints: n("complaint"), unsubscribes: n("unsubscribe"), replies: n("reply"), errors: n("error") },
    queue, suppressed, prospects: Object.fromEntries(prospects.map((p) => [p.status, p._count._all])), mails: open.map(line), unknownResult: stuck.map(line), known, inbox, waiting, feed: feed?.last ?? null,
    /** The test with and without the picture, and the standard paragraphs for the next drafts. */
    ab: { still: half("still"), plain: half("plain"), own: half("own") }, standard: Object.fromEntries(NOUNS.map((x) => [x, standardText(x)])), at: now.toISOString(),
  };
}
