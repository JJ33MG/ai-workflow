// Crash Explainer: bounces, replies and complaints back into the numbers (Jarne, 15 Dec). No IMAP poller: the
// dashboard button "Bounces/antwoorden verwerken" reads each mailbox's INBOX over IMAP when its credentials exist (env
// var names on the mailbox, values in Railway), else does nothing. Raw messages can also be posted to the endpoint.
// Hard bounces and unsubscribes are suppressed for good; a reply stops further e-mails to that firm. The AI reply
// step stays OFF (lib/crashExplainer.ts handleReply only catches unsubscribes while `aiReplies` is false).
import { db, getSetting } from "../db.js";
import { TONE_PREFIX, replyTone } from "./crashAb.js";
import { firmKey, handleReply, quickReplyLabel, suppress } from "./crashExplainer.js";
import { envStatus, markInboxRead, type MailboxRow } from "./crashSending.js";
import { ownWords, readableText } from "./plotOutreach.js";

export type InboundKind = "hard_bounce" | "soft_bounce" | "complaint" | "reply" | "unsubscribe" | "other";
export interface Inbound { kind: InboundKind; recipient: string | null; emailId: string | null; token: string | null; from: string | null; text: string; subject?: string; detail?: string; refs?: string[] }
/** A firm's reply, handed on at once (review, 16 Dec). */
export interface ReplyInfo { firm: string; email: string; subject: string; text: string; mailbox: string }
export type OnReply = (r: ReplyInfo) => Promise<void>;

const header = (raw: string, name: string): string | null => {
  const head = raw.split(/\r?\n\r?\n/)[0] ?? "";
  const m = new RegExp(`^${name}:[ \\t]*(.*(?:\\r?\\n[ \\t].*)*)`, "im").exec(head);
  return m ? m[1].replace(/\r?\n[ \t]+/g, " ").trim() : null;
};
const addr = (v: string | null) => (v ? (/<([^>]+)>/.exec(v)?.[1] ?? v).trim().toLowerCase().replace(/^rfc822;\s*/i, "") : null);

/** The provider's own reason in a delivery report (17 Dec: so a pause shows WHY), e.g. "5.1.1 smtp; 550 5.1.1 user unknown". */
export function bounceDetail(raw: string): string {
  const status = /^Status:\s*([245]\.\d{1,3}\.\d{1,3})/im.exec(raw)?.[1] ?? "";
  const diag = /^Diagnostic-Code:[ \t]*(.*(?:\r?\n[ \t].*)*)/im.exec(raw)?.[1]?.replace(/\s+/g, " ").trim() ?? "";
  return [status, diag].filter(Boolean).join(" ").slice(0, 300);
}

/** What an incoming message is: a delivery report (hard/soft), a spam complaint (ARF), an unsubscribe or a reply. */
export function classifyInbound(raw: string): Inbound {
  const from = addr(header(raw, "From"));
  const emailId = /X-Crash-Email-Id:\s*([A-Za-z0-9_-]+)/i.exec(raw)?.[1] ?? null;
  const subject = header(raw, "Subject") ?? "";
  const token = /unsubscribe\s+([A-Za-z0-9_-]{10,64})/i.exec(subject)?.[1] ?? null;
  const ctype = header(raw, "Content-Type") ?? "";
  if (/feedback-report/i.test(ctype) || /^Feedback-Type:\s*abuse/im.test(raw)) {
    const rcpt = /^Original-Rcpt-To:\s*(\S+)/im.exec(raw)?.[1] ?? null;
    return { kind: "complaint", recipient: addr(rcpt), emailId, token, from, text: "" };
  }
  const isDsn = /delivery-status/i.test(ctype) || /^(mailer-daemon|postmaster)@/i.test(from ?? "") || header(raw, "X-Failed-Recipients") !== null;
  if (isDsn) {
    const status = /^Status:\s*([245])\.\d{1,3}\.\d{1,3}/im.exec(raw)?.[1];
    const rcpt = /^Final-Recipient:\s*(?:rfc822;)?\s*(\S+)/im.exec(raw)?.[1] ?? header(raw, "X-Failed-Recipients");
    const kind: InboundKind = status === "4" ? "soft_bounce" : status === "2" ? "other" : "hard_bounce";
    return { kind, recipient: addr(rcpt), emailId, token, from, text: "", detail: bounceDetail(raw) };
  }
  // 29 Dec: only their own words. Every answer quotes our mail, whose opt-out line holds the word "unsubscribe": until
  // now that made each quoting answer an opt-out, silently.
  const body = ownWords(readableText(raw)).slice(0, 4000);
  if (token || quickReplyLabel(`${subject}\n${body}`) === "unsubscribe") return { kind: "unsubscribe", recipient: null, emailId, token, from, text: body };
  // 17 Dec: the Message-IDs it answers (In-Reply-To, References), so a reply from a colleague's own address still finds
  // our e-mail (and stops the follow-up).
  const refs = `${header(raw, "In-Reply-To") ?? ""} ${header(raw, "References") ?? ""}`.match(/<[^<>\s]+>/g) ?? [];
  return { kind: "reply", recipient: null, emailId, token, from, text: body, subject, refs: [...new Set(refs)].slice(0, 20) };
}

/**
 * Our e-mail a reply is about when the headers do not name it: the Message-ID it answers, else the latest e-mail to the
 * same firm domain (a colleague answering from a personal address at the firm; never for free-mail domains).
 */
async function replyTarget(m: Inbound) {
  if (m.refs?.length) {
    const byRef = await db.crashEmail.findFirst({ where: { messageId: { in: m.refs } }, include: { lead: true } });
    if (byRef) return byRef;
  }
  const exact = await db.crashEmail.findFirst({ where: { lead: { email: (m.from ?? "").toLowerCase() } }, include: { lead: true }, orderBy: { createdAt: "desc" } });
  if (exact || !m.from) return exact;
  const key = firmKey(m.from);
  if (!("domain" in key)) return null;
  return db.crashEmail.findFirst({ where: { status: "sent", lead: { email: { endsWith: `@${key.domain}` } } }, include: { lead: true }, orderBy: { sentAt: "desc" } });
}

/** Records each message against the mailbox it came in on. Re-running the same messages adds nothing twice per e-mail. */
export async function processInbound(raws: string[], mailbox: { address: string; domain: string }, onReply?: OnReply): Promise<Record<InboundKind, number>> {
  const counts: Record<InboundKind, number> = { hard_bounce: 0, soft_bounce: 0, complaint: 0, reply: 0, unsubscribe: 0, other: 0 };
  for (const raw of raws.slice(0, 500)) {
    const m = classifyInbound(raw);
    // 30 Dec: "we are closed until 4 January" was counted as our first answer and stopped the follow-up. No person wrote it.
    if (m.kind === "reply" && (await import("./plotOutreach.js")).readInbound(raw).kind === "auto_reply") { counts.other++; continue; }
    // Which of our e-mails this is about: header id, opt-out token, the bounced recipient, or the replying firm.
    const email = m.emailId ? await db.crashEmail.findUnique({ where: { id: m.emailId }, include: { lead: true } })
      : m.token ? await db.crashEmail.findUnique({ where: { unsubToken: m.token }, include: { lead: true } })
      : m.kind === "reply" ? await replyTarget(m)
      : await db.crashEmail.findFirst({ where: { lead: { email: (m.recipient ?? m.from ?? "").toLowerCase() } }, include: { lead: true }, orderBy: { createdAt: "desc" } });
    const recipient = email?.lead.email ?? m.recipient ?? m.from;
    if (!recipient || (!email && m.kind === "reply")) {
      counts.other++;
      // 29 Dec: a person we never wrote to (a new customer, or an answer from another address) also goes to Jarne.
      if (m.kind === "reply" && m.from && onReply) {
        const { readInbound } = await import("./plotOutreach.js"), { isService } = await import("./crashPost.js"), full = readInbound(raw);
        if (full.kind === "reply" && !isService(m.from)) await onReply({ firm: "een onbekende afzender", email: m.from, subject: full.subject, text: full.text, mailbox: mailbox.address }).catch((err: Error) => console.warn(`[crash] reply alert failed: ${err.message}`));
      }
      continue;
    }
    const kind = m.kind === "other" ? null : m.kind;
    if (!kind) { counts.other++; continue; }
    if (email && (await db.crashSendEvent.findFirst({ where: { emailId: email.id, kind } }))) continue;
    // 22 Dec (A/B, lib/crashAb.ts): a reply carries its tone read by rule ("tone:positive" | negative | neutral).
    const detail = kind === "reply" ? `${TONE_PREFIX}${replyTone(m.text)}` : m.detail ?? "";
    await db.crashSendEvent.create({ data: { mailbox: email?.mailbox ?? mailbox.address, domain: mailbox.domain, emailId: email?.id ?? null, recipient, kind, detail } });
    counts[kind]++;
    if (kind === "hard_bounce") { await suppress(recipient, "hard bounce"); await db.crashLead.updateMany({ where: { email: recipient }, data: { status: "bounced" } }); }
    if (kind === "complaint") await suppress(recipient, "spam complaint");
    if (kind === "unsubscribe") await suppress(recipient, "replied unsubscribe");
    if (kind === "reply") {
      await db.crashLead.updateMany({ where: { email: recipient }, data: { status: "replied" } });
      await handleReply(recipient, m.text);          // catches unsubscribes; the AI step is off
      if (onReply) {
        await onReply({ firm: email?.lead.firmName ?? recipient, email: recipient, subject: m.subject ?? "", text: m.text, mailbox: email?.mailbox ?? mailbox.address })
          .catch((err: Error) => console.warn(`[crash] reply alert failed: ${err.message}`));
      }
    }
  }
  return counts;
}

export interface ImapReader { read: (m: MailboxRow) => Promise<string[]> }

/** Everything new in the inbox and the spam folder (29 Dec, lib/crashPost.ts), which also keeps what people wrote. */
export const realImapReader: ImapReader = { read: async (m) => (await import("./crashPost.js")).readPost(m) };

/** An out-of-office that was once filed as an answer (30 Dec): the firm is waiting for its follow-up again. Safe to re-run. */
export async function undoAutoReplies(): Promise<number> {
  const { POST_KEY } = await import("./crashPost.js");
  const items = (await getSetting<{ items?: { from: string; kind: string }[] }>(POST_KEY))?.items ?? [];
  // By firm, not by address: we write to info@, the away message comes from the lawyer's own address.
  const firm = (a: string) => { const k = firmKey(a); return "domain" in k ? `@${k.domain}` : a.toLowerCase(); };
  const people = new Set(items.filter((i) => i.kind === "person" || i.kind === "unsubscribe").map((i) => firm(i.from)));
  let n = 0;
  for (const from of new Set(items.filter((i) => i.kind === "auto_reply").map((i) => firm(i.from)))) {
    if (people.has(from)) continue;
    const leads = await db.crashLead.findMany({ where: { email: from[0] === "@" ? { endsWith: from } : from, status: "replied" }, select: { id: true, email: true } });
    for (const l of leads) {
      await db.crashLead.update({ where: { id: l.id }, data: { status: "sent" } });
      await db.crashSendEvent.deleteMany({ where: { recipient: l.email, kind: "reply" } });
    }
    n += leads.length;
  }
  return n;
}

/** The dashboard button: every mailbox with IMAP credentials is read; the others are listed as skipped. */
export async function processInboxes(o: { reader?: ImapReader; now?: Date; onReply?: OnReply } = {}): Promise<{ read: Record<string, Record<InboundKind, number>>; skipped: string[] }> {
  const reader = o.reader ?? realImapReader;
  const boxes = await db.crashMailbox.findMany();
  const read: Record<string, Record<InboundKind, number>> = {};
  const skipped: string[] = [];
  for (const m of boxes) {
    if (!envStatus(m).imap) { skipped.push(`${m.address}: geen IMAP-variabelen`); continue; }
    try {
      read[m.address] = await processInbound(await reader.read(m), m, o.onReply);
    } catch (err) {
      skipped.push(`${m.address}: ${(err as Error).message.slice(0, 120)}`);
    }
  }
  // Sending checks this (inboxStale): only a round in which every reachable mailbox was really read counts.
  if (Object.keys(read).length && !skipped.some((x) => !/geen IMAP-variabelen/.test(x))) await markInboxRead(o.now ?? new Date());
  await undoAutoReplies();
  return { read, skipped };
}

/** The first lines of a reply, without the quoted mail below it. */
const KIND_NL: Record<InboundKind, string> = { hard_bounce: "harde bounce(s)", soft_bounce: "zachte bounce(s)", complaint: "klacht(en)", reply: "antwoord(en)", unsubscribe: "afmelding(en)", other: "ander(e)" };
/** (22 Dec, audit: the log was flooded every 20 minutes) One line of what an inbox run processed, or null when nothing came in. */
export function inboxSummary(r: { read: Record<string, Record<InboundKind, number>>; skipped?: string[] }): string | null {
  const total: Partial<Record<InboundKind, number>> = {};
  for (const box of Object.values(r.read)) for (const [k, n] of Object.entries(box) as [InboundKind, number][]) total[k] = (total[k] ?? 0) + n;
  const parts = (Object.keys(KIND_NL) as InboundKind[]).filter((k) => (total[k] ?? 0) > 0).map((k) => `${total[k]} ${KIND_NL[k]}`);
  return parts.length ? `Bounces/antwoorden verwerkt: ${parts.join(", ")}` : null;
}

export function firstLines(text: string, maxLines = 6, maxChars = 500): string {
  const lines: string[] = [];
  for (const l of text.replace(/\r/g, "").split("\n")) {
    if (/^>/.test(l) || /^On .+wrote:\s*$/.test(l) || /^-{2,}\s*Original Message/i.test(l)) break;
    if (l.trim()) lines.push(l.trim());
    if (lines.length >= maxLines) break;
  }
  return lines.join("\n").slice(0, maxChars);
}

/**
 * A reply from a firm goes to Jarne at once (review, 16 Dec: time-critical money; notify.ts urgent), with the firm, the
 * subject and the first lines, plus a short draft answer. The draft is only shown: nothing is ever sent by itself.
 */
export async function replyAlert(r: ReplyInfo, o: { draft: (r: ReplyInfo) => Promise<string>; send: (text: string) => Promise<void> }): Promise<void> {
  let draft: string;
  try {
    draft = `✍️ Concept (niet verstuurd, pas aan en antwoord zelf vanuit ${r.mailbox}):\n${(await o.draft(r)).slice(0, 1200)}`;
  } catch (err) {
    draft = `(geen concept: ${(err as Error).message.slice(0, 120)})`;
  }
  await o.send(`📩 Crash Explainer: antwoord van ${r.firm} (${r.email})\nOnderwerp: ${r.subject || "(geen)"}\n\n${firstLines(r.text)}\n\n${draft}`);
}
