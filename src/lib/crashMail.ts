// Crash Explainer: the shape of the cold e-mails and the one follow-up (17 Dec, Verbeterlijst #1: 17 cold e-mails to
// US personal-injury firms, 0 replies). The first e-mails were 110-125 words, carried a link to our site, the whole price
// list, a generic subject and two questions in one. Changed on current evidence (searched 17 Dec):
//  - length: elite campaigns stay under ~80 words, one CTA, problem-first (Instantly, Cold Email Benchmark Report 2026,
//    https://instantly.ai/cold-email-benchmark-report-2026); 50-125 words reply 2.4x better than 200+ (3.1M e-mails,
//    https://howlongshouldacoldemailbe.com/blog/optimal-cold-email-length-data/); professional services 75-125, first
//    follow-up 40-70 words (https://www.revenueflow.com/blog/cold-email-length-benchmarks).
//  - no link in the first touch: in one same-week A/B a first e-mail with a link got 0.48x the replies from
//    Microsoft-hosted inboxes (https://www.rocketsdr.ai/blog/do-links-hurt-cold-email-deliverability; also
//    https://outreachfox.ai/blog/cold-email-deliverability-adding-links). Several of our firms are on Microsoft 365.
//  - subject: short and specific to the recipient's world, 36-50 characters reply best (Snovio via
//    https://whali.com/blog/cold-email-response-rates-benchmarks).
//  - follow-up: 42% of replies come after step one; space touches 3-4 days; the best step 2 reads like a short reply
//    with a new angle, never "just checking in" (Instantly 2026). One follow-up only here (Jarne decides more).
// Honesty stays as before: illustrative, not an expert reconstruction; only facts the studio really offers; the opt-out,
// the postal address and the ad notice are added by finishEmail. Pure: no database, no model.

export const FIRST_MAX_WORDS = 90;      // the prompt asks 50-80; 90 is the hard line for auto-approval
export const SUBJECT_MAX = 50;
export const FOLLOW_UP_BUSINESS_DAYS = 4;

export type Focus = "truck" | "motorcycle" | "rideshare" | "pedestrian" | "bicycle" | "car";
const FOCUS: [Focus, RegExp, string][] = [
  ["truck", /\b(truck|18[- ]?wheeler|semi[- ]?truck|tractor[- ]trailer|big rig|commercial vehicle)s?\s+(accident|crash|wreck|collision)s?\b/gi, "truck crash cases"],
  ["motorcycle", /\bmotorcycle\s+(accident|crash|wreck|collision)s?\b/gi, "motorcycle crash cases"],
  ["rideshare", /\b(uber|lyft|rideshare|ride-share)\s+(accident|crash|collision)s?\b/gi, "rideshare crash cases"],
  ["pedestrian", /\bpedestrian\s+(accident|crash|collision)s?\b/gi, "pedestrian crash cases"],
  ["bicycle", /\b(bicycle|bike|cyclist)\s+(accident|crash|collision)s?\b/gi, "bicycle crash cases"],
  ["car", /\b(car|auto|automobile|motor vehicle|vehicle)\s+(accident|crash|wreck|collision)s?\b/gi, "car crash cases"],
];

const visibleText = (html: string) => html
  .replace(/<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<!--[\s\S]*?-->/gi, " ")
  .replace(/<[^>]*>/g, " ");

/** The crash type the firm's own pages name most (its name counts 5 times); null when they name none. */
export function practiceFocus(html: string, firmName = ""): Focus | null {
  const text = visibleText(html);
  let best: Focus | null = null, top = 0;
  for (const [f, re] of FOCUS) {
    const n = (text.match(re)?.length ?? 0) + 5 * (firmName.match(re)?.length ?? 0);
    if (n > top) { top = n; best = f; }
  }
  return best;
}
export const focusPhrase = (f: string | null | undefined) => FOCUS.find(([k]) => k === f)?.[2] ?? "crash cases";

export const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length;

/** The facts the model may use to make the first e-mail about this firm (never its website: no link to it). */
export function draftPrompt(lead: { firmName: string; city: string | null; state: string | null; country: string; focus?: string | null; website?: string }, countryName: string): string {
  const place = [lead.city, lead.state].filter(Boolean).join(", ");
  return [
    `Firm: ${lead.firmName}`,
    `Where: ${place ? `${place}, ` : ""}${countryName}`,
    `What its own website says it handles: ${lead.focus ? focusPhrase(lead.focus) : "personal-injury / accident cases (no specific crash type found)"}`,
    `Write the e-mail${lead.country === "US" ? "" : " (British spelling; speeds in the units used there)"}.`,
  ].join("\n");
}

const LINK = /\b(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|net|org|law|legal|io|co)\b/i;

/** What is off in a first e-mail's shape (before the footer). Empty = it may be approved by itself. */
export function draftStyleIssues(e: { subject: string; body: string }): string[] {
  const out: string[] = [];
  const body = e.body.trim();
  if (wordCount(body) > FIRST_MAX_WORDS) out.push(`longer than ${FIRST_MAX_WORDS} words`);
  if (LINK.test(body)) out.push("has a link (none in the first e-mail)");
  const last = body.split("\n").map((l) => l.trim()).filter(Boolean).pop() ?? "";
  if ((body.match(/\?/g)?.length ?? 0) !== 1 || !last.endsWith("?")) out.push("must end with exactly one question");
  if (e.subject.trim().length > SUBJECT_MAX || e.subject.trim().length < 3) out.push(`subject over ${SUBJECT_MAX} characters`);
  return out;
}

// ------------------------------------------------------------------ follow-up timing (recipient's calendar)
/** Days we never count as business days (US: Independence Day; everyone: the days around Christmas and New Year). */
const OFF_DAYS = new Set(["01-01", "07-04", "12-24", "12-25", "12-31"]);
const localDate = (d: Date, timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);

/** The recipient's local date on which the follow-up is due: `days` business days after the local send date. */
export function followUpDueDate(sentAt: Date, timeZone: string, days = FOLLOW_UP_BUSINESS_DAYS): string {
  const [y, m, d] = localDate(sentAt, timeZone).split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  let n = 0;
  while (n < days) {
    t.setUTCDate(t.getUTCDate() + 1);
    const w = t.getUTCDay();
    if (w !== 0 && w !== 6 && !OFF_DAYS.has(t.toISOString().slice(5, 10))) n++;
  }
  return t.toISOString().slice(0, 10);
}
export const followUpDue = (sentAt: Date, now: Date, timeZone: string) => localDate(now, timeZone) >= followUpDueDate(sentAt, timeZone);

/**
 * The one follow-up: a short reply-style note with a new angle (how firms use it), the same subject (threaded by
 * In-Reply-To, never a fake "Re:"), no link, one easy yes/no question. finishEmail adds the footer and opt-out.
 */
export function followUpEmail(first: { subject: string; sentAt: Date }, lead: { firmName: string; focus?: string | null; country: string }, timeZone: string): { subject: string; body: string } {
  const day = new Intl.DateTimeFormat("en-US", { timeZone, weekday: "long" }).format(first.sentAt);
  const what = lead.focus ? focusPhrase(lead.focus).replace(/ cases$/, " case") : "crash case";
  const body = [
    `Hi ${lead.firmName} team,`,
    "",
    `A short follow-up on my note from ${day}. Where firms use these most: a demand package or mediation, so the other side sees how the ${what} happened instead of reading it. Built only from your facts, labelled as an illustration.`,
    "",
    "Should I send the short demo, or is this not a fit right now?",
  ].join("\n");
  return { subject: first.subject, body };
}
