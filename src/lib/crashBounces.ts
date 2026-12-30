// Crash Explainer: what a bounce means, and when the safety brake must really pull (Jarne, 22 Dec: "ik snap het als ze
// allemaal fout zijn, maar ik wil dat je deftig onderzoek doet zodat het niet elke keer stilvalt"). Research and
// numbers: docs/crash-bounces-onderzoek-dec-2026.md. Pure: no database, no network.
//
// Two kinds of permanent bounce, which need opposite answers:
//  - "address": the mailbox does not exist at the firm (5.1.1 user unknown, 5.1.10 RecipientNotFound, Microsoft's
//    "550 5.4.1 Recipient address rejected: Access denied" = Directory-Based Edge Blocking: the published info@ is not in
//    the firm's Microsoft 365 directory, "User email address is marked as invalid"). A list-quality problem: suppress the
//    address, distrust that domain, keep sending to the rest. Sender warm-up does not help against these.
//  - "policy": the receiver refused US (5.7.x local policy, spam/blocked/reputation, Apple iCloud's [HMxx]/[CSxx] "Message
//    rejected due to local policy"). The address may be fine; repeated, it means content or reputation is the problem,
//    which is what really hurts the mailbox.
// Unknown permanent bounces count as "address" (the cautious side for the rate rule).

export type BounceClass = "address" | "policy";

const ADDRESS = [
  /\b5\.1\.(1|10|0|6)\b/,                         // bad mailbox, RecipientNotFound (M365), bad address, moved
  /recipient\s*not\s*found|recipientnotfound/i,
  /recipient address rejected/i,                   // Microsoft DBEB 5.4.1, Postfix "User unknown in ..." variants
  /user (is )?unknown|unknown user|no such (user|mailbox|recipient)|does not exist|doesn't exist|not exist/i,
  /marked as invalid|invalid (recipient|mailbox|address)|address (is )?invalid/i,
  /mailbox (unavailable|not found|disabled)|account (is )?(disabled|inactive)|inactive (user|account)/i,
  /\b5\.2\.1\b/,                                   // mailbox disabled
];
const POLICY = [
  /\b5\.7\.\d{1,3}\b/,                             // security / policy
  /\[(HM|CS)\d{2}\]/,                              // Apple iCloud postmaster codes
  /local policy|policy (reasons|rejection)|rejected by policy/i,
  /spam|blocked|block ?list|blacklist|reputation|denied by|not accepted|unsolicited|rbl|spamhaus|barracuda/i,
];

/** Which kind of permanent bounce the provider's text describes. Address wins over policy ("5.7.1 ... marked as invalid"). */
export function classifyBounce(detail: string | null | undefined): BounceClass {
  const d = (detail ?? "").replace(/\s+/g, " ");
  // "Access denied" with 5.4.1 is Microsoft's directory block, not a policy decision about the sender.
  if (/\b5\.4\.1\b/.test(d) && /access denied|recipient address rejected/i.test(d)) return "address";
  if (ADDRESS.some((r) => r.test(d))) return "address";
  if (POLICY.some((r) => r.test(d))) return "policy";
  return "address";
}

export const CLASS_NL: Record<BounceClass, string> = { address: "adres bestaat niet", policy: "geweigerd (beleid/reputatie)" };

// ------------------------------------------------------------------ the pause rule
export interface Stats {
  sent7d: number;
  /** Hard bounces of the kind "address" (and unknown) in 7 days. */
  hard7d: number;
  soft7d: number;
  complaints24h: number;
  errors24h: number;
  /** Address hard bounces in the last 24 hours (a burst = a bad batch of leads). */
  hard24h?: number;
  /** Policy/reputation rejections in the last 48 hours and 7 days. */
  policy48h?: number;
  policy7d?: number;
}

/**
 * Thresholds (22 Dec, see the research doc). The old rule ("2 hard bounces before 20 mails") paused the only mailbox 4
 * times in 6 days on 2/5, 2/10, 2/5 and 2/17: with an honest 3% address-bounce rate, 2 or more bounces in 17 mails
 * still happen about 1 time in 10, so the brake pulled on noise. Now:
 *  - address bounces: at least 4 AND above 3% over 7 days (with 4 needed, a true 3% rate trips it only ~6% of the time
 *    at 50 mails, a bad list at 8%+ mostly trips it within 50-75 mails); or above 10% once 20+ mails went out; or 3 in 24 hours
 *    (a burst from one bad batch, caught early whatever the sample);
 *  - policy rejections (the receiver refuses us, the real reputation signal): 3 in 48 hours;
 *  - complaints and provider errors keep their strict rule (any complaint in 24 h; 3 errors in 24 h): Google's sender
 *    guidelines keep spam complaints below 0.1% and never at 0.3%, at 20-50 mails a day one complaint is already 2-5%.
 */
export const HARD_MIN = 4;
export const HARD_BOUNCE_MAX = 0.03;
export const HARD_RATE_BIG = 0.10;
export const MIN_SAMPLE = 20;
export const BURST_24H = 3;
export const POLICY_48H = 3;
export const TOTAL_BOUNCE_MAX = 0.05;
export const TOTAL_MIN = 5;

export type PauseKind = "complaint" | "errors" | "policy" | "address";
export interface Pause { kind: PauseKind; reason: string }

/** Why a mailbox (or a domain) must pause, or null. Dutch reason, for the dashboard and the one Telegram line. */
export function pauseCheck(s: Stats): Pause | null {
  if (s.complaints24h > 0) return { kind: "complaint", reason: `${s.complaints24h} spamklacht(en) in 24 uur` };
  if (s.errors24h >= 3) return { kind: "errors", reason: `${s.errors24h} fouten van de mailprovider in 24 uur` };
  if ((s.policy48h ?? 0) >= POLICY_48H) return { kind: "policy", reason: `reputatie: ${s.policy48h} weigeringen om beleid/spam in 48 uur (max ${POLICY_48H - 1})` };
  if ((s.hard24h ?? 0) >= BURST_24H) return { kind: "address", reason: `harde bounces ${s.hard24h} in 24 uur (adres bestaat niet; max ${BURST_24H - 1})` };
  const rate = s.sent7d ? s.hard7d / s.sent7d : 0;
  if (s.hard7d >= HARD_MIN && rate > HARD_BOUNCE_MAX) return { kind: "address", reason: `harde bounces ${s.hard7d}/${s.sent7d} in 7 dagen (adres bestaat niet; max 3% vanaf ${HARD_MIN})` };
  if (s.sent7d >= MIN_SAMPLE && rate > HARD_RATE_BIG) return { kind: "address", reason: `harde bounces ${s.hard7d}/${s.sent7d} in 7 dagen (adres bestaat niet; meer dan 10%)` };
  return null;
}
export const pauseReason = (s: Stats): string | null => pauseCheck(s)?.reason ?? null;

/** Everything pauses when all bounces together pass 5%, with enough mails AND enough bounces to judge. */
export function globalPauseReason(s: Stats): string | null {
  if (s.sent7d < MIN_SAMPLE) return null;
  const n = s.hard7d + s.soft7d + (s.policy7d ?? 0);
  const rate = n / s.sent7d;
  return n >= TOTAL_MIN && rate > TOTAL_BOUNCE_MAX ? `alle bounces samen ${(rate * 100).toFixed(1)}% in 7 dagen (max 5%)` : null;
}

/**
 * A pause the Brain may lift by itself once the cause is handled: one for address bounces (new or the old rule's
 * "harde bounces x/y in 7 dagen (max 3%)"). Never a complaint, provider errors, a reputation pause or Jarne's own pause.
 */
export function autoResumable(reason: string | null | undefined): boolean {
  const r = reason ?? "";
  if (!/harde bounces/.test(r)) return false;
  return !/spamklacht|reputatie|fouten|door Jarne/i.test(r);
}

/** The old global pause ("alle bounces samen ...") may be lifted when the corrected rule no longer trips. */
export const globalAutoResumable = (reason: string | null | undefined) => /^alle bounces samen/.test(reason ?? "");

// ------------------------------------------------------------------ prevention: which addresses bounce
/** Where on the firm's site the address was found, from lib/crashAddress.ts's label ("mailto-link op /contact"). */
export type SourceKind = "mailto" | "footer-mailto" | "text" | "jsonld" | "footer-text" | "hidden" | "unknown";
export function sourceKind(addressSource: string | null | undefined): SourceKind {
  const s = (addressSource ?? "").toLowerCase();
  if (!s) return "unknown";
  if (s.startsWith("mailto-link in de voettekst")) return "footer-mailto";
  if (s.startsWith("mailto-link")) return "mailto";
  if (s.startsWith("zichtbare tekst")) return "text";
  if (s.startsWith("json-ld")) return "jsonld";
  if (s.startsWith("voettekst")) return "footer-text";
  if (s.startsWith("verborgen")) return "hidden";
  return "unknown";
}

const ROLE = /^(info|contact|office|mail|email|hello|admin|inquiries|inquiry|enquiries|reception|frontdesk|general|law|legal|firm|team)$/;
export const isRoleLocal = (email: string) => ROLE.test((email.split("@")[0] ?? "").toLowerCase());

export interface Bucket { key: string; sent: number; bounced: number }
export const bucketKey = (mailHost: string | null | undefined, kind: SourceKind) => `${mailHost || "?"}|${kind}`;

/** Our own history per (mail provider, address source): how many went out, how many bounced as "address". */
export function bounceBuckets(rows: { mailHost: string | null; addressSource: string | null; bounced: boolean }[]): Bucket[] {
  const m = new Map<string, Bucket>();
  for (const r of rows) {
    const key = bucketKey(r.mailHost, sourceKind(r.addressSource));
    const b = m.get(key) ?? { key, sent: 0, bounced: 0 };
    b.sent++;
    if (r.bounced) b.bounced++;
    m.set(key, b);
  }
  return [...m.values()].sort((a, b) => b.sent - a.sent || a.key.localeCompare(b.key));
}

/** A bucket our numbers show as bad: at least 5 sent and 20%+ of them bounced as "address". */
export const LEARNED_MIN = 5;
export const LEARNED_BAD = 0.2;
/** A mail provider our numbers prove safe: at least 20 sent, at most 2% bounced (28 Dec: Google 0 of 21). */
export const PROVEN_MIN = 20;
export const PROVEN_GOOD = 0.02;
export const LINKED_GOOD = 0.04;

const isLinked = (kind: string) => kind === "mailto" || kind === "footer-mailto";
const hostTotals = (mailHost: string | null | undefined, buckets: Bucket[]) =>
  buckets.filter((b) => b.key.startsWith(`${mailHost || "?"}|`)).reduce((t, b) => ({ sent: t.sent + b.sent, bounced: t.bounced + b.bounced }), { sent: 0, bounced: 0 });

/** Our own bounce rate of one mail provider, pulled towards 10% while we know little; orders addresses of equal risk. */
export function hostBounceRate(mailHost: string | null | undefined, buckets: Bucket[]): number {
  const t = hostTotals(mailHost, buckets);
  return (t.bounced + 1) / (t.sent + 10);
}

/**
 * Bounce risk of one queued address, 0 (low) to 3 (high). Prior from the research: Microsoft 365 rejects addresses
 * that are not in the firm's directory at the edge (DBEB), and role addresses (info@) seen only in structured data or
 * page text, not as a link the firm itself publishes, are the ones that turned out not to exist. A mailto link on the
 * firm's own page is the safest. Our own numbers (buckets) add to that once there are enough.
 */
export function sendRisk(lead: { email: string; mailHost?: string | null; addressSource?: string | null }, buckets: Bucket[] = []): number {
  const kind = sourceKind(lead.addressSource);
  const linked = kind === "mailto" || kind === "footer-mailto";
  let r = linked ? 0 : kind === "text" ? 1 : kind === "unknown" ? 1 : 2;
  if (lead.mailHost === "microsoft" && !linked && isRoleLocal(lead.email)) r += 1;
  const b = buckets.find((x) => x.key === bucketKey(lead.mailHost, kind));
  if (b && b.sent >= LEARNED_MIN && b.bounced / b.sent >= LEARNED_BAD) r += 1;
  const h = hostTotals(lead.mailHost, buckets);
  if (h.sent >= PROVEN_MIN && h.bounced / h.sent <= PROVEN_GOOD) r -= 1;
  return Math.max(0, Math.min(3, r));
}
/**
 * 29 Dec: 12 of our first 92 mails came back, nearly all from Microsoft 365 and small mail hosts, none of 21 from Google.
 * While more than 5% of what we sent (90 days, from 50 mails on) turned out not to exist, a first mail goes only to a
 * provider where ours really arrive: at least 5 sent, at most 2% bounced. The others wait in the queue until the total
 * is back under 5%.
 * 30 Dec: one mail back at Google (1 of 43, an address only its structured data named) held every Google firm, so nearly
 * nothing would leave on 4 January. An address the firm itself links (mailto) is judged on the linked ones of its
 * provider: at least 20 of those, at most 4% back. Not 2%: with some 30 sent that means not a single one, and that
 * evening the first of 32 came back. The brakes stay: 3 in 24 hours pauses the mailbox, 5% in 7 days pauses everything.
 */
export const HOLD_MIN = 50;
export const HOLD_RATE = 0.05;
export const HOLD_NL = "wacht: bij deze mailprovider kwamen te veel mails terug";
export function holdForHost(mailHost: string | null | undefined, buckets: Bucket[], addressSource?: string | null): boolean {
  const all = buckets.reduce((t, b) => ({ sent: t.sent + b.sent, bounced: t.bounced + b.bounced }), { sent: 0, bounced: 0 });
  if (all.sent < HOLD_MIN || all.bounced / all.sent <= HOLD_RATE) return false;
  if (mailHost && isLinked(sourceKind(addressSource))) {
    const l = hostTotals(mailHost, buckets.filter((b) => isLinked(b.key.slice(b.key.lastIndexOf("|") + 1))));
    if (l.sent >= PROVEN_MIN && l.bounced / l.sent <= LINKED_GOOD) return false;
  }
  const h = hostTotals(mailHost, buckets);
  return !(mailHost && h.sent >= LEARNED_MIN && h.bounced / h.sent <= PROVEN_GOOD);
}

/** High risk waits until the mailbox is fully warmed (its reputation can take a bounce then). */
export const HIGH_RISK = 3;

/** 29 Dec: a car-crash mail goes first to firms whose own site names a crash type; one that names none (an asbestos or
 * criminal-defense firm among them) waits until those are done. Follow-ups and the defense stream are not ranked. */
export function matchRank(e: { kind: string; lead: { source: string; focus?: string | null } }, pfSource?: string): number {
  return e.kind === "followup" || e.lead.source === pfSource || e.lead.focus ? 0 : 1;
}
