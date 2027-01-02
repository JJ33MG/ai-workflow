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
// 21 Dec (Jarne: "de e-mail zo aantrekkelijk mogelijk maken voor de advocaten"; 20 sent, 0 replies): version 2 of the
// first e-mail runs AGAINST version 1 (half the new leads each, `draftVariant`), so our own replies decide. What v2
// changes, on evidence searched 21 Dec:
//  - the reader is the general inbox (intake staff, a paralegal or case manager) who decides in seconds; relevance has
//    to show in the first two lines and name the workflow they own (https://primaryinbox.ai/answers/how-to-write-cold-email-for-personal-injury-law).
//    The pain we name is theirs: on a disputed-fault crash the adjuster or mediator gets the crash as text and a
//    sketch; visual aids are used in demand letters and mediation (Trial Guides, "10 Ways to Improve Your Car Crash
//    Demand Letters", https://www.trialguides.com/blogs/news/10-ways-to-improve-your-car-crash-demand-letters).
//  - one interest question, not a meeting: Gong Labs (300,000+ e-mails) 30% success for an interest ask vs 15% for a
//    specific time (via https://www.smartlead.ai/blog/cold-email-call-to-action); the question offers the ONE demo that
//    matches their cases (`demoFor`) instead of "a short demo".
//  - no ROI or case-value promises: ROI language lowered cold-e-mail success by 15% (Gong Labs, 132,552 e-mails,
//    https://www.gong.io/blog/avoid-this-tempting-cold-email-mistake-at-all-costs); also our honesty rule.
//  - price framing only with sources: studios that serve law firms publish from $2,000 to $20,000 (Framework Media,
//    https://www.frameworkmedia.com/forensic-animation), basic from $3,500-$5,000 (https://austinvisuals.com/accident-reconstruction-3d-animation-pricing-what-you-need-to-know/),
//    from $3,500 for 60 s (https://gisteo.com/blogs/animation/legal-animation/), $5,500+ and 3-6 weeks
//    (https://verdictvideos.com/services/trial-graphics-animation/). v2 may say "studio animations usually start in the
//    thousands and take weeks" and nothing more, and always that ours is an illustration, not a reconstruction.
//  - risk reversal that exists on the site: a first order can get a still from the firm's own crash within 24 hours
//    before paying (crashexplainer.com order form).
//  - shorter: 45-75 words (hard line 80), subject 2-4 words under 40 characters (best subjects are 1-3 words, Lavender
//    data via https://www.linkedin.com/posts/williamallred_heres-a-cold-email-data-point-that-drives-activity-7139967345166290944-f3Tw),
//    a greeting with the name a person would use (`shortFirmName`: "Hi Doan team", not "Hi The Doan Law Firm team").
//  - never "admissible" or "court-ready" (an illustration is not evidence we can promise), nothing about their
//    clients or a specific accident (must never read like chasing their cases).
// Volume check: the median cold sender gets 0.74% replies (Smartlead State of Cold Email 2026, same page), so 20 mails
// without a reply is normal; the A/B needs 20+ sent per side and 2+ replies on the winner (CRASH_STUDY) before a lesson.
// Honesty stays as before: illustrative, not an expert reconstruction; only facts the studio really offers; the opt-out,
// the postal address and the ad notice are added by finishEmail. Pure: no database, no model.

export const FIRST_MAX_WORDS = 90;      // the prompt asks 50-80; 90 is the hard line for auto-approval
export const SUBJECT_MAX = 50;
export const FOLLOW_UP_BUSINESS_DAYS = 4;
export const V2_MAX_WORDS = 80;         // v2 asks 45-75
export const V2_SUBJECT_MAX = 40;

// ------------------------------------------------------------------ the A/B of the first e-mail (21 Dec)
export type DraftVariant = "v1" | "v2" | "v3" | "v4" | "v4p";   // v4/v4p: lib/crashNewMail.ts (29 Dec)
/** The 21 Dec split (v1 against v2). v3 (22 Dec, the free preview up front) runs against v2 in lib/crashAb.ts. */
export const DRAFT_VARIANTS: DraftVariant[] = ["v1", "v2"];
/** Stable per lead (FNV-1a of its id): the same lead always gets the same version; about half get each. */
export function draftVariant(leadId: string): DraftVariant {
  let h = 0x811c9dc5;
  for (let i = 0; i < leadId.length; i++) { h ^= leadId.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0) % 2 ? "v2" : "v1";
}

const LEGAL_FORM = /(?:,\s*|\s+)(p\.?\s?a\.?|p\.?\s?c\.?|p\.?l\.?l?\.?c\.?|llp|l\.?l\.?c\.?|l\.?l\.?p\.?|a\.?p\.?l\.?c\.?|a\.?p\.?c\.?|s\.?c\.?|ltd\.?|inc\.?|esq\.?|llo)\s*$/i;
/** Alone in a greeting these are no firm's name ("Hi Alabama team"): then the name keeps its other words. */
const PLACE_OR_WORD = /^(alabama|alaska|arizona|arkansas|california|colorado|connecticut|delaware|florida|georgia|hawaii|idaho|illinois|indiana|iowa|kansas|kentucky|louisiana|maine|maryland|massachusetts|michigan|minnesota|mississippi|missouri|montana|nebraska|nevada|new (hampshire|jersey|mexico|york)|(north|south) (carolina|dakota)|ohio|oklahoma|oregon|pennsylvania|rhode island|tennessee|texas|utah|vermont|virginia|west virginia|washington|wisconsin|wyoming|beach|coast|city|capital|metro|premier|pinnacle|national|american|auto|car|truck|crash)$/i;

/** The firm's name as a person would say it in a greeting ("Hi Doan team"); never empty. */
export function shortFirmName(name: string): string {
  const full = name.trim().replace(/\s*[•·]\s*/g, " ").replace(/\s+/g, " ")
    .replace(/[,\s]*\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]\d{4}\s*$/, "");   // a phone number in the page title
  let base = full
    .replace(/(?:\s+|(?<=\.))[-–—|]\s+.*$/, "")   // 31 Dec: also "P.C.- Personal Injury"
    .replace(/:\s+.*$/, "")
    .replace(/,?\s+attorneys? at law\b.*$/i, "");
  while (LEGAL_FORM.test(base)) base = base.replace(LEGAL_FORM, "");
  const n = base
    .replace(/^the\s+/i, "")
    .replace(/^attorney\s+/i, "")
    // 29 Dec: nobody writes "Hi Facchetti Accident & Injury Lawyers of Burbank team".
    .replace(/[,\s]+(?:(?:car|auto|truck|motorcycle|wreck|crash|accident|personal|injury|&|and)\s+)+(?:lawyers?|attorneys?|law(?: firm| group)?)\b.*$/i, (cut, at: number, all: string) => (PLACE_OR_WORD.test(all.slice(0, at)) ? cut : ""))
    .replace(/^law offices? of\s+/i, "")
    .replace(/\s+law (firm|group|office|offices)$/i, "")
    .replace(/,\s*attorneys?$/i, "")
    .replace(/[,\s]+$/, "")
    .trim();
  return n.length >= 2 && !/^(law|firm|group|offices?|attorneys?|lawyers?|injury|accident|personal|car|&|\s)+$/i.test(n) ? n : full;
}

/** The greeting of a mail: "Hi Doan team,"; a firm known only by its web address is greeted "Hi team,". */
export const firmGreeting = (name: string): string => /^\S+\.[a-z]{2,}$/i.test(name.trim()) ? "Hi team," : `Hi ${shortFirmName(name)} team,`;

const DEMO_FOR: [string, RegExp][] = [["truck", /lane-change/i], ["rideshare", /rear-end/i], ["motorcycle", /motorcycle/i], ["car", /left-turn/i], ["bicycle", /left-turn/i], ["pedestrian", /stop sign|left-turn/i]];
// 27 Dec: "Should I send the left-turn failure to yield demo?" stood in 19 mails; nobody writes that.
const plainDemo = (t: string) => t.replace(/^demo\s*\d+\s*[·:\-]\s*/i, "").replace(/\s*\(.*\)\s*$/, "").replace(/\s*failure to yield$/i, " crash").trim().replace(/^./, (c) => c.toLowerCase());
/** The demo closest to the firm's crash type, as a plain lower-case title; null without demos. */
export function demoFor(focus: string | null | undefined, demos: { title: string }[]): string | null {
  if (!demos.length) return null;
  const re = DEMO_FOR.find(([f]) => f === focus)?.[1] ?? /left-turn/i;
  return plainDemo((demos.find((d) => re.test(d.title)) ?? demos[0]).title);
}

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
/** Work in a firm's own name or page title that is not injury work. */
const OTHER_WORK = /\b(criminal|dui|dwi|family law|divorce|immigration|bankruptcy|estate planning|probate)\b/i;
const INJURY_WORK = /\b(injur(y|ies)|accidents?|crash(es)?|wreck|collision|trial)\b/i;
/**
 * 29 Dec, read before the first new mail left: "Aron Law Firm - Criminal Defense Lawyers" was a lead, because one mention
 * of an accident was enough. A firm fits when its own pages name crashes at least 3 times (or personal injury 5 times) and
 * its name or page titles does not present it as another kind of firm. `focus` only when the pages name that crash
 * type at least twice, since the mail says "Your website lists ... cases".
 */
export function crashFit(pages: string[], firmName: string): { fit: boolean; focus: Focus | null } {
  const text = pages.map(visibleText).join(" ");
  const counts = FOCUS.map(([f, re]) => [f, text.match(re)?.length ?? 0] as const);
  const label = [firmName, ...pages.map((p) => /<title[^>]*>([^<]*)/i.exec(p)?.[1] ?? "")].join(" ");
  const other = OTHER_WORK.test(label) && !INJURY_WORK.test(label);
  const crashes = counts.reduce((n, [, c]) => n + c, 0), injury = text.match(/\bpersonal injury\b|\binjury (?:lawyer|attorney)s?\b/gi)?.length ?? 0;
  const top = counts.reduce((a, b) => (b[1] > a[1] ? b : a));
  return { fit: !other && (crashes >= 3 || injury >= 5), focus: top[1] >= 2 ? top[0] : null };
}
export const focusPhrase = (f: string | null | undefined) => FOCUS.find(([k]) => k === f)?.[2] ?? "crash cases";

export const wordCount = (s: string) => s.split(/\s+/).filter(Boolean).length;

/** The facts the model may use to make the first e-mail about this firm (never its website: no link to it). */
export function draftPrompt(lead: { firmName: string; city: string | null; state: string | null; country: string; focus?: string | null; website?: string }, countryName: string, variant: DraftVariant = "v1", demo: string | null = null): string {
  const place = [lead.city, lead.state].filter(Boolean).join(", ");
  return [
    `Firm: ${lead.firmName}`,
    ...(variant !== "v1" ? [`Greet them as: Hi ${shortFirmName(lead.firmName)} team,`] : []),
    `Where: ${place ? `${place}, ` : ""}${countryName}`,
    `What its own website says it handles: ${lead.focus ? focusPhrase(lead.focus) : "personal-injury / accident cases (no specific crash type found)"}`,
    ...(variant === "v2" && demo ? [`Demo to offer: ${demo} (ask it like a person: "Should I send you a short demo of ...?")`] : []),
    `Write the e-mail${lead.country === "US" ? "" : " (British spelling; speeds in the units used there)"}.`,
  ].join("\n");
}

const FREE_VIDEO = /\bfree (?:\d+[- ]?(?:second|sec|s)\b[- ]?|short |sample |test |demo |trial |mini |quick )*(?:animation|video|clip|film|reconstruction|sample|replay)s?\b/i;
const LINK = /\b(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+\.(?:com|net|org|law|legal|io|co)\b/i;

/** What is off in a first e-mail's shape (before the footer). Empty = it may be approved by itself. */
export function draftStyleIssues(e: { subject: string; body: string }, variant: DraftVariant = "v1"): string[] {
  const out: string[] = [];
  const body = e.body.trim();
  const isNew = variant === "v4" || variant === "v4p";
  const maxWords = variant === "v1" || isNew ? FIRST_MAX_WORDS : V2_MAX_WORDS;
  const subjectMax = variant === "v1" ? SUBJECT_MAX : V2_SUBJECT_MAX;
  // 29 Dec: the new mail's words are fixed; four partners' names in the greeting do not make it a long mail.
  if (wordCount(isNew ? body.replace(/^Hi [^\n]*\n/, "") : body) > maxWords) out.push(`longer than ${maxWords} words`);
  if (!isNew && LINK.test(body)) out.push("has a link (none in the first e-mail)");
  const last = body.split("\n").map((l) => l.trim()).filter(Boolean).pop() ?? "";
  const questions = body.match(/\?/g)?.length ?? 0;
  if (isNew ? questions > 1 : questions !== 1 || !last.endsWith("?")) out.push(isNew ? "more than one question" : "must end with exactly one question");
  // 29 Dec: the new mail carries one link, to our own demo, named as an invented scenario.
  if (isNew) {
    if ((body.match(/https?:\/\/|\bwww\./gi)?.length ?? 0) !== 1 || !/https:\/\/crashexplainer\.com\/demo(\/(truck|motorcycle))?(?![\w\/#?-])/.test(body)) out.push("must have exactly one link, to our own demo");
    if (!/invented scenario/i.test(body)) out.push("does not say the demo is an invented scenario");
    if (!/illustration/i.test(body)) out.push("does not say it is an illustration");
  }
  if (e.subject.trim().length > subjectMax || e.subject.trim().length < 3) out.push(`subject over ${subjectMax} characters`);
  // 21 Dec: an illustration is never promised as evidence a court will take
  if (/\b(admissible|court[- ]ready|court[- ]approved)\b/i.test(body)) out.push("claims court use (admissible, court-ready)");
  if (variant !== "v1" && !/illustrat/i.test(body)) out.push("does not say it is an illustration");
  // 22 Dec (v3, lib/crashAb.ts): the free preview is a still from their own crash, for a firm's first case, through the
  // order form; never a free video, never case files by e-mail.
  if (variant === "v3") {
    if (!/\b(still|preview)\b/i.test(body)) out.push("does not offer the preview still");
    if (!/\bfree\b/i.test(body)) out.push("does not say the preview is free");
    if (!/\bfirst\b[^.?!]{0,40}\b(case|order)\b/i.test(body)) out.push("does not say the preview is for a first case");
    if (FREE_VIDEO.test(body)) out.push("offers a free video or animation (only a free still exists)");
    if (/\battach\w*|\breply with (the |your )?(police report|files?|documents|case)/i.test(body)) out.push("asks for case files by e-mail (only through the order form)");
  }
  return out;
}

// ------------------------------------------------------------------ follow-up timing (recipient's calendar)
/** Days we never count as business days (US: Independence Day; everyone: the days around Christmas and New Year). */
const OFF_DAYS = new Set(["01-01", "07-04", "12-24", "12-25", "12-31"]);
const localDate = (d: Date, timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
/** True when the recipient's own date is one of the OFF_DAYS (24 Dec: no cold mail on Christmas Day either). */
export const isOffDay = (now: Date, timeZone: string) => OFF_DAYS.has(localDate(now, timeZone).slice(5, 10));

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
export function followUpEmail(first: { subject: string; sentAt: Date }, lead: { firmName: string; focus?: string | null; country: string }, timeZone: string, variant: DraftVariant | null = null): { subject: string; body: string } {
  // 29 Dec: no weekday any more ("my note from Friday"): a paused mailbox sends the draft days later, and then it is wrong.
  const what = lead.focus ? focusPhrase(lead.focus).replace(/ cases$/, " case") : "crash case";
  // 24 Dec (Claude's mail read): "how the crash case happened" read wrong; the plain follow-up says "how the crash happened".
  const how = lead.focus ? what : "crash";
  // 22 Dec: a lead in arm B (v3) was offered the free preview; the follow-up repeats that offer, not the demo.
  if (variant === "v3") return { subject: first.subject, body: [
    `Hi ${shortFirmName(lead.firmName)} team,`,
    "",
    `A short follow-up on my earlier note. The offer stands: for your first ${what}, send the police report and diagram through our order form, and within 24 hours you get a free still from it. You pay $390 only if you want the full video, labeled as an illustration.`,
    "",
    "Should I send the link?",
  ].join("\n") };
  const body = [
    `Hi ${shortFirmName(lead.firmName)} team,`,
    "",
    `A short follow-up on my earlier note. Where firms use these most: a demand package or mediation, so the other side sees how the ${how} happened instead of reading it. Built only from your facts, labeled as an illustration.`,
    "",
    "Should I send the short demo, or is this not a fit right now?",
  ].join("\n");
  return { subject: first.subject, body };
}
