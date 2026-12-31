// Crash Explainer sending (Jarne, 15 Dec: about 150 e-mails a day, several countries, automatic after his review of the
// first 10). Built so that nothing can go out until Jarne has bought the domains and mailboxes and switched it on:
//  - gate: the setting `sending`, a postal address, DRY_RUN off, at least one started and healthy mailbox, no global
//    pause, and Jarne's Approve on the first review card. `deliver()` refuses on its own under DRY_RUN as a second lock;
//  - mailbox pool: up to 6 mailboxes on separate sending domains; the DB holds only env var NAMES, the SMTP/IMAP
//    passwords are Railway variables;
//  - warm-up: per mailbox per weekday 10 -> 50 over ~25 sending days (configurable), total target 150 a day;
//  - pacing: one e-mail per mailbox per tick with a random gap, only Mon-Fri inside the RECIPIENT's working hours;
//  - safety (22 Dec, lib/crashBounces.ts): address bounces >= 4 and > 3% in 7 days, > 10% after 20 mails or 3 in 24 h;
//    3 policy rejections in 48 h; any spam complaint in 24 h or 3 provider errors pause a mailbox (and a whole domain on
//    the same numbers); total bounce > 5% (5+ bounces) pauses everything. Only a pause sends one urgent() line; an
//    address-bounce pause lifts itself once the cause is handled (autoResume, one digest line);
//  - every e-mail: plain text, no tracking, List-Unsubscribe (mailto + one-click HTTPS, RFC 8058) recorded on the Brain.
import { randomBytes } from "node:crypto";
import { config } from "../config.js";
import { db, getSetting, setSetting } from "../db.js";
import { leadGate, leadTimeZone } from "./crashCountries.js";
import { PF_SOURCE, REVIEW_KIND, canSend, complianceIssues, crashSiteUrl, DRAFTS_APPROVE_THEMSELVES, finishEmail, firstReviewApproved, leadPages, loadSettings, suppress } from "./crashExplainer.js";
import { type InlineStill, followUpMail, isNewMail, stillParts } from "./crashNewMail.js";
import { type DraftVariant, FOLLOW_UP_BUSINESS_DAYS, followUpDue, followUpEmail, isOffDay } from "./crashMail.js";
import { type LeadPages, type MxLookup, bouncedDomains, checkLead, recheckQueue } from "./crashVerify.js";
import { type Bucket, CLASS_NL, HIGH_RISK, type Stats, autoResumable, bounceBuckets, classifyBounce, globalAutoResumable, globalPauseReason, HOLD_NL, holdForHost, hostBounceRate, matchRank, pauseCheck, pauseReason, sendRisk } from "./crashBounces.js";
import { loadPfSettings, pfOutreachGate, splitDailyBudget } from "./productFailure.js";

export const SENDING_KEY = "crashExplainer.sending";
export const UNSUB_PLACEHOLDER = "{{UNSUBSCRIBE_URL}}";
export const MAX_MAILBOXES = 6;

export interface SendingConfig {
  /** Total cold e-mails a day over all mailboxes once warmed up (Jarne: about 150). */
  dailyTarget: number;
  /** Warm-up curve per mailbox: first sending day, cap reached on day `rampDays`. */
  startPerMailbox: number;
  capPerMailbox: number;
  rampDays: number;
  /** Recipient's local working hours, [start, end). */
  workStartHour: number;
  workEndHour: number;
  /** Random gap between two e-mails from one mailbox. */
  minGapMin: number;
  maxGapMin: number;
  globalPause: boolean;
  globalPauseReason: string | null;
  /** Set when Jarne lifts the global pause (17 Dec): the all-mailbox numbers are judged from then on. */
  globalHealthFrom: string | null;
}

export const SENDING_DEFAULTS: SendingConfig = {
  dailyTarget: 150, startPerMailbox: 10, capPerMailbox: 50, rampDays: 25,
  workStartHour: 9, workEndHour: 17, minGapMin: 4, maxGapMin: 11,
  globalPause: false, globalPauseReason: null, globalHealthFrom: null,
};

const int = (v: unknown, def: number, lo: number, hi: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : def;
};

export function sendingConfig(raw: Record<string, unknown> | null | undefined): SendingConfig {
  const r = raw ?? {}, d = SENDING_DEFAULTS;
  const startPerMailbox = int(r.startPerMailbox, d.startPerMailbox, 1, 50);
  const workStartHour = int(r.workStartHour, d.workStartHour, 6, 12);
  const minGapMin = int(r.minGapMin, d.minGapMin, 2, 60);
  return {
    dailyTarget: int(r.dailyTarget, d.dailyTarget, 1, 300),
    startPerMailbox,
    capPerMailbox: Math.max(startPerMailbox, int(r.capPerMailbox, d.capPerMailbox, 1, 50)),   // never above 50 per mailbox
    rampDays: int(r.rampDays, d.rampDays, 2, 60),
    workStartHour,
    workEndHour: Math.max(workStartHour + 2, int(r.workEndHour, d.workEndHour, 12, 20)),
    minGapMin,
    maxGapMin: Math.max(minGapMin, int(r.maxGapMin, d.maxGapMin, 2, 120)),
    globalPause: r.globalPause === true,
    globalPauseReason: typeof r.globalPauseReason === "string" ? r.globalPauseReason.slice(0, 300) : null,
    globalHealthFrom: typeof r.globalHealthFrom === "string" && !Number.isNaN(Date.parse(r.globalHealthFrom)) ? r.globalHealthFrom : null,
  };
}
export const loadSendingConfig = async () => sendingConfig(await getSetting<Record<string, unknown>>(SENDING_KEY));
export async function saveSendingConfig(patch: Record<string, unknown>): Promise<SendingConfig> {
  const next = sendingConfig({ ...(await loadSendingConfig()), ...patch });
  await setSetting(SENDING_KEY, next);
  return next;
}

// ------------------------------------------------------------------ warm-up and pacing (pure)
const DAY = 86_400_000;
const utcDay = (d: Date) => Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
const isWeekdayUtc = (t: number) => { const w = new Date(t).getUTCDay(); return w !== 0 && w !== 6; };

/** Sending day number of the warm-up: weekdays from the start date up to and including today; 0 before the start. */
export function warmupDay(start: Date | null | undefined, now: Date): number {
  if (!start) return 0;
  const a = utcDay(start), b = utcDay(now);
  if (b < a) return 0;
  let n = 0;
  for (let t = a; t <= b; t += DAY) if (isWeekdayUtc(t)) n++;
  return n;
}

/** Cold e-mails one mailbox may send on warm-up day `day`: start on day 1, linear to the cap on day `rampDays`. */
export function warmupCap(day: number, c: Pick<SendingConfig, "startPerMailbox" | "capPerMailbox" | "rampDays">): number {
  if (day <= 0) return 0;
  if (day >= c.rampDays) return c.capPerMailbox;
  return Math.min(c.capPerMailbox, Math.round(c.startPerMailbox + ((c.capPerMailbox - c.startPerMailbox) * (day - 1)) / (c.rampDays - 1)));
}

/** Today's plan per mailbox, trimmed so the total never exceeds the daily target. */
export function dailyPlan(mailboxes: { address: string; warmupStart: Date | null; active: boolean }[], now: Date, c: SendingConfig): Record<string, number> {
  const out: Record<string, number> = {};
  let left = isWeekdayUtc(utcDay(now)) ? c.dailyTarget : 0;
  for (const m of mailboxes) {
    const cap = m.active ? warmupCap(warmupDay(m.warmupStart, now), c) : 0;
    out[m.address] = Math.max(0, Math.min(cap, left));
    left -= out[m.address];
  }
  return out;
}

/** Weekday and hour at the recipient. */
export function localClock(now: Date, timeZone: string): { weekday: number; hour: number; minute: number; label: string } {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now).map((p) => [p.type, p.value]));
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday);
  return { weekday, hour: Number(parts.hour), minute: Number(parts.minute), label: `${parts.weekday} ${parts.hour}:${parts.minute}` };
}

/** Monday to Friday, inside [workStartHour, workEndHour) at the recipient. Never weekends or the recipient's holidays (`isOffDay`). */
export function inWorkingHours(now: Date, timeZone: string, c: Pick<SendingConfig, "workStartHour" | "workEndHour">): boolean {
  const l = localClock(now, timeZone);
  return l.weekday >= 1 && l.weekday <= 5 && l.hour >= c.workStartHour && l.hour < c.workEndHour && !isOffDay(now, timeZone);
}

export const nextGapMs = (c: Pick<SendingConfig, "minGapMin" | "maxGapMin">, rand: () => number = Math.random) =>
  Math.round((c.minGapMin + (c.maxGapMin - c.minGapMin) * rand()) * 60_000);

// ------------------------------------------------------------------ health (pure)
// 22 Dec (Jarne: "niet elke keer stilvallen"): the rule and the bounce classes live in lib/crashBounces.ts.
export { HARD_BOUNCE_MAX, MIN_SAMPLE, TOTAL_BOUNCE_MAX, globalPauseReason, pauseReason, type Stats } from "./crashBounces.js";

// ------------------------------------------------------------------ the message (pure)
// 15 Dec: the opt-out link is on crashexplainer.com (the sending domain), not the Brain's own address
export const unsubscribeUrl = (token: string, base = crashSiteUrl()) => `${base.replace(/\/$/, "")}/crash-explainer/u/${encodeURIComponent(token)}`;

/** RFC 2369 + RFC 8058: a mailto and a one-click HTTPS address. */
// 21 Dec audit: the header defaulted to the Brain's Railway address while the body link was on crashexplainer.com; both
// are now the same link on the sending domain (Gmail/Yahoo show the header as their unsubscribe button).
export function listUnsubscribeHeaders(mailbox: string, token: string, base = crashSiteUrl()): Record<string, string> {
  return {
    "List-Unsubscribe": `<mailto:${mailbox}?subject=${encodeURIComponent(`unsubscribe ${token}`)}>, <${unsubscribeUrl(token, base)}>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}

/** The opt-out link filled in; an older draft without the placeholder gets the line appended. */
export function renderForSend(body: string, url: string): string {
  if (body.includes(UNSUB_PLACEHOLDER)) return body.replaceAll(UNSUB_PLACEHOLDER, url);
  return `${body.trimEnd()}\nUnsubscribe with one click: ${url}`;
}

export interface OutgoingMessage {
  from: string; to: string; subject: string; text: string;
  headers: Record<string, string>;
  /** Only the new first mail with its still (29 Dec, lib/crashNewMail.ts); every other mail stays plain text. */
  html?: string; attachments?: InlineStill[];
}

export function buildMessage(o: { mailbox: { address: string; displayName: string }; to: string; subject: string; body: string; token: string; emailId: string; base?: string; inReplyTo?: string | null; variant?: string | null }): OutgoingMessage {
  const name = o.mailbox.displayName.replace(/["\r\n]/g, "").trim();
  // 17 Dec: a follow-up is threaded under the first e-mail (In-Reply-To/References), never given a fake "Re:".
  const thread = o.inReplyTo ? o.inReplyTo.replace(/[\r\n]+/g, "").trim() : "";
  const text = renderForSend(o.body, unsubscribeUrl(o.token, o.base));
  return {
    from: `"${name}" <${o.mailbox.address}>`,
    to: o.to,
    subject: o.subject.replace(/[\r\n]+/g, " "),
    text,
    ...stillParts(o.variant, text),
    headers: { ...listUnsubscribeHeaders(o.mailbox.address, o.token, o.base), "X-Crash-Email-Id": o.emailId, ...(thread ? { "In-Reply-To": thread, References: thread } : {}) },
  };
}

// ------------------------------------------------------------------ mailboxes
export interface Transport { sendMail: (m: OutgoingMessage) => Promise<{ messageId?: string }> }
export type MailboxRow = Awaited<ReturnType<typeof db.crashMailbox.findMany>>[number];
const ENV_NAME = /^[A-Z][A-Z0-9_]{1,63}$/;
const EMAIL = /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i;

/** Which env vars a mailbox needs and whether each is set (never the value). */
export function envStatus(m: Pick<MailboxRow, "smtpHostEnv" | "smtpPortEnv" | "smtpUserEnv" | "smtpPassEnv" | "imapHostEnv" | "imapUserEnv" | "imapPassEnv">, env: NodeJS.ProcessEnv = process.env) {
  const has = (n: string | null) => !!(n && env[n]);
  return {
    smtp: has(m.smtpHostEnv) && has(m.smtpPortEnv) && has(m.smtpUserEnv) && has(m.smtpPassEnv),
    imap: has(m.imapHostEnv) && has(m.imapUserEnv) && has(m.imapPassEnv),
    missing: [m.smtpHostEnv, m.smtpPortEnv, m.smtpUserEnv, m.smtpPassEnv].filter((n) => !has(n)),
  };
}

/** Adds or changes a mailbox from the dashboard. Only env var names are accepted, never a password. */
export async function saveMailbox(b: Record<string, unknown>): Promise<{ ok: true; address: string } | { ok: false; error: string }> {
  const address = String(b.address ?? "").trim().toLowerCase();
  if (!EMAIL.test(address)) return { ok: false, error: "Geen geldig e-mailadres" };
  const exists = await db.crashMailbox.findUnique({ where: { address } });
  if (!exists && (await db.crashMailbox.count()) >= MAX_MAILBOXES) return { ok: false, error: `Maximaal ${MAX_MAILBOXES} mailboxen` };
  const env: Record<string, string | null> = {};
  for (const k of ["smtpHostEnv", "smtpPortEnv", "smtpUserEnv", "smtpPassEnv", "imapHostEnv", "imapUserEnv", "imapPassEnv"]) {
    const v = String(b[k] ?? "").trim().toUpperCase();
    if (!v) { env[k] = null; continue; }
    if (!ENV_NAME.test(v)) return { ok: false, error: `${k}: alleen de NAAM van een Railway-variabele (HOOFDLETTERS_EN_CIJFERS), nooit het wachtwoord zelf` };
    env[k] = v;
  }
  for (const k of ["smtpHostEnv", "smtpPortEnv", "smtpUserEnv", "smtpPassEnv"]) if (!env[k]) return { ok: false, error: `${k} ontbreekt` };
  const start = String(b.warmupStart ?? "").trim();
  const warmupStart = /^\d{4}-\d{2}-\d{2}$/.test(start) ? new Date(`${start}T00:00:00Z`) : null;
  const data = {
    domain: address.split("@")[1], displayName: String(b.displayName ?? "").trim().slice(0, 80) || "Crash Explainer",
    smtpHostEnv: env.smtpHostEnv!, smtpPortEnv: env.smtpPortEnv!, smtpUserEnv: env.smtpUserEnv!, smtpPassEnv: env.smtpPassEnv!,
    imapHostEnv: env.imapHostEnv, imapUserEnv: env.imapUserEnv, imapPassEnv: env.imapPassEnv,
    warmupStart, enabled: b.enabled !== false && b.enabled !== "false",
  };
  await db.crashMailbox.upsert({ where: { address }, create: { address, ...data }, update: data });
  return { ok: true, address };
}

export async function setMailboxPaused(address: string, paused: boolean, reason: string | null = null): Promise<boolean> {
  const r = await db.crashMailbox.updateMany({ where: { address }, data: { paused, pausedReason: paused ? reason : null, pausedAt: paused ? new Date() : null } });
  return r.count > 0;
}

/**
 * The one way back after a safety pause (17 Dec): first every approved address is checked again (crashVerify.ts; those
 * that fail leave the queue), then the mailbox is resumed and its numbers are judged from now on (healthFrom), so the
 * bounces that caused the pause do not pause it again at the next tick. The thresholds stay as they are: two new hard
 * bounces before 20 e-mails, or more than 3% after, pause it again. Recorded as a "resume" event with the old reason.
 */
export async function resumeMailbox(address: string, o: { note?: string; by?: string; mx?: MxLookup; now?: Date; pages?: LeadPages; keepNumbers?: boolean } = {}): Promise<
  { ok: true; message: string; recheck: Awaited<ReturnType<typeof recheckQueue>>; previousReason: string | null } | { ok: false; error: string; status: number }
> {
  const now = o.now ?? new Date();
  const m = await db.crashMailbox.findUnique({ where: { address } });
  if (!m) return { ok: false, error: "Mailbox niet gevonden", status: 404 };
  if (!m.paused) return { ok: false, error: "Deze mailbox staat niet op pauze", status: 409 };
  const recheck = await recheckQueue({ mx: o.mx, now, pages: o.pages ?? leadPages() });
  // keepNumbers (the automatic resume, 22 Dec): the 7-day numbers keep counting, the corrected rule judges them as they are.
  await db.crashMailbox.update({ where: { address }, data: { paused: false, pausedReason: null, pausedAt: null, ...(o.keepNumbers ? {} : { healthFrom: now }) } });
  const note = (o.note ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
  const detail = `hervat door ${o.by ?? "Jarne"} na: ${m.pausedReason ?? "pauze"}${note ? `; ${note}` : ""}; wachtrij nagekeken: ${recheck.ok}/${recheck.checked} ok, ${recheck.invalid.length} afgekeurd, ${recheck.unknown} DNS onbekend`;
  await db.crashSendEvent.create({ data: { mailbox: m.address, domain: m.domain, kind: "resume", detail: detail.slice(0, 500), at: now } });
  return { ok: true, message: `Mailbox ${m.address} hervat. ${detail.replace(/^hervat door [^ ]+ /, "")}`, recheck, previousReason: m.pausedReason };
}

export const AUTO_BY = "de Brain (automatisch)";

/**
 * The automatic way back after an address-bounce pause (Jarne, 22 Dec: "zodat het niet elke keer stilvalt en gewoon
 * blijft doorwerken"). A mailbox paused for address bounces (crashBounces.autoResumable: never a complaint, provider
 * errors, a reputation pause or Jarne's own pause) resumes by itself when the cause is handled:
 *  1. the inbox was read after the pause (the whole batch's bounces are in);
 *  2. every hard-bounced address of the last 7 days is suppressed (processInbound does it; this is the safety net);
 *  3. the corrected rule does not trip on the numbers as they are (not reset), for the mailbox and its domain;
 *  4. the queue is re-checked (resumeMailbox: addresses on bounced domains or without MX leave the queue).
 * Logged as a "resume" event by AUTO_BY; one digest line, never an urgent message. The old global pause ("alle bounces
 * samen") is lifted the same way when the corrected global rule no longer trips.
 */
export async function autoResume(o: { now?: Date; mx?: MxLookup; pages?: LeadPages; digest?: (text: string) => Promise<void> } = {}): Promise<string[]> {
  const now = o.now ?? new Date();
  const done: string[] = [];
  const all = await db.crashMailbox.findMany();
  const read = await inboxReadAt();
  for (const m of all.filter((b) => b.paused && b.enabled && autoResumable(b.pausedReason))) {
    if (m.pausedAt && (!read || read < m.pausedAt)) continue;
    const bounced = await db.crashSendEvent.findMany({ where: { mailbox: m.address, kind: "hard_bounce", recipient: { not: null }, at: { gte: new Date(now.getTime() - 7 * DAY) } }, select: { recipient: true } });
    const supp = new Set((await db.crashSuppression.findMany({ where: { email: { in: bounced.map((b) => b.recipient!) } }, select: { email: true } })).map((x) => x.email));
    for (const b of bounced) if (!supp.has(b.recipient!)) { await suppress(b.recipient!, "hard bounce"); supp.add(b.recipient!); }
    if (pauseCheck(await statsWhere({ mailbox: m.address }, now, m.healthFrom))) continue;
    if (pauseCheck(await statsWhere({ domain: m.domain }, now, domainHealthFrom(all, m.domain)))) continue;
    const r = await resumeMailbox(m.address, { by: AUTO_BY, note: `${bounced.length} gebouncete adres(sen) geblokkeerd, de regel van 22 dec slaat niet meer aan`, mx: o.mx, now, pages: o.pages, keepNumbers: true });
    if (!r.ok) continue;
    done.push(m.address);
    await o.digest?.(`Crash Explainer: ${m.address} vanzelf hervat (was: ${r.previousReason ?? "pauze"}); wachtrij nagekeken, ${r.recheck.invalid.length} adres(sen) eruit.`).catch(() => undefined);
  }
  const c = await loadSendingConfig();
  if (c.globalPause && globalAutoResumable(c.globalPauseReason) && !globalPauseReason(await statsWhere({}, now, c.globalHealthFrom ? new Date(c.globalHealthFrom) : null))) {
    await saveSendingConfig({ globalPause: false, globalPauseReason: null });
    await db.crashSendEvent.create({ data: { mailbox: "", domain: "", kind: "resume", detail: `alles hervat door ${AUTO_BY} na: ${c.globalPauseReason}`.slice(0, 500), at: now } });
    done.push("alles");
    await o.digest?.(`Crash Explainer: algemene pauze vanzelf opgeheven (was: ${c.globalPauseReason}).`).catch(() => undefined);
  }
  return done;
}

/**
 * Our own bounce history per (mail provider, where the address was found), 90 days (22 Dec): which address sources
 * really bounce as "address does not exist". Feeds crashBounces.sendRisk and the dashboard.
 */
export async function bounceHistory(now = new Date()): Promise<Bucket[]> {
  const sentRows = await db.crashSendEvent.findMany({ where: { kind: "sent", recipient: { not: null }, at: { gte: new Date(now.getTime() - 90 * DAY) } }, select: { recipient: true } });
  const recips = [...new Set(sentRows.map((r) => r.recipient!))];
  if (!recips.length) return [];
  const [leads, hard] = await Promise.all([
    db.crashLead.findMany({ where: { email: { in: recips } }, select: { email: true, mailHost: true, addressSource: true } }),
    db.crashSendEvent.findMany({ where: { kind: "hard_bounce", recipient: { in: recips } }, select: { recipient: true, detail: true } }),
  ]);
  const bad = new Set(hard.filter((h) => classifyBounce(h.detail) === "address").map((h) => h.recipient));
  return bounceBuckets(leads.map((l) => ({ mailHost: l.mailHost, addressSource: l.addressSource, bounced: bad.has(l.email) })));
}

/**
 * How much the night jobs should do so the warm-up never waits for addresses (17 Dec: only 10 drafts a night while the
 * curve already asked 12): tomorrow's planned e-mails over all started mailboxes (paused ones included, they are meant
 * to come back), minus what already waits, with a margin for addresses the check refuses.
 */
export async function nightlyTargets(now = new Date()): Promise<{ need: number; draft: number; gather: number }> {
  const c = await loadSendingConfig();
  const boxes = await db.crashMailbox.findMany({ orderBy: { createdAt: "asc" } });
  let t = utcDay(now) + DAY;
  while (!isWeekdayUtc(t)) t += DAY;
  const plan = dailyPlan(boxes.map((m) => ({ address: m.address, warmupStart: m.warmupStart, active: m.enabled && !!m.warmupStart })), new Date(t + 12 * 3600_000), c);
  const need = Object.values(plan).reduce((a, b) => a + b, 0);
  // 29 Dec: an address that has to wait (holdForHost) fills no place in the queue, else nobody new would be written to.
  const buckets = await bounceHistory(now);
  const free = (l: { mailHost: string | null; addressSource: string | null }) => !holdForHost(l.mailHost, buckets, l.addressSource);
  const [queued, waiting] = await Promise.all([
    db.crashEmail.findMany({ where: { status: "approved", lead: { source: { not: PF_SOURCE } } }, select: { kind: true, lead: { select: { mailHost: true, addressSource: true } } } }),
    db.crashLead.findMany({ where: { status: "new" }, select: { mailHost: true, addressSource: true } }),
  ]);
  const approved = queued.filter((e) => e.kind === "followup" || free(e.lead)).length, fresh = waiting.filter((l) => free(l)).length;
  const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(n)));
  return { need, draft: clamp(need * 1.3 - approved, 10, 50), gather: clamp(need * 1.5 - fresh, 25, 100) };
}

/** The real SMTP transport (nodemailer), built only when a send is really allowed. Credentials from env vars. */
export async function smtpTransport(m: MailboxRow, env: NodeJS.ProcessEnv = process.env): Promise<Transport> {
  const st = envStatus(m, env);
  if (!st.smtp) throw new Error(`SMTP-variabelen ontbreken: ${st.missing.join(", ")}`);
  const nodemailer = (await import("nodemailer")).default;
  const port = Number(env[m.smtpPortEnv]);
  const t = nodemailer.createTransport({
    host: env[m.smtpHostEnv], port, secure: port === 465, requireTLS: port !== 465,
    auth: { user: env[m.smtpUserEnv], pass: env[m.smtpPassEnv] },
  });
  return { sendMail: async (msg) => { const r = await t.sendMail({ ...msg }); return { messageId: r.messageId }; } };
}

// ------------------------------------------------------------------ the gate
export async function reviewDone(): Promise<boolean> {
  // Autonomy widened (Jarne, 22 Dec: mailing a new target group needs no approval): every check stays, no first review.
  if (DRAFTS_APPROVE_THEMSELVES) return true;
  return (await db.approval.count({ where: { kind: REVIEW_KIND, status: { in: ["approved", "executed"] } } })) > 0;
}

const isActive = (m: MailboxRow) => m.enabled && !m.paused && !!m.warmupStart;

/** Every reason sending is off now (Dutch). Empty = it may send. */
export async function sendGate(dryRun = config.dryRun): Promise<{ ok: boolean; reasons: string[]; active: MailboxRow[] }> {
  const [s, c, boxes, reviewed] = await Promise.all([loadSettings(), loadSendingConfig(), db.crashMailbox.findMany({ orderBy: { createdAt: "asc" } }), reviewDone()]);
  const active = boxes.filter(isActive);
  const base = canSend(s, dryRun, { activeMailboxes: active.length });
  const reasons = [...base.reasons];
  if (c.globalPause) reasons.push(`alles gepauzeerd: ${c.globalPauseReason ?? "door de veiligheidscontrole"}`);
  // 17 Dec: say WHY a mailbox is not sending, not only that none is healthy.
  for (const m of boxes.filter((b) => b.enabled && b.paused)) reasons.push(`${m.address} gepauzeerd${m.pausedAt ? ` sinds ${m.pausedAt.toISOString().slice(0, 16).replace("T", " ")} UTC` : ""}: ${m.pausedReason ?? "zonder reden"}`);
  if (!reviewed) reasons.push("Jarne heeft de eerste 10 concepten nog niet goedgekeurd");
  return { ok: reasons.length === 0, reasons, active };
}

// ------------------------------------------------------------------ health (DB)
/** The numbers of the last 7 days (complaints and errors: 24 hours), counted from `from` when that is later (a logged resume). */
// 22 Dec: hard bounces are split by the provider's reason (lib/crashBounces.ts): "address" (does not exist) counts in
// hard7d/hard24h, "policy" (the receiver refused us) in policy48h/policy7d, the reputation signal.
async function statsWhere(where: { mailbox?: string; domain?: string }, now: Date, from: Date | null = null): Promise<Stats> {
  const later = (d: Date) => (from && from > d ? from : d);
  const d7 = later(new Date(now.getTime() - 7 * DAY)), d2 = later(new Date(now.getTime() - 2 * DAY)), d1 = later(new Date(now.getTime() - DAY));
  const rows = await db.crashSendEvent.groupBy({ by: ["kind"], where: { ...where, at: { gte: d7 } }, _count: { _all: true } });
  const last = await db.crashSendEvent.groupBy({ by: ["kind"], where: { ...where, at: { gte: d1 } }, _count: { _all: true } });
  const n = (r: typeof rows, k: string) => r.find((x) => x.kind === k)?._count._all ?? 0;
  const hard = await db.crashSendEvent.findMany({ where: { ...where, kind: "hard_bounce", at: { gte: d7 } }, select: { detail: true, at: true } });
  let hard7d = 0, hard24h = 0, policy7d = 0, policy48h = 0;
  for (const h of hard) {
    if (classifyBounce(h.detail) === "policy") { policy7d++; if (h.at >= d2) policy48h++; }
    else { hard7d++; if (h.at >= d1) hard24h++; }
  }
  return { sent7d: n(rows, "sent"), hard7d, soft7d: n(rows, "soft_bounce"), complaints24h: n(last, "complaint"), errors24h: n(last, "error"), hard24h, policy48h, policy7d };
}

/** A domain's numbers restart only when EVERY mailbox on it was resumed after a fix (the earliest resume counts). */
function domainHealthFrom(boxes: MailboxRow[], domain: string): Date | null {
  const on = boxes.filter((b) => b.domain === domain);
  if (!on.length || on.some((b) => !b.healthFrom)) return null;
  return new Date(Math.min(...on.map((b) => b.healthFrom!.getTime())));
}

/**
 * Pauses what the numbers say must stop. A pause is account risk, so it is the only thing that goes to Telegram at
 * once (one line, through notify.ts); a check that changes nothing sends nothing.
 */
export async function applyHealth(o: { now?: Date; notify: (text: string) => Promise<void> }): Promise<{ paused: string[]; global: string | null }> {
  const now = o.now ?? new Date();
  const boxes = await db.crashMailbox.findMany();
  const paused: string[] = [];
  const domains = [...new Set(boxes.map((b) => b.domain))];
  const domainReason: Record<string, string | null> = {};
  for (const d of domains) domainReason[d] = pauseReason(await statsWhere({ domain: d }, now, domainHealthFrom(boxes, d)));
  for (const b of boxes) {
    if (b.paused) continue;
    const own = pauseReason(await statsWhere({ mailbox: b.address }, now, b.healthFrom));
    const reason = own ?? (domainReason[b.domain] ? `domein ${b.domain}: ${domainReason[b.domain]}` : null);
    if (!reason) continue;
    await setMailboxPaused(b.address, true, reason);
    // 22 Dec: the pause itself is in the history too, so the dashboard shows when it stopped and when it came back.
    await db.crashSendEvent.create({ data: { mailbox: b.address, domain: b.domain, kind: "pause", detail: reason.slice(0, 500), at: now } });
    paused.push(`${b.address}: ${reason}`);
  }
  const c = await loadSendingConfig();
  let global: string | null = null;
  if (!c.globalPause) {
    global = globalPauseReason(await statsWhere({}, now, c.globalHealthFrom ? new Date(c.globalHealthFrom) : null));
    if (global) await saveSendingConfig({ globalPause: true, globalPauseReason: global });
  }
  // 22 Dec (Jarne): a single bounce never reaches Telegram; only a real pause, in one short line with the reason.
  if (paused.length || global) {
    const what = global ? `alles gepauzeerd: ${global}` : `gepauzeerd ${paused.join("; ")}`;
    const self = !global && paused.every((p) => autoResumable(p)) ? " Hervat vanzelf zodra de oorzaak is opgelost." : "";
    await o.notify(`⛔ Crash Explainer-mails ${what}.${self}`).catch(() => undefined);
  }
  return { paused, global };
}

// ------------------------------------------------------------------ sending
/** The only place a message leaves. Refuses under DRY_RUN even if a caller forgot the gate. */
export async function deliver(t: Transport, msg: OutgoingMessage, dryRun: boolean): Promise<{ messageId?: string }> {
  if (dryRun) throw new Error("DRY_RUN staat aan: er wordt niets verstuurd");
  return t.sendMail(msg);
}

export interface TickResult { sent: number; reasons: string[]; skipped: Record<string, number> }

// ------------------------------------------------------------------ inbox freshness
/** When the inboxes (bounces, complaints, opt-out replies) were last really read; the auto-pause is blind without it. */
export const INBOX_READ_KEY = "crash.inboxReadAt";
export const INBOX_STALE_MS = 3 * 60 * 60_000;
export async function markInboxRead(at = new Date()): Promise<void> {
  await setSetting(INBOX_READ_KEY, at.toISOString());
}
export async function inboxReadAt(): Promise<Date | null> {
  const v = await getSetting<string>(INBOX_READ_KEY);
  return v ? new Date(v) : null;
}
/** A reason not to send: mail went out more than 3 hours ago and nobody read the bounces and complaints since. */
export async function inboxStale(now: Date): Promise<string | null> {
  const old = await db.crashSendEvent.findFirst({ where: { kind: "sent", at: { gte: new Date(now.getTime() - 7 * DAY), lte: new Date(now.getTime() - INBOX_STALE_MS) } }, select: { id: true } });
  if (!old) return null;
  const read = await inboxReadAt();
  if (read && now.getTime() - read.getTime() <= INBOX_STALE_MS) return null;
  return `inbox niet gelezen sinds ${read ? read.toISOString().slice(0, 16).replace("T", " ") + " UTC" : "de eerste verzending"}: eerst bounces en afmeldingen verwerken`;
}

// ------------------------------------------------------------------ two streams (22 Dec)
/**
 * Today's warm-up budget over the active mailboxes, split between the injury mails and the product failure mails
 * (lib/productFailure.ts splitDailyBudget: PF at most its dailyLimit INSIDE the total, injury mails the rest). `pfOpen`
 * is whether PF mails may leave now (pfOutreachGate); sent counts come from today's "sent" events (UTC day, like the caps).
 */
export async function budgetToday(now: Date, o: { pfOpen: boolean; c?: SendingConfig; dailyLimit?: number }): Promise<{ total: number; pf: number; injury: number; pfSent: number; injurySent: number; pfReady: number }> {
  const c = o.c ?? (await loadSendingConfig());
  const boxes = await db.crashMailbox.findMany({ orderBy: { createdAt: "asc" } });
  const events = await db.crashSendEvent.findMany({ where: { kind: "sent", at: { gte: new Date(utcDay(now)) } }, select: { emailId: true, mailbox: true } });
  // A mailbox paused during the day keeps its plan in the total: what it sent counts, so the others keep their own caps.
  const sentFrom = new Set(events.map((e) => e.mailbox));
  const plan = dailyPlan(boxes.map((m) => ({ address: m.address, warmupStart: m.warmupStart, active: isActive(m) || (!!m.warmupStart && sentFrom.has(m.address)) })), now, c);
  const total = Object.values(plan).reduce((a, b) => a + b, 0);
  const ids = events.map((e) => e.emailId).filter((x): x is string => !!x);
  const [pfSent, pfReady] = await Promise.all([
    ids.length ? db.crashEmail.count({ where: { id: { in: ids }, lead: { source: PF_SOURCE } } }) : 0,
    db.crashEmail.count({ where: { status: "approved", lead: { source: PF_SOURCE } } }),
  ]);
  const dailyLimit = o.dailyLimit ?? (await loadPfSettings()).dailyLimit;
  const split = splitDailyBudget({ total, dailyLimit, pfOn: o.pfOpen, pfSentToday: pfSent, pfReady });
  return { total, ...split, pfSent, injurySent: events.length - pfSent, pfReady };
}

/**
 * One pass of the sender (scheduled every 5 minutes): at most one e-mail per mailbox whose gap has passed and whose
 * warm-up cap for today is not reached, to an approved lead whose country allows it and whose local time is a weekday
 * inside working hours. Safe to re-run: an e-mail is claimed (approved -> sending) before it leaves.
 */
export async function sendTick(o: { now?: Date; dryRun?: boolean; transport?: (m: MailboxRow) => Promise<Transport>; notify: (text: string) => Promise<void>; digest?: (text: string) => Promise<void>; rand?: () => number; base?: string; mx?: MxLookup; pages?: LeadPages }): Promise<TickResult> {
  const now = o.now ?? new Date();
  const dryRun = o.dryRun ?? config.dryRun;
  const skipped: Record<string, number> = {};
  const skip = (k: string) => { skipped[k] = (skipped[k] ?? 0) + 1; };
  // 22 Dec: an address-bounce pause lifts itself once its cause is handled (never under DRY_RUN: nothing to protect).
  if (!dryRun) await autoResume({ now, mx: o.mx, pages: o.pages ?? leadPages(), digest: o.digest });
  let gate = await sendGate(dryRun);
  if (!gate.ok) return { sent: 0, reasons: gate.reasons, skipped };
  await applyHealth({ now, notify: o.notify });
  gate = await sendGate(dryRun);
  if (!gate.ok) return { sent: 0, reasons: gate.reasons, skipped };
  const stale = await inboxStale(now);
  if (stale) return { sent: 0, reasons: [stale], skipped };

  const c = await loadSendingConfig();
  const dayStart = new Date(utcDay(now));
  const sentToday = await db.crashSendEvent.groupBy({ by: ["mailbox"], where: { kind: "sent", at: { gte: dayStart } }, _count: { _all: true } });
  const countFor = (a: string) => sentToday.find((r) => r.mailbox === a)?._count._all ?? 0;
  const allBoxes = await db.crashMailbox.findMany({ orderBy: { createdAt: "asc" } });
  const plan = dailyPlan(allBoxes.map((m) => ({ address: m.address, warmupStart: m.warmupStart, active: isActive(m) })), now, c);
  const suppressed = new Set((await db.crashSuppression.findMany({ select: { email: true } })).map((s) => s.email));
  // 22 Dec (Jarne: "elke dag mails, zowel voor Crash Explainer als voor de product failure exhibits"): two streams in
  // the same warm-up. A product failure mail leaves only while its own gate is open and within its share of today.
  const pfs = await loadPfSettings();
  const pfGate = pfOutreachGate(pfs, { dryRun, crashSending: true });
  const budget = await budgetToday(now, { pfOpen: pfGate.ok, c, dailyLimit: pfs.dailyLimit });
  let pfLeft = budget.pf - budget.pfSent, injuryLeft = budget.injury - budget.injurySent;
  // 17 Dec: follow-ups first (they are due on a date); both kinds count in the same warm-up cap (the "sent" events).
  // 22 Dec (prevention): after the follow-ups, the addresses least likely to bounce go first (crashBounces.sendRisk:
  // a mailto link on the firm's own page before text or JSON-LD, Microsoft 365 role addresses not linked last, and
  // what our own bounce history shows); the riskiest wait until the mailbox is fully warmed.
  const buckets = await bounceHistory(now);
  const risk = new Map<string, number>();
  const candidates = (await db.crashEmail.findMany({ where: { status: "approved" }, include: { lead: true }, orderBy: { createdAt: "asc" }, take: 400 }))
    .map((e) => { risk.set(e.id, e.kind === "followup" ? 0 : sendRisk(e.lead, buckets)); return e; })
    .sort((a, b) => Number(b.kind === "followup") - Number(a.kind === "followup")
      || matchRank(a, PF_SOURCE) - matchRank(b, PF_SOURCE) || risk.get(a.id)! - risk.get(b.id)!
      || hostBounceRate(a.lead.mailHost, buckets) - hostBounceRate(b.lead.mailHost, buckets));
  const used = new Set<string>();
  // 29 Dec: once the new mail is on, an old text never leaves any more; the next drafting round writes it again.
  if ((await loadSettings()).newMail) for (const e of candidates) if (!isNewMail(e.body)) { used.add(e.id); skip("oude tekst, wordt herschreven"); }
  const bounced = await bouncedDomains();
  const makeTransport = o.transport ?? ((m: MailboxRow) => smtpTransport(m));
  let sent = 0;

  for (const m of gate.active) {
    if (m.nextSendAt && m.nextSendAt > now) { skip("wacht op tussenpoos"); continue; }
    if (countFor(m.address) >= (plan[m.address] ?? 0)) { skip("dagplafond bereikt"); continue; }
    // 17 Dec: every address passes the free check (lib/crashVerify.ts: syntax, own site, DNS MX, no earlier bounce on
    // its domain) right before it leaves; one that fails for good is taken out of the queue ("invalid"). A lead stored
    // before the address score (lib/crashAddress.ts) is judged on its own site first.
    let pick: (typeof candidates)[number] | null = null;
    const warmed = warmupDay(m.warmupStart, now) >= c.rampDays;
    for (const e of candidates) {
      if (used.has(e.id) || suppressed.has(e.lead.email) || !leadGate(e.lead).ok) continue;
      if (e.kind !== "followup" && holdForHost(e.lead.mailHost, buckets, e.lead.addressSource)) { skip(HOLD_NL); continue; }
      if (!warmed && risk.get(e.id)! >= HIGH_RISK) { skip("adres met hoog bounce-risico wacht tot de mailbox opgewarmd is"); continue; }
      const isPf = e.lead.source === PF_SOURCE;
      if (isPf ? !pfGate.ok || pfLeft <= 0 : injuryLeft <= 0) continue;
      if (!inWorkingHours(now, e.lead.timeZone ?? leadTimeZone(e.lead.country, e.lead.state), c)) continue;
      // A follow-up is cancelled when the firm answered, bounced, opted out or complained since it was drafted.
      if (e.kind === "followup") {
        const why = await followUpStop(e.lead, suppressed);
        if (why) { used.add(e.id); await db.crashEmail.update({ where: { id: e.id }, data: { status: "cancelled" } }); skip(`opvolging geannuleerd: ${why}`); continue; }
      }
      const v = await checkLead(e.lead, { mx: o.mx, bounced, now, pages: o.pages ?? leadPages() });
      if (!v.ok) { used.add(e.id); skip(v.permanent ? "adres afgekeurd (controle)" : "adres nu niet te controleren (DNS)"); continue; }
      pick = e;
      break;
    }
    if (!pick) { skip("niemand in werkuren"); continue; }
    used.add(pick.id);
    // The opt-out token is saved with the claim, so the link in a mail that left always works.
    const token = pick.unsubToken ?? randomBytes(18).toString("base64url");
    const claimed = await db.crashEmail.updateMany({ where: { id: pick.id, status: "approved" }, data: { status: "sending", mailbox: m.address, unsubToken: token, claimedAt: now } });
    if (!claimed.count) continue;
    const first = pick.followsId ? await db.crashEmail.findUnique({ where: { id: pick.followsId }, select: { messageId: true } }) : null;
    const msg = buildMessage({ mailbox: m, to: pick.lead.email, subject: pick.subject, body: pick.body, token, emailId: pick.id, base: o.base, inReplyTo: first?.messageId ?? null, variant: pick.variant });
    let r: { messageId?: string | null };
    try {
      r = await deliver(await makeTransport(m), msg, dryRun);
    } catch (err) {
      // Nothing left: back in the queue.
      await db.crashEmail.update({ where: { id: pick.id }, data: { status: "approved", mailbox: null } });
      await db.crashSendEvent.create({ data: { mailbox: m.address, domain: m.domain, emailId: pick.id, recipient: pick.lead.email, kind: "error", detail: String((err as Error).message).slice(0, 300), at: now } });
      skip("fout bij verzenden");
      continue;
    }
    // The mail left. From here nothing may put it back in the queue: each record is written on its own.
    sent++;
    if (pick.lead.source === PF_SOURCE) pfLeft--; else injuryLeft--;
    const record = async (what: string, fn: () => Promise<unknown>) => {
      try { await fn(); } catch (err) { skip(`verstuurd, ${what} niet opgeslagen: ${String((err as Error).message).slice(0, 80)}`); }
    };
    await record("status", () => db.crashEmail.update({ where: { id: pick.id }, data: { status: "sent", sentAt: now, messageId: r.messageId ?? null } }));
    await record("telling", () => db.crashSendEvent.create({ data: { mailbox: m.address, domain: m.domain, emailId: pick.id, recipient: pick.lead.email, kind: "sent", at: now } }));
    await record("lead", () => db.crashLead.update({ where: { id: pick.leadId }, data: { status: "sent" } }));
    await record("pauze tot de volgende", async () => db.crashMailbox.update({ where: { address: m.address }, data: { nextSendAt: new Date(now.getTime() + nextGapMs(c, o.rand)) } }));
  }
  if (Object.keys(skipped).includes("fout bij verzenden")) await applyHealth({ now, notify: o.notify });
  return { sent, reasons: [], skipped };
}

// ------------------------------------------------------------------ the one follow-up (17 Dec, Verbeterlijst #1)
/** What stops any further e-mail to a firm: an answer, a bounce (hard or soft), an opt-out or a complaint. */
export const STOP_KINDS = ["reply", "hard_bounce", "soft_bounce", "unsubscribe", "complaint"];

/** Why a follow-up to this lead must not go (Dutch, for the dashboard), or null. */
async function followUpStop(lead: { id: string; email: string; status: string }, suppressed: Set<string>, bounced?: Set<string>): Promise<string | null> {
  if (lead.status !== "sent") return `kantoor staat op ${lead.status}`;
  if (suppressed.has(lead.email)) return "afgemeld of geblokkeerd";
  if (bounced?.has(lead.email.split("@")[1] ?? "")) return "domein bouncete eerder";
  const ids = (await db.crashEmail.findMany({ where: { leadId: lead.id }, select: { id: true } })).map((x) => x.id);
  const ev = await db.crashSendEvent.findFirst({ where: { OR: [{ emailId: { in: ids } }, { recipient: lead.email }], kind: { in: STOP_KINDS } }, select: { kind: true } });
  return ev ? `${ev.kind} op een eerdere mail` : null;
}

/**
 * Drafts the one polite follow-up for every first e-mail sent at least 4 business days ago (recipient's calendar) to a
 * firm that did not answer, bounce, opt out or complain. Never a second follow-up. After Jarne's first review a
 * follow-up that passes the compliance check is approved at once (like first e-mails); it waits in the same queue and
 * counts in the same warm-up caps. Safe to re-run. Sends nothing.
 */
export async function draftFollowUps(o: { now?: Date; max?: number } = {}): Promise<{ drafted: number; approved: number; skipped: Record<string, number> }> {
  const now = o.now ?? new Date();
  const skipped: Record<string, number> = {};
  const skip = (k: string) => { skipped[k] = (skipped[k] ?? 0) + 1; };
  const s = await loadSettings();
  const auto = DRAFTS_APPROVE_THEMSELVES || (await firstReviewApproved());
  const suppressed = new Set((await db.crashSuppression.findMany({ select: { email: true } })).map((x) => x.email));
  const bounced = await bouncedDomains();
  // Four business days are at least four calendar days.
  const firsts = await db.crashEmail.findMany({
    // 22 Dec: never a follow-up to a product failure mail (the fixed follow-up text is about crash animations).
    where: { kind: "first", status: "sent", sentAt: { lte: new Date(now.getTime() - FOLLOW_UP_BUSINESS_DAYS * DAY) }, lead: { source: { not: PF_SOURCE } } },
    include: { lead: { include: { emails: { select: { kind: true } } } } }, orderBy: { sentAt: "asc" }, take: 300,
  });
  let drafted = 0, approved = 0;
  for (const e of firsts) {
    if (drafted >= (o.max ?? 100)) break;
    if (e.lead.emails.some((x) => x.kind === "followup")) { skip("al opgevolgd"); continue; }
    const tz = e.lead.timeZone ?? leadTimeZone(e.lead.country, e.lead.state);
    if (!e.sentAt || !followUpDue(e.sentAt, now, tz)) { skip("nog geen 4 werkdagen"); continue; }
    if (!leadGate(e.lead).ok) { skip("landregel"); continue; }
    const why = await followUpStop(e.lead, suppressed, bounced);
    if (why) { skip(why.split(" op ")[0]); continue; }
    const mail = finishEmail(s.newMail ? followUpMail(e.lead, e.subject, s) : followUpEmail({ subject: e.subject, sentAt: e.sentAt }, e.lead, tz, e.variant as DraftVariant | null), s, e.lead.country);
    const ok = auto && complianceIssues(mail, s, e.lead.country).length === 0;
    await db.crashEmail.create({ data: { leadId: e.leadId, kind: "followup", followsId: e.id, subject: mail.subject, body: mail.body, status: ok ? "approved" : "draft" } });
    drafted++;
    if (ok) approved++;
  }
  return { drafted, approved, skipped };
}

/**
 * E-mails claimed for sending more than 15 minutes ago and still "sending" (review, 16 Dec): the process stopped between
 * the claim and the result, so whether the mail left is unknown. They are flagged for Jarne, never resent.
 */
export async function stuckSending(now = new Date()) {
  return db.crashEmail.findMany({
    where: { status: "sending", OR: [{ claimedAt: { lt: new Date(now.getTime() - 15 * 60_000) } }, { claimedAt: null }] },
    include: { lead: { select: { firmName: true, email: true } } },
    orderBy: { createdAt: "asc" },
  });
}

// ------------------------------------------------------------------ opt-out
/** One-click opt-out (RFC 8058 POST, or the button on the page): never e-mail this address again. */
export async function unsubscribeByToken(token: string, now = new Date()): Promise<{ ok: boolean }> {
  if (!/^[A-Za-z0-9_-]{10,64}$/.test(token)) return { ok: false };
  const e = await db.crashEmail.findUnique({ where: { unsubToken: token }, include: { lead: true } });
  if (!e) return { ok: false };
  await suppress(e.lead.email, "one-click unsubscribe");
  const box = e.mailbox ? await db.crashMailbox.findUnique({ where: { address: e.mailbox } }) : null;
  const already = await db.crashSendEvent.findFirst({ where: { emailId: e.id, kind: "unsubscribe" } });
  if (!already) await db.crashSendEvent.create({ data: { mailbox: e.mailbox ?? "", domain: box?.domain ?? "", emailId: e.id, recipient: e.lead.email, kind: "unsubscribe", at: now } });
  return { ok: true };
}

// ------------------------------------------------------------------ dashboard
const dayKey = (t: number) => new Date(t).toISOString().slice(0, 10);

export async function sendingView(now = new Date()) {
  const [c, gate, boxes] = await Promise.all([loadSendingConfig(), sendGate(), db.crashMailbox.findMany({ orderBy: { createdAt: "asc" } })]);
  const mailboxes = await Promise.all(boxes.map(async (m) => {
    const s = await statsWhere({ mailbox: m.address }, now, m.healthFrom);
    const env = envStatus(m);
    return {
      address: m.address, domain: m.domain, displayName: m.displayName, enabled: m.enabled, paused: m.paused, pausedReason: m.pausedReason, pausedAt: m.pausedAt, healthFrom: m.healthFrom,
      warmupStart: m.warmupStart, warmupDay: warmupDay(m.warmupStart, now), capToday: warmupCap(warmupDay(m.warmupStart, now), c),
      stats: s, smtpReady: env.smtp, imapReady: env.imap, missingEnv: env.missing,
      env: { smtpHostEnv: m.smtpHostEnv, smtpPortEnv: m.smtpPortEnv, smtpUserEnv: m.smtpUserEnv, smtpPassEnv: m.smtpPassEnv, imapHostEnv: m.imapHostEnv, imapUserEnv: m.imapUserEnv, imapPassEnv: m.imapPassEnv },
    };
  }));
  const domains = await Promise.all([...new Set(boxes.map((b) => b.domain))].map(async (d) => ({ domain: d, stats: await statsWhere({ domain: d }, now, domainHealthFrom(boxes, d)) })));
  // Warm-up chart: 10 weekdays back and 15 ahead, planned (curve, as if never paused) against sent.
  const start = utcDay(now);
  const days: number[] = [];
  for (let t = start; days.filter((x) => x < start).length < 10 && t > start - 30 * DAY; t -= DAY) if (isWeekdayUtc(t) && t < start) days.unshift(t);
  for (let t = start; days.filter((x) => x >= start).length < 15; t += DAY) if (isWeekdayUtc(t)) days.push(t);
  const sentRows = await db.crashSendEvent.findMany({ where: { kind: "sent", at: { gte: new Date(days[0] ?? start) } }, select: { at: true } });
  const sentBy: Record<string, number> = {};
  for (const r of sentRows) sentBy[dayKey(r.at.getTime())] = (sentBy[dayKey(r.at.getTime())] ?? 0) + 1;
  const chart = days.map((t) => {
    const plan = dailyPlan(boxes.map((m) => ({ address: m.address, warmupStart: m.warmupStart, active: m.enabled && !!m.warmupStart })), new Date(t + 12 * 3600_000), c);
    return { day: dayKey(t), planned: isOffDay(new Date(t + 12 * 3600_000), "UTC") ? 0 : Object.values(plan).reduce((a, b) => a + b, 0), sent: sentBy[dayKey(t)] ?? 0, today: t === start };
  });
  // Today's queue: approved e-mails, whether their country allows them and whether it is working time there now.
  const approved = await db.crashEmail.findMany({ where: { status: "approved" }, include: { lead: true }, orderBy: { createdAt: "asc" }, take: 200 });
  const buckets = await bounceHistory(now);
  const queue = approved.map((e) => {
    const tz = e.lead.timeZone ?? leadTimeZone(e.lead.country, e.lead.state);
    const g = leadGate(e.lead);
    return { id: e.id, kind: e.kind, firm: e.lead.firmName, to: e.lead.email, country: e.lead.country, timeZone: tz, local: localClock(now, tz).label, workingNow: inWorkingHours(now, tz, c), blocked: !g.ok ? g.reason : e.kind !== "followup" && holdForHost(e.lead.mailHost, buckets, e.lead.addressSource) ? HOLD_NL : null, check: e.lead.verifyNote ?? null, address: e.lead.addressSource ?? null };
  });
  const queueFree = queue.filter((q) => !q.blocked).length;
  queue.sort((a, b) => Number(!!a.blocked) - Number(!!b.blocked)); // what may leave first (30 Dec: 40 waiting ones hid the rest)
  const sentTodayTotal = chart.find((x) => x.today)?.sent ?? 0;
  const plannedToday = chart.find((x) => x.today)?.planned ?? 0;
  // 17 Dec: why sending stopped, on the dashboard: the latest bounces (domain + the provider's reason) and resumes.
  // 22 Dec: with the pauses themselves and each hard bounce's class (address does not exist / refused by policy).
  const recent = await db.crashSendEvent.findMany({ where: { kind: { in: ["hard_bounce", "soft_bounce", "complaint", "resume", "pause"] } }, orderBy: { at: "desc" }, take: 15 });
  const events = recent.map((e) => ({ at: e.at, kind: e.kind, mailbox: e.mailbox, domain: e.recipient ? e.recipient.split("@")[1] ?? "" : "", detail: e.detail, ...(e.kind === "hard_bounce" ? { bounceClass: classifyBounce(e.detail), classNl: CLASS_NL[classifyBounce(e.detail)] } : {}), ...(e.kind === "resume" ? { auto: e.detail.includes(AUTO_BY) } : {}) }));
  const invalid = await db.crashLead.count({ where: { status: "invalid_address" } });
  return { config: c, gate: { ok: gate.ok, reasons: gate.reasons }, mailboxes, domains, chart, queue: queue.slice(0, 40), queueTotal: approved.length, queueFree, sentToday: sentTodayTotal, plannedToday, events, invalidAddresses: invalid, targets: await nightlyTargets(now), bounceSources: await bounceHistory(now) };
}
